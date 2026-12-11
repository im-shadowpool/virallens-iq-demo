# ViralLens IQ

Upload your documents, ask questions in plain language, and get answers you can check. Every claim carries a numbered citation that opens the exact passage it came from, with the quoted words highlighted. When the documents don't say, the app says so instead of guessing.

- **Live app:** _added after deployment_
- **Demo video:** _added after recording_ (script in [docs/demo/DEMO_SCRIPT.md](docs/demo/DEMO_SCRIPT.md))

## What the brief asked for, and where it lives

| The brief says                                                   | What we built                                                                                                                                                                                                            | Where to look                                                                       |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| A wrong answer is worse than none, and answers must show sources | Two evidence gates before an answer is written, then every quote is checked word for word against its passage. Too little evidence or too few verified quotes means a clear "no answer" with the closest passages shown. | `apps/api/src/services/chat.ts`, `apps/api/src/rag/verify.ts`                       |
| Documents are private                                            | Two independent locks: every query filters by user, and Postgres Row Level Security runs under a role that can't bypass it. Files sit in a private bucket behind 5-minute signed links.                                  | `apps/api/src/db/with-user.ts`, `apps/api/drizzle/0002_*`, `0004_*`, `rls.test.ts`  |
| A newer version replaces the old one for answers                 | Upload v2 onto a document; the old version keeps answering until v2 is ready, then it is swapped in one transaction and v1's passages are removed from search.                                                           | `apps/api/src/ingest/pipeline.ts` (`promote`), retrieval joins `current_version_id` |
| Long PDFs with tables                                            | A layout-aware PDF reader rebuilds tables from text positions, drops running headers and footers, keeps page numbers, and never splits a table row. Up to 500 pages.                                                     | `apps/api/src/ingest/parse-pdf.ts`, `chunk.ts`                                      |
| People don't always know what's in documents written by others   | Each document gets a brief: summary, type, parties, key facts with page numbers, outline and questions it can answer. The Ask screen suggests those questions.                                                           | `apps/api/src/ingest/brief.ts`, document page, Ask start screen                     |
| Delete means gone                                                | Deleting erases the files in storage, every version, every passage and vector, the quotes in chats, and the text of any answer that quoted the document.                                                                 | `apps/api/src/services/documents.ts`, `repositories/documents.ts`, `chat.test.ts`   |

## Run it locally

You need Node 22 or newer, pnpm, and free accounts for **Neon** (Postgres with pgvector), **Cloudflare R2** (file storage), **OpenAI** (answers) and **Resend** (sign-up emails). Google sign-in is optional.

```powershell
pnpm install
```

Copy `.env.example` to `.env` and fill it in. Every variable has a comment saying where to get it.

```powershell
pnpm db:migrate
```

```powershell
pnpm dev
```

The web app runs on http://localhost:3000 and the API on http://localhost:4000. The first start downloads the local embedding model (about 35 MB) once.

Sample documents to try are in [`samples/`](samples): a two-version lease (PDF, with a table) and an employee handbook (Markdown). Upload `harbor-lease-v1.pdf`, then use **Upload new version** with `harbor-lease-v2.pdf` and ask about the late fee: the answer changes from $50 to $75. Regenerate them with `pnpm samples`.

Checks:

```powershell
pnpm typecheck
```

```powershell
pnpm test
```

```powershell
pnpm lint
```

```powershell
pnpm eval
```

`pnpm test` includes tests that run against the real database (Row Level Security, deletion); `pnpm eval` asks 15 questions through the real pipeline and writes [docs/eval/RESULTS.md](docs/eval/RESULTS.md).

## Beyond the brief

