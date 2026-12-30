import { REACH, shade, type P3, type Pt } from '../stage';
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
} from '../fx';
import { clamp01, lerp, easeIn, easeOut, seg, windowed, hash } from '../timing';
import type { SpellScene } from '../types';

function fireball(): SpellScene {
  const color = '#ff8a2f';
  const mage: Pt = [-3.5, 2.5];
  const to: Pt = [2, -3];
  const boom = 1.15;
  const r = REACH.mediumArea;
  const path = arcPath([...mage, 1.25], [...to, 0.2], 2);
  const foes: Pt[] = [
    [1.5, -4.5],
    [0.5, -1.5],
    [3.5, -1.5],
    [4.5, -3.5],
  ];
  return {
    color,
    board: 20,
    focus: [-0.2, -0.6],
    zoom: 0.9,
    length: 5,
    poster: boom + 0.25,
    shakes: [{ at: boom, power: 0.16 }],
    draw(k, t) {
      k.lift = ripple(t, to, r, boom, 0.45);
      k.tint = heat(t, to, r, boom, '#ff9a3c', '#7a2416', 3.2);
      prelude(k, mage, REACH.medium);
      k.area(to, r, windowed(t, -0.9, boom + 0.1, 0.25), seg(t, -0.9, -0.2, easeOut), '#ffb03a');
      aim(k, path, seg(t, -0.9, -0.2), windowed(t, -0.9, 0.35, 0.2));
      k.mage(mage);
      const size = 0.3 * seg(t, -0.8, 0.2, easeOut);
      if (t < 0.3) {
        orb(k, path(0), size, color);
        k.lamp(...path(0), color, size * 2.6);
      }
      shot(k, path, 0.3, boom, 0.3, color, easeIn);
      foes.forEach((p, j) => {
        const hit = boom + 0.1;
        k.foe(p, { hits: [hit] });
        k.hurt(p, hit + j * 0.08, '{1}');
      });
      k.foe([-2.5, -4.5]);
      blast(k, to, r, boom, color, 22);
      for (let j = 0; j < 26; j++) {
        const a = hash(j, 1) * 7;
        const d = 0.3 + Math.sqrt(hash(j, 2)) * r;
        const p: Pt = [to[0] + Math.cos(a) * d, to[1] + Math.sin(a) * d];
        if (foes.some((f) => Math.hypot(f[0] - p[0], f[1] - p[1]) < 0.8)) continue;
        const at = boom + d * 0.06;
        const power = seg(t, at, at + 0.25, easeOut) * (1 - seg(t, 3.2, 4.6));
        fire(k, ...p, power * (0.5 + hash(j, 3) * 0.5), j);
      }
    },
  };
}

