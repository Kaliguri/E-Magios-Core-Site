import {
  aim,
  arcPath,
  arrowPast,
  arrowTo,
  beam,
  blast,
  blend,
  decay,
  embers,
  fire,
  glow,
  halo,
  heat,
  orb,
  prelude,
  shock,
  shot,
  sword,
  type Path,
} from '../fx';
import { arm, aura, fencer, gun, lens, pack, reaper, SPARK, type Cut } from '../machines';
import { CELLS, TEAM, type P3, type Pt, type Stage } from '../stage';
import { clamp01, easeOut, hash, lerp, seg, thrust, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Devices worn by the caster: Shield Generator, Scout Eye, Ultralight Blade. */

const color = SPARK;
const FLAME = '#ff7a2f';
const linear = (u: number) => u;
const RED = '#e2604f';

// ---- Shield Generator ----------------------------------------------------------

/** Step aside of an attack that comes at the moment `at`. */
const dodge = (t: number, at: number) => windowed(t, at - 0.22, at + 0.3, 0.15) * 0.4;

function auraPassive(): SpellScene {
  const mage: Pt = [0.5, 0.5];
  const near: Pt = [-0.5, -1.5];
  const out: Pt = [2.5, 4.5];
  const into: Pt = [2.5, 0.5];
  const archer: Pt = [5.5, -3.5];
  const hit = 0.8;
  const go = 1.3;
  const inside = 2.2;
  const miss = 3.1;
  const end = 4.8;
  return {
    color,
    board: 18,
    focus: [1.6, -0.6],
    zoom: 1.12,
    lead: 1,
    length: end + 0.2,
    single: true,
    poster: miss,
    draw(k, t) {
      k.introUntil = 0.2;
      aura(k, mage, CELLS.near, windowed(t, -0.8, end + 1, 0.4));
      k.mage(mage);
      pack(k, mage, 0.6 + 0.4 * Math.sin(t * 5));
      k.pal(near);
      const p = blend(out, into, seg(t, go, inside));
      const side = dodge(t, miss);
      k.pal([p[0] - side, p[1] - side], { hits: [hit] });
      k.foe(archer);
      arrowTo(k, arcPath([...archer, 0.6], [...out, 0.45], 0.5), hit, 0.6);
      shock(k, out, 0.7, hit, RED, 7);
      arrowPast(k, [...archer, 0.6], [...into, 0.5], miss);
      shock(k, into, 0.8, inside, color, 8);
      k.badges(mage, [{ icon: 'shield', at: -0.3, until: end }]);
      k.badges(near, [{ icon: 'shield', at: -0.3, until: end }]);
      k.badges(p, [
        { icon: 'hit', at: hit, until: go + 0.4, color: RED },
        { icon: 'shield', at: inside, until: end },
      ]);
      k.tell(mage, 0, end, 'shield', 'Уклонение +1', 'Заклинателю и союзникам в ауре');
    },
  };
}

/** Everybody of the wide scenes stands on the same board, the caster at its lower left. */
const FAR = {
  mage: [-1.5, 11.5] as Pt,
  board: 50,
  focus: [-0.9, 9.6] as Pt,
  zoom: 1.2,
  wide: { focus: [0, 0] as Pt, zoom: 0.55 },
};
const from = (dx: number, dy: number): Pt => [FAR.mage[0] + dx, FAR.mage[1] + dy];
const reach = (p: Pt) => Math.hypot(p[0] - FAR.mage[0], p[1] - FAR.mage[1]);
/** Long distance: everything beyond the medium one that fits into the frame. */
const LONG = 28;

function auraSpread(): SpellScene {
  const pals = [from(1, -1), from(4, -4), from(2, -10), from(10, -5), from(8, -13), from(6, -21)];
  const go = 0.35;
  const end = 3.8;
  return {
    color,
    board: FAR.board,
    focus: FAR.focus,
    zoom: FAR.zoom,
    camera: [{ at: 0, ...FAR.wide }],
    length: end + 0.2,
    crit: true,
    poster: 2.6,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, FAR.mage);
      const r = k.crit ? LONG : CELLS.medium;
      const grow = seg(t, go, go + 1, easeOut);
      const now = lerp(CELLS.near, r, grow);
      const wave = decay(t, go, 1.4);
      aura(k, FAR.mage, now, windowed(t, -1.6, end + 1, 0.3), { dense: wave });
      k.mage(FAR.mage);
      pack(k, FAR.mage, 0.6 + wave);
      k.lamp(...FAR.mage, 1, color, wave * 1.5);
      pals.forEach((p) => {
        k.pal(p);
        // The moment when the edge of the field gets here.
        const d = reach(p);
        const at = d <= CELLS.near ? -1 : go + 1 - Math.cbrt(1 - clamp01(d / r));
        if (d <= r + 0.4) k.badges(p, [{ icon: 'shield', at, until: end + 1 }]);
      });
      k.tell(
        FAR.mage,
        go + 0.2,
        end,
        'shield',
        k.crit ? 'Дальняя Дистанция' : 'Средняя Дистанция',
        'радиус ауры до следующего хода',
      );
    },
  };
}

