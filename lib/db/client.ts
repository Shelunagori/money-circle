import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = ReturnType<typeof drizzlePglite<typeof schema>>;

const MIGRATIONS = path.join(process.cwd(), "db/migrations");

/** Fresh in-memory Postgres (pgvector enabled) with migrations applied. Used by tests. */
export async function createTestDb(): Promise<Db> {
  const client = new PGlite({ extensions: { vector } });
  const db = drizzlePglite(client, { schema });
  await migratePglite(db, { migrationsFolder: MIGRATIONS });
  return db;
}

let cached: Promise<Db> | undefined;

/**
 * App database. DATABASE_URL set → Postgres (Supabase). Otherwise a file-backed PGlite in ./.pglite.
 * Both are exposed through the same Drizzle query API. FORCE_PGLITE=1 (set by e2e) ignores DATABASE_URL,
 * so tests can never reach a hosted database even when .env.local points at one.
 */
export const databaseUrl = () => (process.env.FORCE_PGLITE ? "" : process.env.DATABASE_URL ?? "");
export function getDb(): Promise<Db> {
  cached ??= (async () => {
    const url = databaseUrl();
    if (url) {
      return drizzlePg(postgres(url, { prepare: false }), { schema }) as unknown as Db;
    }
    const client = new PGlite(path.join(process.cwd(), process.env.PGLITE_DIR || ".pglite"), { extensions: { vector } });
    const db = drizzlePglite(client, { schema });
    await migratePglite(db, { migrationsFolder: MIGRATIONS });
    return db;
  })();
  return cached;
}
