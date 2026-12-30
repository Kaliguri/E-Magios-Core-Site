import {
  beam,
  blast,
  debris,
  decay,
  embers,
  glow,
  halo,
  prelude,
  ripple,
  shock,
  sweep,
} from '../fx';
import { slab } from '../machines';
import { fist } from '../props';
import { CELLS, shade, TEAM, type P3, type Pt, type Stage } from '../stage';
import { clamp01, easeBack, easeIn, easeOut, lerp, phase, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Physical boosts: the Empowered Strike and the three contours that feed it. */

const color = '#ffb03a';
const GOLD = '#f2c14e';
const Y = 0.5;
const STRIKE = 'усиленный-удар';

/** Body of the striker: swings back before the hit and lunges into it. */
const lunge = (t: number, hit: number) =>
  seg(t, hit - 0.1, hit, easeIn) * 1.25 -
  seg(t, hit - 0.45, hit - 0.12) * 0.35 -
  seg(t, hit + 0.25, hit + 0.7) * 0.9;

function empoweredStrike(): SpellScene {
  const x = -1;
  const foe: Pt = [1, Y];
  const pick = 0.5;
  const hit = 1.5;
  const end = 3.8;
  return {
    color,
    board: 10,
    focus: [0, -0.1],
    zoom: 1.65,
    length: end + 0.2,
    crit: true,
    poster: hit + 0.06,
    shakes: [{ at: hit, power: 0.16 }],
    draw(k, t) {
      k.introUntil = 0;
      k.lift = ripple(t, foe, k.crit ? 2.6 : 1.8, hit, k.crit ? 0.4 : 0.22);
      prelude(k, [x, Y], CELLS.near);
      const at = x + lunge(t, hit) * 0.55;
      const charge = windowed(t, 0, hit + 0.4, 0.35);
      k.mage([at, Y], { tint: [color, charge * 0.3] });
      k.lamp(at, Y, 0.5, color, charge * 0.9);
      // Three shapes of one blow hang over the caster, one of them is chosen.
      const shown = seg(t, 0, 0.35, easeBack);
      const left = 1 - seg(t, pick + 0.2, pick + 0.5);
      const spot = (j: number): P3 => {
        const a = (j / 3) * Math.PI * 2 + 2.4;
        return [at + Math.cos(a) * 0.95, Y + Math.sin(a) * 0.95, 1.1 + Math.sin(t * 3 + j) * 0.05];
      };
      const [cx, cy, cz] = spot(0);
      slab(k, [cx, cy, cz], [0.62 * shown, 0.09], 0.24, TEAM.ink, cx + cy + 0.5, shown * left);
      const [px, py, pz] = spot(1);
      for (let j = 0; j < 4; j++)
        slab(
          k,
          [px, py, pz + j * 0.15],
          [0.24 - j * 0.055, 0.24 - j * 0.055],
          0.15 * shown,
          TEAM.ink,
          px + py + 0.5 + j * 0.01,
          shown * left,
        );
      const go = seg(t, pick + 0.2, hit - 0.5);
      const rest = spot(2);
      const arm: P3 = [at + 0.75, Y, 0.1];
      const place = rest.map((v, i) => lerp(v, arm[i], go)) as P3;
      const big = lerp(0.4, k.crit ? 1.05 : 0.8, go) * shown;
      fist(k, place, big, color, 1 - seg(t, hit + 0.1, hit + 0.35));
      glow(k, [place[0], place[1], place[2] + 0.4], 1.5 * big, color, charge * 0.6);
      const back = seg(t, hit, hit + 0.3, easeOut) * (k.crit ? 0.7 : 0.4);
      k.foe([foe[0] + back, Y], { hits: [hit] });
      blast(k, foe, k.crit ? 0.6 : 0.35, hit, color, k.crit ? 22 : 12);
      shock(k, foe, k.crit ? 1.9 : 1.2, hit, '#fff0b8', 10);
      k.badges([foe[0] + back, Y], [{ icon: 'hit', at: hit, until: end }]);
      k.tell(
        [at, Y],
        pick,
        end,
        'gear',
        'Удар на выбор',
        'режущий, колющий или дробящий',
        '#8d96a3',
      );
      k.tell(foe, hit, end, 'hit', '{1}', 'урон выбранного типа');
    },
  };
}

/** Rings of light that close around the body; their number is the number of the contour. */
function contours(k: Stage, x: number, count: number, on: (j: number) => number, wide = 1) {
  for (let j = 0; j < count; j++) {
    const u = on(j);
    if (u <= 0) continue;
    const r = lerp(1.3, 0.62 + j * 0.03, u) * wide;
    const z = 0.12 + (j + 0.5) * (0.72 / count);
    const loop: P3[] = [
      [x - r, Y + r, z],
      [x + r, Y + r, z],
      [x + r, Y - r, z],
    ];
    const thick = count === 1 ? 0.2 : 0.11;
    beam(k, loop, color, thick, u, x + Y + 0.6);
    beam(k, [loop[0], [x - r, Y - r, z], loop[2]], color, thick * 0.7, u * 0.7, x + Y - 0.4);
  }
}

/** Will that buys the critical success of a contour. */
function paidCrit(k: Stage, at: Pt, until: number) {
  if (!k.crit) return;
  k.units(at, 3, k.t > 0.3 ? 2 : 3, 'will', windowed(k.t, -0.8, 1.3, 0.25));
  k.tell(at, 0.3, until, 'gear', '1 Воля', 'гарантирует крит Контура', TEAM.will);
}

function powerContour(): SpellScene {
  const x = -1.4;
  const foe: Pt = [1.3, Y];
  const hit = 2.3;
  const end = 4.6;
  return {
    color,
    board: 10,
    focus: [0, -0.1],
    zoom: 1.6,
    length: end + 0.2,
    crit: true,
    borrows: STRIKE,
    damage: 'урон удара',
    poster: hit + 0.05,
    shakes: [
      { at: 0.5, power: 0.05 },
      { at: hit, power: 0.26 },
    ],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Контур', actions: 1 },
        { at: 1.4, label: 'Усиленный Удар', actions: 1 },
      ]);
      k.lift = ripple(t, foe, k.crit ? 3.6 : 2.8, hit, k.crit ? 0.8 : 0.5);
      prelude(k, [x, Y]);
      const on = seg(t, 0, 0.5, easeOut) * (1 - seg(t, hit, hit + 0.2));
      // Muscles swell: the caster grows, and so does the fist.
      const bulk = seg(t, 0.35, 0.8, easeBack) * (1 - seg(t, hit + 0.4, hit + 0.9));
      const at = x + lunge(t, hit) * 0.5;
      const grow = 1 + bulk * (k.crit ? 0.45 : 0.3);
      k.mage([at, Y], { size: grow, tint: [color, on * 0.35] });
      k.lamp(at, Y, 0.5, color, on);
      contours(k, at, 1, () => on, grow);
      embers(k, [at, Y, 0.1], 0.9, color, on, 12);
      const ready = seg(t, 1.4, 1.8, easeBack);
      const size = ready * (k.crit ? 1.4 : 1.15);
      fist(k, [at + 0.95 * grow, Y, 0], size, color, ready * (1 - seg(t, hit + 0.15, hit + 0.4)));
      const down = seg(t, hit, hit + 0.1) - seg(t, hit + 0.5, hit + 0.9) * 0.6;
      const back = seg(t, hit, hit + 0.35, easeOut) * 0.7;
      k.foe([foe[0] + back, Y], { hits: [hit], height: 1 - down * 0.4 });
      blast(k, foe, k.crit ? 0.8 : 0.55, hit, color, k.crit ? 30 : 20);
      debris(k, [...foe, 0.2], hit, '#5a525e', 14, 2);
      k.badges([foe[0] + back, Y], [{ icon: 'hit', at: hit, until: end }]);
      paidCrit(k, [at, Y], end);
      k.tell([at, Y], 0.6, end, 'gear', '+{1} к урону', 'следующего Усиленного Удара');
      k.tell(foe, hit, end, 'hit', '{b1} + {1}', 'урон усиленного удара');
    },
  };
}

