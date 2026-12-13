import { and, desc, eq, gte, inArray, isNull, lt, sql, isNotNull } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import * as s from "@/lib/db/schema";
import { logEvent } from "@/lib/events";
import { inTx, isUniqueViolation } from "@/lib/db/tx";
import { POST_DAILY_LIMIT, NUDGE_DAILY_LIMIT, POST_LIMIT_TEXT, usedToday } from "./limits";
import { detectMoneyMentions, type MoneyMention } from "./amounts";
import { groupStreak, isoWeek } from "./streak";
import { canNudge, NUDGE_TEXT, type NudgeCheck } from "./nudge";

export const REACTIONS = ["👏", "💛", "🌱"] as const;
export const POST_KINDS = ["one_small_thing", "win", "reflection"] as const;
export type PostKind = (typeof POST_KINDS)[number];
export const MAX_POST = 280;
/** Distinct reports after which a post is hidden for everyone (pending review). */
export const HIDE_AFTER_REPORTS = 2;

const DAY = 86_400_000;
const weekRange = (now: Date) => {
  const start = new Date(`${isoWeek(now)}T00:00:00Z`);
  return { start, end: new Date(start.getTime() + 7 * DAY) };
};

// ---------- membership ----------

export async function getMembership(db: Db, userId: string) {
  const [mine] = await db.select({ circleId: s.circleMembers.circleId, name: s.circles.name })
    .from(s.circleMembers).innerJoin(s.circles, eq(s.circles.id, s.circleMembers.circleId))
    .where(and(eq(s.circleMembers.userId, userId), isNull(s.circleMembers.leftAt)));
  if (!mine) return null;
  const members = await db.select({ id: s.users.id, name: s.users.name, avatarColor: s.users.avatarColor, role: s.circleMembers.role })
    .from(s.circleMembers).innerJoin(s.users, eq(s.users.id, s.circleMembers.userId))
    .where(and(eq(s.circleMembers.circleId, mine.circleId), isNull(s.circleMembers.leftAt)))
    .orderBy(s.users.name);
  return { circleId: mine.circleId, circleName: mine.name, members };
}

async function requireMembership(db: Db, userId: string) {
  const m = await getMembership(db, userId);
  if (!m) throw new Error("Not in a circle");
  return m;
}

// ---------- posts ----------

export type CreatePostResult =
  | { status: "posted"; id: number }
  | { status: "needs_confirm"; mentions: MoneyMention[] }
  | { status: "invalid"; reason: string }
  | { status: "limited"; reason: string };

/**
 * Warn-and-confirm, never block:
 *  - amounts found and not confirmed → nothing saved, ask her to confirm or edit
 *  - confirmed → posted, flagged postedAnyway
 *  - `warned` but edited clean → posted, flagged amountWarningShown only
 */
/** How long a shown amount warning counts as "she was warned" for her next post. */
const WARNING_WINDOW_MS = 30 * 60_000;

