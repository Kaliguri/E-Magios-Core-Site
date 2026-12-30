import { glow } from './fx';
import { slab } from './machines';
import { shade, type P3, type Pt, type Stage } from './stage';

/** Living things and scenery built of the same blocks as the board. */

/** Tree made of blocks. */
export function tree(k: Stage, [x, y]: Pt, { lit = 0, size = 1, tone = '#4c8a4a' } = {}) {
  const s = size;
  k.box(x, y, 0, 0.6 * s, 1.7 * s, '#7a5636');
  k.box(x, y, 1.6 * s, 1.9 * s, 0.75 * s, tone, { depth: 0.1 });
  k.box(x, y, 2.3 * s, 1.2 * s, 0.7 * s, shade(tone, 0.16), { depth: 0.2 });
  glow(k, [x, y, 1.4 * s], 1.7 * s, '#8fd14f', lit * 0.5);
}

/** Four-legged animal; `way` is the side it looks at along the x axis. */
export function beast(
  k: Stage,
  [x, y, z]: P3,
  tone: string,
  { way = 1, size = 1, alpha = 1, step = 0 } = {},
) {
  const s = size;
  const deep = x + y;
  [
    [-0.3, -0.13],
    [0.3, -0.13],
    [-0.3, 0.13],
    [0.3, 0.13],
  ].forEach(([dx, dy], j) => {
    const swing = Math.sin(step + (j % 3 ? Math.PI : 0)) * 0.1;
    slab(
      k,
      [x + (dx + swing) * s, y + dy * s, z],
      [0.13 * s, 0.13 * s],
      0.3 * s,
      shade(tone, -0.2),
      deep + dy,
      alpha,
    );
  });
  slab(k, [x, y, z + 0.26 * s], [0.88 * s, 0.4 * s], 0.34 * s, tone, deep + 0.16, alpha);
  const head = deep + (way > 0 ? 0.4 : -0.2);
  slab(k, [x + way * 0.52 * s, y, z + 0.44 * s], [0.38 * s, 0.36 * s], 0.34 * s, tone, head, alpha);
  slab(
    k,
    [x + way * 0.76 * s, y, z + 0.46 * s],
    [0.18 * s, 0.2 * s],
    0.16 * s,
    shade(tone, 0.25),
    head + way * 0.05,
    alpha,
  );
  for (const dy of [-0.11, 0.11])
    slab(
      k,
      [x + way * 0.46 * s, y + dy * s, z + 0.78 * s],
      [0.1 * s, 0.1 * s],
      0.14 * s,
      shade(tone, -0.12),
      head + 0.06,
      alpha,
    );
  slab(
    k,
    [x - way * 0.55 * s, y, z + 0.46 * s],
    [0.28 * s, 0.1 * s],
    0.1 * s,
    shade(tone, -0.12),
    deep + (way > 0 ? -0.2 : 0.3),
    alpha,
  );
}

/** Bird in the air, wings flapping. */
export function bird(k: Stage, [x, y, z]: P3, tone: string, { size = 1, alpha = 1, way = 1 } = {}) {
  const s = size;
  const flap = Math.sin(k.t * 11) * 0.3;
  k.add(x + y + 0.8, () => {
    k.ctx.globalAlpha = alpha;
    for (const side of [-1, 1])
      k.poly(
        [
          k.p(x + 0.2 * s * way, y, z),
          k.p(x + 0.05 * s * way, y + side * 0.75 * s, z + flap * s),
          k.p(x - 0.25 * s * way, y + side * 0.6 * s, z + flap * 0.8 * s),
          k.p(x - 0.2 * s * way, y, z),
        ],
        side < 0 ? shade(tone, 0.2) : shade(tone, -0.1),
      );
  });
  slab(k, [x, y, z - 0.08 * s], [0.55 * s, 0.2 * s], 0.18 * s, tone, x + y + 0.85, alpha);
  slab(
    k,
    [x + 0.33 * s * way, y, z],
    [0.2 * s, 0.18 * s],
    0.18 * s,
    shade(tone, 0.25),
    x + y + 0.9,
    alpha,
  );
}

/** Clenched fist of light looking along the x axis: a palm and four knuckles. */
export function fist(k: Stage, [x, y, z]: P3, s: number, color: string, alpha: number) {
  if (alpha <= 0) return;
  k.box(x - 0.1, y, z + 0.12, 0.85 * s, 0.85 * s, color, { alpha: alpha * 0.85 });
  for (const dy of [-0.2, 0.22])
    for (const dz of [0.16, 0.56])
      k.box(x + 0.42 * s, y + dy * s, z + dz * s, 0.38 * s, 0.36 * s, shade(color, 0.25), {
        alpha,
        depth: 0.3 + dz * 0.1,
      });
}
