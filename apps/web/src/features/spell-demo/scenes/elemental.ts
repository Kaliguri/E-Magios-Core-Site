import {
  arcPath,
  arrowTo,
  beam,
  blend,
  bubbles,
  embers,
  glow,
  halo,
  pool,
  prelude,
  ripple,
  shock,
  tetherLight,
} from '../fx';
import { shade, type Pt, type Stage } from '../stage';
import { clamp01, easeOut, hash, lerp, seg, thrust, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Water Elemental: the summoning and its orders. */

const color = '#4f9bff';
const FOAM = '#d6ecff';
const GOLD = '#f2c14e';
const GREY = '#8d96a3';
const linear = (u: number) => u;

interface Look {
  /** 0 is a puddle, 1 is the full height. */
  rise?: number;
  alpha?: number;
  /** Where the fist goes, and how far it has gone. */
  aim?: Pt;
  punch?: number;
}

/** A man-sized body of water: legs of foam, a broad chest, a smooth head without eyes. */
function golem(k: Stage, [x, y]: Pt, { rise = 1, alpha = 1, aim, punch = 0 }: Look = {}) {
  if (alpha <= 0) return;
  const { t } = k;
  const sway = Math.sin(t * 2.6) * 0.04;
  const h = Math.max(0.05, rise);
  const w = 0.7 + (1 - h) * 0.9;
  k.box(x, y, 0, w, 0.5 * h, color, { alpha: alpha * 0.85 });
  k.box(x + sway, y - sway, 0.5 * h, 0.95 * (0.4 + 0.6 * h), 0.55 * h, shade(color, 0.1), {
    alpha: alpha * 0.9,
    depth: 0.14,
  });
  k.box(x + sway * 1.6, y - sway * 1.6, 1.08 * h, 0.46 * h, 0.42 * h, shade(color, 0.3), {
    alpha: alpha * 0.95,
    depth: 0.18,
  });
  for (const side of [-1, 1]) {
    const rest: Pt = [x + side * 0.5, y - side * 0.5];
    const reach = side > 0 ? punch : 0;
    const to = aim ? blend(rest, aim, reach) : rest;
    if (reach > 0.02)
      beam(
        k,
        Array.from({ length: 8 }, (_, j) => {
          const p = blend(rest, to, j / 7);
          return [p[0], p[1], 0.65 + Math.sin(j * 1.3 - t * 16) * 0.05] as [number, number, number];
        }),
        color,
        0.34,
        alpha,
      );
    k.box(
      to[0],
      to[1],
      0.4 * h,
      0.34 + reach * 0.22,
      (0.5 - reach * 0.05) * h,
      shade(color, 0.16),
      {
        alpha: alpha * 0.9,
        depth: side * 0.2 + 0.1,
      },
    );
  }
  embers(k, [x, y, 0.1], 0.5, FOAM, alpha * h, 9, 4);
  glow(k, [x, y, 0.7 * h], 1.3, color, alpha * 0.35);
  k.lamp(x, y, 0.8, color, alpha * 0.7);
}

/** Wall of running water along the y axis; `u` spreads it from the middle. */
function barrier(k: Stage, [x, y]: Pt, long: number, u: number) {
  if (u <= 0.02) return;
  pool(k, [x, y], 0.9, long * u, 1.6 * (0.3 + 0.7 * u), 1);
  for (let j = 0; j < 9; j++) {
    const dy = (j / 8 - 0.5) * long * u * 0.94;
    const s = (k.t * 1.4 + hash(j, 7)) % 1;
    const z = 1.5 * (1 - Math.abs(s));
    beam(
      k,
      [
        [x + 0.46, y + dy, z * u],
        [x + 0.46, y + dy, Math.max(0, z - 0.45) * u],
      ],
      FOAM,
      0.05,
      u * 0.8,
      x + y + long + 1,
      false,
    );
  }
  k.lamp(x, y, 0.8, color, u);
}

function summon(): SpellScene {
  const mage: Pt = [-4.5, 2.5];
  const born: Pt = [-0.5, 0.5];
  const stand: Pt = [1.5, -0.5];
  const foes: Pt[] = [
    [2.5, -1.5],
    [3.5, 0.5],
    [1.5, 1.5],
  ];
  const go = 1.3;
  const burst = 3.1;
  const end = 5;
  return {
    color,
    board: 20,
    focus: [-0.4, 0],
    zoom: 1.12,
    length: end + 0.2,
    crit: true,
    borrows: 'водяной-элементаль-приказ-ударить',
    poster: 2.3,
    shakes: [{ at: burst, power: 0.16 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: go - 0.2, label: 'Элементаль действует', actions: 2 },
        { at: burst - 0.3, label: 'Ход 3: Всплеск', actions: 0 },
      ]);
      prelude(k, mage);
      k.lift = ripple(t, stand, 3.5, burst, 0.7);
      k.mage(mage);
      const rise = seg(t, 0.2, 0.9, easeOut);
      const at = blend(born, stand, seg(t, go, go + 0.6));
      const live = seg(t, 0, 0.25) * (1 - clamp01((t - burst) / 0.1));
      // Streams of water run together across the board and stand up as a body.
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2;
        const line = Array.from({ length: 14 }, (_, q): [number, number, number] => {
          const r = (1 - (q / 13) * seg(t, -0.2, 0.5, linear)) * 2.4;
          const b = a + (q / 13) * 1.6;
          return [born[0] + Math.cos(b) * r, born[1] + Math.sin(b) * r, 0.06];
        });
        beam(k, line, j % 2 ? FOAM : color, 0.15, windowed(t, -0.2, 0.8, 0.25), -200);
      }
      golem(k, at, { rise, alpha: live });
      tetherLight(k, mage, at, color, windowed(t, 0.6, burst, 0.3));
      k.units(at, k.crit ? 2 : 1, k.crit ? 2 : 1, 'health', windowed(t, 0.9, burst, 0.25), {
        z: 1.85,
      });
      foes.forEach((p, j) => {
        k.foe(p, { hits: [burst + 0.12] });
        k.badges(p, [{ icon: 'hit', at: burst + 0.12, until: end }]);
        for (let q = 0; q < 3; q++) {
          const path = arcPath([...stand, 0.8], [...p, 0.45], 0.5, (q - 1) * 0.4);
          const u = clamp01((t - burst) / 0.14);
          if (t > burst && t < burst + 0.5)
            beam(
              k,
              Array.from({ length: 9 }, (_, i) => path((i / 8) * u)),
              (q + j) % 2 ? FOAM : color,
              0.18,
              windowed(t, burst, burst + 0.5, 0.1),
            );
        }
      });
      shock(k, stand, 2.6, burst, FOAM, 30);
      k.tell(
        born,
        0.8,
        burst,
        'heart',
        `${k.crit ? 2 : 1} Здоровье`,
        'и Сопротивление (3) к оружию',
        k.crit ? GOLD : color,
      );
      k.tell(born, go, burst, 'gear', '2 Действия', 'в первый ход, потом по одному');
      k.tell(stand, burst + 0.12, end, 'hit', '{b1}', 'удар по каждому в пределах 10 футов');
    },
  };
}

