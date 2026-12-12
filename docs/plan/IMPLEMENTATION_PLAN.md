# Implementation plan

Product name: **ViralLens IQ**. Hosts: web on `iq.devshadow.space`, API on `api.iq.devshadow.space` (Render). See [DECISIONS.md](../decisions/DECISIONS.md).

We build in phases. Each phase ends with something that runs, a commit history that tells its story, and your approval before the next phase starts.

---

## The brief, in one table

The brief gives six user complaints. Each one becomes a feature we can show in the demo.

| What users said                                                                          | What we build                                                                                                                                                                                                                                                       | Where          |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| "A wrong answer is worse than no answer, and I need to see where each answer came from." | Every claim carries a numbered citation. Citations open the source page with the passage highlighted. Quotes are checked word-for-word against the source. When the evidence is weak the app says **"I couldn't find this in your documents"** instead of guessing. | Phase 4        |
| "My documents are private."                                                              | Every row carries `user_id`, and Postgres Row Level Security enforces it as a second lock. The storage bucket is private, with short-lived signed links. The AI provider doesn't train on our data. Logs never contain document text.                               | Phases 1, 3, 6 |
| "I often upload a newer version."                                                        | Documents have versions. Only the current version is searchable. Older answers show a "cites v1, now replaced by v2" badge.                                                                                                                                         | Phase 3        |
| "My files are long PDFs full of tables."                                                 | Parsing that understands layout. Tables are kept whole as Markdown tables, never cut in half. Pages heavy with tables or scans get a vision-model pass. Page numbers are kept for every chunk.                                                                      | Phase 3        |
| "Half my documents were written by other people."                                        | An automatic **Document Brief** on upload: summary, key parties, dates and numbers, outline, suggested questions. Also: document text is treated as untrusted, so injected instructions inside a file are ignored.                                                  | Phases 3, 4    |
| "When I delete something, I expect it to be gone."                                       | A real hard delete: the file, every version, chunks, embeddings and the brief. Chats that quoted it get the quotes removed, or deleted entirely if you choose. A test proves nothing is left.                                                                       | Phases 3, 6    |

---

## Phase 0: Plan and decisions

**Status: done.**

- [x] Read the brief, research the stack, write the plan, engineering notes and RAG guide
- [x] Install pnpm
- [ ] **You:** approve the plan and answer the open decisions in [DECISIONS.md](../decisions/DECISIONS.md)
- [ ] **You:** create the accounts we'll need (list at the end of this file)

**Done when:** every decision in DECISIONS.md has an answer.

---

## Phase 1: Foundation, brand and design system

**Status: done.**

Goal: a monorepo that starts with one command, a real database schema, and the brand.

1. **Repository**: `git init`, pnpm workspaces + Turborepo, Biome for lint and format, TypeScript strict everywhere, `.env.example` files (no secrets in the repo, checked by a pre-commit hook).
2. **apps/api**: Express 5 + TypeScript. Structure: routes → controllers → services → repositories. Zod checks every request. `pino` logging with document text redacted. `/health` endpoint. Central error handler.
3. **apps/web**: Next.js 16 (App Router) + Tailwind CSS v4 + GSAP. Fonts, colour tokens, spacing, motion tokens. Body text is 16px on every screen size.
4. **packages/shared**: Zod schemas and types shared by web and API, so the two can't drift apart.
5. **Database**: Postgres + pgvector, schema and migrations with Drizzle ORM (full data model in ENGINEERING_NOTES.md §3). Row Level Security policies.
6. **One command**: `pnpm dev` starts web and API together against the Neon database (no local database).
7. **Brand**: final name, SVG logo (mark + wordmark), favicon, OG image, colour palette, type scale. Design skills used: `impeccable`, `design-taste-frontend`, `high-end-visual-design`.
8. **Docs**: `CLAUDE.md` at the repo root (project rules for the AI), `docs/ai/AI_MISTAKES.md` log started.

**Done when:** `pnpm dev` serves a styled placeholder page and a healthy API connected to the database; migrations run; logo and tokens exist.

