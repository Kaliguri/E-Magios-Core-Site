import {
  arcPath,
  beam,
  bubbles,
  dart,
  decay,
  embers,
  glow,
  halo,
  orb,
  pool,
  prelude,
  ripple,
  rune,
  sea,
  shard,
  shock,
  sweep,
  tetherLight,
} from '../fx';
import { tree } from '../props';
import { TEAM, type P3, type Pt } from '../stage';
import { clamp01, easeOut, hash, lerp, seg, thrust, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Water: everything that is not a wave; waves live in water.ts. */

const color = '#4f9bff';
const FOAM = '#d6ecff';
const GOLD = '#f2c14e';
const linear = (u: number) => u;

function waterCage(): SpellScene {
  const mage: Pt = [-3.5, 3.5];
  const foe: Pt = [2.5, -1.5];
  const closed = 0.95;
  const rounds = [1.9, 3, 4.1];
  const choke = rounds[2] + 0.45;
  const end = 6;
  return {
    color,
    board: 18,
    focus: [-0.4, 0.1],
    zoom: 1.1,
    camera: [{ at: 1.3, focus: [1.3, -2.1], zoom: 1.35 }],
    length: end + 0.2,
    crit: true,
    poster: 1.7,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        ...rounds.map((at, j) => ({ at, label: `Раунд ${j + 1}`, actions: 0 })),
      ]);
      prelude(k, mage);
      k.mage(mage);
      k.units(mage, 3, t > -0.35 ? 2 : 3, 'will', windowed(t, -1.4, 0.5, 0.25));
      k.spot(foe, windowed(t, -0.5, end + 1, 0.3));
      const form = seg(t, closed - 0.2, closed + 0.15, easeOut);
      const drown = seg(t, choke - 0.2, choke + 0.3);
      const fight = Math.sin(t * 11) * 0.07 * windowed(t, 1.2, choke, 0.4);
      k.foe(foe, {
        hits: [closed, choke],
        z: form * (0.24 + Math.sin(t * 2.2) * 0.06),
        dx: fight,
        tint: [drown ? '#27406e' : color, form * (0.22 + drown * 0.4)],
      });
      k.lamp(...foe, 0.5, color, form * 0.9);
      // Pillars of water rise from four corners and close over the target.
      const corners: Pt[] = [
        [-0.75, -0.75],
        [0.75, -0.75],
        [0.75, 0.75],
        [-0.75, 0.75],
      ];
      corners.forEach(([dx, dy], j) => {
        const h = seg(t, j * 0.06, 0.6 + j * 0.06, easeOut) * 1.9 + Math.sin(t * 9 + j) * 0.05;
        k.box(foe[0] + dx, foe[1] + dy, 0, 0.42, t > 0 ? h : 0, color, {
          alpha: (1 - form) * 0.9,
          depth: dx + dy > 0 ? 0.4 : -0.4,
        });
        shock(k, [foe[0] + dx, foe[1] + dy], 0.5, j * 0.06, FOAM, 5);
      });
      pool(k, foe, 1.7, 1.7, 1.75, form);
      if (k.crit) k.glass(...foe, 0, 2, 2, GOLD, form * 0.7);
      bubbles(k, foe, 1.7, form * (1 - drown), 1);
      bubbles(k, [foe[0] + 0.15, foe[1] - 0.15], 1.7, form * (1 - drown), 2);
      shock(k, foe, 1.7, closed, FOAM, 16);
      k.say(foe, 'Буль-буль…', 1.5, 2.8, '#e2604f');
      k.badges(
        foe,
        [
          { icon: 'lock', at: closed + 0.1, until: end },
          { icon: 'voice', at: closed + 0.2, until: end },
          { icon: 'hit', at: choke, until: end, color: '#e2604f' },
        ],
        0.95,
      );
      k.tell(foe, closed + 0.1, end, 'lock', 'Обездвиженность', 'и Немота: голос не слышен');
      if (k.crit) k.tell(foe, closed + 0.4, end, 'lock', '−2', 'к Спасброску против Клетки', GOLD);
      k.tell(foe, choke, end, 'hit', '{1} за ход', 'удушье, начиная с 3-го раунда', '#e2604f');
    },
  };
}

