import {
  ablaze,
  arcPath,
  beam,
  blast,
  blend,
  debris,
  decay,
  embers,
  fire,
  glow,
  halo,
  heat,
  orb,
  prelude,
  puffs,
  ripple,
  rune,
  shard,
  shock,
  shot,
  sweep,
  sword,
  tongue,
} from '../fx';
import { CELLS, TEAM, mix, type P3, type Pt, type Stage } from '../stage';
import { clamp01, easeIn, easeOut, hash, lerp, seg, thrust, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Fire: marks and the rest of the school; the big ones live in fire.ts. */

const color = '#ff8a2f';
const HOT = '#ffd24a';
const linear = (u: number) => u;

// ---- Marks of flame ------------------------------------------------------------

/** Burning mark under a character. */
function mark(k: Stage, p: Pt, alpha: number, r = 1) {
  if (alpha <= 0) return;
  const pulse = 0.8 + Math.sin(k.t * 5 + p[0]) * 0.2;
  rune(k, [...p, 0.03], r, k.t, color, alpha * pulse);
  k.lamp(...p, 0.1, color, 0.6 * alpha * pulse);
  glow(k, [...p, 0.05], r * 1.3, color, 0.45 * alpha * pulse, true);
}

function markBlast(): SpellScene {
  const mage: Pt = [-5.5, 5.5];
  const to: Pt = [2.5, -2.5];
  const r = CELLS.largeArea;
  const boom = 0.9;
  const foes: Pt[] = [
    [-2.5, -6.5],
    [3.5, -10.5],
    [9.5, -5.5],
    [4.5, 1.5],
    [-2.5, 1.5],
    [3.5, -4.5],
  ];
  const clean: Pt = [9.5, 0.5];
  const at = (p: Pt) => boom + Math.hypot(p[0] - to[0], p[1] - to[1]) * 0.05;
  const end = 4.2;
  return {
    color,
    board: 46,
    focus: [-0.5, 0.2],
    zoom: 0.48,
    camera: [{ at: 0.1, focus: [0.5, -1.4], zoom: 0.5 }],
    length: end + 0.2,
    crit: true,
    poster: boom + 0.42,
    shakes: foes.map((p) => ({ at: at(p), power: 0.12 })),
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      const fist = seg(t, -0.6, boom, easeIn);
      orb(k, [mage[0], mage[1], 1.4], 0.5 - fist * 0.32, color, windowed(t, -1, boom + 0.2, 0.2));
      k.units(mage, 3, t > -0.35 ? 2 : 3, 'will', windowed(t, -1.4, 0.4, 0.25));
      k.area(to, r, windowed(t, -0.8, boom + 0.3, 0.25), seg(t, -0.8, 0, easeOut));
      const size = k.crit ? 1.9 : 1.4;
      const waves = foes.map((p) => ripple(t, p, size + 0.6, at(p), 0.6));
      const burns = foes.map((p) => heat(t, p, size, at(p), '#ff9a3c', '#7a2416', 2.8));
      k.lift = (x, y) => waves.reduce((v, wave) => Math.max(v, wave(x, y)), 0);
      k.tint = (x, y) => {
        for (const burn of burns) {
          const hot = burn(x, y);
          if (hot) return hot;
        }
        return null;
      };
      foes.forEach((p, j) => {
        const when = at(p);
        // Marks shrink together with the fist and go off one after another.
        if (t < when) mark(k, p, seg(t, -1.6, -1.3), 1.5 - fist * 0.7);
        k.foe(p, { hits: [when] });
        blast(k, p, size, when, color, 16);
        const up = windowed(t, when, when + 0.9, 0.2);
        tongue(k, p[0], p[1] - 0.2, 4.2 * up * (k.crit ? 1.3 : 1), 0.9 * up, j + 2, undefined, 0.9);
        k.badges(p, [{ icon: 'flame', at: when + 0.1, until: end }]);
      });
      k.foe(clean);
      k.tell(to, boom + 0.2, end, 'flame', '{1}', 'урон огнём каждому с Меткой');
      k.tell(to, boom + 0.7, end, 'off', 'Метки сгорели', 'без Метки урона нет', '#8d96a3');
    },
  };
}

function whirlReady(): SpellScene {
  const mage: Pt = [0.5, 0.5];
  const near: Pt = [2.5, -0.5];
  const end = 3.8;
  return {
    color,
    board: 12,
    focus: [0.1, -0.4],
    zoom: 1.6,
    length: end + 0.2,
    single: true,
    poster: 1.6,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const live = windowed(t, 0, end + 1, 0.4);
      k.mage(mage);
      // Not a threat yet: an enemy next to the caster only steps back.
      k.foe([near[0] + seg(t, 1.2, 1.7) * 0.6, near[1] - seg(t, 1.2, 1.7) * 0.6]);
      k.units(mage, 3, t > -0.35 ? 2 : 3, 'will', windowed(t, -1.4, 0.6, 0.25));
      const speed = t * 1.4 + seg(t, 0.6, 2.4) * t * 1.6;
      for (let j = 0; j < 6; j++) {
        const u = seg(t, j * 0.09, 0.4 + j * 0.09, easeOut);
        const a = (j / 6) * Math.PI * 2 + speed;
        const d = 1.35 * u;
        const p: P3 = [mage[0] + Math.cos(a) * d, mage[1] + Math.sin(a) * d, 0.75 + u * 0.2];
        rune(k, p, 0.42 * u, t * 3 + j, color, live);
        glow(k, p, 0.9, color, 0.55 * u * live);
        const tail = Array.from({ length: 9 }, (_, q): P3 => {
          const b = a - (8 - q) * 0.07;
          return [mage[0] + Math.cos(b) * d, mage[1] + Math.sin(b) * d, p[2]];
        });
        beam(k, tail, HOT, 0.05, 0.6 * u * live, undefined, false);
      }
      halo(k, mage, 0.05, 1.35, color, live * 0.6, 0.06);
      embers(k, [...mage, 0.3], 1.4, '#ffb347', live, 20);
      k.lamp(...mage, 0.9, color, live * (0.7 + seg(t, 0.6, 2.4) * 0.6));
      shock(k, mage, 1.8, 0.35, color, 14);
      k.tell(mage, 0.4, end, 'flame', 'Вихрь Меток', 'доступен до конца этого хода');
      k.tell(mage, 1.1, end, 'gear', 'Урона пока нет', 'Метки только копят силу', '#8d96a3');
    },
  };
}

