import { beam, debris, decay, glow, halo, prelude, puffs, rune, shock, STONE, sword } from '../fx';
import { bird } from '../props';
import { CELLS, mix, type Pt } from '../stage';
import { clamp01, easeBack, hash, lerp, seg, thrust, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Earth that is not an attack: building, armour, listening and the earthquake. */

const color = '#d9a860';
const GOLD = '#f2c14e';
const DUST = '#b89a70';

function shapeEarth(): SpellScene {
  const mage: Pt = [1.5, 0.5];
  const wall = 0.2;
  const pass = 1.5;
  const hut = 3.3;
  const end = 6;
  const rooms: Pt[] = [
    [-1.5, 1.5],
    [-0.5, 1.5],
    [-1.5, 2.5],
    [-0.5, 2.5],
  ];
  return {
    color,
    board: 16,
    focus: [0, -0.8],
    zoom: 1.05,
    length: end + 0.2,
    single: true,
    poster: 2.6,
    shakes: [
      { at: wall, power: 0.07 },
      { at: pass, power: 0.07 },
      { at: hut, power: 0.07 },
    ],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Стена', actions: 0 },
        { at: pass - 0.1, label: 'Проход', actions: 0 },
        { at: hut - 0.1, label: 'Землянка за 1 час', actions: 0 },
      ]);
      prelude(k, mage);
      k.area(mage, CELLS.smallArea, windowed(t, -0.9, 0.6, 0.3), seg(t, -0.9, -0.2));
      k.mage(mage);
      const up = (x: number, y: number, at: number) =>
        seg(t, at + hash(x + 9, y + 9) * 0.25, at + 0.5 + hash(x + 9, y + 9) * 0.25, easeBack);
      const open = seg(t, pass, pass + 0.6);
      k.column = (x, y) => {
        // Rock that has been here before; one tile of it goes down and lets people through.
        if (x === 3.5 && y > -5 && y < 2) {
          const h = y === -1.5 ? 1.5 * (1 - open) : 1.5;
          return h > 0.02 ? { h, color: '#77707e' } : null;
        }
        if (y === -2.5 && x > -4 && x < 1) return { h: 1.25 * up(x, y, wall), color: STONE };
        const ring = x > -3 && x < 1 && y > 0 && y < 4;
        const inner = x > -2 && x < 0 && y > 1 && y < 3;
        if (ring && !inner) {
          const h = 1.15 * up(x, y, hut);
          const front = x === 0.5 || y === 3.5;
          return h > 0.02
            ? { h, color: STONE, alpha: front ? 1 - 0.55 * seg(t, hut + 0.7, hut + 1.1) : 1 }
            : null;
        }
        return null;
      };
      puffs(k, [-1.5, -2], 1.8, DUST, windowed(t, wall, wall + 1.1, 0.3), 14, 5, 0.3);
      puffs(k, [3.5, -1.2], 0.9, DUST, windowed(t, pass, pass + 1, 0.3), 10, 6, 0.4);
      puffs(k, [-1, 2.4], 2.2, DUST, windowed(t, hut, hut + 1.2, 0.3), 18, 7, 0.3);
      // Companions come through the passage and move into the new home.
      rooms.forEach((room, j) => {
        const u = seg(t, pass + 0.6 + j * 0.22, pass + 1.6 + j * 0.22);
        const wait: Pt = [0.5 - (j % 2), -0.5 - Math.floor(j / 2)];
        const from: Pt = [6.4 + j * 0.95, -1.5];
        const inside = seg(t, hut + 0.9 + j * 0.12, hut + 1.6 + j * 0.12);
        const x = lerp(lerp(from[0], wait[0], u), room[0], inside);
        const y = lerp(lerp(from[1], wait[1], u ** 4), room[1], inside);
        k.pal([x, y], { z: Math.sin(Math.PI * inside) * 1.1 });
      });
      for (const [x, y] of rooms)
        k.block(x, y, 1.05, 0.12, STONE, seg(t, hut + 1.9, hut + 2.2) * 0.3);
      k.tell(mage, wall + 0.2, end, 'stone', 'Рельеф', 'стены, проходы, твёрдый и мягкий грунт');
      k.tell(mage, hut + 0.3, end, 'gear', 'До 4 человек', 'с удобством поместятся в землянке');
      k.tell(mage, hut + 1, end, 'lock', 'Остаётся навсегда', 'пока не разрушат', '#8d96a3');
    },
  };
}

