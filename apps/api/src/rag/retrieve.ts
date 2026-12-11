import { type SQL, sql } from "drizzle-orm";
import type { Tx } from "../db/with-user";

export type Candidate = {
  chunkId: string;
  documentId: string;
  versionId: string;
  documentTitle: string;
  versionNo: number;
  heading: string | null;
  content: string;
  kind: "text" | "table";
  pageStart: number | null;
  pageEnd: number | null;
  ordinal: number;
  /** Rank in each list (null = not in that list) and the fused score. */
  vectorRank: number | null;
  keywordRank: number | null;
  similarity: number;
  score: number;
};

const PER_LIST = 30;
const RRF_K = 60;

/**
 * Hybrid search over the user's CURRENT document versions only:
 * - vector: cosine distance on bge-small embeddings (meaning),
 * - keyword: Postgres full-text on heading + content (exact terms, names, numbers),
 * fused with Reciprocal Rank Fusion so neither score scale dominates.
 * The keyword query ORs the question's stemmed words, so "what is the late fee" still matches
 * a passage that never says "what".
 * When the chat is scoped to a few documents, their opening passages are added too, so
 * "what is this about?" has something to work with.
 */
export async function hybridSearch(
  tx: Tx,
  userId: string,
  opts: { query: string; embedding: number[]; documentIds: string[] | null; limit: number },
): Promise<Candidate[]> {
  const vector = JSON.stringify(opts.embedding);
  const scope: SQL = opts.documentIds
    ? sql`and d.id in (${sql.join(
        opts.documentIds.map((id) => sql`${id}::uuid`),
        sql`, `,
      )})`
    : sql``;
  // Plain words only, OR-ed: "what is the late fee" matches passages with "late" or "fee".
  // Building the query from letters and digits keeps tsquery syntax out of user input.
  const words = [...new Set(opts.query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])].slice(0, 40);
  const orQuery = words.length ? words.join(" | ") : "zzzznomatch";
  const includeOpenings = opts.documentIds !== null && opts.documentIds.length <= 3;

  // Without this, HNSW + filters can return fewer rows than asked for.
  await tx.execute(sql`set local hnsw.ef_search = 100`);

  const result = await tx.execute(sql`
    with q as (
      select to_tsquery('english', ${orQuery}) as tq
    ),
    eligible as (
      select c.id, c.embedding, c.tsv, c.ordinal
      from chunk c
      join document d on d.current_version_id = c.version_id
      where c.user_id = ${userId} and d.user_id = ${userId} ${scope}
    ),
    vec as (
      select id, row_number() over (order by dist) as r, 1 - dist as sim
      from (
        select id, embedding <=> ${vector}::vector as dist
        from eligible
        order by embedding <=> ${vector}::vector
        limit ${PER_LIST}
      ) v
    ),
    kw as (
      select id, row_number() over (order by rank desc) as r
      from (
        select e.id, ts_rank_cd(e.tsv, q.tq) as rank
        from eligible e, q
        where e.tsv @@ q.tq
        order by rank desc
        limit ${PER_LIST}
      ) k
    ),
    openings as (
      select id from eligible where ${includeOpenings} and ordinal < 2
    ),
    pool as (
      select id from vec union select id from kw union select id from openings
    )
    select
      c.id as "chunkId", c.document_id as "documentId", c.version_id as "versionId",
      d.title as "documentTitle", v.version_no as "versionNo",
      c.heading, c.content, c.kind, c.page_start as "pageStart", c.page_end as "pageEnd", c.ordinal,
      vec.r::int as "vectorRank", kw.r::int as "keywordRank",
      coalesce(vec.sim, 1 - (c.embedding <=> ${vector}::vector))::float8 as similarity,
      (coalesce(1.0 / (${RRF_K} + vec.r), 0) + coalesce(1.0 / (${RRF_K} + kw.r), 0)
        + case when pool.id in (select id from openings) then 1.0 / (${RRF_K} + 10) else 0 end)::float8 as score
    from pool
    join chunk c on c.id = pool.id
    join document d on d.id = c.document_id
    join document_version v on v.id = c.version_id
    left join vec on vec.id = c.id
    left join kw on kw.id = c.id
    order by score desc, c.ordinal asc
    limit ${opts.limit}
  `);
  return result.rows as Candidate[];
}
