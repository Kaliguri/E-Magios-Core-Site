import {
  arcPath,
  arrow,
  beam,
  blast,
  blend,
  debris,
  decay,
  funnel,
  glow,
  halo,
  prelude,
  ripple,
  rune,
  shock,
  sweep,
} from '../fx';
import { fist } from '../props';
import { CELLS, shade, TEAM, type P3, type Pt, type Stage } from '../stage';
import { clamp01, easeIn, easeOut, hash, lerp, phase, seg, windowed } from '../timing';
import type { SpellScene } from '../types';
import { breezeScenes } from './breezes';
import { galeScenes } from './gales';
import { windScenes } from './winds';

const AIR = '#9fdcec';
const WIND = '#d9f6fd';
const SNAKE = '#5fd6c4';
const GOLD = '#f2c14e';
const linear = (u: number) => u;

function airFist(): SpellScene {
  const color = AIR;
  const y = 0.5;
  const from = -0.5;
  const hit = 0.7;
  const crash = 1.35;
  const end = 3.6;
  return {
    color,
    board: 24,
    focus: [-0.6, 0.4],
    zoom: 0.86,
    length: end + 0.2,
    crit: true,
    poster: 0.62,
    shakes: [
      { at: hit, power: 0.1 },
      { at: crash, power: 0.2 },
    ],
    draw(k, t) {
      k.introUntil = 0;
      const fly = seg(t, hit, crash, (u) => u * (0.4 + u * 0.6));
      const back = seg(t, crash, crash + 0.25, easeOut) * 0.3;
      const x = lerp(from, 4.55, fly) - back;
      const mage: Pt = [-8.5, y];
      prelude(k, mage);
      k.strip(
        0,
        0,
        CELLS.small,
        1,
        windowed(t, hit - 0.5, crash + 0.6, 0.2),
        seg(t, hit - 0.5, hit),
      );
      k.mage(mage);
      k.column = (cx, cy) => {
        if (cx !== 5.5 || Math.abs(cy - y) > 2.6) return null;
        const hole = cy === y ? decay(t, crash, 9) * 0.35 : 0;
        return { h: 0.85 - hole, color: '#8a8177' };
      };
      for (let j = 1; j < 5; j++)
        k.cube([Math.max(from, x - j * 0.5), y], TEAM.foe, '', {
          alpha: (0.3 - j * 0.06) * windowed(t, hit, crash + 0.15, 0.08),
          name: '',
        });
      k.foe([x, y], { hits: [hit, crash], z: Math.sin(Math.PI * fly) * 0.35 });
      // A fist of packed air: a palm and four knuckles.
      const born = seg(t, -0.8, 0);
      const alpha = born * (1 - seg(t, hit, hit + 0.3));
      const fx = lerp(-7.3, from - 0.8, seg(t, 0, hit, easeIn));
      const s = (0.6 + born * 0.4) * (k.crit ? 1.65 : 1.3);
      k.lamp(fx, y, 0.5, color, alpha * 1.1);
      glow(k, [fx, y, 0.6], 1.9 * s, color, alpha * 0.45);
      fist(k, [fx, y, 0], s, color, alpha);
      for (let j = 0; j < 14; j++) {
        const dy = (hash(j, 31) - 0.5) * 1.9;
        const z = 0.1 + hash(j, 32) * 1.3;
        const tail = fx - 0.6 - hash(j, 33);
        const len = 0.8 + hash(j, 34) * 2.4;
        beam(
          k,
          [
            [Math.max(-7.6, tail - len), y + dy, z],
            [Math.max(-7.6, tail), y + dy, z],
          ],
          j % 2 ? color : WIND,
          0.05,
          windowed(t, 0.1, hit + 0.3, 0.15) * 0.75,
          undefined,
          false,
        );
      }
      shock(k, [from, y], 1.6, hit, color, 18);
      shock(k, [5, y], 1.8, crash, '#d8cfc4', 16);
      debris(k, [4.9, y, 0.9], crash, '#8a8177', 20, 1.9);
      k.badges(
        [x, y],
        [
          { icon: 'hit', at: hit, until: end },
          { icon: 'stone', at: crash, until: end, color: GOLD },
        ],
      );
      k.tell([x, y], hit, end, 'hit', '{1}', 'дробящий урон и сдвиг на Малую');
      k.tell([x, y], crash, end, 'stone', '+{2}', 'дробящий урон о препятствие', GOLD);
    },
  };
}

