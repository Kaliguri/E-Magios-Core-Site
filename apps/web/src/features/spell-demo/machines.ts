import { arcPath, beam, embers, glow, halo, orb, shock, shot, sweep, sword } from './fx';
import { mix, shade, TEAM, type P3, type Pt, type Stage } from './stage';
import { clamp01, easeOut, lerp, seg } from './timing';

/** Automatons and devices: a steel cube with one large part that tells who it is. */

export const SPARK = '#5fc4ff';
const STEEL = TEAM.machine;
const DARK = '#5b6873';

export interface MachineOptions {
  /** Where it looks, along one of the board axes. */
  face?: Pt;
  hits?: number[];
  alpha?: number;
  name?: string;
  dx?: number;
  /** 1 works, 0 is switched off: the light goes out and the parts drop. */
  power?: number;
}

/** Upright plate; (x, y) is the centre, `wx` and `wy` are its sides on the board. */
export function slab(
  k: Stage,
  [x, y, z]: P3,
  [wx, wy]: Pt,
  h: number,
  color: string,
  depth: number,
  alpha = 1,
) {
  if (h <= 0.01 || alpha <= 0) return;
  k.add(depth, () => {
    const [a, b] = [wx / 2, wy / 2];
    const up = k.lift(x, y) + z;
    const q = (dx: number, dy: number, dz: number) => k.p(x + dx, y + dy, up + dz);
    const body = mix(color, k.lit(color, x, y, z + h / 2), 0.55);
    k.ctx.globalAlpha = alpha;
    k.poly([q(-a, b, h), q(a, b, h), q(a, b, 0), q(-a, b, 0)], shade(body, -0.14));
    k.poly([q(a, -b, h), q(a, b, h), q(a, b, 0), q(a, -b, 0)], shade(body, -0.4));
    k.poly([q(-a, -b, h), q(a, -b, h), q(a, b, h), q(-a, b, h)], shade(body, 0.2));
  });
}

/** Body with a glowing slit. Returns the height at which the parts hang. */
function body(k: Stage, at: Pt, label: string, size: number, height: number, o: MachineOptions) {
  const { hits, alpha = 1, name = label, dx = 0, power = 1 } = o;
  const [x, y] = at;
  const tone = mix(DARK, STEEL, 0.25 + power * 0.75);
  const depth = x + y + 0.1;
  const light = mix('#26303a', SPARK, power);
  const slit = (r: number, z: number, wide: number) => {
    const up = z + k.lift(x, y);
    const line: P3[] = [
      [x - r * 0.72, y + r, up],
      [x + r, y + r, up],
      [x + r, y - r * 0.72, up],
    ];
    if (power > 0.05) glow(k, [x + r, y + r, up], 0.8, SPARK, 0.4 * power * alpha);
    beam(k, line, light, wide, alpha, depth + 0.02, power > 0.4);
  };
  k.lamp(x, y, 0.4, SPARK, 0.35 * power * alpha);
  k.cube(at, tone, name, { hits, alpha, dx, size, height });
  const r = 0.35 * size;
  const tall = 0.72 * height * size;
  slit(r, tall * 0.68, 0.1);
  return tall * 0.4;
}

/** Sickle standing upright; the blade is light, so it is lit by itself. */
function sickle(k: Stage, at: P3, rot: number, side: -1 | 1, depth: number, power: number) {
  const size = 0.95;
  k.add(depth, () => {
    const { ctx } = k;
    ctx.translate(...k.p(at[0], at[1], at[2] + k.lift(at[0], at[1])));
    ctx.rotate(rot);
    // The left one is a mirror of the right one: both hooks look outwards.
    ctx.scale(size * side, size);
    k.poly(
      [
        [-0.05, 0.42],
        [0.05, 0.42],
        [0.05, -0.12],
        [-0.05, -0.12],
      ],
      '#3b444d',
    );
    const blade = (outer: number, inner: number, shift: number): Pt[] => [
      ...Array.from({ length: 15 }, (_, j): Pt => {
        const a = Math.PI - (j / 14) * 3.5;
        return [0.42 + Math.cos(a) * outer, -0.12 - Math.sin(a) * outer];
      }),
      ...Array.from({ length: 15 }, (_, j): Pt => {
        const a = Math.PI - 3.5 + (j / 14) * 3.5;
        return [0.42 + shift + Math.cos(a) * inner, -0.12 + shift - Math.sin(a) * inner];
      }),
    ];
    k.poly(blade(0.47, 0.34, 0.07), mix('#4b5762', SPARK, power));
    k.poly(blade(0.45, 0.4, 0.03), mix('#6f7d88', '#ffffff', power * 0.9));
  });
  if (power > 0.05) glow(k, at, 0.9 * size, SPARK, 0.35 * power);
}

