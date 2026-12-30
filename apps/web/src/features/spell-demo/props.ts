import { DISTANCE, PALETTE, type Kit, type Point } from './kit';
import { clamp01, easeOut, hash, lerp } from './timing';
import type { CameraKey } from './types';

/** Reusable stage props and framing presets for the scenes. */

export const RANGE = {
  near: { cells: DISTANCE.near, label: 'Ближняя дистанция' },
  small: { cells: DISTANCE.small, label: 'Малая дистанция' },
  medium: { cells: DISTANCE.medium, label: 'Средняя дистанция' },
};

/** Opens on the whole field and moves in while the name card is up. */
export const zoomIn = (x: number, y: number, zoom: number): CameraKey[] => [
  { at: -9, x: 8, y: 4.5, zoom: 1 },
  { at: -0.95, x, y, zoom },
];

/** One framing for the whole scene. */
export const fixed = (x: number, y: number, zoom: number): CameraKey[] => [{ at: -9, x, y, zoom }];

export const mix = (a: Point, b: Point, u: number): Point => [
  lerp(a[0], b[0], u),
  lerp(a[1], b[1], u),
];

/** Quadratic curve through a control point. */
export const curve =
  (a: Point, via: Point, b: Point) =>
  (u: number): Point =>
    mix(mix(a, via, u), mix(via, b, u), u);

/** 1 at the moment `at`, fading to 0 over `life`; 0 before it. */
export const decay = (t: number, at: number, life: number) =>
  t < at ? 0 : 1 - clamp01((t - at) / life);

interface StrokeOptions {
  width?: number;
  alpha?: number;
  glow?: number;
  dash?: number[];
  dashOffset?: number;
}

/** Glowing polyline or any other path. */
export function stroke(
  k: Kit,
  color: string,
  path: (ctx: CanvasRenderingContext2D) => void,
  { width = 0.06, alpha = 1, glow = 0.25, dash, dashOffset = 0 }: StrokeOptions = {},
) {
  k.scoped(alpha, (ctx) => {
    if (glow) k.neon(color, glow);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = 'round';
    if (dash) {
      ctx.setLineDash(dash);
      ctx.lineDashOffset = dashOffset;
    }
    ctx.beginPath();
    path(ctx);
    ctx.stroke();
  });
}

export function fill(
  k: Kit,
  color: string,
  path: (ctx: CanvasRenderingContext2D) => void,
  { alpha = 1, glow = 0 }: { alpha?: number; glow?: number } = {},
) {
  k.scoped(alpha, (ctx) => {
    if (glow) k.neon(color, glow);
    ctx.fillStyle = color;
    ctx.beginPath();
    path(ctx);
    ctx.fill();
  });
}

/** Thread between a caster and a maintained spell. */
export function tether(k: Kit, a: Point, b: Point, color: string, alpha: number) {
  stroke(
    k,
    color,
    (ctx) => {
      ctx.moveTo(...a);
      ctx.quadraticCurveTo((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.7, ...b);
    },
    { width: 0.045, alpha: alpha * 0.55, glow: 0, dash: [0.16, 0.2], dashOffset: -k.time * 0.9 },
  );
}

/** Pointed bolt flying along a curve between two moments, with a tail. */
export function dart(
  k: Kit,
  path: (u: number) => Point,
  t: number,
  from: number,
  to: number,
  color: string,
  size = 0.45,
) {
  if (t < from || t >= to) return;
  const at = (time: number) => path(clamp01((time - from) / (to - from)));
  const [x, y] = at(t);
  const [bx, by] = at(t - 0.02 < from ? from : t - 0.02);
  const [nx, ny] = at(t + 0.02);
  k.trail(at, t, from, size * 0.18, color, 0.18);
  k.glow(x, y, size * 1.1, color, 0.6);
  needle(k, x, y, Math.atan2(ny - by, nx - bx), size, color);
}

/** Sharp two-tone needle centred at (x, y). */
export function needle(
  k: Kit,
  x: number,
  y: number,
  angle: number,
  size: number,
  color: string,
  alpha = 1,
) {
  k.scoped(alpha, (ctx) => {
    ctx.translate(x, y);
    ctx.rotate(angle);
    k.neon(color, 0.25);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(size * 0.6, 0);
    ctx.lineTo(0, -size * 0.17);
    ctx.lineTo(-size * 0.5, 0);
    ctx.lineTo(0, size * 0.17);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffffb0';
    ctx.beginPath();
    ctx.moveTo(size * 0.6, 0);
    ctx.lineTo(0, -size * 0.07);
    ctx.lineTo(-size * 0.3, 0);
    ctx.lineTo(0, size * 0.07);
    ctx.fill();
  });
}

/** Ordinary arrow of an enemy archer, pointing along `angle`. */
export function arrow(k: Kit, x: number, y: number, angle: number, alpha = 1) {
  k.scoped(alpha, (ctx) => {
    ctx.translate(x, y);
    ctx.rotate(angle);
    k.neon(PALETTE.ink, 0.12);
    ctx.strokeStyle = ctx.fillStyle = PALETTE.ink;
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    ctx.moveTo(-0.4, 0);
    ctx.lineTo(0.25, 0);
    ctx.moveTo(-0.4, 0);
    ctx.lineTo(-0.52, -0.11);
    ctx.moveTo(-0.4, 0);
    ctx.lineTo(-0.52, 0.11);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0.42, 0);
    ctx.lineTo(0.2, -0.11);
    ctx.lineTo(0.2, 0.11);
    ctx.fill();
  });
}

