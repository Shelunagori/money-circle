import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import * as circle from "@/lib/circle/service";
import { POST_DAILY_LIMIT, NUDGE_DAILY_LIMIT, POST_LIMIT_TEXT } from "@/lib/circle/limits";
import type { Db } from "@/lib/db/client";

const day = new Date("2026-12-16T09:00:00Z");
const t0 = new Date("2026-11-01T00:00:00Z");
const MEMBERS = ["maya", "jo", "u1", "u2", "u3", "u4", "u5", "u6", "u7"];
let db: Db;
const minutes = (n: number) => new Date(day.getTime() + n * 60_000);

beforeEach(async () => {
  db = await createTestDb();
  await db.insert(s.users).values(MEMBERS.map((id) => ({ id, name: id, avatarColor: "#fff", cohort: "circle" as const, isDemo: true, joinedAt: t0 })));
  const [c] = await db.insert(s.circles).values({ name: "Ours", createdAt: t0 }).returning();
  await db.insert(s.circleMembers).values(MEMBERS.map((userId) => ({ circleId: c.id, userId, joinedAt: t0 })));
});

describe("daily caps (per user, UTC day), like Ask's", () => {
  it("defaults: 10 posts and 5 nudges a day", () => {
    expect(POST_DAILY_LIMIT).toBe(10);
    expect(NUDGE_DAILY_LIMIT).toBe(5);
  });

  it("the 11th post today is refused calmly; nothing is saved", async () => {
    for (let i = 0; i < 10; i++) expect((await circle.createPost(db, { userId: "maya", kind: "win", body: `Win ${i}`, now: minutes(i) })).status).toBe("posted");
    const r = await circle.createPost(db, { userId: "maya", kind: "win", body: "One more", now: minutes(11) });
    expect(r).toEqual({ status: "limited", reason: POST_LIMIT_TEXT });
    expect(await db.select().from(s.circlePosts)).toHaveLength(10);
  });

  it("resets the next UTC day, and refused attempts don't count", async () => {
    for (let i = 0; i < 10; i++) await circle.createPost(db, { userId: "maya", kind: "win", body: `Win ${i}`, now: minutes(i) });
    for (let i = 0; i < 3; i++) expect((await circle.createPost(db, { userId: "maya", kind: "win", body: "x", now: minutes(20 + i) })).status).toBe("limited");
    const tomorrow = new Date("2026-12-17T00:05:00Z");
    expect((await circle.createPost(db, { userId: "maya", kind: "win", body: "New day", now: tomorrow })).status).toBe("posted");
  });

  it("one person's cap doesn't affect anyone else", async () => {
    for (let i = 0; i < 10; i++) await circle.createPost(db, { userId: "maya", kind: "win", body: `Win ${i}`, now: minutes(i) });
    expect((await circle.createPost(db, { userId: "jo", kind: "win", body: "Mine", now: minutes(30) })).status).toBe("posted");
  });

  it("an amount warning isn't a post: it doesn't use up the cap", async () => {
    for (let i = 0; i < 9; i++) await circle.createPost(db, { userId: "maya", kind: "win", body: `Win ${i}`, now: minutes(i) });
    for (let i = 0; i < 3; i++) expect((await circle.createPost(db, { userId: "maya", kind: "win", body: "Saved $50", now: minutes(10 + i) })).status).toBe("needs_confirm");
    expect((await circle.createPost(db, { userId: "maya", kind: "win", body: "Tenth", now: minutes(20) })).status).toBe("posted");
  });

  it("the 6th nudge today is refused ('daily_limit'); refused nudges don't count", async () => {
    const targets = ["jo", "u1", "u2", "u3", "u4", "u5", "u6"];
    for (let i = 0; i < 5; i++) expect(await circle.sendNudge(db, "maya", targets[i], minutes(i))).toEqual({ ok: true });
    expect(await circle.sendNudge(db, "maya", targets[5], minutes(10))).toEqual({ ok: false, reason: "daily_limit" });
    expect(await circle.sendNudge(db, "maya", targets[6], minutes(11))).toEqual({ ok: false, reason: "daily_limit" });
    expect(await db.select().from(s.nudges).where(eq(s.nudges.fromUserId, "maya"))).toHaveLength(5);
    expect(await circle.sendNudge(db, "jo", "u6", minutes(12))).toEqual({ ok: true });
  });
});
