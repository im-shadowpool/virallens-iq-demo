/**
 * Builds the static site against the production API and deploys it to Cloudflare.
 *
 *   pnpm --filter @viq/web run deploy
 *
 * NEXT_PUBLIC_API_URL is baked into the files at build time. It is set here, before
 * next.config.ts loads the local .env (which points at localhost and never overrides
 * variables that are already set).
 */
import { spawnSync } from "node:child_process";

process.env.NEXT_PUBLIC_API_URL = process.env.DEPLOY_API_URL ?? "https://api.iq.devshadow.space";
console.log(`Building against ${process.env.NEXT_PUBLIC_API_URL}`);

for (const args of [
  ["next", "build"],
  ["wrangler", "deploy"],
]) {
  const run = spawnSync("pnpm", ["exec", ...args], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (run.status !== 0) process.exit(run.status ?? 1);
}