---

## Phase 2: Authentication

**Status: done** (Google sign-in needs its redirect URI added in Google Cloud for each environment).

Goal: anyone can sign up, verify their email, sign in with email+password or Google, reset a password, and sign out.

1. **Better Auth** on the API (Drizzle adapter, sessions in Postgres, httpOnly secure cookies).
2. Email + password: sign-up, **email verification**, sign-in, forgot/reset password. Emails sent with **Resend** using branded React Email templates.
3. **Google sign-in** (OAuth).
4. Rate limiting on auth routes; rules for password strength.
5. Web: sign-in / sign-up / verify / reset pages with real form states (loading, error, success); protected `/app` routes; session-aware header.
6. Cookie strategy that works when web and API live on different hosts (ENGINEERING_NOTES.md §7).

**Done when:** a new user can sign up, receive the email, verify, sign in with either method, and reach an empty `/app` that's protected from signed-out users.

---

## Phase 3: Documents and ingestion

**Status: done, with changes:** no vision pass for scanned pages; progress is polled instead of SSE; the delete dialog has no choice (see D7). Verified live: upload, brief, v2 swap, delete leaves zero objects and zero chunks.

Goal: upload, process, version and delete documents, with live progress.

1. **Upload**: drag and drop, several files at once, size and type limits checked by real file bytes (not just the extension). Files go to **Cloudflare R2**, private, under `users/{userId}/...`.
2. **Background jobs**: an in-process job runner, started by the upload itself; each job's stage is saved in Postgres, and unfinished jobs restart when the API boots. (No Redis, and no polling that would keep Neon awake.) Stages: `queued → parsing → chunking → embedding → briefing → ready` (or `failed` with a readable reason and a retry button).
3. **Parsing**: PDF (text with positions per page via `unpdf`/pdf.js), DOCX (`mammoth`), TXT and Markdown. Table detection; pages heavy with tables or scanned go through a vision model to Markdown (cost-capped per document).
4. **Chunking**: structure-aware (headings, paragraphs), tables kept whole, heading trail attached to each chunk, page range kept.
5. **Embeddings** stored in pgvector, plus a full-text search column for keyword search.
6. **Versioning**: uploading a file with the same name (or choosing "upload new version" on a document) creates v2. Only the current version is searchable. Identical re-uploads are spotted by checksum.
7. **Document Brief**: summary, document type, key parties, dates and figures, outline, 5 suggested questions.
8. **Delete**: hard delete of the file and every version from R2 and the database; dialog lets you choose "remove quotes from chats" or "delete chats that used it".
9. **Library UI**: document list with live status (Server-Sent Events), progress animation per stage, version history, brief view.

**Done when:** a 100-page PDF with tables uploads, processes, shows its brief; uploading v2 swaps it in; deleting it leaves zero rows and zero objects (checked by a script).

---

## Phase 4: RAG chat

**Status: done, with changes:** grader scores 0 to 3; answers appear after quote verification instead of streaming tokens; the source panel shows the highlighted passage and opens the PDF at the page instead of an in-app PDF viewer.

Goal: ask questions, get streamed answers with citations you can check, or an honest "not found".

1. **Query rewrite**: turns a follow-up ("what about the second one?") into a standalone question using the chat history.
2. **Hybrid retrieval**: vector search + keyword search, merged with Reciprocal Rank Fusion, limited to the user's current versions (and to chosen documents if the chat is scoped).
3. **Reranking**: the fast OpenAI model rescores the top ~30 and keeps the best ~6 to 8.
4. **Abstain gate**: if the best rerank score is under a calibrated threshold, answer "I couldn't find this in your documents", show the closest passages, and suggest how to rephrase.
5. **Grounded generation**, streamed: the model must cite `[n]` for each claim and may only use the given passages. Document text is fenced as untrusted data.
6. **Citation check** after streaming: every `[n]` must point at a passage we actually sent; quoted text must appear in that passage. Bad citations are stripped and the answer is flagged.
7. **Chat UI**: streaming tokens, a visible retrieval trace ("Searching 4 documents → 18 passages → using 6"), citation chips, a sources panel with a PDF viewer that jumps to the page and highlights the passage, copy answer, conversation history, scope picker (all documents / selected ones), suggested questions from briefs.

