import {
  aim,
  arcPath,
  arrowPast,
  beam,
  blast,
  blend,
  debris,
  decay,
  embers,
  glow,
  halo,
  lightning,
  orb,
  prelude,
  ripple,
  shock,
  shot,
  sweep,
  sword,
  tetherLight,
  tracer,
} from '../fx';
import { arm, fencer, gun, plates, slab, SPARK } from '../machines';
import { CELLS, TEAM, type P3, type Pt, type Stage } from '../stage';
import { clamp01, easeOut, hash, lerp, phase, seg, thrust, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Magic Revolver, Prosthetic Arm, Energy Armour, communicators and the overload. */

const color = SPARK;
const HOT = '#ff8a4a';
const GOLD = '#ffc65c';
const RED = '#e2604f';
const linear = (u: number) => u;

const unit = (a: Pt, b: Pt): Pt => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
};

// ---- Magic Revolver --------------------------------------------------------------

function rapidFire(): SpellScene {
  const mage: Pt = [-5.5, 2.5];
  const foes: Pt[] = [
    [3.5, -3.5],
    [5.5, -0.5],
    [4.5, 3.5],
  ];
  const shots = [0.25, 0.8, 1.35];
  const end = 3.4;
  return {
    color,
    board: 20,
    focus: [-0.4, -0.3],
    zoom: 1.02,
    length: end + 0.2,
    crit: true,
    poster: shots[1] + 0.06,
    shakes: shots.map((at) => ({ at, power: 0.06 })),
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const kick = shots.reduce((v, at) => v + decay(t, at, 0.22), 0);
      const turn = seg(t, 0.45, 0.65) + seg(t, 1, 1.2);
      const low = Math.min(1, Math.floor(turn));
      const goal = blend(foes[low], foes[low + 1], turn - low);
      k.mage(mage, { dx: -kick * 0.07 });
      const muzzle = gun(k, mage, unit(mage, goal), kick);
      beam(k, [muzzle, [...goal, 0.45]], RED, 0.03, windowed(t, -1, shots[2], 0.15) * 0.8);
      foes.forEach((p, j) => {
        const hit = shots[j] + 0.1;
        const [ux, uy] = unit(mage, p);
        k.foe(p, { hits: [hit] });
        const nose: P3 = [mage[0] + ux * 1.08, mage[1] + uy * 1.08, 0.55];
        tracer(k, nose, [...p, 0.45], shots[j], color, k.crit ? 0.2 : 0.12);
        shock(k, p, k.crit ? 1.4 : 0.9, hit, color, k.crit ? 18 : 10);
        k.badges(p, [{ icon: 'hit', at: hit, until: end }]);
      });
      k.units(
        mage,
        3,
        3 - shots.filter((at) => t >= at).length,
        'ammo',
        windowed(t, -1.3, end, 0.2),
      );
      k.tell(foes[1], shots[0], end, 'hit', '{1}', 'колющий урон за каждый выстрел');
      k.tell(
        foes[1],
        shots[1],
        end,
        'gear',
        'От 1 до 3 патронов',
        'в одну цель или в разные',
        GOLD,
      );
    },
  };
}

function aimedShot(): SpellScene {
  const mage: Pt = [-5.5, 1.5];
  const foe: Pt = [5.5, -1.5];
  const fire = 0.35;
  const hit = fire + 0.1;
  const end = 2.8;
  return {
    color,
    board: 20,
    focus: [-0.6, -0.8],
    zoom: 1,
    camera: [{ at: hit, focus: [2.2, -1.4], zoom: 1.3 }],
    length: end + 0.2,
    crit: true,
    poster: fire + 0.09,
    shakes: [{ at: hit, power: 0.14 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const kick = decay(t, fire, 0.45) * 1.4;
      k.mage(mage, { dx: -kick * 0.08 });
      const muzzle = gun(k, mage, unit(mage, foe), kick);
      // The sight closes on the target, the charge gathers at the muzzle.
      const u = seg(t, -1.4, fire);
      const lock = windowed(t, -1.4, fire, 0.15);
      for (const s of [-1, 1])
        beam(k, [muzzle, [foe[0], foe[1] + s * 1.6 * (1 - u), 0.45]], RED, 0.035, lock * 0.8);
      halo(k, foe, 0.35, 1.8 - u * 1.1, RED, lock, 0.05);
      orb(k, muzzle, 0.04 + u * 0.16, color, lock);
      const back = seg(t, hit, hit + 0.25, easeOut) * (k.crit ? 0.7 : 0.35);
      const [ux, uy] = unit(mage, foe);
      const now: Pt = [foe[0] + ux * back, foe[1] + uy * back];
      k.foe(now, { hits: [hit] });
      tracer(k, muzzle, [...foe, 0.45], fire, color, k.crit ? 0.42 : 0.26);
      if (k.crit) tracer(k, [...foe, 0.45], [foe[0] + 3, foe[1] - 0.7, 0.3], hit, GOLD, 0.2);
      blast(k, foe, k.crit ? 1 : 0.5, hit, color, k.crit ? 28 : 16);
      k.units(mage, 3, t < fire ? 3 : 2, 'ammo', windowed(t, -1.3, end, 0.2));
      k.badges(now, [{ icon: 'hit', at: hit, until: end }]);
      k.tell(foe, hit, end, 'hit', '{1}', 'колющий урон, тратит 1 патрон');
    },
  };
}

/** Magazine of the revolver seen from the back: three chambers that light up. */
function drum(k: Stage, at: P3, r: number, loaded: number, spin: number, alpha: number) {
  if (alpha <= 0) return;
  glow(k, at, r * 2, color, 0.5 * alpha);
  k.add(at[0] + at[1] + 2, () => {
    const { ctx } = k;
    ctx.globalAlpha = alpha;
    ctx.translate(...k.p(...at));
    const disc = (x: number, y: number, size: number, tone: string) => {
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, 7);
      ctx.fill();
    };
    disc(0, 0.05, r * 1.04, '#2c343b');
    disc(0, 0, r, '#5b6873');
    disc(0, 0, r * 0.88, '#93a3b0');
    disc(0, 0, r * 0.14, '#3b444d');
    for (let j = 0; j < 3; j++) {
      const a = spin + (j / 3) * Math.PI * 2 - Math.PI / 2;
      const [x, y] = [Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5];
      disc(x, y, r * 0.29, '#20262b');
      const full = clamp01(loaded - j);
      disc(x, y, r * 0.24 * full, GOLD);
      disc(x, y, r * 0.11 * full, '#ffffff');
    }
  });
}

