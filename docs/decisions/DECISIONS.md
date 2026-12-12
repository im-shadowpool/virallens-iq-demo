# Decisions

The main choices behind ViralLens IQ, the options considered and what each one costs.

---

## D1. Product name

**ViralLens IQ**. Repo and package name: `virallens-iq`.

The logo treats the **Q as a lens**: its tail is a magnifier handle, with a small citation dot where light catches the glass. It says "look closely at your documents, and see where the answer came from", and works as a favicon at 16px.

---

## D2. AI provider: OpenAI, with local embeddings

Retrieval needs three AI jobs: embeddings for search, grading passages against the question, and writing the answer. Writing careful, cited answers needs a model that can't run on a free server, so an outside API is required.

Options considered for writing answers:

| Option                                | Why it was or wasn't chosen                                                                                                                         |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **OpenAI API, small models** (chosen) | Reliable, structured output, no tight request limits                                                                                                |
| Groq free tier (open models)          | Low daily request and token limits that could run out during normal use                                                                             |
| Gemini free tier                      | Not acceptable: its terms let prompts and files be used to improve products and be read by human reviewers, which breaks "my documents are private" |
| Gemini paid                           | Suitable, but no advantage over OpenAI here                                                                                                         |
| Cloudflare Workers AI                 | A small free daily allowance, about 50 questions and a few documents                                                                                |

| Job                                                | Model (set in `.env`)                                                                                                                              |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Writing answers                                    | `OPENAI_CHAT_MODEL` (default `gpt-5.4-mini`)                                                                                                       |
| Question rewrite, passage grading, document briefs | `OPENAI_FAST_MODEL` (default `gpt-5.4-nano`)                                                                                                       |
| Scanned pages and photos                           | `OPENAI_VISION_MODEL` (default `gpt-5.4-mini`)                                                                                                     |
| Embeddings                                         | Local `bge-small-en-v1.5` inside the API, because the OpenAI project has no access to embedding models. `EMBEDDINGS_PROVIDER=openai` switches back |

**Data sharing.** This demo uses OpenAI's free daily tokens, which require data sharing to be on. It is a test deployment meant for sample files. A real launch would turn sharing off and pay for usage.

Guard rails:

- The API counts tokens per day and stops at `AI_DAILY_TOKEN_BUDGET` (default 2,000,000) with a "daily limit reached" message, so a busy day can't run up a bill.
- OpenAI has no reranker model, so the fast model grades the top passages. The grade doubles as the first evidence gate.

---

## D3. API hosting: Render (free)

| Option                          | Cost                        | Notes                                                                                                                                                      |
| ------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Render** (chosen)             | Free tier                   | Simple deploys from GitHub and custom domains. Sleeps after about 15 minutes idle, so the first request can take up to a minute; the app explains the wait |
| Railway / Fly.io                | About $5 a month            | No sleeping                                                                                                                                                |
| Cloudflare Workers / Containers | Containers need a paid plan | CPU limits don't suit PDF parsing and background processing                                                                                                |

---

## D4. Domain: a subdomain of `devshadow.space`

| Host                      | Points to                                            |
| ------------------------- | ---------------------------------------------------- |
| `iq.devshadow.space`      | Web app (Cloudflare)                                 |
| `api.iq.devshadow.space`  | API (Render custom domain)                           |
| `mail.iq.devshadow.space` | Sending domain for sign-up and reset emails (Resend) |

Web and API share one site, so sign-in cookies are first-party. A verified sending domain lets anyone sign up with email and password.

---

## D5. File storage: Cloudflare R2

S3-compatible, 10 GB free, no download fees, private by default with short-lived signed links. It uses the standard AWS S3 SDK, so the app isn't locked in.

---

## D6. Database: Neon Postgres only

Neon supports pgvector on the free plan. There is no local database and no Docker: development and deployment both use Neon. 1 GB of storage holds roughly 150,000 passages with their embeddings.

---

## D7. Deleting a document that chats have quoted