function flameMark(): SpellScene {
  const mage: Pt = [-4.5, 3.5];
  const foe: Pt = [3.5, -2.5];
  const hit = 0.65;
  const next = 1.9;
  const second = 2.9;
  const end = 4.6;
  return {
    color,
    board: 20,
    focus: [-0.6, -0.1],
    zoom: 1.08,
    camera: [{ at: hit, focus: [0.4, -0.8], zoom: 1.22 }],
    length: end + 0.2,
    crit: true,
    poster: 1.4,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Метка', actions: 1 },
        { at: next, label: 'Следующая огненная атака', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      if (t < 0.1)
        rune(k, [mage[0] + 0.7, mage[1] - 0.7, 0.8], 0.4, t * 4, color, seg(t, -0.9, -0.5));
      const path = arcPath([mage[0] + 0.7, mage[1] - 0.7, 0.8], [...foe, 0.4], 0.8);
      const u = seg(t, 0.1, hit, linear);
      if (u > 0 && u < 1) rune(k, path(u), 0.45, t * 12, color, 1);
      shot(k, path, 0.1, hit, 0.16, color);
      const on = seg(t, hit, hit + 0.2) * (1 - seg(t, second, second + 0.25));
      mark(k, foe, on, k.crit ? 1.35 : 1.05);
      // The same sign burns on both visible sides of the body.
      const z = 0.38;
      for (const side of [0, 1]) {
        const at = (a: number, r: number): P3 =>
          side
            ? [foe[0] + 0.37, foe[1] + Math.cos(a) * r, z + Math.sin(a) * r]
            : [foe[0] + Math.cos(a) * r, foe[1] + 0.37, z + Math.sin(a) * r];
        const line = Array.from({ length: 4 }, (_, j) => at((j / 3) * Math.PI * 2 + 0.5, 0.24));
        beam(k, line, HOT, 0.05, on, foe[0] + foe[1] + 0.4);
      }
      k.foe(foe, { hits: [hit, second], tint: [color, on * 0.3] });
      shot(
        k,
        arcPath([mage[0] + 0.6, mage[1] - 0.5, 0.8], [...foe, 0.4], 1.6),
        second - 0.7,
        second,
        0.3,
        HOT,
      );
      shock(k, foe, 1.2, hit, color, 10);
      blast(k, foe, 1.1, second, HOT, 26);
      ablaze(k, foe, windowed(t, second, end, 0.3) * 0.7);
      k.badges(foe, [
        { icon: 'hit', at: hit, until: end },
        { icon: 'flame', at: hit + 0.2, until: second, color: HOT },
      ]);
      k.tell(foe, hit, end, 'hit', '{1}', 'урон огнём сразу');
      k.tell(
        foe,
        hit + 0.2,
        end,
        'flame',
        k.crit ? '−8' : '−4',
        'к Сопротивлению огню, на 1 атаку',
        HOT,
      );
    },
  };
}

// ---- Attacks ----------------------------------------------------------------------

function vengefulFlare(): SpellScene {
  const mage: Pt = [-0.9, 0.5];
  const foe: Pt = [0.9, 0.5];
  const wound = -0.7;
  const hit = 0.35;
  const end = 2.8;
  return {
    color,
    board: 12,
    focus: [-0.5, -0.2],
    zoom: 1.75,
    lead: 2,
    length: end + 0.2,
    crit: true,
    poster: hit + 0.1,
    shakes: [{ at: hit, power: 0.12 }],
    draw(k, t) {
      k.introUntil = -0.9;
      k.steps([
        { at: -9, label: 'Враг ранит', actions: 0 },
        { at: -0.3, label: 'Ответ', actions: 0 },
      ]);
      const blow = thrust(t, wound, 0.14, 0.08, 0.3);
      const back = seg(t, hit, hit + 0.25, easeOut) * (k.crit ? 1 : 0.6);
      const at: Pt = [foe[0] - blow * 0.35 + back, foe[1]];
      k.mage(mage, { hits: [wound] });
      k.foe(at, { hits: [hit] });
      sword(k, [at[0] - 0.35, at[1] + 0.35, 0.6], -1.2 - blow * 1.4, 1, 1.35);
      shock(k, mage, 0.8, wound, '#e2604f', 9);
      k.badges(mage, [{ icon: 'hit', at: wound, until: 0.6, color: '#e2604f' }]);
      // Pain turns into fire and goes back along the same line.
      const rage = seg(t, -0.4, hit - 0.1) * (1 - seg(t, hit + 0.3, hit + 0.8));
      embers(k, [...mage, 0.3], 0.5, color, rage * 1.3, 22);
      ablaze(k, mage, rage * 0.6);
      halo(k, mage, 0.05, 0.85, color, rage, 0.08);
      const burst = decay(t, hit, 0.8);
      const wide = k.crit ? 9 : 6;
      for (let j = 0; j < wide; j++) {
        const s = (j / (wide - 1) - 0.5) * (k.crit ? 1.5 : 1.1);
        const far = seg(t, hit - 0.12 + (j % 3) * 0.02, hit + 0.18, easeOut) * (k.crit ? 3 : 2.3);
        for (let q = 1; q <= 3; q++)
          fire(
            k,
            mage[0] + 0.4 + (far * q) / 3,
            mage[1] + s * (0.4 + q * 0.25),
            burst * (0.5 + q * 0.2),
            j * 3 + q,
          );
      }
      k.tint = heat(t, foe, 1.2, hit, '#ff9a3c', '#7a2416', 2.2);
      sweep(k, mage, 0.4, 2.4, -0.9, 1.8, hit - 0.05, color, 0.5);
      glow(k, [...foe, 0.4], 1.6, color, burst * 0.8);
      k.lamp(...foe, 0.5, color, burst * 1.3);
      shock(k, foe, 1.4, hit, HOT, 20);
      k.badges(at, [{ icon: 'flame', at: hit, until: end }]);
      k.tell(foe, hit, end, 'flame', '{1}', 'урон огнём в ответ на рану');
    },
  };
}

