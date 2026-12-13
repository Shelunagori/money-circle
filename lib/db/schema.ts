import {
  pgTable, text, integer, boolean, timestamp, jsonb, serial, date, vector, primaryKey, index,
} from "drizzle-orm/pg-core";

export const EMBED_DIM = 1024;

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  avatarColor: text("avatar_color").notNull(),
  cohort: text("cohort", { enum: ["circle", "solo"] }).notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull(),
});

export const goals = pgTable("goals", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  targetCents: integer("target_cents").notNull(),
  balanceCents: integer("balance_cents").notNull().default(0),
  isAutoPot: boolean("is_auto_pot").notNull().default(false),
});

export const autoTransfers = pgTable("auto_transfers", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  goalId: integer("goal_id").notNull().references(() => goals.id),
  amountCents: integer("amount_cents").notNull(),
  cadence: text("cadence", { enum: ["weekly", "biweekly", "monthly"] }).notNull(),
  active: boolean("active").notNull().default(true),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  goalId: integer("goal_id").notNull().references(() => goals.id),
  type: text("type", { enum: ["deposit", "withdraw"] }).notNull(),
  amountCents: integer("amount_cents").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull(),
});

export const withdrawalAttempts = pgTable("withdrawal_attempts", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  goalId: integer("goal_id").notNull().references(() => goals.id),
  requestedCents: integer("requested_cents").notNull(),
  finalCents: integer("final_cents").notNull(),
  outcome: text("outcome", { enum: ["withdrew_full", "withdrew_less", "kept"] }).notNull(),
  at: timestamp("at", { withTimezone: true }).notNull(),
});

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  monthlyCents: integer("monthly_cents").notNull(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  status: text("status", { enum: ["active", "cancelled"] }).notNull().default("active"),
});

export const cancelPlans = pgTable("cancel_plans", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  subscriptionId: integer("subscription_id").notNull().references(() => subscriptions.id),
  dueBy: date("due_by").notNull(),
  status: text("status", { enum: ["planned", "done", "not_yet", "dropped"] }).notNull().default("planned"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  checkedAt: timestamp("checked_at", { withTimezone: true }),
});

export const weeklyActions = pgTable("weekly_actions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  week: date("week").notNull(),
  text: text("text").notNull(),
  source: text("source", { enum: ["ritual", "lesson"] }).notNull(),
  done: boolean("done").notNull().default(false),
});

export const journeySteps = pgTable("journey_steps", {
  userId: text("user_id").notNull().references(() => users.id),
  step: integer("step").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.userId, t.step] })]);

export const rituals = pgTable("rituals", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  week: date("week").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  stepsDone: integer("steps_done").notNull().default(0),
});

export const gratitudeEntries = pgTable("gratitude_entries", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  ritualId: integer("ritual_id").references(() => rituals.id),
  text: text("text").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull(),
});

export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
});

export const lessonSteps = pgTable("lesson_steps", {
  id: serial("id").primaryKey(),
  lessonId: integer("lesson_id").notNull().references(() => lessons.id),
  idx: integer("idx").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  diagramKey: text("diagram_key").notNull(),
});

export const lessonChunks = pgTable("lesson_chunks", {
  id: serial("id").primaryKey(),
  lessonStepId: integer("lesson_step_id").notNull().references(() => lessonSteps.id),
  text: text("text").notNull(),
  embedder: text("embedder").notNull().default("local"),
  embedding: vector("embedding", { dimensions: EMBED_DIM }),
});

export const lessonProgress = pgTable("lesson_progress", {
  userId: text("user_id").notNull().references(() => users.id),
  lessonId: integer("lesson_id").notNull().references(() => lessons.id),
  lastStep: integer("last_step").notNull().default(0),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.userId, t.lessonId] })]);

export const circles = pgTable("circles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

export const circleMembers = pgTable("circle_members", {
  circleId: integer("circle_id").notNull().references(() => circles.id),
  userId: text("user_id").notNull().references(() => users.id),
  role: text("role", { enum: ["member", "host"] }).notNull().default("member"),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull(),
  leftAt: timestamp("left_at", { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.circleId, t.userId] })]);

export const circlePosts = pgTable("circle_posts", {
  id: serial("id").primaryKey(),
  circleId: integer("circle_id").notNull().references(() => circles.id),
  userId: text("user_id").notNull().references(() => users.id),
  kind: text("kind", { enum: ["one_small_thing", "win", "reflection"] }).notNull(),
  body: text("body").notNull(),
  lessonId: integer("lesson_id").references(() => lessons.id),
  amountWarningShown: boolean("amount_warning_shown").notNull().default(false),
  postedAnyway: boolean("posted_anyway").notNull().default(false),
  /** What the server's amount detector found: kinds only ("amount" / "keyword"), never the matched text. */
  detectedKinds: jsonb("detected_kinds").$type<string[]>().notNull().default([]),
  hidden: boolean("hidden").notNull().default(false),
  at: timestamp("at", { withTimezone: true }).notNull(),
});

export const reactions = pgTable("reactions", {
  postId: integer("post_id").notNull().references(() => circlePosts.id),
  userId: text("user_id").notNull().references(() => users.id),
  emoji: text("emoji").notNull(),
}, (t) => [primaryKey({ columns: [t.postId, t.userId, t.emoji] })]);

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  reporterId: text("reporter_id").notNull().references(() => users.id),
  postId: integer("post_id").references(() => circlePosts.id),
  reason: text("reason").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull(),
});

export const mutes = pgTable("mutes", {
  muterId: text("muter_id").notNull().references(() => users.id),
  mutedId: text("muted_id").notNull().references(() => users.id),
  at: timestamp("at", { withTimezone: true }).notNull(),
}, (t) => [primaryKey({ columns: [t.muterId, t.mutedId] })]);

export const nudges = pgTable("nudges", {
  id: serial("id").primaryKey(),
  circleId: integer("circle_id").notNull().references(() => circles.id),
  fromUserId: text("from_user_id").notNull().references(() => users.id),
  toUserId: text("to_user_id").notNull().references(() => users.id),
  week: date("week").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  cohort: text("cohort", { enum: ["circle", "solo"] }).notNull(),
  name: text("name").notNull(),
  props: jsonb("props").$type<Record<string, unknown>>().notNull().default({}),
  at: timestamp("at", { withTimezone: true }).notNull(),
}, (t) => [index("events_name_at_idx").on(t.name, t.at), index("events_user_idx").on(t.userId)]);
