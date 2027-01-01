import { CELLS, TEAM, mix, type P3, type Pt } from '../stage';
import { arcPath, beam, debris, glow, orb, rune, embers, shock, prelude, tetherLight } from '../fx';
import { clamp01, easeOut, lerp, seg, windowed } from '../timing';
import type { SpellScene } from '../types';
import { elementalScenes } from './elemental';
import { tideScenes } from './tides';
import { watersScenes } from './waters';

/** One cell wide for the common Wave, five for the Great Wave. */
function wave(width: number, cast: number): SpellScene {
  const color = '#4f9bff';
  const y = 0.5;
  const second = 1.7;
  const third = 3.7;
  const slam = third + 0.5;
  const start = -6.5;
  const reach = (width - 1) / 2;
  const lanes = width > 1 ? [-2, 0, 2] : [0];
  return {
    color,
    board: 26,
    focus: [-2.9, -0.2],
    zoom: 0.88,
    length: 6.4,
    crit: true,
    poster: 2.6,
    shakes: [{ at: slam, power: 0.16 }],
    draw(k, t) {
      k.introUntil = 0.6;
      k.steps([
        { at: -9, label: 'Ход 1: каст', actions: cast },
        { at: second, label: 'Ход 2: Концентрация', actions: 1 },
        { at: third, label: 'Ход 3: Всплеск', actions: 0 },
      ]);
      const mage: Pt = [-8.5, y];
      prelude(k, mage, CELLS.near);
      const rise = seg(t, 0, 0.7, easeOut) * (1 - seg(t, 5.6, 6.1));
      const move = seg(t, second + 0.1, second + 1.5) * CELLS.small;
      const push = Math.sin(Math.PI * clamp01((t - third - 0.15) / 0.75));
      const x = start + move + push;
      const wall = 2;
      // The wave is made of the board: its rows of tiles rise and roll on.
      k.column = (cx, cy) => {
        if (cx > wall && cx < wall + 1 && Math.abs(cy - y) < 4) return { h: 1.6, color: '#8a8177' };
        if (Math.abs(cy - y) > reach + 0.6) return null;
        const d = cx - x;
        const h = Math.exp(-((d / (d > 0 ? 0.55 : 1.15)) ** 2)) * 1.35 * rise;
        const edge = 1 - Math.abs(cy - y) * 0.09;
        return h > 0.04 ? { h: h * edge, color: d > -0.6 ? '#8cc4ff' : color, alpha: 0.95 } : null;
      };
      k.lamp(x, y, 1, color, rise * 1.4);
      const crest = Array.from({ length: 11 }, (_, j): P3 => {
        const cy = y - width / 2 + (j / 10) * width;
        return [
          x + 0.2,
          cy,
          1.38 * rise * (1 - Math.abs(cy - y) * 0.09) + Math.sin(t * 7 + j) * 0.04,
        ];
      });
      beam(k, crest, '#e8f4ff', 0.12, rise, x + y + 0.7);
      embers(k, [x + 0.4, y, 0.7], 0.6 + reach * 0.6, '#e8f4ff', rise, 16);
      k.strip(
        -6,
        y - width / 2,
        6,
        width,
        windowed(t, second - 0.3, second + 1.7, 0.25),
        seg(t, second - 0.3, second + 0.1),
      );
      k.mage(mage);
      tetherLight(k, mage, [x, y], color, windowed(t, second, 5.6, 0.3));
      for (const lane of lanes) {
        k.foe([start + 1 + move + push * 0.9, y + lane], {
          hits: [slam],
          z: 0.15 * windowed(t, second + 0.1, second + 1.5, 0.2),
        });
      }
      shock(k, [1.7, y], 1 + reach * 0.5, slam, '#a8d2ff', 22);
      const foe: Pt = [start + 1 + move, y];
      k.badges(foe, [
        { icon: 'wave', at: second + 0.4, until: third },
        { icon: 'hit', at: slam, until: 5.9 },
      ]);
      k.tell([start, y], 0.5, second, 'wave', 'Волна поднята', 'стоит, пока её держат');
      k.tell(foe, second + 0.2, third, 'wave', 'Сдвиг', 'на Малую Дистанцию вместе с Волной');
      k.tell(foe, slam, 6, 'hit', '{1}', 'дробящий урон от удара о стену');
    },
  };
}