/** Reaper: a small machine with two sickles; `swing` 0..1 carries them through a cut. */
export function reaper(k: Stage, at: Pt, o: MachineOptions & { swing?: number } = {}) {
  const { alpha = 1, power = 1, swing = 0 } = o;
  const hang = body(k, at, 'Жнец', 0.92, 1.05, o);
  if (alpha < 0.35) return;
  // Sickles stay to the left and right of the cube on screen, whatever it looks at.
  const turn = Math.sin(clamp01(swing) * Math.PI);
  for (const s of [-1, 1] as const) {
    const q: P3 = [at[0] + s * 0.37 + turn * 0.2, at[1] - s * 0.37 + turn * 0.2, hang + 0.1];
    const rot = s * (0.05 + turn * 1.2) + (1 - power) * s * 1.2;
    sickle(k, q, rot, s, at[0] + at[1] + 0.32, power);
  }
}

/** Guard: a tall machine with two shields; `raise` 0..1 closes them in front of it. */
export function guard(k: Stage, at: Pt, o: MachineOptions & { raise?: number } = {}) {
  const { face = [1, 0], alpha = 1, power = 1, raise = 0 } = o;
  body(k, at, 'Защитник', 1.05, 1.4, o);
  const side: Pt = [-face[1], face[0]];
  const u = clamp01(raise);
  for (const s of [-1, 1]) {
    const f = lerp(0.14, 0.6, u);
    const w = s * lerp(0.56, 0.33, u);
    const [ox, oy]: Pt = [face[0] * f + side[0] * w, face[1] * f + side[1] * w];
    const flat = u > 0.5;
    const along = flat ? 0.6 : 0.62;
    // Closed shields stand across the way of the enemy, lowered ones along the body.
    const across = flat === Math.abs(face[0]) > 0;
    const size: Pt = across ? [0.14, along] : [along, 0.14];
    const near = ox + oy >= 0 ? 0.25 : -0.12;
    const z = lerp(0.12, 0.05, u) * power;
    const deep = at[0] + at[1] + 0.1 + near + (ox + oy) * 0.05;
    const tall = 0.98;
    slab(k, [at[0] + ox, at[1] + oy, z], size, tall, mix(DARK, '#b9c6d0', power), deep, alpha);
    // A line of light down the middle of the visible side.
    const out: Pt = across ? [size[0] / 2, 0] : [0, size[1] / 2];
    const lift = k.lift(...at);
    beam(
      k,
      [
        [at[0] + ox + out[0], at[1] + oy + out[1], z + 0.16 + lift],
        [at[0] + ox + out[0], at[1] + oy + out[1], z + tall - 0.16 + lift],
      ],
      mix('#26303a', SPARK, power),
      0.09,
      alpha,
      deep + 0.001,
      power > 0.4,
    );
  }
}

/**
 * Robot Hand: a machine with one huge arm. `reach` is how far the fist is from the
 * body in cells, `z` its height, `open` 0..1 spreads the fingers.
 */
