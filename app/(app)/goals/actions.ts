"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import * as goals from "@/lib/goals/service";

export async function startWithdrawalAction(goalId: number, amountCents: number) {
  const me = await getCurrentUser();
  return goals.startWithdrawal(await getDb(), me.id, goalId, amountCents);
}

export async function completeWithdrawalAction(goalId: number, requestedCents: number, finalCents: number) {
  const me = await getCurrentUser();
  const r = await goals.completeWithdrawal(await getDb(), me.id, goalId, requestedCents, finalCents);
  revalidatePath("/goals");
  return r;
}