function twinFlash(): SpellScene {
  const mage: Pt = [-3.5, 3.5];
  const foes: Pt[] = [
    [2.5, -4.5],
    [3.5, -0.5],
  ];
  const go = [0.1, 0.22];
  const hit = go.map((at) => at + 0.6);
  const end = 2.8;
  return {
    color,
    board: 20,
    focus: [-0.3, -0.5],
    zoom: 1.12,
    length: end + 0.2,
    crit: true,
    poster: 0.5,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      foes.forEach((p, j) => {
        const s = j ? 1 : -1;
        const from: P3 = [mage[0] + 0.45 + s * 0.35, mage[1] - 0.45 + s * 0.35, 0.9];
        const r = (k.crit ? 0.34 : 0.24) * (t < 0 ? seg(t, -0.9, -0.2, easeOut) : 1);
        if (t < go[j]) {
          orb(k, from, r, color);
          k.lamp(...from, color, r * 2.4);
        }
        const path = arcPath(from, [...p, 0.45], 0.9, s * 0.9);
        shot(k, path, go[j], hit[j], r, color, easeIn);
        k.foe(p, { hits: [hit[j]] });
        blast(k, p, k.crit ? 0.9 : 0.3, hit[j], color, k.crit ? 22 : 12);
        ablaze(k, p, windowed(t, hit[j], hit[j] + 1, 0.25) * 0.6, j * 5);
        k.badges(p, [{ icon: 'flame', at: hit[j], until: end }]);
      });
      k.tell(foes[0], hit[0], end, 'flame', '{1}', 'урон огнём за каждую стрелу');
      k.tell(foes[0], hit[1] + 0.3, end, 'gear', '2 стрелы', 'в одну цель или в разные', HOT);
    },
  };
}

function fireBomb(): SpellScene {
  const mage: Pt = [-5.5, 4.5];
  const foe: Pt = [2.5, -1.5];
  const beside: Pt[] = [
    [3.5, -2.5],
    [2.5, 0.5],
  ];
  const r = CELLS.near;
  const stick = 0.75;
  const boom = 3;
  const early = 4.3;
  const kill = 5.9;
  const end = 7.8;
  return {
    color,
    board: 22,
    focus: [-0.9, 0.2],
    zoom: 0.98,
    camera: [{ at: 1, focus: [1.7, -2.1], zoom: 1.35 }],
    length: end + 0.2,
    crit: true,
    poster: boom + 0.12,
    shakes: [
      { at: boom, power: 0.2 },
      { at: kill, power: 0.24 },
    ],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Бросок', actions: 2 },
        { at: 1.3, label: 'Конец следующего раунда', actions: 0 },
        { at: early, label: 'Или цель погибла раньше', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      const again = t >= early;
      const when = again ? kill : boom;
      const born = again ? early : stick;
      const wave = ripple(t, foe, r + 1, when, k.crit ? 0.8 : 0.5);
      k.lift = wave;
      k.tint = heat(t, foe, r, when, '#ff9a3c', '#7a2416', 1.5);
      const seam = windowed(t, again ? early : -9, again ? end + 1 : early, 0.2);
      const path = arcPath([mage[0] + 0.5, mage[1] - 0.5, 0.9], [foe[0], foe[1], 0.95], 2.4);
      if (t < 0.1) orb(k, path(0), 0.3 * seg(t, -0.9, -0.1), color);
      shot(k, path, 0.1, stick, 0.3, color);
      // The sphere swells and beats faster and faster.
      const grow = again ? 0.75 : seg(t, stick, boom, easeIn);
      if (t >= born && t < when) {
        const beat = Math.sin((again ? t - early + 1.5 : t - stick) ** 2 * 5) * 0.04 * (1 + grow);
        const at: P3 = [foe[0], foe[1], 1.05 + grow * 0.25];
        orb(k, at, (0.26 + grow * 0.32 + beat) * seam, color);
        k.lamp(...at, color, (0.5 + grow) * seam);
        embers(k, at, 0.35, HOT, seam, 8 + Math.round(grow * 12));
        k.area(foe, r, seam * (0.35 + grow * 0.5), seg(t, born, born + 0.4));
      }
      const dead = again ? seg(t, kill, kill + 0.15) : 0;
      k.foe(foe, { hits: [stick, boom, kill], alpha: seam * (1 - dead) });
      beside.forEach((p) => {
        k.foe(p, { hits: [when + 0.06], alpha: seam });
        k.badges(p, [{ icon: 'flame', at: when + 0.06, until: again ? end : early }]);
      });
      if (!again) k.badges(foe, [{ icon: 'flame', at: boom, until: early }]);
      if (again) {
        // An ally finishes the target before the time runs out.
        const lunge = seg(t, kill - 0.7, kill - 0.1);
        const away = seg(t, kill - 0.05, kill + 0.25) * 2.6;
        const pal: Pt = [
          foe[0] - 1.2 - (1 - lunge) * 2.2 - away,
          foe[1] + 1.2 + (1 - lunge) * 2.2 + away,
        ];
        k.pal(pal, { alpha: seam });
        sweep(k, [pal[0], pal[1]], 0.45, 1.9, -1.9, 2.2, kill - 0.16, TEAM.ink, 0.35);
      }
      blast(k, foe, again ? 2.6 : 1.9, when, color, k.crit ? 40 : 26);
      debris(k, [...foe, 0.3], when, '#5a525e', 12, 2.2);
      for (let j = 0; j < 12; j++) {
        const a = hash(j, 21) * 7;
        const d = 0.5 + hash(j, 22) * r;
        fire(
          k,
          foe[0] + Math.cos(a) * d,
          foe[1] + Math.sin(a) * d,
          windowed(t, when, when + 1.3, 0.25) * 0.8,
          j,
        );
      }
      k.tell(foe, boom, early, 'flame', '{1}', 'урон огнём всем на Ближней от цели');
      k.tell(foe, kill, end, 'flame', '{2}', 'урон огнём, если цель погибла раньше', HOT);
    },
  };
}

