import type { Db } from "./client";

/**
 * Runs writes as one unit: all of them, or none (PGlite locally, the Supabase pooler in prod).
 * The transaction exposes the same query API, so services pass it on as a Db.
 */
export const inTx = <T>(db: Db, fn: (tx: Db) => Promise<T>): Promise<T> => db.transaction((tx) => fn(tx as unknown as Db));

/** Postgres unique violation (23505), however deeply the driver or Drizzle wrapped it. */
export function isUniqueViolation(e: unknown): boolean {
  for (let x = e as { code?: string; cause?: unknown } | undefined, i = 0; x && i < 5; x = x.cause as typeof x, i++) {
    if (x.code === "23505") return true;
  }
  return false;
}