function reload(): SpellScene {
  const mage: Pt = [-0.5, 0.5];
  const click = [0.55, 1.15, 1.75];
  const end = 3.4;
  return {
    color,
    board: 10,
    focus: [-0.2, -0.8],
    zoom: 1.9,
    length: end + 0.2,
    crit: true,
    poster: 1.4,
    draw(k, t) {
      k.introUntil = -0.3;
      prelude(k, mage);
      k.mage(mage);
      gun(k, mage, [0.707, -0.707]);
      const count = k.crit ? 3 : 2;
      const times = click.slice(0, count);
      const loaded = times.reduce((v, at) => v + seg(t, at - 0.05, at + 0.1), 0);
      const spin = times.reduce((v, at) => v + seg(t, at + 0.1, at + 0.4), 0);
      const shut = seg(t, times[count - 1] + 0.4, times[count - 1] + 0.7);
      const place: P3 = [lerp(1.6, 1.2, shut), lerp(-1.6, -1.2, shut), 1 - shut * 0.1];
      const open = seg(t, -0.5, 0.1);
      drum(k, place, 0.72 * open, loaded, -spin * ((Math.PI * 2) / 3), open);
      times.forEach((at, j) => {
        // Bullets are made of the caster's own power.
        const a = -spin * ((Math.PI * 2) / 3) + (j / 3) * Math.PI * 2 - Math.PI / 2;
        const goal: P3 = [
          place[0] + Math.cos(a) * 0.22,
          place[1] - Math.cos(a) * 0.22,
          place[2] - Math.sin(a) * 0.45,
        ];
        shot(k, arcPath([...mage, 0.8], goal, 0.9), at - 0.45, at, 0.13, GOLD);
        glow(k, place, 1.3, GOLD, decay(t, at, 0.4) * 0.8);
      });
      shock(k, [mage[0] + 0.6, mage[1] - 0.6], 0.9, times[count - 1] + 0.7, color, 10);
      const got = times.filter((at) => t >= at).length;
      k.units(mage, 3, got, 'ammo', windowed(t, -1.3, end, 0.2));
      k.tell(
        mage,
        times[0],
        end,
        'gear',
        k.crit ? 'Все патроны' : '2 патрона',
        'снова в барабане Револьвера',
        GOLD,
      );
    },
  };
}

function retreat(): SpellScene {
  const mage: Pt = [-0.5, -0.5];
  const foe: Pt = [1.5, -0.5];
  const go = 0.1;
  const land = 0.65;
  const fire = 1.6;
  const end = 3.4;
  const to: Pt = [mage[0], mage[1] + CELLS.small];
  return {
    color,
    board: 16,
    focus: [0, 1.4],
    zoom: 1.3,
    lead: 2.2,
    length: end + 0.2,
    crit: true,
    borrows: 'трехзарядный-магический-револьвер-м1-прицельный-выстрел',
    poster: 0.42,
    draw(k, t) {
      k.introUntil = -0.9;
      k.steps([
        { at: -9, label: 'Враг промахнулся', actions: 0 },
        { at: -0.6, label: 'Отход', actions: 0 },
      ]);
      const miss = -0.9;
      const u = seg(t, go, land);
      const lean = windowed(t, miss - 0.25, miss + 0.3, 0.15) * 0.35;
      const at: Pt = [mage[0] - lean, lerp(mage[1], to[1], u)];
      k.strip(-1, 0, 1, CELLS.small, windowed(t, -0.7, land + 0.5, 0.25));
      // The swing passes in front of the caster.
      const swing = thrust(t, miss, 0.15, 0.1, 0.3);
      const down = seg(t, miss - 0.12, miss + 0.08, linear);
      k.foe([foe[0] - swing * 0.7, foe[1]], { hits: k.crit ? [fire + 0.1] : [] });
      sword(
        k,
        [foe[0] - 0.4 - swing * 0.7, foe[1] + 0.3, 0.55],
        -1.3 - down * 1.9 + seg(t, 0, 0.4) * 1.2,
        1,
        1.3,
      );
      sweep(k, [foe[0] - 0.7, foe[1]], 0.5, 1.3, 2.3, 1.7, miss - 0.06, TEAM.ink, 0.35);
      k.say(foe, 'Мимо!', miss + 0.15, -0.1, RED);
      if (t < 0.1) prelude(k, mage, 0, 0.9);
      for (let j = 0; j < 6; j++) {
        const gone = decay(t, go + j * 0.07, 0.5);
        k.cube([mage[0], lerp(mage[1], to[1], j / 6)], color, '', { alpha: gone * 0.35, name: '' });
      }
      const kick = k.crit ? decay(t, fire, 0.35) : 0;
      k.mage(at);
      const dir = unit(at, foe);
      const muzzle = gun(k, at, u > 0.02 && u < 0.98 ? [0, 1] : dir, kick);
      shock(k, mage, 0.9, go, color, 8);
      shock(k, to, 1.1, land, color, 10);
      k.tell(at, go + 0.2, end, 'speed', 'Малая Дистанция', 'разрыв с тем, кто промахнулся');
      if (!k.crit) return;
      beam(k, [muzzle, [...foe, 0.45]], RED, 0.035, windowed(t, land + 0.2, fire, 0.15) * 0.8);
      tracer(k, muzzle, [...foe, 0.45], fire, color, 0.24);
      blast(k, foe, 0.5, fire + 0.1, color, 16);
      k.units(at, 3, t < fire ? 3 : 2, 'ammo', windowed(t, land, end, 0.2));
      k.badges(foe, [{ icon: 'hit', at: fire + 0.1, until: end }]);
      k.tell(foe, fire + 0.1, end, 'hit', '{b1}', 'Прицельный Выстрел вдогонку');
    },
  };
}