function eyeOfStorm(): SpellScene {
  const color = AIR;
  const hit = 0.8;
  const mage: Pt = [0.5, 0.5];
  const end = 3.8;
  const foes: [Pt, Pt][] = [
    [
      [-2.5, 0.5],
      [-0.5, 0.5],
    ],
    [
      [2.5, -1.5],
      [1.5, -0.5],
    ],
    [
      [0.5, 3.5],
      [0.5, 1.5],
    ],
  ];
  return {
    color,
    board: 14,
    focus: [0, -0.4],
    zoom: 1.25,
    length: end + 0.2,
    crit: true,
    poster: 1,
    shakes: [{ at: hit, power: 0.1 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const power = windowed(t, -0.4, 2.9, 0.6);
      k.area(mage, CELLS.smallArea, windowed(t, -0.6, 2.6, 0.4), seg(t, -0.6, 0.1));
      k.mage(mage);
      // Tiles of the board roll towards the middle together with the wind.
      k.lift = (x, y) => {
        const d = Math.hypot(x - mage[0], y - mage[1]);
        if (d > CELLS.smallArea + 0.4 || d < 0.9) return 0;
        const a = Math.atan2(y - mage[1], x - mage[0]);
        return Math.max(0, Math.sin(a * 3 + d * 1.1 + t * 7)) * 0.24 * power;
      };
      funnel(k, mage, {
        low: 0.85,
        high: k.crit ? 3 : 2.3,
        tall: k.crit ? 3 : 2.5,
        color,
        alpha: power,
      });
      for (let arm = 0; arm < 6; arm++) {
        const line = Array.from({ length: 16 }, (_, j): P3 => {
          const u = j / 15;
          const a = (arm / 6) * Math.PI * 2 - t * 4 + u * 2.4;
          const d = 0.9 + u * 2.3;
          return [mage[0] + Math.cos(a) * d, mage[1] + Math.sin(a) * d, 0.08];
        });
        beam(k, line, color, 0.08, power * 0.55, -300, false);
      }
      foes.forEach(([from, to], j) => {
        const u = seg(t, hit + 0.3, hit + 1);
        const p = blend(from, to, u);
        const bow = Math.sin(Math.PI * u) * 0.6;
        const at: Pt = [p[0] + bow, p[1] - bow];
        k.foe(at, { hits: [hit], z: bow * 0.9 });
        sweep(k, from, 0.45, 1.1, j * 2, 3, hit, '#e6fbff');
        shock(k, from, k.crit ? 1.2 : 0.8, hit, color, k.crit ? 16 : 8);
        k.badges(at, [
          { icon: 'hit', at: hit, until: end },
          { icon: 'wave', at: hit + 0.9, until: end },
        ]);
      });
      k.tell(mage, hit, end, 'hit', '{1}', 'режущий урон всем в Малой Области');
      k.tell(mage, hit + 0.7, end, 'wave', 'Притянуты', 'вплотную к Заклинателю');
    },
  };
}

function windBlessing(): SpellScene {
  const color = AIR;
  const mage: Pt = [-4.5, 3.5];
  const edge = 4;
  const slip = -1;
  const caught = 0.1;
  const end = 3.8;
  // Both slip off the cliff at once; only a critical success catches the second one.
  const falls: { x: number; y: number; own: boolean }[] = [
    { x: 1.5, y: -1.2, own: true },
    { x: -1, y: -1.2, own: false },
  ];
  return {
    color,
    board: 20,
    focus: [-1.2, -2.1],
    zoom: 0.96,
    lead: 2.2,
    length: end + 0.2,
    crit: true,
    poster: 0.9,
    draw(k, t) {
      k.introUntil = -1.1;
      k.steps([
        { at: -9, label: 'Падение', actions: 0 },
        { at: 0, label: 'Реакция', actions: 0 },
      ]);
      k.mage(mage);
      k.units(mage, 3, t > 0 ? 2 : 3, 'will', windowed(t, -0.9, 1, 0.25));
      k.column = (x, y) =>
        x > -2 && x < 3 && y > -6 && y < -2 ? { h: edge, color: '#77707e' } : null;
      falls.forEach(({ x, y, own }, j) => {
        if (!own && !k.crit) return;
        const lost = clamp01((t - slip) / (caught - slip));
        const glide = seg(t, caught, 2.4, linear);
        const walk = seg(t, slip - 0.7, slip);
        const px = x;
        const py = lerp(-2.5, y, walk);
        const z = t < caught ? edge * (1 - 0.42 * lost * lost) : edge * 0.58 * (1 - easeOut(glide));
        const sway = Math.sin(t * 3.4 + j) * 0.18 * windowed(t, caught, 2.5, 0.4);
        const on = windowed(t, caught, end + 1, 0.3);
        const tone = own ? color : GOLD;
        k.pal([px + sway, py - sway], {
          z,
          dx: Math.sin(t * 30) * 0.03 * lost * (t < caught ? 1 : 0),
        });
        for (let q = 0; q < 4; q++) {
          const a = t * 4 + (q / 4) * Math.PI * 2;
          const line = Array.from({ length: 12 }, (_, i): P3 => {
            const b = a + (i / 11) * 2.2;
            const r = 0.95 - q * 0.06;
            return [
              px + sway + Math.cos(b) * r,
              py - sway + Math.sin(b) * r,
              z - 0.15 + q * 0.3 + i * 0.012,
            ];
          });
          beam(k, line, q % 2 ? WIND : tone, 0.07, on, px + py + (q % 2 ? 0.8 : -0.4));
        }
        for (let q = 0; q < 9; q++) {
          // Upward drafts under the feet.
          const u = phase(t * 1.4 + q / 9);
          const a = q * 2.4;
          const px2 = px + sway + Math.cos(a) * 0.4;
          const py2 = py - sway + Math.sin(a) * 0.4;
          const low = Math.max(0, z - 1.6);
          const at = low + (z - low) * u;
          beam(
            k,
            [
              [px2, py2, at],
              [px2, py2, Math.min(z, at + 0.4)],
            ],
            tone,
            0.05,
            windowed(t, caught, 2.4, 0.3) * Math.sin(Math.PI * u),
            undefined,
            false,
          );
        }
        k.lamp(px, y, z + 0.4, tone, on * 0.8);
        shock(k, [x, y], 0.9, 2.35, tone, 9);
        k.badges(
          [px + sway, py - sway],
          [{ icon: 'wave', at: caught + 0.1, until: end, color: tone }],
          z,
        );
      });
      k.tell(mage, caught + 0.1, end, 'wave', 'Урон от падения 0', 'на 10 раундов');
      k.tell(
        mage,
        caught + 0.4,
        end,
        'gear',
        '+1 Воля',
        'за каст Реакцией, а не в свой ход',
        TEAM.will,
      );
      if (k.crit)
        k.tell(mage, caught + 0.7, end, 'wave', 'Ещё одна цель', 'на той же дистанции', GOLD);
    },
  };
}

function deflectProjectile(): SpellScene {
  const color = AIR;
  const mage: Pt = [-3.5, 2.5];
  const pal: Pt = [-2.5, 1.5];
  const near: Pt = [-1.5, 3];
  const archer: Pt = [3.5, -4.5];
  const turn = 0.45;
  const back = turn + 0.35;
  const end = 3.2;
  const bend: P3 = [-1.6, 0.7, 0.5];
  return {
    color,
    board: 18,
    focus: [-0.1, -0.4],
    zoom: 1.08,
    lead: 2.2,
    length: end + 0.2,
    crit: true,
    poster: 0.6,
    draw(k, t) {
      k.introUntil = -0.9;
      k.steps([
        { at: -9, label: 'Выстрел', actions: 0 },
        { at: 0, label: 'Реакция', actions: 0 },
      ]);
      k.mage(mage);
      k.units(mage, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.4, 0.8, 0.25));
      k.pal(pal);
      k.foe(archer);
      k.foe(near, { hits: k.crit ? [back] : [] });
      const gust = windowed(t, 0, 2, 0.3);
      k.lamp(...pal, 0.5, color, gust * 0.7);
      for (let j = 0; j < 7; j++) {
        const a = t * (7 - j * 0.4) + j * 1.7;
        const r = 0.75 + (j % 3) * 0.17;
        const ring = Array.from({ length: 12 }, (_, q): P3 => {
          const b = a + (q / 11) * 2.6;
          return [pal[0] + Math.cos(b) * r, pal[1] + Math.sin(b) * r, 0.1 + j * 0.18];
        });
        beam(k, ring, j % 2 ? WIND : color, 0.08, gust, pal[0] + pal[1] + (j % 2 ? 0.7 : -0.4));
      }
      const come = arcPath([archer[0] - 0.5, archer[1] + 0.5, 0.6], bend, 0.7);
      const go = k.crit
        ? arcPath(bend, [...near, 0.5], 0.4, 0.8)
        : arcPath(bend, [4, 4, 0.1], 0.7, 0);
      const place = (time: number): P3 =>
        time < turn
          ? come(clamp01((time + 0.9) / (turn + 0.9)))
          : go(clamp01((time - turn) / (k.crit ? back - turn : 0.8)));
      if (t > -0.9 && t < (k.crit ? back : turn + 0.8)) {
        beam(
          k,
          [0.18, 0.12, 0.06, 0].map((d) => place(Math.max(-0.9, t - d))),
          t > turn ? color : TEAM.ink,
          0.09,
          0.7,
        );
        arrow(k, place(t), place(t + 0.02));
      }
      shock(k, [bend[0], bend[1]], 1.1, turn, color, 14);
      if (k.crit) shock(k, near, 1.2, back, GOLD, 16);
      k.badges(pal, [{ icon: 'shield', at: 0.1, until: end }], 0.35);
      if (k.crit) k.badges(near, [{ icon: 'hit', at: back, until: end, color: GOLD }]);
      k.tell(pal, 0.1, end, 'shield', 'Уклонение +5', 'от следующего Снаряда');
      if (k.crit) k.tell(near, back, end, 'hit', 'Снаряд в цель', 'на Ближней Дистанции', GOLD);
    },
  };
}