function preciseContour(): SpellScene {
  const x = -1.1;
  const foe: Pt = [1.1, Y];
  const hit = 2.3;
  const end = 4.8;
  return {
    color,
    board: 10,
    focus: [0, -0.1],
    zoom: 1.6,
    length: end + 0.2,
    crit: true,
    borrows: STRIKE,
    damage: 'урон удара',
    poster: 1.9,
    shakes: [{ at: hit, power: 0.12 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Контур', actions: 1 },
        { at: 1.4, label: 'Усиленный Удар', actions: 1 },
      ]);
      prelude(k, [x, Y]);
      const on = (j: number) =>
        seg(t, j * 0.25, j * 0.25 + 0.35, easeOut) * (1 - seg(t, hit, hit + 0.2));
      const at = x + lunge(t, hit) * 0.6;
      k.mage([at, Y], { tint: [color, on(1) * 0.25] });
      k.lamp(at, Y, 0.5, color, on(1) * 0.8);
      contours(k, at, 2, on);
      // A sight slides over the target and stops at the weakest point.
      const seek = seg(t, 0.7, 1.7);
      const weak: P3 = [
        foe[0] - 0.4,
        Y + Math.sin(t * 5) * 0.35 * (1 - seek),
        0.4 + Math.cos(t * 4) * 0.25 * (1 - seek) - 0.12 * seek,
      ];
      const sight = windowed(t, 0.7, hit, 0.2);
      const r = lerp(0.75, 0.24, seek);
      const ring = (size: number) =>
        Array.from({ length: 25 }, (_, j): P3 => {
          const a = (j / 24) * Math.PI * 2;
          return [weak[0], weak[1] + Math.cos(a) * size, weak[2] + Math.sin(a) * size];
        });
      beam(k, ring(r), GOLD, 0.06, sight, 400);
      for (let j = 0; j < 4; j++) {
        const a = (j / 4) * Math.PI * 2;
        const tick = (d: number): P3 => [
          weak[0],
          weak[1] + Math.cos(a) * d,
          weak[2] + Math.sin(a) * d,
        ];
        beam(k, [tick(r * 0.65), tick(r * 1.4)], GOLD, 0.06, sight, 400);
      }
      // A blow as thin as a needle.
      const ready = seg(t, 1.4, 1.8) * (1 - seg(t, hit + 0.1, hit + 0.35));
      const tip = lerp(at + 0.9, foe[0] + 0.1, seg(t, hit - 0.1, hit, easeIn));
      for (let j = 0; j < 5; j++)
        slab(
          k,
          [tip - j * 0.2, Y, 0.3 - j * 0.015],
          [0.2, 0.05 + j * 0.05],
          0.05 + j * 0.05,
          shade(color, 0.3 - j * 0.07),
          tip + Y + 0.6 - j * 0.01,
          ready,
        );
      const fall = seg(t, hit + 0.05, hit + 0.3, easeIn);
      const stun = k.crit ? Math.sin(t * 26) * 0.03 * fall : 0;
      k.foe([foe[0] + fall * 0.35, Y], { hits: [hit], height: 1 - fall * 0.5, dx: stun });
      shock(k, foe, 1.3, hit, '#fff0b8', 16);
      blast(k, foe, k.crit ? 0.9 : 0.6, hit, color, 10);
      if (k.crit)
        for (let j = 0; j < 4; j++) {
          const a = t * 4 + (j / 4) * Math.PI * 2;
          const p: P3 = [foe[0] + 0.35 + Math.cos(a) * 0.5, Y + Math.sin(a) * 0.5, 0.75];
          glow(k, p, 0.35, GOLD, windowed(t, hit + 0.3, end, 0.3));
        }
      k.badges(
        [foe[0] + fall * 0.35, Y],
        [
          { icon: 'hit', at: hit, until: end },
          { icon: 'off', at: hit + 0.3, until: end, color: k.crit ? GOLD : color },
        ],
      );
      paidCrit(k, [at, Y], hit - 0.2);
      k.tell([at, Y], 0.6, hit - 0.2, 'gear', '+{1} к урону', 'следующего Усиленного Удара');
      k.tell(foe, hit, end, 'hit', '{b1} + {1}', 'урон усиленного удара');
      if (k.crit) k.tell(foe, hit + 0.3, end, 'off', 'Оглушение', 'вместо Сбитого с ног', GOLD);
      else k.tell(foe, hit + 0.3, end, 'off', 'Сбитый с ног', 'встать стоит 1 Действие');
    },
  };
}