// ---- Prosthetic Arm ----------------------------------------------------------------

const PUNCH = 'универсальный-протез-руки-м1-удар-рукой';

/** Burst of a punch that lands at the moment `at`. */
function impact(k: Stage, p: Pt, at: number, tone: string, power: number) {
  k.lamp(p[0] - 0.4, p[1], 0.5, tone, decay(k.t, at, 0.5) * (0.6 + power * 0.4));
  glow(k, [p[0] - 0.35, p[1] + 0.2, 0.4], 0.8 + power * 0.5, tone, decay(k.t, at, 0.35) * 0.8);
  shock(k, [p[0] - 0.3, p[1]], 1 + power, at, '#ffffff', 12 + Math.round(power * 14));
  debris(k, [p[0], p[1], 0.1], at, '#5a525e', 6 + Math.round(power * 8), 1.2 + power);
  sweep(k, [p[0] - 0.2, p[1]], 0.45, 0.9 + power * 0.5, -1.4, 2.8, at, tone, 0.35);
}

function punch(): SpellScene {
  const mage: Pt = [-1.5, 0.2];
  const foe: Pt = [0.5, 0.5];
  const hit = 0.45;
  const end = 2.6;
  return {
    color,
    board: 12,
    focus: [-0.9, -0.3],
    zoom: 1.75,
    length: end + 0.2,
    crit: true,
    poster: hit + 0.06,
    shakes: [{ at: hit, power: 0.12 }],
    draw(k, t) {
      k.introUntil = -0.2;
      prelude(k, mage, CELLS.near);
      const wind = seg(t, -0.5, 0.1) * (1 - seg(t, hit - 0.12, hit));
      const out = thrust(t, hit, 0.12, 0.25, 0.4);
      k.lift = ripple(t, foe, k.crit ? 2.4 : 1.2, hit, k.crit ? 0.5 : 0.25);
      k.mage([mage[0] - wind * 0.25, mage[1]]);
      arm(
        k,
        [mage[0] - wind * 0.25, mage[1]],
        lerp(0.72 - wind * 0.12, 1.5, out),
        color,
        1 + wind * 0.25,
      );
      const back = seg(t, hit, hit + 0.2, easeOut) * (k.crit ? 1 : 0.45);
      k.foe([foe[0] + back, foe[1]], { hits: [hit] });
      impact(k, foe, hit, color, k.crit ? 1 : 0.3);
      k.badges([foe[0] + back, foe[1]], [{ icon: 'hit', at: hit, until: end }]);
      k.tell(foe, hit, end, 'hit', '{1}', 'дробящий урон на Ближней Дистанции');
    },
  };
}

function attackMode(): SpellScene {
  const mage: Pt = [-1.5, 0.2];
  const foe: Pt = [0.5, 0.5];
  const on = 0.2;
  const next = 1.3;
  const hit = 2.2;
  const end = 4.3;
  return {
    color: HOT,
    board: 12,
    focus: [-0.9, -0.3],
    zoom: 1.7,
    length: end + 0.2,
    single: true,
    borrows: PUNCH,
    poster: hit + 0.06,
    shakes: [{ at: hit, power: 0.18 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Режим', actions: 1 },
        { at: next, label: 'Удар Рукой', actions: 1 },
      ]);
      prelude(k, mage);
      const hot = seg(t, on, on + 0.6);
      const wind = seg(t, next + 0.2, hit - 0.2) * (1 - seg(t, hit - 0.12, hit));
      const out = thrust(t, hit, 0.12, 0.3, 0.4);
      const at: Pt = [mage[0] - wind * 0.3, mage[1]];
      k.lift = ripple(t, foe, 2, hit, 0.4);
      k.mage(at);
      const size = 1 + hot * 0.55 + wind * 0.15;
      arm(k, at, lerp(0.8 - wind * 0.1, 1.4, out), hot > 0.5 ? HOT : color, size);
      const fist: P3 = [at[0] + 0.8, at[1] + 0.5, 0.4];
      embers(k, fist, 0.35, HOT, hot * 1.2, 14);
      k.lamp(...fist, HOT, hot * 0.6);
      shock(k, [fist[0], fist[1]], 1.2, on + 0.3, HOT, 16);
      const back = seg(t, hit, hit + 0.25, easeOut) * 0.8;
      k.foe([foe[0] + back, foe[1]], { hits: [hit] });
      impact(k, foe, hit, HOT, 0.8);
      k.badges([foe[0] + back, foe[1]], [{ icon: 'hit', at: hit, until: end }]);
      k.tell(mage, on + 0.4, hit, 'gear', 'Атакующий Режим', 'другие режимы отключены');
      k.tell(foe, hit, end, 'hit', '{1}', 'урон Удара Рукой вместо {b1}');
    },
  };
}

