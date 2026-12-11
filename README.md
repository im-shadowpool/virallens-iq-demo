# ViralLens IQ

Upload your documents. Ask in plain language. Get answers you can verify: every claim links to the exact passage it came from, and when the documents don't say, the app says so.

> Work in progress. The full README (how it works, decisions and trade-offs, what we left out, biggest risks) is written in Phase 7. Until then, see [docs/](docs/README.md).

## Run it locally

Requirements: Node 22+ and pnpm.

1. Install packages:

   ```powershell
   pnpm install
   ```

2. Copy `.env.example` to `.env` and fill in the values (each one says where to get it).
3. Create the database tables:

   ```powershell
   pnpm db:migrate
   ```

4. Start the web app (http://localhost:3000) and API (http://localhost:4000):

   ```powershell
   pnpm dev
   ```

The home page shows which services are connected while you fill in `.env`.

## Repository

| Path              | What                                                    |
| ----------------- | ------------------------------------------------------- |
| `apps/web`        | Next.js 16, Tailwind CSS v4, GSAP                       |
| `apps/api`        | Express 5, Drizzle ORM, Postgres + pgvector             |
| `packages/shared` | Types and Zod schemas shared by both apps               |
| `docs/`           | Plan, engineering notes, decisions, RAG guide, AI setup |
