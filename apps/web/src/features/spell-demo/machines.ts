import { beam, glow, shock } from './fx';
import { mix, shade, TEAM, type P3, type Pt, type Stage } from './stage';
import { clamp01, lerp } from './timing';

/** Automatons and devices: a steel cube with one large part that tells who it is. */

export const SPARK = '#5fc4ff';
const STEEL = TEAM.machine;
const DARK = '#5b6873';

/** `part` is a cube with one large detail, `built` a figure of cubes, `sign` a cube with a mark. */
export type MachineLook = 'part' | 'built' | 'sign';
export const LOOK: MachineLook = 'part';

export interface MachineOptions {
  /** Where it looks, along one of the board axes. */
  face?: Pt;
  hits?: number[];
  alpha?: number;
  name?: string;
  dx?: number;
  /** 1 works, 0 is switched off: the light goes out and the parts drop. */
  power?: number;
  look?: MachineLook;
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

type Mark = 'sickle' | 'shield' | 'fist';

/** Mark on the two visible faces of a cube; `u` runs along the face, `v` upwards. */
const MARKS: Record<Mark, Pt[]> = {
  sickle: [
    ...Array.from({ length: 13 }, (_, j): Pt => {
      const a = -0.5 + (j / 12) * 3.7;
      return [Math.cos(a) * 0.27, 0.36 + Math.sin(a) * 0.27];
    }),
    ...Array.from({ length: 13 }, (_, j): Pt => {
      const a = 3.2 - (j / 12) * 3.7;
      return [Math.cos(a) * 0.17 + 0.05, 0.31 + Math.sin(a) * 0.19];
    }),
  ],
  shield: [
    [-0.24, 0.58],
    [0, 0.66],
    [0.24, 0.58],
    [0.22, 0.3],
    [0, 0.08],
    [-0.22, 0.3],
  ],
  fist: [
    [-0.24, 0.12],
    [0.24, 0.12],
    [0.24, 0.62],
    [0.14, 0.62],
    [0.14, 0.4],
    [0.05, 0.4],
    [0.05, 0.62],
    [-0.05, 0.62],
    [-0.05, 0.4],
    [-0.14, 0.4],
    [-0.14, 0.62],
    [-0.24, 0.62],
  ],
};

/** Body with a glowing slit. Returns the height at which the parts hang. */
function body(
  k: Stage,
  at: Pt,
  label: string,
  mark: Mark,
  size: number,
  height: number,
  o: MachineOptions,
) {
  const { hits, alpha = 1, name = label, dx = 0, power = 1, look = LOOK } = o;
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
  if (look === 'built') {
    const w = 0.62 * size;
    for (const s of [-1, 1])
      slab(k, [x + s * w * 0.27, y - s * w * 0.27, 0], [0.2, 0.2], 0.4 * height, DARK, depth);
    slab(k, [x, y, 0.4 * height], [w, w], 0.5 * height, tone, depth + 0.01, alpha);
    k.cube(at, tone, name, { hits, alpha, dx, z: 0.9 * height, size: 0.52 * size });
    slit(0.18 * size, 0.9 * height + 0.22 * size, 0.07);
    return 0.45 * height;
  }
  k.cube(at, tone, name, { hits, alpha, dx, size, height });
  const r = 0.35 * size;
  const tall = 0.72 * height * size;
  if (look === 'sign') {
    const s = size * 1.02;
    for (const side of [0, 1]) {
      k.add(depth + 0.02, () => {
        k.ctx.globalAlpha = alpha;
        const lift = k.lift(x, y) + (tall - 0.72 * s) / 2;
        const put = ([u, v]: Pt) =>
          side ? k.p(x + r, y - u * s, lift + v * s) : k.p(x + u * s, y + r, lift + v * s);
        k.poly(MARKS[mark].map(put), light);
      });
    }
    glow(k, [x + r, y + r, tall / 2], 1, SPARK, 0.4 * power * alpha);
    return tall * 0.4;
  }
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
  const { alpha = 1, power = 1, swing = 0, look = LOOK } = o;
  const hang = body(k, at, 'Жнец', 'sickle', 0.92, look === 'built' ? 0.95 : 1.05, o);
  if (look === 'sign' || alpha < 0.35) return;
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
  const { face = [1, 0], alpha = 1, power = 1, raise = 0, look = LOOK } = o;
  const height = look === 'built' ? 1.2 : 1.4;
  body(k, at, 'Защитник', 'shield', 1.05, height, o);
  if (look === 'sign') return;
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
  const { face = [1, 0], alpha = 1, power = 1, reach = 0.95, open = 0, look = LOOK } = o;
  const hang = body(k, at, 'Робот-Рука', 'fist', 1.05, look === 'built' ? 1 : 1.1, o);
  if (look === 'sign') return;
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