**Done when:** on our test documents, answers cite the right page; out-of-scope questions are refused; follow-ups work; citations open the exact passage.

---

## Phase 5: Homepage and motion

**Status: done** (built before Phase 3). Lighthouse not yet measured; command palette not built.

Goal: a landing page and app polish that make people stop scrolling.

1. **Homepage**: hero with an animated demo of a question being answered with citations; how-it-works told through scroll (GSAP ScrollTrigger); trust section (privacy, versions, delete); a CTA. Skills: `gpt-taste` (GSAP), `design-taste-frontend`, `impeccable`.
2. **App micro-interactions**: upload "document being read" animation, streaming cursor, citations flying into the sources panel, smooth panel transitions.
3. Respect `prefers-reduced-motion`; keep good Core Web Vitals (`cloudflare:web-perf` skill).
4. Responsive down to phone width; empty states, loading skeletons, error states for every screen; keyboard shortcuts and a command palette.

**Done when:** Lighthouse performance and accessibility ≥ 90 on the homepage; all motion has a reduced-motion fallback.

---

## Phase 6: Quality, security and evaluation

**Status: mostly done:** `pnpm eval` (15/15 on two runs), unit and database tests, manual security review with fixes. Not built: Playwright end-to-end tests and CI.

1. **RAG evaluation**: a small set of test documents with known questions and answers, including questions that _should_ be refused. `pnpm eval` reports retrieval hit rate, citation accuracy, and correct refusals. We use it to tune chunk size and the abstain threshold, and we put the numbers in the README.
2. **Tests**: Vitest unit tests (chunking, citation check, RRF), Supertest API tests (tenant isolation: user B can never read user A's anything), Playwright end-to-end smoke test (sign up → upload → ask → cite → delete).
3. **Security pass**: `/security-review`, upload checks, rate limits, CORS, headers (helmet), prompt-injection test documents, deletion completeness test.
4. Error monitoring hooks and structured logs without document content.

**Done when:** all tests pass in CI (GitHub Actions); eval numbers recorded.

---

## Phase 7: Ship

**Status: README, AI setup and demo script written. Deployment config and runbook ready ([DEPLOY.md](../runbooks/DEPLOY.md)); the account steps are with the owner.**

1. Deploy: Neon (database), R2 (files), Render (API), Cloudflare (web, as static files).
2. **README** with every section the brief asks for: how to run, how it works, decisions and trade-offs, what we left out and why, biggest risks.
3. **AI setup** doc: CLAUDE.md, main prompts, and the "where the AI was wrong and how we caught it" story (from the running log).
4. Demo video script: a 2-minute demo, then the one decision we'd defend hardest (proposed: _refusing to answer is a feature_: the abstain gate plus word-for-word citation checks).

---

## Phase 8: Accounts, storage and richer answers

**Status: done.** Built and checked in the browser at desktop and phone width; `pnpm eval` still 15/15.

1. **Settings** (`/app/settings?tab=`): General (name, theme), Answers (language, length, tables and visuals, follow-ups, personal instructions), Storage, Account (sign-in methods, password, sessions, delete account), Privacy (what we store, delete all chats).
2. **5 GB private cloud storage** per account, counting every version, enforced in the upload transaction. Meter in the sidebar, breakdown in Settings.
3. **Delete my account**: password (or a fresh session for Google sign-in), storage objects first, then every row, then the user.
4. **OCR** for scanned PDF pages and photos (PNG, JPEG, WebP), with page numbers kept for citations.
5. **Notes**: short notes, one-page summary, study guide, visual summary, in any supported language; download as PDF (browser print) or Word.
6. **Tables and infographics in answers**: Markdown tables for comparisons; stat tiles, bar charts, timelines and steps whose every figure is checked against a verified citation.
7. **Research mode**: the grounded answer as before, plus a separate, labelled "Beyond your documents" section from web search with links. Only the question is searched.
8. **Indian languages**: answers and notes in English, Hindi, Bengali, Telugu, Marathi, Tamil, Gujarati, Kannada, Malayalam, Punjabi or Odia; questions in those languages are translated to an English search query.

---

## Phase 9: Dashboard revamp

**Status: built; typecheck, lint, tests (81) and the static build pass. Not yet clicked through in a browser.**

1. **Shell**: no top header on desktop. The sidebar holds its own open/close toggle (Ctrl B), animated Phosphor icons, New chat and Library, a Spaces group, Pinned and Recents. Phones get a slim bar with the page name. The browser tab shows the page's name (the chat's title in a chat).
2. **Chats**: each chat in the sidebar has a ⋯ menu: Pin, Rename, Archive (with Undo), Delete. Delete is no longer on the chat screen. `conversation.pinned_at` / `archived_at` (migration 0008) and `PATCH /api/chat/conversations/:id`; archived chats are listed in Settings › Data controls.
3. **Library as a drive**: spaces are folders, files are cards with a paper preview. Search by name, filter by type, sort (newest, oldest, name, size). One "New" menu (space, upload, web page); drop files anywhere, drop onto a folder to upload into that space, drag a file onto a folder to add it. A space opens as a folder inside the library (`/app?space=`) with its files, instructions, suggested questions, chats and the notes of its documents. The separate Spaces and Notes pages are gone (old links forward).
4. **Chat**: the question box stays docked at the bottom; the greeting and "Search in" sit in the middle and suggested questions just above the box. A sent question rises from the box into the thread; answers fade in. Lighter progress steps, animated expand and collapse, file icons in the document picker, a thin custom scrollbar on the language list. Voice input: no pulse; heard words stay grey until you keep (✓) or discard (✕) them.
5. **Popups**: one reusable `Modal` (header with close, scrolling body, footer) for every dashboard dialog. Settings is a popup (General, Personalization, Storage, Data controls, Account); "Largest documents" was removed from Storage.
6. **Review round**: files move between folders (dragged onto a space, or onto "Library" in the breadcrumb; `POST /api/documents/move`), and the top level shows only loose files while search looks everywhere. Favourites (`document.starred_at`, migration 0009) show at the top of the library and of each space. New-chat plus buttons on Recents and on each space in the sidebar. Spaces lose "Questions to start with"; they get New chat and New note. Documents show the four kinds of notes as one-click choices. Answers have read-aloud (the browser's own speech) and a Short / Balanced / Detailed picker by the question box. Follow-ups keep the conversation's subject, and when the documents don't answer, the reply says what's missing and gives the related cited facts they do hold (same verification gate). Settings follow ChatGPT's layout with dropdowns. Higher contrast in both themes; dark buttons are white on blue.
7. **Richer answers**: the answer prompt now offers an infographic whenever cited passages hold figures, dates or steps (still checked against verified citations). Answers stay on `gpt-5.4-mini`: the OpenAI project has no access to `gpt-5.4` (403).

---

## Accounts you'll need to create (free tiers)

| Service                          | Used for                               | When                            |
| -------------------------------- | -------------------------------------- | ------------------------------- |
| GitHub                           | Repository, CI                         | Phase 1                         |
| Neon                             | Postgres + pgvector                    | Phase 1                         |
| Cloudflare                       | R2 storage, web hosting                | Phase 3 (R2), Phase 7 (hosting) |
| Google Cloud Console             | OAuth client for Google sign-in        | Phase 2                         |
| Resend                           | Auth emails                            | Phase 2                         |
| OpenAI API key (data sharing on) | Answers, reranking, vision, embeddings | Phase 3                         |
| API host (see D3)                | Running the Express API                | Phase 7                         |

I'll give exact click-by-click steps for each one when we reach its phase. You paste keys into your local `.env`; they never go in the repo.