export async function createPost(db: Db, input: {
  userId: string; kind: PostKind; body: string; lessonSlug?: string; confirmed?: boolean; now?: Date;
}): Promise<CreatePostResult> {
  const now = input.now ?? new Date();
  const body = input.body.trim();
  if (!body) return { status: "invalid", reason: "Write a few words first." };
  if (body.length > MAX_POST) return { status: "invalid", reason: `Keep it under ${MAX_POST} characters.` };
  if (!POST_KINDS.includes(input.kind)) return { status: "invalid", reason: "Unknown post type." };
  const m = await getMembership(db, input.userId);
  if (!m) return { status: "invalid", reason: "Join a circle to share." };
  if (await usedToday(db, input.userId, "circle_post_created", now) >= POST_DAILY_LIMIT) {
    await logEvent(db, { userId: input.userId, name: "circle_post_limited", props: {}, at: now });
    return { status: "limited", reason: POST_LIMIT_TEXT };
  }

  const mentions = detectMoneyMentions(body);
  if (mentions.length && !input.confirmed) {
    await logEvent(db, { userId: input.userId, name: "circle_amount_warning", props: { count: mentions.length, kinds: mentions.map((x) => x.kind) }, at: now });
    return { status: "needs_confirm", mentions };
  }

  let lessonId: number | null = null;
  if (input.lessonSlug) {
    const [l] = await db.select({ id: s.lessons.id }).from(s.lessons).where(eq(s.lessons.slug, input.lessonSlug));
    lessonId = l?.id ?? null;
  }
  // The server decides both flags: never trust a client's "warned"/"confirmed" to describe what happened.
  const [lastWarning] = await db.select({ at: s.events.at }).from(s.events)
    .where(and(eq(s.events.userId, input.userId), eq(s.events.name, "circle_amount_warning"),
      gte(s.events.at, new Date(now.getTime() - WARNING_WINDOW_MS)), sql`${s.events.at} <= ${now.toISOString()}`))
    .limit(1);
  const warned = !!lastWarning;
  const detectedKinds = [...new Set(mentions.map((x) => x.kind))];
  const row = await inTx(db, async (tx) => {
    const [row] = await tx.insert(s.circlePosts).values({
      circleId: m.circleId, userId: input.userId, kind: input.kind, body, lessonId,
      amountWarningShown: warned, postedAnyway: mentions.length > 0, detectedKinds, at: now,
    }).returning({ id: s.circlePosts.id });
    await logEvent(tx, {
      userId: input.userId, name: "circle_post_created", at: now,
      props: { kind: input.kind, lesson: input.lessonSlug ?? null, warned, postedAnyway: mentions.length > 0 },
  });
    return row;
  });
  return { status: "posted", id: row.id };
}

export interface FeedPost {
  id: number; kind: PostKind; body: string; at: Date; lessonTitle: string | null; lessonSlug: string | null;
  author: { id: string; name: string; avatarColor: string }; mine: boolean;
  reactions: { emoji: string; count: number; mine: boolean }[];
}

export async function getFeed(db: Db, userId: string, limit = 50): Promise<FeedPost[]> {
  const m = await getMembership(db, userId);
  if (!m) return [];
  const muted = (await db.select({ id: s.mutes.mutedId }).from(s.mutes).where(eq(s.mutes.muterId, userId))).map((r) => r.id);
  const reported = (await db.select({ id: s.reports.postId }).from(s.reports).where(and(eq(s.reports.reporterId, userId), isNotNull(s.reports.postId)))).map((r) => r.id!);

  const rows = await db.select({
    id: s.circlePosts.id, kind: s.circlePosts.kind, body: s.circlePosts.body, at: s.circlePosts.at,
    lessonTitle: s.lessons.title, lessonSlug: s.lessons.slug,
    authorId: s.users.id, authorName: s.users.name, avatarColor: s.users.avatarColor,
  })
    .from(s.circlePosts)
    .innerJoin(s.users, eq(s.users.id, s.circlePosts.userId))
    .leftJoin(s.lessons, eq(s.lessons.id, s.circlePosts.lessonId))
    .where(and(
      eq(s.circlePosts.circleId, m.circleId),
      eq(s.circlePosts.hidden, false),
      muted.length ? sql`${s.circlePosts.userId} not in ${muted}` : undefined,
      reported.length ? sql`${s.circlePosts.id} not in ${reported}` : undefined,
    ))
    .orderBy(desc(s.circlePosts.at), desc(s.circlePosts.id))
    .limit(limit);

  const ids = rows.map((r) => r.id);
  const reacts = ids.length ? await db.select().from(s.reactions).where(inArray(s.reactions.postId, ids)) : [];
  return rows.map((r) => ({
    id: r.id, kind: r.kind, body: r.body, at: r.at, lessonTitle: r.lessonTitle, lessonSlug: r.lessonSlug,
    author: { id: r.authorId, name: r.authorName, avatarColor: r.avatarColor }, mine: r.authorId === userId,
    reactions: REACTIONS.map((emoji) => {
      const these = reacts.filter((x) => x.postId === r.id && x.emoji === emoji);
      return { emoji, count: these.length, mine: these.some((x) => x.userId === userId) };
    }).filter((x) => x.count > 0),
  }));
}

