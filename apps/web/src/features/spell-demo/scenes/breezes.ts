import {
  afterimages,
  beam,
  blend,
  debris,
  glow,
  halo,
  prelude,
  ripple,
  shock,
  sweep,
  tetherLight,
} from '../fx';
import { tree } from '../props';
import { CELLS, TEAM, type P3, type Pt } from '../stage';
import { easeIn, easeOut, phase, seg, windowed } from '../timing';
import type { SpellScene } from '../types';
import { gusts, swirl, updraft } from './winds';

/** Air: flight, speed and the quiet spells for the road. */

const color = '#9fdcec';
const WIND = '#d9f6fd';
const GOLD = '#f2c14e';
const GREY = '#8d96a3';
const linear = (u: number) => u;

function hover(): SpellScene {
  const mage: Pt = [-5.5, 3.5];
  const pal: Pt = [-2.5, 0.5];
  const edge: Pt = [3.5, 0.5];
  const up = 0.2;
  const cross = 1.5;
  const lost = 3.5;
  const land = lost + 0.45;
  const end = 5.4;
  return {
    color,
    board: 24,
    focus: [-2.2, -1.4],
    zoom: 0.94,
    length: end + 0.2,
    crit: true,
    poster: 2.3,
    shakes: [{ at: land, power: 0.16 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: cross - 0.2, label: 'Каждый ход: Концентрация', actions: 1 },
        { at: lost - 0.2, label: 'Концентрацию сбили', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage, { hits: [lost] });
      const high = k.crit ? 5.2 : 3.4;
      const rise = seg(t, up, up + 1) * (1 - seg(t, lost, land, easeIn));
      const at = blend(pal, edge, seg(t, cross, cross + 1.6));
      const z = rise * high + Math.sin(t * 2.6) * 0.12 * windowed(t, up + 1, lost, 0.2);
      k.lift = ripple(t, edge, 2.5, land, 0.6);
      k.pal(at, { z: Math.max(0, z), hits: [land] });
      // A pit of spikes that nobody walks over.
      k.tint = (x, y) => (x > -1 && x < 2 && Math.abs(y - 0.5) < 3 ? ['#15120f', 0.75] : null);
      for (let j = 0; j < 18; j++) {
        const x = -0.5 + (j % 3);
        const y = -2 + Math.floor(j / 3);
        k.box(x, y, 0, 0.16, 0.5, '#8d96a3');
        k.box(x, y, 0.5, 0.08, 0.22, '#c9d2da');
      }
      const held = windowed(t, up, lost, 0.15);
      swirl(k, at, held, { z: Math.max(0, z - 0.35), r: 0.75, n: 5, tall: 0.9 });
      updraft(k, at, 0.55, z, held * 0.5);
      tetherLight(k, mage, [at[0], at[1]], color, windowed(t, 0.3, lost, 0.15));
      sweep(k, mage, 0.5, 1.1, 0.5, 2.4, lost - 0.08, '#e2604f', 0.4);
      debris(k, [...edge, 0.2], land, '#5a525e', 12, 1.6);
      shock(k, edge, 1.4, land, '#d8cfc4', 14);
      k.badges(at, [{ icon: 'hit', at: land, until: end, color: '#e2604f' }]);
      k.tell(
        pal,
        0.8,
        lost,
        'wave',
        k.crit ? 'До 60 футов вверх' : 'До 30 футов вверх',
        'лететь можно куда угодно',
        k.crit ? GOLD : color,
      );
      k.tell(edge, land, end, 'hit', 'Падение', 'как только Концентрация прервалась', '#e2604f');
    },
  };
}

