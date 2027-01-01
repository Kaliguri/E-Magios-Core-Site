import {
  afterimages,
  arcPath,
  arrowPast,
  beam,
  blend,
  chain,
  debris,
  decay,
  glow,
  halo,
  prelude,
  ripple,
  shock,
  sweep,
  sword,
} from '../fx';
import { fist } from '../props';
import { CELLS, TEAM, type P3, type Pt, type Stage } from '../stage';
import { clamp01, easeIn, easeOut, hash, lerp, phase, seg, thrust, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Air: pushes, lifts and quick steps; the older spells live in air.ts. */

const color = '#9fdcec';
const WIND = '#d9f6fd';
const GOLD = '#f2c14e';
const GREY = '#8d96a3';
const linear = (u: number) => u;

/** Threads of wind around a character: rings that rise and turn. */
export function swirl(
  k: Stage,
  [x, y]: Pt,
  alpha: number,
  { z = 0, r = 0.8, n = 4, tall = 1 } = {},
) {
  if (alpha <= 0) return;
  for (let j = 0; j < n; j++) {
    const a = k.t * (6 - j * 0.4) + j * 1.7;
    const ring = Array.from({ length: 12 }, (_, q): P3 => {
      const b = a + (q / 11) * 2.5;
      return [x + Math.cos(b) * r, y + Math.sin(b) * r, z + 0.1 + (j / n) * tall + q * 0.012];
    });
    beam(k, ring, j % 2 ? WIND : color, 0.07, alpha, x + y + (j % 2 ? 0.8 : -0.5));
  }
}

/** Straight gusts that run from one point to another. */
export function gusts(k: Stage, a: Pt, b: Pt, alpha: number, { wide = 1, n = 12, z = 0 } = {}) {
  if (alpha <= 0) return;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const way: Pt = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  for (let j = 0; j < n; j++) {
    const side = (hash(j, 201) - 0.5) * wide;
    const u = phase(k.t * 1.7 + hash(j, 202));
    const tail = Math.max(0, u - 0.28);
    const at = (s: number): P3 => [
      a[0] + way[0] * long * s - way[1] * side,
      a[1] + way[1] * long * s + way[0] * side,
      z + 0.12 + hash(j, 203) * 0.9,
    ];
    beam(
      k,
      [at(tail), at(u)],
      j % 2 ? color : WIND,
      0.05,
      alpha * Math.sin(Math.PI * u),
      undefined,
      false,
    );
  }
}

/** Column of wind under everybody who is in the air. */
export function updraft(k: Stage, [x, y]: Pt, r: number, tall: number, alpha: number) {
  if (alpha <= 0 || tall <= 0.1) return;
  for (let j = 0; j < 7; j++) {
    const u = phase(k.t * 0.9 + j / 7);
    const a = k.t * 5 + j * 1.3;
    const ring = Array.from({ length: 14 }, (_, q): P3 => {
      const b = a + (q / 13) * 3;
      return [x + Math.cos(b) * r, y + Math.sin(b) * r, u * tall];
    });
    beam(
      k,
      ring,
      j % 2 ? WIND : color,
      0.08,
      alpha * Math.sin(Math.PI * u),
      x + y + (j % 2 ? r : -r),
      false,
    );
  }
}

/** Ruler of height: one mark for every cell. */
function ruler(k: Stage, [x, y]: Pt, high: number, alpha: number) {
  const line = (a: P3, b: P3, width: number) =>
    beam(k, [a, b], TEAM.ink, width, alpha, undefined, false);
  line([x, y, 0], [x, y, high], 0.05);
  for (let j = 0; j <= high; j += 2) line([x - 0.16, y + 0.16, j], [x + 0.16, y - 0.16, j], 0.06);
}

function softStop(): SpellScene {
  const mage: Pt = [-4.5, 3.5];
  const puller: Pt = [3.5, -1.5];
  const pal: Pt = [-2.5, -1.5];
  const yank = -0.5;
  const halt = 0.35;
  const runner: Pt = [5.5, 2.5];
  const charge = 1.9;
  const block = 2.7;
  const end = 4.6;
  return {
    color,
    board: 20,
    focus: [-0.3, 0.3],
    zoom: 1.08,
    lead: 2.2,
    length: end + 0.2,
    crit: true,
    poster: 0.5,
    draw(k, t) {
      k.introUntil = -0.8;
      k.steps([
        { at: -9, label: 'Враг тянет союзника', actions: 0 },
        { at: 0, label: 'Реакция', actions: 0 },
        { at: charge - 0.2, label: 'Или: враг бежит', actions: 0 },
      ]);
      k.mage(mage);
      k.units(mage, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.2, 0.8, 0.25));
      const slide = seg(t, yank, halt, linear) * 2.4;
      const at: Pt = [pal[0] + slide, pal[1]];
      k.pal(at, { dx: Math.sin(t * 34) * 0.03 * windowed(t, yank, halt, 0.1) });
      k.foe(puller);
      const held = 1 - seg(t, halt, halt + 0.25);
      chain(
        k,
        [puller[0] - 0.4, puller[1], 0.6],
        [at[0] + 0.4, at[1], 0.5],
        seg(t, yank - 0.4, yank) * held,
        0,
        '#c98b7c',
      );
      const palm = (p: Pt, when: number, until: number) => {
        // Air thickens into a soft wall in front of the one who moves.
        const on = windowed(t, when - 0.25, until, 0.2);
        for (let j = 0; j < 5; j++) {
          const r = 0.25 + j * 0.2;
          const ring = Array.from({ length: 21 }, (_, q): P3 => {
            const a = (q / 20) * Math.PI * 2;
            return [
              p[0] + Math.sin(k.t * 6 + j) * 0.03,
              p[1] + Math.cos(a) * r,
              0.65 + Math.sin(a) * r * 0.8,
            ];
          });
          beam(k, ring, j % 2 ? WIND : color, 0.06, on * (1 - j * 0.12), p[0] + p[1] + 0.8);
        }
        glow(k, [...p, 0.6], 1.4, color, on * 0.4);
        shock(k, p, 1, when, color, 12);
      };
      palm([pal[0] + 3.1, pal[1]], halt, halt + 1.1);
      const run = seg(t, charge, block, linear) * 2.6;
      const foe: Pt = [runner[0] - run, runner[1]];
      k.foe(foe, { z: Math.abs(Math.sin(t * 10)) * 0.08 * windowed(t, charge, block, 0.05) });
      palm([runner[0] - 3.3, runner[1]], block, end);
      k.badges(at, [{ icon: 'shield', at: halt, until: end }]);
      k.badges(foe, [{ icon: 'lock', at: block, until: end, color: k.crit ? GOLD : color }]);
      k.tell(
        at,
        halt,
        end,
        'shield',
        `Спасбросок +${k.crit ? 4 : 2}`,
        'враг бросает заново',
        k.crit ? GOLD : color,
      );
      k.tell(
        foe,
        block,
        end,
        'lock',
        'Враг остановлен',
        k.crit ? 'и Обездвижен (1) на 1 ход' : 'даже если просто шёл',
        k.crit ? GOLD : color,
      );
    },
  };
}