function healingWater(): SpellScene {
  const color = '#5fd0ff';
  const mage: Pt = [-2.5, 1.5];
  const pal: Pt = [1.5, -2.5];
  const sends = [0.2, 1.1];
  const flight = 0.75;
  const flow = arcPath([...mage, 1.15], [...pal, 0.7], 1.4);
  return {
    color,
    board: 16,
    focus: [-0.4, -0.4],
    zoom: 1.12,
    length: 4.8,
    crit: true,
    poster: 1.5,
    draw(k, t) {
      k.introUntil = -0.2;
      prelude(k, mage, CELLS.small);
      const spent = sends.filter((at) => t >= at).length;
      const came = sends.filter((at) => t >= at + flight).length;
      const each = k.crit ? 2 : 1;
      const wet = windowed(t, 0.9, 4, 0.5);
      k.mage(mage);
      k.pal(pal, { tint: [color, wet * 0.3] });
      k.lamp(...pal, 0.5, color, wet);
      // One unit of Will leaves the caster, turns into water and arrives as health.
      const shown = windowed(t, -0.2, 4.6, 0.3);
      k.units(mage, 6, 6 - spent, 'will', shown);
      k.units(pal, 7, 1 + came * each, 'health', shown);
      sends.forEach((at) => {
        const u = clamp01((t - at) / flight);
        if (u > 0 && u < 1) {
          const tail = Array.from({ length: 14 }, (_, j) => flow(Math.max(0, u - (13 - j) * 0.03)));
          beam(k, tail, color, 0.24, 0.9);
          const tone = mix(TEAM.will, '#ef6b78', seg(u, 0.55, 1));
          orb(k, flow(u), 0.2, tone);
          k.lamp(...flow(u), color, 0.7);
        }
        shock(k, pal, 1.2, at + flight, color, 8);
      });
      for (let j = 0; j < 3; j++) {
        const a = t * 3 + (j / 3) * Math.PI * 2;
        const ring = Array.from({ length: 12 }, (_, q): P3 => {
          const b = a + (q / 11) * 1.9;
          return [pal[0] + Math.cos(b) * 0.72, pal[1] + Math.sin(b) * 0.72, 0.12 + j * 0.27];
        });
        beam(k, ring, color, 0.07, wet);
      }
      k.tell(
        pal,
        sends[0],
        4.6,
        'heart',
        `1 Воля → +${each}`,
        'здоровье, до 2 Воли за ход',
        '#ef6b78',
      );
    },
  };
}

