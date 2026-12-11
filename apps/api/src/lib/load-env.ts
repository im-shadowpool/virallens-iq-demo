import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Loads the repo-root `.env` into process.env (both apps share one file).
 * Values already set in the real environment win, which is what hosts like Render expect.
 */
export function loadRootEnv(): void {
  const candidates = [resolve(process.cwd(), ".env"), resolve(process.cwd(), "../../.env")];
  for (const file of candidates) {
    if (existsSync(file)) {
      process.loadEnvFile(file);
      return;
    }
  }
}