function waterNeedles(): SpellScene {
  const mage: Pt = [-2.5, 3.5];
  const foes: Pt[] = [
    [2.5, -4.5],
    [3.5, -0.5],
  ];
  const turns = [0.1, 1.2, 2.3];
  const go = 3.5;
  const end = 5.4;
  const home = (j: number, t: number): P3 => {
    const a = (j / 6) * Math.PI * 2 + t * 0.7;
    return [
      mage[0] + Math.cos(a) * 1.05,
      mage[1] + Math.sin(a) * 1.05,
      0.9 + Math.sin(t * 2.4 + j) * 0.05,
    ];
  };
  const launch = (j: number) => go + j * 0.09;
  const hit = (j: number) => launch(j) + 0.42;
  return {
    color: '#5fb4ff',
    board: 20,
    focus: [-0.1, -0.6],
    zoom: 1.05,
    length: end + 0.2,
    crit: true,
    poster: go + 0.42,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: turns[1] - 0.2, label: 'Концентрация', actions: 1 },
        { at: turns[2] - 0.2, label: 'Концентрация', actions: 1 },
        { at: go - 0.2, label: 'Всплеск', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      const kept = turns.filter((at) => t >= at + 0.45).length * 2;
      k.units(mage, 6, t < go ? kept : 0, 'ammo', windowed(t, 0.1, go + 0.4, 0.25), { z: 0.55 });
      foes.forEach((p, e) => {
        const mine = [0, 1, 2].map((j) => hit(j * 2 + e));
        k.foe(p, { hits: mine });
        k.badges(
          p,
          mine.map((at) => ({ icon: 'hit' as const, at, until: end })),
        );
      });
      const size = k.crit ? 0.8 : 0.58;
      for (let j = 0; j < 6; j++) {
        const born = turns[Math.floor(j / 2)];
        const goal: P3 = [...foes[j % 2], 0.4];
        const u = clamp01((t - born) / 0.5);
        // Drops leave the air and press together into a needle.
        if (u > 0 && u < 1)
          for (let d = 0; d < 9; d++) {
            const a = hash(80 + j, d) * 7;
            const q = home(j, t);
            const far = (1 - u) * 1.4;
            orb(
              k,
              [q[0] + Math.cos(a) * far, q[1] + Math.sin(a) * far, q[2] + far * 0.3],
              0.07,
              color,
              u,
            );
          }
        if (t < launch(j)) {
          const show = seg(t, born + 0.3, born + 0.55, easeOut);
          const from = home(j, t);
          const aimed = seg(t, go - 0.5, go - 0.1);
          const up: P3 = [
            lerp(from[0], goal[0], aimed),
            lerp(from[1], goal[1], aimed),
            lerp(from[2] + 2, goal[2], aimed),
          ];
          shard(k, from, up, size * 0.85 * show, '#5fb4ff', show);
          k.lamp(...from, color, show * 0.25);
        }
        dart(
          k,
          arcPath(home(j, launch(j)), goal, 0.5, (j - 2.5) * 0.2),
          launch(j),
          hit(j),
          size,
          '#5fb4ff',
        );
        shock(k, foes[j % 2], k.crit ? 1.1 : 0.7, hit(j), FOAM, k.crit ? 9 : 6);
      }
      k.tell(mage, turns[0] + 0.4, go, 'gear', '+2 иглы за ход', 'хранится не больше 6');
      k.tell(foes[0], hit(0), end, 'hit', '{1}', 'колющий урон за каждую иглу');
    },
  };
}

