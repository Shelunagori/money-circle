"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import * as subs from "@/lib/subscriptions/service";

export async function planCancelAction(subscriptionId: number, dueInDays: number) {
  const me = await getCurrentUser();
  const r = await subs.createCancelPlan(await getDb(), me.id, subscriptionId, dueInDays);
  revalidatePath("/subscriptions");
  return r;
}

export async function checkPlanAction(planId: number, answer: subs.CheckAnswer) {
  const me = await getCurrentUser();
  const r = await subs.checkPlan(await getDb(), me.id, planId, answer);
  revalidatePath("/subscriptions");
  revalidatePath("/ritual");
  return r;
}

