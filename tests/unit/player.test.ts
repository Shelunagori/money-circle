import { describe, it, expect } from "vitest";
import { playerReducer, initPlayer } from "@/lib/learn/player";

describe("playerReducer", () => {
  const s0 = initPlayer(5);
  it("starts at step 1 of N, paused", () => expect(s0).toEqual({ step: 1, total: 5, playing: false }));
  it("next/prev clamp to bounds", () => {
    expect(playerReducer(s0, { type: "prev" }).step).toBe(1);
    let s = s0;
    for (let i = 0; i < 10; i++) s = playerReducer(s, { type: "next" });
    expect(s.step).toBe(5);
  });
  it("toggle plays and pauses", () => {
    const p = playerReducer(s0, { type: "toggle" });
    expect(p.playing).toBe(true);
    expect(playerReducer(p, { type: "toggle" }).playing).toBe(false);
  });
  it("tick advances only while playing and stops at the end", () => {
    expect(playerReducer(s0, { type: "tick" }).step).toBe(1);
    let s = { ...s0, playing: true, step: 4 };
    s = playerReducer(s, { type: "tick" });
    expect(s).toMatchObject({ step: 5, playing: true });
    s = playerReducer(s, { type: "tick" });
    expect(s).toMatchObject({ step: 5, playing: false });
  });
  it("manual navigation pauses autoplay", () => {
    const p = { ...s0, playing: true };
    expect(playerReducer(p, { type: "next" }).playing).toBe(false);
  });
  it("goto clamps", () => {
    expect(playerReducer(s0, { type: "goto", step: 9 }).step).toBe(5);
    expect(playerReducer(s0, { type: "goto", step: 0 }).step).toBe(1);
  });
  it("toggle at the last step restarts from 1", () => {
    expect(playerReducer({ step: 5, total: 5, playing: false }, { type: "toggle" })).toEqual({ step: 1, total: 5, playing: true });
  });
});
