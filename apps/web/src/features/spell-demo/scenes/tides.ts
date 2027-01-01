import {
  arcPath,
  arrowPast,
  beam,
  blend,
  decay,
  embers,
  glow,
  halo,
  orb,
  prelude,
  puffs,
  ripple,
  shard,
  shock,
  shot,
  sweep,
  sword,
  tetherLight,
} from '../fx';
import { CELLS, TEAM, type P3, type Pt, type Stage } from '../stage';
import { clamp01, easeIn, easeOut, hash, lerp, phase, seg, thrust, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Water: spells that grow while they are held, and what feeds and protects them. */

const color = '#4f9bff';
const FOAM = '#d6ecff';
const GOLD = '#f2c14e';
const FIRE = '#ff8a3c';
const GREY = '#8d96a3';
const MIST = '#c3d6e6';
const linear = (u: number) => u;

/** Ball of water: a dense drop with bands of foam running around it. */
function sphere(k: Stage, at: P3, r: number, alpha: number) {
  if (alpha <= 0 || r <= 0.02) return;
  glow(k, at, r * 2.4, color, alpha * 0.45);
  orb(k, at, r, color, alpha);
  for (let j = 0; j < 3; j++) {
    const a = k.t * (3 + j * 0.6) + j * 2.1;
    const line = Array.from({ length: 14 }, (_, q): P3 => {
      const b = a + (q / 13) * 3.4;
      return [
        at[0] + Math.cos(b) * r * 1.12,
        at[1] + Math.sin(b) * r * 1.12,
        at[2] + Math.sin(b + j * 2) * r * 0.55,
      ];
    });
    beam(k, line, j ? color : FOAM, 0.05 + r * 0.05, alpha * 0.8, at[0] + at[1] + 0.7);
  }
  k.lamp(...at, color, alpha * (0.4 + r));
}

/** Drops thrown out of a burst along low arcs. */
function spray(k: Stage, [x, y]: Pt, at: number, r: number, n = 26, seed = 11) {
  const age = k.t - at;
  if (age < 0) return;
  for (let j = 0; j < n; j++) {
    const s = age / (0.5 + hash(seed, j) * 0.35);
    if (s >= 1) continue;
    const a = hash(seed + 1, j) * Math.PI * 2;
    const d = 0.2 + s * r * (0.5 + hash(seed + 2, j) * 0.6);
    const point = (q: number): P3 => [
      x + Math.cos(a) * d * q,
      y + Math.sin(a) * d * q,
      0.3 + Math.sin(Math.PI * s) * (0.7 + hash(seed + 3, j)),
    ];
    beam(k, [point(0.84), point(1)], j % 3 ? color : FOAM, 0.14, 1 - s);
  }
}

/** Jet of water between two points; `u` is how far it has come. */
function jet(k: Stage, a: P3, b: P3, u: number, alpha: number, width = 0.2) {
  if (u <= 0 || alpha <= 0) return;
  for (let j = 0; j < 3; j++) {
    const line = Array.from({ length: 16 }, (_, q): P3 => {
      const s = (q / 15) * u;
      const wind = Math.sin(s * 14 - k.t * 22 + j * 2.1) * 0.12;
      return [
        lerp(a[0], b[0], s) + wind * 0.5,
        lerp(a[1], b[1], s) - wind * 0.5,
        lerp(a[2], b[2], s) + Math.cos(s * 14 - k.t * 22 + j * 2.1) * 0.1,
      ];
    });
    beam(k, line, j ? color : FOAM, j ? width : width * 0.4, alpha);
  }
}

function waterSphere(): SpellScene {
  const mage: Pt = [-4.5, 3.5];
  const goal: Pt = [3, -3];
  const foes: Pt[] = [
    [2.5, -2.5],
    [3.5, -3.5],
  ];
  const grow = [0.1, 1.3, 2.5];
  const go = 3.6;
  const hit = go + 0.55;
  const end = 5.8;
  const home: P3 = [mage[0] + 1.3, mage[1] - 0.5, 1.5];
  return {
    color,
    board: 22,
    focus: [-0.5, 0],
    zoom: 1,
    length: end + 0.2,
    crit: true,
    poster: 3.2,
    shakes: [{ at: hit, power: 0.16 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: grow[1] - 0.2, label: 'Концентрация', actions: 1 },
        { at: grow[2] - 0.2, label: 'Концентрация', actions: 1 },
        { at: go - 0.2, label: 'Всплеск', actions: 0 },
      ]);
      prelude(k, mage);
      k.lift = ripple(t, goal, k.crit ? 3 : 2, hit, 0.6);
      k.mage(mage);
      k.area(goal, 1.5, windowed(t, go - 0.5, hit + 0.8, 0.25), seg(t, go - 0.5, go));
      tetherLight(k, mage, [home[0], home[1]], color, windowed(t, 0.4, go, 0.3));
      const size = grow.reduce((v, at, j) => v + seg(t, at, at + 0.5) * (j ? 0.17 : 0.32), 0);
      const fly = arcPath(home, [...goal, 0.5], 1.6);
      const u = seg(t, go, hit, easeIn);
      if (t < hit) sphere(k, fly(u), size, seg(t, 0, 0.3));
      for (const at of grow) {
        // Drops run to the sphere from all sides each time it grows.
        const s = clamp01((t - at) / 0.6);
        if (s <= 0 || s >= 1) continue;
        for (let j = 0; j < 14; j++) {
          const a = hash(5, j) * 7;
          const far = (1 - s) * (1 + hash(6, j));
          orb(
            k,
            [
              home[0] + Math.cos(a) * far,
              home[1] + Math.sin(a) * far,
              1.5 + (hash(7, j) - 0.6) * far,
            ],
            0.07,
            color,
            s,
          );
        }
      }
      foes.forEach((p) => {
        k.foe(p, { hits: [hit] });
        k.badges(p, [{ icon: 'hit', at: hit, until: end }]);
      });
      spray(k, goal, hit, k.crit ? 3 : 2.1, 36);
      shock(k, goal, k.crit ? 2.6 : 1.7, hit, FOAM, 22);
      k.tell(mage, 0.5, go, 'gear', '{1} → {2} → {3}', 'кости крупнее с каждым ходом');
      k.tell(goal, hit, end, 'hit', '{3}', 'дробящий урон каждому, по кому попали');
      k.tell(goal, hit + 0.4, end, 'gear', 'До {6}', 'если растить ещё три хода', GREY);
    },
  };
}