function lightStep(): SpellScene {
  const mage: Pt = [-5.5, 3.5];
  const lanes = [-3.5, -0.5];
  const go = 1.3;
  const end = 4;
  return {
    color,
    board: 24,
    focus: [0.5, -1.1],
    zoom: 0.84,
    length: end + 0.2,
    crit: true,
    poster: 1.9,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: go - 0.3, label: 'Перемещение союзников', actions: 1 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      const extra = k.crit ? 6 : 3;
      const far = CELLS.small + extra;
      const u = seg(t, go, go + 1);
      const on = seg(t, 0.2, 0.6);
      // An ordinary move first, then the cells the wind has added.
      const seen = windowed(t, 0.7, end, 0.25);
      const fast = windowed(t, go, go + 1.05, 0.15);
      const tone = k.crit ? GOLD : color;
      lanes.forEach((y, n) => {
        const pal: Pt = [-5.5, y];
        const at: Pt = [pal[0] + u * far, y];
        const foe: Pt = [k.crit ? 7.5 : 4.5, y];
        tetherLight(k, mage, at, color, windowed(t, 0.2, end + 1, 0.3));
        k.strip(-5, y - 0.5, CELLS.small, 1, seen * 0.5, seg(t, 0.7, 1), TEAM.ink);
        k.strip(1, y - 0.5, extra, 1, seen, seg(t, 1, 1.25), tone);
        if (fast > 0) afterimages(k, blend(pal, at, 0.6), at, TEAM.pal, fast * 0.7);
        k.pal(at, { z: Math.abs(Math.sin(u * 14 + n)) * 0.12 });
        for (let j = 0; j < 3; j++) {
          const wave = phase(t * 1.5 + j / 3);
          halo(k, at, 0.03 + j * 0.05, 0.45 + wave * 0.45, j ? color : WIND, on * (1 - wave), 0.06);
        }
        gusts(k, [at[0] - 2.4, y], at, Math.max(on * 0.4, fast), { n: 10 });
        const hit = go + 1.3 + n * 0.15;
        k.foe(foe, { hits: k.crit ? [] : [hit] });
        if (!k.crit) sweep(k, foe, 0.45, 0.9, 2.2, 2.4, hit - 0.05, TEAM.ink, 0.4);
        k.badges(at, [{ icon: 'speed', at: 0.6, until: end, color: tone }]);
      });
      k.tell(
        [-5.5, lanes[0]!],
        0.6,
        end,
        'speed',
        k.crit ? '+30 футов' : '+15 футов',
        'к каждому Перемещению',
        tone,
      );
    },
  };
}

function draughtSense(): SpellScene {
  const mage: Pt = [-3.5, 1.5];
  const hidden: { at: Pt; name: string }[] = [
    { at: [2.5, 2.5], name: 'foe' },
    { at: [3.5, -1.5], name: 'foe' },
  ];
  const go = 0.2;
  const end = 4;
  const gap = 0.5;
  return {
    color,
    board: 22,
    focus: [-0.2, 0.2],
    zoom: 1.02,
    length: end + 0.2,
    single: true,
    poster: 1.9,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      // The house is closed; only the doorway lets the draught in.
      k.column = (x, y) => {
        const border =
          (x === 0.5 && Math.abs(y - 0.5) < 4) || (Math.abs(y - 0.5) === 4 && x >= 0.5 && x < 6);
        return border && y !== gap ? { h: 0.9, color: '#8a8177' } : null;
      };
      const front = seg(t, go, go + 1.6, linear) * CELLS.medium;
      for (let j = 0; j < 4; j++)
        halo(
          k,
          mage,
          0.05,
          Math.max(0.1, front - j * 1.1),
          j % 2 ? WIND : color,
          windowed(t, go, go + 1.9, 0.3) * (0.8 - j * 0.17),
          0.07,
        );
      // Threads of wind slip through the doorway and wind around everybody inside.
      hidden.forEach(({ at }, j) => {
        const path = (u: number): P3 => {
          const door: Pt = [gap, gap];
          const p = u < 0.5 ? blend(mage, door, u * 2) : blend(door, at, u * 2 - 1);
          return [
            p[0],
            p[1] + Math.sin(u * 9 + t * 5 + j) * 0.12,
            0.55 + Math.sin(u * 7 + t * 4) * 0.12,
          ];
        };
        const u = seg(t, go + 0.1, go + 1.3);
        beam(
          k,
          Array.from({ length: 20 }, (_, q) => path((q / 19) * u)),
          j ? WIND : color,
          0.08,
          windowed(t, go + 0.1, end, 0.3) * 0.85,
          40,
        );
        const found = go + 1.3 + j * 0.15;
        const seen = seg(t, found, found + 0.3);
        k.cube(at, '#6f7c86', '', { alpha: 0.12 + seen * 0.7, name: '' });
        glow(k, [...at, 0.5], 1.2, color, seen * 0.45);
        for (let q = 0; q < 2; q++) {
          const breath = phase(t * 0.7 + q / 2 + j * 0.3);
          halo(k, at, 0.5, 0.4 + breath * 0.7, WIND, seen * (1 - breath) * 0.8, 0.04);
        }
        k.badges(at, [{ icon: 'eye', at: found, until: end }]);
      });
      k.say(mage, 'Двое. Дышат.', go + 1.7, end - 0.3);
      k.tell(mage, go + 0.5, end, 'wave', '60 футов вокруг', 'проходы, щели и движение');
      k.tell(mage, go + 1.5, end, 'eye', 'Сколько и где', 'но не кто это');
      k.tell(mage, go + 1.9, end, 'off', 'Глухая стена', 'ветер не пропустит', GREY);
    },
  };
}