function earthArmour(): SpellScene {
  const mage: Pt = [-1.7, 1.5];
  const pal: Pt = [-0.3, 0.1];
  const foe: Pt = [1.5, -1.7];
  const blows = [2, 3.6];
  const end = 4.9;
  return {
    color,
    board: 12,
    focus: [-0.1, -0.5],
    zoom: 1.6,
    length: end + 0.2,
    crit: true,
    poster: 1.4,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1.5, label: 'Каждый ход: Концентрация', actions: 1 },
      ]);
      prelude(k, mage, CELLS.near);
      k.mage(mage);
      k.pal(pal);
      const on = seg(t, 0.1, 0.8);
      const hit = blows.reduce((v, at) => v + decay(t, at, 0.4), 0);
      // Lumps of soil come out of the board and circle around the body.
      const rows = k.crit ? 3 : 2;
      for (let j = 0; j < rows * 7; j++) {
        const row = j % rows;
        const u = seg(t, 0.05 + (j % 7) * 0.05, 0.6 + (j % 7) * 0.05, easeBack);
        const a = (Math.floor(j / rows) / 7) * Math.PI * 2 + t * (row % 2 ? -1.3 : 1.5) + row;
        const r = 0.86 + hit * 0.06 + (1 - u) * 0.7;
        const s = 0.24 + hash(j, 151) * 0.1;
        k.box(
          pal[0] + Math.cos(a) * r,
          pal[1] + Math.sin(a) * r,
          (0.08 + row * (0.8 / rows)) * u,
          s,
          s,
          mix(STONE, color, 0.25 + hash(j, 152) * 0.4),
          { alpha: seg(u, 0, 0.3) },
        );
      }
      k.lamp(...pal, 0.4, color, on * 0.5 + hit * 0.6);
      puffs(k, pal, 1.1, DUST, windowed(t, 0, 1.1, 0.3), 12, 4, 0.3);
      const push = blows.reduce((v, at) => v + thrust(t, at, 0.16, 0.08, 0.35), 0);
      const step = seg(t, 1.2, 1.8);
      const at: Pt = [
        foe[0] + (1 - step) * 1.3 - push * 0.35,
        foe[1] - (1 - step) * 1.3 + push * 0.35,
      ];
      k.foe(at);
      sword(k, [at[0] - 0.35, at[1] + 0.4, 0.55], -1.3 - push * 1.5, 1, 1.3);
      const touch: Pt = [pal[0] + 0.6, pal[1] - 0.6];
      blows.forEach((when) => {
        shock(k, touch, 0.8, when, color, 10);
        debris(k, [...touch, 0.5], when, STONE, 8, 1.3);
      });
      k.badges(pal, [{ icon: 'shield', at: 0.7, until: end }], 0.25);
      k.tell(
        pal,
        0.7,
        end,
        'shield',
        k.crit ? 'Сопротивление +6' : 'Сопротивление +3',
        'режущему, колющему или дробящему',
      );
      k.tell(pal, 1.7, end, 'gear', 'До конца боя', 'пока Защиту поддерживают', '#8d96a3');
    },
  };
}