function pull(): SpellScene {
  const mage: Pt = [-2.5, 0.5];
  const foe: Pt = [3.5, 0.5];
  const pal: Pt = [-2.5, -5.5];
  const brute: Pt = [-1.5, -6.5];
  const first = 0.5;
  const second = 2.2;
  const third = 3.7;
  const end = 5.2;
  return {
    color,
    board: 20,
    focus: [-0.4, -1.6],
    zoom: 1.02,
    length: end + 0.2,
    crit: true,
    poster: 0.75,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Врага', actions: 1 },
        { at: second - 0.5, label: 'Или союзника', actions: 1 },
        { at: third - 0.4, label: 'Или вещь с пола', actions: 1 },
      ]);
      prelude(k, mage, CELLS.small);
      k.mage(mage);
      const u = seg(t, first, first + 0.4, easeIn) * 5;
      const at: Pt = [foe[0] - u, foe[1]];
      const down = k.crit ? seg(t, first + 0.4, first + 0.6) : 0;
      const fast = windowed(t, first, first + 0.45, 0.08);
      if (fast > 0) afterimages(k, foe, at, TEAM.foe, fast * 0.7);
      k.foe(at, {
        hits: [first + 0.4],
        height: 1 - down * 0.5,
        z: Math.sin((Math.PI * u) / 5) * 0.3,
      });
      gusts(k, [4, 0.5], [-2, 0.5], windowed(t, first - 0.4, first + 0.6, 0.15), {
        wide: 1.4,
        n: 16,
      });
      shock(k, [-1.5, 0.5], 1.1, first + 0.4, color, 12);
      const v = seg(t, second, second + 0.5) * 5;
      const safe: Pt = [pal[0], pal[1] + v];
      const swing = second + 0.25;
      const soft = windowed(t, second, second + 0.55, 0.08);
      if (soft > 0) afterimages(k, pal, safe, TEAM.pal, soft * 0.6);
      k.pal(safe, { z: Math.sin((Math.PI * v) / 5) * 0.5 });
      k.foe(brute);
      sweep(k, brute, 0.5, 1.5, 1.2, 1.9, swing, TEAM.ink, 0.45);
      gusts(k, [-2.5, -6], [-2.5, 0], windowed(t, second - 0.4, second + 0.7, 0.15), {
        wide: 1.4,
        n: 16,
      });
      k.badges(at, [
        { icon: 'wave', at: first + 0.4, until: end },
        ...(k.crit ? [{ icon: 'off' as const, at: first + 0.6, until: end, color: GOLD }] : []),
      ]);
      k.badges(safe, [{ icon: 'wave', at: second + 0.5, until: end }]);
      // A key somebody has dropped flies straight into the hand.
      const toHand = arcPath([1.5, 3.5, 0.05], [mage[0] + 0.3, mage[1] + 0.45, 0.6], 0.9);
      const key = toHand(seg(t, third, third + 0.45));
      k.box(...key, 0.26, 0.16, GOLD, { depth: 0.4 });
      glow(k, key, 0.7, GOLD, 0.45);
      gusts(k, [1.8, 3.5], [-2, 0.8], windowed(t, third - 0.3, third + 0.6, 0.15), { n: 10 });
      k.tell(at, first + 0.4, end, 'wave', 'Притяжение', 'на 5 футов от Заклинателя');
      if (k.crit) k.tell(at, first + 0.6, end, 'off', 'Сбитый с ног (1)', 'от рывка', GOLD);
      k.tell(safe, second + 0.5, end, 'heart', 'Без броска', 'если союзник согласен');
      k.tell(mage, third + 0.45, end, 'gear', 'Сразу в руку', 'но только ничью вещь', GOLD);
    },
  };
}

