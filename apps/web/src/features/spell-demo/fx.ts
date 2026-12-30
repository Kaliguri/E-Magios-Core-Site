import { fade, mix, shade, TEAM, type P3, type Pt, type Stage } from './stage';
import { clamp01, easeOut, hash, lerp, phase, seg, windowed } from './timing';

/** Magic effects shared by the scenes. Every function draws one frame and keeps no state. */

export type Path = (u: number) => P3;

export const blend = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

/** Flight from one point to another with an arc `height` cells tall. */
export const arcPath =
  (a: P3, b: P3, height = 0, sway = 0): Path =>
  (u) => {
    const bow = Math.sin(Math.PI * u);
    return [
      lerp(a[0], b[0], u) + bow * sway,
      lerp(a[1], b[1], u) + bow * sway,
      lerp(a[2], b[2], u) + bow * height,
    ];
  };

/** 1 at the moment `at`, fading to 0 over `life`; 0 before it. */
export const decay = (t: number, at: number, life: number) =>
  t < at ? 0 : 1 - clamp01((t - at) / life);

export const depthOf = ([x, y]: Pt) => x + y;

/** Polyline through board points: a coloured body with a white core. */
export function beam(
  k: Stage,
  points: P3[],
  color: string,
  width: number,
  alpha = 1,
  depth?: number,
  core = true,
) {
  if (alpha <= 0 || points.length < 2) return;
  const mid = points[Math.floor(points.length / 2)];
  k.add(depth ?? mid[0] + mid[1] + 0.3, () => {
    const { ctx } = k;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [tone, w] of [
      [fade(color, 0.28), width * 2.6],
      [color, width],
      ...(core ? [['#ffffff', width * 0.38]] : []),
    ] as [string, number][]) {
      ctx.strokeStyle = tone;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (const q of points) ctx.lineTo(...k.p(...q));
      ctx.stroke();
    }
  });
}

/** Soft additive light; `flat` lays it on the ground. */
export function glow(k: Stage, at: P3, r: number, color: string, alpha: number, flat = false) {
  if (alpha <= 0.01 || r <= 0) return;
  k.add(flat ? at[0] + at[1] - 500 : at[0] + at[1] + 0.7, () => {
    const { ctx } = k;
    ctx.translate(...k.p(...at));
    if (flat) ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, fade(color, alpha * 0.8));
    g.addColorStop(0.35, fade(color, alpha * 0.32));
    g.addColorStop(1, fade(color, 0));
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
  });
}

/** Ball of light. */
export function orb(k: Stage, at: P3, r: number, color: string, alpha = 1) {
  if (r <= 0.005 || alpha <= 0) return;
  glow(k, at, r * 3.6, color, 0.7 * alpha);
  k.add(at[0] + at[1] + 0.75, () => {
    const { ctx } = k;
    const [x, y] = k.p(...at);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, shade(color, 0.55));
    g.addColorStop(1, color);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  });
}

/** Ball of light with a tapering tail and a lamp, flying along a path from `from` to `to`. */
export function shot(
  k: Stage,
  path: Path,
  from: number,
  to: number,
  r: number,
  color: string,
  ease: (u: number) => number = (u) => u,
) {
  const at = (time: number) => path(ease(clamp01((time - from) / (to - from))));
  if (k.t < from || k.t >= to) return;
  const head = at(k.t);
  k.lamp(...head, color, 0.35 + r * 2.4);
  glow(k, [head[0], head[1], 0.02], r * 4, color, 0.4, true);
  const n = 20;
  for (let j = 1; j <= n; j++) {
    const past = k.t - j * 0.012;
    if (past < from) break;
    const q = at(past);
    const u = 1 - j / n;
    k.add(head[0] + head[1] + 0.6, () => {
      const { ctx } = k;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = fade(color, 0.08 + u * 0.32);
      ctx.beginPath();
      ctx.arc(...k.p(...q), r * (0.15 + u * 0.85), 0, 7);
      ctx.fill();
    });
  }
  orb(k, head, r, color);
}