function blindingFlash(): SpellScene {
  const mage: Pt = [-2.5, 1.5];
  const foe: Pt = [1.5, -1.5];
  const hit = 0.45;
  const swing = 2.2;
  const end = 4;
  return {
    color,
    board: 14,
    focus: [-0.3, -0.5],
    zoom: 1.45,
    length: end + 0.2,
    crit: true,
    poster: hit + 0.1,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      const from: P3 = [mage[0] + 0.6, mage[1] - 0.6, 0.85];
      if (t < 0.15) orb(k, from, 0.3 * seg(t, -0.9, 0), HOT);
      shot(k, arcPath(from, [...foe, 0.6], 0.3), 0.15, hit, 0.3, HOT);
      const flash = decay(t, hit, k.crit ? 1 : 0.7);
      const core: P3 = [foe[0] - 0.4, foe[1] + 0.4, 0.6];
      // Rays go out in all directions from one point.
      for (let j = 0; j < 14; j++) {
        const a = (j / 14) * Math.PI * 2 + 0.2;
        const far =
          (1.4 + hash(j, 51) * 1.4) * (0.4 + 0.6 * seg(t, hit, hit + 0.2)) * (k.crit ? 1.4 : 1);
        const end_: P3 = [
          core[0] + Math.cos(a) * far * 0.7,
          core[1] - Math.cos(a) * far * 0.7,
          core[2] + Math.sin(a) * far,
        ];
        beam(k, [core, end_], j % 2 ? HOT : '#fff4d8', 0.09 * flash, flash);
      }
      glow(k, core, k.crit ? 3.4 : 2.6, '#fff0c0', flash);
      k.lamp(...core, HOT, flash * 2.4);
      // Then the world goes dark for the target: a band of smoke over the eyes.
      const blind = windowed(t, hit + 0.3, end, 0.3);
      const lost = Math.sin(t * 3) * 0.12 * blind;
      const step = thrust(t, swing, 0.2, 0.1, 0.4);
      const at: Pt = [foe[0] + lost + step * 0.5, foe[1] + lost + step * 0.6];
      k.foe(at, { hits: [hit], dx: lost * 0.4 });
      for (const z of [0.44, 0.56])
        beam(
          k,
          [
            [at[0] - 0.38, at[1] + 0.38, z],
            [at[0] + 0.38, at[1] + 0.38, z],
            [at[0] + 0.38, at[1] - 0.38, z],
          ],
          '#140f12',
          0.13,
          blind,
          at[0] + at[1] + 0.35,
          false,
        );
      puffs(k, at, 0.45, '#2a2228', blind * (k.crit ? 0.6 : 0.3), k.crit ? 16 : 9, 7, 0.9);
      sweep(k, at, 0.45, 1.3, 0.2, 1.8, swing - 0.05, TEAM.ink, 0.4);
      if (!k.crit) k.say(at, 'Ничего не вижу!', 1.1, 2.1, '#e2604f');
      k.badges(at, [
        { icon: 'flame', at: hit, until: end },
        { icon: 'hidden', at: hit + 0.3, until: end, color: HOT },
      ]);
      k.tell(foe, hit, end, 'flame', '{1}', 'урон огнём');
      k.tell(
        foe,
        hit + 0.3,
        end,
        'hidden',
        k.crit ? 'Слепота (3)' : 'Слепота (2)',
        'на 1 раунд',
        HOT,
      );
    },
  };
}

function fieryRetribution(): SpellScene {
  const from: Pt = [-3.5, 2.5];
  const to: Pt = [0.4, -0.4];
  const main: Pt = [1.5, -1.5];
  const near: Pt[] = [
    [1.5, -3.5],
    [2.5, 0.5],
    [3.5, -1.5],
  ];
  const dash = 0.15;
  const land = 0.55;
  const hit = 0.85;
  const end = 3.4;
  return {
    color,
    board: 16,
    focus: [0, -0.6],
    zoom: 1.35,
    length: end + 0.2,
    crit: true,
    poster: hit + 0.06,
    shakes: [{ at: hit, power: 0.2 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, from);
      k.lift = ripple(t, main, CELLS.near + 0.6, hit, k.crit ? 0.8 : 0.5);
      k.tint = heat(t, main, CELLS.near, hit, '#ff9a3c', '#7a2416', 2.6);
      k.area(main, CELLS.near, windowed(t, -0.5, hit + 0.1, 0.2), seg(t, -0.5, 0));
      k.units(from, 3, t > -0.35 ? 2 : 3, 'will', windowed(t, -1.4, dash, 0.2));
      const u = seg(t, dash, land, easeOut);
      const at = blend(from, to, u);
      for (let j = 0; j < 9; j++) {
        const lit = u > j / 9 ? decay(t, dash + j * 0.03, 2.4) : 0;
        fire(k, ...blend(from, to, (j + 0.2) / 9), Math.min(1, lit * 2) * 0.75, j);
      }
      for (let j = 0; j < 5; j++)
        k.cube(blend(from, at, j / 5), color, '', {
          alpha: decay(t, land, 0.4) * 0.35 * u,
          name: '',
        });
      k.mage(at, { z: Math.sin(Math.PI * u) * 0.5 });
      [main, ...near].forEach((p, j) => {
        const when = hit + j * 0.04;
        k.foe(p, { hits: [when] });
        k.badges(p, [{ icon: 'flame', at: when, until: end }]);
      });
      // Halberd of flame as long as two cells.
      const ready = seg(t, -0.9, -0.1, easeOut) * (1 - seg(t, 2, 2.4));
      const turn = lerp(-3.1, 0.4, seg(t, hit - 0.18, hit + 0.12, easeOut));
      const tip = (d: number, z = 0.6): P3 => [
        at[0] + Math.cos(turn) * d,
        at[1] + Math.sin(turn) * d,
        z,
      ];
      const long = 2.5 * ready;
      beam(k, [tip(0.1), tip(long)], '#ffb347', 0.13, ready, at[0] + at[1] + 1.2);
      shard(k, tip(long), tip(long + 0.4), 0.85 * ready, color);
      glow(k, tip(long), 1.6, color, ready * 0.8);
      k.lamp(...tip(long), color, ready);
      sweep(k, at, 0.55, 3.3, -2.9, 3.4, hit - 0.1, color, 0.7);
      sweep(k, at, 0.55, 2.7, -2.8, 3.2, hit - 0.06, HOT, 0.5);
      blast(k, main, k.crit ? 1.6 : 0.9, hit, color, k.crit ? 34 : 22);
      k.tell(main, hit, end, 'flame', '{1}', 'урон огнём цели и всем рядом с ней');
      k.tell(main, hit + 0.5, end, 'hit', '2 броска', 'на каждую цель, берётся лучший', HOT);
    },
  };
}

