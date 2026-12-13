import { describe, it, expect, beforeEach } from "vitest";
import { eq, and } from "drizzle-orm";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import * as circle from "@/lib/circle/service";
import type { Db } from "@/lib/db/client";

const now = new Date("2026-12-16T12:00:00Z");
let db: Db;
const ev = async (name: string) => db.select().from(s.events).where(eq(s.events.name, name));

beforeEach(async () => {
  db = await createTestDb();
  const t0 = new Date("2026-11-01T00:00:00Z");
  await db.insert(s.users).values(["maya", "priya", "jo", "rosa", "dee", "solo1"].map((id) => ({
    id, name: id[0].toUpperCase() + id.slice(1), avatarColor: "#ece0c8", cohort: id === "solo1" ? ("solo" as const) : ("circle" as const), isDemo: true, joinedAt: t0,
  })));
  const [c] = await db.insert(s.circles).values({ name: "Sunday Circle", createdAt: t0 }).returning();
  await db.insert(s.circleMembers).values(["maya", "priya", "jo", "rosa", "dee"].map((userId) => ({ circleId: c.id, userId, joinedAt: t0 })));
  await db.insert(s.lessons).values({ slug: "your-brain-on-money", title: "Your Brain on Money", summary: "" });
});

describe("membership", () => {
  it("returns the circle and active members", async () => {
    const m = await circle.getMembership(db, "maya");
    expect(m?.circleName).toBe("Sunday Circle");
    expect(m?.members.map((x) => x.id).sort()).toEqual(["dee", "jo", "maya", "priya", "rosa"]);
  });
  it("is null for someone without a circle", async () => {
    expect(await circle.getMembership(db, "solo1")).toBeNull();
  });
});

describe("createPost", () => {
  it("posts plain feelings/progress straight away and logs an event", async () => {
    const r = await circle.createPost(db, { userId: "maya", kind: "win", body: "Cancelled the gym app I never use!", now });
    expect(r.status).toBe("posted");
    expect((await ev("circle_post_created"))).toHaveLength(1);
  });
  it("warns before posting a money amount, without saving it", async () => {
    const r = await circle.createPost(db, { userId: "maya", kind: "win", body: "Saved $500 this month", now });
    expect(r).toMatchObject({ status: "needs_confirm" });
    if (r.status === "needs_confirm") expect(r.mentions[0].text).toBe("$500");
    expect(await db.select().from(s.circlePosts)).toHaveLength(0);
    expect(await ev("circle_amount_warning")).toHaveLength(1);
  });
  it("never blocks: confirming posts it anyway, flagged as such", async () => {
    await circle.createPost(db, { userId: "maya", kind: "win", body: "Saved $500 this month", now }); // the server shows the warning
    const r = await circle.createPost(db, { userId: "maya", kind: "win", body: "Saved $500 this month", confirmed: true, now: new Date(now.getTime() + 30_000) });
    expect(r.status).toBe("posted");
    const [p] = await db.select().from(s.circlePosts);
    expect(p).toMatchObject({ amountWarningShown: true, postedAnyway: true });
  });
  it("records when someone edited the amount out after the warning", async () => {
    await circle.createPost(db, { userId: "maya", kind: "win", body: "Saved $500 this month", now });
    await circle.createPost(db, { userId: "maya", kind: "win", body: "Saved a little this month", now: new Date(now.getTime() + 30_000) });
    const [p] = await db.select().from(s.circlePosts);
    expect(p).toMatchObject({ amountWarningShown: true, postedAnyway: false });
  });
  it("links a reflection to its lesson", async () => {
    await circle.createPost(db, { userId: "maya", kind: "reflection", body: "Avoidance is normal, good to know.", lessonSlug: "your-brain-on-money", now });
    const feed = await circle.getFeed(db, "priya");
    expect(feed[0].lessonTitle).toBe("Your Brain on Money");
  });
  it("rejects empty, too-long, or circle-less posts", async () => {
    expect((await circle.createPost(db, { userId: "maya", kind: "win", body: "  ", now })).status).toBe("invalid");
    expect((await circle.createPost(db, { userId: "maya", kind: "win", body: "x".repeat(281), now })).status).toBe("invalid");
    expect((await circle.createPost(db, { userId: "solo1", kind: "win", body: "hi", now })).status).toBe("invalid");
  });
});