/** Pointed crystal of light aimed along the screen direction from `a` to `b`. */
export function shard(k: Stage, a: P3, b: P3, size: number, color: string, alpha = 1) {
  if (size <= 0.01 || alpha <= 0) return;
  k.add(a[0] + a[1] + 0.8, () => {
    const { ctx } = k;
    const [x, y] = k.p(...a);
    const [qx, qy] = k.p(...b);
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(qy - y, qx - x));
    k.poly(
      [
        [size, 0],
        [0, -size * 0.26],
        [-size * 0.8, 0],
        [0, size * 0.26],
      ],
      color,
    );
    k.poly(
      [
        [size, 0],
        [0, -size * 0.11],
        [-size * 0.45, 0],
        [0, size * 0.11],
      ],
      '#ffffff',
    );
  });
}

/** Shard flying along a path with a light trail. */
export function dart(k: Stage, path: Path, from: number, to: number, size: number, color: string) {
  if (k.t < from || k.t >= to) return;
  const u = (k.t - from) / (to - from);
  const at = path(u);
  const tail = Array.from({ length: 8 }, (_, j) => path(Math.max(0, u - (7 - j) * 0.035)));
  beam(k, tail, color, size * 0.22, 0.7, at[0] + at[1] + 0.7, false);
  k.lamp(...at, color, 0.35);
  glow(k, at, size * 2, color, 0.5);
  shard(k, at, path(Math.min(1, u + 0.02)), size, color);
}

/** Ordinary arrow of an enemy archer. */
export function arrow(k: Stage, a: P3, b: P3, alpha = 1) {
  k.add(a[0] + a[1] + 0.8, () => {
    const { ctx } = k;
    const [x, y] = k.p(...a);
    const [qx, qy] = k.p(...b);
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(qy - y, qx - x));
    ctx.strokeStyle = '#d8c3a0';
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    ctx.moveTo(-0.55, 0);
    ctx.lineTo(0.3, 0);
    ctx.stroke();
    k.poly(
      [
        [0.5, 0],
        [0.25, -0.12],
        [0.25, 0.12],
      ],
      '#eef3f6',
    );
    k.poly(
      [
        [-0.5, 0],
        [-0.68, -0.13],
        [-0.4, 0],
        [-0.68, 0.13],
      ],
      TEAM.foe,
    );
  });
}

/**
 * Tongue of flame: three nested layers whose edges sway smoothly. Everything is a
 * sine of time, so nothing pops in or out. Height and half-width are in canvas units.
 */
export function tongue(
  k: Stage,
  x: number,
  y: number,
  height: number,
  width: number,
  seed: number,
  tone?: string,
  alpha = 1,
  z = 0,
) {
  if (height <= 0.02 || alpha <= 0) return;
  const { t } = k;
  const layers = tone
    ? [shade(tone, -0.25), tone, shade(tone, 0.55)]
    : ['#e2481c', '#ff9426', '#ffe58a'];
  const wild = Math.max(1, width / 0.3);
  k.add(x + y + 0.05, () => {
    const { ctx } = k;
    const [ox, oy] = k.p(x, y, z || k.lift(x, y));
    const tall =
      height * (1 + 0.147 * Math.sin(t * 7 + seed * 2.1) + 0.084 * Math.sin(t * 12.7 + seed));
    layers.forEach((color, j) => {
      const s = 1 - j * 0.3;
      const h = tall * (1 - j * 0.27);
      const w = width * s;
      const edge = (side: number): Pt[] =>
        Array.from({ length: 9 }, (_, q): Pt => {
          const v = q / 8;
          const belly = Math.sin(Math.PI * Math.min(1, 0.22 + v * 0.78)) ** 0.8;
          const sway = Math.sin(t * 5.2 + seed + v * 3.4) * 0.12 * v * v * wild;
          const lick = Math.sin(t * 9 + seed * 3 + v * 7 + side) * 0.03 * v * wild;
          return [ox + sway + lick + side * w * belly, oy + 0.07 * s - v * h];
        });
      ctx.globalAlpha = (j === 0 ? 0.85 : 0.95) * alpha;
      k.poly([...edge(-1), ...edge(1).reverse()], color);
    });
  });
}

/** Small fire on the board; `power` 0..1 raises and lowers it. */
export function fire(k: Stage, x: number, y: number, power: number, seed: number, tone?: string) {
  if (power <= 0.02) return;
  tongue(k, x, y, 0.95 * power, 0.29 * power ** 0.85, seed, tone);
  // A few sparks that fade in and out while rising.
  embers(k, [x, y, 0.35], 0.2, tone ?? '#ffb347', power * 0.9, 3, seed);
  glow(k, [x, y, 0.02], 0.9 * power, tone ?? '#ff7a1f', 0.4, true);
}

