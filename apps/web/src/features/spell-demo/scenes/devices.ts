import { breakdown, guard, reaper, SPARK } from '../machines';
import { CELLS, REACH, TEAM, type P3, type Pt } from '../stage';
import {
  blast,
  puffs,
  blend,
  decay,
  beam,
  glow,
  orb,
  arrow,
  shock,
  sweep,
  debris,
  prelude,
} from '../fx';
import { clamp01, lerp, easeIn, easeOut, seg, windowed, hash, phase } from '../timing';
import type { SpellScene } from '../types';

function reaperKill(): SpellScene {
  const color = '#5fc4ff';
  const foe: Pt = [0.5, -0.5];
  const cuts = [0.25, 0.42, 0.59, 0.76, 0.93];
  const done = 1.35;
  const spots: Pt[] = [
    [-0.5, -0.5],
    [1.5, -0.5],
    [0.5, 0.5],
    [0.5, -1.5],
    [1.4, 0.4],
  ];
  return {
    color,
    board: 10,
    focus: [-0.2, -0.1],
    zoom: 1.35,
    lead: 2.9,
    length: 3.8,
    poster: 0.65,
    draw(k, t) {
      prelude(k, [-2.5, 0.5], 0, 2.9);
      k.mage([-2.5, 0.5]);
      k.foe(foe, { hits: cuts });
      const idx = cuts.findLastIndex((at) => t >= at - 0.1);
      const at = idx < 0 ? blend([-1.5, 2.5], [-0.5, 0.5], seg(t, -2.8, -1.3)) : spots[idx];
      const seen = lerp(0.18 + Math.sin(t * 5) * 0.05, 1, seg(t, 0.05, 0.25));
      cuts.forEach((c, j) =>
        k.cube(spots[j], color, '', { alpha: decay(t, c + 0.05, 0.3) * 0.35, name: '' }),
      );
      k.cube(at, TEAM.machine, 'Жнец', { alpha: seen });
      if (seen < 0.9) k.glass(...at, 0, 0.74, 0.74, color, (1 - seen) * 0.45);
      k.lamp(...at, 0.4, color, seen * 0.5);
      // Two glowing sickles.
      for (const s of [0, 1]) {
        const a = (t > cuts[0] - 0.1 && t < done ? t * 22 : 0.6) + s * Math.PI;
        const hook = Array.from({ length: 8 }, (_, j): P3 => {
          const b = a + (j / 7) * 1.5;
          return [at[0] + Math.cos(b) * 0.72, at[1] + Math.sin(b) * 0.72, 0.45];
        });
        beam(k, hook, color, 0.08, seen);
      }
      cuts.forEach((c, j) => {
        sweep(k, foe, 0.25 + (j % 3) * 0.22, 1.15, j * 2.3, 2.8, c, color, 0.4);
        shock(k, foe, 0.5, c, '#d6f3ff', 5);
      });
      k.hurt(foe, 0.95, t < done ? '{1}' : '{1} × 2', { life: 2.4 });
      shock(k, foe, 1.4, done, color, 8);
      k.status(at, 'Невидимость', -2.7, 0.1);
    },
  };
}

function robotHandPull(): SpellScene {
  const color = '#5fc4ff';
  const y = 0.5;
  const grab = 0.5;
  const pull = 0.95;
  const end = 1.5;
  return {
    color,
    board: 18,
    focus: [-0.6, 0.7],
    zoom: 1.08,
    length: 3.9,
    poster: 0.75,
    shakes: [{ at: end, power: 0.1 }],
    draw(k, t) {
      const rx = -4.5;
      prelude(k, [-5.5, 2.5]);
      k.area(
        [rx, y],
        REACH.medium,
        windowed(t, -1.6, -0.1, 0.3) * 0.7,
        seg(t, -1.6, -0.9),
        TEAM.mage,
      );
      k.mage([-5.5, 2.5]);
      const u = seg(t, pull, end, easeIn);
      const fx = lerp(3.5, -3.1, u);
      const strain = windowed(t, grab, pull, 0.1) * Math.sin(t * 50) * 0.05;
      k.foe([fx, y], { hits: [grab, end], dx: strain });
      if (u > 0 && u < 1)
        for (let j = 1; j < 4; j++)
          k.cube([fx + j * 0.5, y], '#e2604f', '', { alpha: 0.28 - j * 0.07, name: '' });
      k.cube([rx, y], TEAM.machine, 'Робот-Рука', { size: 1.2 });
      const out = seg(t, 0, grab, easeOut);
      const claw = lerp(rx + 0.7, t > grab ? fx - 0.55 : 2.95, out);
      const n = Math.max(2, Math.round((claw - rx) / 0.42));
      for (let j = 1; j <= n; j++) {
        const x = lerp(rx + 0.4, claw, j / n);
        k.box(
          x,
          y,
          0.32,
          j % 2 ? 0.24 : 0.32,
          j % 2 ? 0.2 : 0.28,
          j % 2 ? '#6f7f8b' : TEAM.machine,
          { depth: 0.2 },
        );
      }
      const grip = seg(t, grab - 0.05, grab + 0.08);
      for (const s of [-1, 1]) {
        const w = lerp(0.55, 0.42, grip);
        beam(
          k,
          [
            [claw, y, 0.45],
            [claw + 0.15, y + s * w, 0.45],
            [claw + 0.85, y + s * w * 0.85, 0.45],
          ],
          '#c7d3dc',
          0.13,
          1,
          claw + y + (s > 0 ? 1.4 : 0.2),
          false,
        );
      }
      orb(k, [claw, y, 0.5], 0.12, color);
      k.lamp(claw, y, 0.5, color, 0.6);
      shock(k, [3.2, y], 0.8, grab, color, 9);
      shock(k, [-3.1, y], 1, end, color, 8);
      debris(k, [-3.1, y, 0.1], end, '#5a525e', 8, 1.2);
      k.status([-3.1, y], 'Притянут', end + 0.1, 3.7);
    },
  };
}