function tsunami(): SpellScene {
  const color = '#4f9bff';
  const mage: Pt = [9.5, 8.5];
  const shore = -1;
  const ebb = 0.3;
  const swell = 1.7;
  const roll = 2.6;
  const over = 4.9;
  const houses: { at: Pt; h: number }[] = [
    [2.5, -9.5],
    [2.5, -5.5],
    [4.5, -7.5],
    [2.5, -1.5],
    [5.5, -2.5],
    [3.5, 2.5],
    [6.5, 0.5],
    [2.5, 5.5],
    [7.5, -5.5],
  ].map(([x, y], j) => ({ at: [x, y], h: 1.3 + (j % 3) * 0.5 }));
  return {
    color,
    board: 34,
    focus: [0, 0],
    zoom: 0.52,
    length: 6.6,
    single: true,
    poster: 3.75,
    shakes: [
      { at: 3.7, power: 0.2 },
      { at: 4.2, power: 0.2 },
    ],
    draw(k, t) {
      k.introUntil = 0.3;
      k.steps([
        { at: -9, label: 'Море отступает', actions: 0 },
        { at: swell, label: 'Волна растёт', actions: 0 },
        { at: roll, label: 'Удар по берегу', actions: 0 },
      ]);
      prelude(k, mage);
      // The sea is the board itself; it leaves the shore bare and comes back as a wall.
      const back = seg(t, ebb, swell + 0.2) * 7;
      const height = seg(t, swell - 0.2, roll + 0.4, easeOut) * 5.2 * (1 - seg(t, over, 6.2) * 0.9);
      const front = lerp(
        -13,
        14,
        seg(t, roll, over, (u) => u ** 1.25),
      );
      const wall = (x: number) => {
        const d = x - front;
        return height * Math.exp(-((d / (d > 0 ? 0.9 : 3.4)) ** 2));
      };
      const wet = (x: number) => x < shore - back || (t > roll && x < front);
      k.column = (x, y) => {
        const bend = Math.sin(y * 0.35 + 1) * 0.6;
        const swellNow = wall(x + bend);
        if (wet(x + bend) || swellNow > 0.25) {
          const calm = 0.22 + Math.sin(x * 0.8 + y * 0.5 + t * 2.4) * 0.07;
          const crest = clamp01((swellNow - height * 0.72) / (height * 0.28 + 0.01));
          return {
            h: calm + swellNow,
            color: mix(mix('#2f6fc4', color, swellNow / 4), '#e8f4ff', crest * 0.6),
          };
        }
        const house = houses.find(({ at }) => at[0] === x && at[1] === y);
        return house ? { h: house.h, color: '#8a8177' } : null;
      };
      k.tint = (x) => (x < shore && !wet(x) && wall(x) < 0.02 ? ['#8d7a58', 0.55] : null);
      const crest = Array.from({ length: 35 }, (_, j): P3 => {
        const y = -17 + j;
        return [
          front - Math.sin(y * 0.35 + 1) * 0.6 + 0.3,
          y,
          height + 0.1 + Math.sin(t * 7 + j) * 0.08,
        ];
      });
      const foam = seg(t, swell, roll) * (1 - seg(t, over - 0.2, over + 0.3));
      for (let j = 0; j < crest.length - 5; j += 5)
        beam(
          k,
          crest.slice(j, j + 6),
          '#e8f4ff',
          0.22,
          foam,
          crest[j + 3][0] + crest[j + 3][1] + 1.2,
        );
      for (let j = -1; j < 2; j++) k.lamp(front - 1, j * 9, height * 0.7, color, foam * 1.6);
      embers(k, [front + 0.5, 0, height * 0.5], 9, '#e8f4ff', foam, 50);
      houses.forEach(({ at }) => {
        const hit = roll + (over - roll) * clamp01((at[0] + 13) / 27) ** 0.8 - 0.1;
        debris(k, [...at, 0.6], hit, '#8a8177', 9, 2.6);
      });
      // The caster stands aside, on a rock above the water.
      k.block(...mage, 0, 3.2, '#6d655c');
      k.mage(mage, { z: 3.2 });
      const chant = windowed(t, -1.2, over, 0.4);
      rune(k, [...mage, 3.3], 1.3, t * 1.5, color, chant);
      glow(k, [...mage, 3.6], 1.8, color, 0.5 * chant);
      k.tell([0, 0], swell, roll, 'wave', 'Ритуал', 'море послушно Заклинателю');
      k.tell([3, 0], roll + 0.6, 6.4, 'wave', 'Цунами', 'накрывает всю прибрежную Локацию');
    },
  };
}

export const waterScenes: Record<string, () => SpellScene> = {
  'призыв-цунами': tsunami,
  волна: () => wave(1, 1),
  'большая-волна': () => wave(5, 2),
  'целительная-вода': healingWater,
  ...watersScenes,
  ...tideScenes,
  ...elementalScenes,
};