function earthquake(): SpellScene {
  const mage: Pt = [-7.5, 7.5];
  const crack = 0.7;
  const quake = 2;
  const end = 5.8;
  const houses = [
    [-3.5, -5.5],
    [0.5, -8.5],
    [3.5, -6.5],
    [6.5, -3.5],
    [-1.5, -2.5],
    [3.5, -1.5],
    [8.5, 0.5],
    [5.5, 3.5],
    [0.5, 1.5],
    [1.5, 5.5],
    [-3.5, 2.5],
    [-6.5, -1.5],
    [7.5, -7.5],
    [4.5, 7.5],
  ].map(([x, y], j) => ({
    at: [x, y] as Pt,
    h: 1.5 + (j % 3) * 0.55,
    fall: quake + 0.25 + hash(j, 161) * 1.9,
  }));
  // Fissures: jagged lines that run through the whole Location.
  const gap = (x: number, y: number) => {
    const a = Math.abs(y + 1 - Math.round(Math.sin(x * 0.9) * 1.4 + x * 0.35));
    const b = Math.abs(x - 2 - Math.round(Math.sin(y * 0.8 + 2) * 1.6 - y * 0.25));
    return Math.min(a, b);
  };
  return {
    color,
    board: 32,
    focus: [0.2, -1.1],
    zoom: 0.58,
    length: end + 0.2,
    single: true,
    poster: 3.6,
    shakes: [
      { at: crack, power: 0.08 },
      ...Array.from({ length: 9 }, (_, j) => ({ at: quake + j * 0.32, power: 0.26 })),
    ],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Ритуал', actions: 0 },
        { at: crack, label: 'Трещины', actions: 0 },
        { at: quake, label: 'Землетрясение', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      rune(k, [...mage, 0.03], 1.9, t, color, windowed(t, -1.4, end + 1, 0.4));
      const power = windowed(t, quake - 0.2, end - 0.8, 0.5);
      const deep = seg(t, quake, quake + 1.4);
      k.lift = (x, y) => {
        const roll = Math.sin(Math.hypot(x + 7, y - 7) * 0.9 - t * 11);
        const jolt = hash(Math.round(x * 2) + 80, Math.round(y * 2) + Math.floor(t * 12));
        const tilt = (hash(x + 60, y + 90) - 0.35) * 0.75 * deep;
        return (
          (roll * 0.3 + jolt * 0.3) * power + Math.max(0, tilt) * (gap(x, y) < 2.5 ? 1.5 : 0.4)
        );
      };
      k.tint = (x, y) => {
        const d = gap(x, y);
        const front = seg(t, crack, quake + 0.5) * 26;
        const on = clamp01(front - Math.hypot(x + 7.5, y - 7.5));
        const built = houses.some(({ at }) => at[0] === x && at[1] === y);
        return d < 0.6 && on > 0 && !built ? ['#080506', on * (0.55 + deep * 0.42)] : null;
      };
      k.column = (x, y) => {
        const house = houses.find(({ at }) => at[0] === x && at[1] === y);
        if (!house) return null;
        const ruin = seg(t, house.fall, house.fall + 0.35);
        return { h: lerp(house.h, 0.3 + hash(x + 9, y + 9) * 0.25, ruin), color: '#8a8177' };
      };
      houses.forEach(({ at, h, fall }) => {
        debris(k, [...at, h * 0.6], fall + 0.1, '#8a8177', 11, 2.4);
        puffs(k, at, 1.2, DUST, windowed(t, fall + 0.1, fall + 1.3, 0.3), 7, 3, 0.7);
      });
      for (let j = 0; j < 4; j++) shock(k, mage, 9 + j * 5, quake + j * 0.6, color, 0);
      k.lamp(...mage, 0.5, color, power);
      k.tell(mage, crack, end, 'stone', 'Ритуал', 'настраивает на глубинный ритм земли');
      k.tell(mage, quake + 0.2, end, 'stone', 'Землетрясение', 'накрывает Локацию или Регион');
    },
  };
}