function auraResist(): SpellScene {
  const mage: Pt = [-0.5, 0.5];
  const pals: Pt[] = [
    [0.5, -0.5],
    [0.5, 2.5],
  ];
  const foe: Pt = [6.5, -2.5];
  const types = ['#6fd3ff', '#8fd14f', FLAME];
  const pick = 0.75;
  const hits = [1.9, 2.8];
  const end = 4.4;
  return {
    color,
    board: 16,
    focus: [1.4, -0.4],
    zoom: 1.2,
    length: end + 0.2,
    crit: true,
    poster: hits[0] + 0.06,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      // The field tries the spectra one by one and stays with fire.
      const now = Math.min(2, Math.max(0, Math.floor((t + 0.5) / 0.4)));
      const tone = t < -0.5 ? color : types[now];
      const flare = hits.reduce((v, at) => v + decay(t, at, 0.5), 0);
      aura(k, mage, CELLS.near, windowed(t, -1.6, end + 1, 0.3), {
        tone,
        dense: 0.4 * seg(t, pick, pick + 0.3) + flare * 0.5,
      });
      k.mage(mage);
      pack(k, mage, 1);
      orb(k, [mage[0] - 0.42, mage[1] + 0.1, 1.18], 0.13, tone, seg(t, -0.6, -0.4));
      k.foe(foe);
      shock(k, mage, 2.6, pick, FLAME, 14);
      const shell = k.crit ? 0.9 : 0.5;
      pals.forEach((p, j) => {
        k.pal(p);
        k.glass(
          ...p,
          0,
          0.95,
          0.95,
          FLAME,
          seg(t, pick, pick + 0.3) * 0.25 + decay(t, hits[j], 0.6) * shell,
        );
        const goal: P3 = [p[0] + 0.5, p[1] - 0.1, 0.5];
        shot(k, arcPath([...foe, 0.7], goal, 0.7), hits[j] - 0.5, hits[j], 0.2, FLAME);
        // The flame breaks on the field instead of the ally.
        blast(k, [goal[0], goal[1]], 0.3, hits[j], FLAME, 18);
        k.badges(p, [{ icon: 'flame', at: pick, until: end, color: FLAME }]);
      });
      k.badges(mage, [{ icon: 'flame', at: pick, until: end, color: FLAME }], 0.25);
      k.tell(
        mage,
        pick,
        end,
        'flame',
        k.crit ? 'Сопротивление +6' : 'Сопротивление +3',
        'к выбранному урону, всем в ауре',
        FLAME,
      );
    },
  };
}

function auraBoost(): SpellScene {
  const mage: Pt = [-0.5, 0.5];
  const pals: Pt[] = [
    [0.5, -0.5],
    [0.5, 2.5],
  ];
  const foes: Pt[] = [
    [6.5, -2.5],
    [6.5, 0.5],
  ];
  const go = 0.2;
  const misses = [1.5, 1.8, 2.6, 2.9];
  const end = 4;
  return {
    color,
    board: 16,
    focus: [1.4, -0.2],
    zoom: 1.2,
    length: end + 0.2,
    crit: true,
    poster: misses[1],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const strong = seg(t, go, go + 0.5);
      aura(k, mage, CELLS.near, windowed(t, -1.6, end + 1, 0.3), {
        dense: strong * (k.crit ? 1 : 0.6),
      });
      shock(k, mage, 2.8, go, color, 18);
      const own = dodge(t, misses[1]);
      k.mage([mage[0] - own, mage[1] - own]);
      pack(k, [mage[0] - own, mage[1] - own], 0.7 + strong * 0.6);
      foes.forEach((p) => k.foe(p));
      const goals = [pals[0], mage, pals[1], pals[0]];
      misses.forEach((at, j) => arrowPast(k, [...foes[j % 2], 0.6], [...goals[j], 0.5], at));
      pals.forEach((p, j) => {
        const side = misses.reduce((v, at, q) => v + (goals[q] === p ? dodge(t, at) : 0), 0);
        k.pal([p[0] - side, p[1] - side]);
        k.badges(p, [
          { icon: 'shield', at: -1.3 + j * 0.1, until: end },
          { icon: 'shield', at: go + 0.3, until: end },
          ...(k.crit ? [{ icon: 'shield' as const, at: go + 0.45, until: end }] : []),
        ]);
      });
      k.tell(
        mage,
        go + 0.2,
        end,
        'shield',
        k.crit ? 'ещё Уклонение +2' : 'ещё Уклонение +1',
        'поверх обычного +1 ауры',
      );
    },
  };
}