function tornado(): SpellScene {
  const color = AIR;
  const mage: Pt = [-7.5, 7.5];
  const grow = 0.9;
  const go = 2.4;
  const end = 6;
  const houses = [
    [-1.5, -5.5],
    [2.5, -8.5],
    [4.5, -5.5],
    [7.5, -4.5],
    [1.5, -2.5],
    [5.5, -1.5],
    [9.5, -1.5],
    [3.5, 1.5],
    [7.5, 2.5],
    [-3.5, -2.5],
  ].map(([x, y], j) => ({ at: [x, y] as Pt, h: 1.3 + (j % 3) * 0.5 }));
  const eye = (t: number): Pt => {
    const u = seg(t, go, end - 0.2, linear);
    return [lerp(-1, 8.5, u) + Math.sin(u * 7) * 1.2, lerp(0, -2, u) + Math.cos(u * 6) * 1.8 - 0.6];
  };
  // When the whirl reaches a house; checked in advance so frames stay independent.
  const torn = houses.map(({ at }) => {
    for (let s = go; s < end; s += 0.05) {
      const e = eye(s);
      if (Math.hypot(e[0] - at[0], e[1] - at[1]) < 2.4) return s;
    }
    return 99;
  });
  return {
    color,
    board: 34,
    focus: [0.6, -1.6],
    zoom: 0.56,
    length: end + 0.2,
    single: true,
    poster: 3.7,
    shakes: torn.filter((at) => at < 90).map((at) => ({ at, power: 0.14 })),
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Ритуал', actions: 0 },
        { at: grow, label: 'Вихрь растёт', actions: 0 },
        { at: go, label: 'Торнадо', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      rune(k, [...mage, 0.03], 1.9, t, color, windowed(t, -1.4, end + 1, 0.4));
      const power = seg(t, 0, go + 0.3);
      const at = eye(t);
      const r = 0.6 + power * 2.6;
      // The sky gets dark, the ground follows the whirl.
      k.tint = () => (power > 0 ? ['#10131a', 0.42 * power] : null);
      k.lift = (x, y) => {
        const d = Math.hypot(x - at[0], y - at[1]);
        if (d > r + 1.5) return 0;
        const a = Math.atan2(y - at[1], x - at[0]);
        return (0.25 + 0.35 * Math.sin(a * 3 + t * 9)) * power * clamp01(r + 1.5 - d);
      };
      k.column = (x, y) => {
        const j = houses.findIndex((h) => h.at[0] === x && h.at[1] === y);
        if (j < 0) return null;
        const gone = seg(t, torn[j], torn[j] + 0.4);
        return { h: lerp(houses[j].h, 0.22, gone), color: '#8a8177' };
      };
      houses.forEach((h, j) => {
        debris(k, [...h.at, 0.8], torn[j], '#8a8177', 14, 4);
        // Torn blocks are carried up around the whirl.
        for (let q = 0; q < 3; q++) {
          const age = t - torn[j] - q * 0.12;
          if (age <= 0 || age > 2.2) continue;
          const a = hash(j, 171 + q) * 7 - age * 6;
          const d = 1.4 + age * 1.1;
          k.box(
            at[0] + Math.cos(a) * d,
            at[1] + Math.sin(a) * d,
            0.6 + age * 2.6,
            0.7,
            0.6,
            '#8a8177',
            {
              alpha: 1 - seg(age, 1.5, 2.2),
            },
          );
        }
      });
      funnel(k, at, {
        low: 0.35 + power * 0.7,
        high: 0.7 + power * 2.7,
        tall: 0.8 + power * 4.4,
        color,
        alpha: windowed(t, 0, end + 1, 0.4),
        rings: 15,
        scraps: 40,
      });
      k.lamp(...at, 2, color, power);
      k.tell(mage, grow, end, 'wave', 'Ритуал', 'создаёт вихрь или ведёт чужой');
      k.tell(mage, go, end, 'wave', 'Торнадо', 'проходит по выбранной Локации');
    },
  };
}