/** Dots of light floating up; each one fades in and out on its own. */
export function embers(
  k: Stage,
  [x, y, z]: P3,
  r: number,
  color: string,
  alpha: number,
  n = 12,
  seed = 1,
) {
  if (alpha <= 0) return;
  for (let j = 0; j < n; j++) {
    const u = phase(k.t * (0.45 + hash(seed, j) * 0.4) + hash(seed + 1, j));
    const a = hash(seed + 2, j) * Math.PI * 2;
    const d = Math.sqrt(hash(seed + 3, j)) * r;
    const at: P3 = [x + Math.cos(a) * d, y + Math.sin(a) * d, z + u * 1.1];
    k.add(at[0] + at[1] + 0.65, () => {
      const { ctx } = k;
      ctx.globalAlpha = Math.min(1, alpha) * Math.sin(Math.PI * u);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(...k.p(...at), 0.035 + hash(seed + 4, j) * 0.03, 0, 7);
      ctx.fill();
    });
  }
}

/** Ring of force over the ground plus sparks thrown along ballistic arcs. */
export function shock(k: Stage, [x, y]: Pt, r: number, at: number, color: string, sparks = 14) {
  const age = k.t - at;
  if (age < 0 || age > 1.1) return;
  const u = clamp01(age / 0.5);
  if (u < 1) {
    const ring = Array.from({ length: 41 }, (_, j): P3 => {
      const a = (j / 40) * Math.PI * 2;
      const d = r * easeOut(u);
      return [x + Math.cos(a) * d, y + Math.sin(a) * d, 0.06];
    });
    beam(k, ring, color, 0.12 * (1 - u) + 0.02, 1 - u, x + y - 0.6);
  }
  for (let j = 0; j < sparks; j++) {
    const a = hash(j, 11) * Math.PI * 2;
    const speed = (0.6 + hash(j, 12)) * Math.min(2.4, 0.7 + r * 0.5);
    const up = 1.8 + hash(j, 13) * 2.4;
    const pos = (s: number): P3 => [
      x + Math.cos(a) * speed * s,
      y + Math.sin(a) * speed * s,
      Math.max(0, 0.3 + up * s - 4.6 * s * s),
    ];
    beam(
      k,
      [pos(Math.max(0, age - 0.05)), pos(age)],
      color,
      0.05,
      1 - age / 1.1,
      x + y + 0.9,
      false,
    );
  }
}

/** Tiles jump in a wave that runs away from the centre. */
export const ripple =
  (t: number, [x, y]: Pt, r: number, at: number, height = 0.4) =>
  (tx: number, ty: number) => {
    const d = Math.hypot(tx - x, ty - y);
    if (d > r + 0.8 || t < at) return 0;
    const u = clamp01((t - at - d * 0.06) / 0.34);
    return Math.sin(Math.PI * u) * height * (1 - d / (r + 2.5));
  };

/** Tiles glow hot after a blast and cool down. */
export const heat =
  (t: number, [x, y]: Pt, r: number, at: number, hot: string, cold: string, life = 2.4) =>
  (tx: number, ty: number): [string, number] | null => {
    const d = Math.hypot(tx - x, ty - y);
    if (d > r + 0.3 || t < at + d * 0.04) return null;
    const u = (1 - seg(t, at + life * 0.4, at + life)) * (1 - (d / (r + 1)) * 0.6);
    return [mix(cold, hot, u * 1.4 - 0.35), u * 0.85];
  };

/** Light of an explosion: a lamp, a flash and a ring. */
export function blast(k: Stage, at: Pt, r: number, when: number, color: string, sparks = 16) {
  const u = decay(k.t, when, 0.7);
  k.lamp(at[0], at[1], 0.8, color, u * (1 + r * 0.45));
  glow(k, [at[0], at[1], 0.5], 1.2 + r * 0.95, color, u);
  glow(k, [at[0], at[1], 0.5], 0.8 + r * 0.45, '#fff4d8', decay(k.t, when, 0.3));
  shock(k, at, r + 0.5, when, shade(color, 0.35), sparks);
}