Deleting a document wipes the quotes **and** replaces the text of every answer that cited it with a note saying the document was deleted. The rest of each chat stays. An answer repeats the document's facts, so removing only the quotes would leave the content behind, which breaks "delete means gone".

---

## D8. File types

PDF, DOCX, TXT and Markdown came first, covering contracts, policies, manuals and reports. Scanned PDFs, photos and web pages were added later. Spreadsheets and slides are not supported: cells and slides need their own way of citing.

---

## Stack

| Area        | Choice                                  | Why                                                                                  |
| ----------- | --------------------------------------- | ------------------------------------------------------------------------------------ |
| Language    | TypeScript everywhere                   | Required by the brief                                                                |
| Frontend    | Next.js 16, Tailwind CSS v4, GSAP       | Next.js and Tailwind are required by the brief; GSAP for motion                      |
| Backend     | Express 5                               | Required by the brief; HTTP speed is not the bottleneck                              |
| Database    | Postgres with pgvector on Neon          | One database for data, vectors, keyword search and job state                         |
| ORM         | Drizzle                                 | Type-safe, SQL-first, handles vectors                                                |
| Auth        | Better Auth                             | Open source, runs inside the API, with email verification, password reset and Google |
| Email       | Resend (HTTP API)                       | Simpler and more reliable than SMTP                                                  |
| Jobs        | In-process queue, job state in Postgres | No Redis, and no constant polling that would keep the database awake                 |
| Monorepo    | pnpm workspaces and Turborepo           | Web, API and shared types in one repo                                                |
| Web hosting | Cloudflare, static export               | The web app needs no server of its own                                               |

---

## Decisions made while building

| Decision                                                                                                      | Why                                                                                           | Trade-off                                                                                                       |
| ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Embeddings run locally (bge-small-en-v1.5, 384 dimensions)                                                    | Free, and document text stays on the server for this step                                     | A smaller, English-only model. It uses a large share of a 512 MB server, so passages are embedded one at a time |
| Passages of about 320 tokens (max 440), 50 overlap                                                            | The embedding model reads at most 512 tokens; smaller passages also give tighter citations    | More passages per document; context can be split, which overlap and heading trails reduce                       |
| Fast-model grader on a 0 to 3 scale                                                                           | A small model is more consistent with four clearly described levels                           | One extra model call per question                                                                               |
| The answer is shown as a draft while it is written, then replaced by the checked version                      | Reading starts sooner, and only a checked answer is kept or saved                             | Unchecked text is on screen for a few seconds, and is withdrawn if the check fails                              |
| Library progress by polling while processing                                                                  | Simple, survives API restarts, stops when nothing is processing                               | A short delay in progress updates                                                                               |
| Old versions' passages are deleted                                                                            | An old version can never be retrieved, even by a query bug                                    | Old citations can't reopen their passage, though the stored quote remains                                       |
| Writes from other sites' origins are refused on documents and chat                                            | Multipart uploads skip the CORS preflight; this backs up SameSite cookies                     | Non-browser clients must omit `Origin` or send the app's own                                                    |
| Web app exported as static files                                                                              | All data is fetched from the API in the browser, so a Next.js server adds nothing             | No server rendering; pages show a short loading state                                                           |
| Embedding model downloaded during the build                                                                   | A cold start would otherwise fetch it before the first answer                                 | Longer builds                                                                                                   |
| Spaces group documents under your own instructions                                                            | Instructions shape focus and tone only, so a space can't weaken grounding                     | One more concept to learn                                                                                       |
| Web links are saved as a copy of the page text                                                                | Citations must keep pointing at the exact words that were checked                             | A changed page needs adding again; pages behind a sign-in can't be saved                                        |
| Voice input through the browser's speech recognition                                                          | No audio reaches the server and there is no extra cost                                        | Chrome sends the audio to Google; the button is hidden where unsupported                                        |
| The quote check ignores apostrophes and quote marks, and re-points a quote found in exactly one other passage | A correct answer was once withheld over punctuation; these differences never change the words | Slightly looser than byte-exact; the trace records why a quote failed                                           |