- **Spaces.** Group documents and web pages under a name and your own instructions ("I'm a tenant; focus on money and deadlines"). The space suggests questions from its documents, and chats in it search only those documents. Instructions shape focus and tone; they can't loosen the evidence rules.
- **Web links.** Paste a public page or PDF address and a copy of its text is saved as a document, with the address kept as its source. The server only fetches public addresses (private, loopback and cloud metadata ranges are refused, at every redirect) on ports 80 and 443, up to 10 MB.
- **Fuller answers with follow-ups.** The first sentence answers the question in full, then up to three sentences of context from the same passages. Up to three follow-up questions sit under the answer, each one answerable from the passages already found.
- **Quieter sources.** Citations are small numbered chips; hovering one shows the quote, and the full source list opens on click.
- **5 GB of private cloud storage per account.** Every version counts. The limit is enforced inside the upload transaction under a per-user lock, so parallel uploads can't overshoot it. Settings › Storage shows what uses space.
- **Settings and delete my account.** Answer language, length, tables and visuals, follow-ups, personal instructions, theme, password and sessions. Deleting the account removes every stored file first, then every row, then the account; if storage refuses, nothing is deleted.
- **Scanned PDFs and photos (OCR).** Pages without a text layer, and PNG, JPEG or WebP photos, are read by a vision model page by page, tables included, keeping page numbers for citations. Capped at 40 pages per file; skipped pages are reported on the document page.
- **Tables and checked infographics.** Comparisons come back as tables with a Source column. Answers and notes can carry stat tiles, bar charts, timelines or steps, but an item is shown only if its figure appears in a verified source passage.
- **Notes.** Short notes, a one-page summary, a study guide or a visual summary of any document, with page references, downloadable as PDF or Word.
- **Research mode.** Next to the mic you can switch from Documents to Research. The checked, cited answer from your documents comes first, unchanged; a separate, labelled "Beyond your documents" section adds web findings with links. Only the question is searched, never document text.
- **Indian languages.** Answers and notes in Hindi, Bengali, Telugu, Marathi, Tamil, Gujarati, Kannada, Malayalam, Punjabi or Odia (or English), and questions can be asked in them. Quotes stay in the document's own words so they can still be verified.
- **Voice input.** The mic button uses the browser's own speech recognition, in the browser's language. Nothing is recorded by our server, but note that Chrome sends the audio to Google's speech service to turn it into text.

## How it works

```
 Browser (Next.js 16)                 API (Express 5)                     Storage
 ───────────────────                  ───────────────                     ───────
 Library  ── upload ───────────────►  check real file bytes ───────────► R2 (private)
          ◄─ progress (polling) ────  job runner: parse → chunk →
                                      embed (local model) → brief ─────► Neon Postgres
 Ask      ── question ─────────────►  rewrite → search → grade →         pgvector + full-text
          ◄─ stages, answer (SSE) ──  write → verify quotes → save        + Row Level Security
 Sources  ── open passage ─────────►  passage text + highlight
```

### Reading a document

1. **Upload.** Type is decided by the bytes, not the extension (a renamed file is refused). Limits: 25 MB, 500 pages, 50 documents per user. Identical re-uploads are caught by checksum.
2. **Parse.** PDFs are read from positioned text: lines are rebuilt from coordinates, headings found by font size or numbering, tables found as runs of aligned cells, and headers and footers that repeat on most pages are dropped. Word files keep their real headings and tables. Markdown and text keep headings, lists and pipe tables.
3. **Chunk.** Passages of about 320 tokens (max 440) follow the document's structure, with a 50-token overlap. Each passage keeps its heading trail ("Lease › 4. Late Payment") and page range. Long tables are split by rows with the header row repeated, so a row is never cut in half.
4. **Embed.** Vectors come from `bge-small-en-v1.5`, running inside the API. Document text is not sent anywhere for this step.
5. **Brief.** OpenAI reads the start of the document and writes the summary, key facts with pages, outline and suggested questions.
6. **Swap in.** The version becomes the one used for answers. If it replaced an older version, the old passages are deleted in the same transaction.

### Answering a question