function kineticContour(): SpellScene {
  const x = -8.1;
  const foe = -7;
  const hit = 2.3;
  const end = 5;
  return {
    color,
    board: 30,
    focus: [-6.8, -0.1],
    zoom: 1.5,
    camera: [{ at: hit - 0.25, focus: [0.35, -0.15], zoom: 0.7 }],
    length: end + 0.2,
    crit: true,
    borrows: STRIKE,
    damage: 'урон удара',
    poster: hit + 0.35,
    shakes: [
      { at: hit, power: 0.14 },
      { at: hit + 0.75, power: 0.2 },
    ],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Контур', actions: 1 },
        { at: 1.4, label: 'Усиленный Удар', actions: 1 },
      ]);
      const range = k.crit ? CELLS.medium : CELLS.small;
      const wall = foe + range + 0.5;
      const crash = hit + 0.75;
      k.lift = ripple(t, [foe, Y], 2, hit, 0.25);
      prelude(k, [x, Y]);
      const on = (j: number) =>
        seg(t, j * 0.25, j * 0.25 + 0.3, easeOut) * (1 - seg(t, hit, hit + 0.15));
      const at = x + lunge(t, hit) * 0.35;
      k.mage([at, Y], { tint: [color, on(2) * 0.35] });
      k.lamp(at, Y, 0.5, color, on(2));
      contours(k, at, 3, on);
      embers(k, [at, Y, 0.1], 0.8, color, on(2), 10);
      const ready = seg(t, 1.4, 1.8, easeBack) * (1 - seg(t, hit + 0.1, hit + 0.3));
      fist(k, [at + 0.7, Y, 0.05], ready * 0.75, color, ready);
      k.column = (cx, cy) =>
        cx === wall && Math.abs(cy - Y) < 2.6
          ? { h: 0.85 - (cy === Y ? decay(t, crash, 9) * 0.35 : 0), color: '#8a8177' }
          : null;
      const fly = seg(t, hit, crash, easeOut);
      const back = seg(t, crash, crash + 0.25, easeOut) * 0.3;
      const fx = lerp(foe, wall - 0.95, fly) - back;
      k.strip(foe, 0, range, 1, windowed(t, hit, end, 0.2), seg(t, hit, hit + 0.45));
      for (let j = 1; j < 5; j++)
        k.cube([Math.max(foe, fx - j * 0.6), Y], TEAM.foe, '', {
          alpha: windowed(t, hit, crash + 0.15, 0.1) * (0.32 - j * 0.06),
          name: '',
        });
      k.foe([fx, Y], { hits: [hit, crash], z: Math.sin(Math.PI * fly) * 0.6 });
      // Rings of pushed air stay along the way.
      for (let j = 0; j < (k.crit ? 8 : 4); j++) {
        const u = clamp01((t - hit - j * 0.06) / 0.5);
        if (u <= 0 || u >= 1) continue;
        const r = 0.35 + u * 0.9;
        const rx = foe + 0.6 + (j / (k.crit ? 8 : 4)) * range * 0.9;
        const ring = Array.from({ length: 21 }, (_, q): P3 => {
          const a = (q / 20) * Math.PI * 2;
          return [rx, Y + Math.cos(a) * r, Math.max(0.03, 0.5 + Math.sin(a) * r)];
        });
        beam(k, ring, color, 0.14 * (1 - u) + 0.03, 1 - u);
      }
      blast(k, [foe, Y], 1, hit, color, 14);
      shock(k, [wall - 0.5, Y], 1.9, crash, '#d8cfc4', 16);
      debris(k, [wall - 0.6, Y, 0.9], crash, '#8a8177', 20, 1.9);
      k.badges(
        [fx, Y],
        [
          { icon: 'hit', at: hit, until: end },
          { icon: 'stone', at: crash, until: end, color: GOLD },
        ],
      );
      paidCrit(k, [at, Y], hit - 0.2);
      k.tell([at, Y], 0.6, hit - 0.2, 'gear', '+{1} к урону', 'следующего Усиленного Удара');
      k.tell([foe, Y], hit, end, 'hit', '{b1} + {1}', 'урон усиленного удара');
      const far = k.crit ? 'Отброс на Среднюю' : 'Отброс на Малую';
      k.tell(
        [foe, Y],
        hit + 0.3,
        end,
        'wave',
        far,
        'если удался бросок на эффект',
        k.crit ? GOLD : color,
      );
      k.tell([foe, Y], crash, end, 'stone', '+{2}', 'дробящий урон о стену', GOLD);
    },
  };
}

