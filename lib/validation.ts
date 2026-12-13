import { z } from "zod";
import { REACTIONS, POST_KINDS } from "@/lib/circle/service";
import { AUTO_AMOUNTS, CADENCES } from "@/lib/goals/service";

/**
 * One schema per server action input. Actions parse first and refuse anything else with
 * { ok: false, reason: "invalid_input" }; the input is never echoed back or logged.
 */
const id = z.number().int().positive().max(2_147_483_647);
const userId = z.string().regex(/^[a-z0-9_-]{1,40}$/);
const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);
const cents = z.number().int().min(0).max(100_000_000);

export const S = {
  post: z.strictObject({ kind: z.enum(POST_KINDS), body: z.string().max(2000), lessonSlug: slug.optional(), confirmed: z.boolean().optional() }),
  react: z.strictObject({ postId: id, emoji: z.enum(REACTIONS) }),
  nudge: z.strictObject({ toId: userId }),
  mute: z.strictObject({ userId, on: z.boolean() }),
  report: z.strictObject({ postId: id, reason: z.string().max(200) }),

  step: z.strictObject({ id, n: z.number().int().min(1).max(5) }),
  pulse: z.strictObject({ id, score: z.number().int().min(1).max(5) }),
  pick: z.strictObject({ id, text: z.string().trim().min(1).max(120) }),
  lastDone: z.strictObject({ actionId: id }),
  finish: z.strictObject({ id, text: z.string().trim().min(1).max(500) }),

  startWithdrawal: z.strictObject({ goalId: id, amountCents: cents.min(1) }),
  completeWithdrawal: z.strictObject({ goalId: id, requestedCents: cents.min(1), finalCents: cents })
    .refine((v) => v.finalCents <= v.requestedCents),
  createGoal: z.strictObject({ name: z.string().max(40), target: z.string().max(20) }),
  autoTransfer: z.strictObject({ goalId: id, amountCents: z.number().refine((n) => (AUTO_AMOUNTS as readonly number[]).includes(n)), cadence: z.enum(CADENCES) }),

  planCancel: z.strictObject({ subscriptionId: id, dueInDays: z.number().int().min(1).max(30) }),
  checkPlan: z.strictObject({ planId: id, answer: z.enum(["done", "not_yet", "dropped"]) }),

  trackLesson: z.strictObject({ name: z.enum(["lesson_started", "lesson_step_viewed", "lesson_completed"]), slug, step: z.number().int().min(0).max(50) }),
  ask: z.strictObject({ question: z.string().max(2000) }),
  switchUser: z.strictObject({ userId }),
} as const;

export type Invalid = { ok: false; reason: "invalid_input" };
export const INVALID: Invalid = { ok: false, reason: "invalid_input" };

export function parseInput<T extends z.ZodType>(schema: T, input: unknown): { ok: true; data: z.infer<T> } | Invalid {
  const r = schema.safeParse(input);
  return r.success ? { ok: true, data: r.data } : INVALID;
}