function moonRaven(): SpellScene {
  const color = '#ff7a35';
  const launch = 0.2;
  const boom = 1.35;
  const y = 0.5;
  const to: Pt = [3.5, y];
  const from = -4.3;
  const ease = (u: number) => u * u;
  const pass = (x: number) => launch + Math.sqrt((x - from) / (to[0] - from)) * (boom - launch);
  const side: Pt[] = [
    [-1.5, -0.5],
    [0.5, 1.5],
  ];
  const near: Pt = [4.5, -0.5];
  return {
    color,
    board: 20,
    focus: [0, 0.2],
    zoom: 1,
    length: 4.8,
    poster: 0.95,
    shakes: [{ at: boom, power: 0.16 }],
    draw(k, t) {
      k.lift = ripple(t, to, REACH.smallArea, boom);
      k.tint = heat(t, to, REACH.smallArea, boom, '#ff9a3c', '#7a2416', 2.8);
      prelude(k, [-4.5, y], REACH.medium);
      k.strip(-4, -1, 6, 3, windowed(t, -0.2, boom, 0.3) * 0.8, seg(t, -0.2, 0.6));
      k.area(to, REACH.smallArea, windowed(t, 0, boom + 0.1, 0.25), 1, '#ffb03a');
      k.mage([-4.5, y]);
      side.forEach((p) => {
        k.foe(p, { hits: [pass(p[0])] });
        k.hurt(p, pass(p[0]), '{1}');
        fire(
          k,
          p[0] + 0.5,
          p[1] + 0.5,
          windowed(t, pass(p[0]), pass(p[0]) + 1.6, 0.4) * 0.5,
          p[0] + 9,
        );
      });
      for (const p of [to, near]) k.foe(p, { hits: [boom] });
      k.hurt(to, boom, '{2}', { life: 2.2 });
      k.hurt(near, boom + 0.1, '{1}');

      if (t < boom) {
        const born = seg(t, -0.8, launch, easeOut);
        const x = lerp(from, to[0], ease(clamp01((t - launch) / (boom - launch))));
        const flap = Math.sin(t * 12) * 0.32;
        const z = 1.05;
        k.lamp(x, y, z, color, born * 1.5);
        glow(k, [x, y, z], 2.6 * born, color, 0.75);
        glow(k, [x, y, 0.02], 2.2 * born, color, 0.4, true);
        for (const [tone, s] of [
          [color, born],
          ['#ffd98a', born * 0.58],
        ] as [string, number][]) {
          for (const w of [-1, 1]) {
            const wing: Pt[] = [
              [0.4, 0],
              [0.25, 0.7],
              [-0.1, 1.5],
              [-0.45, 1.2],
              [-0.3, 0.95],
              [-0.7, 0.75],
              [-0.45, 0.5],
              [-0.8, 0.3],
              [-0.35, 0],
            ];
            k.add(x + y + 0.9 + w * 0.05, () =>
              k.poly(
                wing.map(([a, b]) => k.p(x + a * s, y + b * s * w, z + b * flap * s)),
                tone,
              ),
            );
          }
          k.add(x + y + 1, () =>
            k.poly(
              [
                k.p(x + 0.95 * s, y, z),
                k.p(x + 0.3 * s, y - 0.17 * s, z + 0.1),
                k.p(x - 1.2 * s, y - 0.25 * s, z),
                k.p(x - 0.95 * s, y, z),
                k.p(x - 1.2 * s, y + 0.25 * s, z),
                k.p(x + 0.3 * s, y + 0.17 * s, z + 0.1),
              ],
              shade(tone, 0.12),
            ),
          );
        }
        embers(k, [x - 0.8, y, z - 0.3], 0.8, '#ffb347', born, 14);
      }
      blast(k, to, REACH.smallArea, boom, color, 18);
      for (let j = 0; j < 9; j++) {
        const a = hash(j, 5) * 7;
        const d = 0.8 + hash(j, 6) * 1.5;
        const power = seg(t, boom + 0.1, boom + 0.3) * (1 - seg(t, 3, 4.2));
        fire(k, to[0] + Math.cos(a) * d, y + Math.sin(a) * d, power * (0.5 + hash(j, 7) * 0.4), j);
      }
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
  const mage: Pt = [-3.5, 2.5];
  const to: Pt = [2, -3];
  const foes: Pt[] = [
    [0.5, -3.5],
    [2.5, -4.5],
    [4.5, -2.5],
    [2.5, -1.5],
  ];
  const go = 0.2;
  const land = (j: number) => 1.15 + j * 0.12;
  const orbit = (j: number, t: number): P3 => {
    const a = (j / 4) * Math.PI * 2 + t * 3.6;
    return [mage[0] + Math.cos(a) * 1.05, mage[1] + Math.sin(a) * 1.05, 0.8];
  };
  return {
    color,
    board: 20,
    focus: [-0.2, -0.5],
    zoom: 0.92,
    length: 4.8,
    poster: 1.3,
    draw(k, t) {
      prelude(k, mage, REACH.medium);
      k.area(to, REACH.mediumArea, windowed(t, -0.3, 3, 0.4) * 0.8, seg(t, -0.3, 0.5));
      k.mage(mage);
      const storm = windowed(t, 0.7, 2.2, 0.35);
      k.lamp(...to, 0.5, color, storm * 1.6);
      for (let arm = 0; arm < 4; arm++) {
        const line = Array.from({ length: 22 }, (_, j): P3 => {
          const a = (arm / 4) * Math.PI * 2 + t * 3.4 + (j / 21) * 2.6;
          const d = 0.4 + (j / 21) * 3.4;
          return [to[0] + Math.cos(a) * d, to[1] + Math.sin(a) * d, 0.12 + (1 - j / 21) * 0.5];
        });
        beam(k, line, arm % 2 ? '#ffc14d' : color, 0.09, storm * 0.8, to[0] + to[1] - 3);
      }
      embers(k, [...to, 0.2], 3.6, '#ffb347', windowed(t, 0.7, 3.4, 0.6), 30);
      foes.forEach((p, j) => {
        const at = land(j);
        const path = arcPath(orbit(j, go), [...p, 0.4], 1.6, j % 2 ? 1.2 : -1.2);
        k.foe(p, { hits: [at] });
        if (t < go) rune(k, orbit(j, t), 0.3, t * 3, color, seg(t, -1.6, -1.2));
        else if (t < at) {
          const q = path(seg(t, go, at, easeIn));
          k.lamp(...q, color, 0.7);
          glow(k, q, 1, color, 0.6);
          rune(k, q, 0.32, t * 10, color, 1);
        } else {
          const pulse = 0.75 + Math.sin(t * 5 + j) * 0.25;
          k.lamp(...p, 0.1, color, 0.35 * pulse);
          rune(
            k,
            [...p, 0.03],
            0.72 + decay(t, at, 0.25) * 0.6,
            t,
            color,
            pulse * (1 - seg(t, 4.3, 4.7)),
          );
        }
        shock(k, p, 0.9, at, '#ffc977', 9);
        k.hurt(p, at, '{1}');
        k.status(p, 'Огонь −6', at + 1.7, 4.6);
      });
    },
  };
}

export const fireScenes: Record<string, () => SpellScene> = {
  'огненный-шар': fireball,
  'огненный-ворон-селены': moonRaven,
  'огненная-кара': fieryRetribution,
  'вихрь-из-меток-пламени-вихрь-меток': markWhirl,
};