function revolverRapidFire(): SpellScene {
  const color = '#5fc4ff';
  const mage: Pt = [-3.5, 2.5];
  const foes: Pt[] = [
    [1.5, -3.5],
    [2.5, -1.5],
    [3.5, 0.5],
  ];
  const shots = [0.2, 0.7, 1.2];
  const flight = 0.14;
  return {
    color,
    board: 16,
    focus: [-0.2, -0.3],
    zoom: 1.05,
    length: 3.7,
    poster: 0.8,
    shakes: shots.map((at) => ({ at, power: 0.05 })),
    draw(k, t) {
      prelude(k, mage, REACH.medium);
      const kick = shots.reduce((v, at) => v + decay(t, at, 0.2), 0);
      const now =
        t < 0.5 ? seg(t, -0.5, -0.4) * 0 : t < 1 ? seg(t, 0.4, 0.6) : 1 + seg(t, 0.9, 1.1);
      const low = Math.floor(Math.min(1.999, now));
      const aimed = blend(foes[low], foes[Math.min(2, low + 1)], now - low);
      const len = Math.hypot(aimed[0] - mage[0], aimed[1] - mage[1]);
      const dir: Pt = [(aimed[0] - mage[0]) / len, (aimed[1] - mage[1]) / len];
      k.mage(mage, { dx: -kick * 0.06 });
      foes.forEach((p, j) => {
        const hit = shots[j] + flight;
        k.foe(p, { hits: [hit] });
        k.hurt(p, hit, '{1}');
        shock(k, p, 0.8, hit, color, 10);
      });
      const gun = (d: number, z = 0.55): P3 => [
        mage[0] + dir[0] * d,
        mage[1] + dir[1] * d,
        z + kick * 0.1,
      ];
      beam(k, [gun(0.45), gun(1.05)], '#c7d3dc', 0.15, seg(t, -0.9, -0.6), undefined, false);
      orb(k, gun(0.6), 0.11 * seg(t, -0.9, -0.6), color);
      beam(
        k,
        [gun(1.1), [...aimed, 0.45]],
        '#ff4d6d',
        0.02,
        windowed(t, -0.4, 1.25, 0.15) * 0.7,
        undefined,
        false,
      );
      shots.forEach((at, j) => {
        const goal: P3 = [...foes[j], 0.4];
        const d = Math.hypot(goal[0] - mage[0], goal[1] - mage[1]);
        const muzzle: P3 = [
          mage[0] + ((goal[0] - mage[0]) / d) * 1.1,
          mage[1] + ((goal[1] - mage[1]) / d) * 1.1,
          0.55,
        ];
        const u = clamp01((t - at) / flight);
        const head = muzzle.map((v, i) => lerp(v, goal[i], u)) as P3;
        beam(k, [muzzle, head], color, 0.09, t >= at ? decay(t, at, 0.35) : 0);
        glow(k, muzzle, 1.1, '#fff2c8', decay(t, at, 0.12));
        k.lamp(...head, color, t >= at ? decay(t, at, 0.4) * 1.2 : 0);
      });
      const left = 3 - shots.filter((at) => t >= at).length;
      k.status(mage, left ? `Патроны: ${left}` : 'Пусто', -1.5, 3.5, left ? color : '#e2604f');
    },
  };
}

