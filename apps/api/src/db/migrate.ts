import { resolve } from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { loadRootEnv } from "../lib/load-env";

loadRootEnv();

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL_UNPOOLED (or DATABASE_URL) in .env before running migrations.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  // Run from apps/api (pnpm db:migrate does this), where the drizzle/ folder lives.
  await migrate(drizzle({ client }), { migrationsFolder: resolve(process.cwd(), "drizzle") });
  console.log("Migrations applied.");
} finally {
  await client.end();
}