function waterShield(): SpellScene {
  const mage: Pt = [-3.5, 3.5];
  const pal: Pt = [0.5, -0.5];
  const near: { from: Pt; way: Pt }[] = [
    { from: [1.5, -0.5], way: [1, 0] },
    { from: [0.5, -1.5], way: [0, -1] },
  ];
  const on = 0.4;
  /** The burst throws 20 feet away. */
  const SPLASH = 4;
  const blow = 1.9;
  const burst = 3.4;
  const end = 5.2;
  return {
    color,
    board: 26,
    focus: [-1, 0.3],
    zoom: 1,
    camera: [
      { at: 0.9, focus: [0.1, -1], zoom: 1.35 },
      { at: burst - 0.4, focus: [0.4, -1], zoom: 0.92 },
    ],
    length: end + 0.2,
    crit: true,
    poster: burst + 0.28,
    shakes: [{ at: burst, power: 0.14 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1.3, label: 'Каждый ход: Концентрация', actions: 1 },
        { at: burst - 0.2, label: 'Всплеск', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      k.pal(pal);
      const live = seg(t, 0, on) * (1 - seg(t, burst, burst + 0.3));
      tetherLight(k, mage, pal, color, windowed(t, 0, burst, 0.3));
      // A stream winds around the ally in a rising spiral.
      const kick = decay(t, blow, 0.5);
      const coils = k.crit ? 4 : 3;
      for (let j = 0; j < coils; j++) {
        const line = Array.from({ length: 26 }, (_, q): P3 => {
          const s = q / 25;
          const a = t * 4.2 + (j / coils) * Math.PI * 2 + s * 3.6;
          const r = 0.82 - s * 0.12 + kick * 0.15;
          return [pal[0] + Math.cos(a) * r, pal[1] + Math.sin(a) * r, 0.05 + s * 1.15];
        });
        beam(k, line, j === 3 ? GOLD : color, 0.2, live * 0.9);
        beam(k, line, FOAM, 0.05, live);
      }
      embers(k, [...pal, 0.2], 0.8, FOAM, live, 14);
      k.lamp(...pal, 0.5, color, live * (0.9 + kick));
      const splash = ripple(t, pal, 5, burst, 0.9);
      k.lift = splash;
      k.tint = (x, y) => {
        const d = Math.hypot(x - pal[0], y - pal[1]);
        const front = seg(t, burst, burst + 0.5, easeOut) * SPLASH;
        const u = decay(t, burst, 1.6);
        return u > 0 && d < front ? [color, 0.6 * u * (0.4 + (0.6 * d) / SPLASH)] : null;
      };
      if (t > burst)
        for (let j = 0; j < 36; j++) {
          const a = hash(j, 91) * Math.PI * 2;
          const s = clamp01((t - burst) / (0.6 + hash(j, 92) * 0.3));
          if (s >= 1) continue;
          const d = 0.6 + s * (1.4 + hash(j, 93) * 2.6);
          const at = (q: number): P3 => [
            pal[0] + Math.cos(a) * d * q,
            pal[1] + Math.sin(a) * d * q,
            Math.sin(Math.PI * s) * (1 + hash(j, 94)) + 0.15,
          ];
          beam(k, [at(0.86), at(1)], j % 3 ? color : FOAM, 0.16, 1 - s);
        }
      near.forEach(({ from, way }, j) => {
        const hop = thrust(t, blow + j * 0.12, 0.14, 0.08, 0.35);
        const fly = seg(t, burst + 0.03, burst + 0.6, easeOut);
        const at: Pt = [
          from[0] + way[0] * (fly * SPLASH - hop * 0.2),
          from[1] + way[1] * (fly * SPLASH - hop * 0.2),
        ];
        k.foe(at, { hits: [burst], z: Math.sin(Math.PI * fly) * 0.9 });
        sweep(k, from, 0.5, 1.15, j ? 0.9 : 2.4, 1.6, blow + j * 0.12 - 0.08, TEAM.ink, 0.4);
        shock(k, [pal[0] + way[0] * 0.5, pal[1] + way[1] * 0.5], 0.6, blow + j * 0.12, FOAM, 9);
        k.badges(at, [{ icon: 'wave', at: burst + 0.3, until: end }]);
      });
      shock(k, pal, 5, burst, FOAM, 30);
      k.badges(pal, [{ icon: 'shield', at: on, until: burst }], 0.5);
      k.tell(pal, on, burst, 'shield', 'Стойкость +2', 'пока Щит поддерживают');
      if (k.crit) k.tell(pal, on + 0.3, burst, 'shield', 'ещё +2', 'против первого удара', GOLD);
      k.tell(pal, burst + 0.2, end, 'wave', 'Отбрасывание', 'на 20 футов от цели');
      k.tell(pal, burst + 0.6, end, 'gear', 'При Провале', 'только на 10 футов', '#8d96a3');
    },
  };
}

function underwater(): SpellScene {
  const mage: Pt = [-4.5, 0.5];
  const pals: Pt[] = [
    [-5.5, -1.5],
    [-5.5, 2.5],
    [-3.5, 2.5],
  ];
  const lake: Pt = [2, 0.5];
  const wide = 7;
  const level = 2.4;
  const go = 1.1;
  const end = 5;
  const chest: Pt = [4.5, -1.5];
  return {
    color,
    board: 18,
    focus: [-1.2, -0.2],
    zoom: 0.98,
    camera: [{ at: go + 0.3, focus: [0.9, -0.4], zoom: 1 }],
    length: end + 0.2,
    single: true,
    poster: 3.3,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: go - 0.1, label: '20 минут под водой', actions: 0 },
      ]);
      prelude(k, mage);
      pool(k, lake, wide, wide, level, 1);
      const walk = seg(t, go, go + 2.4, linear);
      const all = [mage, ...pals];
      const goals: Pt[] = [
        [2.5, 0.5],
        [3.4, -1.6],
        [0.5, 2.5],
        [3.5, 2.5],
      ];
      all.forEach((from, j) => {
        const u = seg(t, go + j * 0.12, go + 2.2 + j * 0.12);
        const at: Pt = [lerp(from[0], goals[j][0], u), lerp(from[1], goals[j][1], u)];
        const inside = clamp01((at[0] - (lake[0] - wide / 2)) / 0.8);
        const z =
          walk < 1 ? Math.abs(Math.sin(t * 6 + j)) * 0.1 : Math.sin(t * 1.6 + j) * 0.05 + 0.05;
        if (j) k.pal(at, { z });
        else k.mage(at, { z });
        // Cool strength flows into the lungs of everybody first.
        const blessed = 0.15 + j * 0.13;
        if (j)
          beam(
            k,
            Array.from({ length: 12 }, (_, q) =>
              arcPath(
                [...mage, 0.9],
                [...from, 0.6],
                0.8,
              )((q / 11) * seg(t, blessed - 0.1, blessed + 0.3)),
            ),
            color,
            0.09,
            windowed(t, blessed - 0.1, blessed + 0.7, 0.2),
          );
        glow(k, [...at, 0.45], 0.8, '#8cd4ff', seg(t, blessed + 0.2, blessed + 0.5) * 0.55);
        halo(k, at, 0.05, 0.62, '#8cd4ff', windowed(t, blessed + 0.2, go + 0.8, 0.2), 0.05);
        bubbles(k, at, level, inside, j);
      });
      k.box(...chest, 0, 0.8, 0.55, '#9b7445');
      glow(k, [...chest, 0.6], 0.8, GOLD, 0.35);
      for (let j = 0; j < 9; j++) {
        // Weeds on the bottom.
        const x = lake[0] + (hash(j, 95) - 0.5) * 7;
        const y = lake[1] + (hash(j, 96) - 0.5) * 7;
        const line = Array.from(
          { length: 6 },
          (_, q): P3 => [x + Math.sin(t * 1.5 + q * 0.6 + j) * 0.05 * q, y, q * 0.2],
        );
        beam(k, line, '#3f9d78', 0.07, 0.9, x + y, false);
      }
      k.lamp(...lake, 1.5, color, 1);
      k.tell(mage, 0.6, end, 'wave', 'Дыхание под водой', 'одному существу на 20 минут');
      k.tell(mage, 0.9, end, 'gear', '1 Воля', 'за ещё одно существо или за область', TEAM.will);
      k.tell(mage, go + 1.4, end, 'off', 'Не защищает', 'от холода и давления глубины', '#8d96a3');
    },
  };
}