/** Long scenes of the arm: the fist flies along x to an enemy at the long distance. */
const ROCKET = {
  mage: [-9.5, 1.4] as Pt,
  foe: [10.5, 1.9] as Pt,
  board: 44,
  near: { focus: [-8.6, 0.6] as Pt, zoom: 1.5 },
  wide: { focus: [-1.1, -0.2] as Pt, zoom: 0.57 },
};
const FLY = ROCKET.foe[0] - ROCKET.mage[0] - 0.55;

/** Fist on a chain of light; `out` 0..1 is how far it has flown. */
function rocket(k: Stage, at: Pt, out: number, tone: string, size: number) {
  if (out <= 0.02) {
    arm(k, at, 0.72, tone, size);
    return;
  }
  const x = at[0] + lerp(0.72, FLY, out);
  const y = at[1] + 0.5;
  slab(k, [at[0] + 0.45, y, 0.2], [0.3, 0.24], 0.26, TEAM.machine, at[0] + y + 0.2);
  beam(
    k,
    [
      [at[0] + 0.6, y, 0.33],
      [x - 0.2, y, 0.33],
    ],
    tone,
    0.08,
    0.9,
    at[0] + y + 0.3,
  );
  const s = 0.55 * size;
  slab(k, [x, y, 0.33 - s / 2], [s, s], s, '#b9c6d0', x + y + 0.3);
  glow(k, [x, y, 0.4], 1.1 * size, tone, 0.7);
  k.lamp(x, y, 0.4, tone, 0.7);
}

function longMode(): SpellScene {
  const { mage, foe } = ROCKET;
  const on = 0.15;
  const next = 1.1;
  const hit = 2.3;
  const end = 4.3;
  return {
    color,
    board: ROCKET.board,
    ...ROCKET.near,
    camera: [{ at: next - 0.3, ...ROCKET.wide }],
    length: end + 0.2,
    single: true,
    borrows: PUNCH,
    poster: hit + 0.08,
    shakes: [{ at: hit, power: 0.1 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Режим', actions: 1 },
        { at: next, label: 'Удар Рукой', actions: 1 },
      ]);
      prelude(k, mage);
      const [x, y] = mage;
      const ready = seg(t, on, on + 0.5);
      k.mage(mage);
      k.strip(x + 0.5, 1, 22, 1, windowed(t, next, hit + 0.3, 0.3) * 0.6, seg(t, next, next + 0.7));
      const out = seg(t, next + 0.6, hit, (u) => u * u) - seg(t, hit + 0.35, hit + 0.95);
      rocket(k, mage, out, color, 1 + ready * 0.25);
      shock(k, [x + 0.7, y + 0.5], 1.1, on + 0.3, color, 14);
      embers(k, [x + 0.7, y + 0.5, 0.4], 0.3, color, windowed(t, on, next + 0.6, 0.2), 12);
      const back = seg(t, hit, hit + 0.2, easeOut) * 0.6;
      k.foe([foe[0] + back, foe[1]], { hits: [hit] });
      impact(k, foe, hit, color, 1);
      k.badges([foe[0] + back, foe[1]], [{ icon: 'hit', at: hit, until: end }]);
      k.tell(mage, on + 0.3, end, 'speed', 'Дальняя Дистанция', 'у Удара Рукой вместо Ближней');
      k.tell(foe, hit, end, 'hit', '{b1}', 'дробящий урон Удара Рукой');
    },
  };
}

/** Broad plate that the arm unfolds in front of the caster. */
function ward(k: Stage, [x, y]: Pt, open: number, flash: number) {
  if (open <= 0) return;
  slab(k, [x + 0.86, y + 0.2, 0.02], [0.1, 1.15 * open], 0.95 * open, '#b9c6d0', x + y + 1.4);
  k.lamp(x + 1, y + 0.2, 0.5, color, 0.4 * open + flash);
  const [l, r, h] = [y + 0.2 - 0.57 * open, y + 0.2 + 0.57 * open, 0.95 * open];
  beam(
    k,
    [
      [x + 0.92, l, 0.04],
      [x + 0.92, l, h],
      [x + 0.92, r, h],
      [x + 0.92, r, 0.04],
      [x + 0.92, l, 0.04],
    ],
    color,
    0.05 + flash * 0.05,
    open,
    x + y + 1.42,
  );
}

