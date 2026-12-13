import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb, type Db } from "./db/client";
import { users } from "./db/schema";

export const DEMO_COOKIE = "demo_user";
export const DEFAULT_DEMO_USER = "maya";

/** Demo identity only: whoever is picked in the switcher. No auth. */
export async function getCurrentUser() {
  const id = (await cookies()).get(DEMO_COOKIE)?.value ?? DEFAULT_DEMO_USER;
  const db = await getDb();
  const [u] = await db.select().from(users).where(eq(users.id, id));
  if (u?.isDemo) return u;
  const [fallback] = await db.select().from(users).where(eq(users.id, DEFAULT_DEMO_USER));
  return fallback;
}

/** The demo user for this id, or null if it isn't a real demo user (unknown, simulated, missing). */
export async function resolveDemoUser(db: Db, id: string | undefined) {
  if (!id || !/^[a-z0-9_-]{1,40}$/.test(id)) return null;
  const [u] = await db.select().from(users).where(eq(users.id, id));
  return u?.isDemo ? u : null;
}

/**
 * For server actions: the acting demo user, or a refusal. No silent fallback to Maya here
 * (pages still fall back, so a stale cookie never shows a broken screen). Not authentication.
 */
export async function requireDemoUser() {
  const jar = await cookies();
  const id = jar.get(DEMO_COOKIE)?.value ?? DEFAULT_DEMO_USER;
  const u = await resolveDemoUser(await getDb(), id);
  if (!u) throw new Error("Unknown demo user");
  return u;
}

export async function getDemoUsers() {
  const db = await getDb();
  return db.select().from(users).where(eq(users.isDemo, true)).orderBy(users.name);
}