function armorRedirect(): SpellScene {
  const color = '#5fc4ff';
  const mage: Pt = [-1.5, 1.5];
  const pals: Pt[] = [
    [-1.5, -0.5],
    [0.5, 1.5],
  ];
  const archers: Pt[] = [
    [3.5, -5.5],
    [5.5, -3.5],
  ];
  const hits = [1.5, 2.6];
  const lane = (j: number) => {
    const near = blend(pals[j], archers[j], 0.16);
    return (u: number): P3 => {
      if (u < 0.6) return [...blend(archers[j], near, u / 0.6), 0.5];
      const v = (u - 0.6) / 0.4;
      const p = blend(near, mage, v);
      return [
        p[0] + Math.sin(Math.PI * v) * 0.3,
        p[1] - Math.sin(Math.PI * v) * 0.3,
        0.5 + Math.sin(Math.PI * v) * 0.35,
      ];
    };
  };
  return {
    color,
    board: 16,
    focus: [0.5, -0.6],
    zoom: 1,
    length: 4.6,
    poster: 1.36,
    draw(k, t) {
      prelude(k, mage);
      const on = windowed(t, 0, 4.4, 0.35);
      k.area(mage, REACH.smallArea + 0.4, on, seg(t, 0, 0.4, easeOut));
      const flare = hits.reduce((v, at) => v + decay(t, at, 0.5), 0);
      k.mage(mage, { hits });
      k.glass(...mage, 0, 0.92 + flare * 0.08, 0.9, color, on * (0.6 + flare * 0.4));
      k.lamp(...mage, 0.5, color, on * (0.6 + flare));
      for (let j = 0; j < 10; j++) {
        const a = (j / 10) * Math.PI * 2 + t * 0.4;
        const d = 2.6 - phase(t * 0.7 + hash(j, 171)) * 1.8;
        beam(
          k,
          [
            [mage[0] + Math.cos(a) * d, mage[1] + Math.sin(a) * d, 0.05],
            [mage[0] + Math.cos(a) * (d - 0.35), mage[1] + Math.sin(a) * (d - 0.35), 0.05],
          ],
          color,
          0.05,
          on * 0.7,
          -300,
          false,
        );
      }
      pals.forEach((p) => k.pal(p));
      archers.forEach((p) => k.foe(p));
      hits.forEach((at, j) => {
        const path = lane(j);
        const u = (t - at + 0.8) / 0.8;
        if (u > 0 && u < 1) {
          if (u > 0.6) {
            beam(
              k,
              [0.12, 0.08, 0.04, 0].map((d) => path(Math.max(0.6, u - d))),
              color,
              0.1,
              0.9,
            );
            k.lamp(...path(u), color, 0.6);
          }
          arrow(k, path(u), path(Math.min(1, u + 0.03)));
        }
        shock(k, mage, 1, at, color, 10);
      });
      k.status(mage, 'Перенаправление', 0.3, 4.4);
    },
  };
}

function guardType(): SpellScene {
  const color = SPARK;
  const mage: Pt = [-4.5, 2.5];
  const from: Pt = [-3.5, 0.5];
  const go = 0.1;
  const arrive = 1.2;
  const strikes = [2.3, 2.9, 3.5, 4.1];
  const dead = strikes[3] + 0.1;
  const to: Pt = [from[0] + CELLS.small, 0.5];
  return {
    color,
    board: 18,
    focus: [-0.8, -0.2],
    zoom: 1.2,
    lead: 1,
    length: 6.4,
    single: true,
    poster: 1.4,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каждый раунд: Переместиться', actions: 0 },
        { at: arrive + 0.6, label: 'Прочность', actions: 0 },
      ]);
      k.mage(mage);
      const way = windowed(t, -0.6, arrive + 0.4, 0.25);
      k.strip(from[0] + 0.5, 0, CELLS.small, 1, way, seg(t, -0.6, 0));
      const walk = seg(t, go, arrive, (u) => u);
      const at = blend(from, to, walk);
      const left = 4 - strikes.filter((s) => t >= s).length;
      const power = 1 - seg(t, dead, dead + 0.5);
      guard(k, at, {
        hits: strikes,
        power,
        raise: 0,
        dx: walk > 0 && walk < 1 ? Math.sin(t * 26) * 0.03 : 0,
      });
      // The caster keeps all three actions while the machine walks.
      k.actions(mage, 3, 0, 0, windowed(t, -0.7, arrive + 0.6, 0.25));
      k.units(at, 4, left, 'health', windowed(t, arrive + 0.4, 6, 0.25), { z: 1.45 });
      const foe: Pt = [lerp(5.5, 4.15, seg(t, arrive, 2)), 0.5];
      const blow = strikes.reduce(
        (v, s) => v + seg(t, s - 0.12, s, easeIn) - seg(t, s + 0.04, s + 0.3),
        0,
      );
      k.foe([foe[0] - blow * 0.35, 0.5]);
      strikes.forEach((s, j) => {
        sweep(k, [2.9, 0.5], 0.6, 1.1, j % 2 ? 1 : -1, j % 2 ? -2.4 : 2.4, s - 0.06, TEAM.ink, 0.3);
        shock(k, [3.1, 0.5], 0.7, s, '#d6f3ff', 7);
      });
      breakdown(k, to, dead);
      puffs(k, to, 0.5, '#6d7780', windowed(t, dead + 0.2, 6.2, 0.4) * 0.8, 9, 21, 1.5);
      k.badges(to, [{ icon: 'off', at: dead + 0.3, until: 6.1, color: '#e2604f' }], 1.1);
      k.tell(at, 0.1, arrive + 0.6, 'gear', 'Ходит сам', 'на Малую Дистанцию, 0 Действий');
      k.tell(
        to,
        arrive + 0.7,
        dead,
        'heart',
        '4 здоровья',
        'Уклонение −2, Стойкость +1',
        '#ef6b78',
      );
      k.tell(to, dead + 0.3, 6.2, 'off', 'Отключён', 'нужна Починка', '#e2604f');
    },
  };
}

