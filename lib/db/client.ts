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
 * Both are exposed through the same Drizzle query API.
 */
export function getDb(): Promise<Db> {
  cached ??= (async () => {
    if (process.env.DATABASE_URL) {
      return drizzlePg(postgres(process.env.DATABASE_URL, { prepare: false }), { schema }) as unknown as Db;
    }
    const client = new PGlite(path.join(process.cwd(), process.env.PGLITE_DIR || ".pglite"), { extensions: { vector } });
    const db = drizzlePglite(client, { schema });
    await migratePglite(db, { migrationsFolder: MIGRATIONS });
    return db;
  })();
  return cached;
}
