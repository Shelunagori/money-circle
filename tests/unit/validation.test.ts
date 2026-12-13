import { describe, it, expect } from "vitest";
import { S, parseInput } from "@/lib/validation";

const bad = (schema: Parameters<typeof parseInput>[0], v: unknown) => expect(parseInput(schema, v).ok, JSON.stringify(v)).toBe(false);
const good = (schema: Parameters<typeof parseInput>[0], v: unknown) => expect(parseInput(schema, v).ok, JSON.stringify(v)).toBe(true);

describe("server action input schemas", () => {
  it("post: kind is one of three, body is text, no client-owned 'warned', no extra fields", () => {
    good(S.post, { kind: "win", body: "Packed lunch", confirmed: false });
    good(S.post, { kind: "reflection", body: "Nice", lessonSlug: "your-brain-on-money" });
    bad(S.post, { kind: "rant", body: "x" });
    bad(S.post, { kind: "win", body: 42 });
    bad(S.post, { kind: "win", body: "x".repeat(2001) });
    bad(S.post, { kind: "win", body: "x", warned: true });
    bad(S.post, { kind: "win", body: "x", userId: "jo" });
    bad(S.post, { kind: "win", body: "x", lessonSlug: "../../etc" });
  });
  it("ids are positive integers; user ids are short slugs", () => {
    good(S.react, { postId: 3, emoji: "👏" });
    bad(S.react, { postId: "3", emoji: "👏" });
    bad(S.react, { postId: -1, emoji: "👏" });
    bad(S.react, { postId: 1.5, emoji: "👏" });
    bad(S.react, { postId: 3, emoji: "💩" });
    good(S.nudge, { toId: "jo" });
    bad(S.nudge, { toId: "jo'; drop table users;--" });
    good(S.mute, { userId: "jo", on: true });
    bad(S.mute, { userId: "jo", on: "yes" });
    good(S.report, { postId: 1, reason: "Reported from feed" });
    bad(S.report, { postId: 1, reason: "x".repeat(201) });
  });
  it("ritual: steps 1–5, pulse 1–5, text lengths bounded", () => {
    good(S.step, { id: 1, n: 5 });
    bad(S.step, { id: 1, n: 6 });
    good(S.pulse, { id: 1, score: 1 });
    bad(S.pulse, { id: 1, score: 0 });
    bad(S.pulse, { id: 1, score: 9 });
    bad(S.pick, { id: 1, text: "" });
    bad(S.pick, { id: 1, text: "x".repeat(121) });
    bad(S.finish, { id: 1, text: "x".repeat(501) });
    good(S.lastDone, { actionId: 2 });
  });
  it("goals and withdrawals: integer cents within sane bounds, preset amounts, known cadences", () => {
    good(S.startWithdrawal, { goalId: 1, amountCents: 5000 });
    bad(S.startWithdrawal, { goalId: 1, amountCents: 0 });
    bad(S.startWithdrawal, { goalId: 1, amountCents: 12.5 });
    bad(S.startWithdrawal, { goalId: 1, amountCents: 1e12 });
    good(S.completeWithdrawal, { goalId: 1, requestedCents: 5000, finalCents: 0 });
    bad(S.completeWithdrawal, { goalId: 1, requestedCents: 5000, finalCents: -1 });
    bad(S.completeWithdrawal, { goalId: 1, requestedCents: 5000, finalCents: 6000 });
    good(S.autoTransfer, { goalId: 1, amountCents: 2500, cadence: "weekly" });
    bad(S.autoTransfer, { goalId: 1, amountCents: 2600, cadence: "weekly" });
    bad(S.autoTransfer, { goalId: 1, amountCents: 2500, cadence: "hourly" });
    good(S.createGoal, { name: "Trip", target: "1,500" });
    bad(S.createGoal, { name: "x".repeat(41), target: "1" });
  });
  it("subscriptions, learn and the user switcher", () => {
    good(S.planCancel, { subscriptionId: 1, dueInDays: 7 });
    bad(S.planCancel, { subscriptionId: 1, dueInDays: 31 });
    good(S.checkPlan, { planId: 1, answer: "not_yet" });
    bad(S.checkPlan, { planId: 1, answer: "maybe" });
    good(S.trackLesson, { name: "lesson_started", slug: "your-brain-on-money", step: 1 });
    bad(S.trackLesson, { name: "anything", slug: "x", step: 1 });
    good(S.ask, { question: "What is the ostrich effect?" });
    bad(S.ask, { question: 7 });
    bad(S.ask, { question: "x".repeat(2001) });
    good(S.switchUser, { userId: "rosa" });
    bad(S.switchUser, { userId: "Rosa!" });
  });
  it("a failed parse says only 'invalid_input', never echoes the input", () => {
    const r = parseInput(S.nudge, { toId: "<script>alert(1)</script>" });
    expect(r).toEqual({ ok: false, reason: "invalid_input" });
  });
});
