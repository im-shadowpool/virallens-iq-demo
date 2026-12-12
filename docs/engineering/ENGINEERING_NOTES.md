# Engineering notes

How the system is put together and why. Sections 4 to 11 describe the app as built; the main choices are in [DECISIONS.md](../decisions/DECISIONS.md).

---

## 1. Architecture

```mermaid
flowchart LR
  U[Browser] -->|HTTPS| W[Next.js static site<br/>Cloudflare]
  W -->|api.iq.devshadow.space, same-site cookies| A[Express 5 API<br/>Render]
  A --> DB[(Postgres + pgvector<br/>Neon)]
  A --> R2[(Cloudflare R2<br/>private bucket)]
  A --> Q[In-process job runner<br/>ingestion jobs, state in Postgres]
  Q --> DB
  Q --> R2
  A --> LLM[OpenAI<br/>answers, grading, briefs]
  A --> RS[Resend<br/>auth emails]
```

**Why a separate Express API and not only Next.js route handlers?** The brief asks for Express. It's also the right split here: ingestion is slow, CPU-heavy, background work (parsing 100-page PDFs, running the embedding model). That needs a long-running Node process with a job worker, which serverless and edge runtimes handle badly (CPU time limits, no background work).

**Why Express and not Fastify or Hono?** Fastify is faster on benchmarks, but our bottleneck is the LLM and the database, never the HTTP framework. The brief names Express, and reviewers read "I ignored the stated stack" as a risk. Express 5 (current: 5.3) fixes the old pain points: async errors are caught automatically and path matching is safer. We get modern patterns without the deviation.

---

## 2. Repository layout

```
virallens-iq/
├─ apps/
│  ├─ web/                 Next.js 16, Tailwind v4, GSAP
│  │  ├─ src/app/          routes: (marketing)/, (auth)/, app/
│  │  ├─ src/components/   ui/, chat/, library/, brand/
│  │  ├─ src/lib/          api client, hooks, motion helpers
│  │  └─ src/styles/       tokens, globals
│  └─ api/                 Express 5
│     ├─ src/routes/       auth, documents, chat, health
│     ├─ src/services/     ingestion/, retrieval/, generation/, storage/, email/, ai/
│     ├─ src/repositories/ all DB access, every function requires userId
│     ├─ src/jobs/         ingestion + deletion job runner
│     ├─ src/db/           Drizzle schema, migrations, RLS policies
│     └─ src/lib/          env, logger, errors, rate limit
├─ packages/
│  ├─ shared/              Zod schemas + types used by both apps
│  └─ config/              shared tsconfig, Biome config
├─ eval/                   test documents, questions, eval runner
├─ docs/                   this folder
├─ .env.example            every variable, with where to get it (real .env is git-ignored)
├─ turbo.json
├─ pnpm-workspace.yaml
└─ CLAUDE.md               rules for the AI agents working on this repo
```

### Versions checked today (npm, 2026-12-11)

| Package     | Version | Notes                                                               |
| ----------- | ------- | ------------------------------------------------------------------- |
| next        | 16.5.1  | App Router, React Server Components                                 |
| tailwindcss | 4.3.5   | CSS-first config (`@theme`)                                         |
| gsap        | 3.15.1  | All plugins (ScrollTrigger, SplitText, etc.) are free now           |
| express     | 5.3.0   |                                                                     |
| better-auth | 1.7.30  | Email/password, Google, email verification, Drizzle adapter         |
| drizzle-orm | 0.45.4  | Supports `vector` columns                                           |
| openai      | 7.72.0  | Responses API with Zod structured outputs; the RAG pipeline is ours |
| zod         | 4.6.7   |                                                                     |
| typescript  | 6.0.3   |                                                                     |
| turbo       | 2.11.14 |                                                                     |
| unpdf       | 3.0.0   | pdf.js for Node                                                     |
| resend      | 6.43.2  |                                                                     |
| wrangler    | 4.173.0 | Deploys the static web build to Cloudflare (assets-only Worker)     |

