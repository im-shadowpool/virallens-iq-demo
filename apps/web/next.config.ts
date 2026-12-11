import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { NextConfig } from "next";

// Both apps share the repo-root .env (see .env.example). Real env vars (e.g. on Cloudflare) win.
const rootEnv = resolve(process.cwd(), "../../.env");
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

/**
 * The web app is plain static files (served by Cloudflare): every page loads its data from the
 * API in the browser, so no Next.js server is needed. Static export doesn't support Cache
 * Components, Partial Prefetching, proxy.ts or dynamic routes, so none are used.
 */
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  reactCompiler: true,
  transpilePackages: ["@viq/shared"],
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