/** Swoosh of a blade in the horizontal plane, from angle `a` over `sweep` radians. */
export function sweep(
  k: Stage,
  [x, y]: Pt,
  z: number,
  r: number,
  a: number,
  turn: number,
  at: number,
  color: string,
  life = 0.4,
) {
  const age = k.t - at;
  if (age < 0 || age > life) return;
  const u = age / life;
  const open = easeOut(clamp01(u * 2.4));
  const thick = 0.42 * r * (1 - u);
  k.lamp(x + Math.cos(a + turn / 2) * r, y + Math.sin(a + turn / 2) * r, z, color, 0.6 * (1 - u));
  k.add(x + y + 0.85, () => {
    const { ctx } = k;
    ctx.globalAlpha = 1 - u * u;
    for (const [tone, w] of [
      [color, thick],
      ['#ffffff', thick * 0.4],
    ] as [string, number][]) {
      const n = 16;
      const outer: Pt[] = [];
      const inner: Pt[] = [];
      for (let j = 0; j <= n; j++) {
        const b = a + turn * open * (j / n);
        const d = r - w * Math.sin((Math.PI * j) / n);
        outer.push(k.p(x + Math.cos(b) * r, y + Math.sin(b) * r, z));
        inner.push(k.p(x + Math.cos(b) * d, y + Math.sin(b) * d, z));
      }
      k.poly([...outer, ...inner.reverse()], tone);
    }
  });
}

/** Jagged bolt between two points. */
export function lightning(k: Stage, a: P3, b: P3, color: string, alpha: number, seed: number) {
  if (alpha <= 0) return;
  const fork = Math.floor(k.t * 14) + seed * 31;
  const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.8));
  const points = Array.from({ length: n + 1 }, (_, j): P3 => {
    const u = j / n;
    const off = j === 0 || j === n ? 0 : 0.34;
    return [
      lerp(a[0], b[0], u) + (hash(fork, j) - 0.5) * off,
      lerp(a[1], b[1], u) + (hash(fork + 3, j) - 0.5) * off,
      lerp(a[2], b[2], u) + (hash(fork + 7, j) - 0.5) * off * 1.6,
    ];
  });
  k.lamp(b[0], b[1], b[2], color, alpha * 0.7);
  beam(k, points, color, 0.08, alpha, Math.max(a[0] + a[1], b[0] + b[1]) + 0.6);
}

/** Overlapping translucent balls: smoke, fog, spores. */
export function puffs(
  k: Stage,
  [x, y]: Pt,
  r: number,
  color: string,
  alpha: number,
  n = 20,
  seed = 60,
  height = 0.7,
) {
  if (alpha <= 0 || r <= 0) return;
  for (let j = 0; j < n; j++) {
    const a = hash(seed, j) * Math.PI * 2 + k.t * (0.15 + hash(seed + 1, j) * 0.25);
    const d = Math.sqrt(hash(seed + 2, j)) * r;
    const at: P3 = [
      x + Math.cos(a) * d,
      y + Math.sin(a) * d,
      0.15 + hash(seed + 4, j) * height + Math.sin(k.t * 1.3 + j) * 0.05,
    ];
    k.add(at[0] + at[1] + 0.4, () => {
      const { ctx } = k;
      const [px, py] = k.p(...at);
      const size = 0.32 + hash(seed + 3, j) * 0.36;
      const g = ctx.createRadialGradient(px - size * 0.2, py - size * 0.3, 0, px, py, size);
      g.addColorStop(0, fade(shade(color, 0.3), 0.5));
      g.addColorStop(1, fade(color, 0.06));
      ctx.globalAlpha = Math.min(1, alpha) * 0.75;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, size, 0, 7);
      ctx.fill();
    });
  }
}

/** Chain of light; `sag` lowers its middle. */
export function chain(k: Stage, a: P3, b: P3, u: number, sag: number, color: string) {
  if (u <= 0) return;
  const front = a[0] + a[1] > b[0] + b[1];
  const at = (s: number): P3 => [
    lerp(a[0], b[0], s),
    lerp(a[1], b[1], s),
    lerp(a[2], b[2], s) + Math.sin(Math.PI * s) * (0.12 - sag),
  ];
  k.add(b[0] + b[1] + (front ? 0.5 : -0.3), () => {
    const { ctx } = k;
    const n = Math.max(6, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 7));
    for (let j = 0; j < n * u; j++) {
      const [x, y] = k.p(...at((j + 0.5) / n));
      const [nx, ny] = k.p(...at((j + 0.9) / n));
      const angle = Math.atan2(ny - y, nx - x);
      for (const [tone, w] of [
        [fade(color, 0.3), 0.2],
        [color, 0.085],
        ['#ffffff', 0.03],
      ] as [string, number][]) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = w;
        ctx.beginPath();
        if (j % 2) ctx.ellipse(x, y, 0.12, 0.065, angle, 0, 7);
        else {
          ctx.moveTo(x - Math.cos(angle) * 0.1, y - Math.sin(angle) * 0.1);
          ctx.lineTo(x + Math.cos(angle) * 0.1, y + Math.sin(angle) * 0.1);
        }
        ctx.stroke();
      }
    }
  });
}

