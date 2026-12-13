import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import * as circle from "@/lib/circle/service";
import type { Db } from "@/lib/db/client";

const now = new Date("2026-12-16T12:00:00Z");
const t0 = new Date("2026-11-01T00:00:00Z");
let db: Db;
beforeEach(async () => {
  db = await createTestDb();
  await db.insert(s.users).values(["maya", "jo"].map((id) => ({ id, name: id, avatarColor: "#fff", cohort: "circle" as const, isDemo: true, joinedAt: t0 })));
  const [c] = await db.insert(s.circles).values({ name: "Ours", createdAt: t0 }).returning();
  await db.insert(s.circleMembers).values(["maya", "jo"].map((userId) => ({ circleId: c.id, userId, joinedAt: t0 })));
});
const post = async () => (await db.select().from(s.circlePosts))[0];

describe("amount detection is the server's call", () => {
  it("confirmed:true without a warning first is still recorded as an amount post, with what the server found", async () => {
    const r = await circle.createPost(db, { userId: "maya", kind: "win", body: "Saved $500 and my salary came in", confirmed: true, now });
    expect(r.status).toBe("posted");
    const p = await post();
    expect(p.postedAnyway).toBe(true);
    expect(p.amountWarningShown).toBe(false); // the server never showed one
    expect(p.detectedKinds).toEqual(["amount", "keyword"]);
  });
  it("the warning flag comes from the server's own record, not the client", async () => {
    const first = await circle.createPost(db, { userId: "maya", kind: "win", body: "Saved $500", now });
    expect(first.status).toBe("needs_confirm");
    await circle.createPost(db, { userId: "maya", kind: "win", body: "Saved a lot", now: new Date(now.getTime() + 60_000) });
    const p = await post();
    expect(p.amountWarningShown).toBe(true); // she was warned, then edited it clean
    expect(p.postedAnyway).toBe(false);
    expect(p.detectedKinds).toEqual([]);
  });
  it("a client claiming it warned sets nothing", async () => {
    await circle.createPost(db, { userId: "maya", kind: "win", body: "Lovely week", warned: true, now } as never);
    const p = await post();
    expect(p.amountWarningShown).toBe(false);
  });
  it("stores kinds only, never the matched text", async () => {
    await circle.createPost(db, { userId: "maya", kind: "win", body: "Paid $1,234 off", confirmed: true, now });
    expect(JSON.stringify(await post())).not.toContain("1,234\"]");
    expect((await post()).detectedKinds).toEqual(["amount"]);
  });
});
