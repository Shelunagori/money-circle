"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import * as r from "@/lib/ritual/service";

const me = async () => (await getCurrentUser()).id;
export async function stepAction(id: number, n: number) { await r.completeStep(await getDb(), await me(), id, n); }
export async function pulseAction(id: number, score: number) { await r.answerPulse(await getDb(), await me(), id, score); }
export async function pickAction(id: number, text: string) { await r.pickSmallThing(await getDb(), await me(), id, text); }
export async function lastDoneAction(actionId: number) { await r.markSmallThingDone(await getDb(), await me(), actionId); }
export async function finishAction(id: number, text: string) {
  await r.finishRitual(await getDb(), await me(), id, text);
  revalidatePath("/"); revalidatePath("/gratitude");
}
