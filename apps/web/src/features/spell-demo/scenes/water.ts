import { REACH, mix, shade, type P3, type Pt, type Stage } from '../stage';
import { arcPath, decay, beam, orb, shard, dart, embers, shock, debris, prelude } from '../fx';
import { clamp01, lerp, easeIn, easeOut, seg, windowed, hash, phase } from '../timing';
import type { SpellScene } from '../types';

function waterCage(): SpellScene {
  const color = '#4f9bff';
  const mage: Pt = [-3.5, 2.5];
  const foe: Pt = [2.5, -2.5];
  const closed = 0.95;
  const choke = 4.6;
  return {
    color,
    board: 16,
    focus: [-0.2, 0],
    zoom: 1.08,
    length: 6.4,
    poster: 1.6,
    draw(k, t) {
      prelude(k, mage, REACH.medium);
      k.spot(foe, windowed(t, -0.5, 6, 0.3));
      k.mage(mage);
      const form = seg(t, closed - 0.2, closed + 0.15, easeOut) * (1 - seg(t, 6, 6.3));
      k.foe(foe, {
        hits: [closed, choke],
        z: form * (0.18 + Math.sin(t * 2.2) * 0.05),
        tint: [color, form * 0.25],
      });
      k.lamp(...foe, 0.5, color, form * 0.8);
      const corners: Pt[] = [
        [-0.6, -0.6],
        [0.6, -0.6],
        [0.6, 0.6],
        [-0.6, 0.6],
      ];
      corners.forEach(([dx, dy], j) => {
        const h = seg(t, j * 0.06, 0.55 + j * 0.06, easeOut) * 1.5 + Math.sin(t * 9 + j) * 0.04;
        k.box(foe[0] + dx, foe[1] + dy, 0, 0.34, t > 0 ? h : 0, color, {
          alpha: (1 - form) * 0.85,
          depth: dx + dy > 0 ? 0.4 : -0.4,
        });
        shock(k, [foe[0] + dx, foe[1] + dy], 0.4, j * 0.06, '#a8d2ff', 4);
      });
      k.glass(...foe, 0, 1.35, 1.35 + Math.sin(t * 4) * 0.03, color, form);
      embers(k, [...foe, 0.05], 0.45, '#d6ecff', form, 9);
      shock(k, foe, 1.3, closed, '#a8d2ff', 12);
      k.status(foe, 'Обездвиженность', closed + 0.1, 6.1);
      k.status(foe, 'Немота', closed + 0.4, 6.1, color, 1);
      k.say(foe, 'Буль-буль…', 1.7, 2.8);
      const round = Math.min(10, 1 + Math.floor(clamp01((t - 2.9) / 1.6) * 10));
      k.hurt(foe, 2.9, `Раунд ${round}`, { kind: '', life: choke - 2.95 });
      k.hurt(foe, choke, '{1}', { kind: 'удушье' });
    },
  };
}

/** Breaking wave: an extruded profile that moves along the x axis. */
function surge(
  k: Stage,
  x: number,
  y0: number,
  y1: number,
  rise: number,
  color: string,
  alpha: number,
) {
  if (rise <= 0 || alpha <= 0) return;
  const profile: Pt[] = [
    [-1.5, 0],
    [-1, 0.3],
    [-0.6, 0.8],
    [-0.2, 1.25],
    [0.15, 1.35],
    [0.4, 1.15],
    [0.42, 0.9],
    [0.2, 0.75],
    [0.05, 0.4],
    [0.1, 0],
  ];
  const wave = (j: number, y: number) =>
    k.p(x + profile[j][0], y, profile[j][1] * rise * (1 + Math.sin(k.t * 6 + y * 2) * 0.05));
  k.lamp(x, (y0 + y1) / 2, 0.8, color, 0.7 * alpha);
  k.add(x + (y0 + y1) / 2 + 0.2, () => {
    k.ctx.globalAlpha = alpha * 0.9;
    for (let j = 0; j < profile.length - 1; j++) {
      const tone = j >= 5 ? shade(color, -0.35) : mix(shade(color, -0.2), '#cfe6ff', j / 6);
      k.poly([wave(j, y0), wave(j, y1), wave(j + 1, y1), wave(j + 1, y0)], tone);
    }
    k.poly(
      profile.map((_, j) => wave(j, y1)),
      shade(color, -0.12),
    );
  });
  beam(
    k,
    [0, 1, 2, 3, 4].map((j): P3 => [x + 0.3, lerp(y0, y1, j / 4), 1.25 * rise]),
    '#e8f4ff',
    0.12,
    alpha,
    x + (y0 + y1) / 2 + 0.3,
  );
  for (let j = 0; j < 14; j++) {
    const u = phase(k.t * 1.5 + hash(j, 71));
    orb(
      k,
      [x + 0.35 + u * 0.4, lerp(y0, y1, hash(j, 72)), (1.3 - u * u) * rise],
      0.05 * (1 - u),
      '#cfe6ff',
      alpha,
    );
  }
}