// ---- Scout Eye -----------------------------------------------------------------

function nightVision(): SpellScene {
  const foes = [from(4, -3), from(3, -11), from(12, -8), from(7, -20)];
  const go = 0.3;
  const end = 4.4;
  const night = '#070609';
  return {
    color,
    board: FAR.board,
    focus: FAR.focus,
    zoom: FAR.zoom,
    camera: [{ at: 0, ...FAR.wide }],
    length: end + 0.2,
    crit: true,
    poster: 2.6,
    draw(k, t) {
      k.introUntil = -0.4;
      const wave = seg(t, go, go + 1.5, linear) * LONG;
      const seen = (p: Pt) => clamp01((wave - reach(p)) / 2.5);
      const clear = k.crit ? 0.6 : 0.34;
      k.tint = (x, y) => {
        const v = seen([x, y]);
        const rim = v > 0 && v < 1 ? 0.35 : 0;
        return v > 0.02 ? [k.crit ? '#6fb4c8' : '#3d7488', clear * v + rim] : [night, 0.86];
      };
      prelude(k, FAR.mage);
      k.mage(FAR.mage);
      const eye = lens(k, FAR.mage, seg(t, -0.6, go) * 1.4);
      glow(k, eye, 1.6, color, decay(t, go, 1));
      foes.forEach((p) => {
        const v = seen(p);
        k.foe(p, { tint: [night, (1 - v) * 0.92], name: '' });
        k.badges(p, [{ icon: 'eye', at: v > 0.6 ? -9 : 99, until: end + 1 }]);
      });
      k.say(FAR.mage, 'Ни зги не видно', -1.4, -0.3, TEAM.mage);
      k.tell(
        FAR.mage,
        go + 0.3,
        end,
        'eye',
        k.crit ? 'Ночное Зрение (2)' : 'Ночное Зрение (1)',
        'на Дальнюю Дистанцию, 10 раундов',
      );
    },
  };
}

function findHidden(): SpellScene {
  const foes = [from(5, -4), from(2, -12), from(12, -9), from(6, -21)];
  const pulses = [0.3, 2.2];
  const end = 4.4;
  return {
    color,
    board: FAR.board,
    focus: FAR.focus,
    zoom: FAR.zoom,
    camera: [{ at: 0, ...FAR.wide }],
    length: end + 0.2,
    crit: true,
    poster: 1.75,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Раунд 1', actions: 1 },
        { at: pulses[1] - 0.2, label: 'Раунд 2', actions: 0 },
      ]);
      prelude(k, FAR.mage);
      const r = k.crit ? LONG : CELLS.medium;
      k.mage(FAR.mage);
      const eye = lens(k, FAR.mage, 1);
      k.area(
        FAR.mage,
        r,
        windowed(t, 0, end + 1, 0.3) * 0.6,
        seg(t, pulses[0], pulses[0] + 1.3, linear),
      );
      for (const at of pulses) {
        const u = seg(t, at, at + 1.3, linear);
        glow(k, eye, 1.4, color, decay(t, at, 0.6));
        for (const lag of [0, 0.05, 0.1])
          halo(k, FAR.mage, 0.3, (u - lag) * r, color, u < 1 ? 0.9 - lag * 6 : 0, 0.13);
      }
      foes.forEach((p, j) => {
        const inside = reach(p) <= r;
        const at = pulses[0] + (reach(p) / r) * 1.3;
        const shown = inside ? seg(t, at, at + 0.2) : 0;
        const q: Pt = [p[0] + Math.sin(t * 0.9 + j * 2) * 0.5, p[1]];
        k.foe(q, { alpha: 0.06 + shown * 0.94, name: '' });
        // The viewer follows a faint outline until the eye finds them.
        k.glass(...q, 0, 0.72, 0.75, RED, (1 - shown) * 0.28);
        if (!inside) return;
        shock(k, q, 1.3, at, color, 8);
        k.badges(q, [{ icon: 'eye', at, until: end + 1 }]);
      });
      k.tell(
        FAR.mage,
        pulses[0] + 0.4,
        end,
        'eye',
        k.crit ? 'Видно на Дальней' : 'Видно на Средней',
        'Невидимые и скрытые тьмой, 2 раунда',
      );
    },
  };
}

/** Line of light that runs over a cube from top to bottom and back. */
function scan(k: Stage, [x, y]: Pt, from_: number, to: number) {
  const on = windowed(k.t, from_, to, 0.15);
  if (on <= 0) return;
  const z = 0.36 + 0.36 * Math.cos((k.t - from_) * 5);
  const w = 0.42;
  beam(
    k,
    [
      [x - w, y + w, z],
      [x + w, y + w, z],
      [x + w, y - w, z],
    ],
    color,
    0.06,
    on,
    x + y + 0.35,
  );
  k.glass(x, y, 0, 0.86, 0.82, color, on * 0.35);
}