function setAblaze(): SpellScene {
  const mage: Pt = [-4.5, 3.5];
  const foe: Pt = [2.5, -2.5];
  const hit = 0.7;
  const turns = [1.8, 3.2, 4.6];
  const end = 5.8;
  return {
    color,
    board: 20,
    focus: [-0.9, 0.1],
    zoom: 1.08,
    camera: [{ at: hit, focus: [0.3, -2], zoom: 1.45 }],
    length: end + 0.2,
    crit: true,
    poster: turns[0] + 0.55,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Поджог', actions: 2 },
        ...turns.map((at, j) => ({ at: at - 0.3, label: `Ход ${j + 1}`, actions: 0 })),
      ]);
      prelude(k, mage);
      k.mage(mage);
      const path = arcPath([mage[0] + 0.5, mage[1] - 0.5, 0.9], [...foe, 0.4], 1.2);
      if (t < 0.1) orb(k, path(0), 0.24 * seg(t, -0.9, -0.1), color);
      shot(k, path, 0.1, hit, 0.24, color, easeIn);
      const flare = turns.reduce((v, at) => v + windowed(t, at - 0.15, at + 0.6, 0.15), 0);
      const on = windowed(t, hit, end + 1, 0.3) * (0.75 + flare * 0.45) * (k.crit ? 1.35 : 1);
      // The fire holds on to the target wherever it runs.
      const run = turns.reduce(
        (v, at, j) => v + (j % 2 ? -1 : 1) * seg(t, at + 0.35, at + 0.95) * 1.2,
        0,
      );
      const at: Pt = [foe[0] + run * 0.5, foe[1] + run];
      k.foe(at, { hits: [hit, ...turns], tint: ['#ffb060', on * 0.3] });
      ablaze(k, at, on * 0.75, 2);
      tongue(k, at[0] - 0.2, at[1] - 0.2, 1 * on, 0.36 * on, 9, undefined, 0.85);
      embers(k, [...at, 0.6], 0.5, HOT, on, 14);
      blast(k, foe, 0.5, hit, color, 18);
      turns.forEach((when) => shock(k, at, 1.1, when, color, 8));
      k.say(at, 'Горю!', turns[0] + 0.2, turns[0] + 1, '#e2604f');
      k.badges(at, [{ icon: 'flame', at: hit, until: end }], 0.2);
      k.tell(foe, hit, end, 'hit', '{1}', 'урон огнём сразу');
      k.tell(foe, turns[0], end, 'flame', '{2} за ход', '3 хода, сбить можно Действием', HOT);
    },
  };
}

// ---- Defence and peace -----------------------------------------------------------------

function fireShield(): SpellScene {
  const mage: Pt = [0.5, 0.5];
  const near: Pt[] = [
    [1.5, -0.5],
    [-0.5, 1.5],
    [2.5, 0.5],
  ];
  const far: Pt = [3.5, -2.5];
  const turns = [1.2, 2.8, 4.4];
  const blow = 2.1;
  const end = 5.6;
  return {
    color,
    board: 14,
    focus: [0.6, -0.3],
    zoom: 1.45,
    length: end + 0.2,
    crit: true,
    poster: turns[0] + 0.12,
    shakes: turns.map((at) => ({ at, power: 0.07 })),
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        ...turns.map((at, j) => ({ at: at - 0.3, label: `Конец хода ${j + 1}`, actions: 0 })),
      ]);
      prelude(k, mage);
      const on = seg(t, 0, 0.4);
      k.area(mage, CELLS.near, on * 0.55, seg(t, 0, 0.4));
      k.mage(mage, { dx: decay(t, blow, 0.3) * -0.05 });
      k.glass(...mage, 0, 0.98, 0.98, color, on * (0.5 + decay(t, blow, 0.5) * 0.5));
      const high = k.crit ? 1.3 : 1;
      for (let j = 0; j < 10; j++) {
        const a = (j / 10) * Math.PI * 2 + t * 1.2;
        const flare = turns.reduce((v, at) => v + decay(t, at, 0.5), 0);
        fire(
          k,
          mage[0] + Math.cos(a) * 0.78,
          mage[1] + Math.sin(a) * 0.78,
          on * (0.65 + flare * 0.4) * high,
          j,
        );
      }
      k.lamp(...mage, 0.5, color, on * 0.8);
      turns.forEach((at) => {
        const u = seg(t, at, at + 0.45, easeOut);
        if (u > 0 && u < 1)
          for (let j = 0; j < 18; j++) {
            const a = (j / 18) * Math.PI * 2;
            const d = 0.8 + u * 1.7;
            fire(k, mage[0] + Math.cos(a) * d, mage[1] + Math.sin(a) * d, (1 - u) * 1.1 * high, j);
          }
        shock(k, mage, CELLS.near + 0.4, at, color, 16);
      });
      const lunge = thrust(t, blow, 0.14, 0.08, 0.35);
      near.forEach((p, j) => {
        const at: Pt = j === 0 ? [p[0] - lunge * 0.2, p[1] + lunge * 0.2] : p;
        k.foe(at, { hits: turns.map((when) => when + 0.15) });
        k.badges(
          p,
          turns.map((when, q) => ({
            icon: 'flame' as const,
            at: when + 0.15,
            until: (turns[q + 1] ?? end) - 0.1,
          })),
        );
      });
      sweep(k, near[0], 0.5, 1.2, 1.6, 1.8, blow - 0.08, TEAM.ink, 0.35);
      shock(k, [mage[0] + 0.4, mage[1] - 0.4], 0.7, blow, HOT, 12);
      k.foe(far);
      k.tell(
        mage,
        0.2,
        end,
        'shield',
        k.crit ? 'Сопротивление +4' : 'Сопротивление +2',
        'ко всем типам урона, 3 раунда',
      );
      k.tell(mage, turns[0], end, 'flame', '{1}', 'урон огнём всем на Ближней');
    },
  };
}

