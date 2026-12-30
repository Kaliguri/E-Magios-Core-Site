import { REACH, CELLS, type P3, type Pt, type Stage } from '../stage';
import {
  blend,
  arcPath,
  decay,
  beam,
  glow,
  orb,
  shot,
  shard,
  fire,
  embers,
  shock,
  ripple,
  heat,
  blast,
  sweep,
  rune,
  afterimages,
  aim,
  prelude,
  tongue,
  tetherLight,
} from '../fx';
import { clamp01, lerp, easeIn, easeOut, easeBack, seg, windowed, hash } from '../timing';
import type { SpellScene } from '../types';

function fireball(): SpellScene {
  const color = '#ff8a2f';
  const mage: Pt = [-6.5, 6.5];
  const to: Pt = [3, -3];
  const boom = 1.3;
  const r = CELLS.mediumArea;
  const path = arcPath([...mage, 1.4], [...to, 0.3], 4);
  const foes: Pt[] = [
    [1.5, -7.5],
    [-0.5, -1.5],
    [5.5, 0.5],
    [7.5, -5.5],
    [3.5, -3.5],
  ];
  return {
    color,
    board: 36,
    focus: [-1, 0.6],
    zoom: 0.6,
    camera: [{ at: 0.4, focus: [2, -2.6], zoom: 0.72 }],
    length: 5.4,
    crit: true,
    poster: boom + 0.3,
    shakes: [{ at: boom, power: 0.22 }],
    draw(k, t) {
      k.introUntil = 0.2;
      k.lift = ripple(t, to, r, boom, k.crit ? 0.9 : 0.6);
      k.tint = heat(t, to, r, boom, '#ff9a3c', '#7a2416', 3.6);
      prelude(k, mage, CELLS.medium);
      k.area(to, r, windowed(t, -0.9, boom + 0.1, 0.25), seg(t, -0.9, -0.2, easeOut), '#ffb03a');
      aim(k, path, seg(t, -0.9, -0.2), windowed(t, -0.9, 0.35, 0.2));
      k.mage(mage);
      const big = k.crit ? 1.05 : 0.7;
      const size = big * seg(t, -0.8, 0.2, easeOut);
      if (t < 0.3) {
        orb(k, path(0), size, color);
        k.lamp(...path(0), color, size * 2.4);
      }
      shot(k, path, 0.3, boom, big, color, easeIn);
      foes.forEach((p) => {
        k.foe(p, { hits: [boom + 0.12] });
        k.badges(p, [{ icon: 'flame', at: boom + 0.15, until: 4.8 }]);
      });
      k.foe([-6.5, -6.5]);
      blast(k, to, r, boom, color, 30);
      glow(k, [...to, 1], r * 1.2, '#ffc14d', decay(t, boom, 0.45));
      for (let j = 0; j < (k.crit ? 54 : 38); j++) {
        const a = hash(j, 1) * 7;
        const d = 0.4 + Math.sqrt(hash(j, 2)) * r;
        const p: Pt = [to[0] + Math.cos(a) * d, to[1] + Math.sin(a) * d];
        if (foes.some((f) => Math.hypot(f[0] - p[0], f[1] - p[1]) < 1)) continue;
        const at = boom + d * 0.05;
        const power = seg(t, at, at + 0.25, easeOut) * (1 - seg(t, 3.6, 5));
        fire(k, ...p, power * (0.75 + hash(j, 3) * 0.55) * (k.crit ? 1.2 : 1), j);
      }
      k.tell(to, boom + 0.15, 5, 'flame', '{1}', 'урон огнём каждому в области');
    },
  };
}