function wave(): SpellScene {
  const color = '#4f9bff';
  const y = 0.5;
  const second = 2.1;
  const slam = second + 0.42;
  return {
    color,
    board: 14,
    focus: [-1, 0.6],
    zoom: 1.12,
    length: 4.8,
    poster: 0.8,
    shakes: [{ at: slam, power: 0.12 }],
    draw(k, t) {
      prelude(k, [-5.5, y], REACH.near);
      const rise = seg(t, -0.6, 0.1, easeOut);
      const move = seg(t, 0.15, 1.2) * REACH.small;
      const push = Math.sin(Math.PI * clamp01((t - second) / 0.85));
      const alive = 1 - seg(t, 4, 4.6);
      k.strip(-3, 0, 3, 1, windowed(t, -0.1, 1.5, 0.3), seg(t, -0.1, 0.4));
      k.mage([-5.5, y]);
      for (let row = -2; row <= 2; row++) {
        const jolt = row === 0 ? decay(t, slam, 0.3) * 0.08 : 0;
        k.box(2.5 + jolt, y + row, 0, 0.94, 1.5, '#7b746c');
      }
      const x = -4 + move + push * 0.85;
      k.foe([-2.9 + move + push * 0.85, y], { hits: [slam], z: 0.12 * windowed(t, 0.2, 1.3, 0.2) });
      surge(k, x, y - 1.4, y + 1.4, rise, color, alive);
      shock(k, [1.9, y], 1.2, slam, '#a8d2ff', 18);
      debris(k, [2, y, 0.7], slam, '#7b746c', 10, 1.2);
      k.hurt([-2.9 + move, y], slam, '{1}');
      k.status([-5.5, y], 'Концентрация', 0.4, 4.4);
    },
  };
}

function waterNeedles(): SpellScene {
  const color = '#5fb4ff';
  const mage: Pt = [-3.5, 2.5];
  const foes: Pt[] = [
    [1.5, -3.5],
    [3.5, -1.5],
  ];
  const turns = [0.1, 0.95, 1.8];
  const go = 3;
  const home = (j: number, t: number): P3 => {
    const side = j % 2 ? 1 : -1;
    const row = Math.floor(j / 2);
    return [
      mage[0] + side * 0.75,
      mage[1] + side * 0.75,
      0.75 + row * 0.42 + Math.sin(t * 2.4 + j) * 0.04,
    ];
  };
  const hit = (j: number) => go + j * 0.08 + 0.36;
  return {
    color,
    board: 16,
    focus: [-0.2, -0.3],
    zoom: 1.05,
    length: 5.4,
    poster: 3.2,
    draw(k, t) {
      prelude(k, mage, REACH.medium);
      k.mage(mage, { name: t < go ? undefined : 'Всплеск!' });
      turns.forEach((at, j) => k.status(mage, `Ход ${j + 1}`, at, (turns[j + 1] ?? go) - 0.02));
      foes.forEach((p, e) => {
        k.foe(p, { hits: [0, 1, 2].map((j) => hit(j * 2 + e)) });
        k.hurt(p, hit(e), '{1} × 3');
      });
      for (let j = 0; j < 6; j++) {
        const born = turns[Math.floor(j / 2)];
        const goal: P3 = [...foes[j % 2], 0.4];
        const launch = go + j * 0.08;
        const u = clamp01((t - born) / 0.5);
        if (u > 0 && u < 1) {
          for (let d = 0; d < 7; d++) {
            const a = hash(80 + j, d) * 7;
            const q = home(j, t);
            orb(
              k,
              [q[0] + Math.cos(a) * (1 - u), q[1] + Math.sin(a) * (1 - u), q[2]],
              0.05,
              color,
              u,
            );
          }
        }
        if (t < launch) {
          const show = seg(t, born + 0.3, born + 0.55, easeOut);
          shard(k, home(j, t), goal, 0.48 * show, color, show);
          k.lamp(...home(j, t), color, show * 0.25);
        }
        dart(k, arcPath(home(j, launch), goal, 0.2), launch, hit(j), 0.48, color);
        shock(k, foes[j % 2], 0.6, hit(j), '#cfe6ff', 5);
      }
    },
  };
}

