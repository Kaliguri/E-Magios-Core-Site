/** Time helpers. Scenes are pure functions of time, so everything here is stateless. */

export type Ease = (u: number) => number;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export const easeIn: Ease = (u) => u * u * u;
export const easeOut: Ease = (u) => 1 - (1 - u) ** 3;
/** Overshoots the end a little and settles back. */
export const easeBack: Ease = (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
export const easeInOut: Ease = (u) => u * u * (3 - 2 * u);

/** Progress 0..1 of `t` through the [from, to] segment. */
export const seg = (t: number, from: number, to: number, ease: Ease = easeInOut) =>
  ease(clamp01((t - from) / (to - from)));

/** There and back: out by `at`, home by `at + hold + back`. */
export const thrust = (t: number, at: number, out = 0.12, hold = 0.06, back = 0.3) =>
  seg(t, at - out, at, easeIn) - seg(t, at + hold, at + hold + back);

/** Fades in over `fade` after `from` and out over `fade` before `to`. */
export const windowed = (t: number, from: number, to: number, fade = 0.25) =>
  Math.min(clamp01((t - from) / fade), clamp01((to - t) / fade));

/** Deterministic pseudo-random 0..1, so a frame looks the same however it was reached. */
export function hash(seed: number, index = 0): number {
  const v = Math.sin(seed * 127.1 + index * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/** Looping phase 0..1 that also behaves for negative time. */
export const phase = (v: number) => v - Math.floor(v);