function greatUnderwater(): SpellScene {
  const mage: Pt = [0.5, 0.5];
  // Nineteen companions and the caster: twenty in total.
  const crowd = Array.from({ length: 19 }, (_, j): Pt => {
    const ring = j < 7 ? 0 : 1;
    const a = ring ? ((j - 7) / 12) * Math.PI * 2 + 0.26 : (j / 7) * Math.PI * 2;
    const r = ring ? 5 : 2.8;
    return [mage[0] + Math.cos(a) * r, mage[1] + Math.sin(a) * r];
  });
  const flood = 1.4;
  const full = 3.1;
  const end = 5.4;
  const size = 12;
  return {
    color,
    board: 26,
    focus: [-0.8, -0.8],
    zoom: 0.7,
    length: end + 0.2,
    single: true,
    poster: 3.6,
    draw(k, t) {
      k.introUntil = 0.2;
      k.steps([
        { at: -9, label: 'Ритуал', actions: 0 },
        { at: flood, label: '8 часов под водой', actions: 0 },
      ]);
      prelude(k, mage);
      const level = seg(t, flood, full) * 3.2;
      const chant = windowed(t, -1.4, flood + 0.6, 0.4);
      rune(k, [...mage, 0.03], 1.9, t, color, chant);
      halo(k, mage, 0.04, 3.9, color, chant, 0.08);
      halo(k, mage, 0.04, 6, color, chant, 0.08);
      const floating = seg(level, 0.8, 1.6);
      k.mage(mage, { z: floating * (0.15 + Math.sin(t * 1.6) * 0.06) });
      crowd.forEach((p, j) => {
        const blessed = 0.1 + j * 0.045;
        // Salty scales flash on the skin when the blessing comes.
        const lit = seg(t, blessed, blessed + 0.25);
        k.pal(p, {
          z: floating * (0.15 + Math.sin(t * 1.6 + j) * 0.08),
          tint: ['#9fe0ff', windowed(t, blessed, flood + 0.8, 0.25) * 0.55],
        });
        glow(k, [...p, 0.5], 0.8, '#8cd4ff', lit * 0.4);
        shock(k, p, 0.8, blessed, '#8cd4ff', 4);
        if (j % 2 === 0) bubbles(k, p, level, floating, j);
      });
      bubbles(k, mage, level, floating, 30);
      pool(k, mage, size, size, level, seg(t, flood, flood + 0.2));
      k.lamp(...mage, 1.5, color, chant * 1.2 + floating);
      k.tell(mage, 0.6, end, 'wave', 'До 20 существ', 'дышат под водой 8 часов');
      k.tell(mage, full, end, 'off', 'Не защищает', 'от холода и давления глубины', '#8d96a3');
    },
  };
}