const TARGET = from(5, -20);
const CLOSE: Pt = [TARGET[0] - 0.7, TARGET[1] - 0.5];

function findWeakness(): SpellScene {
  const [x, y] = TARGET;
  const found = 2.3;
  const end = 4.4;
  return {
    color,
    board: FAR.board,
    ...FAR.wide,
    camera: [{ at: 0.35, focus: CLOSE, zoom: 1.9 }],
    length: end + 0.2,
    crit: true,
    poster: found + 0.4,
    draw(k, t) {
      k.introUntil = 0.4;
      prelude(k, FAR.mage);
      k.mage(FAR.mage);
      const eye = lens(k, FAR.mage, 1);
      const u = seg(t, 0, 0.4, linear);
      const goal: P3 = [x - 0.2, y + 0.36, 0.45];
      beam(k, [eye, eye.map((v, j) => lerp(v, goal[j], u)) as P3], color, 0.05, t > 0 ? 0.7 : 0, 5);
      k.foe(TARGET, { name: 'Цель' });
      scan(k, TARGET, 0.9, found);
      // A crack in the front face that nobody could see from this far.
      const open = seg(t, found - 0.1, found + 0.25);
      const crack: P3[] = [
        [x - 0.24, y + 0.36, 0.62],
        [x - 0.08, y + 0.36, 0.46],
        [x - 0.14, y + 0.36, 0.34],
        [x + 0.06, y + 0.36, 0.14],
      ];
      const pulse = 0.75 + 0.25 * Math.sin(t * 9);
      beam(k, crack, '#ffc65c', k.crit ? 0.09 : 0.06, open * pulse, x + y + 0.5);
      glow(k, [x - 0.1, y + 0.4, 0.4], k.crit ? 1.2 : 0.8, '#ffc65c', open * pulse);
      shock(k, TARGET, 1, found, '#ffc65c', 9);
      k.badges(TARGET, [{ icon: 'eye', at: found, until: end + 1 }]);
      k.tell(
        TARGET,
        0.9,
        end,
        'eye',
        k.crit ? 'Бонус +4' : 'Бонус +2',
        'к броску Поиска Слабого Места',
      );
      k.tell(
        TARGET,
        found,
        end,
        'hit',
        'Точное Действие',
        'доступно, если место найдено',
        '#ffc65c',
      );
    },
  };
}

function readState(): SpellScene {
  const other: Pt = [TARGET[0] + 1.5, TARGET[1] - 1.5];
  const done = [1.9, 2.5];
  const end = 4.6;
  return {
    color,
    board: FAR.board,
    ...FAR.wide,
    camera: [{ at: 0.35, focus: [CLOSE[0] + 0.4, CLOSE[1] - 1.2], zoom: 1.6 }],
    length: end + 0.2,
    crit: true,
    poster: done[1] + 0.4,
    draw(k, t) {
      k.introUntil = 0.4;
      prelude(k, FAR.mage);
      k.mage(FAR.mage);
      const eye = lens(k, FAR.mage, 1);
      const list = [
        { p: TARGET, health: [5, 3], will: [3, 1] },
        { p: other, health: [4, 4], will: [4, 2] },
      ];
      list.forEach(({ p, health, will }, j) => {
        k.foe(p, { name: 'Цель' });
        if (j > 0 && !k.crit) return;
        const u = seg(t, j * 0.1, 0.4 + j * 0.1, linear);
        const goal: P3 = [p[0] - 0.2, p[1] + 0.36, 0.4];
        const head = eye.map((v, q) => lerp(v, goal[q], u)) as P3;
        beam(k, [eye, head], color, 0.05, t > 0 ? 0.7 : 0, 5);
        scan(k, p, 0.9 + j * 0.2, done[j]);
        const on = windowed(t, done[j], end + 1, 0.2);
        k.units(p, health[0], health[1], 'health', on, { z: 1.2 });
        k.units(p, will[0], will[1], 'will', on, { z: 1.62 });
        shock(k, p, 0.9, done[j], color, 8);
      });
      k.tell(
        TARGET,
        done[0],
        end,
        'eye',
        'Здоровье и Воля',
        k.crit ? 'точный остаток, сразу у 2 целей' : 'точный остаток у цели',
      );
    },
  };
}