/** Serpent of wind: segments that follow a path and wind around it. */
function serpent(k: Stage, place: (t: number) => P3, alpha: number, drop: (j: number) => number) {
  const { t } = k;
  for (let j = 0; j < 26; j++) {
    const past = place(t - j * 0.018);
    const a = j * 0.5 - t * 6;
    const r = 0.85 + j * 0.012;
    const size = 0.4 * (1 - j / 34);
    k.box(
      past[0] + Math.cos(a) * r,
      past[1] + Math.sin(a) * r,
      Math.max(0, past[2] - drop(j) + 0.3),
      size,
      size,
      j ? SNAKE : shade(SNAKE, 0.45),
      { alpha: alpha * 0.92, depth: Math.sin(a) > 0 ? 0.5 : -0.2 },
    );
  }
  const head = place(t);
  k.lamp(...head, SNAKE, alpha * 0.9);
  glow(k, head, 1.7, SNAKE, alpha * 0.4);
}

function serpentRise(): SpellScene {
  const color = SNAKE;
  const mage: Pt = [0.5, 0.5];
  const high = CELLS.small;
  const foe: Pt = [2.5, -0.5];
  const go = 0.1;
  const top = 1.3;
  const end = 3.8;
  const place = (t: number): P3 => [
    ...mage,
    seg(t, go, top, easeOut) * high + Math.sin(t * 2.4) * 0.12 * seg(t, top, top + 0.4),
  ];
  return {
    color,
    board: 28,
    focus: [-2.6, -2.8],
    zoom: 0.9,
    length: end + 0.2,
    single: true,
    poster: 1.7,
    draw(k, t) {
      k.introUntil = 0;
      const at = place(t);
      prelude(k, mage);
      k.mage(mage, { z: at[2] });
      k.foe(foe);
      serpent(k, place, windowed(t, 0, end + 1, 0.3), (j) => (j / 26) * Math.min(at[2], 3.4));
      shock(k, mage, 1.8, go, color, 18);
      // Height is measured in cells of the same size as on the board.
      const seen = seg(t, 0.5, 1);
      const post: Pt = [mage[0] - 1.5, mage[1] + 1.5];
      for (let j = 0; j <= high; j++) {
        const on = at[2] + 0.1 >= j ? seen : 0;
        beam(
          k,
          [
            [post[0] - 0.16, post[1] + 0.16, j],
            [post[0] + 0.16, post[1] - 0.16, j],
          ],
          TEAM.ink,
          0.06,
          on,
          undefined,
          false,
        );
      }
      beam(
        k,
        [
          [...post, 0],
          [...post, Math.min(high, at[2])],
        ],
        TEAM.ink,
        0.05,
        seen,
        undefined,
        false,
      );
      halo(k, mage, 0.04, 0.6, color, seen * 0.7, 0.06);
      const ready = windowed(t, top + 0.3, end + 1, 0.3);
      k.spot(foe, ready * (0.7 + 0.3 * Math.sin(t * 6)));
      k.tell(mage, 0.6, end, 'wave', 'Вверх на Малую', 'от земли или текущей высоты');
      k.tell(mage, top + 0.3, end, 'hit', 'Пикирующий Удар', 'доступен до конца этого хода');
    },
  };
}