function wings(): SpellScene {
  const mage: Pt = [1.5, -0.5];
  const foe: Pt = [3.5, -0.5];
  const hit = -0.35;
  const go = 0.1;
  const swing = 1.1;
  const end = 3.2;
  return {
    color,
    board: 28,
    focus: [-2.6, 2.2],
    zoom: 0.88,
    lead: 2.1,
    length: end + 0.2,
    crit: true,
    poster: 0.4,
    draw(k, t) {
      k.introUntil = -1;
      k.steps([
        { at: -9, label: 'Любое Заклинание по цели', actions: 0 },
        { at: 0, label: 'Реакция', actions: 0 },
      ]);
      const far = k.crit ? CELLS.medium : CELLS.small;
      const way: Pt = k.crit ? [-0.92, 0.39] : [-0.97, 0.24];
      const u = seg(t, go, go + 0.6, easeOut);
      const to: Pt = [mage[0] + way[0] * far, mage[1] + way[1] * far];
      const at = blend(mage, to, u);
      const fx = lerp(mage[0] + 0.7, foe[0] - 0.6, seg(t, hit - 0.35, hit, easeIn));
      fist(k, [fx, foe[1], 0], 1, color, windowed(t, hit - 0.6, hit + 0.15, 0.12));
      k.foe([foe[0] - thrust(t, swing) * 0.3, foe[1]], { hits: [hit] });
      shock(k, foe, 1.2, hit, color, 14);
      const fast = windowed(t, go, go + 0.8, 0.1);
      if (fast > 0) afterimages(k, mage, at, TEAM.mage, fast * 0.8);
      k.mage(at, { z: Math.sin(Math.PI * u) * 0.7 });
      // Two wings of wind open behind the back and fold at the end.
      const open = windowed(t, go - 0.1, go + 1.2, 0.25);
      for (const side of [-1, 1])
        for (let j = 0; j < 5; j++) {
          const long = (1.5 - j * 0.2) * open;
          const line = Array.from({ length: 9 }, (_, q): P3 => {
            const s = q / 8;
            return [
              at[0] - way[0] * s * 0.7 * long - way[1] * side * s * long,
              at[1] - way[1] * s * 0.7 * long + way[0] * side * s * long,
              0.75 + Math.sin(Math.PI * u) * 0.7 + Math.sin(s * 2.4) * (0.75 - j * 0.2) * open,
            ];
          });
          beam(k, line, j % 2 ? color : WIND, 0.1 - j * 0.01, open * 0.9);
        }
      gusts(k, mage, to, fast, { wide: 1.3, n: 14 });
      sweep(k, foe, 0.5, 1.8, 2.3, 1.7, swing - 0.1, TEAM.ink, 0.45);
      shock(k, to, 1, go + 0.6, color, 10);
      k.badges(at, [{ icon: 'speed', at: go + 0.5, until: end, color: k.crit ? GOLD : color }]);
      k.tell(
        to,
        go + 0.4,
        end,
        'speed',
        k.crit ? '60 футов' : '30 футов',
        'сразу после своего Заклинания',
        k.crit ? GOLD : color,
      );
      k.tell(foe, swing + 0.1, end, 'off', 'Мимо', 'враг уже не достаёт', GREY);
    },
  };
}

