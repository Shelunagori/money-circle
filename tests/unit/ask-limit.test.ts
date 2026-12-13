import { describe, it, expect, beforeAll } from "vitest";
import { createTestDb } from "./helpers";
import { users } from "@/lib/db/schema";
import { logEvent } from "@/lib/events";
import { checkAskQuota, ASK_LIMIT_TEXT } from "@/lib/rag/quota";
import type { Db } from "@/lib/db/client";

let db: Db;
const now = new Date("2026-12-13T15:00:00Z");
beforeAll(async () => {
  db = await createTestDb();
  await db.insert(users).values({ id: "maya", name: "Maya", avatarColor: "#fff", cohort: "circle", joinedAt: now });
  const ask = (client: string, at: Date, outcome = "answer") => logEvent(db, { userId: "maya", name: "question_asked", props: { client, outcome }, at });
  for (let i = 0; i < 3; i++) await ask("browser-a", new Date("2026-12-13T09:00:00Z"));
  await ask("browser-a", new Date("2026-12-12T23:00:00Z"));        // yesterday: doesn't count
  await ask("browser-a", new Date("2026-12-13T10:00:00Z"), "limited"); // refused asks don't count
  await ask("browser-b", new Date("2026-12-13T10:00:00Z"));
});

describe("checkAskQuota", () => {
  it("counts today's asks for this browser only", async () => {
    expect(await checkAskQuota(db, "browser-a", { limit: 5, now })).toEqual({ allowed: true, used: 3, remaining: 2 });
  });
  it("blocks at the limit", async () => {
    expect(await checkAskQuota(db, "browser-a", { limit: 3, now })).toEqual({ allowed: false, used: 3, remaining: 0 });
  });
  it("is per browser, even for the same demo user", async () => {
    expect((await checkAskQuota(db, "browser-b", { limit: 3, now })).used).toBe(1);
  });
  it("resets the next UTC day", async () => {
    expect((await checkAskQuota(db, "browser-a", { limit: 3, now: new Date("2026-12-14T00:01:00Z") })).used).toBe(0);
  });
  it("has a friendly, non-shaming message", () => {
    expect(ASK_LIMIT_TEXT).toMatch(/tomorrow/i);
    expect(ASK_LIMIT_TEXT).not.toMatch(/too many|abuse|blocked|error/i);
  });
});