/** Bands of light across the visible faces of a cube. */
export function bands(k: Stage, [x, y]: Pt, alpha: number, color: string) {
  const w = 0.37;
  for (const z of [0.24, 0.48]) {
    beam(
      k,
      [
        [x - w, y + w, z],
        [x + w, y + w, z],
        [x + w, y - w, z],
      ],
      color,
      0.09,
      alpha,
      x + y + 0.3,
    );
  }
}

/** Glowing crack in the ground. */
export function rift(k: Stage, [x, y]: Pt, u: number, color: string) {
  if (u <= 0) return;
  glow(k, [x, y, 0.02], 0.7 * u, color, 0.7 * u, true);
  k.add(x + y - 400, () => {
    const [ox, oy] = k.p(x, y, 0.01);
    const w = 0.26 * u;
    k.poly(
      [
        [ox - w, oy],
        [ox - 0.04, oy - 0.05],
        [ox + w, oy - 0.02],
        [ox + 0.05, oy + 0.06],
      ],
      '#ffffff',
    );
  });
}

/** Rune on the ground: a circle with a triangle inside. */
export function rune(
  k: Stage,
  [x, y, z]: P3,
  r: number,
  spin: number,
  color: string,
  alpha: number,
) {
  if (alpha <= 0) return;
  const round = Array.from({ length: 25 }, (_, j): P3 => {
    const a = (j / 24) * Math.PI * 2;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
  });
  const inner = Array.from({ length: 4 }, (_, j): P3 => {
    const a = spin + (j / 3) * Math.PI * 2;
    return [x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, z];
  });
  const depth = z < 0.1 ? x + y - 300 : x + y + 0.6;
  beam(k, round, color, 0.06, alpha, depth);
  beam(k, inner, color, 0.05, alpha, depth);
}

/** Small tumbling fragments thrown out of a point. */
export function debris(k: Stage, [x, y, z]: P3, at: number, color: string, n = 12, speed = 1.6) {
  const age = k.t - at;
  if (age < 0 || age > 1.3) return;
  for (let j = 0; j < n; j++) {
    const a = hash(j, 31) * Math.PI * 2;
    const v = speed * (0.4 + hash(j, 32) * 0.8);
    const up = 1.5 + hash(j, 33) * 2;
    const h = Math.max(0, z + up * age - 4.4 * age * age);
    const far = Math.min(age, 0.75);
    k.box(
      x + Math.cos(a) * v * far,
      y + Math.sin(a) * v * far,
      h,
      0.12 + hash(j, 34) * 0.14,
      0.12 + hash(j, 35) * 0.1,
      color,
      {
        alpha: clamp01((1.3 - age) / 0.4),
      },
    );
  }
}

/** Sword; the angle is on screen. */
export function sword(k: Stage, at: P3, rot: number, alpha = 1, size = 1.25) {
  if (alpha <= 0) return;
  k.add(at[0] + at[1] + 0.25, () => {
    const { ctx } = k;
    ctx.globalAlpha = alpha;
    ctx.translate(...k.p(...at));
    ctx.rotate(rot);
    ctx.scale(size, size);
    k.poly(
      [
        [0.1, -0.055],
        [0.62, -0.055],
        [0.76, 0],
        [0.1, 0],
      ],
      '#eef3f6',
    );
    k.poly(
      [
        [0.1, 0],
        [0.76, 0],
        [0.62, 0.055],
        [0.1, 0.055],
      ],
      '#a9b6be',
    );
    k.poly(
      [
        [0.05, -0.16],
        [0.13, -0.16],
        [0.13, 0.16],
        [0.05, 0.16],
      ],
      '#b58a52',
    );
    k.poly(
      [
        [-0.12, -0.045],
        [0.05, -0.045],
        [0.05, 0.045],
        [-0.12, 0.045],
      ],
      '#7d5b33',
    );
  });
}