/** Crescent swoosh of a blade: appears in a flash and thins out. */
export function slash(
  k: Kit,
  age: number,
  x: number,
  y: number,
  r: number,
  angle: number,
  color: string,
  { sweep = 2, life = 0.35, width = 0.24 }: { sweep?: number; life?: number; width?: number } = {},
) {
  if (age < 0 || age > life) return;
  const u = age / life;
  const open = easeOut(clamp01(u * 2.5));
  const start = angle - sweep / 2;
  const end = start + sweep * open;
  const thick = width * (1 - u);
  k.scoped(1 - u * u, (ctx) => {
    k.neon(color, 0.35);
    for (const [tint, w] of [
      [color, thick],
      ['#ffffff', thick * 0.45],
    ] as const) {
      ctx.fillStyle = tint;
      ctx.beginPath();
      const n = 18;
      for (let j = 0; j <= n; j++) {
        const a = lerp(start, end, j / n);
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      for (let j = n; j >= 0; j--) {
        const a = lerp(start, end, j / n);
        const inner = r - w * Math.sin((Math.PI * j) / n);
        ctx.lineTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
      }
      ctx.fill();
    }
  });
}

/** Angular boulder; the seed fixes its outline. */
export function rock(
  k: Kit,
  x: number,
  y: number,
  r: number,
  seed: number,
  {
    angle = 0,
    alpha = 1,
    color = '#8a7862',
  }: { angle?: number; alpha?: number; color?: string } = {},
) {
  if (r <= 0) return;
  k.scoped(alpha, (ctx) => {
    ctx.translate(x, y);
    ctx.rotate(angle);
    const point = (j: number, scale: number): Point => {
      const a = ((j + (hash(seed, j) - 0.5) * 0.5) / 8) * Math.PI * 2;
      const d = r * (0.8 + hash(seed + 3, j) * 0.3) * scale;
      return [Math.cos(a) * d, Math.sin(a) * d];
    };
    ctx.fillStyle = color;
    ctx.strokeStyle = '#d9c4a0';
    ctx.lineWidth = Math.min(0.045, r * 0.12);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let j = 0; j < 8; j++) ctx.lineTo(...point(j, 1));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff22';
    ctx.beginPath();
    for (let j = 4; j < 8; j++) ctx.lineTo(...point(j, 0.85));
    ctx.fill();
  });
}

/** Upright stone slab growing out of the ground; (x, y) is its foot. */
export function slab(k: Kit, x: number, y: number, w: number, h: number, alpha = 1) {
  if (h <= 0.02) return;
  k.scoped(alpha, (ctx) => {
    ctx.fillStyle = '#7d6c57';
    ctx.strokeStyle = '#d9c4a0';
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x - w * 0.42, y - h * 0.92);
    ctx.lineTo(x - w * 0.05, y - h);
    ctx.lineTo(x + w * 0.44, y - h * 0.86);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
}

/** One cell of masonry, top-left corner at (col, row). */
export function brick(k: Kit, col: number, row: number, shift = 0, alpha = 1) {
  k.scoped(alpha, (ctx) => {
    ctx.fillStyle = '#5d554e';
    ctx.strokeStyle = '#8c8177';
    ctx.lineWidth = 0.04;
    ctx.beginPath();
    ctx.roundRect(col + 0.06 + shift, row + 0.04, 0.88, 0.92, 0.08);
    ctx.fill();
    ctx.stroke();
  });
}

/** Chain of links stretched from `a` to `b`. */
export function chain(k: Kit, a: Point, b: Point, color: string, alpha = 1) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (length < 0.05) return;
  const n = Math.max(1, Math.round(length / 0.17));
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  k.scoped(alpha, (ctx) => {
    k.neon(color, 0.25);
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.045;
    for (let j = 0; j < n; j++) {
      const [x, y] = mix(a, b, (j + 0.5) / n);
      ctx.beginPath();
      ctx.ellipse(x, y, 0.12, j % 2 ? 0.075 : 0.025, angle, 0, 7);
      ctx.stroke();
    }
  });
}

export function heart(k: Kit, x: number, y: number, r: number, color: string, alpha = 1, tilt = 0) {
  if (r <= 0) return;
  k.scoped(alpha, (ctx) => {
    ctx.translate(x, y);
    ctx.rotate(tilt);
    k.neon(color, 0.3);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.bezierCurveTo(-r * 1.7, -r * 0.1, -r * 0.9, -r * 1.3, 0, -r * 0.45);
    ctx.bezierCurveTo(r * 0.9, -r * 1.3, r * 1.7, -r * 0.1, 0, r);
    ctx.fill();
  });
}

/** Overlapping soft circles: smoke, fog, spores. */
export function puffs(
  k: Kit,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
  { n = 18, seed = 60 }: { n?: number; seed?: number } = {},
) {
  if (r <= 0) return;
  for (let j = 0; j < n; j++) {
    const a = hash(seed, j) * Math.PI * 2 + k.time * (0.2 + hash(seed + 1, j) * 0.3);
    const d = Math.sqrt(hash(seed + 2, j)) * r;
    fill(
      k,
      color,
      (ctx) =>
        ctx.arc(
          x + Math.cos(a) * d,
          y + Math.sin(a) * d,
          r * (0.3 + hash(seed + 3, j) * 0.3),
          0,
          7,
        ),
      { alpha: alpha * 0.16 },
    );
  }
}

/** Ghost copies left behind by a very fast move. */
export function afterimages(
  k: Kit,
  kind: 'caster' | 'ally' | 'enemy' | 'automaton',
  a: Point,
  b: Point,
  alpha: number,
  color?: string,
) {
  for (let j = 0; j < 5; j++) {
    k.actor(kind, ...mix(a, b, j / 5), { alpha: alpha * (0.12 + j * 0.1), color });
  }
}
