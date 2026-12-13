"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db/client";
import { requireDemoUser } from "@/lib/demo-user";
import * as r from "@/lib/ritual/service";
import { S, parseInput, INVALID } from "@/lib/validation";

const me = async () => (await requireDemoUser()).id;
const OK = { ok: true as const };

export async function stepAction(id: number, n: number) {
  const p = parseInput(S.step, { id, n }); if (!p.ok) return INVALID;
  await r.completeStep(await getDb(), await me(), p.data.id, p.data.n); return OK;
}
export async function pulseAction(id: number, score: number) {
  const p = parseInput(S.pulse, { id, score }); if (!p.ok) return INVALID;
  await r.answerPulse(await getDb(), await me(), p.data.id, p.data.score); return OK;
}
export async function pickAction(id: number, text: string) {
  const p = parseInput(S.pick, { id, text }); if (!p.ok) return INVALID;
  await r.pickSmallThing(await getDb(), await me(), p.data.id, p.data.text); return OK;
}
export async function lastDoneAction(actionId: number) {
  const p = parseInput(S.lastDone, { actionId }); if (!p.ok) return INVALID;
  await r.markSmallThingDone(await getDb(), await me(), p.data.actionId); return OK;
}
export async function finishAction(id: number, text: string) {
  const p = parseInput(S.finish, { id, text }); if (!p.ok) return INVALID;
  await r.finishRitual(await getDb(), await me(), p.data.id, p.data.text);
  revalidatePath("/"); revalidatePath("/gratitude");
  return OK;
}