function absorb(): SpellScene {
  const mage: Pt = [-0.5, 0.5];
  const pal: Pt = [0.5, -0.5];
  const foe: Pt = [5.5, -3.5];
  const shotAt = -1.1;
  const caught = 0.15;
  const eaten = 1.35;
  const end = 3.6;
  const stop: P3 = [1.6, -1.1, 0.7];
  return {
    color,
    board: 16,
    focus: [1.4, -1.3],
    zoom: 1.32,
    lead: 2,
    length: end + 0.2,
    crit: true,
    poster: 0.75,
    draw(k, t) {
      k.introUntil = -0.9;
      k.steps([
        { at: -9, label: 'Огненная атака', actions: 0 },
        { at: -0.1, label: 'Поглощение', actions: 0 },
      ]);
      k.mage(mage);
      k.pal(pal);
      k.foe(foe);
      k.units(mage, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.4, 0.7, 0.25));
      shot(
        k,
        arcPath([foe[0] - 0.5, foe[1] + 0.4, 0.8], stop, 0.5),
        shotAt,
        caught,
        0.48,
        color,
        easeOut,
      );
      // The fire ball unwinds into a spiral that ends in the caster's palm.
      const u = seg(t, caught, eaten, linear);
      const palm: P3 = [mage[0] + 0.35, mage[1] - 0.45, 1.05];
      if (t >= caught && t < eaten) orb(k, stop, 0.48 * (1 - u), color);
      const flow = windowed(t, caught, eaten + 0.2, 0.15);
      for (let arm = 0; arm < 3; arm++) {
        const line = Array.from({ length: 22 }, (_, j): P3 => {
          const s = j / 21;
          const a = arm * 2.1 + s * 7 - t * 9;
          const w = Math.sin(Math.PI * s) * 0.55;
          return [
            lerp(stop[0], palm[0], s) + Math.cos(a) * w * 0.7,
            lerp(stop[1], palm[1], s) - Math.cos(a) * w * 0.7,
            lerp(stop[2], palm[2], s) + Math.sin(a) * w,
          ];
        });
        beam(k, line, arm ? color : HOT, 0.1, flow, pal[0] + pal[1] + 1.3);
      }
      k.lamp(...stop, color, flow * 1.3);
      orb(
        k,
        palm,
        0.08 + 0.2 * windowed(t, caught, eaten + 0.5, 0.4),
        HOT,
        windowed(t, caught, eaten + 0.6, 0.3),
      );
      if (k.crit) halo(k, palm as unknown as Pt, 1.05, 0.7, '#f2c14e', flow, 0.08);
      k.glass(...pal, 0, 0.92, 0.92, HOT, flow * 0.5);
      const healed = eaten + 0.5;
      k.units(mage, 5, t < healed ? 3 : 4, 'health', windowed(t, eaten - 0.1, end, 0.25));
      shock(k, mage, 1.1, healed, '#ef6b78', 14);
      k.tell(pal, caught, end, 'flame', '−{1}', 'от урона огненной атаки');
      if (k.crit)
        k.tell(pal, caught + 0.4, end, 'flame', 'ещё −{1}', 'критический успех', '#f2c14e');
      k.tell(mage, healed, end, 'heart', '+1 здоровье', 'если урон упал до 0', '#ef6b78');
    },
  };
}