1. **Rewrite.** A follow-up ("and in London?") becomes a standalone question using the last turns.
2. **Search.** Vector search (meaning) and full-text search (exact terms, names, numbers) each return their top 30 among the user's current versions, merged with Reciprocal Rank Fusion. A chat can be limited to chosen documents.
3. **Grade (gate 1).** The fast model grades the top 16 passages from 0 to 3. Only passages graded 2 or 3 ("states the answer" or "part of it") go forward, at most 6. None means no answer.
4. **Write.** The answer model sees only those passages, fenced as untrusted data (and, in a space, the space's instructions, fenced too). Structured output forces every `[n]` to come with the passage number and a short quote copied exactly from it, plus up to three follow-up questions the passages can answer. It may also say "insufficient" (gate 2).
5. **Verify (gate 3).** Each quote is searched for in its passage, ignoring only case, spacing, curly quotes and table pipes. Markers without a valid citation are removed and the rest renumbered. If fewer than half of the quotes verify, the answer is withheld.
6. **Show.** The browser sees live stages over Server-Sent Events, then the checked answer. Clicking `[n]` opens the passage with the quote highlighted (table rows too) and a link to the original PDF at that page.

## Evaluation

`pnpm eval` builds two throwaway users, ingests the samples through the real pipeline, plants a document that tries a prompt injection and a second user's private document, asks 15 questions and grades them. Six runs on 2026-12-11:

| Metric                                     | Result                                      |
| ------------------------------------------ | ------------------------------------------- |
| Answerable questions answered correctly    | 10 / 10 in five runs, 9 / 10 in one (below) |
| Unanswerable questions correctly declined  | 5 / 5 in every run                          |
| Wrong answers                              | 0 in every run                              |
| Quotes found word for word in their source | 100% in every run                           |
| Time per answer, median / 95th percentile  | about 5s / 6 to 9s                          |

The one miss was a refusal, not a wrong answer: on "how much notice during a month-to-month period", the model's quote didn't match its passage word for word, so the verifier withheld a correct answer. Four retries answered correctly, so we never saw the failing quote. We made the check more forgiving in two ways that still never accept different words: it ignores apostrophes and quote marks (the model writes "30 days' notice" where the lease says "30 days notice"), and it re-points a quote filed under the wrong passage number when it appears in exactly one other retrieved passage. The trace now records why a quote failed (punctuation or not found) without storing the text. The last three runs, after the change, were all 15 / 15.

The declined questions include a near miss (the lease mentions fees and notice but never an early-termination fee), a question limited to the wrong document, and a fact that exists only in another user's document. Details and every answer: [docs/eval/RESULTS.md](docs/eval/RESULTS.md). Fifteen cases is a smoke test, not a benchmark; see the risks below.

## Decisions and trade-offs

**Refusing is a feature.** This is the decision we'd defend hardest. Prompts alone don't stop a model from filling gaps with what is "usual", so there are three checks in code: the grader, the writer's own "insufficient" status, and quote verification. The cost is that some answerable questions phrased far from the document's wording get a "no answer" with the closest passages instead. We think that is the right side to err on for contracts and policies.

**Answers appear after they are checked, not word by word.** Streaming tokens feels faster, but it would show claims that verification might then withdraw. Instead the user sees real progress (understanding, searching, ranking, writing, checking), and the answer arrives in about 5 seconds already verified.

**Quotes, not just citations.** A `[3]` that points at a passage proves little. Making the model copy a quote and checking it in code turns "trust me" into something the app and the reader can check.

**Local embeddings.** Our OpenAI project only allows two chat models (embedding calls returned 403), so vectors come from `bge-small-en-v1.5` inside the API. It is free and keeps document text on our server for this step. The model reads at most 512 tokens, which is why chunks are smaller than the usual 500 to 800 tokens; smaller chunks also make citations more precise. Switching to OpenAI embeddings is one setting plus re-processing.

**Hybrid search plus an LLM grader instead of a reranker model.** Vectors find meaning, full-text finds exact clause numbers and figures; Reciprocal Rank Fusion merges them without tuning weights. OpenAI has no reranker endpoint, so the fast model grades passages, and its grade doubles as the evidence gate.

**Postgres for everything.** Rows, vectors, full-text search and job state live in one Neon database, so a single transaction can swap versions or delete a document. Row Level Security is the second lock behind explicit `userId` filters.

**In-process job runner.** Uploads trigger processing directly; job state is in Postgres and unfinished work restarts when the API boots. A polling queue would keep Neon's free compute awake all day.

**The web app is static files.** Every screen loads its data from the API in the browser, so the Next.js app is exported as HTML, CSS and JavaScript and served by Cloudflare with no server of its own. Nothing to cold-start or patch on the web side, and it is free. The cost: no server rendering of private pages (they show a skeleton while data loads), the document page uses `/app/documents?id=` instead of a path segment, and the sign-in redirect happens in the browser rather than at the edge. The API is still the only thing that decides who can see what.

**Polling for library progress, SSE for answers.** Processing status is polled every 1.5 seconds only while something is processing, which is simple and survives restarts. Answers use Server-Sent Events because each one is a single short-lived request.

**Old versions leave search completely.** When v2 is ready, v1's passages are deleted, so they can't be retrieved even by a bug in a query. Old answers keep their quote and show "a newer version exists", but the old passage can't be reopened.

**Delete blanks the answers too.** An answer repeats facts from its sources, so wiping only the quotes would leave the content behind. Answers that cited a deleted document are replaced with a note saying so.

**OpenAI's free daily tokens require data sharing.** This was the owner's call for a test project: the free allowance applies only when traffic is shared with OpenAI. For real users this must be switched to a paid, non-sharing project. A daily token budget in the API stops calls before they would be billed.

## What we left out, and why

- **Highlighting inside the PDF itself.** The passage is shown with the quote highlighted, and the original opens at the right page, but there is no overlay on the rendered page.
- **Spreadsheets and slides as inputs.** PDF (scanned too), Word, Markdown, text and photos cover contracts, policies and reports.
- **Page numbers for Word files.** DOCX has no fixed pages; citations show the section instead.
- **Sharing and teams.** Every document belongs to one person.
- **Retries and an orphan sweep for storage deletes.** Delete removes files first and database rows second, so a failure leaves a document you can delete again, never rows pointing at missing files. A nightly sweep would catch anything left behind.
- **End-to-end browser tests and CI.** Unit tests, database tests and the eval exist; a Playwright run of sign-up to delete and a GitHub Actions workflow do not yet.
- **Search in other languages, and a translated interface.** Answers and notes come in 11 languages, but search runs in English (questions are translated first), so a document written in Hindi or Tamil is found less reliably than an English one. The interface itself is English.

## Biggest risks

1. **Privacy of the free AI tier.** With data sharing on, OpenAI may use prompts, which include passages of user documents. Acceptable for a demo with sample files, not for real customers.
2. **Hosting limits.** The API runs the embedding model in memory. Measured locally, the process sits at about 285 MB with the model loaded and peaks around 300 MB while indexing (it reached 680 MB before we turned off ONNX Runtime's memory arena). That leaves little room on a 512 MB free instance for a very large PDF, and the free tier sleeps when idle, so the first request after a pause is slow.
3. **A verified quote is not a proven claim.** Verification proves the quoted words exist in the cited passage, not that the sentence around the marker follows from them. The grader and prompt reduce this; they don't eliminate it.
4. **Unusual layouts.** The PDF reader handles single-column text and ruled or aligned tables. Multi-column pages, rotated tables and forms can come out in the wrong reading order.
5. **One API instance.** The job runner lives in the API process. A crash mid-document is recovered at the next boot, but two instances would need a real queue.
6. **The eval is small.** 15 cases on short documents. A larger set with long, messy, real documents is needed before trusting the numbers.
7. **Prompt injection.** Document text is fenced and labelled untrusted, and the eval includes an injection attempt, but no defence here is absolute.

## Security notes

- Email/password accounts require a verified email; passwords are checked against known breaches; Google sign-in is available.
- Sessions are HTTP-only, `SameSite=Lax` cookies; writes from other sites' origins are refused.
- Rate limits on sign-in, sign-up, password reset, uploads and questions; a daily AI token budget.
- Word files are checked for zip bombs before unpacking; PDFs are page-limited.
- Logs carry ids, sizes and timings only. Questions, answers, passages, saved web addresses and SQL parameters are never logged.
- Saving a web link can't be used to reach our own network: every address the name resolves to is checked against private and reserved ranges, the connection is pinned to the checked address, and each redirect is checked again.

## AI setup

Built with **Claude Code** (Claude Opus 5.5) in the desktop app. **Codex CLI** generated the first homepage illustrations; the redesign replaced them with paper visuals drawn in HTML and CSS.

- [`CLAUDE.md`](CLAUDE.md): the project rules loaded into every session: tenant isolation, no document content in logs, grounded answers, current versions only, delete means gone, and document text is untrusted. Also the UI rules (16px body text, one accent colour, reduced motion).
- [`apps/web/AGENTS.md`](apps/web/AGENTS.md): tells the agent to read the bundled Next.js 16 docs before using an API, because this version differs from older training data.
- [docs/ai/PROMPTS.md](docs/ai/PROMPTS.md): the product's prompts, and why each rule is there.
- Way of working: plan first ([docs/plan](docs/plan/IMPLEMENTATION_PLAN.md)), decisions recorded ([docs/decisions](docs/decisions/DECISIONS.md)), every phase verified in a real browser and against the real database before committing.

### Where the AI was wrong, and how we caught it

The AI wrote Row Level Security policies with `FORCE ROW LEVEL SECURITY` and treated tenant isolation at the database level as done. Before any feature code existed, we ran a test against the real Neon database: user B created a session and could read and write user A's document. Neon's default owner role has `BYPASSRLS`, which overrides even `FORCE`. The fix was a dedicated `NOLOGIN NOBYPASSRLS` role that every request switches to (`SET LOCAL ROLE viq_app`), and the cross-user test stays in the suite as `apps/api/src/db/rls.test.ts`. The lesson we kept: a security property isn't real until a test tries to break it.

Every other case is in the running log, [docs/ai/AI_MISTAKES.md](docs/ai/AI_MISTAKES.md). Two more from the chat work: deleting a document that had been cited failed a foreign-key check (found by deleting one in the live app), and error logs could have printed document text through SQL parameters (found in the security review).

## Repository

| Path              | What                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| `apps/web`        | Next.js 16 (App Router, static export), Tailwind CSS v4, shadcn/ui, GSAP                                             |
| `apps/api`        | Express 5, Better Auth, Drizzle ORM, ingestion, retrieval and answering                                              |
| `packages/shared` | Zod schemas and types for every request and response                                                                 |
| `samples/`        | Fictional documents for trying the app and for the eval                                                              |
| `docs/`           | Plan, engineering notes, decisions, eval results, RAG guide, AI setup, [deployment runbook](docs/runbooks/DEPLOY.md) |