export function hand(
  k: Stage,
  at: Pt,
  o: MachineOptions & { reach?: number; z?: number; open?: number } = {},
) {
  const { face = [1, 0], alpha = 1, power = 1, reach = 0.95, open = 0 } = o;
  const hang = body(k, at, 'Робот-Рука', 1.05, 1.1, o);
  const z = (o.z ?? 0.16) * power;
  const side: Pt = [-face[1], face[0]];
  const from: P3 = [at[0] + face[0] * 0.4, at[1] + face[1] * 0.4, hang + 0.1];
  const to: P3 = [at[0] + face[0] * reach, at[1] + face[1] * reach, z + 0.22];
  const n = Math.max(1, Math.round((reach - 0.6) / 0.34));
  const deep = (p: P3) => p[0] + p[1] + (face[0] + face[1] > 0 ? 0.25 : -0.25);
  for (let j = 0; j < n; j++) {
    const q = from.map((v, i) => lerp(v, to[i], (j + 0.4) / n)) as P3;
    const w = j % 2 ? 0.24 : 0.3;
    slab(k, [q[0], q[1], q[2] - w / 2], [w, w], w, j % 2 ? DARK : STEEL, deep(q), alpha);
  }
  slab(k, [to[0], to[1], z], [0.62, 0.62], 0.6, mix(DARK, '#b9c6d0', power), deep(to), alpha);
  // Three fingers: a fist when closed, a claw when open.
  for (const s of [-1, 0, 1]) {
    const w = s * lerp(0.2, 0.4, open);
    const f = lerp(0.32, 0.55, open);
    const q: P3 = [
      to[0] + face[0] * f + side[0] * w,
      to[1] + face[1] * f + side[1] * w,
      z + (s === 0 ? lerp(0.06, 0.5, open) : 0.06),
    ];
    const long = lerp(0.14, 0.5, open);
    const size: Pt = Math.abs(face[0]) > 0 ? [long, 0.15] : [0.15, long];
    slab(k, q, size, lerp(0.48, 0.2, open), STEEL, deep(q) + 0.05, alpha);
  }
  glow(k, [to[0], to[1], z + 0.6], 0.5, SPARK, 0.25 * power * alpha);
}

/** Sparks of a machine that has just been broken. */
export const breakdown = (k: Stage, at: Pt, when: number) => shock(k, at, 1.2, when, SPARK, 16);

/** An order of the caster flies to the machine and arrives at the moment `at`. */
export function order(k: Stage, from: Pt, to: Pt, at: number) {
  shot(k, arcPath([...from, 1], [...to, 0.8], 1), at - 0.45, at, 0.16, SPARK);
  shock(k, to, 0.7, at, SPARK, 6);
}

// ---- devices worn by the caster ------------------------------------------------
// Every device is one steel part on a cube that stands at `at`.

const BRIGHT = '#b9c6d0';
const deepAt = ([x, y]: Pt, d: number) => x + y + 0.1 + d;

/** Shield Generator: a backpack with an aerial. */
export function pack(k: Stage, at: Pt, charge = 1, alpha = 1) {
  const [x, y] = at;
  slab(k, [x - 0.42, y - 0.05, 0.1], [0.3, 0.56], 0.62, STEEL, deepAt(at, 0.2), alpha);
  beam(
    k,
    [
      [x - 0.42, y + 0.1, 0.7],
      [x - 0.42, y + 0.1, 1.15],
    ],
    SPARK,
    0.06,
    alpha,
    deepAt(at, 0.3),
  );
  orb(k, [x - 0.42, y + 0.1, 1.18], 0.06 + 0.08 * charge, SPARK, alpha);
}

/** Scout Eye: a lens over the face. Returns the point where its light starts. */
export function lens(k: Stage, at: Pt, power = 1): P3 {
  const [x, y] = at;
  slab(k, [x + 0.4, y + 0.02, 0.36], [0.14, 0.4], 0.28, STEEL, deepAt(at, 0.2));
  orb(k, [x + 0.5, y + 0.05, 0.5], 0.06 + 0.08 * power, SPARK);
  return [x + 0.5, y + 0.05, 0.5];
}

/** Ultralight Blade; the angle is on screen. */
export function blade(k: Stage, at: Pt, rot = -0.95, alpha = 1) {
  const [x, y] = at;
  sword(k, [x + 0.5, y + 0.35, 0.45], rot, alpha, 1.45);
  glow(k, [x + 0.7, y + 0.35, 0.8], 0.6, SPARK, 0.3 * alpha);
}

/** Solid bar between two points, without the halo of light. */
function rod(k: Stage, a: P3, b: P3, width: number, color: string, depth: number, alpha = 1) {
  if (alpha <= 0) return;
  k.add(depth, () => {
    const { ctx } = k;
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(...k.p(...a));
    ctx.lineTo(...k.p(...b));
    ctx.stroke();
  });
}

/** Revolver aimed along `dir` (a unit vector). Returns the muzzle. */
export function gun(k: Stage, at: Pt, dir: Pt, kick = 0, z = 0.55, alpha = 1): P3 {
  const point = (d: number, up = 0): P3 => [
    at[0] + dir[0] * (d - kick * 0.15),
    at[1] + dir[1] * (d - kick * 0.15),
    z + up + kick * 0.12 * d,
  ];
  const deep = deepAt(at, dir[0] + dir[1] >= -0.3 ? 0.45 : -0.2);
  rod(k, point(0.42, -0.02), point(0.46, -0.28), 0.16, DARK, deep, alpha);
  rod(k, point(0.4), point(1.05), 0.17, BRIGHT, deep + 0.001, alpha);
  rod(k, point(0.5), point(0.66), 0.28, STEEL, deep + 0.002, alpha);
  rod(k, point(0.56, 0.02), point(0.6, 0.02), 0.1, SPARK, deep + 0.003, alpha);
  return point(1.08);
}