function guardMode(): SpellScene {
  const mage: Pt = [-1.3, 0.3];
  const foe: Pt = [1.1, 0.5];
  const on = 0.15;
  const hits = [1.6, 2.7];
  const end = 4;
  return {
    color,
    board: 12,
    focus: [-0.6, -0.2],
    zoom: 1.7,
    length: end + 0.2,
    single: true,
    poster: hits[0] + 0.04,
    shakes: hits.map((at) => ({ at, power: 0.06 })),
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const open = seg(t, on, on + 0.5);
      const flash = hits.reduce((v, at) => v + decay(t, at, 0.35), 0);
      k.mage(mage, { dx: -flash * 0.05 });
      arm(k, mage, 0.72, color, 1);
      ward(k, mage, open, flash);
      const swing = hits.reduce((v, at) => v + thrust(t, at, 0.14, 0.06, 0.35), 0);
      k.foe([foe[0] - swing * 0.3, foe[1]]);
      sword(k, [foe[0] - 0.35 - swing * 0.3, foe[1] + 0.35, 0.6], -1.3 - swing * 1.2, 1, 1.35);
      hits.forEach((at) => {
        const p: Pt = [mage[0] + 1, mage[1] + 0.4];
        shock(k, p, 0.8, at, '#d6f3ff', 16);
        glow(k, [...p, 0.6], 0.8, color, decay(t, at, 0.4));
      });
      shock(k, mage, 1.3, on + 0.35, color, 12);
      k.badges(mage, [{ icon: 'shield', at: on + 0.4, until: end }]);
      k.tell(mage, on + 0.4, end, 'shield', 'Уклонение +1', 'пока режим активен');
      k.tell(mage, on + 0.9, end, 'off', 'Другие режимы', 'отключены', RED);
    },
  };
}

function fullPower(): SpellScene {
  const { mage, foe } = ROCKET;
  const rounds = [1, 3.1];
  const hits = [1.9, 4.2];
  const miss = 3.3;
  const end = 5.8;
  return {
    color: GOLD,
    board: ROCKET.board,
    ...ROCKET.near,
    camera: [{ at: rounds[0] - 0.3, ...ROCKET.wide }],
    length: end + 0.2,
    single: true,
    borrows: 'универсальный-протез-руки-м1-режим-атакующий-режим',
    poster: hits[0] + 0.08,
    shakes: hits.map((at) => ({ at, power: 0.14 })),
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Режим', actions: 1 },
        { at: rounds[0], label: 'Раунд 1', actions: 0 },
        { at: rounds[1], label: 'Раунд 2', actions: 0 },
      ]);
      prelude(k, mage);
      const [x, y] = mage;
      const on = seg(t, 0.05, 0.6);
      const step = windowed(t, miss - 0.2, miss + 0.3, 0.15) * 0.5;
      const at: Pt = [x, y - step];
      k.mage(at);
      const out = hits.reduce(
        (v, h) => v + seg(t, h - 0.55, h, (u) => u * u) - seg(t, h + 0.25, h + 0.75),
        0,
      );
      rocket(k, at, out, t > 0.2 ? GOLD : color, 1 + on * 0.6);
      if (out < 0.02) ward(k, at, on * 0.9, 0);
      halo(k, at, 0.1, 0.85, GOLD, on * 0.8, 0.07);
      embers(k, [...at, 0.2], 0.6, GOLD, on * 1.2, 18);
      k.lamp(...at, 0.6, GOLD, on * 0.7);
      shock(k, mage, 1.8, 0.3, GOLD, 26);
      const back = hits.reduce((v, h) => v + seg(t, h, h + 0.2, easeOut) * 0.5, 0);
      const p: Pt = [foe[0] + back, foe[1]];
      k.foe(p, { hits });
      hits.forEach((h, j) => impact(k, [foe[0] + j * 0.5, foe[1]], h, GOLD, 1));
      arrowPast(k, [...foe, 0.6], [...mage, 0.5], miss);
      // The mode costs two units of Will.
      k.units(at, 3, t > -0.35 ? 1 : 3, 'will', windowed(t, -1.4, 0.8, 0.25));
      k.badges(
        p,
        hits.map((h) => ({ icon: 'hit' as const, at: h, until: end })),
      );
      k.badges(at, [{ icon: 'shield', at: rounds[0], until: end }], 0.1);
      k.tell(foe, hits[0], end, 'hit', '{b1}', 'урон Удара Рукой');
      k.tell(foe, hits[0] + 0.2, end, 'speed', 'Дальняя Дистанция', 'у Удара Рукой');
      k.tell(mage, hits[0] + 0.4, end, 'shield', 'Уклонение +1', 'все режимы сразу на 2 раунда');
    },
  };
}

// ---- Energy Armour -----------------------------------------------------------------