function earthSense(): SpellScene {
  const mage: Pt = [-3.5, 3.5];
  const rounds = [1.2, 2.8, 4.4];
  const end = 6;
  const walker = (t: number): Pt => [5.5 - seg(t, 0.2, end, (u) => u) * 3, -2.8];
  const digger = (t: number): Pt => [6.2 - seg(t, 0.2, end, (u) => u) * 5, 2.2];
  return {
    color,
    board: 26,
    focus: [0.7, -0.9],
    zoom: 0.88,
    length: end + 0.2,
    crit: true,
    poster: 3.1,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        ...rounds.map((at, j) => ({ at, label: `Раунд ${j + 1}`, actions: 0 })),
      ]);
      prelude(k, mage);
      const live = windowed(t, 0, end + 1, 0.4);
      k.mage(mage);
      const mole = digger(t);
      const pulses = Array.from({ length: 6 }, (_, j) => 0.2 + j * 1);
      // Night: the eyes see nothing, the ground tells everything.
      const wave = (x: number, y: number) => {
        const d = Math.hypot(x - mage[0], y - mage[1]);
        return pulses.reduce((v, at) => {
          const r = (t - at) * 11;
          return r > 0 && d < CELLS.medium ? Math.max(v, 1 - Math.abs(r - d) / 1.6) : v;
        }, 0);
      };
      k.tint = (x, y) => {
        const w = Math.max(0, wave(x, y));
        const near = Math.hypot(x - mage[0], y - mage[1]) < 1.6 ? 0.4 : 0;
        return [mix('#0b090d', color, w * 0.9), 0.78 * live * (1 - near) - w * 0.2];
      };
      k.lift = (x, y) => {
        const d = Math.hypot(x - mole[0], y - mole[1]);
        return Math.max(0, wave(x, y)) * 0.1 + (d < 1.5 ? 0.34 * (1 - d / 1.5) : 0);
      };
      const heard = (p: Pt) =>
        pulses.reduce(
          (v, at) => v + decay(t, at + Math.hypot(p[0] - mage[0], p[1] - mage[1]) / 11, 1.2),
          0,
        );
      const foe = walker(t);
      const seen = clamp01(heard(foe) + 0.25);
      k.foe(foe, {
        tint: ['#0b090d', 0.75 * live * (1 - seen)],
        z: Math.abs(Math.sin(t * 7)) * 0.07,
      });
      halo(k, foe, 0.05, 0.8, color, live * seen, 0.07);
      glow(k, [...foe, 0.4], 1.3, color, live * seen * 0.6);
      // The one who digs is under the board: only his outline is known.
      const below = clamp01(heard(mole) + 0.25) * live;
      k.glass(...mole, 0.05, 0.74, 0.6, '#ff8a6a', below);
      glow(k, [...mole, 0.4], 1.3, color, below * 0.6);
      debris(k, [...mole, 0.2], Math.floor(t / 0.8) * 0.8, STONE, 5, 0.7);
      for (let j = 0; j < 4; j++) {
        const s = ((t * 0.8 + j / 4) % 1) * 1;
        beam(
          k,
          [
            [foe[0] + 0.6 + s * 1.6, foe[1] - 0.12, 0.03],
            [foe[0] + 0.78 + s * 1.6, foe[1] - 0.12, 0.03],
          ],
          color,
          0.09,
          (1 - s) * live,
          -300,
          false,
        );
      }
      bird(k, [1.5 + Math.sin(t * 0.8) * 1.2, -1.5, 2.9], '#4a4650', { size: 1.5 });
      halo(k, mage, 0.05, 0.9, color, live * 0.8, 0.07);
      k.lamp(...mage, 0.3, color, live * 0.7);
      k.badges(foe, [{ icon: 'eye', at: 1, until: end }]);
      k.badges(mole, [{ icon: 'eye', at: 1.2, until: end }]);
      k.badges(
        [1.5 + Math.sin(t * 0.8) * 1.2, -1.5],
        [{ icon: 'hidden', at: 1.6, until: end, color: '#8d96a3' }],
        2.4,
      );
      k.tell(mage, 0.8, end, 'eye', 'Слепое зрение', 'кто идёт по земле и роет под ней');
      k.tell(
        mage,
        1.6,
        end,
        'hidden',
        'Летающих не слышно',
        'и всех, кто не касается земли',
        '#8d96a3',
      );
      if (k.crit) k.tell(mage, 2.2, end, 'gear', '6 раундов', 'вместо 3', GOLD);
    },
  };
}

export const terrainScenes: Record<string, () => SpellScene> = {
  'возведение-земли': shapeEarth,
  'земляная-защита': earthArmour,
  'призыв-землетрясения': earthquake,
  'чувство-земли': earthSense,
};