function empower(): SpellScene {
  const mage: Pt = [-2.5, 2.5];
  const pal: Pt = [-0.5, 0.5];
  const foe: Pt = [1.5, 0.5];
  const hits = [1.4, 2, 2.6];
  const end = 4.2;
  return {
    color,
    board: 14,
    focus: [-0.3, 0.3],
    zoom: 1.45,
    length: end + 0.2,
    crit: true,
    poster: 1.45,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1, label: '10 раундов', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      const swing = hits.reduce((v, at) => v + thrust(t, at), 0);
      const at: Pt = [pal[0] + swing * 0.45, pal[1]];
      const on = seg(t, 0.3, 0.8);
      k.pal(at);
      k.foe(foe, { hits });
      const flow = arcPath([...mage, 0.9], [...pal, 0.6], 0.8);
      const u = seg(t, 0, 0.5);
      if (u > 0 && u < 1)
        beam(
          k,
          Array.from({ length: 12 }, (_, j) => flow(Math.max(0, u - j * 0.04))),
          color,
          0.16,
          0.9,
        );
      const hand: P3 = [at[0] + 0.5, at[1] + 0.15, 0.5];
      sword(k, hand, 0.5 + swing * 0.8);
      // A tight whistling vortex around the hand and the blade.
      for (let j = 0; j < (k.crit ? 7 : 5); j++) {
        const r = 0.2 + j * 0.06;
        const a = -t * 15 + j * 1.2;
        const ring = Array.from({ length: 12 }, (_, q): P3 => {
          const b = a + (q / 11) * 4;
          return [
            hand[0] + j * 0.16,
            hand[1] + Math.cos(b) * r,
            hand[2] + 0.12 + j * 0.1 * (1 - swing) + Math.sin(b) * r,
          ];
        });
        beam(k, ring, j > 4 ? GOLD : j % 2 ? WIND : color, 0.06, on, hand[0] + hand[1] + 0.9);
      }
      k.lamp(...hand, color, on * 0.9);
      hits.forEach((when, j) => {
        sweep(k, foe, 0.45, 0.95, j * 2.1, 2.6, when, WIND, 0.35);
        shock(k, foe, 0.9, when, color, 9);
      });
      k.badges(pal, [{ icon: 'wave', at: 0.6, until: end }]);
      k.badges(
        foe,
        hits.map((when) => ({ icon: 'hit' as const, at: when, until: end })),
      );
      k.tell(
        foe,
        hits[0],
        end,
        'hit',
        `+${k.crit ? 2 : 1} урона`,
        'к каждой атаке',
        k.crit ? GOLD : color,
      );
      k.tell(pal, 0.7, end, 'wave', 'Режущие и дробящие', 'и все Заклинания Воздуха');
    },
  };
}