function defence(): SpellScene {
  const mage: Pt = [-1, 0.5];
  const foe: Pt = [0.8, 0.5];
  const on = 0.2;
  const hit = 1.9;
  const end = 4;
  return {
    color,
    board: 12,
    focus: [-0.7, -0.3],
    zoom: 1.75,
    length: end + 0.2,
    single: true,
    poster: hit + 0.05,
    shakes: [{ at: hit, power: 0.1 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const stored = t >= on + 0.4 && t < hit ? 1 : 0;
      const field = seg(t, on, on + 0.5) * (1 - seg(t, hit, hit + 0.12));
      k.mage(mage, { dx: decay(t, hit, 0.3) * -0.06 });
      plates(k, mage, 0.15);
      k.glass(...mage, 0, 1.12, 1.05, color, field * (0.7 + 0.15 * Math.sin(t * 5)));
      halo(
        k,
        mage,
        0.1 + 0.9 * seg(t, on, on + 0.6),
        0.9,
        color,
        windowed(t, on, on + 0.8, 0.2),
        0.08,
      );
      const swing = thrust(t, hit, 0.15, 0.08, 0.4);
      const raise = seg(t, 1, 1.5);
      k.foe([foe[0] - swing * 0.3, foe[1]]);
      sword(
        k,
        [foe[0] - 0.35 - swing * 0.3, foe[1] + 0.35, 0.6],
        -0.9 - raise * 0.4 - swing * 1.3,
        1,
        1.4,
      );
      // The stored unit is spent: the shell bursts and takes a part of the wound.
      for (let j = 0; j < 14; j++) {
        const age = t - hit;
        if (age < 0 || age > 0.9) break;
        const a = hash(j, 81) * Math.PI * 2;
        const v = 1 + hash(j, 82) * 1.6;
        const z = 0.2 + hash(j, 83) * 0.8 + age * 0.6 - age * age * 1.4;
        const q: P3 = [
          mage[0] + Math.cos(a) * (0.5 + v * age),
          mage[1] + Math.sin(a) * (0.5 + v * age),
          Math.max(0, z),
        ];
        beam(k, [q, [q[0] + 0.14, q[1] - 0.08, q[2] + 0.12]], color, 0.07, 1 - age / 0.9);
      }
      shock(k, mage, 1.5, hit, color, 18);
      k.units(mage, 1, stored, 'guard', windowed(t, -1.3, end, 0.2), { z: 1.45 });
      k.tell(mage, on + 0.4, end, 'shield', 'Защита +1', 'хранится, не больше одной');
      k.tell(
        mage,
        hit,
        end,
        'heart',
        'Повреждение −1',
        'Защита тратится, рана на уровень легче',
        '#ef6b78',
      );
    },
  };
}

function alloy(): SpellScene {
  const mage: Pt = [-1.5, 2.5];
  const gates = [
    { at: [0.5, 0.5] as Pt, h: 0.6, name: 'Нижняя' },
    { at: [2.5, -1.5] as Pt, h: 1.1, name: 'Средняя' },
    { at: [4.5, -3.5] as Pt, h: 1.6, name: 'Верхняя' },
  ];
  const one = 0.2;
  const two = 2;
  const end = 4.8;
  const step = 0.3;
  return {
    color,
    board: 16,
    focus: [1.4, -0.8],
    zoom: 1.22,
    lead: 1,
    length: end + 0.2,
    single: true,
    poster: two + 1.3,
    draw(k, t) {
      k.introUntil = 0.4;
      k.steps([
        { at: -9, label: 'Обычная связь', actions: 0 },
        { at: two - 0.2, label: 'За 2 Магических Соединения', actions: 0 },
      ]);
      const more = seg(t, two, two + 0.5);
      k.mage(mage);
      plates(k, mage, 0.3 + more * 0.35);
      halo(k, mage, 0.1, 0.8, color, 0.5 + more * 0.4, 0.06);
      if (more > 0) halo(k, mage, 0.1, 1.05, color, more * 0.9, 0.06);
      shock(k, mage, 1.4, two, color, 16);
      // Three thresholds of Endurance; every bonus is one more layer of light.
      k.column = (x, y) => {
        const gate = gates.find((g) => g.at[0] === x && g.at[1] === y);
        return gate ? { h: gate.h * seg(t, -0.9, -0.3), color: '#7d8791' } : null;
      };
      gates.forEach(({ at, h, name }, j) => {
        const starts = j === 0 ? [one, two + 0.3] : [two + 0.3 + j * 0.15];
        starts.forEach((s, q) => {
          const u = seg(t, s, s + 0.4);
          const z = h + q * step + (1 - u) * 0.8;
          if (u > 0) k.block(at[0], at[1], z, step, color, u);
          glow(k, [...at, z + step], 1, color, u * 0.35 + decay(t, s + 0.3, 0.7) * 0.6);
          shot(k, arcPath([...mage, 0.8], [...at, h + 0.3], 1.2), s - 0.45, s, 0.12, color);
        });
        const bonus = starts.filter((s) => t >= s + 0.2).length;
        k.status(at, bonus ? `${name} +${bonus}` : name, -0.6, end, bonus ? color : '#7d8791');
      });
      k.tell(mage, one, two, 'shield', 'Нижняя Стойкость +1', 'всегда, без Действий');
      k.tell(mage, two + 0.3, end, 'shield', 'Стойкость +1', 'а Нижняя получает ещё +1');
    },
  };
}

function redirect(): SpellScene {
  const mage: Pt = [-1.5, 1.5];
  const pals: Pt[] = [
    [-0.5, -0.5],
    [0.5, 2.5],
  ];
  const archers: Pt[] = [
    [5.5, -2.5],
    [6.5, 1.5],
  ];
  const rounds = [0.9, 2.9];
  const hits = [2.1, 4.1];
  const end = 5.4;
  return {
    color,
    board: 20,
    focus: [0.4, -0.1],
    zoom: 0.96,
    length: end + 0.2,
    single: true,
    poster: hits[0] - 0.12,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Поле', actions: 1 },
        { at: rounds[0], label: 'Раунд 1', actions: 0 },
        { at: rounds[1], label: 'Раунд 2', actions: 0 },
      ]);
      prelude(k, mage);
      const on = windowed(t, 0, end + 1, 0.35);
      k.area(mage, CELLS.smallArea, on, seg(t, 0, 0.5, easeOut));
      const flare = hits.reduce((v, at) => v + decay(t, at, 0.5), 0);
      k.mage(mage, { hits });
      plates(k, mage, on * (0.35 + flare * 0.4));
      k.lamp(...mage, 0.5, color, on * (0.4 + flare));
      // Light on the ground runs towards the armour from the whole area.
      for (let j = 0; j < 12; j++) {
        const a = (j / 12) * Math.PI * 2 + t * 0.4;
        const d = 3.2 - phase(t * 0.7 + hash(j, 171)) * 2.3;
        const q = (r: number): P3 => [mage[0] + Math.cos(a) * r, mage[1] + Math.sin(a) * r, 0.05];
        beam(k, [q(d), q(d - 0.5)], color, 0.05, on * 0.7, -300, false);
      }
      archers.forEach((p) => k.foe(p));
      pals.forEach((p, j) => {
        k.pal(p);
        const hit = hits[j];
        // The attack was meant for the ally and turns in front of them.
        const turn = blend(p, archers[j], 0.2);
        const old = arcPath([...archers[j], 0.6], [...p, 0.5], 0.4);
        aim(k, old, 1, windowed(t, hit - 1, hit - 0.25, 0.15) * 0.5, RED);
        shot(
          k,
          arcPath([...archers[j], 0.6], [...turn, 0.6], 0.3),
          hit - 0.75,
          hit - 0.35,
          0.15,
          RED,
        );
        shot(
          k,
          arcPath([...turn, 0.6], [mage[0] + 0.4, mage[1] - 0.1, 0.5], 0.8),
          hit - 0.35,
          hit,
          0.17,
          color,
        );
        shock(k, turn, 0.8, hit - 0.35, color, 10);
        shock(k, mage, 1.2, hit, color, 14);
        k.badges(p, [{ icon: 'shield', at: hit - 0.3, until: end }]);
      });
      k.badges(
        mage,
        hits.map((at) => ({ icon: 'hit' as const, at, until: end, color: RED })),
        0.2,
      );
      k.tell(mage, 0.4, end, 'shield', 'Удар на себя', 'дальние атаки по любому в области');
      k.tell(mage, hits[0], end, 'gear', '0 Действий', 'за каждое перенаправление');
    },
  };
}

