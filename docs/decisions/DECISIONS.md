# Decisions for your approval

Each decision has options and a recommendation. Reply with the letter (e.g. "D2: A") or your own choice.

---

## D1. Product name: decided

**ViralLens IQ** (your choice). Repo and package name: `virallens-iq`.

Logo direction for Phase 1: the **Q is a lens**. Its tail is a magnifier handle, and a small citation dot sits where light catches the glass. It says "look closely at your documents, and see where the answer came from". It works as a favicon at 16px and animates well (the lens ring draws itself, the dot drops in like a citation). I'll design 3 versions in Phase 1 and you pick one.

---

## D2. AI provider: decided, **OpenAI only** (see "Final choice" at the end of this section)

RAG has three AI jobs. Here's what each needs:

| Job                                                 | Needs an external API?                                                                  | Recommendation                                                                                                                             |
| --------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Embeddings** (turn text into numbers for search)  | No, but free APIs are easier                                                            | **Cloudflare Workers AI `bge-m3`**: free (10,000 "neurons"/day ≈ 9M tokens/day), multilingual, same Cloudflare account you're using anyway |
| **Reranking** (score passages against the question) | No, but free APIs are easier                                                            | **Cloudflare Workers AI `bge-reranker-base`**: free from the same allowance                                                                |
| **Generation** (write the answer)                   | **Yes.** A model good enough to write careful, cited answers can't run on a free server | See options below                                                                                                                          |

Generation options:

| Option                                               | Cost                                                    | Privacy                                                                                                                                                            | Reliability while interviewers test it                                                                                                                     |
| ---------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. OpenAI API, small model** (recommended)         | Pennies. Likely under $2–3 for all building and testing | API data isn't used for training by default                                                                                                                        | High, no tight daily limits                                                                                                                                |
| B. Groq free tier (open models like Llama / gpt-oss) | Free                                                    | Not used for training                                                                                                                                              | **Risky**: about 1,000 requests and ~200K tokens per day per model, and limits change. A few interviewers uploading files could hit the cap and see errors |
| C. Gemini **free** tier                              | Free                                                    | **Not acceptable.** Google's terms let free-tier prompts and files be used to improve products and read by human reviewers. That breaks "my documents are private" | High                                                                                                                                                       |
| D. Gemini **paid** (billing on)                      | Pennies                                                 | OK (paid usage isn't used for training)                                                                                                                            | High                                                                                                                                                       |

| **E. Cloudflare Workers AI** (`gpt-oss-120b`) | Free up to 10,000 neurons/day, then $0.011 per 1,000 neurons (needs the $5/month Workers Paid plan to go past the free amount) | Cloudflare doesn't train models on customer data | Medium: free allowance ≈ 50 questions + a few documents per day |

Using the Gemini free tier for private documents would be a mistake an interviewer could spot, and avoiding it is a good point to make in the README.

### Option E in detail (you asked for more on this)

Workers AI isn't only embeddings: it also runs full chat models on Cloudflare's GPUs, including **OpenAI's open-weight `gpt-oss-120b`** (128K context, strong at following instructions) and **Llama 3.3 70B**. Everything is billed in "neurons", Cloudflare's unit of GPU work. Every account gets **10,000 neurons free per day**, reset at 00:00 UTC; past that, requests fail with an error on the free plan.

Rough cost of our work in neurons (my arithmetic from Cloudflare's price table, `gpt-oss-120b`: 31,818 neurons per 1M input tokens, 68,182 per 1M output tokens):

| Action                                                                                    | Tokens (rough)    | Neurons  |
| ----------------------------------------------------------------------------------------- | ----------------- | -------- |
| One question (rewrite + embed + rerank 30 passages + answer from ~4.5K tokens of sources) | ~5K in, ~450 out  | **~200** |
| Ingest one ~100-page document (embeddings)                                                | ~60K              | ~65      |
| Document Brief for that document                                                          | ~20K in, ~800 out | ~700     |

So the free 10,000/day is about **50 questions and 4–5 new documents per day**. That's plenty while we build, and probably enough for interviewers. If it runs out mid-demo, users see errors.

### Final choice (2026-12-11, your decision): **OpenAI only**

No Cloudflare Workers AI and no Groq. Everything AI goes through your OpenAI account, using the models OpenAI gives free daily tokens for. This is a test project, not a public product, so you're accepting the data-sharing trade-off below.

| Job                                          | Model (set in `.env`, easy to change)                                                                                 | Free daily group                                                                        |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Writing answers                              | `OPENAI_CHAT_MODEL` (default `gpt-5.4-mini`)                                                                          | Small-model group                                                                       |
| Question rewrite, reranking, document briefs | `OPENAI_FAST_MODEL` (default `gpt-5.4-nano`)                                                                          | Small-model group                                                                       |
| Tables and scanned pages (vision)            | `OPENAI_VISION_MODEL` (default `gpt-5.4-mini`)                                                                        | Small-model group                                                                       |
| Embeddings                                   | **Local `bge-small-en-v1.5`** inside the API (update 2026-12-11: the OpenAI project returns 403 for embedding models) | Free. `EMBEDDINGS_PROVIDER=openai` switches back if you enable `text-embedding-3-small` |

You'll paste the exact free model names you have; the defaults above are placeholders until then.

How the free tokens work (from OpenAI's help page): the project must have **data sharing turned on**, the account needs a **positive balance**, and anything above the daily amount is billed at normal prices. Daily amounts on the "Build" level: 2.5M tokens for the small-model group, 250K for the large-model group, reset at 00:00 UTC.

Guard rails we build in:

- The app counts tokens per day and stops at `AI_DAILY_TOKEN_BUDGET` (default 2,000,000) with a friendly "daily limit reached" message, so a busy test day can't run up a bill.
- **Reranking without a reranker API**: OpenAI has no reranker model, so the fast model scores the top passages for relevance (an "LLM reranker"). Same job, same abstain gate.
- README honesty: we'll say that the test deployment shares API traffic with OpenAI, and that a real launch would turn sharing off (normal paid usage) or use a provider that doesn't keep data. That's an easy point to defend in the interview.

---

## D3. Where does the Express API run? Decided: **Render (free)**

Free instances sleep after ~15 minutes idle; the UI shows a "waking up" state for the first request. Render's free plan allows custom domains, so the API gets a `devshadow.space` subdomain (see D4).

| Option                             | Cost                                           | Notes                                                                                                                                                                                                                                                 |
| ---------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Render** (recommended)        | Free tier                                      | Easy deploy from GitHub. Free instances sleep after ~15 min idle, so the first request takes ~30–60s to wake up. Fine for a demo; we add a "waking up" state in the UI. 512 MB RAM is enough because embeddings run on Workers AI, not in our process |
| B. Railway / Fly.io                | ~$5/month                                      | No sleeping, smoother demo                                                                                                                                                                                                                            |
| C. Cloudflare Workers / Containers | Workers free; Containers need the $5 paid plan | Express can run on Workers now, but its CPU time limits don't suit PDF parsing and a background job worker                                                                                                                                            |

---

## D4. Domain: decided, **a subdomain of `devshadow.space`** (DNS on Cloudflare)

Proposed layout (tell me if you want different names):

| Host                      | Points to                                               |
| ------------------------- | ------------------------------------------------------- |
| `iq.devshadow.space`      | Web app (Cloudflare)                                    |
| `api.iq.devshadow.space`  | Express API (Render custom domain)                      |
| `mail.iq.devshadow.space` | Resend sending domain (DNS records added in Cloudflare) |

Both web and API are under the same site (`devshadow.space`), so auth cookies are first-party and the cookie problem in ENGINEERING_NOTES §7 goes away. Sign-up emails come from something like `no-reply@mail.iq.devshadow.space` and reach any inbox.

<details><summary>Original question, kept for the record</summary>

Needed for two things:

1. **Resend** can only send sign-up and password-reset emails to _anyone_ after you verify a domain. Without one it only sends to your own email, so interviewers couldn't sign up with email+password (Google sign-in would still work).
2. Clean cookies between web and API (we can work around this with the proxy in ENGINEERING_NOTES §7).

Options: **A.** Use a domain you already own. **B.** Buy a cheap one (~$10/yr, e.g. through Cloudflare Registrar). **C.** No domain: email+password works only for your own address during the demo, and Google sign-in is the main path for testers.

Recommendation: **A or B.**

</details>

---

## D5. File storage: decided, **Cloudflare R2**

**Cloudflare R2** (recommended, and what you suggested): yes, it supports this well. S3-compatible API, 10 GB free, no fees for downloads, private by default, signed URLs. We use the standard AWS S3 SDK pointed at R2, so we're not locked in.

Nothing to decide unless you prefer something else.

---

## D6. Database: decided, **Neon only, no local database, no Docker**

Neon supports pgvector on the free plan (HNSW indexes included). Free plan: 1 GB storage per project, 100 compute-hours per month, sleeps after 5 minutes idle, 10 branches. You'll put the connection strings in `.env` (see `.env.example`).

Things to know:

- 1 GB is plenty for testing: one chunk with its embedding is roughly 5–6 KB, so ~150,000 chunks fit (thousands of long PDFs).
- Optional safety net: Neon "branches" are free, instant copies. A `dev` branch lets us test migrations without touching the main database. Not required; tell me if you want it.

<details><summary>Original question, kept for the record</summary>

### Install Docker Desktop?

Docker isn't on this machine. It lets `docker compose up` run a local Postgres, and gives reviewers a true "one command starts everything".

- **A.** Install Docker Desktop (big install, needs admin rights and WSL2; you install it yourself, I'll give steps).
- **B.** Skip Docker; develop against a free Neon database branch. Reviewers use the deployed URL. (Recommended if you'd rather not install it; the brief accepts "a deployed URL **or** one command".)

</details>

---

## D7. What happens to chats when a document is deleted? Decided while building: **stricter than A**

Built: deleting a document wipes the quotes **and** replaces the text of every answer that cited it with "This answer quoted a document that has since been deleted, so its text was removed." The rest of each chat stays. Reason: an answer repeats the document's facts, so removing only the quotes would leave the content behind, which breaks "delete means gone". There is no choice in the dialog; the dialog says what will happen.

Options as originally proposed:

- **A.** (recommended) Ask in the delete dialog: "Remove quotes from 3 chats" (default) or "Delete those 3 chats".
- B. Always delete the chats.
- C. Always keep chats but remove quotes.

---

## D8. Which file types in v1? Decided: **A**

- **A.** (recommended) PDF, DOCX, TXT, Markdown. Covers contracts, policies, manuals, reports.
- B. Also spreadsheets (XLSX/CSV) and images (OCR). More work, better as a v2 feature (see ROADMAP_V2.md).

---

## Already decided (tell me if you disagree)

| Area        | Choice                                                        | Why                                                                                                                     |
| ----------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Language    | TypeScript everywhere                                         | Brief                                                                                                                   |
| Frontend    | Next.js 16 + Tailwind v4 + GSAP                               | Brief + your request                                                                                                    |
| Backend     | **Express 5** (not Fastify)                                   | The brief names Express; Express 5 is modern; HTTP speed isn't our bottleneck                                           |
| Database    | Postgres + pgvector on Neon                                   | One database for data, vectors, keyword search and the job queue. Fewer moving parts                                    |
| ORM         | Drizzle                                                       | Type-safe, SQL-first, handles vectors                                                                                   |
| Auth        | Better Auth                                                   | Open source, runs inside our Express app, has email/password, verification, reset and Google                            |
| Email       | Resend (HTTP API, not SMTP)                                   | Simpler and more reliable than SMTP; same service                                                                       |
| Jobs        | In-process queue; job state stored in Postgres                | No Redis, and no constant polling that would keep Neon awake and burn its free compute hours (see ENGINEERING_NOTES §4) |
| Monorepo    | pnpm workspaces + Turborepo                                   | Web, API and shared types in one repo                                                                                   |
| Web hosting | Cloudflare, static export (changed while building, see below) | Your choice; static because the web app needs no server                                                                 |

---

## Decisions made while building (2026-12-11)

| Decision                                                                                                  | Why                                                                                                                                                | Trade-off                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Embeddings run locally (bge-small-en-v1.5, 384 dims)                                                      | The OpenAI project returns 403 for embedding models; local is free and keeps document text on our server                                           | Smaller model than OpenAI's; English only; the API process sits at ~285 MB with the model loaded and peaks ~300 MB while indexing (ONNX memory arena off, see AI_MISTAKES) |
| Chunks of ~320 tokens (max 440), 50 overlap                                                               | bge-small reads at most 512 tokens; smaller chunks also give tighter citations                                                                     | More chunks per document; context can be split across passages (overlap and heading trails reduce this)                                                                    |
| Fast-model grader (0 to 3) instead of a 0 to 10 reranker score                                            | A small model is more consistent with four clearly described levels; grade ≥ 2 is the first evidence gate                                          | One extra model call (~2.5 s) per question                                                                                                                                 |
| Answers shown only after quote verification (stages streamed, tokens not)                                 | A streamed sentence could be withdrawn by verification                                                                                             | Feels slower than token streaming; mitigated by live stages                                                                                                                |
| Library progress by polling (1.5 s while processing) instead of SSE                                       | Simple, survives API restarts, stops when nothing is processing                                                                                    | Up to 1.5 s delay in progress updates                                                                                                                                      |
| Superseded versions' chunks are deleted, not kept                                                         | An old version can never be retrieved, even by a query bug                                                                                         | Old citations can't reopen their passage (the stored quote remains)                                                                                                        |
| Writes from other sites' `Origin` refused on documents and chat                                           | Multipart uploads skip the CORS preflight; this backs up SameSite cookies                                                                          | Non-browser clients must omit `Origin` or send ours                                                                                                                        |
| Web app exported as static files, not run with OpenNext                                                   | All data is fetched from the API in the browser, so a Next.js server adds nothing; static files can't cold-start and need no adapter for Next 16.5 | No Cache Components, no `proxy.ts`, no dynamic route segments (the document page is `/app/documents?id=`); private pages render a skeleton first                           |
| Embedding model downloaded during the Render build                                                        | A cold start would otherwise fetch ~35 MB from Hugging Face before the first answer                                                                | Longer builds                                                                                                                                                              |
| "Spaces" for named groups of documents with instructions (not "projects")                                 | Chosen with the user; instructions shape focus and tone only, so a space can't weaken grounding                                                    | One more concept to learn; a document can sit in several spaces, and deleting a space keeps its documents                                                                  |
| Web links are saved as a copy of the page text, not fetched live                                          | Answers and citations must keep pointing at the exact words that were checked                                                                      | A changed page needs re-adding; pages behind a sign-in can't be saved                                                                                                      |
| Voice input via the browser's Web Speech API                                                              | No audio reaches our server and no extra cost; it already handles the user's language                                                              | Chrome sends audio to Google; Firefox has no support, so the mic button is hidden there                                                                                    |
| Quote check ignores apostrophes and quote marks, and re-points a quote found in exactly one other passage | An eval run withheld a correct answer over a quote mismatch; these differences never change the words                                              | Slightly looser than byte-exact; the trace records why any quote failed                                                                                                    |
