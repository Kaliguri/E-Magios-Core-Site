import {
  arcPath,
  arrowTo,
  beam,
  blast,
  blend,
  debris,
  embers,
  glow,
  heat,
  prelude,
  puffs,
  ripple,
  shock,
  shot,
  sweep,
} from '../fx';
import {
  breakdown,
  guard,
  gun,
  hand,
  order,
  reaper,
  SPARK,
  type MachineOptions,
} from '../machines';
import { CELLS, TEAM, type Pt, type Stage } from '../stage';
import { easeIn, easeOut, lerp, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

const color = SPARK;
const linear = (u: number) => u;
/** There and back: out by `at`, home by `at + back`. */
const thrust = (t: number, at: number, out = 0.12, hold = 0.06, back = 0.3) =>
  seg(t, at - out, at, easeIn) - seg(t, at + hold, at + hold + back);

/** Passive part of every automaton: walks on its own, has few health units, switches off. */
function automatonType(
  draw: (k: Stage, at: Pt, o: MachineOptions) => void,
  health: number,
  stats: string,
): SpellScene {
  const mage: Pt = [-4.5, 2.5];
  const from: Pt = [-3.5, 0.5];
  const go = 0.1;
  const arrive = 1.2;
  const strikes = Array.from({ length: health }, (_, j) => 2.3 + j * 0.6);
  const dead = strikes[health - 1] + 0.1;
  const end = dead + 1.9;
  const to: Pt = [from[0] + CELLS.small, 0.5];
  return {
    color,
    board: 18,
    focus: [-0.8, -0.2],
    zoom: 1.2,
    lead: 1,
    length: end + 0.2,
    single: true,
    poster: 0.7,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каждый раунд: Переместиться', actions: 0 },
        { at: arrive + 0.6, label: 'Прочность', actions: 0 },
      ]);
      k.mage(mage);
      const way = windowed(t, -0.6, arrive + 0.4, 0.25);
      k.strip(from[0] + 0.5, 0, CELLS.small, 1, way, seg(t, -0.6, 0));
      const walk = seg(t, go, arrive, linear);
      const at = blend(from, to, walk);
      const left = health - strikes.filter((s) => t >= s).length;
      draw(k, at, {
        hits: strikes,
        power: 1 - seg(t, dead, dead + 0.5),
        dx: walk > 0 && walk < 1 ? Math.sin(t * 26) * 0.03 : 0,
      });
      // The caster keeps all three actions while the machine walks.
      k.actions(mage, 3, 0, 0, windowed(t, -0.7, arrive + 0.6, 0.25));
      const seen = windowed(t, arrive + 0.4, end - 0.1, 0.25);
      k.units(at, health, left, 'health', seen, { z: 1.45 });
      const foe: Pt = [lerp(5.5, 4.15, seg(t, arrive, 2)), 0.5];
      const blow = strikes.reduce((v, s) => v + thrust(t, s), 0);
      k.foe([foe[0] - blow * 0.35, 0.5]);
      strikes.forEach((s, j) => {
        sweep(k, [2.9, 0.5], 0.6, 1.1, j % 2 ? 1 : -1, j % 2 ? -2.4 : 2.4, s - 0.06, TEAM.ink, 0.3);
        shock(k, [3.1, 0.5], 0.7, s, '#d6f3ff', 7);
      });
      breakdown(k, to, dead);
      puffs(k, to, 0.5, '#6d7780', windowed(t, dead + 0.2, end, 0.4) * 0.8, 9, 21, 1.5);
      k.badges(to, [{ icon: 'off', at: dead + 0.3, until: end - 0.1, color: '#e2604f' }], 1.1);
      k.tell(at, 0.1, arrive + 0.6, 'gear', 'Ходит сам', 'на Малую Дистанцию, 0 Действий');
      k.tell(to, arrive + 0.7, dead, 'heart', `${health} здоровья`, stats, '#ef6b78');
      k.tell(to, dead + 0.3, end, 'off', 'Отключён', 'нужна Починка', '#e2604f');
    },
  };
}