// ---- Communicators and the overload ----------------------------------------------------

/** Pocket device: a small steel box with an aerial. */
function radio(k: Stage, [x, y]: Pt, power: number, alpha: number) {
  k.box(x, y, 0, 0.34, 0.42, TEAM.machine, { alpha, depth: 0.2 });
  beam(
    k,
    [
      [x, y, 0.42],
      [x, y, 0.85],
    ],
    '#93a3b0',
    0.05,
    alpha,
    x + y + 0.3,
    false,
  );
  orb(k, [x, y, 0.88], 0.05 + power * 0.07, color, alpha);
  beam(
    k,
    [
      [x - 0.1, y + 0.17, 0.26],
      [x + 0.1, y + 0.17, 0.26],
    ],
    power > 0.1 ? color : '#26303a',
    0.06,
    alpha,
    x + y + 0.31,
    false,
  );
}

function communicators(): SpellScene {
  const mage: Pt = [-4.5, 0.5];
  const pal: Pt = [4.5, -1.5];
  const a: Pt = [-3.5, 0.5];
  const b: Pt = [3.5, -1.5];
  const talk = [1, 2.3];
  const mute = 3.8;
  const end = 5.2;
  return {
    color,
    board: 18,
    focus: [-0.9, -1.9],
    zoom: 1.2,
    length: end + 0.2,
    single: true,
    poster: talk[0] + 0.8,
    draw(k, t) {
      k.introUntil = 0.2;
      k.steps([
        { at: -9, label: '20 минут подготовки', actions: 0 },
        { at: talk[0] - 0.3, label: 'Связь на 1 день', actions: 0 },
        { at: mute - 0.3, label: 'Выключить или включить', actions: 1 },
      ]);
      // A thick wall between them: voices do not pass, the devices do.
      k.column = (x, y) =>
        x === 0.5 && Math.abs(y + 0.5) < 3.5
          ? { h: 1.5 + ((y + 40.5) % 2) * 0.12, color: '#8a8290' }
          : null;
      prelude(k, mage);
      k.mage(mage);
      k.pal(pal);
      const made = seg(t, -0.3, 0.2);
      const live = seg(t, 0.2, 0.5) * (1 - seg(t, mute, mute + 0.2));
      const speak = talk.reduce((v, at) => v + windowed(t, at, at + 1.1, 0.1), 0);
      const pulse = live * (0.5 + speak * (0.4 + 0.3 * Math.sin(t * 30)));
      radio(k, a, pulse, made);
      radio(k, b, pulse, made);
      [a, b].forEach((p) => shock(k, p, 0.8, 0, color, 8));
      talk.forEach((at, j) => {
        const [src, dst] = j ? [b, a] : [a, b];
        for (let q = 0; q < 3; q++) {
          const u = (t - at - 0.2 - q * 0.28) / 0.6;
          halo(k, src, 0.9, 0.2 + u * 0.7, color, u > 0 && u < 1 ? 1 - u : 0, 0.05);
          halo(k, dst, 0.9, 0.2 + u * 0.9, color, u > 0 && u < 1 ? 1 - u : 0, 0.05);
          shot(
            k,
            arcPath([...src, 0.9], [...dst, 0.9], 2.6),
            at + 0.1 + q * 0.25,
            at + 0.6 + q * 0.25,
            0.1,
            color,
          );
        }
      });
      tetherLight(k, a, b, color, live * 0.6);
      k.say(mage, 'Приём!', talk[0], talk[0] + 1.1, TEAM.mage);
      k.say(pal, 'Слышу!', talk[1], talk[1] + 1.1, TEAM.pal);
      [a, b].forEach((p) => k.badges(p, [{ icon: 'off', at: mute, until: end, color: RED }]));
      k.tell(b, talk[0], end, 'voice', 'Любое расстояние', 'в пределах одной Локации');
      k.tell(b, talk[1], end, 'gear', 'До 10 устройств', 'одновременно, живут 1 день');
    },
  };
}

