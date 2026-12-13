"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import * as goals from "@/lib/goals/service";
import { redirect } from "next/navigation";
import { parseDollars } from "@/lib/money";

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

export async function createGoalAction(_: unknown, form: FormData) {
  const me = await getCurrentUser();
  const cents = parseDollars(String(form.get("target") ?? ""));
  const r = await goals.createGoal(await getDb(), me.id, { name: String(form.get("name") ?? ""), targetCents: cents ?? 0 });
  if (!r.ok) return { error: r.reason === "name" ? "Give your goal a name." : "Add a target amount, like 1,500." };
  revalidatePath("/goals");
  redirect(`/goals?created=${r.id}`);
}

export async function setAutoTransferAction(goalId: number, amountCents: number, cadence: "weekly" | "biweekly" | "monthly") {
  const me = await getCurrentUser();
  await goals.setAutoTransfer(await getDb(), me.id, goalId, { amountCents, cadence });
  revalidatePath("/goals");
  revalidatePath("/");
}