function strike(): SpellScene {
  const body: Pt = [-0.5, 0.5];
  const foe: Pt = [1.5, 0.5];
  const mage: Pt = [-4.5, 2.5];
  const hits = [0.6, 1.6];
  const end = 3.4;
  return {
    color,
    board: 16,
    focus: [-0.7, 0.3],
    zoom: 1.4,
    length: end + 0.2,
    crit: true,
    poster: 0.62,
    shakes: [{ at: hits[0], power: 0.08 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      tetherLight(k, mage, body, color, windowed(t, -1.6, end + 1, 0.3));
      const punch = hits.reduce((v, at) => v + thrust(t, at, 0.2, 0.08, 0.4), 0);
      golem(k, body, { aim: [foe[0] - 0.35, foe[1]], punch: clamp01(punch) });
      k.foe(foe, { hits });
      hits.forEach((at) => {
        shock(k, foe, k.crit ? 1.5 : 1, at, FOAM, k.crit ? 20 : 12);
        glow(k, [...foe, 0.5], 1.4, color, 0.6 * (1 - clamp01((t - at) / 0.3)) * (t > at ? 1 : 0));
      });
      k.badges(
        foe,
        hits.map((at) => ({ icon: 'hit' as const, at, until: end })),
      );
      k.tell(foe, hits[0], end, 'hit', '{1}', 'дробящий урон за каждый удар');
    },
  };
}

function step(): SpellScene {
  const from: Pt = [-5.5, 0.5];
  const to: Pt = [2.5, 0.5];
  const go = 0.3;
  const out = 1.9;
  const end = 3.6;
  return {
    color,
    board: 20,
    focus: [-1.3, 0.2],
    zoom: 1.12,
    length: end + 0.2,
    single: true,
    poster: 1.1,
    draw(k, t) {
      k.introUntil = 0;
      const u = seg(t, go + 0.2, out);
      const at = blend(from, to, u);
      const rise = 1 - windowed(t, go, out + 0.35, 0.3);
      prelude(k, from);
      k.strip(-6, 0, 9, 1, windowed(t, -0.6, out, 0.3), seg(t, -0.6, 0));
      // Bars and a guard stand in the way; water does not notice them.
      for (let j = 0; j < 5; j++) k.box(-1.5, -1.3 + j * 0.9, 0, 0.13, 1.7, '#8d96a3');
      for (const z of [0.5, 1.6]) k.box(-1.5, 0.5, z, 0.1, 0.1, '#8d96a3');
      k.foe([0.5, 0.5]);
      for (let j = 0; j < 9; j++) {
        // The puddle is long: its tail is still behind the bars.
        const p = blend(from, to, Math.max(0, u - j * 0.022));
        k.box(p[0], p[1], 0, (0.85 - j * 0.06) * (1 - rise), 0.13, j % 3 ? color : FOAM, {
          alpha: 0.85,
          depth: -0.45,
        });
      }
      golem(k, at, { rise: Math.max(0.05, rise), alpha: rise > 0.05 ? 1 : 0 });
      shock(k, from, 1.1, go, FOAM, 10);
      shock(k, to, 1.4, out + 0.1, FOAM, 16);
      k.say([0.5, 0.5], 'Мокро…', 1.5, 2.7, '#e2604f');
      k.tell(at, go + 0.3, end, 'speed', '40 футов', 'сквозь существ и решётки');
      k.tell(at, out, end, 'off', 'Сплошная стена', 'его всё же остановит', GREY);
    },
  };
}

const WALL: Pt = [0.5, 0.5];

function guardForm(): SpellScene {
  const mage: Pt = [-4.5, 2.5];
  const pal: Pt = [-2.5, 0.5];
  const archer: Pt = [5.5, 0.5];
  const brute: Pt = [4.5, 1.5];
  const on = 0.6;
  const shot = 1.6;
  const stop = 2.5;
  const end = 4.2;
  return {
    color,
    board: 18,
    focus: [0, 0.3],
    zoom: 1.2,
    length: end + 0.2,
    single: true,
    poster: 2.5,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      k.pal(pal);
      const u = seg(t, 0.1, on, easeOut);
      golem(k, WALL, { alpha: 1 - u });
      barrier(k, WALL, 3, u);
      k.foe(archer);
      arrowTo(k, arcPath([...archer, 0.6], [1, 0.5, 0.7], 0.3), shot, 0.45);
      shock(k, [1, 0.5], 0.9, shot, FOAM, 12);
      const run = seg(t, stop - 0.7, stop, linear);
      const back = seg(t, stop, stop + 0.3, easeOut) * 0.45;
      const at: Pt = [lerp(brute[0], 1.35, run) + back, brute[1]];
      k.foe(at, { hits: [stop] });
      shock(k, [1.05, 1.5], 0.9, stop, FOAM, 12);
      k.badges(at, [{ icon: 'lock', at: stop, until: end }]);
      k.badges(pal, [{ icon: 'shield', at: shot, until: end }]);
      k.tell(WALL, shot, end, 'shield', 'Удар принят', 'барьером, а не целью за ним');
      k.tell(at, stop, end, 'lock', 'Враг остановлен', 'перед барьером');
      k.tell(WALL, stop + 0.4, end, 'wave', 'Союзники', 'проходят свободно', GREY);
    },
  };
}

