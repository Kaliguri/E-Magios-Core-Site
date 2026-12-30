import { REACH, CELLS, TEAM, mix, type P3, type Pt } from '../stage';
import {
  arcPath,
  beam,
  debris,
  glow,
  orb,
  rune,
  shard,
  dart,
  embers,
  shock,
  prelude,
  tetherLight,
} from '../fx';
import { clamp01, easeOut, lerp, seg, windowed, hash } from '../timing';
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

function wave(): SpellScene {
  const color = '#4f9bff';
  const y = 0.5;
  const second = 1.7;
  const third = 3.7;
  const slam = third + 0.5;
  const start = -6.5;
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
        { at: -9, label: 'Ход 1: каст', actions: 1 },
        { at: second, label: 'Ход 2: Концентрация', actions: 1 },
        { at: third, label: 'Ход 3: Концентрация', actions: 1 },
      ]);
      const mage: Pt = [-8.5, y];
      prelude(k, mage, CELLS.near);
      const rise = seg(t, 0, 0.7, easeOut) * (1 - seg(t, 5.6, 6.1));
      const move = seg(t, second + 0.1, second + 1.5) * CELLS.small;
      const push = Math.sin(Math.PI * clamp01((t - third - 0.15) / 0.75));
      const x = start + move + push;
      const wall = 2;
      // The wave is made of the board: five rows of tiles rise and roll on.
      k.column = (cx, cy) => {
        if (cx > wall && cx < wall + 1 && Math.abs(cy - y) < 4) return { h: 1.6, color: '#8a8177' };
        if (Math.abs(cy - y) > 2.6) return null;
        const d = cx - x;
        const h = Math.exp(-((d / (d > 0 ? 0.55 : 1.15)) ** 2)) * 1.35 * rise;
        const edge = 1 - Math.abs(cy - y) * 0.09;
        return h > 0.04 ? { h: h * edge, color: d > -0.6 ? '#8cc4ff' : color, alpha: 0.95 } : null;
      };
      k.lamp(x, y, 1, color, rise * 1.4);
      const crest = Array.from({ length: 11 }, (_, j): P3 => {
        const cy = y - 2.5 + (j / 10) * 5;
        return [
          x + 0.2,
          cy,
          1.38 * rise * (1 - Math.abs(cy - y) * 0.09) + Math.sin(t * 7 + j) * 0.04,
        ];
      });
      beam(k, crest, '#e8f4ff', 0.12, rise, x + y + 0.7);
      embers(k, [x + 0.4, y, 0.7], 1.8, '#e8f4ff', rise, 16);
      k.strip(
        -6,
        -2,
        6,
        5,
        windowed(t, second - 0.3, second + 1.7, 0.25),
        seg(t, second - 0.3, second + 0.1),
      );
      k.mage(mage);
      tetherLight(k, mage, [x, y], color, windowed(t, second, 5.6, 0.3));
      k.foe([start + 1 + move + push * 0.9, y], {
        hits: [slam],
        z: 0.15 * windowed(t, second + 0.1, second + 1.5, 0.2),
      });
      shock(k, [1.7, y], 2, slam, '#a8d2ff', 22);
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
  const mage: Pt = [-2.5, 1.5];
  const pal: Pt = [1.5, -2.5];
  const sends = [0.2, 1.1, 2];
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
        'здоровье за каждую потраченную',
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
  'водяная-клетка': waterCage,
  волна: wave,
  'водяные-иглы': waterNeedles,
  'целительная-вода': healingWater,
};