function overload(): SpellScene {
  const mage: Pt = [-2.5, 1.5];
  const near: Pt = [-1, 2.9];
  const far: Pt = [4.5, -1.5];
  const on = 0.15;
  const next = 1.2;
  const cut = 1.8;
  const fire = 2.7;
  const end = 4.4;
  const bolt = '#8fdcff';
  return {
    color,
    board: 16,
    focus: [0.7, -0.2],
    zoom: 1.3,
    length: end + 0.2,
    crit: true,
    poster: fire + 0.06,
    shakes: [
      { at: cut, power: 0.08 },
      { at: fire + 0.1, power: 0.12 },
    ],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Заряд', actions: 2 },
        { at: next, label: 'Атаки 10 раундов', actions: 0 },
      ]);
      prelude(k, mage);
      const live = seg(t, on, on + 0.4);
      const kick = decay(t, fire, 0.35);
      k.mage(mage, { dx: Math.sin(t * 60) * 0.03 * windowed(t, on - 0.2, on + 0.5, 0.1) });
      const dir = unit(mage, far);
      const muzzle = gun(k, mage, dir, kick);
      fencer(k, mage, [{ at: cut, a: 1.6, turn: -1.5, z: 0.4 }], 1.9, 1.2, bolt);
      // Arcs run between the devices, denser at the moment of the charge.
      const burst = decay(t, on, 0.9);
      const spots: P3[] = [
        muzzle,
        [mage[0] + 0.3, mage[1] + 0.9, 0.5],
        [mage[0] - 0.5, mage[1] + 0.3, 0.8],
        [mage[0] + 0.4, mage[1] - 0.2, 0.05],
      ];
      spots.forEach((p, j) => {
        const beat = hash(Math.floor(t * 9), j) > 0.45 ? 1 : 0;
        lightning(k, [...mage, 0.75], p, bolt, live * Math.min(1, beat * 0.7 + burst), j);
      });
      k.lamp(...mage, 0.6, color, live * 0.3 + burst * 0.7);
      shock(k, mage, 1.9, on, bolt, 24);
      const strikes: [Pt, number][] = [
        [near, cut],
        [far, fire + 0.1],
      ];
      strikes.forEach(([p, at], j) => {
        const after = decay(t, at, 0.9);
        k.foe(p, { hits: [at, at + 0.2], dx: after > 0 ? Math.sin(t * 70) * 0.05 * after : 0 });
        for (let q = 0; q < (k.crit ? 4 : 2); q++) {
          const a = hash(q, 91 + j) * Math.PI * 2;
          const goal: P3 = [p[0] + Math.cos(a) * 1.1, p[1] + Math.sin(a) * 1.1, 0.02];
          lightning(k, [...p, 0.6], goal, bolt, after, 10 + q);
        }
        glow(k, [...p, 0.4], k.crit ? 1.6 : 1.1, bolt, decay(t, at, 0.4) * 0.8);
        shock(k, p, k.crit ? 1.6 : 1, at, bolt, k.crit ? 24 : 14);
        k.badges(p, [{ icon: 'bolt', at, until: end }]);
      });
      tracer(k, muzzle, [...far, 0.45], fire, bolt, 0.14);
      lightning(k, muzzle, [...far, 0.45], bolt, decay(t, fire, 0.5), 5);
      k.tell(mage, on + 0.2, end, 'bolt', 'Урон молнией', 'у всех активных Приспособлений');
      k.tell(
        near,
        cut,
        end,
        'hit',
        k.crit ? 'ещё +2 молнией' : 'ещё +1 молнией',
        'каждой атакой ими',
      );
    },
  };
}

export const armsScenes: Record<string, () => SpellScene> = {
  'трехзарядный-магический-револьвер-м1-быстрые-выстрелы': rapidFire,
  'трехзарядный-магический-револьвер-м1-прицельный-выстрел': aimedShot,
  'трехзарядный-магический-револьвер-м1-перезарядка': reload,
  'трехзарядный-магический-револьвер-м1-отход': retreat,
  'универсальный-протез-руки-м1-удар-рукой': punch,
  'универсальный-протез-руки-м1-режим-атакующий-режим': attackMode,
  'универсальный-протез-руки-м1-режим-дальний-бой': longMode,
  'универсальный-протез-руки-м1-режим-защитный-режим': guardMode,
  'универсальный-протез-руки-м1-режим-полная-мощность': fullPower,
  'энергетическая-броня-мк1-генератор-защиты': defence,
  'энергетическая-броня-мк1-магический-сплав': alloy,
  'энергетическая-броня-мк1-перенаправление': redirect,
  'устройства-связи': communicators,
  'электрическая-перегрузка': overload,
};