function callWater(): SpellScene {
  const mage: Pt = [-1.7, 1.7];
  const tub: Pt = [0.8, -0.8];
  const pals: [Pt, Pt][] = [
    [
      [3.5, 0.5],
      [2.9, 0.2],
    ],
    [
      [0.5, -3.5],
      [0.7, -2.3],
    ],
  ];
  const pour = 1.1;
  const full = 3;
  const end = 4.8;
  return {
    color,
    board: 14,
    focus: [0, -0.6],
    zoom: 1.5,
    length: end + 0.2,
    single: true,
    poster: 2.2,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: '1 минута концентрации', actions: 0 },
        { at: full, label: 'Обычная вода', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      // Drops leave the air of the whole area and gather over the barrel.
      const cloud: P3 = [tub[0], tub[1], 2.75];
      const big = seg(t, -0.3, pour) * (1 - seg(t, pour + 0.8, full));
      for (let j = 0; j < 40; j++) {
        const u = (t * 0.8 + hash(j, 101)) % 1;
        if (t < -0.3) continue;
        const a = hash(j, 102) * 7;
        const r = (1.6 + hash(j, 103) * 2.6) * (1 - (u < 0 ? u + 1 : u));
        const v = u < 0 ? u + 1 : u;
        orb(
          k,
          [cloud[0] + Math.cos(a) * r, cloud[1] + Math.sin(a) * r, lerp(0.3, cloud[2], v)],
          0.055,
          color,
          v * windowed(t, -0.3, full - 0.7, 0.4),
        );
      }
      orb(k, cloud, 0.62 * big, color);
      k.lamp(...cloud, color, big * 1.2);
      const level = seg(t, pour + 0.15, full, linear) * 1.25;
      const stream = windowed(t, pour, full, 0.15);
      if (stream > 0)
        for (const dx of [-0.1, 0, 0.1])
          beam(
            k,
            Array.from(
              { length: 9 },
              (_, j): P3 => [
                tub[0] + dx + Math.sin(t * 14 + j) * 0.03,
                tub[1] - dx,
                lerp(cloud[2] - 0.3, level, j / 8),
              ],
            ),
            dx ? color : FOAM,
            0.14,
            stream,
            tub[0] + tub[1] + 0.65,
          );
      // The barrel is cut open, so the level is seen between the staves.
      k.box(tub[0], tub[1], 0, 1.5, Math.max(0.02, level), color, { alpha: 0.85 });
      const r = 0.8;
      const wood = '#9b7445';
      for (let j = 0; j < 4; j++) {
        const s = -r + (j * r * 2) / 4;
        for (const [dx, dy, depth] of [
          [s, r, 0.75],
          [r, -s, 0.75],
          [-s, -r, -1.7],
          [-r, s, -1.7],
        ])
          k.box(tub[0] + dx, tub[1] + dy, 0, 0.29, 1.45, wood, { depth });
      }
      for (const z of [0.3, 1.1])
        beam(
          k,
          [
            [tub[0] - r, tub[1] + r + 0.09, z],
            [tub[0] + r + 0.09, tub[1] + r + 0.09, z],
            [tub[0] + r + 0.09, tub[1] - r, z],
          ],
          '#59616d',
          0.09,
          1,
          tub[0] + tub[1] + 2.6,
          false,
        );
      embers(k, [tub[0], tub[1], level], 0.6, FOAM, stream, 14);
      shock(k, tub, 1.5, full, FOAM, 16);
      pals.forEach(([from, to], j) => {
        const u = seg(t, full + 0.1 + j * 0.15, full + 0.9 + j * 0.15);
        const at: Pt = [lerp(from[0], to[0], u), lerp(from[1], to[1], u)];
        k.pal(at);
        k.box(at[0] - 0.35, at[1] + 0.4, 0.4, 0.22, 0.26, u >= 1 ? color : '#c9b48a', {
          depth: 0.6,
        });
      });
      k.say(pals[0][1], 'Вкусная!', full + 1, end, TEAM.pal);
      k.tell(tub, pour, end, 'wave', 'Большая бочка', 'чистой питьевой воды');
      k.tell(tub, full + 0.2, end, 'gear', 'Хранится', 'можно переливать и расходовать');
    },
  };
}