function stance(): SpellScene {
  const mage: Pt = [-0.5, 0.5];
  const archers: Pt[] = [
    [5.5, -1.5],
    [-0.5, -5.5],
  ];
  const blade: Pt = [-1.5, 1.5];
  const shots = [1, 1.6];
  const cut = 2.2;
  const end = 3.8;
  const dodges = [...shots, cut];
  return {
    color,
    board: 18,
    focus: [0.5, -0.9],
    zoom: 1.12,
    length: end + 0.2,
    crit: true,
    poster: 1.02,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const on = seg(t, 0, 0.4);
      const ways: Pt[] = [
        [-0.35, -0.6],
        [0.65, 0.1],
        [0.55, -0.55],
      ];
      // The body gives way a moment before every blow.
      const shift = dodges.reduce<Pt>(
        (v, at, j) => {
          const u = windowed(t, at - 0.22, at + 0.35, 0.16);
          return [v[0] + ways[j][0] * u, v[1] + ways[j][1] * u];
        },
        [Math.sin(t * 2.1) * 0.08 * on, -Math.sin(t * 2.1) * 0.08 * on],
      );
      const at: Pt = [mage[0] + shift[0], mage[1] + shift[1]];
      for (let j = 1; j < 4; j++)
        k.cube(blend(at, mage, j / 3), TEAM.mage, '', {
          alpha: on * (0.3 - j * 0.06) * clamp01(Math.hypot(...shift) * 3),
          name: '',
        });
      k.mage(at, { z: on * 0.12 });
      swirl(k, at, on * 0.9, { r: 0.85, n: k.crit ? 7 : 5, tall: 1.2 });
      halo(k, mage, 0.04, 1, color, on * 0.5, 0.05);
      archers.forEach((p, j) => {
        k.foe(p);
        arrowPast(k, [...p, 0.6], [...mage, 0.6], shots[j]);
      });
      k.foe([blade[0] + thrust(t, cut) * 0.25, blade[1] - thrust(t, cut) * 0.25]);
      sweep(k, blade, 0.5, 1.3, -1.7, 1.9, cut - 0.05, TEAM.ink, 0.45);
      dodges.forEach((when) => shock(k, mage, 0.9, when, color, 7));
      k.badges(at, [{ icon: 'shield', at: 0.3, until: end, color: k.crit ? GOLD : color }], 0.3);
      k.tell(
        mage,
        0.3,
        end,
        'shield',
        `Уклонение +${k.crit ? 6 : 4}`,
        'до конца следующего хода',
        k.crit ? GOLD : color,
      );
    },
  };
}