function reaperHide(): SpellScene {
  const mage: Pt = [-3.5, 2.5];
  const cast = 0.1;
  const rounds = [1.1, 2.9];
  const over = 4.7;
  const start: Pt = [-1.5, 0.5];
  return {
    color,
    board: 16,
    focus: [-0.1, 0],
    zoom: 1.3,
    length: over + 1,
    crit: true,
    poster: 1.6,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Приказ', actions: 2 },
        { at: rounds[0], label: 'Раунд 1', actions: 0 },
        { at: rounds[1], label: 'Раунд 2', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      order(k, mage, start, cast);
      const gone = seg(t, cast + 0.1, cast + 0.7) * (1 - seg(t, over, over + 0.4));
      const u = seg(t, rounds[0] + 0.1, over - 0.2, linear);
      // He slips between two enemies who look for him.
      const at: Pt = [lerp(-1.5, 4.5, u), 0.5 + Math.sin(u * Math.PI * 2) * 1.3];
      reaper(k, at, { alpha: 1 - gone * 0.95 });
      const faint = k.crit ? 0.22 : 0.45;
      k.glass(...at, 0, 0.72, 0.8, color, gone * faint);
      const look = (seed: number) => Math.sin(t * 2.6 + seed) * 0.12 * gone;
      k.foe([1.5, 1.5], { dx: look(0) });
      k.foe([2.5, -1.5], { dx: look(2) });
      k.say([1.5, 1.5], 'Где он?!', 1.4, 2.6, TEAM.foe);
      k.say([2.5, -1.5], 'Пропал!', 3, 4.2, TEAM.foe);
      k.badges(at, [{ icon: 'hidden', at: cast + 0.6, until: over }]);
      shock(k, start, 1.3, cast + 0.15, color, 10);
      shock(k, [4.5, 0.5], 1, over + 0.1, color, 8);
      k.tell(
        at,
        cast + 0.4,
        over + 0.7,
        'hidden',
        k.crit ? 'Скрытый (3)' : 'Скрытый (2)',
        k.crit ? 'враги не знают, где Жнец' : 'Жнец невидим 2 раунда',
      );
    },
  };
}