function greatWaterWalk(): SpellScene {
  const mage: Pt = [-7.5, 0.5];
  // Nineteen companions and the caster: twenty in total.
  const crowd = Array.from(
    { length: 19 },
    (_, j): Pt => [-9.5 + (j % 4) * 1.4 - (j % 2) * 0.3, -3 + Math.floor(j / 4) * 1.75],
  );
  const go = 1.7;
  const end = 5.6;
  const shore = -4;
  const lake = (x: number) => x > shore && x < 12;
  return {
    color,
    board: 32,
    focus: [-6, -0.4],
    zoom: 0.8,
    camera: [{ at: go + 0.3, focus: [0.5, -0.4], zoom: 0.78 }],
    length: end + 0.2,
    single: true,
    poster: 3.6,
    draw(k, t) {
      k.introUntil = 0.2;
      k.steps([
        { at: -9, label: 'Ритуал', actions: 0 },
        { at: go - 0.1, label: '8 часов на поверхности', actions: 0 },
      ]);
      prelude(k, mage);
      const chant = windowed(t, -1.4, go + 0.5, 0.4);
      rune(k, [...mage, 0.03], 1.9, t, color, chant);
      halo(k, mage, 0.04, 5, color, chant, 0.08);
      const spots = [mage, ...crowd].map((from, j): Pt => {
        const u = seg(t, go + (j % 5) * 0.06, end + (j % 5) * 0.06, linear);
        return [from[0] + u * 14, from[1]];
      });
      // The ritual calms the lake; tiles sink a little under every step.
      const calm = seg(t, 0, go);
      k.column = (x, y) => {
        if (!lake(x)) return null;
        const step = spots.some((p) => Math.hypot(p[0] - x, p[1] - y) < 0.75);
        return step ? { h: 0.24, color: '#a8dcff' } : sea(t, x, y, 0.3 - calm * 0.12);
      };
      k.tint = (x) => (x <= shore && x > shore - 2 ? ['#8d7a58', 0.4] : null);
      spots.forEach((p, j) => {
        const blessed = 0.1 + j * 0.045;
        const wet = lake(p[0]) ? 1 : 0;
        const step = Math.abs(Math.sin(t * 7 + j)) * windowed(t, go, end, 0.2);
        const z = wet * 0.26 + step * 0.12;
        if (j) k.pal(p, { z, tint: ['#9fe0ff', windowed(t, blessed, go + 0.4, 0.25) * 0.5] });
        else k.mage(p, { z });
        shock(k, p, 0.8, blessed, color, 4);
        if (wet) {
          const beat = (t * 2.2 + j * 0.3) % 1;
          halo(k, [p[0] - beat * 0.6, p[1]], 0.36, 0.4 + beat * 0.6, FOAM, (1 - beat) * 0.7, 0.05);
        }
      });
      k.lamp(...mage, 1.5, color, chant * 1.2);
      k.lamp(3, 0.5, 1, color, 0.8);
      k.tell([3, 0.5], 0.6, end, 'wave', 'До 20 существ', 'ходят по воде 8 часов');
      k.tell([3, 0.5], go + 1.4, end, 'off', 'Не защищает', 'от шторма и высоких волн', '#8d96a3');
    },
  };
}