function burningGaze(): SpellScene {
  const mage: Pt = [-1.5, 0.5];
  const foe: Pt = [0.5, 0.5];
  const off = 1.3;
  const end = 3.2;
  return {
    color: FLAME,
    board: 12,
    focus: [-0.9, -0.2],
    zoom: 1.75,
    length: end + 0.2,
    crit: true,
    poster: 0.55,
    shakes: [{ at: 0.1, power: 0.07 }],
    draw(k, t) {
      k.introUntil = -0.2;
      prelude(k, mage, CELLS.near);
      k.mage(mage);
      const eye = lens(k, mage, seg(t, -0.8, 0) * 1.6 * (1 - seg(t, off, off + 0.3)));
      const on = windowed(t, 0.05, off, 0.1);
      const sway = Math.sin(t * 7) * 0.16;
      const goal: P3 = [foe[0] - 0.35, foe[1] + sway, 0.42];
      const wide = (k.crit ? 0.3 : 0.17) * (0.85 + 0.15 * Math.sin(t * 50));
      beam(k, [eye, goal], FLAME, wide, on, foe[0] + foe[1] + 0.05);
      glow(k, eye, 1.1, FLAME, on);
      // A critical beam goes through and burns the board behind.
      if (k.crit)
        beam(
          k,
          [
            [foe[0] + 0.35, foe[1] + sway, 0.36],
            [4.5, 0.5, 0.02],
          ],
          FLAME,
          wide * 0.7,
          on,
          2,
        );
      k.tint = k.crit
        ? (x, y) =>
            Math.abs(y - 0.5) < 0.4 && x > 1 && x < 5
              ? heat(t, [2.5, 0.5], 2.6, 0.2, '#ff9a3c', '#7a2416', 3)(x, y)
              : null
        : heat(t, foe, 0.4, 0.4, '#ff9a3c', '#7a2416', 2.6);
      k.foe(foe, { hits: [0.12, 0.5, 0.9], tint: ['#ffb060', on * 0.45] });
      embers(k, [...foe, 0.4], 0.4, '#ffc27a', on * 1.2, 16);
      for (let j = 0; j < 3; j++)
        fire(
          k,
          foe[0] + 0.4 - j * 0.35,
          foe[1] + 0.42,
          windowed(t, 0.3, end - 0.4, 0.4) * 0.45,
          j + 3,
        );
      blast(k, [foe[0] - 0.4, foe[1]], 0.2, 0.1, FLAME, 14);
      k.badges(foe, [{ icon: 'flame', at: 0.12, until: end }]);
      k.tell(foe, 0.12, end, 'flame', '{1}', 'урон огнём на Ближней Дистанции');
    },
  };
}

function steadyAim(): SpellScene {
  const mage: Pt = [-4.5, 2.5];
  const foes: Pt[] = [
    [3.5, -1.5],
    [3.5, 2.5],
  ];
  const hits = [1.3, 2.9];
  const end = 4.5;
  return {
    color,
    board: 18,
    focus: [-0.4, 0.4],
    zoom: 1.12,
    lead: 1,
    length: end + 0.2,
    single: true,
    poster: hits[0] - 0.18,
    draw(k, t) {
      k.introUntil = -0.2;
      k.mage(mage);
      const eye = lens(k, mage, 1);
      foes.forEach((p, j) => {
        const hit = hits[j];
        // They sidestep at the last moment, and the shot turns after them.
        const step = seg(t, hit - 0.5, hit - 0.15) * 1.2;
        const now: Pt = [p[0], p[1] - step];
        k.foe(now, { hits: [hit] });
        const old = arcPath([...mage, 0.8], [...p, 0.45], 0.5);
        const path: Path = (u) => {
          const q = old(u);
          return [q[0], q[1] - 1.2 * seg(u, 0.45, 1), q[2]];
        };
        const lock = windowed(t, hit - 1.3, hit, 0.15);
        aim(k, old, seg(t, hit - 1.3, hit - 0.9), lock * 0.35, TEAM.ink);
        beam(k, [eye, [now[0] - 0.36, now[1], 0.45]], color, 0.035, lock * 0.8);
        k.spot([p[0], p[1] - 1], windowed(t, hit - 0.45, hit + 0.5, 0.15));
        shot(k, path, hit - 0.7, hit, 0.2, TEAM.mage);
        shock(k, now, 1, hit, TEAM.mage, 14);
        k.badges(now, [{ icon: 'hit', at: hit, until: end }]);
      });
      k.tell(mage, 0, end, 'eye', '+1 к попаданию', 'каждой атаке, без Действий');
    },
  };
}

// ---- Ultralight Blade ----------------------------------------------------------

/** Light left in the front face of a cube by the cut number `j`. */
function scar(k: Stage, [x, y]: Pt, j: number, alpha: number, tone: string) {
  const tilt = (hash(j, 71) - 0.5) * 0.7;
  const z = 0.36 + (hash(j, 72) - 0.5) * 0.3;
  const side = j % 2;
  const end = (s: number): P3 => {
    const up = Math.min(0.68, Math.max(0.04, z + s * tilt * 0.5));
    return side ? [x + 0.36, y - s * 0.33, up] : [x + s * 0.33, y + 0.36, up];
  };
  beam(k, [end(-1), end(1)], tone, 0.05, alpha, x + y + 0.4);
}

