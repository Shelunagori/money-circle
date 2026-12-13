import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "./db/client";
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

export async function getDemoUsers() {
  const db = await getDb();
  return db.select().from(users).where(eq(users.isDemo, true)).orderBy(users.name);
}