function waterWalk(): SpellScene {
  const mage: Pt = [-6.5, 0.5];
  const pals: Pt[] = [
    [-7.5, -1.5],
    [-7.5, 2.5],
    [-5.5, 2.5],
    [-5.5, -1.5],
  ];
  const foe: Pt = [-9.5, 0.5];
  const go = 1.1;
  const end = 5;
  const river = (x: number) => Math.abs(x) < 4;
  return {
    color,
    board: 28,
    focus: [-3.4, -0.4],
    zoom: 0.92,
    camera: [{ at: go + 0.4, focus: [-0.4, -0.4], zoom: 0.92 }],
    length: end + 0.2,
    single: true,
    poster: 2.6,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: go - 0.1, label: '1 час на поверхности', actions: 0 },
      ]);
      prelude(k, mage);
      const spots = [mage, ...pals].map((from, j): Pt => {
        const u = seg(t, go + j * 0.03, go + 3 + j * 0.03, linear);
        return [from[0] + u * 11.5, from[1]];
      });
      // Tiles of the river sink a little under every step.
      k.column = (x, y) => {
        if (!river(x)) return null;
        const wave = sea(t, x, y, 0.3);
        const step = spots.some((p) => Math.hypot(p[0] - x, p[1] - y) < 0.75);
        return step ? { h: 0.24, color: '#a8dcff' } : wave;
      };
      k.tint = (x) => (Math.abs(x) >= 4 && Math.abs(x) < 6 ? ['#8d7a58', 0.4] : null);
      spots.forEach((p, j) => {
        const blessed = 0.15 + j * 0.1;
        const wet = river(p[0]) ? 1 : 0;
        const step = Math.abs(Math.sin(t * 7 + j));
        const moving = windowed(t, go, go + 3.4, 0.2);
        const z = wet * 0.26 + step * 0.13 * moving;
        if (j) k.pal(p, { z });
        else k.mage(p, { z });
        halo(k, p, 0.05 + wet * 0.26, 0.6, FOAM, seg(t, blessed, blessed + 0.3) * 0.9, 0.06);
        shock(k, p, 0.8, blessed, color, 5);
        if (wet) {
          const beat = (t * 2.2 + j * 0.3) % 1;
          halo(k, [p[0] - beat * 0.6, p[1]], 0.36, 0.4 + beat * 0.7, FOAM, (1 - beat) * 0.8, 0.05);
        }
      });
      // Somebody without the blessing stops at the bank.
      k.foe([foe[0] + seg(t, go + 0.6, go + 2.4) * 4.6, foe[1]]);
      k.lamp(0, 0.5, 1, color, 0.8);
      k.tell(mage, 0.6, end, 'wave', 'Шаг по воде', 'одному существу на 1 час');
      k.tell(mage, 0.9, end, 'gear', '1 Воля', 'за ещё одно существо или за область', TEAM.will);
      k.tell(mage, go + 1.4, end, 'off', 'Не защищает', 'от штормов и волн', '#8d96a3');
    },
  };
}

