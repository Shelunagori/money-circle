"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db/client";
import { requireDemoUser } from "@/lib/demo-user";
import * as circle from "@/lib/circle/service";
import { S, parseInput, INVALID } from "@/lib/validation";

const done = () => revalidatePath("/circle");

/** `confirmed` only means "she tapped Share as is"; what was detected and whether she was warned are decided on the server. */
export async function postAction(input: { kind: circle.PostKind; body: string; lessonSlug?: string; confirmed?: boolean }) {
  const p = parseInput(S.post, input);
  if (!p.ok) return { status: "invalid" as const, reason: "That post couldn't be sent. Please try again." };
  const me = await requireDemoUser();
  const r = await circle.createPost(await getDb(), { ...p.data, userId: me.id });
  if (r.status === "posted") done();
  return r;
}

export async function reactAction(postId: number, emoji: string) {
  const p = parseInput(S.react, { postId, emoji });
  if (!p.ok) return INVALID;
  const me = await requireDemoUser();
  await circle.toggleReaction(await getDb(), me.id, p.data.postId, p.data.emoji);
  done();
  return { ok: true as const };
}

export async function nudgeAction(toId: string) {
  const p = parseInput(S.nudge, { toId });
  if (!p.ok) return INVALID;
  const me = await requireDemoUser();
  const r = await circle.sendNudge(await getDb(), me.id, p.data.toId);
  done();
  return r;
}

export async function muteAction(userId: string, on: boolean) {
  const p = parseInput(S.mute, { userId, on });
  if (!p.ok) return INVALID;
  const me = await requireDemoUser();
  const db = await getDb();
  if (p.data.on) await circle.muteUser(db, me.id, p.data.userId); else await circle.unmuteUser(db, me.id, p.data.userId);
  done();
  return { ok: true as const };
}

export async function reportAction(postId: number, reason: string) {
  const p = parseInput(S.report, { postId, reason });
  if (!p.ok) return INVALID;
  const me = await requireDemoUser();
  await circle.reportPost(await getDb(), me.id, p.data.postId, p.data.reason);
  done();
  return { ok: true as const };
}

export async function leaveAction() {
  const me = await requireDemoUser();
  await circle.leaveCircle(await getDb(), me.id);
  done();
}

export async function rejoinAction() {
  const me = await requireDemoUser();
  await circle.rejoinCircle(await getDb(), me.id);
  done();
}
