"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db/client";
import { requireDemoUser } from "@/lib/demo-user";
import * as goals from "@/lib/goals/service";
import { parseDollars } from "@/lib/money";
import { S, parseInput, INVALID } from "@/lib/validation";

export async function startWithdrawalAction(goalId: number, amountCents: number) {
  const p = parseInput(S.startWithdrawal, { goalId, amountCents });
  if (!p.ok) return INVALID;
  const me = await requireDemoUser();
  return goals.startWithdrawal(await getDb(), me.id, p.data.goalId, p.data.amountCents);
}

export async function completeWithdrawalAction(goalId: number, requestedCents: number, finalCents: number) {
  const p = parseInput(S.completeWithdrawal, { goalId, requestedCents, finalCents });
  if (!p.ok) return INVALID;
  const me = await requireDemoUser();
  const r = await goals.completeWithdrawal(await getDb(), me.id, p.data.goalId, p.data.requestedCents, p.data.finalCents);
  revalidatePath("/goals");
  return r;
}

export async function createGoalAction(_: unknown, form: FormData) {
  const p = parseInput(S.createGoal, { name: String(form.get("name") ?? ""), target: String(form.get("target") ?? "") });
  if (!p.ok) return { error: "Keep the name under 40 characters and the target to a plain amount, like 1,500." };
  const me = await requireDemoUser();
  const cents = parseDollars(p.data.target);
  const r = await goals.createGoal(await getDb(), me.id, { name: p.data.name, targetCents: cents ?? 0 });
  if (!r.ok) return { error: r.reason === "name" ? "Give your goal a name." : "Add a target amount, like 1,500." };
  revalidatePath("/goals");
  redirect(`/goals?created=${r.id}`);
}

export async function setAutoTransferAction(goalId: number, amountCents: number, cadence: "weekly" | "biweekly" | "monthly") {
  const p = parseInput(S.autoTransfer, { goalId, amountCents, cadence });
  if (!p.ok) return INVALID;
  const me = await requireDemoUser();
  await goals.setAutoTransfer(await getDb(), me.id, p.data.goalId, { amountCents: p.data.amountCents, cadence: p.data.cadence });
  revalidatePath("/goals");
  revalidatePath("/");
  return { ok: true as const };
}