async function postInMyCircle(db: Db, userId: string, postId: number) {
  const m = await requireMembership(db, userId);
  const [p] = await db.select().from(s.circlePosts).where(and(eq(s.circlePosts.id, postId), eq(s.circlePosts.circleId, m.circleId)));
  if (!p) throw new Error("Post not found in your circle");
  return p;
}

export async function toggleReaction(db: Db, userId: string, postId: number, emoji: string) {
  if (!(REACTIONS as readonly string[]).includes(emoji)) throw new Error("Unknown reaction");
  await postInMyCircle(db, userId, postId);
  const where = and(eq(s.reactions.postId, postId), eq(s.reactions.userId, userId), eq(s.reactions.emoji, emoji));
  return inTx(db, async (tx) => {
    const [existing] = await tx.select().from(s.reactions).where(where);
    if (existing) await tx.delete(s.reactions).where(where);
    else await tx.insert(s.reactions).values({ postId, userId, emoji }).onConflictDoNothing();
    await logEvent(tx, { userId, name: "circle_reaction", props: { postId, emoji, on: !existing } });
    return { on: !existing };
  });
}

// ---------- safety ----------

export async function muteUser(db: Db, muterId: string, mutedId: string) {
  if (muterId === mutedId) throw new Error("Can't mute yourself");
  const m = await requireMembership(db, muterId);
  if (!m.members.some((x) => x.id === mutedId)) throw new Error("Not in your circle");
  await db.insert(s.mutes).values({ muterId, mutedId, at: new Date() }).onConflictDoNothing();
  await logEvent(db, { userId: muterId, name: "circle_muted", props: { muted: mutedId } });
}

export async function unmuteUser(db: Db, muterId: string, mutedId: string) {
  await db.delete(s.mutes).where(and(eq(s.mutes.muterId, muterId), eq(s.mutes.mutedId, mutedId)));
}

export async function getMuted(db: Db, userId: string) {
  return db.select({ id: s.users.id, name: s.users.name }).from(s.mutes).innerJoin(s.users, eq(s.users.id, s.mutes.mutedId)).where(eq(s.mutes.muterId, userId));
}

export async function reportPost(db: Db, reporterId: string, postId: number, reason: string) {
  const p = await postInMyCircle(db, reporterId, postId);
  if (p.userId === reporterId) throw new Error("Can't report your own post");
  await inTx(db, async (tx) => {
    // One report per person per post (unique index); a repeat or a race is simply a no-op.
    await tx.insert(s.reports).values({ reporterId, postId, reason: reason.slice(0, 200) || "unspecified", at: new Date() }).onConflictDoNothing();
    const [{ n }] = await tx.select({ n: sql<number>`count(distinct ${s.reports.reporterId})` }).from(s.reports).where(eq(s.reports.postId, postId));
    if (Number(n) >= HIDE_AFTER_REPORTS) await tx.update(s.circlePosts).set({ hidden: true }).where(eq(s.circlePosts.id, postId));
    await logEvent(tx, { userId: reporterId, name: "circle_reported", props: { postId, reason } });
  });
}

export async function leaveCircle(db: Db, userId: string, now = new Date()) {
  const m = await requireMembership(db, userId);
  await db.update(s.circleMembers).set({ leftAt: now }).where(and(eq(s.circleMembers.circleId, m.circleId), eq(s.circleMembers.userId, userId)));
  await logEvent(db, { userId, name: "circle_left", props: { circleId: m.circleId }, at: now });
}