function mist(): SpellScene {
  const mage: Pt = [-1.5, 2.5];
  const pals: Pt[] = [
    [1.5, 1.5],
    [-2.5, -0.5],
  ];
  const archer: Pt = [4.5, -5.5];
  const centre: Pt = [0, 0];
  const shots = [1.7, 2.3];
  const drink = 3.5;
  const end = 5.6;
  return {
    color: MIST,
    board: 26,
    focus: [0.2, -0.9],
    zoom: 0.84,
    length: end + 0.2,
    crit: true,
    poster: 2,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1.3, label: 'Каждый ход: Концентрация', actions: 1 },
        { at: drink - 0.2, label: 'Всплеск', actions: 0 },
      ]);
      prelude(k, mage);
      const spread = seg(t, 0, 1, easeOut);
      const pull = seg(t, drink, drink + 0.9);
      const thick = seg(t, 0, 0.9) * (1 - seg(t, drink + 0.6, drink + 1));
      k.area(centre, CELLS.mediumArea, windowed(t, -0.5, drink, 0.3), spread);
      const middle = blend(centre, mage, pull);
      const r = CELLS.mediumArea * spread * (1 - pull * 0.93);
      puffs(k, middle, r, MIST, thick, 90, 60, 1);
      puffs(k, middle, r * 0.8, '#e6f0f7', thick * 0.8, 50, 77, 0.7);
      const veil = 1 - thick * 0.45;
      k.mage(mage, { alpha: lerp(veil, 1, pull) });
      pals.forEach((p) => {
        k.pal(p, { alpha: veil });
        k.badges(p, [{ icon: 'hidden', at: 0.9, until: drink }]);
      });
      k.badges(mage, [{ icon: 'hidden', at: 0.9, until: drink }]);
      k.foe(archer);
      k.say(archer, 'Никого…', 1.2, 2.6, TEAM.foe);
      shots.forEach((at, j) =>
        arrowPast(k, [...archer, 0.6], [pals[0][0] - 0.9 + j * 1.9, pals[0][1] + 0.6, 0.6], at),
      );
      glow(k, [...mage, 0.5], 1.8, color, windowed(t, drink + 0.3, end, 0.4) * 0.6);
      shock(k, mage, 1.5, drink + 0.9, FOAM, 14);
      k.units(mage, 4, 4, 'action', windowed(t, drink + 0.8, end, 0.25), { bonus: 1 });
      k.tell(centre, 0.9, drink, 'hidden', 'Скрытый (1)', 'для всех, кто смотрит сквозь туман');
      k.tell(mage, drink + 0.8, end, 'gear', '+1 Действие', 'только на Заклинания Воды');
      if (k.crit)
        k.tell(mage, 0.5, end, 'gear', 'Всплеск сразу', 'третьего хода ждать не надо', GOLD);
    },
  };
}