function spinCut(): SpellScene {
  const mage: Pt = [0.5, 0.5];
  const go = 0.15;
  const spin = 0.75;
  const list: Pt[] = [
    [2.5, 0.5],
    [1.5, 2.5],
    [-1.5, 0.5],
    [0.5, -1.5],
  ];
  const pal: Pt = [-0.5, 2.5];
  const end = 3.4;
  const start = -0.6;
  const reached = list.map(([x, y]) => {
    const a = Math.atan2(y - mage[1], x - mage[0]) - start;
    return go + (((a + Math.PI * 4) % (Math.PI * 2)) / (Math.PI * 2)) * spin;
  });
  return {
    color,
    board: 14,
    focus: [0, 0],
    zoom: 1.4,
    length: end + 0.2,
    crit: true,
    poster: go + spin * 0.6,
    shakes: reached.map((at) => ({ at, power: 0.06 })),
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage, CELLS.near);
      const turns = k.crit ? 2 : 1;
      const step = Math.PI / 4;
      const cuts: Cut[] = Array.from({ length: 8 * turns }, (_, j) => ({
        at: go + (j / 8) * spin,
        a: start + j * step,
        turn: step * 1.5,
        z: 0.4,
      }));
      const u = seg(t, go, go + spin * turns, linear);
      k.mage(mage, { dx: u > 0 && u < 1 ? Math.sin(t * 40) * 0.03 : 0 });
      const a = start + u * Math.PI * 2 * turns;
      if (u > 0 && u < 1) fencer(k, mage, [], 2.4, a);
      else fencer(k, mage, [], 2.4, 0.9);
      cuts.forEach((c) => trail(k, mage, c));
      halo(k, mage, 0.4, 2.35, color, windowed(t, go, go + spin * turns + 0.35, 0.3) * 0.7, 0.06);
      list.forEach((p, j) => {
        const at = reached[j];
        k.foe(p, { hits: k.crit ? [at, at + spin] : [at] });
        scar(k, p, j * 2, decay(t, at, 1.8), color);
        shock(k, p, 0.7, at, '#d6f3ff', 7);
        k.badges(p, [{ icon: 'hit', at, until: end }]);
      });
      k.pal(pal);
      k.lamp(...mage, 0.5, color, windowed(t, go, go + spin * turns, 0.2));
      k.tell(mage, go + 0.2, end, 'hit', '{1}', 'режущий урон каждой выбранной цели');
    },
  };
}

/** Piece of the circle drawn by the spinning blade. */
function trail(k: Stage, [x, y]: Pt, { at, a, turn, z = 0.4 }: Cut) {
  const on = decay(k.t, at, 0.45);
  if (on <= 0) return;
  const arc = (r: number) =>
    Array.from({ length: 9 }, (_, j): P3 => {
      const b = a + (turn * j) / 8;
      return [x + Math.cos(b) * r, y + Math.sin(b) * r, z];
    });
  const depth = x + y + Math.sign(Math.cos(a + turn / 2 - Math.PI / 4)) * 1.2;
  k.add(depth, () => {
    k.ctx.globalAlpha = on * 0.55;
    const flat = (r: number) => arc(r).map((q) => k.p(...q));
    k.poly([...flat(2.35), ...flat(2.35 - 1.1 * on).reverse()], color);
  });
  beam(k, arc(2.35), color, 0.08 * on, on, depth + 0.01);
}