export function heart(k: Stage, at: P3, r: number, color: string, alpha = 1) {
  if (r <= 0.01 || alpha <= 0) return;
  glow(k, at, r * 3, color, 0.5 * alpha);
  k.add(at[0] + at[1] + 0.8, () => {
    const { ctx } = k;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.translate(...k.p(...at));
    for (const [tone, s] of [
      [color, r],
      [shade(color, 0.45), r * 0.55],
    ] as [string, number][]) {
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.bezierCurveTo(-s * 1.7, -s * 0.1, -s * 0.9, -s * 1.3, 0, -s * 0.45);
      ctx.bezierCurveTo(s * 0.9, -s * 1.3, s * 1.7, -s * 0.1, 0, s);
      ctx.fill();
    }
  });
}

/** Copies left behind by a very fast move. */
export function afterimages(k: Stage, a: Pt, b: Pt, color: string, alpha: number) {
  if (alpha <= 0) return;
  for (let j = 0; j < 5; j++) {
    k.cube(blend(a, b, j / 5), color, '', { alpha: alpha * (0.1 + j * 0.09), name: '' });
  }
  for (const z of [0.15, 0.4, 0.65])
    beam(
      k,
      [
        [...a, z],
        [...b, z],
      ],
      color,
      0.05,
      alpha * 0.7,
    );
}

/** Dotted flight arc: where the spell is going to land. */
export function aim(k: Stage, path: Path, u: number, alpha: number, color = TEAM.mage) {
  if (u <= 0 || alpha <= 0) return;
  k.add(700, () => {
    const { ctx } = k;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    const n = 22;
    for (let j = 0; j <= n * u; j++) {
      ctx.beginPath();
      ctx.arc(...k.p(...path(j / n)), 0.055, 0, 7);
      ctx.fill();
    }
  });
}

/**
 * Common opening: the reach of the spell flashes on the board, then a ring closes
 * around the caster. Ends at the cast (t = 0).
 */
export function prelude(k: Stage, at: Pt, reach = 0, lead = 1.7, z = 0) {
  const { t } = k;
  if (reach) {
    const shown = windowed(t, -lead + 0.05, -0.1, 0.3) * 0.75;
    k.area(at, reach, shown, seg(t, -lead + 0.05, -lead + 0.7, easeOut), TEAM.mage);
  }
  const u = seg(t, -1.1, -0.05);
  const alpha = windowed(t, -1.15, 0.2, 0.15);
  if (alpha <= 0) return;
  k.lamp(at[0], at[1], z + 0.3, k.color, u * alpha * 0.6);
  const ring = (to: number): P3[] =>
    Array.from({ length: 33 }, (_, j): P3 => {
      const a = -Math.PI * 0.75 + (j / 32) * Math.PI * 2 * to;
      return [at[0] + Math.cos(a) * 0.72, at[1] + Math.sin(a) * 0.72, z + 0.03];
    });
  beam(k, ring(1), k.color, 0.05, alpha * 0.25, at[0] + at[1] - 0.8, false);
  if (u > 0.02) beam(k, ring(u), k.color, 0.09, alpha, at[0] + at[1] - 0.7);
}

export const STONE = '#9b8262';

/** Block broken into eight equal pieces that fly apart and lie down on the board. */
export function shatter(k: Stage, [x, y]: Pt, at: number, tall: number) {
  const age = k.t - at;
  if (age < 0 || age > 2) return;
  const fall = Math.min(age, 0.7);
  for (let j = 0; j < 8; j++) {
    const sx = j & 1 ? 1 : -1;
    const sy = j & 2 ? 1 : -1;
    const upper = j & 4 ? 1 : 0;
    const v = 1 + hash(j, 61) * 1.4;
    const z = Math.max(0, upper * tall * 0.5 + (1.4 + upper * 1.2) * fall - 5 * fall * fall);
    k.box(x + sx * (0.24 + v * fall), y + sy * (0.24 + v * 0.8 * fall), z, 0.44, 0.44, STONE, {
      alpha: clamp01((2 - age) / 0.5),
    });
  }
  puffs(k, [x, y], 1.3, '#b89a70', clamp01(1 - age / 1.2), 14, 6, 0.6);
}