function roadWind(): SpellScene {
  const group: Pt[] = [
    [0, 0],
    [1.4, -0.9],
    [1.4, 0.9],
    [-1.4, -0.9],
    [-1.4, 0.9],
  ];
  const go = 0.8;
  const end = 5;
  return {
    color,
    board: 26,
    focus: [0.4, 0.2],
    zoom: 1,
    length: end + 0.2,
    single: true,
    poster: 2.6,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: '1 минута', actions: 0 },
        { at: go, label: '8 часов пути', actions: 0 },
      ]);
      const centre: Pt = [-0.5, 0.5];
      prelude(k, [centre[0], centre[1]]);
      // The group walks in place and the country runs past it.
      const way = Math.max(0, t - go) * 3.2 * seg(t, go, go + 0.6);
      for (let j = 0; j < 14; j++) {
        const x = 11 - ((((j * 3.7 + way) % 24) + 24) % 24);
        const y = j % 2 ? -4.5 - (j % 3) : 5.5 + (j % 4) * 0.8;
        if (j % 5 === 4) k.box(x, y, 0, 0.9, 0.55, '#77707e');
        else tree(k, [x, y], { size: 0.8 + (j % 3) * 0.15 });
      }
      k.tint = (_x, y) => (Math.abs(y - 0.5) < 2 ? ['#8d7a58', 0.42] : null);
      const on = seg(t, 0, go);
      group.forEach(([x, y], j) => {
        const at: Pt = [centre[0] + x, centre[1] + y];
        const step = Math.abs(Math.sin(t * 7 + j)) * 0.13 * seg(t, go, go + 0.3);
        if (j) k.pal(at, { z: step });
        else k.mage(at, { z: step });
        halo(k, at, 0.04, 0.6, color, on * 0.6, 0.05);
        k.badges(at, [{ icon: 'speed', at: 0.3 + j * 0.08, until: go + 1.2 }]);
      });
      for (const y of [-1.4, -0.4, 0.6, 1.6])
        gusts(k, [-6, y + 0.4], [5, y + 0.4], on * 0.85, { n: 8, wide: 0.8 });
      k.tell(centre, 0.4, end, 'speed', '+30% пути', 'за 8 часов дороги');
      k.tell(centre, 0.8, end, 'heart', 'Меньше устают', 'до 5 существ за 1 Волю');
      k.tell(centre, 1.2, end, 'gear', 'Ещё одна группа', 'ещё одно сотворение', GREY);
    },
  };
}

function burden(): SpellScene {
  const from: Pt = [-4.5, 1.5];
  const load: Pt = [-3.5, 0.5];
  const way = 7;
  const go = 1.1;
  const end = 4.4;
  return {
    color,
    board: 20,
    focus: [-1.5, 0.3],
    zoom: 1.15,
    length: end + 0.2,
    single: true,
    poster: 2,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: go - 0.1, label: 'Концентрация', actions: 1 },
      ]);
      const u = seg(t, go, go + 2.3);
      const mage: Pt = [from[0] + u * way, from[1]];
      prelude(k, from);
      k.mage(mage, { z: Math.abs(Math.sin(u * 20)) * 0.09 });
      const late = seg(t, go + 0.15, go + 2.5);
      const rise = seg(t, 0.1, 0.9, easeOut);
      const at: Pt = [load[0] + late * way, load[1]];
      const z = rise * 0.55 + Math.sin(t * 2.4) * 0.06 * rise;
      const tilt = Math.sin(t * 1.9) * 0.05 * rise;
      // A heavy iron-bound chest.
      k.box(at[0] + tilt, at[1] - tilt, z, 1.25, 0.75, '#8a6536');
      k.box(at[0] + tilt, at[1] - tilt, z + 0.75, 1.32, 0.16, '#6d7680', { depth: 0.14 });
      k.box(at[0] + tilt, at[1] - tilt, z + 0.91, 1.15, 0.16, '#9b7445', { depth: 0.18 });
      for (let j = 0; j < 4; j++) {
        const a = -t * 5 + j * 1.57;
        const ring = Array.from({ length: 12 }, (_, q): P3 => {
          const b = a + (q / 11) * 1.9;
          return [at[0] + Math.cos(b) * 0.95, at[1] + Math.sin(b) * 0.95, 0.06 + (j % 2) * z * 0.7];
        });
        beam(k, ring, j % 2 ? WIND : color, 0.08, rise);
      }
      halo(k, at, 0.03, 0.9, color, rise * 0.5, 0.05);
      tetherLight(k, mage, at, color, windowed(t, 0.1, end + 1, 0.3));
      shock(k, load, 1.2, 0.15, color, 12);
      k.tell(at, 0.7, end, 'stone', 'До 200 кг', 'плывёт в 10 футах от вас');
      k.tell(at, go + 0.4, end, 'off', 'Не оружие', 'бросить груз во врага нельзя', GREY);
    },
  };
}

export const breezeScenes: Record<string, () => SpellScene> = {
  парение: hover,
  'легкая-поступь': lightStep,
  'чутье-сквозняка': draughtSense,
  'попутный-ветер': roadWind,
  'невесомая-ноша': burden,
};