function downpour(): SpellScene {
  const mage: Pt = [-3.5, 3.5];
  const pal: Pt = [0.5, 0.5];
  const foe: Pt = [4.5, -4.5];
  const bolts = [2, 4];
  const end = 5.8;
  return {
    color,
    board: 32,
    focus: [0, -0.7],
    zoom: 0.84,
    length: end + 0.2,
    crit: true,
    poster: 2.1,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1.4, label: 'Каждый ход: Концентрация', actions: 1 },
        { at: bolts[1] - 0.45, label: 'Всплеск: Реакция', actions: 0 },
      ]);
      prelude(k, mage);
      const sky = seg(t, 0, 0.9);
      const gather = seg(t, bolts[1] - 0.4, bolts[1]);
      const rain = sky * (1 - gather);
      k.area([0, 0], CELLS.largeArea, windowed(t, -0.5, 1.6, 0.4), seg(t, -0.5, 0.5));
      // Wet ground: every tile shines and trembles a little under the drops.
      k.tint = (x, y) =>
        Math.hypot(x, y) < CELLS.largeArea
          ? ['#2f6fc4', rain * (0.3 + Math.sin(x * 1.7 + y * 2.3 + t * 5) * 0.08)]
          : null;
      for (let j = 0; j < 190; j++) {
        const a = hash(21, j) * Math.PI * 2;
        const d = Math.sqrt(hash(22, j)) * CELLS.largeArea;
        const u = phase(t * 1.5 + hash(23, j));
        const z = (1 - u) * 6;
        const x = Math.cos(a) * d;
        const y = Math.sin(a) * d;
        beam(
          k,
          [
            [x, y, z],
            [x, y, z + 0.5],
          ],
          j % 4 ? color : FOAM,
          0.035,
          rain * 0.7,
          undefined,
          false,
        );
        if (u > 0.9) halo(k, [x, y], 0.03, (u - 0.9) * 3, FOAM, rain * (1 - u) * 6, 0.03);
      }
      k.mage(mage, {
        hits: [bolts[1]],
        tint: [color, gather * (1 - seg(t, end - 0.5, end)) * 0.5],
      });
      k.pal(pal, { hits: [bolts[0]] });
      k.foe(foe);
      const targets = [pal, mage];
      bolts.forEach((at, j) => {
        shot(
          k,
          arcPath([...foe, 0.7], [...targets[j], 0.5], 0.5),
          at - 0.5,
          at,
          j ? 0.34 : 0.24,
          FIRE,
        );
        puffs(k, targets[j], 1.1, '#e6edf2', decay(t, at, 1.1), 16, 31 + j, 1);
        shock(k, targets[j], 1, at, FOAM, 12);
      });
      // The whole rain runs to the caster and closes over them.
      if (gather > 0 && gather < 1)
        for (let j = 0; j < 40; j++) {
          const a = hash(24, j) * 7;
          const far = (1 - gather) * (2 + hash(25, j) * 5);
          const p = (q: number): P3 => [
            mage[0] + Math.cos(a) * far * q,
            mage[1] + Math.sin(a) * far * q,
            0.5 + far * 0.3 * q,
          ];
          beam(k, [p(1), p(0.8)], j % 3 ? color : FOAM, 0.09, gather);
        }
      const wall = windowed(t, bolts[1] - 0.15, end, 0.2);
      k.glass(...mage, 0, 1.3, 1.25, color, wall * 0.8);
      k.badges(pal, [{ icon: 'shield', at: 1, until: end - 1.8 }]);
      k.badges(mage, [{ icon: 'shield', at: bolts[1] - 0.1, until: end }], 0.35);
      k.tell(
        pal,
        0.9,
        bolts[1] - 0.4,
        'shield',
        `Сопротивление огню (${k.crit ? 2 : 1})`,
        'всем под дождём',
      );
      k.tell(pal, 1.3, bolts[1] - 0.4, 'wave', 'Все стоят в воде', 'Водяной Поток попадает чаще');
      k.tell(
        mage,
        bolts[1] - 0.1,
        end,
        'shield',
        `Сопротивление огню (${k.crit ? 12 : 6})`,
        'Заклинателю против одной атаки',
        k.crit ? GOLD : color,
      );
    },
  };
}