function mergeNature(): SpellScene {
  const mage: Pt = [0.5, 0.5];
  const wood: Pt = [-0.5, -3.5];
  const rock: Pt = [5.5, -0.5];
  const pond: Pt = [-3.5, 2];
  const homes = [wood, rock, pond];
  const tones = ['#8fd14f', '#d9a35a', '#5fb4ff'];
  // Nine companions leave in three groups; the caster goes with the last one.
  const crowd = Array.from({ length: 9 }, (_, j) => {
    const a = (j / 9) * Math.PI * 2 + 0.4;
    return { from: [mage[0] + Math.cos(a) * 2, mage[1] + Math.sin(a) * 2] as Pt, home: 0 };
  });
  // Everybody takes the closest shelter with a free place.
  const room = [3, 3, 3];
  for (const one of crowd) {
    const best = homes
      .map((h, j) => ({ j, d: Math.hypot(h[0] - one.from[0], h[1] - one.from[1]) }))
      .filter(({ j }) => room[j] > 0)
      .sort((a, b) => a.d - b.d)[0].j;
    one.home = best;
    room[best]--;
  }
  const go = 0.9;
  const gone = 2.3;
  const search = 2.7;
  const found = 5;
  const end = 6.4;
  return {
    color,
    board: 20,
    focus: [-0.5, -1.6],
    zoom: 0.92,
    length: end + 0.2,
    single: true,
    poster: 1.75,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Ритуал', actions: 0 },
        { at: go, label: 'Слияние', actions: 0 },
        { at: search, label: 'До трёх дней', actions: 0 },
      ]);
      prelude(k, mage);
      const chant = windowed(t, -1.4, go + 0.5, 0.4);
      rune(k, [...mage, 0.03], 2.6, t * 0.8, color, chant);
      const lit = (j: number) =>
        windowed(t, go + 0.7, gone + 0.6, 0.3) + (j === 0 ? seg(t, found, found + 0.4) : 0);
      tree(k, wood, { lit: lit(0) });
      k.block(...rock, 0, 1.6, '#77707e');
      k.block(rock[0] + 1, rock[1], 0, 0.8, '#6d655c');
      k.block(rock[0], rock[1] + 1, 0, 0.9, '#6d655c');
      glow(k, [...rock, 1], 1.6, tones[1], lit(1) * 0.5);
      k.column = (x, y) => (Math.hypot(x - pond[0], y - pond[1]) < 2.3 ? sea(t, x, y) : null);
      glow(k, [...pond, 0.3], 2, tones[2], lit(2) * 0.4);
      const pass = (from: Pt, home: number, late: number) => {
        const u = seg(t, go + late, gone - 0.3 + late);
        const left = 1 - seg(t, gone - 0.7 + late, gone - 0.2 + late);
        const at: Pt = [lerp(from[0], homes[home][0], u), lerp(from[1], homes[home][1], u)];
        // Bodies take the colour of the shelter and blur into it.
        embers(
          k,
          [...at, 0.3],
          0.45,
          tones[home],
          windowed(t, gone - 0.8 + late, gone + late, 0.2),
          9,
        );
        return {
          at,
          look: {
            alpha: left,
            tint: [tones[home], u * 0.75] as [string, number],
            z: home === 2 ? -0.35 * (1 - left) : 0,
          },
        };
      };
      crowd.forEach(({ from, home }, j) => {
        const { at, look } = pass(from, home, (j % 3) * 0.08);
        if (look.alpha > 0) k.pal(at, look);
      });
      const own = pass(mage, 2, 0.24);
      if (own.look.alpha > 0) k.mage(own.at, own.look);
      homes.forEach((h, j) => shock(k, h, 1.8, gone - 0.2, tones[j], 14));
      // Seekers walk right past everybody.
      const walk = seg(t, search, found - 0.3, linear);
      const foe: Pt = [lerp(-6.5, 3, walk), lerp(-3, -1.5, walk)];
      const seen = seg(t, search, search + 0.3);
      k.foe(foe, { alpha: seen });
      k.foe([foe[0] - 1.2, foe[1] - 0.6], { alpha: seen });
      k.say(foe, 'Никого…', search + 0.7, search + 1.8, TEAM.foe);
      // Only magic is able to notice them.
      const scan = seg(t, found - 0.1, found + 0.5, easeOut);
      halo(k, foe, 0.06, scan * 4.6, '#a78bff', windowed(t, found - 0.1, end, 0.3), 0.08);
      k.badges(wood, [{ icon: 'eye', at: found + 0.3, until: end, color: '#a78bff' }], 2.4);
      k.tell(wood, gone - 0.3, end, 'hidden', 'Спрятаны', 'до 10 существ в дереве, камне, воде');
      k.tell(wood, found + 0.2, end, 'eye', 'Видит магия', 'обычный поиск бессилен', '#a78bff');
    },
  };
}

export const watersScenes: Record<string, () => SpellScene> = {
  'водяная-клетка': waterCage,
  'водяные-иглы': waterNeedles,
  'водяной-щит': waterShield,
  'подводное-дыхание': underwater,
  'великое-подводное-дыхание': greatUnderwater,
  'призыв-воды': callWater,
  'великое-хождение-по-воде': greatWaterWalk,
  'хождение-по-воде': waterWalk,
  'слияние-с-природой': mergeNature,
};
