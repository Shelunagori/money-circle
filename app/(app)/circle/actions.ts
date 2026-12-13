"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import * as circle from "@/lib/circle/service";

const done = () => revalidatePath("/circle");

export async function postAction(input: { kind: circle.PostKind; body: string; lessonSlug?: string; confirmed?: boolean; warned?: boolean }) {
  const me = await getCurrentUser();
  const r = await circle.createPost(await getDb(), { ...input, userId: me.id });
  if (r.status === "posted") done();
  return r;
}

export async function reactAction(postId: number, emoji: string) {
  const me = await getCurrentUser();
  await circle.toggleReaction(await getDb(), me.id, postId, emoji);
  done();
}

export async function nudgeAction(toId: string) {
  const me = await getCurrentUser();
  const r = await circle.sendNudge(await getDb(), me.id, toId);
  done();
  return r;
}

export async function muteAction(userId: string, on: boolean) {
  const me = await getCurrentUser();
  const db = await getDb();
  if (on) await circle.muteUser(db, me.id, userId); else await circle.unmuteUser(db, me.id, userId);
  done();
}

export async function reportAction(postId: number, reason: string) {
  const me = await getCurrentUser();
  await circle.reportPost(await getDb(), me.id, postId, reason);
  done();
}

export async function leaveAction() {
  const me = await getCurrentUser();
  await circle.leaveCircle(await getDb(), me.id);
  done();
}

export async function rejoinAction() {
  const me = await getCurrentUser();
  await circle.rejoinCircle(await getDb(), me.id);
  done();
}