/** Dotted thread of concentration between the caster and a maintained spell. */
export function tetherLight(k: Stage, a: Pt, b: Pt, color: string, alpha: number) {
  if (alpha <= 0) return;
  const path = arcPath([...a, 0.9], [...b, 0.8], 0.8);
  for (let j = 0; j < 14; j++) {
    const u = phase(j / 14 + k.t * 0.25);
    const at = path(u);
    k.add(at[0] + at[1] + 0.9, () => {
      k.ctx.globalAlpha = alpha * Math.sin(Math.PI * u);
      k.ctx.fillStyle = color;
      k.ctx.beginPath();
      k.ctx.arc(...k.p(...at), 0.06, 0, 7);
      k.ctx.fill();
    });
  }
}

/** Arrow that flies along a path and lands at the moment `at`. */
export function arrowTo(k: Stage, path: Path, at: number, life = 0.5) {
  const u = (k.t - at + life) / life;
  if (u > 0 && u < 1) arrow(k, path(u), path(Math.min(1, u + 0.03)));
}

/** Arrow that misses: passes over `b` at the moment `at` and flies further. */
export function arrowPast(k: Stage, a: P3, b: P3, at: number) {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const gone = far + ((k.t - at) * far) / 0.5;
  if (gone < 0 || gone > far + 3.5) return;
  const spot = (s: number): P3 => [
    lerp(a[0], b[0], s / far),
    lerp(a[1], b[1], s / far),
    lerp(a[2], b[2], s / far),
  ];
  arrow(k, spot(gone), spot(gone + 0.3), clamp01((far + 3.5 - gone) / 1.5));
}

/** Bullet of light: a line that runs from the muzzle to the target and fades. */
export function tracer(k: Stage, a: P3, b: P3, at: number, color: string, width = 0.1) {
  if (k.t < at) return;
  const u = clamp01((k.t - at) / 0.12);
  const head = a.map((v, j) => lerp(v, b[j], u)) as P3;
  const gone = decay(k.t, at, 0.4);
  beam(k, [a, head], color, width, gone, Math.max(a[0] + a[1], head[0] + head[1]) + 0.5);
  glow(k, a, 0.7 + width * 5, '#fff2c8', decay(k.t, at, 0.16));
  k.lamp(...head, color, gone * 1.2);
}

/** Circle of light at the height `z`; the far half goes behind whatever stands inside. */
export function halo(
  k: Stage,
  [x, y]: Pt,
  z: number,
  r: number,
  color: string,
  alpha: number,
  width = 0.05,
) {
  if (alpha <= 0 || r <= 0) return;
  for (const back of [0, 1]) {
    const arc = Array.from({ length: 25 }, (_, j): P3 => {
      const a = -Math.PI / 4 + (back + j / 24) * Math.PI;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
    });
    beam(k, arc, color, width, alpha, x + y + (back ? -r * 0.7 : r), false);
  }
}

/** Flames at the feet of a burning character. */
export function ablaze(k: Stage, [x, y]: Pt, power: number, seed = 3) {
  for (let j = 0; j < 4; j++)
    fire(
      k,
      x + 0.42 - j * 0.28,
      y + 0.42 - (j % 2) * 0.12,
      power * (0.75 + (j % 2) * 0.35),
      j + seed,
    );
  k.lamp(x, y, 0.4, '#ff8a2f', power * 0.7);
}

/** Calm surface of water made of tiles. */
export const sea = (t: number, x: number, y: number, height = 0.22) => ({
  h: height + Math.sin(x * 0.8 + y * 0.5 + t * 2.4) * 0.06,
  color: mix('#2f6fc4', '#4f9bff', 0.5 + Math.sin(x * 0.7 - y * 0.9 + t * 1.7) * 0.35),
});