/** Prosthetic arm along x: `reach` is how far the fist goes from the body. */
export function arm(k: Stage, at: Pt, reach = 0.72, tone = SPARK, size = 1, alpha = 1) {
  const [x, y] = at;
  const n = Math.max(1, Math.round((reach - 0.3) / 0.3));
  for (let j = 0; j < n; j++) {
    const px = x + lerp(0.25, reach - 0.15, (j + 0.4) / n);
    slab(k, [px, y + 0.5, 0.2], [0.3, 0.24], 0.26, j % 2 ? DARK : STEEL, px + y + 0.68, alpha);
  }
  const s = 0.42 * size;
  slab(k, [x + reach, y + 0.5, 0.33 - s / 2], [s, s], s, BRIGHT, x + reach + y + 0.75, alpha);
  glow(k, [x + reach, y + 0.5, 0.33 + s / 2], 0.6 * size, tone, 0.6 * alpha);
}

/** Energy Armour: plates on the visible sides. */
export function plates(k: Stage, at: Pt, light = 0.35) {
  const [x, y] = at;
  slab(k, [x + 0.02, y + 0.38, 0.08], [0.6, 0.08], 0.42, STEEL, deepAt(at, 0.2));
  slab(k, [x + 0.38, y + 0.02, 0.08], [0.08, 0.6], 0.42, STEEL, deepAt(at, 0.2));
  k.glass(x, y, 0, 0.95, 0.9, SPARK, light);
}

/** Blade held out along the board angle `a`. */
function held(k: Stage, [x, y]: Pt, a: number, z: number) {
  const [sx, sy] = k.p(Math.cos(a), Math.sin(a));
  const at: P3 = [x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, z];
  sword(k, at, Math.atan2(sy, sx), 1, 1.45);
  glow(k, at, 0.7, SPARK, 0.3);
}

/** One cut: the blade goes from the board angle `a` over `turn` radians at the moment `at`. */
export interface Cut {
  at: number;
  a: number;
  turn: number;
  z?: number;
}

/** Caster's blade that makes the given cuts and returns to rest between them. */
export function fencer(k: Stage, at: Pt, cuts: Cut[], r = 1.8, rest = 0.9, tone = SPARK) {
  let a = rest;
  let z = 0.45;
  cuts.forEach((cut, j) => {
    const { t } = k;
    a = lerp(a, cut.a, seg(t, cut.at - 0.2, cut.at - 0.06));
    a = lerp(a, cut.a + cut.turn, seg(t, cut.at - 0.06, cut.at + 0.1, easeOut));
    z = lerp(z, cut.z ?? 0.45, seg(t, cut.at - 0.2, cut.at));
    const next = cuts[j + 1]?.at ?? Infinity;
    if (next - cut.at > 0.6) a = lerp(a, rest, seg(t, cut.at + 0.3, cut.at + 0.6));
    const white = j % 2 ? '#ffffff' : tone;
    sweep(k, at, cut.z ?? 0.45, r, cut.a, cut.turn, cut.at - 0.06, white, 0.45);
  });
  held(k, at, a, z);
}

/** Protective field of the generator: the cells it covers and light floating over them. */
export function aura(
  k: Stage,
  at: Pt,
  r: number,
  alpha: number,
  { grow = 1, dense = 0, tone = SPARK }: { grow?: number; dense?: number; tone?: string } = {},
) {
  if (alpha <= 0) return;
  k.area(at, r, alpha, grow, tone);
  const edge = Math.min(r + 0.5, grow * (r + 1));
  const wide = 0.05 * Math.max(1, r / 5);
  halo(k, at, 0.35, edge, tone, alpha * (0.35 + dense * 0.4), wide);
  for (let j = 1; j <= 2; j++)
    halo(k, at, 0.35 + j * 0.4, edge * (1 - j * 0.06), tone, alpha * dense * 0.7, wide * 1.3);
  embers(k, [...at, 0], edge * 0.9, tone, alpha * 0.8, 12 + Math.round(dense * 10));
}