function hearth(): SpellScene {
  const mage: Pt = [-1.5, 2.5];
  const spot: Pt = [0.5, 0.5];
  const lit = 0.3;
  const gem = 2.7;
  const end = 5.2;
  const pals: [Pt, Pt][] = [
    [
      [4, -2],
      [2, -0.5],
    ],
    [
      [-0.5, -3.5],
      [-0.5, -0.8],
    ],
  ];
  return {
    color,
    board: 16,
    focus: [0.1, -0.4],
    zoom: 1.3,
    length: end + 0.2,
    single: true,
    poster: 2.2,
    draw(k, t) {
      k.introUntil = 0.4;
      k.steps([
        { at: -9, label: '20 минут подготовки', actions: 0 },
        { at: 0.9, label: 'Греет 1 день', actions: 0 },
        { at: gem - 0.2, label: 'С камнем маны', actions: 0 },
      ]);
      prelude(k, mage);
      const r = CELLS.smallArea;
      const warm = seg(t, lit, lit + 1.2) * (r + 0.6);
      const rich = seg(t, gem + 0.5, gem + 1);
      // Winter all around, and the snow is gone where the warmth reaches.
      k.tint = (x, y) => {
        const d = Math.hypot(x - spot[0], y - spot[1]);
        const inside = clamp01(warm - d + 0.5);
        const heatNow =
          inside * (0.5 - d * 0.08) * (0.85 + 0.15 * Math.sin(t * 6)) * (1 + rich * 0.5);
        return inside > 0.5 ? ['#c9652a', Math.max(0, heatNow)] : ['#a9c3dc', 0.62];
      };
      const falling = 90;
      for (let j = 0; j < falling; j++) {
        const x = (hash(j, 61) - 0.5) * 17;
        const y = (hash(j, 62) - 0.5) * 17;
        const z = 5 - ((t * (1 + hash(j, 63) * 0.6) + hash(j, 64) * 5 + 20) % 5);
        // Flakes melt over the warm area instead of putting the fire out.
        const melt = Math.hypot(x - spot[0], y - spot[1]) < warm ? clamp01((z - 1.4) * 1.5) : 1;
        k.add(x + y + 0.9, () => {
          k.ctx.globalAlpha = 0.85 * melt;
          k.ctx.fillStyle = '#eef6ff';
          k.ctx.beginPath();
          k.ctx.arc(...k.p(x + Math.sin(t + j) * 0.2, y, z), 0.045, 0, 7);
          k.ctx.fill();
        });
      }
      const power = seg(t, lit, lit + 0.6);
      for (const s of [-1, 1]) k.box(spot[0] + s * 0.22, spot[1] + 0.1, 0, 0.42, 0.14, '#6b4a2c');
      tongue(k, spot[0], spot[1], (1.7 + rich * 1.1) * power, 0.55 + rich * 0.2, 3);
      ablaze(k, spot, power * 0.6);
      embers(k, [...spot, 0.6], 0.6, HOT, power, 16);
      k.lamp(...spot, 0.8, color, power * (1.2 + rich));
      glow(k, [...spot, 0.8], 2.6 + rich, color, 0.4 * power);
      halo(k, spot, 0.06, Math.min(warm, r + 0.5), color, 0.6 * power, 0.07);
      k.mage(mage);
      pals.forEach(([from, to], j) => {
        const u = seg(t, 0.8 + j * 0.2, 1.9 + j * 0.2);
        const shiver = Math.sin(t * 40) * 0.035 * (1 - u);
        k.pal(blend(from, to, u), { dx: shiver, tint: ['#a9c3dc', 0.45 * (1 - u)] });
      });
      // A precious component makes the flame stronger.
      if (t < gem + 0.6) {
        const p = arcPath([...mage, 1.2], [...spot, 0.8], 1.2)(seg(t, gem, gem + 0.5, linear));
        if (t > gem - 0.4)
          shard(k, p, [p[0], p[1], p[2] + 1], 0.42, '#7fd6ff', seg(t, gem - 0.4, gem - 0.1));
      }
      shock(k, spot, 2.4, gem + 0.5, '#7fd6ff', 20);
      k.tell(spot, 0.9, end, 'flame', 'Тепло', 'всем в Малой Области, снег не гасит');
      k.tell(spot, gem + 0.6, end, 'flame', 'Сильнее', 'спасёт и от магического мороза', '#7fd6ff');
    },
  };
}

function torch(): SpellScene {
  const mage: Pt = [-4.5, 2.5];
  const start: Pt = [-3.5, 0.5];
  const go = 0.9;
  const end = 5;
  const finds: { at: Pt; h: number; tone: string }[] = [
    { at: [0.5, -1.5], h: 1.6, tone: '#77707e' },
    { at: [-0.5, 2.5], h: 0.6, tone: '#77707e' },
    { at: [2.5, 2.5], h: 0.6, tone: '#77707e' },
    { at: [6.5, -2.5], h: 1.3, tone: '#77707e' },
  ];
  const chest: Pt = [5.5, -0.5];
  return {
    color,
    board: 20,
    focus: [-0.6, -0.6],
    zoom: 1.08,
    length: end + 0.2,
    single: true,
    poster: 2.9,
    draw(k, t) {
      k.introUntil = 0.5;
      const u = seg(t, go, end - 0.8);
      const pal: Pt = [lerp(start[0], 4.3, u), 0.5 + Math.sin(u * Math.PI * 2) * 0.8];
      const born = seg(t, -0.2, 0.4, easeOut);
      const late = seg(t, go + 0.15, end - 0.65);
      const at: P3 = [
        lerp(lerp(mage[0] + 0.5, start[0], born), 4.3, late) + 0.35,
        lerp(lerp(mage[1] - 0.5, 0.5, born), 0.5, born) + Math.sin(late * Math.PI * 2) * 0.8 - 0.35,
        1.55 + Math.sin(t * 3) * 0.09,
      ];
      const reach = 4.2 * born;
      const dark = (x: number, y: number) =>
        0.88 * clamp01((Math.hypot(x - at[0], y - at[1]) - reach + 1.6) / 1.8);
      // Everything outside the circle of light drowns in the dark.
      k.tint = (x, y) => {
        const v = dark(x, y);
        return v > 0.05 ? ['#0b090d', v] : [color, 0.12 * born];
      };
      k.column = (x, y) => {
        const rock = finds.find((f) => f.at[0] === x && f.at[1] === y);
        return rock ? { h: rock.h, color: mix(rock.tone, '#0b090d', dark(x, y)) } : null;
      };
      k.mage(mage, { tint: ['#0b090d', dark(...mage) * 0.8] });
      k.pal(pal, { tint: ['#0b090d', dark(...pal) * 0.8] });
      k.box(...chest, 0, 0.8, 0.55, mix('#9b7445', '#0b090d', dark(...chest)));
      glow(k, [...chest, 0.6], 0.9, HOT, 0.4 * (1 - dark(...chest) / 0.88));
      orb(k, at, 0.2 * born, HOT);
      tongue(
        k,
        at[0] - 0.02,
        at[1] - 0.02,
        0.62 * born,
        0.26 * born,
        5,
        undefined,
        1,
        at[2] - 0.12,
      );
      embers(k, at, 0.2, HOT, born, 8);
      glow(k, at, 2, color, 0.5 * born);
      k.lamp(...at, color, 1.3 * born);
      k.tell(pal, 0.5, end, 'flame', 'Свет рядом', 'огонёк следует за целью');
      k.tell(pal, 2.2, end, 'eye', 'Вне боя', 'разведка темноты и сигналы', HOT);
    },
  };
}