function reaperSlash(): SpellScene {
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

function reaperKill(): SpellScene {
  const mage: Pt = [-3.5, 2.5];
  const foe: Pt = [1.5, -0.5];
  const cuts = [0, 1, 2, 3, 4].map((j) => 0.35 + j * 0.2);
  const more = cuts.map((at) => at + 1.6);
  const spots: Pt[] = [
    [0.6, -0.2],
    [2.3, -0.9],
    [1.8, 0.4],
    [1.1, -1.4],
    [1.9, 0.35],
  ];
  const end = 4.6;
  return {
    color,
    board: 14,
    focus: [-0.4, -0.3],
    zoom: 1.45,
    length: end + 0.2,
    crit: true,
    poster: cuts[2] + 0.06,
    shakes: [...cuts, ...more].map((at) => ({ at, power: 0.04 })),
    draw(k, t) {
      k.introUntil = -0.1;
      prelude(k, mage);
      k.mage(mage);
      // The order costs one unit of Will.
      k.units(mage, 3, t > -0.35 ? 2 : 3, 'will', windowed(t, -1.4, 1, 0.25));
      const all = [...cuts, ...more];
      const now = all.findLastIndex((at) => t >= at - 0.12);
      const home: Pt = [-1.2, 0.5];
      const rest = seg(t, more[4] + 0.3, more[4] + 0.6);
      const at = now < 0 ? home : blend(spots[now % 5], [-0.2, 0.5], rest);
      order(k, mage, home, 0);
      const seen = 0.25 + 0.75 * seg(t, 0.15, 0.35);
      all.forEach((c, j) => {
        const u = t < c ? 0 : 1 - Math.min(1, (t - c - 0.1) / 0.3);
        k.cube(spots[j % 5], color, '', { alpha: Math.min(1, u) * 0.3, name: '' });
        const tone = j < 5 ? color : '#ffffff';
        sweep(k, foe, 0.2 + (j % 3) * 0.25, 1.25, j * 2.3, 2.9, c - 0.04, tone, 0.35);
        shock(k, foe, 0.6, c, '#d6f3ff', 5);
      });
      k.foe(foe, { hits: all });
      reaper(k, at, { alpha: seen, swing: now >= 0 && rest === 0 ? (t * 5) % 1 : 0 });
      if (seen < 0.9) k.glass(...at, 0, 0.72, 0.8, color, (1 - seen) * 0.6);
      k.lamp(...foe, 0.5, color, windowed(t, cuts[0], more[4] + 0.3, 0.2) * 1.2);
      k.badges(foe, [
        { icon: 'hit', at: cuts[0], until: end },
        { icon: 'hit', at: more[0], until: end },
      ]);
      k.tell(foe, cuts[0], end, 'hit', '{1}', 'режущий урон серией ударов');
      k.tell(foe, more[0], end, 'hidden', 'ещё {1}', 'если Жнец бил из Невидимости');
    },
  };
}

function reaperBlow(): SpellScene {
  const mage: Pt = [-4.5, 2.5];
  const home: Pt = [-3.5, 0.5];
  const c: Pt = [1.5, 0.5];
  const boom = 1.7;
  const r = CELLS.near;
  const foes: Pt[] = [
    [2.5, -0.5],
    [2.5, 1.5],
    [0.5, -0.5],
  ];
  const end = 5;
  return {
    color: '#ff8a2f',
    board: 18,
    focus: [-0.4, 0],
    zoom: 1.2,
    length: end + 0.2,
    crit: true,
    poster: boom + 0.14,
    shakes: [{ at: boom, power: 0.2 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      order(k, mage, home, 0.1);
      const u = seg(t, 0.2, 1);
      const at = blend(home, c, u);
      k.lift = ripple(t, c, r, boom, k.crit ? 0.9 : 0.6);
      k.tint = heat(t, c, r, boom, '#ff9a3c', '#7a2416', 3);
      k.area(c, r, windowed(t, 0.7, boom + 0.1, 0.2), seg(t, 0.7, 1.1));
      // The light of the machine races before the blast.
      const alarm = t > 0.9 && t < boom ? 0.5 + 0.5 * Math.sin(t * t * 22) : 0;
      if (alarm) {
        k.lamp(...at, 0.5, '#ff5a3c', alarm * 1.6);
        glow(k, [...at, 0.5], 1.2, '#ff5a3c', alarm);
      }
      reaper(k, at, {
        power: 1 - seg(t, boom, boom + 0.1),
        hits: [boom],
        dx: alarm * 0.05 * Math.sin(t * 60),
      });
      foes.forEach((p, j) => {
        k.foe(p, { hits: [boom + 0.05 + j * 0.02] });
        k.badges(p, [{ icon: 'flame', at: boom + 0.1, until: end }]);
      });
      k.foe([5.5, 0.5]);
      blast(k, c, r, boom, '#ff8a2f', k.crit ? 40 : 26);
      debris(k, [...c, 0.4], boom, TEAM.machine, 14, 2.4);
      puffs(k, c, 0.6, '#6d7780', windowed(t, boom + 0.3, end, 0.5) * 0.9, 10, 21, 1.6);
      k.units(c, 3, t < boom ? 3 : 0, 'health', windowed(t, 1, end, 0.2), { z: 1.35 });
      k.tell(c, boom + 0.05, end, 'flame', '{1}', 'урон огнём всем на Ближней Дистанции');
      k.tell(c, boom + 0.5, end, 'off', 'Отключён', 'здоровье Жнеца падает до 0', '#e2604f');
    },
  };
}

function guardStrike(): SpellScene {
  const mage: Pt = [-3.5, 2.5];
  const at: Pt = [-0.5, 0.5];
  const foe: Pt = [1.5, 0.5];
  const hit = 0.75;
  return {
    color,
    board: 14,
    focus: [-0.8, -0.1],
    zoom: 1.5,
    length: 3.4,
    crit: true,
    poster: hit + 0.05,
    shakes: [{ at: hit, power: 0.12 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      order(k, mage, at, 0.1);
      const back = seg(t, 0.2, 0.55) * 0.3;
      const blow = thrust(t, hit, 0.14, 0.1, 0.4);
      k.lift = ripple(t, foe, k.crit ? 2.2 : 1.4, hit, k.crit ? 0.45 : 0.28);
      guard(k, [at[0] - back * (1 - seg(t, hit - 0.14, hit)) + blow * 0.75, 0.5], {
        raise: seg(t, 0.15, 0.45) * (1 - seg(t, 1.7, 2.1)),
      });
      const push = seg(t, hit, hit + 0.2, easeOut) * (1 - seg(t, hit + 0.3, hit + 0.7)) * 0.3;
      k.foe([foe[0] + push, 0.5], { hits: [hit] });
      blast(k, [1.1, 0.5], 0.7, hit, color, k.crit ? 24 : 14);
      debris(k, [1.3, 0.5, 0.2], hit, '#5a525e', 8, 1.4);
      k.badges(foe, [{ icon: 'hit', at: hit, until: 3.2 }]);
      k.tell(foe, hit, 3.3, 'hit', '{1}', 'дробящий урон щитами-тонфами');
    },
  };
}

function guardHold(): SpellScene {
  const mage: Pt = [-3.5, 3.5];
  const post: Pt = [0.5, 0.5];
  const r = CELLS.near;
  const wait = 1.1;
  // Each enemy is stopped on the first cell of the area.
  const runs = [
    { from: [7.5, 0.5] as Pt, stop: [2.5, 0.5] as Pt, face: [1, 0] as Pt, hit: 2.1 },
    { from: [0.5, 6.5] as Pt, stop: [0.5, 2.5] as Pt, face: [0, 1] as Pt, hit: 3.5 },
  ];
  const end = 5.6;
  return {
    color,
    board: 18,
    focus: [0, 0.4],
    zoom: 1.2,
    length: end + 0.2,
    single: true,
    borrows: 'защитник-мк1-приказ-ударить',
    poster: runs[0].hit + 0.06,
    shakes: runs.map(({ hit }) => ({ at: hit, power: 0.1 })),
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Приказ', actions: 1 },
        { at: wait, label: 'До следующего хода Защитника', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      order(k, mage, post, 0.1);
      const alarm = runs.reduce((v, { hit }) => v + windowed(t, hit - 0.15, hit + 0.4, 0.1), 0);
      k.area(post, r, windowed(t, 0.2, end, 0.3) * (0.55 + alarm * 0.45), seg(t, 0.2, 0.7));
      const second = t > runs[0].hit + 0.7;
      const { face } = runs[second ? 1 : 0];
      const blow = runs.reduce((v, { hit }) => v + thrust(t, hit, 0.14, 0.08, 0.35), 0);
      guard(k, [post[0] + face[0] * blow, post[1] + face[1] * blow], {
        face,
        raise: seg(t, 0.2, 0.5),
      });
      runs.forEach(({ from, stop, face: way, hit }) => {
        const u = seg(t, hit - 0.9, hit - 0.02, linear);
        const p = blend(from, stop, u);
        k.foe(p, { hits: [hit] });
        const near: Pt = [stop[0] - way[0] * 0.4, stop[1] - way[1] * 0.4];
        blast(k, near, 0.5, hit, color, 14);
        k.badges(p, [
          { icon: 'hit', at: hit, until: end },
          { icon: 'lock', at: hit + 0.15, until: end },
        ]);
      });
      k.tell(post, 0.3, runs[0].hit, 'gear', 'Ждёт', 'кто войдёт в область или выйдет из неё');
      k.tell(post, runs[0].hit, end, 'hit', '{b1}', 'Приказ: Ударить, каждый раз заново');
      k.tell(post, runs[0].hit + 0.2, end, 'lock', 'Стоп', 'попадание прерывает перемещение');
    },
  };
}

function guardCover(): SpellScene {
  const mage: Pt = [-4.5, 3.5];
  const archer: Pt = [6.5, 0.5];
  const start: Pt = [-2.5, 0.5];
  const go = 1;
  const stop: Pt = [0.5, 0.5];
  const miss = 2.6;
  const will = 3.3;
  const hit = 4.2;
  const end = 5.6;
  return {
    color,
    board: 20,
    focus: [0.3, 0.3],
    zoom: 1.12,
    length: end + 0.2,
    crit: true,
    poster: miss - 0.06,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Приказ', actions: 2 },
        { at: go, label: 'Идёт следом', actions: 0 },
        { at: will, label: 'За 1 Волю', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      order(k, mage, [-1.5, -0.5], 0.1);
      const walk = seg(t, go, go + 0.9);
      const pal = blend(start, stop, walk);
      const lead = seg(t, go + 0.12, go + 1.02);
      const front = seg(t, 0.2, 0.6);
      const dodge = windowed(t, miss - 0.2, miss + 0.3, 0.15) * 0.35;
      // At first he stands aside; Will lets him take the arrow himself.
      const wall = seg(t, will + 0.1, will + 0.5);
      const at: Pt = [
        lerp(-1.5, stop[0] + 1, lead) + wall * 0.1,
        lerp(lerp(-0.7, -0.35, front), 0.5, wall),
      ];
      k.pal([pal[0], pal[1] + dodge]);
      guard(k, at, { raise: front, hits: [hit] });
      k.spot(pal, windowed(t, 0.5, will, 0.2) * 0.8);
      k.foe(archer);
      arrowTo(k, arcPath([6, 0.5, 0.6], [-3, 1, 0.5], 0.9), miss + 0.28, 0.75);
      arrowTo(k, arcPath([6, 0.5, 0.6], [2.2, 0.5, 0.5], 0.4), hit, 0.5);
      shock(k, [2.2, 0.5], 1.1, hit, color, 14);
      k.units(mage, 3, t > will + 0.1 ? 2 : 3, 'will', windowed(t, will - 0.4, end, 0.25));
      k.badges([pal[0], pal[1] + dodge], [{ icon: 'shield', at: 0.6, until: end }]);
      k.badges(at, [{ icon: 'hit', at: hit, until: end, color: '#e2604f' }], 0.5);
      k.tell(
        pal,
        0.6,
        end,
        'shield',
        k.crit ? 'Уклонение +4' : 'Уклонение +2',
        'союзнику, пока Защитник рядом',
      );
      k.tell(at, hit, end, 'hit', 'Удар на себя', 'весь урон союзника берёт Защитник');
    },
  };
}

function handStrike(): SpellScene {
  const mage: Pt = [-3.5, 2.5];
  const at: Pt = [-0.5, 0.5];
  const foe: Pt = [1.5, 0.5];
  const hit = 0.95;
  return {
    color,
    board: 14,
    focus: [-0.8, -0.1],
    zoom: 1.5,
    length: 3.6,
    crit: true,
    poster: hit + 0.08,
    shakes: [{ at: hit, power: 0.18 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      order(k, mage, at, 0.1);
      const up = seg(t, 0.25, 0.65);
      const fall = seg(t, hit - 0.13, hit, easeIn);
      const home = seg(t, hit + 0.5, hit + 1);
      k.lift = ripple(t, foe, k.crit ? 3 : 2, hit, k.crit ? 0.7 : 0.45);
      hand(k, at, {
        reach: lerp(0.95, 1.75, up) - home * 0.8,
        z: 0.16 + (1.5 * (1 - fall) + 0.5 * fall) * up * (1 - home),
      });
      // The palm presses the enemy into the board.
      const flat = seg(t, hit - 0.02, hit + 0.04) * (1 - seg(t, hit + 0.55, hit + 0.9));
      k.foe(foe, { hits: [hit], height: 1 - flat * 0.5 });
      blast(k, foe, k.crit ? 1.4 : 0.8, hit, color, k.crit ? 26 : 16);
      debris(k, [...foe, 0.1], hit, '#5a525e', k.crit ? 18 : 11, 2);
      puffs(k, foe, 1.3, '#8b8188', windowed(t, hit, hit + 1.1, 0.3) * 0.6, 12, 8, 0.3);
      k.badges(foe, [{ icon: 'hit', at: hit, until: 3.4 }]);
      k.tell(foe, hit, 3.5, 'hit', '{1}', 'дробящий урон ладонью');
    },
  };
}

function handPull(): SpellScene {
  const mage: Pt = [-7.5, 1.5];
  const at: Pt = [-6.5, 0.5];
  const far = 6.5;
  const near = at[0] + CELLS.near;
  const grab = 0.75;
  const pull = 1.15;
  const home = 1.75;
  const will = 2.9;
  const hold = will + 0.5;
  const end = 5;
  return {
    color,
    board: 28,
    focus: [-0.9, -0.8],
    zoom: 0.96,
    camera: [{ at: home - 0.3, focus: [-4.4, -0.2], zoom: 1.35 }],
    length: end + 0.2,
    single: true,
    poster: grab + 0.2,
    shakes: [{ at: home, power: 0.1 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Приказ', actions: 2 },
        { at: will - 0.3, label: 'За 1 Волю сразу Схватить', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      order(k, mage, at, 0.05);
      k.strip(at[0] + 0.5, 0, CELLS.medium, 1, windowed(t, -1, pull, 0.3) * 0.7, seg(t, -1, -0.2));
      const back = seg(t, pull, home, easeIn);
      const x = lerp(far, near, back);
      const strain = windowed(t, grab, pull, 0.1) + windowed(t, hold, end, 0.2) * 0.8;
      k.foe([x, 0.5], { hits: [grab, home], dx: Math.sin(t * 45) * 0.05 * strain });
      for (let j = 1; j < 5; j++)
        k.cube([x + j * 0.6, 0.5], TEAM.foe, '', {
          alpha: back > 0 && back < 1 ? 0.3 - j * 0.06 : 0,
          name: '',
        });
      // The arm shoots out, closes on the enemy and brings them back.
      const out = seg(t, 0.15, grab, easeOut);
      const full = t < grab ? lerp(0.95, far - at[0] - 0.55, out) : x - at[0] - 0.55;
      const loose = seg(t, home + 0.15, home + 0.5) * (1 - seg(t, will, hold));
      hand(k, at, {
        reach: lerp(full, 0.95, loose),
        open: t < grab ? out : 1 - seg(t, grab, grab + 0.1) * (1 - loose * 0.6),
      });
      shock(k, [far - 0.5, 0.5], 0.9, grab, color, 9);
      shock(k, [near, 0.5], 1.2, home, color, 12);
      debris(k, [near, 0.5, 0.1], home, '#5a525e', 8, 1.2);
      k.units(mage, 3, t > will ? 2 : 3, 'will', windowed(t, will - 0.4, end, 0.2));
      k.badges([x, 0.5], [{ icon: 'lock', at: hold, until: end }]);
      k.tell([near, 0.5], home, end, 'gear', 'Притянут', 'со Средней Дистанции на Ближнюю');
      k.tell([near, 0.5], hold, end, 'lock', 'Приказ: Схватить', 'частью того же действия');
    },
  };
}

function handGrab(): SpellScene {
  const mage: Pt = [-3.5, 2.5];
  const at: Pt = [-0.5, 0.5];
  const foe: Pt = [1.5, 0.5];
  const grab = 0.7;
  const checks = [2.6, 3.9];
  const end = 5.2;
  return {
    color,
    board: 14,
    focus: [-0.8, -0.1],
    zoom: 1.5,
    length: end + 0.2,
    crit: true,
    poster: grab + 0.4,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Приказ', actions: 2 },
        { at: checks[0] - 0.4, label: 'Конец каждого хода: проверка', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      order(k, mage, at, 0.1);
      const out = seg(t, 0.25, grab - 0.1, easeOut);
      const shut = seg(t, grab - 0.08, grab + 0.05);
      const alive = 1 - seg(t, end - 0.3, end);
      const press = checks.reduce((v, c) => v + windowed(t, c, c + 0.5, 0.15), 0);
      hand(k, at, { reach: lerp(0.95, 1.5, out), open: out * (1 - shut * 0.55) });
      const squeeze = k.crit ? windowed(t, grab + 0.4, grab + 1.2, 0.15) : 0;
      k.foe(foe, {
        hits: k.crit ? [grab, grab + 0.55] : [grab],
        dx: Math.sin(t * 22) * 0.06 * shut * alive,
        height: 1 - squeeze * 0.18,
      });
      k.lamp(...foe, 0.5, color, shut * alive * (0.6 + press));
      k.spot(foe, shut * alive * (0.6 + press * 0.4));
      // Fingers of light finish the ring around the enemy.
      for (const z of [0.2, 0.42, 0.62]) {
        const w = 0.42;
        beam(
          k,
          [
            [foe[0] - w, foe[1] + w, z],
            [foe[0] + w, foe[1] + w, z],
            [foe[0] + w, foe[1] - w, z],
          ],
          color,
          0.08 + press * 0.05,
          shut * alive,
          foe[0] + foe[1] + 0.4,
        );
      }
      shock(k, foe, 1.2, grab, color, 12);
      if (k.crit) shock(k, foe, 1.4, grab + 0.55, '#f2c14e', 16);
      checks.forEach((c) => {
        shot(k, arcPath([...mage, 1], [...foe, 0.6], 0.9), c - 0.4, c, 0.12, color);
        shock(k, foe, 0.9, c, color, 6);
      });
      k.badges(foe, [{ icon: 'lock', at: grab + 0.1, until: end }]);
      k.tell(foe, grab + 0.1, end, 'lock', 'Обездвиженность', 'пока рука держит');
      if (k.crit)
        k.tell(
          foe,
          grab + 0.55,
          end,
          'hit',
          '{c1}',
          'дробящий урон: сжал слишком сильно',
          '#f2c14e',
        );
    },
  };
}

function modernize(): SpellScene {
  const mage: Pt = [-3.5, 2.5];
  const at: Pt = [-0.5, 0.5];
  const target: Pt = [4.5, 0.5];
  const fix = 0.9;
  const act = 2.1;
  const fire = 2.9;
  const off = 4.1;
  const end = 5.7;
  return {
    color,
    board: 16,
    focus: [-0.1, -0.2],
    zoom: 1.3,
    length: end + 0.2,
    single: true,
    poster: fire + 0.05,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'До боя: прикрепить', actions: 0 },
        { at: act, label: 'В бою', actions: 0 },
        { at: off, label: 'Открепить', actions: 1 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      guard(k, at, {});
      k.foe(target, { hits: [fire + 0.12] });
      // The revolver goes from the caster to the shoulder of the machine and back.
      const u = seg(t, 0.1, fix) - seg(t, off + 0.3, off + 1);
      const fly = Math.sin(Math.PI * u) * 0.9;
      const p: Pt = [lerp(mage[0], at[0], u), lerp(mage[1], at[1] + 0.15, u)];
      const kick = t > fire ? Math.max(0, 1 - (t - fire) / 0.3) : 0;
      const muzzle = gun(k, p, [1, 0], kick, 0.55 + u * 0.75 + fly);
      const gone = t >= fire ? Math.max(0, 1 - (t - fire) / 0.35) : 0;
      const head = Math.min(1, Math.max(0, (t - fire) / 0.12));
      beam(
        k,
        [muzzle, [lerp(muzzle[0], target[0], head), 0.5, lerp(muzzle[2], 0.45, head)]],
        color,
        0.1,
        gone,
      );
      glow(k, muzzle, 1.1, '#fff2c8', gone);
      shock(k, at, 1.1, fix, color, 12);
      shock(k, target, 0.9, fire + 0.12, color, 10);
      embers(k, [...at, 0.8], 0.6, color, windowed(t, fix, off, 0.3), 10);
      k.badges(at, [{ icon: 'gear', at: fix, until: off + 0.3 }], 1);
      k.tell(at, fix, act, 'gear', 'Прикреплено', 'Приспособление на Автоматоне');
      k.tell(at, act, off, 'gear', 'Одно целое', 'включаются вместе, стреляет Автоматон');
      k.tell(at, off, end, 'gear', 'Снято', 'с Ближней Дистанции');
    },
  };
}

/** Automatons of the school of devices. */
export const automatonScenes: Record<string, () => SpellScene> = {
  'жнец-мк1-тип-автоматон': () =>
    automatonType((k, at, o) => reaper(k, at, o), 3, 'Уклонение +0, Стойкость −1'),
  'жнец-мк1-приказ-скрыться': reaperHide,
  'жнец-мк1-приказ-разрезать': reaperSlash,
  'жнец-мк1-приказ-убить': reaperKill,
  'жнец-мк1-приказ-уничтожиться': reaperBlow,
  'защитник-мк1-тип-автоматон': () =>
    automatonType((k, at, o) => guard(k, at, o), 4, 'Уклонение −2, Стойкость +1'),
  'защитник-мк1-приказ-ударить': guardStrike,
  'защитник-мк1-приказ-держать-позицию': guardHold,
  'защитник-мк1-приказ-прикрывать': guardCover,
  'робот-рука-мк1-тип-автоматон': () =>
    automatonType((k, at, o) => hand(k, at, o), 4, 'Уклонение −2, Стойкость +0'),
  'робот-рука-мк1-приказ-вдарить': handStrike,
  'робот-рука-мк1-приказ-притащить': handPull,
  'робот-рука-мк1-приказ-схватить': handGrab,
  'модернизация-автоматонов-дагнилифа': modernize,
};