/** Demo convenience so a demo user who leaves can come back. */
export async function rejoinCircle(db: Db, userId: string) {
  const [last] = await db.select().from(s.circleMembers).where(eq(s.circleMembers.userId, userId)).orderBy(desc(s.circleMembers.leftAt)).limit(1);
  if (!last) throw new Error("No circle to rejoin");
  await db.update(s.circleMembers).set({ leftAt: null }).where(and(eq(s.circleMembers.circleId, last.circleId), eq(s.circleMembers.userId, userId)));
  await logEvent(db, { userId, name: "circle_rejoined", props: { circleId: last.circleId } });
}

// ---------- streak + nudges ----------

async function checkinsSince(db: Db, memberIds: string[], since: Date) {
  if (!memberIds.length) return [];
  const rituals = await db.select({ userId: s.rituals.userId, at: s.rituals.completedAt }).from(s.rituals)
    .where(and(inArray(s.rituals.userId, memberIds), isNotNull(s.rituals.completedAt), gte(s.rituals.completedAt, since)));
  const posts = await db.select({ userId: s.circlePosts.userId, at: s.circlePosts.at }).from(s.circlePosts)
    .where(and(inArray(s.circlePosts.userId, memberIds), gte(s.circlePosts.at, since)));
  return [...rituals, ...posts].map((c) => ({ userId: c.userId, at: c.at! }));
}

export async function getOverview(db: Db, userId: string, now = new Date()) {
  const m = await getMembership(db, userId);
  if (!m) return null;
  const ids = m.members.map((x) => x.id);
  const since = new Date(now.getTime() - 26 * 7 * DAY);
  const { streak, thisWeek } = groupStreak(await checkinsSince(db, ids, since), ids, now);
  const { start, end } = weekRange(now);
  const sent = await db.select({ to: s.nudges.toUserId }).from(s.nudges)
    .where(and(eq(s.nudges.fromUserId, userId), gte(s.nudges.at, start), lt(s.nudges.at, end)));
  const nudged = new Set(sent.map((x) => x.to));
  return {
    ...m, streak, thisWeek,
    members: m.members.map((x) => ({ ...x, checkedIn: thisWeek.checkedIn.includes(x.id), nudgedByMe: nudged.has(x.id) })),
  };
}

export async function sendNudge(db: Db, fromId: string, toId: string, now = new Date()): Promise<NudgeCheck> {
  const o = await getOverview(db, fromId, now);
  const target = o?.members.find((x) => x.id === toId);
  if (!o || !target) return { ok: false, reason: "not_in_circle" };
  if (await usedToday(db, fromId, "circle_nudge_sent", now) >= NUDGE_DAILY_LIMIT) {
    await logEvent(db, { userId: fromId, name: "circle_nudge_limited", props: {}, at: now });
    return { ok: false, reason: "daily_limit" };
  }
  const { start, end } = weekRange(now);
  const sentThisWeek = await db.select({ from: s.nudges.fromUserId, to: s.nudges.toUserId }).from(s.nudges)
    .where(and(eq(s.nudges.circleId, o.circleId), gte(s.nudges.at, start), lt(s.nudges.at, end)));
  const check = canNudge({ from: fromId, to: toId, targetCheckedIn: target.checkedIn, sentThisWeek });
  if (!check.ok) return check;
  try {
    await inTx(db, async (tx) => {
      await tx.insert(s.nudges).values({ circleId: o.circleId, fromUserId: fromId, toUserId: toId, week: isoWeek(now), at: now });
      await logEvent(tx, { userId: fromId, name: "circle_nudge_sent", props: { to: toId }, at: now });
    });
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, reason: "already_nudged" };
    throw e;
  }
  return { ok: true };
}

export async function getNudgesFor(db: Db, userId: string, now = new Date()) {
  const { start, end } = weekRange(now);
  const rows = await db.select({ fromName: s.users.name }).from(s.nudges).innerJoin(s.users, eq(s.users.id, s.nudges.fromUserId))
    .where(and(eq(s.nudges.toUserId, userId), gte(s.nudges.at, start), lt(s.nudges.at, end)));
  return rows.map((r) => ({ fromName: r.fromName, text: NUDGE_TEXT(r.fromName) }));
}