describe("feed, reactions, safety", () => {
  let postId: number;
  beforeEach(async () => {
    const r = await circle.createPost(db, { userId: "dee", kind: "one_small_thing", body: "Checking subscriptions this week.", now });
    postId = r.status === "posted" ? r.id : -1;
  });

  it("shows circle posts newest first with author names", async () => {
    await circle.createPost(db, { userId: "jo", kind: "win", body: "Did the ritual!", now: new Date(now.getTime() + 1000) });
    const feed = await circle.getFeed(db, "maya");
    expect(feed.map((p) => p.author.name)).toEqual(["Jo", "Dee"]);
  });

  it("toggles reactions and counts them", async () => {
    await circle.toggleReaction(db, "maya", postId, "💛");
    await circle.toggleReaction(db, "jo", postId, "💛");
    let [p] = await circle.getFeed(db, "maya");
    expect(p.reactions).toContainEqual({ emoji: "💛", count: 2, mine: true });
    await circle.toggleReaction(db, "maya", postId, "💛");
    [p] = await circle.getFeed(db, "maya");
    expect(p.reactions).toContainEqual({ emoji: "💛", count: 1, mine: false });
    expect((await ev("circle_reaction")).length).toBe(3);
  });

  it("rejects unknown emoji and reactions from outside the circle", async () => {
    await expect(circle.toggleReaction(db, "maya", postId, "💩")).rejects.toThrow();
    await expect(circle.toggleReaction(db, "solo1", postId, "💛")).rejects.toThrow();
  });

  it("mute hides that person's posts only for the muter", async () => {
    await circle.muteUser(db, "maya", "dee");
    expect(await circle.getFeed(db, "maya")).toHaveLength(0);
    expect(await circle.getFeed(db, "jo")).toHaveLength(1);
    await circle.unmuteUser(db, "maya", "dee");
    expect(await circle.getFeed(db, "maya")).toHaveLength(1);
  });

  it("report hides the post for the reporter; two reports hide it for everyone", async () => {
    await circle.reportPost(db, "maya", postId, "Not kind");
    expect(await circle.getFeed(db, "maya")).toHaveLength(0);
    expect(await circle.getFeed(db, "jo")).toHaveLength(1);
    await circle.reportPost(db, "jo", postId, "Not kind");
    expect(await circle.getFeed(db, "priya")).toHaveLength(0);
    expect(await ev("circle_reported")).toHaveLength(2);
  });

  it("leaving removes you from the circle and its feed; rejoining restores it", async () => {
    await circle.leaveCircle(db, "maya", now);
    expect(await circle.getMembership(db, "maya")).toBeNull();
    expect(await circle.getFeed(db, "maya")).toEqual([]);
    expect((await circle.getMembership(db, "jo"))?.members).toHaveLength(4);
    await circle.rejoinCircle(db, "maya");
    expect(await circle.getMembership(db, "maya")).not.toBeNull();
  });
});

describe("overview: streak + nudges", () => {
  it("counts posts and completed rituals as check-ins", async () => {
    await circle.createPost(db, { userId: "maya", kind: "win", body: "Hi!", now });
    await db.insert(s.rituals).values({ userId: "jo", week: "2026-12-14", startedAt: now, completedAt: now, stepsDone: 5 });
    await db.insert(s.rituals).values({ userId: "rosa", week: "2026-12-14", startedAt: now, completedAt: null, stepsDone: 2 });
    const o = await circle.getOverview(db, "maya", now);
    expect(o?.thisWeek).toMatchObject({ needed: 3, met: false });
    expect(o?.members.filter((m) => m.checkedIn).map((m) => m.id).sort()).toEqual(["jo", "maya"]);
  });

  it("sends a gentle nudge once, and the recipient sees it", async () => {
    expect(await circle.sendNudge(db, "maya", "dee", now)).toEqual({ ok: true });
    expect(await circle.sendNudge(db, "maya", "dee", now)).toEqual({ ok: false, reason: "already_nudged" });
    const n = await circle.getNudgesFor(db, "dee", now);
    expect(n).toHaveLength(1);
    expect(n[0].text).toContain("Maya");
    expect(await ev("circle_nudge_sent")).toHaveLength(1);
  });

  it("can't nudge someone outside your circle", async () => {
    expect(await circle.sendNudge(db, "maya", "solo1", now)).toEqual({ ok: false, reason: "not_in_circle" });
  });
});