function moonRaven(): SpellScene {
  const color = '#ff7a35';
  const launch = 0.2;
  const boom = 1.5;
  const y = 1;
  const mage: Pt = [-10.5, 0.5];
  const main: Pt = [3.5, 0.5];
  const from = -9.5;
  const r = CELLS.smallArea;
  const pass = (x: number) => launch + Math.sqrt((x - from) / (main[0] - from)) * (boom - launch);
  const path: Pt[] = [
    [-5.5, -0.5],
    [-3.5, 2.5],
  ];
  const both: Pt = [0.5, 1.5];
  const near: Pt = [5.5, -2.5];
  return {
    color,
    board: 36,
    focus: [-3.4, 0.4],
    zoom: 0.72,
    camera: [{ at: 0.7, focus: [0, 0.6], zoom: 0.86 }],
    length: 5.4,
    crit: true,
    poster: 1.05,
    shakes: [{ at: boom, power: 0.2 }],
    draw(k, t) {
      k.introUntil = 0.2;
      k.lift = ripple(t, main, r, boom, 0.5);
      const burn = heat(t, main, r, boom, '#ff9a3c', '#7a2416', 3);
      // The flight scorches the whole strip under the wings.
      k.tint = (tx, ty) => {
        const hot = burn(tx, ty);
        if (hot) return hot;
        if (tx < from || tx > main[0] || Math.abs(ty - y) > 3) return null;
        return t > pass(tx) ? ['#ff7a35', 0.5 * decay(t, pass(tx), 1.4)] : null;
      };
      prelude(k, mage, CELLS.medium);
      k.strip(-9, -2, 13, 6, windowed(t, -0.2, boom, 0.3) * 0.8, seg(t, -0.2, 0.5));
      k.area(main, r, windowed(t, 0, boom + 0.1, 0.25), 1, '#ffd24a');
      k.mage(mage);
      const end = 5;
      const wing = '#ff9a3c';
      const burst = '#ffd24a';
      for (const p of path) {
        k.foe(p, { hits: [pass(p[0])] });
        k.badges(p, [{ icon: 'flame', at: pass(p[0]), until: end, color: wing }]);
      }
      // Those who stand on the path inside the blast are hit twice.
      for (const p of [main, both]) {
        k.foe(p, { hits: [pass(p[0]) - 0.02, boom] });
        k.badges(p, [
          { icon: 'flame', at: pass(p[0]) - 0.02, until: end, color: wing },
          { icon: 'hit', at: boom + 0.05, until: end, color: burst },
        ]);
      }
      k.foe(near, { hits: [boom] });
      k.badges(near, [{ icon: 'hit', at: boom + 0.05, until: end, color: burst }]);

      if (t < boom) {
        const born = seg(t, -0.8, launch, easeOut) * (k.crit ? 1.25 : 1);
        const x = lerp(from, main[0], clamp01((t - launch) / (boom - launch)) ** 2);
        raven(k, x, y, 1.6, born * 2, color);
      }
      blast(k, main, r, boom, color, 24);
      for (let j = 0; j < 22; j++) {
        const a = hash(j, 5) * 7;
        const d = 0.9 + Math.sqrt(hash(j, 6)) * (r - 1);
        const power = seg(t, boom + 0.1, boom + 0.3) * (1 - seg(t, 3.4, 4.8));
        fire(
          k,
          main[0] + Math.cos(a) * d,
          main[1] + Math.sin(a) * d,
          power * (0.7 + hash(j, 7) * 0.6),
          j,
        );
      }
      k.tell([-4.5, 0], pass(-5.5), end, 'flame', '{1}', 'каждому под крыльями', wing);
      k.tell(main, boom + 0.05, end, 'hit', '{2}', 'главной цели от взрыва', burst);
      k.tell(near, boom + 0.25, end, 'hit', '{1}', 'остальным во взрыве', burst);
    },
  };
}