function uplift(): SpellScene {
  const mage: Pt = [-3.5, 4.5];
  const centre: Pt = [0, 0];
  const foes: Pt[] = [
    [-0.5, 0.5],
    [0.5, -0.5],
  ];
  const go = 0.1;
  const top = 0.9;
  const fall = 2.2;
  const end = 4.4;
  return {
    color,
    board: 28,
    focus: [-2.5, -1.6],
    zoom: 0.84,
    camera: [{ at: fall - 0.3, focus: [-0.9, -0.2], zoom: 1.02 }],
    length: end + 0.2,
    crit: true,
    poster: 1.4,
    shakes: [{ at: fall + 0.45, power: 0.2 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: fall - 0.2, label: 'Конец хода', actions: 0 },
      ]);
      const high = k.crit ? CELLS.small * 1.25 : CELLS.small;
      const land = fall + 0.45;
      prelude(k, mage);
      k.mage(mage);
      k.area(centre, 1.5, windowed(t, -0.6, land, 0.3), seg(t, -0.6, 0));
      k.lift = ripple(t, centre, 3, land, 0.7);
      const u = seg(t, go, top, easeOut) * (1 - seg(t, fall, land, easeIn));
      foes.forEach((p, j) => {
        const float = Math.sin(t * 3 + j * 2) * 0.15 * windowed(t, top, fall, 0.2);
        const z = u * high + float;
        k.foe(p, { z: Math.max(0, z), hits: [land], dx: Math.sin(t * 9 + j) * 0.05 * u });
        k.badges(p, [{ icon: 'hit', at: land, until: end }]);
      });
      updraft(k, centre, 1.25, u * high, windowed(t, go, fall + 0.1, 0.2));
      shock(k, centre, 2, go, color, 20);
      ruler(k, [-1.8, 1.8], high, windowed(t, 0.6, land, 0.2));
      shock(k, centre, 2.2, land, '#d8cfc4', 22);
      debris(k, [0, 0, 0.2], land, '#5a525e', 14, 1.8);
      k.tell(
        centre,
        0.7,
        land,
        'wave',
        k.crit ? '60 футов вверх' : '30 футов вверх',
        'до конца хода Заклинателя',
        k.crit ? GOLD : color,
      );
      k.tell(
        centre,
        land,
        end,
        'hit',
        k.crit ? '6d6' : '{1}',
        'дробящий урон от падения',
        k.crit ? GOLD : color,
      );
      k.tell(centre, land + 0.4, end, 'gear', 'Слабее враг', 'значит, больнее упадёт', GREY);
    },
  };
}