function reaperSlash(): SpellScene {
  const color = SPARK;
  const first: Pt = [-1.5, 0.5];
  const second: Pt = [3.5, -0.5];
  const open = 0.35;
  const hide = 1.7;
  const vanish = hide + 0.4;
  const back = 3.5;
  const cut = back + 0.45;
  const end = 5.9;
  return {
    color,
    board: 16,
    focus: [-0.1, 0],
    zoom: 1.3,
    length: end + 0.2,
    crit: true,
    poster: cut + 0.08,
    shakes: [{ at: cut, power: 0.1 }],
    draw(k, t) {
      k.introUntil = 0.1;
      k.steps([
        { at: -9, label: 'Открытый удар', actions: 1 },
        { at: hide, label: 'Скрыться', actions: 2 },
        { at: back, label: 'Удар из Невидимости', actions: 1 },
      ]);
      const mage: Pt = [-3.5, 2.5];
      prelude(k, mage);
      k.mage(mage);
      const u = seg(t, vanish + 0.2, back - 0.05);
      const jump = seg(t, open - 0.15, open, easeIn) - seg(t, open + 0.1, open + 0.4);
      const lunge = seg(t, cut - 0.12, cut, easeIn) - seg(t, cut + 0.15, cut + 0.5);
      // The way around the second enemy, unseen.
      const at: Pt = [
        lerp(-2.7, 3.5, u) + jump * 0.25,
        lerp(0.5, 0.75, u) + Math.sin(Math.PI * u) * 1.7 - lunge * 0.25,
      ];
      const hidden = seg(t, vanish - 0.3, vanish) * (1 - seg(t, cut - 0.2, cut - 0.05));
      reaper(k, at, {
        alpha: 1 - hidden * 0.94,
        swing:
          (seg(t, open - 0.25, open + 0.25, (v) => v) + seg(t, cut - 0.25, cut + 0.25, (v) => v)) %
          1,
      });
      // Unseen by the enemies, but the viewer follows a faint outline.
      k.glass(...at, 0, 0.72, 0.8, color, hidden * 0.4);
      k.foe(first, { hits: [open] });
      k.foe(second, { hits: [cut, cut + 0.12] });
      sweep(k, [-1.9, 0.5], 0.45, 1.2, 2.5, -2.8, open - 0.06, color, 0.5);
      sweep(k, second, 0.35, 1.35, 0.3, 3, cut - 0.05, color, 0.6);
      sweep(k, second, 0.65, 1.35, 3.2, -3, cut + 0.06, '#ffffff', 0.6);
      shock(k, first, 0.9, open, color, 8);
      blast(k, second, 0.4, cut, color, 20);
      k.badges(first, [{ icon: 'hit', at: open, until: hide }]);
      k.badges(at, [{ icon: 'hidden', at: vanish, until: cut - 0.05 }]);
      k.badges(second, [
        { icon: 'hit', at: cut, until: end },
        { icon: 'hit', at: cut + 0.12, until: end },
      ]);
      k.tell(first, open, hide, 'hit', '{1}', 'режущий урон, если Жнеца видно');
      k.tell(at, vanish, back, 'hidden', 'Скрытый (2)', 'Жнец невидим');
      k.tell(second, cut, end, 'hit', '{1} + {1}', 'из Невидимости костей вдвое больше');
    },
  };
}

export const devicesScenes: Record<string, () => SpellScene> = {
  'защитник-мк1-тип-автоматон': guardType,
  'жнец-мк1-приказ-разрезать': reaperSlash,
  'жнец-мк1-приказ-убить': reaperKill,
  'робот-рука-мк1-приказ-притащить': robotHandPull,
  'трехзарядный-магический-револьвер-м1-быстрые-выстрелы': revolverRapidFire,
  'энергетическая-броня-мк1-перенаправление': armorRedirect,
};