function jolt(): SpellScene {
  const mage: Pt = [0.5, 3.5];
  const pal: Pt = [0.5, 0.5];
  const blade: Pt = [-0.5, 0.5];
  const runner: Pt = [-2.5, 3.5];
  const wall = -5.5;
  const save = 0.3;
  const push = 2.4;
  const crash = push + 0.4;
  const end = 4.8;
  return {
    color,
    board: 18,
    focus: [-1, 1.5],
    zoom: 1.12,
    lead: 2.1,
    length: end + 0.2,
    crit: true,
    poster: 0.5,
    shakes: [{ at: crash, power: 0.12 }],
    draw(k, t) {
      k.introUntil = -0.9;
      k.steps([
        { at: -9, label: 'Враг бьёт союзника', actions: 0 },
        { at: 0, label: 'Реакция', actions: 0 },
        { at: push - 0.4, label: 'Или Действие', actions: 1 },
      ]);
      const far = k.crit ? 4 : 2;
      k.column = (x, y) =>
        x === wall && Math.abs(y - 3.5) < 2 ? { h: 1.3, color: '#8a8177' } : null;
      const away = seg(t, save, save + 0.4, easeOut) * far;
      k.mage(mage);
      const safe: Pt = [pal[0], pal[1] - away];
      k.pal(safe, { z: Math.sin(Math.PI * clamp01((t - save) / 0.4)) * 0.25 });
      const swing = save + 0.25;
      k.foe([blade[0] + thrust(t, swing) * 0.3, blade[1]]);
      sweep(k, blade, 0.5, 1.25, -1, 2, swing, TEAM.ink, 0.45);
      jet(
        k,
        [0.5, 3, 0.7],
        [0.5, pal[1] + 0.5 - away, 0.5],
        seg(t, 0.05, save, linear),
        windowed(t, 0, save + 0.55, 0.12),
        0.34,
      );
      spray(k, [0.5, pal[1] + 0.4], save, 1.4, 20);
      const u = seg(t, push, crash, easeIn) * -2;
      k.foe([runner[0] + u, runner[1]], { hits: [push, crash], height: 1 });
      jet(
        k,
        [0, 3.5, 0.7],
        [runner[0] + 0.5 + u, 3.5, 0.5],
        seg(t, push - 0.25, push, linear),
        windowed(t, push - 0.3, crash + 0.15, 0.1),
        0.34,
      );
      spray(k, [wall + 0.6, 3.5], crash, 1.8, 26, 41);
      shock(k, [wall + 0.6, 3.5], 1.4, crash, FOAM, 14);
      k.badges(safe, [{ icon: 'wave', at: save + 0.3, until: end }]);
      k.badges([runner[0] + u, runner[1]], [{ icon: 'hit', at: crash, until: end }]);
      k.tell(
        safe,
        save + 0.3,
        end,
        'wave',
        k.crit ? '20 футов' : '10 футов',
        'и удар врага приходится в пустоту',
        k.crit ? GOLD : color,
      );
      k.tell([-4.5, 3.5], crash, end, 'hit', '{1}', 'дробящий урон о стену');
    },
  };
}

