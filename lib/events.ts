import { eq } from "drizzle-orm";
import type { Db } from "./db/client";
import { events, users } from "./db/schema";

/** Every trackable action. Dashboard metrics are computed only from these. */
export const EVENT_NAMES = [
  "app_opened",
  "ritual_started", "ritual_step_completed", "ritual_completed",
  "pulse_answered",
  "small_thing_picked", "small_thing_done",
  "gratitude_saved",
  "goal_created", "auto_transfer_set",
  "subscription_review_opened",
  "cancel_plan_created", "cancel_plan_checked",
  "withdrawal_started", "withdrawal_paused",
  "lesson_started", "lesson_step_viewed", "lesson_completed", "question_asked",
  "circle_post_created", "circle_amount_warning", "circle_reaction", "circle_nudge_sent",
  "circle_muted", "circle_reported", "circle_left", "circle_rejoined",
  "circle_post_limited", "circle_nudge_limited",
] as const;

export type EventName = (typeof EVENT_NAMES)[number];

export interface LogEventInput {
  userId: string;
  name: EventName;
  props?: Record<string, unknown>;
  at?: Date;
}

/** Validate an event without writing it. Throws on bad input. */
export function validateEvent({ name, props = {} }: Pick<LogEventInput, "name" | "props">) {
  if (!(EVENT_NAMES as readonly string[]).includes(name)) throw new Error(`Unknown event: ${name}`);
  if (name === "pulse_answered") {
    const s = props.score;
    if (typeof s !== "number" || !Number.isInteger(s) || s < 1 || s > 5) {
      throw new Error("pulse_answered needs an integer score from 1 to 5");
    }
  }
}

/** Single entry point for tracking. Stamps the user's cohort so every event reads like an A/B arm. */
export async function logEvent(db: Db, input: LogEventInput) {
  validateEvent(input);
  const [u] = await db.select({ cohort: users.cohort }).from(users).where(eq(users.id, input.userId));
  if (!u) throw new Error(`No such user: ${input.userId}`);
  await db.insert(events).values({
    userId: input.userId,
    cohort: u.cohort,
    name: input.name,
    props: input.props ?? {},
    at: input.at ?? new Date(),
  });
}