function fieryRetribution(): SpellScene {
  const color = '#ff7a35';
  const from: Pt = [-1.5, 0.5];
  const to: Pt = [0.5, -1.5];
  const dash = 0.15;
  const land = 0.4;
  const hit = 0.6;
  const foes: Pt[] = [
    [1.5, -2.5],
    [1.5, -1.5],
    [0.5, -2.5],
  ];
  return {
    color,
    board: 12,
    focus: [0, -0.9],
    zoom: 1.4,
    length: 3.8,
    poster: 0.62,
    shakes: [{ at: hit, power: 0.14 }],
    draw(k, t) {
      k.lift = ripple(t, foes[0], 1.6, hit, 0.35);
      k.tint = heat(t, foes[0], 1.3, hit, '#ff9a3c', '#7a2416');
      prelude(k, from, REACH.small);
      const u = seg(t, dash, land, easeOut);
      const at = blend(from, to, u);
      if (t > dash) afterimages(k, from, at, color, decay(t, land, 0.5));
      for (let j = 0; j < 7; j++) {
        const lit = u > j / 7 ? decay(t, dash + j * 0.03, 2.6) : 0;
        fire(k, ...blend(from, to, (j + 0.3) / 7), Math.min(1, lit * 2) * 0.55, j);
      }
      k.mage(at);
      foes.forEach((p, j) => {
        k.foe(p, { hits: [hit + j * 0.03] });
        k.hurt(p, hit + j * 0.06, '{1}', { z: [2.2, 1.6, 1.7][j] });
      });
      // Halberd of flame.
      const ready = seg(t, -0.8, -0.1, easeOut) * (1 - seg(t, 1.6, 2));
      const turn = lerp(-2.6, 0.5, seg(t, land + 0.02, hit + 0.1, easeOut));
      const tip = (d: number, z = 0.55): P3 => [
        at[0] + Math.cos(turn) * d,
        at[1] + Math.sin(turn) * d,
        z,
      ];
      const edge = tip(1.5 * ready);
      beam(k, [tip(0.2), tip(1.6 * ready)], '#ffb347', 0.1, ready);
      shard(k, edge, tip(1.9 * ready), 0.55 * ready, color);
      glow(k, edge, 1.1, color, ready * 0.7);
      k.lamp(...edge, color, ready);
      sweep(k, to, 0.5, 2.1, -2.7, 3.4, land + 0.05, color, 0.7);
      sweep(k, to, 0.5, 1.6, -2.6, 3.1, land + 0.09, '#ffc14d', 0.5);
      blast(k, foes[0], 1, hit, color, 16);
    },
  };
}

function markWhirl(): SpellScene {
  const color = '#ff8a3c';
  const mage: Pt = [-6.5, 6.5];
  const to: Pt = [3, -3];
  const r = CELLS.mediumArea;
  const foes: Pt[] = [
    [-0.5, -4.5],
    [3.5, -7.5],
    [6.5, -3.5],
    [2.5, 0.5],
  ];
  const go = 0.2;
  const land = (j: number) => 1.3 + j * 0.12;
  const orbit = (j: number, t: number): P3 => {
    const a = (j / 4) * Math.PI * 2 + t * 3.6;
    return [mage[0] + Math.cos(a) * 1.4, mage[1] + Math.sin(a) * 1.4, 1];
  };
  return {
    color,
    board: 36,
    focus: [-1, 0.6],
    zoom: 0.6,
    camera: [{ at: 0.4, focus: [2, -2.6], zoom: 0.72 }],
    length: 5.4,
    crit: true,
    poster: 1.4,
    draw(k, t) {
      k.introUntil = 0.2;
      prelude(k, mage, CELLS.medium);
      k.area(to, r, windowed(t, -0.6, 5, 0.4) * 0.8, seg(t, -0.6, 0.3));
      k.mage(mage);
      const storm = windowed(t, 0.8, 2.6, 0.4);
      k.lamp(...to, 0.5, color, storm * 2.4);
      // The board itself is stirred by the whirl.
      k.lift = (x, y) => {
        const d = Math.hypot(x - to[0], y - to[1]);
        if (d > r + 0.45 || storm <= 0) return 0;
        const a = Math.atan2(y - to[1], x - to[0]);
        return Math.max(0, Math.sin(a * 2 + d * 0.7 - t * 6)) * 0.3 * storm;
      };
      for (let arm = 0; arm < 4; arm++) {
        const line = Array.from({ length: 30 }, (_, j): P3 => {
          const a = (arm / 4) * Math.PI * 2 + t * 3 + (j / 29) * 2.8;
          const d = 0.6 + (j / 29) * (r - 0.6);
          return [to[0] + Math.cos(a) * d, to[1] + Math.sin(a) * d, 0.35 + (1 - j / 29) * 1.4];
        });
        beam(k, line, arm % 2 ? '#ffc14d' : color, 0.2, storm * 0.85, to[0] + to[1] - 6);
      }
      embers(k, [...to, 0.2], r * 0.9, '#ffb347', windowed(t, 0.8, 4, 0.6), 60);
      foes.forEach((p, j) => {
        const at = land(j);
        const path = arcPath(orbit(j, go), [...p, 0.4], 3.4, j % 2 ? 2.4 : -2.4);
        k.foe(p, { hits: [at] });
        if (t < go) rune(k, orbit(j, t), 0.45, t * 3, color, seg(t, -1.6, -1.2));
        else if (t < at) {
          const q = path(seg(t, go, at, easeIn));
          k.lamp(...q, color, 0.9);
          glow(k, q, 1.6, color, 0.6);
          rune(k, q, 0.55, t * 10, color, 1);
        } else {
          const pulse = 0.75 + Math.sin(t * 5 + j) * 0.25;
          k.lamp(...p, 0.1, color, 0.6 * pulse);
          rune(k, [...p, 0.03], 1.1 + decay(t, at, 0.25), t, color, pulse * (1 - seg(t, 4.8, 5.2)));
        }
        shock(k, p, 1.5, at, '#ffc977', 10);
        k.badges(p, [
          { icon: 'hit', at, until: 5.1 },
          { icon: 'flame', at: 2.6, until: 5.1, color: '#ffd24a' },
        ]);
      });
      k.tell(to, land(0), 5.1, 'hit', '{1}', 'урон огнём каждому в области');
      k.tell(to, 2.6, 5.1, 'flame', '−6', 'к Сопротивлению огню, 1 атака', '#ffd24a');
    },
  };
}

