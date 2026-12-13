-- Remove duplicates that would block the new unique indexes (demo data; keeps the oldest row of each group).
DELETE FROM "cancel_plans" a USING "cancel_plans" b
  WHERE a."subscription_id" = b."subscription_id" AND a."status" IN ('planned','not_yet') AND b."status" IN ('planned','not_yet')
  AND (a."due_by", a."id") > (b."due_by", b."id");--> statement-breakpoint
UPDATE "gratitude_entries" g SET "ritual_id" = NULL FROM "rituals" a, "rituals" b
  WHERE g."ritual_id" = a."id" AND a."user_id" = b."user_id" AND a."week" = b."week" AND a."id" > b."id";--> statement-breakpoint
DELETE FROM "rituals" a USING "rituals" b WHERE a."user_id" = b."user_id" AND a."week" = b."week" AND a."id" > b."id";--> statement-breakpoint
DELETE FROM "nudges" a USING "nudges" b WHERE a."circle_id" = b."circle_id" AND a."from_user_id" = b."from_user_id" AND a."to_user_id" = b."to_user_id" AND a."week" = b."week" AND a."id" > b."id";--> statement-breakpoint
DELETE FROM "reports" a USING "reports" b WHERE a."reporter_id" = b."reporter_id" AND a."post_id" = b."post_id" AND a."id" > b."id";--> statement-breakpoint
DELETE FROM "auto_transfers" a USING "auto_transfers" b WHERE a."goal_id" = b."goal_id" AND a."id" > b."id";--> statement-breakpoint
ALTER TABLE "auto_transfers" DROP CONSTRAINT "auto_transfers_goal_id_goals_id_fk";
--> statement-breakpoint
ALTER TABLE "cancel_plans" DROP CONSTRAINT "cancel_plans_subscription_id_subscriptions_id_fk";
--> statement-breakpoint
ALTER TABLE "reactions" DROP CONSTRAINT "reactions_post_id_circle_posts_id_fk";
--> statement-breakpoint
ALTER TABLE "reports" DROP CONSTRAINT "reports_post_id_circle_posts_id_fk";
--> statement-breakpoint
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_goal_id_goals_id_fk";
--> statement-breakpoint
ALTER TABLE "withdrawal_attempts" DROP CONSTRAINT "withdrawal_attempts_goal_id_goals_id_fk";
--> statement-breakpoint
ALTER TABLE "auto_transfers" ADD CONSTRAINT "auto_transfers_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cancel_plans" ADD CONSTRAINT "cancel_plans_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_post_id_circle_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."circle_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_post_id_circle_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."circle_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "withdrawal_attempts" ADD CONSTRAINT "withdrawal_attempts_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "auto_transfers_goal_uq" ON "auto_transfers" USING btree ("goal_id");--> statement-breakpoint
CREATE UNIQUE INDEX "cancel_plans_one_open_uq" ON "cancel_plans" USING btree ("subscription_id") WHERE "cancel_plans"."status" in ('planned', 'not_yet');--> statement-breakpoint
CREATE UNIQUE INDEX "nudges_once_a_week_uq" ON "nudges" USING btree ("circle_id","from_user_id","to_user_id","week");--> statement-breakpoint
CREATE UNIQUE INDEX "reports_reporter_post_uq" ON "reports" USING btree ("reporter_id","post_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rituals_user_week_uq" ON "rituals" USING btree ("user_id","week");--> statement-breakpoint
ALTER TABLE "auto_transfers" ADD CONSTRAINT "auto_transfers_amount_pos" CHECK ("auto_transfers"."amount_cents" > 0);--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_target_pos" CHECK ("goals"."target_cents" > 0);--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_balance_nonneg" CHECK ("goals"."balance_cents" >= 0);--> statement-breakpoint
ALTER TABLE "rituals" ADD CONSTRAINT "rituals_steps_range" CHECK ("rituals"."steps_done" between 0 and 5);--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_monthly_nonneg" CHECK ("subscriptions"."monthly_cents" >= 0);--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_amount_pos" CHECK ("transactions"."amount_cents" > 0);--> statement-breakpoint
ALTER TABLE "withdrawal_attempts" ADD CONSTRAINT "withdrawal_amounts_ok" CHECK ("withdrawal_attempts"."requested_cents" > 0 and "withdrawal_attempts"."final_cents" >= 0 and "withdrawal_attempts"."final_cents" <= "withdrawal_attempts"."requested_cents");