function charm(): SpellScene {
  const mage: Pt = [-4.5, 2.5];
  const pal: Pt = [-0.5, 0.5];
  const foe: Pt = [2.5, 0.5];
  const hits = [1.5, 2.1, 3.7];
  const end = 5.2;
  const bonus = (k: Stage, n: number) => `+${k.crit ? n * 2 : n} урона`;
  return {
    color,
    board: 16,
    focus: [-0.6, 0.3],
    zoom: 1.25,
    length: end + 0.2,
    crit: true,
    poster: 1.55,
    shakes: [{ at: hits[2], power: 0.12 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: 1.1, label: 'Каждый ход: Концентрация', actions: 1 },
        { at: hits[2] - 0.3, label: 'Всплеск: Реакция', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      const swing = hits.reduce((v, at) => v + thrust(t, at), 0);
      k.pal([pal[0] + swing * 0.3, pal[1]]);
      k.foe(foe, { hits });
      tetherLight(k, mage, pal, color, windowed(t, 0.2, hits[2], 0.3));
      const held = seg(t, 0.1, 0.6) * (1 - seg(t, hits[2] + 0.1, hits[2] + 0.5));
      const hand: P3 = [pal[0] + 0.45 + swing * 0.3, pal[1] + 0.2, 0.5];
      sword(k, hand, 0.5 + swing * 0.7);
      // The ribbon coils along the blade and cracks like a whip on every blow.
      const reach = 0.95 + swing * 1.9;
      for (let j = 0; j < 3; j++) {
        const line = Array.from({ length: 18 }, (_, q): P3 => {
          const s = q / 17;
          const a = s * 8 - t * 9 + j * 2.1;
          const r = 0.17 * (1 - s * 0.5);
          return [
            hand[0] + s * reach,
            hand[1] + Math.cos(a) * r - 0.1,
            hand[2] + 0.1 + Math.sin(a) * r + (1 - swing) * s * 0.7,
          ];
        });
        beam(k, line, j ? color : FOAM, j ? 0.13 : 0.06, held);
      }
      k.lamp(...hand, color, held);
      const flow = arcPath([...mage, 0.9], hand, 0.8);
      const u = seg(t, 0, 0.5);
      if (u > 0 && u < 1)
        beam(
          k,
          Array.from({ length: 10 }, (_, j) => flow(Math.max(0, u - j * 0.04))),
          color,
          0.18,
          0.9,
        );
      hits.forEach((at, j) => {
        spray(k, foe, at, j === 2 ? 2.4 : 1, j === 2 ? 34 : 12, 51 + j);
        shock(k, foe, j === 2 ? 1.8 : 0.8, at, FOAM, j === 2 ? 18 : 7);
      });
      k.badges(
        foe,
        hits.map((at) => ({ icon: 'hit' as const, at, until: end })),
      );
      k.tell(pal, 0.6, hits[2], 'wave', '+5 футов', 'к досягаемости оружия');
      k.tell(foe, hits[0], hits[2], 'hit', bonus(k, 2), 'к каждому удару', k.crit ? GOLD : color);
      k.tell(
        foe,
        hits[2],
        end,
        'hit',
        bonus(k, 4),
        'к удару, в который ушла вся вода',
        k.crit ? GOLD : color,
      );
    },
  };
}

function stream(): SpellScene {
  const mage: Pt = [-2.5, 2.5];
  const foe: Pt = [1.5, -1.5];
  const hits = [0.35, 1.15, 1.95];
  const end = 3.8;
  return {
    color,
    board: 16,
    focus: [-0.3, 0.2],
    zoom: 1.3,
    length: end + 0.2,
    crit: true,
    poster: 0.4,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Действие 1', actions: 1 },
        { at: hits[1] - 0.35, label: 'Действие 2', actions: 1 },
        { at: hits[2] - 0.35, label: 'Действие 3', actions: 1 },
      ]);
      prelude(k, mage);
      // The target stands in a puddle: it is harder to dodge there.
      k.tint = (x, y) =>
        Math.hypot(x - foe[0], y - foe[1]) < 2.1
          ? ['#2f6fc4', 0.5 + Math.sin(x * 2 + y * 3 + t * 4) * 0.1]
          : null;
      k.mage(mage);
      k.foe(foe, { hits });
      hits.forEach((at, j) => {
        const side = (j - 1) * 0.25;
        jet(
          k,
          [mage[0] + 0.45 + side, mage[1] - 0.45 + side, 0.7],
          [foe[0] - 0.25, foe[1] + 0.25, 0.5],
          seg(t, at - 0.25, at, linear),
          windowed(t, at - 0.27, at + 0.3, 0.1),
          k.crit ? 0.32 : 0.2,
        );
        spray(k, foe, at, k.crit ? 1.9 : 1.2, k.crit ? 26 : 15, 61 + j);
        shock(k, foe, k.crit ? 1.3 : 0.8, at, FOAM, 8);
      });
      k.badges(
        foe,
        hits.map((at) => ({ icon: 'hit' as const, at, until: end })),
      );
      k.tell(foe, hits[0], end, 'hit', '{1}', 'дробящий урон за каждое попадание');
      k.tell(foe, hits[0] + 0.3, end, 'wave', '+2 к Попаданию', 'если цель стоит в воде');
    },
  };
}

