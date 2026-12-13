export interface PlayerState { step: number; total: number; playing: boolean }
export type PlayerAction = { type: "next" } | { type: "prev" } | { type: "toggle" } | { type: "tick" } | { type: "goto"; step: number };

export const AUTOPLAY_MS = 7000;
export const initPlayer = (total: number): PlayerState => ({ step: 1, total, playing: false });
const clamp = (n: number, total: number) => Math.min(total, Math.max(1, n));

export function playerReducer(s: PlayerState, a: PlayerAction): PlayerState {
  switch (a.type) {
    case "next": return { ...s, step: clamp(s.step + 1, s.total), playing: false };
    case "prev": return { ...s, step: clamp(s.step - 1, s.total), playing: false };
    case "goto": return { ...s, step: clamp(a.step, s.total), playing: false };
    case "toggle":
      if (!s.playing && s.step === s.total) return { ...s, step: 1, playing: true };
      return { ...s, playing: !s.playing };
    case "tick":
      if (!s.playing) return s;
      if (s.step >= s.total) return { ...s, playing: false };
      return { ...s, step: s.step + 1 };
  }
}