function fireWall(): SpellScene {
  const color = '#ff8a2f';
  const mage: Pt = [0.5, 9.5];
  const y = 0.5;
  const reach = CELLS.medium;
  const tall = CELLS.small;
  const spread = 0.9;
  const hold = 3;
  const caught: Pt[] = [
    [-7.5, y],
    [6.5, y],
  ];
  const cross = 4.1;
  const end = 6.3;
  const rises = (x: number) => (Math.abs(x - 0.5) / reach) * spread;
  return {
    color,
    board: 40,
    focus: [0.5, 5],
    zoom: 0.72,
    camera: [
      { at: -0.2, focus: [0.5, -1.2], zoom: 0.5 },
      { at: hold - 0.3, focus: [0.8, 2.6], zoom: 0.86 },
    ],
    length: end + 0.5,
    crit: true,
    poster: 1.5,
    shakes: [{ at: 0.1, power: 0.12 }],
    draw(k, t) {
      k.introUntil = -0.1;
      k.steps([
        { at: -9, label: 'Ход 1: каст', actions: 2 },
        { at: hold, label: 'Дальше: Концентрация', actions: 1 },
      ]);
      prelude(k, mage, CELLS.medium);
      const alive = 1 - seg(t, end - 0.4, end);
      const wide = seg(t, -0.6, 0.1, easeOut) * reach;
      k.zone(
        (x, cy) => Math.abs(cy - y) < 0.5 && Math.abs(x - 0.5) <= wide,
        reach,
        [0.5, y],
        '#ffb03a',
        windowed(t, -0.6, 1.4, 0.2),
      );
      k.tint = (x, cy) => {
        const d = Math.abs(cy - y);
        if (d > 3.6 || Math.abs(x - 0.5) > reach) return null;
        const u = seg(t, rises(x), rises(x) + 0.35) * alive;
        return u > 0 ? ['#ff7a1f', u * (d < 0.6 ? 0.9 : 0.42 / d)] : null;
      };
      k.mage(mage);
      tetherLight(k, mage, [0.5, y], color, windowed(t, hold, end, 0.3));
      const grow = k.crit ? 1.15 : 1;
      for (let x = 0.5 - reach; x <= 0.5 + reach; x++) {
        const u = seg(t, rises(x), rises(x) + 0.45, easeBack) * alive;
        // The runner parts the flames for a moment.
        const gap =
          1 - 0.55 * windowed(t, cross - 0.15, cross + 0.5, 0.15) * (Math.abs(x - 2.5) < 1 ? 1 : 0);
        const seed = Math.round(x * 3.7);
        const h = tall * 0.8 * u * gap * (0.86 + hash(seed, 3) * 0.22) * grow;
        tongue(k, x, y - 0.12, h, 0.8, seed, undefined, 0.8);
        if (Math.round(x) % 6 === 0) {
          k.lamp(x, y, 1.2, color, u * 1.5);
          glow(k, [x, y, 1.6], 2.6, color, 0.2 * u);
        }
      }
      embers(k, [0.5, y, 3], reach * 0.9, '#ffb347', windowed(t, 0.7, end, 0.5), 50);
      caught.forEach((p) => {
        const at = rises(p[0]) + 0.12;
        k.foe(p, { hits: [at] });
        k.badges(p, [{ icon: 'flame', at, until: hold }]);
      });
      // Somebody steps through the wall on the next turn.
      const run = seg(t, cross - 0.9, cross + 0.7);
      const foe: Pt = [2.5, lerp(-5.5, 4.5, run)];
      k.foe(foe, { hits: [cross], tint: [color, 0.5 * decay(t, cross, 1.6)] });
      if (t > cross) fire(k, foe[0], foe[1] - 0.1, 0.8 * decay(t, cross, 1.8), 4);
      shock(k, [2.5, y], 1.8, cross, '#ffc977', 14);
      k.badges(foe, [{ icon: 'flame', at: cross, until: end }]);
      k.tell([0.5, y], 0.3, hold, 'flame', '{1}', 'урон огнём тем, где встала стена');
      k.tell(foe, cross, end, 'flame', '{1}', 'урон огнём за проход сквозь стену');
    },
  };
}