function flurry(): SpellScene {
  const mage: Pt = [-1, 0.5];
  const foe: Pt = [0.5, 0.5];
  const first = [0, 1, 2, 3, 4].map((j) => 0.2 + j * 0.19);
  const more = first.map((at) => at + 2);
  const weak = 1.5;
  const end = 4.8;
  const GOLD = '#ffc65c';
  return {
    color,
    board: 12,
    focus: [-0.8, -0.2],
    zoom: 1.7,
    length: end + 0.2,
    crit: true,
    poster: more[3],
    shakes: [...first, ...more].map((at) => ({ at, power: 0.05 })),
    draw(k, t) {
      k.introUntil = -0.2;
      k.steps([
        { at: -9, label: 'Серия', actions: 3 },
        { at: weak, label: 'Если есть Уязвимость', actions: 0 },
      ]);
      prelude(k, mage, CELLS.near);
      const all = [...first, ...more];
      const push = all.reduce((v, at) => v + thrust(t, at, 0.06, 0.02, 0.1), 0);
      const at: Pt = [mage[0] + Math.min(1, push) * 0.15, mage[1]];
      k.mage(at);
      const cuts = all.map(
        (c, j): Cut => ({
          at: c,
          a: j % 2 ? 0.95 : -0.95,
          turn: j % 2 ? -1.9 : 1.9,
          z: 0.2 + (j % 3) * 0.22,
        }),
      );
      fencer(k, at, cuts, 1.9);
      k.foe(foe, { hits: all });
      // Weakness to cuts: the whole body shows golden cracks.
      const open = seg(t, weak, weak + 0.3) * (1 - seg(t, end - 0.4, end));
      k.glass(...foe, 0, 0.8, 0.78, GOLD, open * 0.6);
      all.forEach((c, j) => {
        scar(k, foe, j + 3, decay(t, c, 2.4), j < 5 ? color : GOLD);
        shock(k, foe, 0.6, c, j < 5 ? '#d6f3ff' : GOLD, 6);
        if (k.crit) glow(k, [...foe, 0.4], 1.3, '#ffffff', decay(t, c, 0.12) * 0.7);
      });
      blast(k, foe, 0.3, more[4], GOLD, 20);
      k.badges(foe, [
        { icon: 'hit', at: first[0], until: end },
        { icon: 'hit', at: more[0], until: end, color: GOLD },
      ]);
      k.tell(foe, first[0], end, 'hit', '{1}', 'режущий урон серией ударов');
      k.tell(foe, more[0], end, 'hit', 'ещё {1}', 'если цель Уязвима к этому урону', GOLD);
    },
  };
}

function threeCuts(): SpellScene {
  const mage: Pt = [-1, 0.5];
  const foe: Pt = [0.5, 0.5];
  const times = [0.15, 0.4, 0.65];
  const end = 2.8;
  return {
    color,
    board: 12,
    focus: [-0.8, -0.2],
    zoom: 1.75,
    length: end + 0.2,
    crit: true,
    poster: times[1] + 0.06,
    shakes: times.map((at) => ({ at, power: 0.05 })),
    draw(k, t) {
      k.introUntil = -0.2;
      prelude(k, mage, CELLS.near);
      const step = seg(t, -0.05, 0.15) * (1 - seg(t, 1.2, 1.7)) * 0.15;
      k.mage([mage[0] + step, mage[1]]);
      const cuts = times.map(
        (at, j): Cut => ({
          at,
          a: j % 2 ? 1 : -1,
          turn: j % 2 ? -2 : 2,
          z: [0.25, 0.65, 0.45][j],
        }),
      );
      fencer(k, [mage[0] + step, mage[1]], cuts, k.crit ? 2.4 : 1.9);
      k.foe(foe, { hits: times });
      times.forEach((at, j) => {
        scar(k, foe, j * 3 + 1, decay(t, at, 1.8), color);
        shock(k, foe, 0.8, at, '#d6f3ff', k.crit ? 14 : 7);
      });
      if (k.crit) blast(k, foe, 0.5, times[2], color, 22);
      k.badges(foe, [{ icon: 'hit', at: times[0], until: end }]);
      k.tell(foe, times[0], end, 'hit', '{1}', 'режущий урон на Ближней Дистанции');
    },
  };
}