function ebb(): SpellScene {
  const mage: Pt = [-2.5, 2.5];
  const foe: Pt = [2.5, -2.5];
  const volleys = [1.2, 3.2];
  const fly = 0.45;
  const end = 5;
  const home = (j: number, t: number): P3 => {
    const a = (j / 6) * Math.PI * 2 + t * 0.7;
    return [mage[0] + Math.cos(a) * 1.05, mage[1] + Math.sin(a) * 1.05, 0.95];
  };
  return {
    color,
    board: 18,
    focus: [-0.2, -0.1],
    zoom: 1.18,
    length: end + 0.2,
    crit: true,
    poster: 1.5,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Отлив', actions: 1 },
        { at: volleys[0] - 0.3, label: 'Всплеск', actions: 0 },
        { at: volleys[1] - 0.5, label: 'Через ход: Всплеск ещё раз', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      k.units(mage, 3, t > 0 && !k.crit ? 2 : 3, 'will', windowed(t, -1.3, 0.7, 0.25), { z: 1.5 });
      // Water steps back from the caster and returns to the same place.
      const out = Math.sin(Math.PI * seg(t, 0.05, 0.95, linear));
      halo(k, mage, 0.05, 1.2 + out * 1.6, color, windowed(t, 0, 1, 0.2), 0.1);
      halo(k, mage, 0.05, 1 + out * 1.1, FOAM, windowed(t, 0, 1, 0.2) * 0.7, 0.05);
      const hits: number[] = [];
      volleys.forEach((go, v) => {
        for (let j = 0; j < 6; j++) {
          const from = go + j * 0.08;
          const hit = from + fly;
          hits.push(hit);
          const a = home(j, from);
          const b: P3 = [foe[0] - 0.2, foe[1] + 0.2, 0.45];
          const path = arcPath(a, b, 0.5, (j - 2.5) * 0.18);
          const u = clamp01((t - from) / fly);
          if (u > 0 && u < 1) {
            shard(k, path(u), path(Math.min(1, u + 0.03)), 0.6, '#5fb4ff');
            beam(k, [path(Math.max(0, u - 0.15)), path(u)], color, 0.1, 0.8);
          }
          shock(k, foe, 0.7, hit, FOAM, 5);
          // After the first volley the same needles are still in place.
          const here = v === 0 ? 1 : 1 - clamp01((t - from) / 0.08);
          const mine = v === 1 ? t >= volleys[0] + 0.9 : t < volleys[0] + 0.9;
          if (!mine) continue;
          const p = home(j, t);
          const spent = v === 0 ? clamp01((t - from) / 0.08) : 0;
          const up: P3 = [p[0], p[1], p[2] + 1];
          shard(k, p, up, 0.5, spent ? FOAM : '#5fb4ff', here * (1 - spent * 0.55));
          if (spent) halo(k, [p[0], p[1]], 0.8, 0.22, FOAM, 0.5, 0.03);
        }
      });
      k.foe(foe, { hits });
      k.badges(
        foe,
        volleys.map((at) => ({ icon: 'hit' as const, at: at + fly, until: end })),
      );
      k.units(mage, 6, t < volleys[1] ? 6 : 0, 'ammo', windowed(t, 0.9, volleys[1] + 0.5, 0.25));
      k.tell(mage, volleys[0] + 0.3, end, 'wave', 'Иглы остались', 'Концентрация не прервана');
      k.tell(foe, volleys[1] + fly, end, 'hit', 'Второй залп', 'теми же шестью иглами');
      if (k.crit) k.tell(mage, 0.2, end, 'gear', 'Воля цела', 'Отлив её не потратил', GOLD);
    },
  };
}