function territory(): SpellScene {
  const mage: Pt = [Y, Y];
  const enter = 0;
  const hit = 0.35;
  const second = 2.9;
  const end = 5.2;
  const stop: Pt = [1.7, -1.1];
  return {
    color,
    board: 14,
    focus: [0, -0.6],
    zoom: 1.4,
    lead: 2,
    length: end + 0.2,
    single: true,
    borrows: STRIKE,
    damage: 'урон удара',
    poster: hit + 0.1,
    shakes: [{ at: hit, power: 0.14 }],
    draw(k, t) {
      k.introUntil = -1;
      k.steps([
        { at: -9, label: 'Враг подходит', actions: 0 },
        { at: enter, label: 'Реакция', actions: 0 },
        { at: second - 0.7, label: 'Или на союзника', actions: 0 },
      ]);
      const alert = decay(t, enter, 0.8) + decay(t, second - 0.05, 0.8);
      k.area(mage, CELLS.near, 0.45 + 0.55 * clamp01(alert), seg(t, -1.9, -1.4));
      halo(k, mage, 0.04, 2.6, color, clamp01(alert), 0.12);
      k.lamp(...mage, 0.5, color, 0.3 + alert * 0.7);
      const push = seg(t, enter + 0.1, hit, easeIn) - seg(t, hit + 0.2, hit + 0.7);
      const help = seg(t, second, second + 0.2) - seg(t, second + 0.5, second + 0.9);
      const at: Pt = [mage[0] + push * 0.45 - help * 0.2, mage[1] - push * 0.6 + help * 0.2];
      k.mage(at);
      // The foe wanted to run past and is stopped at the border.
      const run = seg(t, -1.6, hit, (u) => u);
      const stagger = seg(t, hit, hit + 0.3, easeOut) * 0.75;
      const foe: Pt = [lerp(5.6, stop[0], run) + stagger * 0.6, lerp(-3, stop[1], run) - stagger];
      k.foe(foe, { hits: [hit], z: Math.abs(Math.sin(t * 9)) * 0.08 * (t < hit ? 1 : 0) });
      const lost = windowed(t, -1.2, hit + 0.9, 0.2);
      for (let j = 0; j < 7; j++) {
        const u = phase(j / 7 + t * 0.4);
        const p: P3 = [lerp(stop[0], -3, u), lerp(stop[1], 1 - 2.6, u), 0.04];
        halo(k, [p[0], p[1]], 0.04, 0.09, TEAM.foe, lost * Math.sin(Math.PI * u), 0.06);
      }
      sweep(k, at, 0.45, 1.9, -2, 2.1, hit - 0.06, color, 0.45);
      blast(k, stop, 0.5, hit, color, 14);
      // A friend is blessed on the go and keeps walking.
      const walk = seg(t, 1.7, end, (u) => u);
      const pal: Pt = [lerp(-3, 4, walk), lerp(4.4, 2.6, walk) - Math.sin(Math.PI * walk) * 0.9];
      k.pal(pal, { z: Math.abs(Math.sin(t * 7)) * 0.07 });
      const gift = windowed(t, second, end + 1, 0.3);
      beam(
        k,
        [
          [...at, 0.6],
          [...pal, 0.5],
        ],
        color,
        0.12,
        windowed(t, second, second + 0.45, 0.12),
      );
      halo(k, pal, 0.05, 0.75, color, gift, 0.09);
      glow(k, [...pal, 0.4], 1.2, color, gift * 0.4);
      k.badges(foe, [
        { icon: 'hit', at: hit, until: end },
        { icon: 'lock', at: hit + 0.2, until: end },
      ]);
      k.badges(pal, [{ icon: 'speed', at: second + 0.2, until: end }]);
      k.tell(foe, hit, end, 'gear', 'Заклинание Ближней', 'вошёл в радиус или вышел из него');
      k.tell(foe, hit + 0.4, end, 'lock', 'Движение прервано', 'противник встаёт на месте');
      k.tell(pal, second + 0.2, end, 'speed', 'Союзник идёт дальше', 'его движение не прерывается');
    },
  };
}

export const contourScenes: Record<string, () => SpellScene> = {
  'усиленный-удар': empoweredStrike,
  'трех-контурное-наступательное-усиление-1-контур-силовое-усиление': powerContour,
  'трех-контурное-наступательное-усиление-2-контур-точное-усиление': preciseContour,
  'трех-контурное-наступательное-усиление-3-контур-кинетическое-усиление': kineticContour,
  'защита-территории': territory,
};