function parry(): SpellScene {
  const mage: Pt = [-0.9, 0.5];
  const foe: Pt = [0.7, 0.5];
  const hit = 1.1;
  const end = 3;
  return {
    color,
    board: 12,
    focus: [-0.7, -0.3],
    zoom: 1.75,
    length: end + 0.2,
    crit: true,
    poster: hit + 0.04,
    shakes: [{ at: hit, power: 0.09 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const ready = seg(t, 0, 0.35);
      k.mage(mage);
      k.glass(
        ...mage,
        0,
        0.95,
        0.95,
        color,
        windowed(t, 0.05, hit + 0.5, 0.2) * (k.crit ? 0.6 : 0.35),
      );
      // The blade meets the blow in the air and turns it to the ground.
      fencer(k, mage, [{ at: hit, a: -0.9, turn: 1.7, z: 0.75 }], 1.5, lerp(0.9, -0.7, ready));
      const up = seg(t, 0.3, 0.8);
      const down = seg(t, hit - 0.16, hit, linear);
      const slide = seg(t, hit, hit + 0.3);
      const lean = thrust(t, hit, 0.16, 0.25, 0.4);
      const away = k.crit ? seg(t, hit, hit + 0.3, easeOut) * 0.9 : 0;
      const at: Pt = [foe[0] - lean * 0.25 + away, foe[1]];
      k.foe(at, { hits: k.crit ? [hit] : [] });
      sword(
        k,
        [at[0] - 0.4, at[1] + 0.3, 0.55],
        -0.9 - up * 0.5 - down * 1.2 - slide * 0.9,
        1,
        1.4,
      );
      const spark: P3 = [-0.1, 0.8, 0.85];
      glow(k, spark, 0.7, '#ffffff', decay(t, hit, 0.2));
      glow(k, spark, 1.2, color, decay(t, hit, 0.5) * 0.7);
      k.lamp(...spark, color, decay(t, hit, 0.6) * 0.8);
      shock(k, [spark[0], spark[1]], k.crit ? 1.6 : 1, hit, '#d6f3ff', k.crit ? 30 : 18);
      k.badges(mage, [{ icon: 'shield', at: 0.2, until: end }]);
      k.tell(
        mage,
        0.2,
        end,
        'shield',
        k.crit ? 'Уклонение +5' : 'Уклонение +3',
        'от следующей Атаки ближнего боя',
      );
    },
  };
}

// ---- Change of devices ---------------------------------------------------------

function changeDevice(): SpellScene {
  const mage: Pt = [-0.5, 0.5];
  const robot: Pt = [1.5, -1.5];
  const swap = 0.3;
  const wake = 2.4;
  const end = 4.6;
  return {
    color,
    board: 12,
    focus: [-0.2, -0.8],
    zoom: 1.75,
    length: end + 0.2,
    crit: true,
    poster: swap + 0.75,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Сменить', actions: 1 },
        { at: wake - 0.4, label: 'Или включить отключённое', actions: 1 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      const off = seg(t, swap, swap + 0.35);
      const on = seg(t, swap + 0.4, swap + 0.8);
      const side: Pt = [0.707, -0.707];
      gun(k, mage, side, 0, 0.55, 1 - off);
      if (k.crit) pack(k, mage, 1 - off, 1 - off);
      if (on > 0) {
        if (k.crit) arm(k, [mage[0], mage[1] - 0.05], 0.72, color, on, on);
        const at: P3 = [mage[0] + 0.45, mage[1] - 0.4, 0.5];
        sword(k, at, -0.95, on, 1.45 * on);
        glow(k, [at[0] + 0.2, at[1] - 0.1, 0.9], 0.8, color, 0.35 * on + decay(t, swap + 0.4, 0.8));
      }
      // One goes out in sparks, the other gathers from them.
      const mid: P3 = [mage[0] + 0.5, mage[1] - 0.5, 0.55];
      glow(k, mid, 1.5, color, windowed(t, swap, swap + 0.9, 0.35));
      embers(k, mid, 0.5, color, windowed(t, swap, swap + 1.2, 0.3) * 1.3, 22);
      halo(k, mage, 0.1 + on * 0.9, 0.75, color, windowed(t, swap, swap + 0.9, 0.25), 0.07);
      shock(k, mage, 1.1, swap + 0.45, color, 12);
      const power = seg(t, wake, wake + 0.4);
      shot(k, arcPath([...mage, 1], [...robot, 0.8], 1), wake - 0.4, wake, 0.16, color);
      reaper(k, robot, { power });
      shock(k, robot, 1.1, wake, color, 14);
      k.badges(
        robot,
        [
          { icon: 'off', at: -1.4, until: wake, color: RED },
          { icon: 'gear', at: wake, until: end },
        ],
        0.5,
      );
      k.tell(
        mage,
        swap + 0.4,
        wake,
        'gear',
        k.crit ? 'Сразу 2 смены' : 'Револьвер → Клинок',
        'активное гаснет, неактивное включается',
      );
      k.tell(robot, wake, end, 'gear', 'Снова в строю', 'отключённое Приспособление активно');
    },
  };
}

/** Shield Generator, Scout Eye, Ultralight Blade and the change of devices. */
export const wornScenes: Record<string, () => SpellScene> = {
  'генератор-щита-мк1-защитная-аура': auraPassive,
  'генератор-щита-мк1-защитная-аура-распространение': auraSpread,
  'генератор-щита-мк1-защитная-аура-сопротивление': auraResist,
  'генератор-щита-мк1-защитная-аура-усиление': auraBoost,
  'глаз-разведчик-мк1-активация-ночного-режима': nightVision,
  'глаз-разведчик-мк1-поиск-сокрытых': findHidden,
  'глаз-разведчик-мк1-поиск-уязвимостей': findWeakness,
  'глаз-разведчик-мк1-сжигающий-взгляд': burningGaze,
  'глаз-разведчик-мк1-сканирование-состояний': readState,
  'глаз-разведчик-мк1-точность': steadyAim,
  'сверхлегкий-клинок-м1-крутящийся-порез': spinCut,
  'сверхлегкий-клинок-м1-рассекающая-серия': flurry,
  'сверхлегкий-клинок-м1-серия-разрезов': threeCuts,
  'сверхлегкий-клинок-м1-стремительное-парирование': parry,
  'смена-приспособления': changeDevice,
};