function hammer(): SpellScene {
  const mage: Pt = [-2.5, 3.5];
  const centre: Pt = [0, 0];
  const foes: Pt[] = [
    [-0.5, 0.5],
    [0.5, -0.5],
  ];
  const go = 0.35;
  const land = 0.75;
  const end = 3.4;
  const high = CELLS.small;
  return {
    color,
    board: 28,
    focus: [-3, -2.5],
    zoom: 0.84,
    camera: [{ at: land - 0.2, focus: [-0.5, -0.1], zoom: 1.15 }],
    length: end + 0.2,
    crit: true,
    poster: land + 0.06,
    shakes: [{ at: land, power: 0.3 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      const u = seg(t, go, land, easeIn);
      const z = high * (1 - u);
      k.lift = ripple(t, centre, k.crit ? 5 : 4, land, k.crit ? 1.2 : 0.9);
      updraft(k, centre, 1.25, z, 1 - seg(t, go - 0.1, go + 0.1));
      const down = k.crit ? seg(t, land, land + 0.15) : 0;
      foes.forEach((p, j) => {
        k.foe(p, {
          z: z + Math.sin(t * 3 + j * 2) * 0.12 * (1 - seg(t, go - 0.2, go)),
          hits: [go, land],
          height: 1 - down * 0.5,
        });
        k.badges(p, [
          { icon: 'hit', at: land, until: end },
          ...(k.crit ? [{ icon: 'off' as const, at: land + 0.3, until: end, color: GOLD }] : []),
        ]);
      });
      // A block of packed air gathers above and comes down with all its weight.
      const born = seg(t, -0.5, 0.1);
      const gone = 1 - seg(t, land + 0.05, land + 0.35);
      const head = lerp(high + 3, high + 1.1, seg(t, 0.1, go, easeIn)) - u * high;
      k.box(0, 0, Math.max(0.9, head), 2.5 * born, 1.1, color, {
        alpha: born * gone * 0.72,
        depth: 1.6,
      });
      k.glass(0, 0, Math.max(0.9, head), 2.5 * born, 1.1, WIND, born * gone * 0.9);
      glow(k, [0, 0, head + 0.5], 3, color, born * gone * 0.35);
      for (let j = 0; j < 14; j++) {
        const a = hash(j, 211) * 7;
        const r = 0.4 + hash(j, 212) * 1.1;
        const base = head + 1.2 + hash(j, 213);
        beam(
          k,
          [
            [Math.cos(a) * r, Math.sin(a) * r, base],
            [Math.cos(a) * r, Math.sin(a) * r, base + 1.4],
          ],
          j % 2 ? WIND : color,
          0.06,
          windowed(t, go - 0.1, land + 0.15, 0.1),
          undefined,
          false,
        );
      }
      k.lamp(0, 0, 1, color, decay(t, land, 0.6) * 2);
      shock(k, centre, k.crit ? 4 : 3, land, WIND, 34);
      debris(k, [0, 0, 0.2], land, '#5a525e', k.crit ? 30 : 20, 2.6);
      k.tell(centre, land, end, 'hit', '{1}', 'с 30 футов: урон от падения удвоен');
      if (k.crit) k.tell(centre, land + 0.3, end, 'off', 'Сбитый с ног (2)', 'после падения', GOLD);
    },
  };
}

function tailwind(): SpellScene {
  const mage: Pt = [-3.5, 1.5];
  const pals: { from: Pt; way: Pt }[] = [
    { from: [-0.5, 0.5], way: [1, 0] },
    { from: [0.5, 1.5], way: [0, 1] },
    { from: [0.5, -0.5], way: [0, -1] },
    { from: [-0.5, 1.5], way: [-0.7, 0.7] },
  ];
  const go = 0.3;
  const boom = 1.7;
  const end = 3.6;
  return {
    color,
    board: 24,
    focus: [-0.5, 0.1],
    zoom: 0.88,
    length: end + 0.2,
    crit: true,
    poster: 0.6,
    shakes: [{ at: boom, power: 0.1 }],
    draw(k, t) {
      k.introUntil = 0;
      const far = k.crit ? 6 : 3;
      prelude(k, mage, CELLS.small);
      k.mage(mage);
      pals.forEach(({ from, way }, j) => {
        const start = go + j * 0.06;
        const u = seg(t, start, start + 0.55, easeOut);
        const to: Pt = [from[0] + way[0] * far, from[1] + way[1] * far];
        const at = blend(from, to, u);
        const fast = windowed(t, start, start + 0.7, 0.1);
        if (fast > 0) afterimages(k, from, at, TEAM.pal, fast * 0.7);
        k.pal(at, { z: Math.sin(Math.PI * u) * 0.35 });
        gusts(
          k,
          [from[0] - way[0], from[1] - way[1]],
          to,
          windowed(t, start - 0.3, start + 0.7, 0.15),
          { n: 9 },
        );
        shock(k, from, 0.8, start, color, 8);
        k.badges(at, [
          { icon: 'speed', at: start + 0.5, until: end, color: k.crit ? GOLD : color },
        ]);
      });
      // The blast that was meant for the whole group lands on empty ground.
      const empty: Pt = [0, 0.7];
      const drop = seg(t, boom - 0.6, boom, easeIn);
      if (drop > 0 && drop < 1) {
        const p: P3 = [lerp(5, empty[0], drop), lerp(-5, empty[1], drop), lerp(5, 0.3, drop)];
        glow(k, p, 1.4, '#ff8a3c', 0.9);
        k.lamp(...p, '#ff8a3c', 1);
      }
      glow(k, [...empty, 0.4], 2.6, '#ff8a3c', decay(t, boom, 0.6));
      shock(k, empty, 2, boom, '#ff8a3c', 22);
      k.tell(
        mage,
        go + 0.5,
        end,
        'speed',
        k.crit ? '30 футов' : '15 футов',
        'каждому, куда захочет сам',
        k.crit ? GOLD : color,
      );
      k.tell(mage, go + 0.8, end, 'gear', 'Бесплатно', 'без их Действий и Реакций');
    },
  };
}

function sickle(): SpellScene {
  const start: Pt = [-5.5, 2.5];
  const last: Pt = [5.5, 2.5];
  const aside: Pt = [-3.5, -3.5];
  const first: Pt[] = [
    [-0.5, 2.5],
    [3.5, 2.5],
  ];
  const back = 2.7;
  const fly = 0.8;
  const ahead = (x: number) => 0.1 + ((x - start[0]) / (last[0] - start[0])) * fly;
  const way = (u: number): Pt => blend(last, aside, u);
  const extra: Pt = [1.3, -0.3];
  const late = back + 0.45;
  const end = 4.8;
  return {
    color,
    board: 24,
    focus: [-0.9, -0.7],
    zoom: 0.92,
    length: end + 0.2,
    crit: true,
    poster: 0.5,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1.1, label: 'Отойти в сторону', actions: 1 },
        { at: back - 0.2, label: 'Следующий ход', actions: 0 },
      ]);
      prelude(k, start);
      const walk = seg(t, 1.2, 2.2);
      const mage = blend(start, aside, walk);
      k.mage(mage, { z: Math.abs(Math.sin(t * 9)) * 0.08 * windowed(t, 1.2, 2.2, 0.1) });
      k.strip(-5, 2, 11, 1, windowed(t, -0.6, 1.1, 0.2), seg(t, -0.6, 0));
      const place = (time: number): Pt =>
        time < back
          ? blend(start, last, seg(time, 0.1, 0.1 + fly, linear))
          : way(seg(time, back, back + 0.9, linear));
      const live = windowed(t, 0, back + 0.95, 0.12);
      const size = k.crit ? 1.15 : 0.8;
      const at = place(t);
      // The blade: a crescent of air, thick in the middle and thin at the ends.
      for (let j = 0; j < 4; j++) {
        const p = place(t - j * 0.035);
        const a = -t * 16 + j * 0.5;
        const line = Array.from({ length: 15 }, (_, q): P3 => {
          const b = a + (q / 14) * 2.7;
          const r = size * (1 - j * 0.05);
          return [p[0] + Math.cos(b) * r, p[1] + Math.sin(b) * r, 0.5];
        });
        beam(k, line, color, 0.2 - j * 0.03, live * (1 - j * 0.24));
        beam(k, line.slice(3, 12), '#ffffff', 0.13 - j * 0.03, live * (1 - j * 0.24));
      }
      glow(k, [...at, 0.5], 1.7, color, live * 0.45);
      k.lamp(...at, 0.6, color, live);
      const wait = windowed(t, 0.1 + fly, back, 0.2);
      halo(k, last, 0.04, 1, color, wait * 0.7, 0.05);
      const towards = windowed(t, back - 0.8, back + 0.5, 0.25);
      for (let j = 0; j < 12; j++) {
        // The new way home is seen before the blade takes it.
        const p = way((j + phase(t)) / 12);
        glow(k, [...p, 0.1], 0.35, WIND, towards * 0.7);
      }
      first.forEach((p) => {
        const hit = ahead(p[0]);
        k.foe(p, { hits: [hit] });
        sweep(k, p, 0.5, 0.9, hash(p[0], 1) * 6, 2.8, hit, WIND, 0.35);
        shock(k, p, 0.9, hit, color, 10);
        k.badges(p, [{ icon: 'hit', at: hit, until: end }]);
      });
      k.foe(extra, { hits: [late] });
      sweep(k, extra, 0.5, 0.9, 2, 2.8, late, WIND, 0.35);
      shock(k, extra, 0.9, late, color, 10);
      k.badges(extra, [{ icon: 'hit', at: late, until: end }]);
      shock(k, aside, 1, back + 0.9, color, 10);
      k.tell(first[0], ahead(first[0][0]), end, 'hit', '{1}', 'режущий урон каждому на линии');
      k.tell(last, 1.1, back, 'wave', 'Серп кружит', 'и ждёт следующего хода');
      k.tell(extra, late, end, 'hit', 'Обратно', 'к Заклинателю, другой дорогой');
    },
  };
}

export const windScenes: Record<string, () => SpellScene> = {
  'мягкая-остановка': softStop,
  притягивание: pull,
  'на-крыльях-ветра': wings,
  'усиленный-порыв': empower,
  'стойка-неуловимости': stance,
  'вертикальный-подъем': uplift,
  'воздушный-молот': hammer,
  'ветер-в-спину': tailwind,
  'серп-ветра': sickle,
};