/** Block of water one can look into; `h` is the level. Drawn over everyone who stands inside. */
export function pool(k: Stage, [x, y]: Pt, w: number, d: number, h: number, alpha: number) {
  if (alpha <= 0 || h <= 0.03) return;
  const [a, b] = [w / 2, d / 2];
  const wave = (u: number) => h + Math.sin(u * 1.1 + k.t * 2.4) * 0.07;
  const top = (p: Pt, q: Pt) =>
    Array.from({ length: 25 }, (_, j): Pt => {
      const [px, py] = blend(p, q, j / 24);
      return k.p(px, py, wave(px - py * 0.8));
    });
  const [n, e, s, l]: Pt[] = [
    [x - a, y - b],
    [x + a, y - b],
    [x + a, y + b],
    [x - a, y + b],
  ];
  k.add(x + y - a - b, () => {
    k.ctx.globalAlpha = alpha * 0.32;
    k.poly(
      [n, e, s, l].map((p) => k.p(...p)),
      '#1c4c94',
    );
  });
  k.add(x + y + a + b + 0.2, () => {
    const { ctx } = k;
    const [left, right] = [top(l, s), top(s, e)];
    ctx.globalAlpha = alpha * 0.34;
    k.poly([...left, k.p(...s), k.p(...l)], '#3f86e0');
    ctx.globalAlpha = alpha * 0.44;
    k.poly([...right, k.p(...e), k.p(...s)], '#2f6fc4');
    ctx.globalAlpha = alpha * 0.26;
    k.poly([...left, ...right, ...top(e, n), ...top(n, l)], '#8cc4ff');
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeStyle = '#d6ecff';
    ctx.lineWidth = 0.05;
    for (const line of [left, right, top(e, n), top(n, l)]) {
      ctx.beginPath();
      for (const p of line) ctx.lineTo(...p);
      ctx.stroke();
    }
  });
}

/** Breath under water: bubbles go up from a character to the surface. */
export function bubbles(k: Stage, [x, y]: Pt, level: number, alpha: number, seed = 1) {
  if (alpha <= 0) return;
  for (let j = 0; j < 5; j++) {
    const u = phase(k.t * 0.55 + j * 0.2 + seed * 0.37);
    const at: P3 = [
      x + Math.sin(u * 9 + j + seed) * 0.12,
      y + 0.1,
      0.75 + u * Math.max(0, level - 0.85),
    ];
    k.add(x + y + 0.9, () => {
      k.ctx.globalAlpha = alpha * Math.min(1, (1 - u) * 4) * 0.95;
      k.ctx.strokeStyle = '#e4f3ff';
      k.ctx.lineWidth = 0.035;
      k.ctx.beginPath();
      k.ctx.arc(...k.p(...at), 0.06 + (j % 3) * 0.035, 0, 7);
      k.ctx.stroke();
    });
  }
}

/** Whirlwind standing at a point: rings widen with height, torn pieces fly between them. */
export function funnel(
  k: Stage,
  [x, y]: Pt,
  {
    low,
    high,
    tall,
    color,
    alpha,
    rings = 8,
    scraps = 16,
  }: {
    /** Radius at the ground. */
    low: number;
    /** Radius at the top. */
    high: number;
    tall: number;
    color: string;
    alpha: number;
    rings?: number;
    scraps?: number;
  },
) {
  if (alpha <= 0) return;
  const { t } = k;
  const at = (u: number, a: number, r: number): P3 => [
    x + Math.cos(a) * r + Math.sin(t * 1.4 + u * 3) * 0.12 * tall * u,
    y + Math.sin(a) * r - Math.sin(t * 1.4 + u * 3) * 0.12 * tall * u,
    0.1 + u * tall,
  ];
  const width = Math.max(0.06, tall * 0.028);
  for (let j = 0; j < rings; j++) {
    const u = j / (rings - 1);
    const r = lerp(low, high, u ** 1.4) * (1 + Math.sin(t * 2 + j) * 0.05);
    const a = -t * (6.5 - u * 2.5) + j * 1.3;
    for (const half of [0, 1]) {
      const line = Array.from({ length: 13 }, (_, q) => at(u, a + half * 3.3 + (q / 12) * 2.5, r));
      const mid = line[6];
      const front = mid[0] + mid[1] > x + y;
      beam(
        k,
        line,
        j % 2 ? '#e2f8fd' : color,
        width,
        alpha * 0.75,
        x + y + (front ? high + 0.6 : -0.6),
        false,
      );
    }
  }
  for (let j = 0; j < scraps; j++) {
    const u = phase(t * 0.45 + hash(j, 141));
    const r = lerp(low, high, u ** 1.4) * 1.08;
    const p = at(u, hash(j, 142) * 7 - t * 5, r);
    const s = (0.1 + hash(j, 143) * 0.16) * Math.max(1, tall / 4);
    k.box(...p, s, s, j % 3 ? '#8a9095' : '#8a6a44', { alpha: alpha * Math.sin(Math.PI * u) });
  }
}