function tide(): SpellScene {
  const mage: Pt = [-1.5, 1.5];
  const ball: P3 = [0.7, -0.2, 1.3];
  const surge = 0.9;
  const end = 3.8;
  return {
    color,
    board: 14,
    focus: [-0.3, 0.1],
    zoom: 1.5,
    length: end + 0.2,
    crit: true,
    borrows: 'водяная-сфера',
    poster: 1.1,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      // Water rises around the caster and stands a little above the board.
      const flood = windowed(t, 0, surge + 1.2, 0.5);
      k.lift = (x, y) => {
        const d = Math.hypot(x - mage[0], y - mage[1]);
        return d < 4 ? flood * 0.22 * (1 + Math.sin(d * 2 - t * 6)) * (1 - d / 5) : 0;
      };
      k.tint = (x, y) => {
        const d = Math.hypot(x - mage[0], y - mage[1]);
        return d < 4 * seg(t, 0, 0.6) ? [color, flood * 0.6 * (1 - d / 6)] : null;
      };
      k.mage(mage);
      tetherLight(k, mage, [ball[0], ball[1]], color, windowed(t, -1.6, end + 1, 0.3));
      const more = seg(t, surge - 0.3, surge + 0.3, easeOut);
      const size = 0.34 + more * (k.crit ? 0.34 : 0.18);
      const bob = Math.sin(t * 2) * 0.05;
      sphere(k, [ball[0], ball[1], ball[2] + bob], size, 1);
      for (let j = 0; j < 4; j++) {
        // Four streams climb from the flood into the sphere.
        const a = (j / 4) * Math.PI * 2 + 0.4;
        const line = Array.from({ length: 16 }, (_, q): P3 => {
          const s = (q / 15) * seg(t, 0.15, surge, linear);
          const r = (1 - s) * 2.1;
          const b = a + s * 3 + t * 1.5;
          return [ball[0] + Math.cos(b) * r, ball[1] + Math.sin(b) * r, s * ball[2]];
        });
        beam(k, line, j % 2 ? FOAM : color, 0.16, windowed(t, 0.1, surge + 0.5, 0.25));
      }
      shock(k, [ball[0], ball[1]], 1.3, surge, FOAM, 14);
      k.tell(
        [ball[0], ball[1]],
        surge,
        end,
        'gear',
        k.crit ? '{b1} → {b3}' : '{b1} → {b2}',
        k.crit ? 'будто прошло два хода' : 'будто прошёл ещё один ход',
        k.crit ? GOLD : color,
      );
      k.tell(mage, surge + 0.4, end, 'gear', '1 Воля', 'может заменить одно Действие', TEAM.will);
    },
  };
}

function waterForm(): SpellScene {
  const mage: Pt = [-1.5, 1.5];
  const foe: Pt = [3.5, -3.5];
  const hit = 0.45;
  const run = 1.6;
  const end = 4.2;
  return {
    color,
    board: 20,
    focus: [-0.4, 0],
    zoom: 1.05,
    lead: 2.1,
    length: end + 0.2,
    crit: true,
    poster: 0.5,
    draw(k, t) {
      k.introUntil = -0.9;
      k.steps([
        { at: -9, label: 'Атака огнём', actions: 0 },
        { at: 0, label: 'Реакция', actions: 0 },
        { at: run - 0.3, label: 'Свой ход', actions: 1 },
      ]);
      const wet = (x: number, y: number) => y > -1 && x + y < 5;
      k.tint = (x, y) =>
        wet(x, y) ? ['#2f6fc4', 0.5 + Math.sin(x * 2 + y * 3 + t * 4) * 0.1] : null;
      // Twelve cells in the time of six.
      const u = seg(t, run, run + 1);
      const at: Pt = [mage[0] - u * 6, mage[1] + u * 4];
      const form = windowed(t, 0, end + 1, 0.2);
      if (u > 0 && u < 1)
        for (let j = 1; j < 6; j++) {
          const back = Math.max(0, u - j * 0.05);
          k.cube([mage[0] - back * 6, mage[1] + back * 4], color, '', {
            alpha: 0.4 - j * 0.06,
            name: '',
          });
        }
      k.mage(at, { hits: [hit], tint: [color, form * 0.72], alpha: 1 - form * 0.2 });
      k.units(mage, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.4, 0.35, 0.2));
      embers(k, [...at, 0.1], 0.5, FOAM, form, 12);
      glow(k, [...at, 0.45], 1.1, color, form * 0.5);
      k.foe(foe);
      shot(k, arcPath([...foe, 0.7], [...mage, 0.5], 0.5), hit - 1.1, hit, 0.36, FIRE);
      puffs(k, mage, 1.5, '#e6edf2', decay(t, hit, 1.5), 28, 71, 1.5);
      spray(k, mage, hit, 1.3, 18, 72);
      for (let j = 0; j < 4; j++) {
        const s = run + 0.15 + j * 0.22;
        const v = seg(s, run, run + 1);
        shock(k, [mage[0] - v * 6, mage[1] + v * 4], 0.8, s, FOAM, 6);
      }
      k.badges(at, [{ icon: 'shield', at: 0.1, until: end }], 0.35);
      k.tell(
        mage,
        0.1,
        end,
        'shield',
        `Сопротивление огню (${k.crit ? 20 : 10})`,
        k.crit ? 'против первого удара' : 'на 1 раунд',
        k.crit ? GOLD : color,
      );
      k.tell(at, run + 0.2, end, 'speed', 'Шаг x2', 'по воде');
    },
  };
}

