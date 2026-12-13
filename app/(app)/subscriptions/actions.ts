"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db/client";
import { requireDemoUser } from "@/lib/demo-user";
import * as subs from "@/lib/subscriptions/service";
import { S, parseInput } from "@/lib/validation";

export async function planCancelAction(subscriptionId: number, dueInDays: number) {
  const p = parseInput(S.planCancel, { subscriptionId, dueInDays });
  if (!p.ok) return p;
  const me = await requireDemoUser();
  const r = await subs.createCancelPlan(await getDb(), me.id, p.data.subscriptionId, p.data.dueInDays);
  revalidatePath("/subscriptions");
  return r;
}

export async function checkPlanAction(planId: number, answer: subs.CheckAnswer) {
  const p = parseInput(S.checkPlan, { planId, answer });
  if (!p.ok) throw new Error("invalid_input"); // the card shows its own "didn't save" state
  const me = await requireDemoUser();
  const r = await subs.checkPlan(await getDb(), me.id, p.data.planId, p.data.answer);
  revalidatePath("/subscriptions");
  revalidatePath("/ritual");
  return r;
}