Local machine: Node 26.9, npm 11.19, pnpm 12.29 (installed today), git 2.55, Python 3.12. No local database: development and production both use Neon (D6).

### Neon notes

- Two connection strings: the **pooled** one (`-pooler` host) for the app, the **direct** one for migrations (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`).
- Neon sleeps after 5 minutes idle and the free plan has 100 compute-hours a month. Anything that queries the database every few seconds (like a polling job queue) keeps it awake all day and burns those hours. That's why we don't use pg-boss: jobs run in-process and are triggered by the upload itself.
- First query after Neon wakes takes ~0.5–1 s. Fine for us.

---

## 3. Data model

```mermaid
erDiagram
  user ||--o{ document : owns
  document ||--o{ document_version : has
  document_version ||--o{ chunk : split_into
  user ||--o{ conversation : owns
  conversation ||--o{ message : contains
  message ||--o{ citation : cites
  chunk |o--o{ citation : "source (nullable after delete)"
  user ||--o{ space : owns
  space ||--o{ space_document : groups
  document ||--o{ space_document : "in"
  space |o--o{ conversation : "chats in"
```

| Table                                        | Key columns                                                                                                                                                                               |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`, `session`, `account`, `verification` | Managed by Better Auth                                                                                                                                                                    |
| `document`                                   | id, user_id, title, current_version_id, source_url (saved web links), created_at                                                                                                          |
| `document_version`                           | id, document_id, user_id, version_no, filename, mime, size_bytes, sha256, r2_key, status, stage_progress, error, page_count, brief (jsonb), created_at, superseded_at                     |
| `chunk`                                      | id, user_id, document_id, version_id, ordinal, content, kind (`text`/`table`), section_path (text[]), page_start, page_end, token_count, embedding vector(1536), tsv tsvector (generated) |
| `conversation`                               | id, user_id, title, scope (jsonb: `all` or a list of document ids), space_id (nullable), created_at                                                                                       |
| `message`                                    | id, conversation_id, user_id, role, content, outcome (`answered`/`abstained`/`error`), follow_ups (jsonb), retrieval_trace (jsonb), created_at                                            |
| `citation`                                   | id, message_id, user_id, document_id, version_id, chunk_id (nullable), marker (n), quote, page                                                                                            |
| `space`                                      | id, user_id, name, instructions, suggested_questions (jsonb), suggestions_key, created_at, updated_at                                                                                     |
| `space_document`                             | space_id, document_id, user_id, added_at (deleting either side removes the row)                                                                                                           |
| `ai_usage`                                   | day (UTC), tokens_in, tokens_out: powers the daily token budget                                                                                                                           |

Every table has `user_id`, even when it could be found through a join. That makes Row Level Security policies simple and fast.

**Indexes:** btree on every `user_id`; GIN on `chunk.tsv`; HNSW on `chunk.embedding`. Note on search: each user has relatively few chunks (thousands, not millions), so a filtered exact vector search over just that user's current chunks is fast and returns exact results. We keep HNSW for scale and rely on pgvector ≥ 0.8 iterative index scans so the `user_id` filter doesn't starve the results.

---

## 4. Ingestion pipeline (as built)

```
upload ─► check bytes ─► R2 (private) ─► rows (document, version: queued) ─► job runner
                                                                               │
 parsing    PDF: unpdf text items with positions ─► lines ─► headings / paragraphs / tables
            (running headers and footers removed, pages kept)
            DOCX: mammoth ─► HTML ─► headings, paragraphs, lists, tables (images never decoded)
            TXT/MD: headings, paragraphs, lists, pipe tables
 chunking   ~320 tokens (max 440), 50-token overlap, heading trail + page range per chunk;
            tables split by rows with the header repeated
 embedding  bge-small-en-v1.5 (384 dims) in-process, batches of 16, progress saved per batch
 briefing   chat model, structured output; failure is not fatal
 ready      promote(): lock the document row, become current unless a newer version won,
            mark the old version superseded and delete its chunks, in one transaction
```

- Each stage writes `status` and `progress` to the version row; the library polls every 1.5 s only while something is processing.
- Jobs run one at a time in the API process. Unfinished versions are re-queued when the API boots. A failed version shows a readable reason and a **Try again** button.
- Limits: 25 MB per file, 500 pages, 50 documents per user, 10 files per upload, DOCX expanding to at most 100 MB / 5,000 zip entries.
- Chunk size follows the embedding model: bge-small reads at most 512 tokens, so a 320-token passage plus its heading trail always fits.
- Not built: OCR or a vision pass for scanned pages (a file with no text layer fails with a clear message).

---

## 5. Retrieval and answer pipeline (as built)

```
question + last 4 turns
  │
  ├─ 1. rewrite     follow-ups only; fast model, no reasoning           (rag/condense.ts)
  ├─ 2. search      vector top 30 + full-text top 30 (OR of the words)  (rag/retrieve.ts)
  │                 Reciprocal Rank Fusion (k = 60) ─► top 16
  │                 only chunks of document.current_version_id, only this user,
  │                 only scoped documents; scoped chats (≤ 3 docs) also get each document's opening
  ├─ 3. grade       fast model grades 0–3; keep grade ≥ 2, at most 6     (rag/grade.ts)
  │                 none ─► abstain, show the 3 closest passages
  ├─ 4. write       chat model, structured output: status + answer + [{marker, passage, quote}]
  │                 status "insufficient" ─► abstain                     (rag/answer.ts)
  ├─ 5. verify      drop markers with no citation, renumber, find each quote in its passage
  │                 < 50% verified ─► abstain                           (rag/verify.ts)
  └─ 6. save        user + assistant message, citations (quote, page, verified), trace of
                    counts, grades, scores and timings, never text       (services/chat.ts)
```

The browser receives Server-Sent Events: one `status` per stage, `draft` pieces while the answer is written, then `done` with the checked, saved message (or `error`). A draft is unchecked: its markers show as plain numbers, it is never saved, and `draft_discarded` removes it if step 5 fails.

**Why hybrid search?** Vector search finds meaning ("ending the agreement" for "termination notice"). Full-text search finds what vectors miss: clause numbers, names, exact figures. RRF merges the two rankings without weights to tune.

**Why a grader?** Embedding similarity is a rough first pass, and bge-small gives unrelated passages cosine scores around 0.4 to 0.65 and relevant ones around 0.75 to 0.85 in our traces, too close for a safe fixed threshold. The grader reads the question and passage together, and its grade is the first evidence gate. OpenAI has no reranker model, so the fast model does it in one structured call.

**Why three gates?** Each catches a different failure: the grader catches "nothing relevant was found", the writer's `insufficient` catches "relevant but doesn't answer", and verification catches "answered, but the quotes don't back it up". Measured with `pnpm eval` (docs/eval/RESULTS.md).

**Quote matching** ignores case, whitespace, curly vs straight quotes, dash variants and table pipes, and accepts `...` only if every piece appears in order. The browser uses the same rules to find and highlight the quote.

---

## 6. Privacy and tenant isolation

Two independent locks, so a single bug can't leak data:

1. **Application layer**: every repository function takes `userId` and filters by it.
2. **Database layer**: Row Level Security on every user table. `withUser()` opens a transaction, switches to the `viq_app` role (`NOLOGIN NOBYPASSRLS`) and sets `app.user_id`; policies compare each row's `user_id` with it. Neon's owner role bypasses RLS, which is why the role switch matters (see docs/ai/AI_MISTAKES.md). Tested in `db/rls.test.ts` and `repositories/chat.test.ts`.

Also:

- The R2 bucket is private. Originals open through signed links that last 5 minutes, created after an ownership check.
- Logs carry ids, sizes, counts and timings. A pino redaction list and the `safeError` serializer keep document text, questions, answers and SQL parameters out.
- **Known trade-off:** the OpenAI project uses the free data-sharing tier (decision D2). Passages sent for answers and briefs may be used by OpenAI. Embeddings run locally, so whole documents are never sent for indexing.
- **Prompt injection:** passages are fenced as `<passage …>` with closing tags escaped, every prompt says to ignore instructions inside them, and the eval plants an injection document.

## 7. Auth and cookies

- Better Auth runs inside Express under `/api/auth/*`, before the JSON body parser.
- Production: web on `iq.devshadow.space`, API on `api.iq.devshadow.space`, cookies scoped to `iq.devshadow.space` (not the whole `devshadow.space`), `Secure`, `HttpOnly`, `SameSite=Lax`. Locally both run on `localhost`.
- Email verification is required before any document or chat route (403 otherwise). Passwords: 10+ characters, checked against Have I Been Pwned. Reset links expire in 1 hour and revoke other sessions.
- Writes to `/api/documents` and `/api/chat` from another site's `Origin` are refused (CSRF defence in depth; a multipart upload skips the CORS preflight).

## 8. Versioning rules (as built)

- A `document` is the long-lived thing ("Lease agreement"); a `document_version` is one uploaded file.
- New version: **Upload new version** from the document's menu or page. Uploading the same bytes as the latest version is refused.
- The swap happens in `promote()` when the new version is ready. Until then the old version keeps answering.
- The superseded version's chunks are deleted, so it can never be retrieved. Its row stays (with `superseded_at`) for the version history, and the original file stays openable.
- Old answers keep their stored quote and show "a newer version exists"; their passage can no longer be opened.

## 9. Deletion rules (as built)

- Order: R2 objects for every version first (batched, fails loudly), then in one transaction: blank the text of answers that cited the document, unlink and wipe their citations, delete the document (versions and chunks cascade).
- Storage first means a failure leaves a document you can delete again, never rows that point at missing files.
- Citations are unlinked explicitly before the delete: left to the cascades, Postgres updated `document_id` while `version_id` still pointed at a version being deleted and the foreign key check failed.
- Not built: retries and a nightly orphan sweep for storage.
- The LLM provider may keep API requests for a limited time under its own policy; we say so in the README.

## 10. Frontend notes (as built)

- Routes: `/` homepage; `(auth)` sign-in, sign-up, check-email, forgot and reset password; `/app` library, `/app/documents?id=` document page, `/app/ask` chat (`?c=` conversation, `?doc=` scope, `?q=` prefilled question), `/app/notes` (`?id=` one note), `/app/settings` (`?tab=`).
- Composer: scope on the left; language and answer mode (Documents / Research) before the mic. The mode is remembered per browser, the language is the account setting.
- TanStack Query for data, React Hook Form + Zod for forms, shadcn/ui on Radix for every control, Phosphor icons.
- Chat: a small SSE reader over `fetch` (`lib/chat-stream.ts`); answers render a safe subset of Markdown (paragraphs, lists, bold) with citation chips, never HTML.
- Source panel: the passage with the quote highlighted (rows for tables), version and page, and **Open original at p. N** (the PDF opens at that page). Side panel on wide screens, a sheet on phones.
- Motion: GSAP on the homepage; CSS transitions in the app. Everything honours `prefers-reduced-motion`.
- Typography: 16px body text everywhere, inputs, buttons and dialog descriptions included; smaller text (labels, meta lines, chips) is 14px, never less.
- Spaces: `/app/spaces` lists them, `/app/spaces?id=` shows one; a new chat in a space is `/app/ask?space=`. A suggested question is handed to the Ask page through `sessionStorage` and sent on arrival.
- Live steps: one line that wipes in from the left as each stage starts, with a shimmer on the text. The wipe uses `left` and `clip-path`, not transform or opacity: Chrome stops painting a `background-clip: text` gradient inside a transformed or fading layer, which left the label invisible.

## 11. Accounts, storage, OCR, notes, research and languages (as built)

- **Settings** live in `user_settings` (one row per user, RLS like every user table). `GET /api/account/settings` returns defaults when there is no row, plus `capabilities` (`webResearch`, `ocr`) so the UI can grey out what isn't available.
- **Storage quota** (5 GB, `STORAGE_QUOTA_BYTES` in shared): the sum of `size_bytes` over every version. Checked before upload for a friendly message, then again inside the insert transaction under `pg_advisory_xact_lock(hashtextextended('quota:'||user_id, 0))`, so two parallel uploads can't both slip under the limit. Over quota is HTTP 413.
- **Account deletion** uses Better Auth's `deleteUser` with `beforeDelete: purgeUserData`: R2 objects for every version first (a failure aborts and the account stays), then chats, notes, spaces, documents and settings, then Better Auth removes the user, sessions and accounts. Password accounts must give the password; Google accounts need a session under a day old.
- **OCR**: a PDF page with fewer than 40 characters in its text layer counts as scanned. Scanned pages are cut out with pdf-lib, 4 per request, and sent to `OPENAI_VISION_MODEL` with structured output `{pages:[{page, markdown}]}`; the Markdown goes through the normal block parser so tables survive, stamped with the real page number. Images go in as `input_image`. At most `OCR_MAX_PAGES` (40) per version; skipped pages are recorded in `document_version.notice` and shown on the document page. OCR counts against the daily token budget.
- **Visuals** (`rag/visual.ts`): the model proposes `{type, title, unit, items[{label, display, detail, ref}]}`. An item survives only if its `ref` is a verified citation (answers) or a page (notes) whose text contains the item's figure; bar values are parsed from that text, not trusted from the model. Fewer than 2 surviving items drops the visual. The same rule as quotes: nothing is shown that we couldn't check.
- **Tables**: Markdown pipe tables, rendered by our own small parser in `rich-text.tsx` (no HTML). Comparisons must be tables, with a final Source column of citation markers.
- **Research mode** (`rag/research.ts`): runs after the grounded answer and never changes it or the abstain gate. One OpenAI `web_search` call with only the question (never document text), capped by `WEB_SEARCH_DAILY_LIMIT` per day across all users. Sources are cleaned of tracking parameters and cited inline as `[wN]`. Stored in `message.research`, shown in a dashed "Beyond your documents" box.
- **Languages** (`packages/shared/src/languages.ts`): answers and notes are written in the chosen language; quoted evidence stays in the document's words so verification still works. Search stays English (bge-small-en), so a question in an Indian script is translated to an English query in `condenseQuestion`. The UI itself stays English.
- **Notes** (`services/notes.ts`): generated in the background in-process from up to 60k characters of the current version's passages (evenly sampled for long documents, flagged `partial`), at most 3 generating per user, failed on boot if interrupted. Word export is built server-side with `docx` (complex-script font "Nirmala UI" so Indic text displays). PDF export is the browser's print of the note (`data-print-root`), because pdf-lib with fontkit cannot shape Indic scripts.

## 12. Testing (as built)

| Level          | Tool          | What it covers                                                                                                                                                                                                 |
| -------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit           | Vitest        | file type detection, PDF/DOCX/Markdown parsing, chunking and table splitting, zip-bomb guard, quote verification, log redaction                                                                                |
| Database       | Vitest + Neon | RLS isolation between users; deleting a cited document blanks its answers and leaves other answers intact; settings RLS, storage quota, account purge (stops on a storage error, leaves other users untouched) |
| API            | Vitest        | health endpoint                                                                                                                                                                                                |
| Answer quality | `pnpm eval`   | 15 questions: facts, tables, follow-ups, newest version, injection, out of scope, another user's document                                                                                                      |
| Manual         | Browser       | every screen at desktop and phone width, light and dark, before each commit                                                                                                                                    |

Not built yet: Playwright end-to-end tests and CI.