/** Bird of fire seen from above at height `z`; `s` scales its wings, 1.5 cells each at 1. */
function raven(k: Stage, x: number, y: number, z: number, s: number, color: string) {
  if (s <= 0.02) return;
  const flap = Math.sin(k.t * 10) * 0.32 + 0.12;
  k.lamp(x, y, z, color, s * 0.9);
  glow(k, [x - 0.3 * s, y, z], 1.7 * s, color, 0.35);
  // Shadow on the board tells the height.
  k.add(-400, () => {
    k.ctx.globalAlpha = 0.45;
    k.poly(
      [
        [0.9, 0],
        [0.1, 1.5],
        [-0.6, 0.7],
        [-1.2, 0],
        [-0.6, -0.7],
        [0.1, -1.5],
      ].map(([a, b]) => k.p(x + a * s, y + b * s)),
      '#000000',
    );
  });
  const put = (points: Pt[], side: number, lift = 0) =>
    points.map(([a, b]) => k.p(x + a * s, y + b * s * side, z + (Math.abs(b) * flap + lift) * s));
  const wing: Pt[] = [
    [0.3, 0.08],
    [0.42, 0.55],
    [0.22, 1.08],
    [-0.3, 1.55],
    [-0.28, 1.22],
    [-0.68, 1.24],
    [-0.46, 0.92],
    [-0.88, 0.86],
    [-0.56, 0.56],
    [-0.78, 0.4],
    [-0.4, 0.08],
  ];
  const light: Pt[] = [
    [0.24, 0.1],
    [0.32, 0.55],
    [0.12, 1.02],
    [-0.16, 1.24],
    [-0.12, 0.8],
    [-0.2, 0.35],
  ];
  const at = x + y + 3;
  k.add(at, () => {
    // Tail fan first, then the far wing, the near wing and the body on top.
    for (const b of [-0.24, 0, 0.24]) {
      k.poly(
        put(
          [
            [-0.35, b * 0.3],
            [-1.15, b - 0.11],
            [-1.35, b * 1.25],
            [-1.15, b + 0.11],
          ],
          1,
        ),
        b ? '#d9481a' : '#f06a24',
      );
    }
    for (const side of [-1, 1]) {
      k.poly(put(wing, side), side < 0 ? '#f57a2c' : '#d9481a');
      k.poly(put(light, side, 0.02), side < 0 ? '#ffd27a' : '#ffb04a');
    }
    k.poly(
      put(
        [
          [0.62, 0],
          [0.4, 0.17],
          [-0.1, 0.2],
          [-0.6, 0.08],
          [-0.6, -0.08],
          [-0.1, -0.2],
          [0.4, -0.17],
        ],
        1,
        0.05,
      ),
      '#6e1f0f',
    );
    k.poly(
      put(
        [
          [0.98, 0],
          [0.62, 0.08],
          [0.62, -0.08],
        ],
        1,
        0.06,
      ),
      '#ffe6a8',
    );
    const [ex, ey] = k.p(x + 0.5 * s, y + 0.05 * s, z + 0.1 * s);
    k.ctx.fillStyle = '#ffe6a8';
    k.ctx.beginPath();
    k.ctx.arc(ex, ey, 0.045 * s, 0, 7);
    k.ctx.fill();
  });
  embers(k, [x - 1.2 * s, y, z - 0.6], s * 0.8, '#ffb347', 1, 24);
}

export const fireScenes: Record<string, () => SpellScene> = {
  'огненный-шар': fireball,
  'огненный-ворон-селены': moonRaven,
  'огненная-стена': fireWall,
  'огненная-кара': fieryRetribution,
  'вихрь-из-меток-пламени-вихрь-меток': markWhirl,
};