function ward(): SpellScene {
  const mage: Pt = [-5.5, 4.5];
  const pal: Pt = [2.5, -1.5];
  const foe: Pt = [3.5, -1.5];
  const land = 0.9;
  const hit = 2.4;
  const end = 4.4;
  return {
    color,
    board: 24,
    focus: [-1.6, 0.9],
    zoom: 0.95,
    camera: [{ at: land, focus: [1.6, -1.3], zoom: 1.45 }],
    length: end + 0.2,
    crit: true,
    poster: 1.5,
    draw(k, t) {
      k.introUntil = 0;
      const given = k.crit ? 2 : 1;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: hit - 0.5, label: 'Удар врага', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      k.units(mage, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.3, 0.5, 0.25));
      const path = arcPath([...mage, 1], [...pal, 0.5], 2.2);
      const u = seg(t, 0, land);
      if (u > 0 && u < 1) {
        beam(
          k,
          Array.from({ length: 12 }, (_, j) => path(Math.max(0, u - j * 0.02))),
          color,
          0.14,
          0.8,
        );
        orb(k, path(u), 0.17, color);
        k.lamp(...path(u), color, 0.6);
      }
      k.pal(pal, { hits: [hit] });
      k.foe([foe[0] - thrust(t, hit) * 0.3, foe[1]]);
      sweep(k, foe, 0.5, 1.2, 2, 2.2, hit - 0.1, TEAM.ink, 0.4);
      shock(k, pal, 1, land, FOAM, 12);
      const on = seg(t, land, land + 0.3) * (k.crit ? 1 : 1 - seg(t, hit, hit + 0.3));
      // The sign on the chest: a drop inside a slowly turning ring.
      const chest: P3 = [pal[0] + 0.1, pal[1] + 0.45, 0.45];
      orb(k, chest, 0.13, color, on);
      for (let j = 0; j < 2; j++)
        halo(k, pal, 0.2 + j * 0.45, 0.72 + Math.sin(t * 3 + j) * 0.04, j ? FOAM : color, on, 0.05);
      glow(k, [...pal, 0.5], 1.2, color, on * 0.45);
      spray(k, pal, hit, 1.5, 22, 81);
      const left = t < land ? 0 : t < hit ? given : given - 1;
      k.units(pal, given, left, 'guard', windowed(t, land, end, 0.25));
      k.tell(pal, land, end, 'shield', `+${given} Защита`, 'на 10 раундов', k.crit ? GOLD : color);
      k.tell(pal, hit + 0.1, end, 'shield', 'Повреждение −1', 'Защита потрачена на удар');
    },
  };
}

export const tideScenes: Record<string, () => SpellScene> = {
  'водяная-сфера': waterSphere,
  туман: mist,
  ливень: downpour,
  'водяной-толчок': jolt,
  'водяное-зачарование': charm,
  'водяной-поток': stream,
  отлив: ebb,
  прилив: tide,
  'водяной-облик': waterForm,
  'водяной-оберег': ward,
};