function volcano(): SpellScene {
  const mage: Pt = [-7.5, 7.5];
  const c: Pt = [1.5, -1.5];
  const quake = 0.2;
  const rise = 1;
  const boom = 3.1;
  const end = 6;
  const size = 7;
  return {
    color,
    board: 36,
    focus: [-0.8, -1],
    zoom: 0.54,
    length: end + 0.2,
    single: true,
    poster: boom + 1.1,
    shakes: [
      { at: quake, power: 0.08 },
      { at: 0.7, power: 0.08 },
      { at: 1.2, power: 0.1 },
      { at: 1.8, power: 0.1 },
      { at: boom, power: 0.28 },
      { at: boom + 0.4, power: 0.14 },
    ],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Ритуал', actions: 0 },
        { at: rise - 0.2, label: 'Земля поднимается', actions: 0 },
        { at: boom - 0.1, label: 'Извержение', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      rune(k, [...mage, 0.03], 1.9, t, color, windowed(t, -1.4, end + 1, 0.4));
      const grow = seg(t, rise, boom + 0.1);
      const lava = seg(t, boom, boom + 1.8, easeOut);
      const tall = (x: number, y: number) => {
        const d = Math.hypot(x - c[0], y - c[1]);
        if (d > size) return 0;
        const cone = (1 - d / size) ** 1.25 * 7.2 * (0.9 + hash(x * 3 + 90, y * 7) * 0.2);
        return Math.min(cone, 5.2) * grow;
      };
      // Three streams run down the slopes and spread over the ground.
      const stream = (x: number, y: number) => {
        const d = Math.hypot(x - c[0], y - c[1]);
        if (d < 1.3) return seg(t, rise + 0.8, boom);
        if (d > lava * 11) return 0;
        const a = Math.atan2(y - c[1], x - c[0]) + Math.sin(d * 0.8) * 0.14;
        return [0.35, 1.35, 2.7].some((b) => Math.abs(a - b) * d < 0.75) ? 1 : 0;
      };
      k.column = (x, y) => {
        const h = tall(x, y);
        const hot = stream(x, y);
        if (h < 0.05 && !(hot && lava)) return null;
        const flow = 0.6 + 0.4 * Math.sin(Math.hypot(x - c[0], y - c[1]) * 1.6 - t * 6);
        return {
          h: Math.max(0.12, h),
          color: hot > 0.5 ? (flow > 0.6 ? '#ffb040' : '#f0581e') : h > 3.6 ? '#4a3a3c' : '#5d4c4a',
        };
      };
      // The first signs: cracks full of light and shivering ground.
      k.lift = (x, y) => {
        const d = Math.hypot(x - c[0], y - c[1]);
        const shake = windowed(t, quake, boom + 0.6, 0.3) * clamp01(1.4 - d / 11);
        return Math.max(0, Math.sin(x * 9 + y * 5 + t * 24)) * 0.14 * shake;
      };
      k.tint = (x, y) => {
        const d = Math.hypot(x - c[0], y - c[1]);
        const vein = Math.abs(Math.sin(x * 1.3 + y * 0.7) + Math.sin(y * 1.9 - x * 0.4)) < 0.28;
        const on = windowed(t, quake + d * 0.05, end + 1, 0.4) * clamp01(1.5 - d / 10);
        return vein && on > 0 && tall(x, y) < 0.05 ? ['#ff7a1f', on * 0.8] : null;
      };
      const top: P3 = [...c, 5 * grow];
      const out = windowed(t, boom, end + 1, 0.2);
      k.lamp(c[0] + 1, c[1] + 1, top[2], color, grow + out * 2);
      glow(k, [c[0], c[1], top[2] + 0.4], 3 + out * 2, color, grow * 0.5 + out * 0.4);
      const deep = c[0] + c[1] + 5;
      for (let j = 0; j < 46; j++) {
        const u = (t - boom + hash(j, 71)) / 1.5;
        const age = (u - Math.floor(u)) * 1.5;
        if (t < boom || u < hash(j, 71)) continue;
        const a = hash(j, 72) * Math.PI * 2;
        const v = 0.8 + hash(j, 73) * 3.4;
        const pos = (s: number): P3 => [
          c[0] + Math.cos(a) * v * s,
          c[1] + Math.sin(a) * v * s,
          top[2] + (5 + hash(j, 74) * 3) * s - 4.6 * s * s,
        ];
        beam(
          k,
          [pos(Math.max(0, age - 0.09)), pos(age)],
          j % 3 ? '#ff7a1f' : HOT,
          0.24,
          1 - age / 1.7,
          deep,
        );
      }
      shock(k, c, 12, boom, color, 24);
      for (let j = 0; j < 16; j++) {
        const u = clamp01((t - boom - j * 0.12) / 2.2);
        if (u <= 0) continue;
        const x = c[0] + (hash(j, 75) - 0.5) * 3 * (1 + u) - u * 2;
        const y = c[1] + (hash(j, 76) - 0.5) * 3 * (1 + u) + u * 2;
        k.add(deep - 3, () => {
          k.ctx.globalAlpha = 0.5 * (1 - u * 0.6);
          k.ctx.fillStyle = j % 2 ? '#453a40' : '#5a4c50';
          k.ctx.beginPath();
          k.ctx.arc(...k.p(x, y, top[2] + 1 + u * 5), 0.7 + u * 1.6, 0, 7);
          k.ctx.fill();
        });
      }
      k.tell(c, rise, boom, 'flame', 'Ритуал', 'пробуждает магму глубоко внизу');
      k.tell(c, boom, end, 'flame', 'Вулкан', 'или другой очаг огненной стихии');
    },
  };
}

export const flameScenes: Record<string, () => SpellScene> = {
  'вихрь-из-меток-пламени-подготовка-вихря': whirlReady,
  'вихрь-из-меток-пламени-взрыв-меток': markBlast,
  'метка-пламени': flameMark,
  'двойная-вспышка': twinFlash,
  'всполох-мести': vengefulFlare,
  'огненная-бомба': fireBomb,
  'огненная-вспышка': blindingFlash,
  'огненная-кара': fieryRetribution,
  поджог: setAblaze,
  'огненный-щит': fireShield,
  'поглощение-стихии': absorb,
  'источник-огня': hearth,
  'передвижной-факел': torch,
  'пробуждение-вулкана': volcano,
};