function healingWater(): SpellScene {
  const color = '#5fd0ff';
  const mage: Pt = [-1.5, 0.5];
  const pal: Pt = [0.5, -1.5];
  const heals = [0.95, 1.4, 1.85];
  const flow = arcPath([-1.15, 0.15, 0.6], [...pal, 0.55], 0.9);
  return {
    color,
    board: 12,
    focus: [-0.4, -0.3],
    zoom: 1.45,
    length: 4.2,
    poster: 1.5,
    draw(k, t) {
      prelude(k, mage, REACH.small);
      const done = heals.filter((at) => t >= at).length;
      const alive = windowed(t, 0.1, 2.3, 0.25);
      const head = seg(t, 0.1, 0.85, easeOut);
      const tail = seg(t, 1.9, 2.3, easeIn);
      k.mage(mage);
      k.pal(pal, { hp: 0.25 + done * 0.25, tint: [color, windowed(t, 0.9, 3, 0.5) * 0.3] });
      k.lamp(...pal, 0.5, color, windowed(t, 0.8, 3.4, 0.5) * 0.9);
      const line = Array.from({ length: 24 }, (_, j): P3 => {
        const u = lerp(tail, head, j / 23);
        const q = flow(u);
        return [q[0], q[1], q[2] + Math.sin(u * 12 - t * 10) * 0.06];
      });
      beam(k, line, color, 0.2, alive);
      for (let j = 0; j < 12; j++) {
        const u = phase(hash(j, 51) + t);
        if (u < tail || u > head) continue;
        const q = flow(u);
        orb(k, [q[0], q[1], q[2] + (hash(j, 52) - 0.5) * 0.5], 0.05, color, alive);
      }
      for (let j = 0; j < 3; j++) {
        const a = t * 3 + (j / 3) * Math.PI * 2;
        const ring = Array.from({ length: 10 }, (_, q): P3 => {
          const b = a + (q / 9) * 1.7;
          return [pal[0] + Math.cos(b) * 0.62, pal[1] + Math.sin(b) * 0.62, 0.15 + j * 0.25];
        });
        beam(k, ring, color, 0.06, windowed(t, 0.9, 3, 0.4));
      }
      embers(k, [...pal, 0.1], 0.6, '#d9f5ff', windowed(t, 0.9, 3.8, 0.5), 10);
      heals.forEach((at, j) => {
        shock(k, pal, 0.9, at, color, 5);
        k.hurt(pal, at, `+${j + 1}`, {
          kind: 'здоровье',
          color: '#7fcf78',
          life: j < 2 ? 0.45 : 1.8,
        });
      });
      k.status(mage, 'Воля 3', -0.8, 3.9, '#6aa9ee');
    },
  };
}

export const waterScenes: Record<string, () => SpellScene> = {
  'водяная-клетка': waterCage,
  волна: wave,
  'водяные-иглы': waterNeedles,
  'целительная-вода': healingWater,
};
