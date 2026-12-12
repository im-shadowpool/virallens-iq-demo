# ViralLens IQ

Upload your documents, ask questions in plain language, and get answers you can check. Every claim carries a numbered citation that opens the exact passage it came from, with the quoted words highlighted. When the documents don't say, the app says so instead of guessing.

## Screenshots

**An answer with its source.** Clicking a citation opens the passage and highlights the quoted words.

![An answer about a security deposit, with the source passage open and the quoted sentence highlighted](docs/screenshots/answer-with-source.png)

**When the documents don't say.** The app says what is missing, and cites only what the documents do contain.

![The app saying the documents don't mention an early termination fee](docs/screenshots/not-in-documents.png)

**Library.** PDF (including scans), Word, Markdown, text and photos.

![The library with three uploaded documents](docs/screenshots/library.png)

**Document brief.** A summary, key facts with page numbers, an outline and questions to start with.

![The brief for a lease, with key facts and suggested questions](docs/screenshots/document-brief.png)

## Features

**Answers you can check**

- Numbered citations on every claim, each checked word for word against its passage.
- A clear "no answer", with the closest passages, when the evidence is too weak.
- Follow-up questions that can be answered from your documents.
- When the documents don't have the answer, an offer to search the web, kept separate from your files.
- Comparisons as tables, plus stat tiles, bar charts, timelines and steps built only from figures found in a source.

**Documents**

- PDF, Word, Markdown, text and photos, including long PDFs with tables.
- Scanned pages and photos are read with OCR (up to 40 pages per file).
- A brief for each document: summary, parties, key facts, outline and suggested questions.
- New versions replace old ones: answers always use the latest.
- Web links saved as documents, with the address kept as the source.
- Notes, one-page summaries and study guides, downloadable as PDF or Word.

**Ways to ask**

- Spaces that group documents under your own instructions.
- Research mode, which adds a separate, labelled section of web findings. Only the question is searched, never document text.
- Answers in English and 10 Indian languages.
- Voice input through the browser's speech recognition.

**Your account**

- Email or Google sign-in.
- Private storage, 5 GB per account.
- Deleting a document erases its files, passages and quotes. You can also delete the whole account.
- Settings for answer language and length, personal instructions and theme.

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

1. **Upload.** The file type is decided by its bytes, not its extension. Limits: 25 MB, 500 pages, 50 documents per user.
2. **Parse.** Lines, headings and tables are rebuilt from the page layout, repeated headers and footers are dropped, and page numbers are kept.
3. **Chunk.** Text is split into passages of about 320 tokens that follow the document's structure. A table row is never cut in half.
4. **Embed.** `bge-small-en-v1.5` runs inside the API and turns each passage into a vector.
5. **Brief.** OpenAI writes the summary, key facts, outline and suggested questions.
6. **Swap in.** The new version becomes the one used for answers, and the old version's passages are removed.

### Answering a question

1. **Rewrite.** A follow-up such as "and in London?" becomes a standalone question.
2. **Search.** Vector search (meaning) and full-text search (exact terms and numbers) run over your current documents, and the two result lists are merged.
3. **Grade.** A fast model scores the best passages. If none of them holds the answer, the app says so.
4. **Write.** The answer model sees only the passages that passed, and must give a short exact quote for every citation.
5. **Verify.** Each quote is searched for in its passage. Unverified citations are removed, and the answer is withheld if fewer than half verify.
6. **Show.** The answer appears as a draft while it is written, then the checked version replaces it. If the check fails, the draft is withdrawn. Clicking a citation opens the passage with the quote highlighted.

## Run it locally

You need Node 22 or newer, pnpm, and free accounts for **Neon** (Postgres with pgvector), **Cloudflare R2** (file storage), **OpenAI** (answers) and **Resend** (sign-up emails). Google sign-in is optional.

Install the dependencies:

```powershell
pnpm install
```

Copy `.env.example` to `.env` and fill it in. Every variable has a comment saying where to get it.

Create the database tables:

```powershell
pnpm db:migrate
```

Start the app:

```powershell
pnpm dev
```

The web app runs on http://localhost:3000 and the API on http://localhost:4000. The first start downloads the embedding model (about 35 MB) once.

To try it, use the files in [`samples/`](samples). Upload `harbor-lease-v1.pdf` and ask about the late fee, then use **Upload new version** with `harbor-lease-v2.pdf` and ask again: the answer changes from $50 to $75.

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

`pnpm test` includes tests against the real database. `pnpm eval` asks 15 questions through the real pipeline and writes [docs/eval/RESULTS.md](docs/eval/RESULTS.md).

## Decisions and trade-offs

| Decision                                                                               | Why                                                                                                                                                | Trade-off                                                                                               |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Say "not in your documents" rather than guess.** This is the one I'd defend hardest. | People make real decisions on these answers. Passages are graded first, the writer can say the evidence is not enough, and code checks the result. | A question worded very differently from the document may get the closest passages instead of an answer. |
| **Quotes, not just citations.**                                                        | A number pointing at a page proves little. A quote can be checked by code and by the reader.                                                       | A correct answer is occasionally held back when its quote is not exact.                                 |
| **Search by meaning and by exact words, then grade.**                                  | Meaning search finds rephrased ideas, word search finds clause numbers and figures.                                                                | One extra model call for every question.                                                                |
| **Embeddings run inside the API.**                                                     | Free, and document text is not sent anywhere for this step.                                                                                        | Uses server memory, so long files take longer to process.                                               |
| **One Postgres database for everything.**                                              | A version swap or a delete happens in one transaction, and Row Level Security is a second privacy lock.                                            | A dedicated vector database may be needed at a much larger scale.                                       |
| **The web app is static files.**                                                       | Free, fast and nothing to maintain on the web side.                                                                                                | Pages load their data in the browser, with a short loading state.                                       |
| **Old versions and deleted files leave completely.**                                   | Answers can never come from content the user replaced or removed.                                                                                  | Old passages cannot be reopened, and answers that quoted a deleted file are replaced with a note.       |

## What I chose not to build, and why

- **Excel and CSV creation.** Comparisons already appear as tables with a source column, and notes download as PDF or Word. A spreadsheet file would lose the link from each figure to its passage, so I want to design that properly first. It is the next thing I would add.
- **Spreadsheets and slides as uploads.** Cells and slides need their own way of citing. PDF, Word, Markdown, text and photos cover contracts, policies and reports.
- **Sharing and teams.** Each document belongs to one person, which keeps privacy simple and strict.
- **Highlighting on the PDF page itself.** The passage is shown with the quote highlighted, and the original opens at the right page.
- **Browser end-to-end tests and CI.** I put the time into answer quality and privacy tests first.
- **A translated interface.** Answers come in 11 languages, while the screens are in English.

## Biggest risks

1. **A checked quote is not a proven claim.** The check proves the quoted words are in the passage, not that the sentence follows from them. That is why every source is one click away.
2. **Privacy on the free AI tier.** This demo shares API traffic with OpenAI, which can include passages from documents. Please use sample files. Real users need a paid project with sharing turned off.
3. **A small free server.** Long PDFs process slowly, and the first request after a quiet period takes longer.
4. **Unusual layouts.** Multi-column pages, rotated tables and forms can be read in the wrong order.
5. **A small evaluation set.** 15 questions on short documents. It needs longer, messier, real documents.
6. **Prompt injection.** Document text is treated as untrusted and tested with an injection attempt, but no defence is complete.

## AI setup

Built with **Claude Code**. I set the direction and reviewed the results, and the AI wrote the code.

- [`CLAUDE.md`](CLAUDE.md): the project rules loaded into every session.
- [`apps/web/AGENTS.md`](apps/web/AGENTS.md): rules for the Next.js app.
- [`docs/ai/PROMPTS.md`](docs/ai/PROMPTS.md): the prompts inside the product and why each rule is there.

### Main prompts I used

Shortened and tidied for grammar:

1. "Build a full-stack app from scratch where anyone can sign up, upload their own documents and chat with them using RAG. Use TypeScript, Next.js and Tailwind CSS, with GSAP for animations. Also write a guide so I can learn RAG while you work."
2. "Use only OpenAI, with the free models I list. Go phase by phase and make sure each one is done properly."
3. "Use custom form controls instead of the default HTML ones, and icons from a real library. Homepage buttons can be expressive, but dashboard buttons should look like normal dashboard buttons."
4. "This is a demo and we are not paying for anything. If the database is asleep, do not keep waking it to check it. What is the best we can do?"
5. "Break long answers into short paragraphs and bullet points. Suggested questions must not lead to no answer. If something is not in the documents, offer to search outside them."

### Where the AI was wrong, and how I caught it

The AI wrote Row Level Security rules with `FORCE ROW LEVEL SECURITY` and assumed the database now kept users apart. Before building features on it, we ran a test against the real database: one user could read and change another user's document. The default database role can bypass these rules. The fix was a separate role without that power, used for every request, and the cross-user test stays in the project (`apps/api/src/db/rls.test.ts`).

The full log is in [`docs/ai/AI_MISTAKES.md`](docs/ai/AI_MISTAKES.md).

## Repository

| Path              | What                                                                     |
| ----------------- | ------------------------------------------------------------------------ |
| `apps/web`        | Next.js 16 (App Router, static export), Tailwind CSS v4, shadcn/ui, GSAP |
| `apps/api`        | Express 5, Better Auth, Drizzle ORM, ingestion, retrieval and answering  |
| `packages/shared` | Zod schemas and types for every request and response                     |
| `samples/`        | Fictional documents for trying the app and for the eval                  |
| `docs/`           | Screenshots, engineering notes, decisions, eval results and AI setup     |