function battleForm(): SpellScene {
  const mage: Pt = [-4.5, 2.5];
  const goal: Pt = [0.5, -0.5];
  const foe: Pt = [1.5, -1.5];
  const shrink = 0.2;
  const up = 0.9;
  const end = 3;
  return {
    color,
    board: 16,
    focus: [-0.6, 0.2],
    zoom: 1.35,
    length: end + 0.2,
    single: true,
    poster: 0.6,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      k.foe(foe);
      const u = seg(t, shrink, up);
      k.strip(0, -1, 1, 3, windowed(t, -0.6, up + 0.4, 0.3));
      barrier(k, blend(WALL, goal, u), 3, 1 - u);
      const rise = seg(t, up - 0.25, up + 0.3, easeOut);
      golem(k, goal, { rise, alpha: seg(t, up - 0.3, up) });
      shock(k, goal, 1.5, up, FOAM, 18);
      halo(k, goal, 0.05, 0.9, color, windowed(t, up, end, 0.3), 0.06);
      k.tell(goal, up, end, 'gear', 'Снова боец', 'встаёт в любом месте барьера');
    },
  };
}

function absorb(): SpellScene {
  const mage: Pt = [-5.5, 2.5];
  const body: Pt = [-0.5, 0.5];
  const foe: Pt = [0.5, 0.5];
  const grab = 0.55;
  const shut = 1;
  const end = 3.8;
  return {
    color,
    board: 18,
    focus: [-1.3, 0.5],
    zoom: 1.25,
    length: end + 0.2,
    single: true,
    poster: 1.6,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      k.units(mage, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.3, 0.5, 0.25));
      const hug = seg(t, 0.1, grab);
      const form = seg(t, grab, shut, easeOut);
      const at = blend(body, foe, hug);
      tetherLight(k, mage, at, color, windowed(t, -1.6, end + 1, 0.3));
      golem(k, at, { rise: 1 + hug * 0.25, alpha: 1 - form, aim: foe, punch: hug * 0.6 });
      k.foe(foe, {
        hits: [grab],
        z: form * (0.3 + Math.sin(t * 2.2) * 0.06),
        dx: Math.sin(t * 11) * 0.07 * windowed(t, shut, end, 0.4),
        tint: [color, form * 0.3],
      });
      pool(k, foe, 1.7, 1.7, 1.75 * form, form);
      bubbles(k, foe, 1.7, form, 1);
      bubbles(k, [foe[0] + 0.15, foe[1] - 0.15], 1.7, form, 2);
      shock(k, foe, 1.7, shut, FOAM, 20);
      k.say(foe, 'Буль!', shut + 0.3, shut + 1.5, '#e2604f');
      k.badges(
        foe,
        [
          { icon: 'lock', at: shut, until: end },
          { icon: 'voice', at: shut + 0.1, until: end },
        ],
        0.95,
      );
      k.tell(foe, shut, end, 'lock', 'Обездвиженность (2)', 'и Немота: голос не слышен');
      k.tell(foe, shut + 0.4, end, 'wave', 'Водяная Клетка', 'дальше по всем её правилам');
    },
  };
}

const ORDER = 'водяной-элементаль-приказ-';

export const elementalScenes: Record<string, () => SpellScene> = {
  'водяной-элементаль-призвать-элементаля': summon,
  [`${ORDER}ударить`]: strike,
  [`${ORDER}водяной-шаг`]: step,
  [`${ORDER}защитная-форма`]: guardForm,
  [`${ORDER}боевая-форма`]: battleForm,
  [`${ORDER}поглотить`]: absorb,
};