function serpentDive(): SpellScene {
  const color = SNAKE;
  const start: Pt = [-1, 1];
  const foe: Pt = [0.5, -0.5];
  const high = CELLS.small;
  const dive = 0.15;
  const hit = 0.55;
  const end = 3.4;
  const place = (t: number): P3 => {
    const u = seg(t, dive, hit, easeIn);
    const p = blend(start, [-0.25, 0.25], u);
    return [p[0], p[1], lerp(high, 0, u)];
  };
  return {
    color,
    board: 28,
    focus: [-2.7, -2.7],
    zoom: 0.9,
    camera: [{ at: dive - 0.2, focus: [-0.4, -0.6], zoom: 1.35 }],
    length: end + 0.2,
    crit: true,
    poster: hit + 0.08,
    shakes: [{ at: hit, power: 0.24 }],
    draw(k, t) {
      k.introUntil = 0;
      k.lift = ripple(t, foe, k.crit ? 3.4 : 2.4, hit, k.crit ? 0.9 : 0.6);
      const at = place(t);
      prelude(k, start, 0, 1.7, at[2]);
      k.spot(foe, windowed(t, -1.2, hit + 0.1, 0.2));
      // How far down the target is: the longer the fall, the more dice.
      const line = windowed(t, -1.1, hit, 0.2);
      for (let j = 0; j < 12; j++) {
        const u = phase(j / 12 + t * 0.6);
        const p = blend(start, foe, u);
        k.add(p[0] + p[1] + 0.5, () => {
          k.ctx.globalAlpha = line * Math.sin(Math.PI * u);
          k.ctx.fillStyle = color;
          k.ctx.beginPath();
          k.ctx.arc(...k.p(p[0], p[1], lerp(high, 0.6, u)), 0.07, 0, 7);
          k.ctx.fill();
        });
      }
      k.mage([at[0], at[1]], { z: at[2] });
      const down = seg(t, hit, hit + 0.12);
      k.foe(foe, {
        hits: [hit],
        height: 1 - down * 0.5,
        dx: k.crit ? Math.sin(t * 26) * 0.03 * down : 0,
      });
      serpent(k, place, windowed(t, -1.7, hit + 0.7, 0.3), (j) => (t < dive ? (j / 26) * 1.2 : 0));
      blast(k, foe, k.crit ? 1.7 : 1.1, hit, color, k.crit ? 30 : 18);
      debris(k, [...foe, 0.2], hit, '#5a525e', k.crit ? 18 : 11, 2);
      if (k.crit)
        for (let j = 0; j < 4; j++) {
          // Stars around a stunned head.
          const a = t * 4 + (j / 4) * Math.PI * 2;
          const p: P3 = [foe[0] + Math.cos(a) * 0.5, foe[1] + Math.sin(a) * 0.5, 0.75];
          glow(k, p, 0.35, GOLD, windowed(t, hit + 0.3, end, 0.3));
        }
      k.badges(foe, [
        { icon: 'hit', at: hit, until: end },
        { icon: 'off', at: hit + 0.3, until: end, color: k.crit ? GOLD : color },
      ]);
      k.tell(foe, hit, end, 'hit', '{2}', 'с высоты 30 футов, а с 60 уже {3}');
      if (k.crit) k.tell(foe, hit + 0.3, end, 'off', 'Оглушение', 'вместо Сбитого с ног', GOLD);
      else k.tell(foe, hit + 0.3, end, 'off', 'Сбитый с ног', 'встать стоит 1 Действие');
    },
  };
}

export const airScenes: Record<string, () => SpellScene> = {
  'воздушный-кулак': airFist,
  'глаз-бури': eyeOfStorm,
  'удар-парящего-змея-подъем-змея': serpentRise,
  'удар-парящего-змея-пикирующий-удар-парящего-змея': serpentDive,
  'благословенный-ветрами': windBlessing,
  'перенаправление-снаряда': deflectProjectile,
  'призыв-торнадо': tornado,
  ...windScenes,
  ...breezeScenes,
  ...galeScenes,
};
