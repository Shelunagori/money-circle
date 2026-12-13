import { existsSync } from "node:fs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
import path from "node:path";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { databaseUrl } from "@/lib/db/client";

/** Applies db/migrations to the hosted Postgres in DATABASE_URL. Local PGlite migrates itself on startup. */
const url = databaseUrl();
if (!url) {
  console.log("No DATABASE_URL: local PGlite applies migrations automatically. Nothing to do.");
  process.exit(0);
}
const client = postgres(url, { max: 1, prepare: false });
await migrate(drizzle(client), { migrationsFolder: path.join(process.cwd(), "db/migrations") });
console.log("migrations applied");
await client.end();
