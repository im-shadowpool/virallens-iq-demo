# Deploying ViralLens IQ

| Piece    | Where                                            | Address                        |
| -------- | ------------------------------------------------ | ------------------------------ |
| Web app  | Cloudflare, static files (Workers assets)        | https://iq.devshadow.space     |
| API      | Render, free web service, Singapore              | https://api.iq.devshadow.space |
| Database | Neon, `ap-southeast-1` (Singapore)               | already set up                 |
| Files    | Cloudflare R2, private bucket                    | already set up                 |
| Email    | Resend, sending domain `mail.iq.devshadow.space` | already set up                 |

The web app is plain HTML, CSS and JavaScript (`output: "export"` in `apps/web/next.config.ts`). It talks to the API from the browser, so the API address is baked in at build time. Both live under `devshadow.space`, so the sign-in cookie (`Domain=iq.devshadow.space`, `SameSite=Lax`) is sent to the API without any third-party cookie rules.

Do the steps in order: the web build needs the API address, and Google sign-in needs both addresses.

## 1. Put the code on GitHub

Render deploys from a Git repository. A private repository works; Render asks for access to it.

## 2. API on Render

1. Render Dashboard → **New** → **Blueprint** → pick the repository. Render reads [`render.yaml`](../../render.yaml).
2. It asks for every variable marked `sync: false`. Copy each value from your local `.env`, except:
   - `DATABASE_URL` and `DATABASE_URL_UNPOOLED`: the same Neon strings as local are fine (one database), or a separate Neon branch for production.
   - `BETTER_AUTH_SECRET`: use a **new** value for production, for example from `openssl rand -base64 32`.
3. **Apply**. The build installs, compiles, downloads the embedding model into the build (so cold starts don't fetch it), and runs the database migrations. It takes a few minutes.
4. Check `https://viralens-iq-api.onrender.com/health`. Every service should say `ok` or `configured`.
5. Service → **Settings** → **Custom Domains** → add `api.iq.devshadow.space`. In Cloudflare DNS for `devshadow.space`, add the record Render shows (a `CNAME` named `api.iq` pointing at `viralens-iq-api.onrender.com`), set to **DNS only** (grey cloud) so Render can issue the certificate.
6. When Render shows the domain as verified, `https://api.iq.devshadow.space/health` should answer.

Don't add `corepack enable` to `buildCommand`: Render's `/usr/bin/pnpm` is read-only, so it fails with `EROFS`. The installed pnpm switches to the version in `package.json` by itself.

## 3. Google sign-in

Google Cloud Console → APIs & Services → Credentials → the OAuth client:

- Authorized JavaScript origins: `https://iq.devshadow.space`
- Authorized redirect URIs: `https://api.iq.devshadow.space/api/auth/callback/google` (keep `http://localhost:4000/api/auth/callback/google` for local development)

## 4. Web app on Cloudflare

Once, to connect Wrangler to your Cloudflare account (opens a browser):

```powershell
pnpm --filter @viq/web exec wrangler login
```

Then, for every release:

```powershell
pnpm --filter @viq/web run deploy
```

This builds against `https://api.iq.devshadow.space` (override with `DEPLOY_API_URL`) and uploads `apps/web/out`. The first deploy creates the `iq.devshadow.space` custom domain and its DNS record, because `devshadow.space` is on the same Cloudflare account.

To try the production build locally first:

```powershell
pnpm --filter @viq/web run preview:static
```

## 5. Smoke test

1. Open https://iq.devshadow.space and sign up with email. The verification email arrives from `mail.iq.devshadow.space`.
2. Sign out, sign in with Google.
3. Upload `samples/harbor-lease-v1.pdf`, wait for **Ready**, open it: the brief is filled in.
4. Ask "What is the late fee?": the answer cites the lease and the source panel highlights the table row.
5. Upload `harbor-lease-v2.pdf` as a new version; ask again: $75.
6. Delete the document; its chat answer is blanked.

## What to expect on free plans

- **Cold starts.** Render's free service sleeps after about 15 minutes without requests. The first request then takes 30 to 60 seconds while it starts and loads the embedding model.
- **Memory and CPU.** 512 MB and 0.1 CPU. Passages are embedded one at a time, because groups of 16 ran out of memory here. Indexing is slow (a few minutes for a long PDF), so upload demo files ahead of time. A document that takes the server down three times is marked failed instead of being retried.
- **Neon** sleeps after 5 idle minutes; the first query after that takes about a second. Render's health check uses `/ping`, which skips the database, so an idle API lets Neon sleep. Don't point an uptime monitor at `/health`: each call wakes Neon and uses its free compute hours.
- **No keep-alive pinger.** This is a demo: open the app a couple of minutes before showing it.
- **OpenAI** stops answering for the day once `AI_DAILY_TOKEN_BUDGET` tokens are used; users see a "try again later" message.

## Rolling back

- API: Render → **Events** → pick an earlier deploy → **Rollback**. Migrations only add columns and tables, so older code keeps working.
- Web: `pnpm --filter @viq/web exec wrangler rollback`.
