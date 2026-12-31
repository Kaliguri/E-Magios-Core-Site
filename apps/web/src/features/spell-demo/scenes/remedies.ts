import {
  arcPath,
  beam,
  blast,
  bubbles,
  dart,
  decay,
  embers,
  glow,
  halo,
  heart,
  orb,
  prelude,
  puffs,
  shard,
  shock,
  sweep,
  sword,
} from '../fx';
import { slab } from '../machines';
import { vial } from '../props';
import { CELLS, mix, TEAM, type Icon, type P3, type Pt } from '../stage';
import { clamp01, easeBack, easeIn, hash, lerp, phase, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Poisons that help: antidotes, risky cures and useful tricks of the school. */

const GREY = '#8d96a3';
const GOLD = '#f2c14e';
const RED = '#ff5a5a';
const TOXIC = '#b06be0';
/** Close view for the spells of Near Distance. */
const NEAR = { board: 12, focus: [-0.2, -0.7] as Pt, zoom: 1.65 };
const MAGE: Pt = [-1.6, 1.3];
const PAL: Pt = [0.2, -0.3];
/** View for the spells thrown at an ally from afar. */
const FAR = { board: 16, focus: [-0.8, -1.2] as Pt, zoom: 1.3 };
const CASTER: Pt = [-2.5, 2.5];
const FRIEND: Pt = [2.5, -1.5];
const HAND: P3 = [CASTER[0] + 0.45, CASTER[1] - 0.45, 0.6];

function antidote(): SpellScene {
  const color = '#6fe0a8';
  const drink = 0.9;
  const tries = [2.4, 3.3];
  const end = 4.6;
  return {
    color,
    ...NEAR,
    length: end + 0.2,
    crit: true,
    poster: tries[0] + 0.1,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, MAGE, CELLS.near);
      k.mage(MAGE);
      const on = seg(t, drink, drink + 0.5);
      k.pal(PAL, { tint: [color, on * 0.25] });
      const fly = arcPath([MAGE[0] + 0.4, MAGE[1] - 0.4, 0.7], [...PAL, 1], 0.4);
      const level = 1 - seg(t, 0.45, drink + 0.2);
      vial(k, fly(seg(t, -0.2, 0.4)), 1.1, color, level, windowed(t, -1.2, drink + 0.6, 0.3));
      for (let j = 0; j < 8; j++) {
        const u = phase(t * 2.2 + j / 8);
        orb(k, [PAL[0], PAL[1], 1 - u * 0.35], 0.07, color, windowed(t, 0.45, drink + 0.2, 0.1));
      }
      k.lamp(...PAL, 0.4, color, on * 0.7);
      const layers = k.crit ? 2 : 1;
      for (let j = 0; j < layers; j++) {
        const pulse = tries.reduce((v, at) => v + decay(t, at, 0.5), 0);
        k.glass(
          ...PAL,
          0.02,
          0.95 + j * 0.24 + pulse * 0.06,
          0.92 + j * 0.16,
          j ? GOLD : color,
          on * (0.6 + pulse * 0.4),
        );
      }
      embers(k, [...PAL, 0.1], 0.8, color, on, 12);
      shock(k, PAL, 1.3, drink, color, 12);
      // Foreign poisons fall apart against the shell.
      tries.forEach((at, j) => {
        const side: P3 = j ? [PAL[0] + 0.1, PAL[1] - 0.6, 0.5] : [PAL[0] + 0.6, PAL[1] - 0.1, 0.5];
        dart(
          k,
          arcPath([side[0] + 3.5, side[1] - 2.5 + j * -1, 1.6], side, 0.3),
          at - 0.45,
          at,
          0.3,
          TOXIC,
        );
        puffs(k, [side[0], side[1]], 0.4, TOXIC, windowed(t, at, at + 0.8, 0.25), 7, 11 + j, 0.7);
        shock(k, [side[0], side[1]], 0.7, at, color, 9);
      });
      k.badges(PAL, [{ icon: 'shield', at: drink + 0.1, until: end }], 0.35);
      k.tell(
        PAL,
        drink + 0.1,
        end,
        'shield',
        k.crit ? '+2 к Спасброскам' : '+1 к Спасброскам',
        'против эффектов от ядов',
      );
      k.tell(PAL, drink + 0.7, end, 'gear', '10 раундов', 'действует антидот', GREY);
    },
  };
}

function dualPoison(): SpellScene {
  const color = '#c6e34f';
  const hit = 0.55;
  const burn = 1.2;
  const cure = 2.5;
  const end = 4.4;
  return {
    color,
    ...FAR,
    length: end + 0.2,
    crit: true,
    poster: cure + 0.4,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: burn - 0.2, label: 'Сначала яд', actions: 0 },
        { at: cure - 0.2, label: 'Затем лечение', actions: 0 },
      ]);
      prelude(k, CASTER);
      k.mage(CASTER);
      k.units(CASTER, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.4, 0.8, 0.25));
      dart(k, arcPath(HAND, [...FRIEND, 0.5], 0.7), 0, hit, 0.4, color);
      const harm = k.crit ? 0 : windowed(t, burn, cure, 0.3);
      const good = seg(t, cure, cure + 0.5);
      k.pal(FRIEND, {
        hits: k.crit ? [hit] : [hit, burn],
        tint: [good ? '#ff8a9a' : color, harm * 0.6 + decay(t, cure, 1.4) * 0.4],
      });
      // Two spirals of the same mixture: green goes down, red goes up.
      const swirl = windowed(t, hit, end + 1, 0.3);
      for (const s of [0, 1]) {
        const line = Array.from({ length: 22 }, (_, j): P3 => {
          const u = j / 21;
          const a = u * 7 + t * (s ? 3 : -3) + s * Math.PI;
          return [FRIEND[0] + Math.cos(a) * 0.72, FRIEND[1] + Math.sin(a) * 0.72, u * 1.2];
        });
        const power = s ? 0.25 + good * 0.75 : k.crit ? 0.15 : 0.9 - good * 0.8;
        beam(k, line, s ? RED : color, 0.08, swirl * power, FRIEND[0] + FRIEND[1] + 0.6);
      }
      k.lamp(...FRIEND, 0.5, good ? RED : color, harm + good * 0.7);
      puffs(k, FRIEND, 0.8, color, harm * 0.8, 12, 33, 0.8);
      if (!k.crit) shock(k, FRIEND, 1.2, burn, color, 14);
      shock(k, FRIEND, 1.3, cure, RED, 12);
      for (let j = 0; j < 6; j++) {
        const u = phase(t * 0.6 + j / 6);
        const at: P3 = [
          FRIEND[0] + (hash(j, 41) - 0.5) * 1.3,
          FRIEND[1] + (hash(j, 42) - 0.5) * 1.3,
          0.3 + u * 1.2,
        ];
        heart(k, at, 0.12, RED, good * Math.sin(Math.PI * u));
      }
      const low = k.crit || t < burn ? 3 : 2;
      k.units(FRIEND, 5, t > cure + 0.2 ? low + 2 : low, 'health', windowed(t, hit, end, 0.25));
      if (k.crit)
        k.tell(FRIEND, burn, end, 'shield', 'Без урона', 'согласная цель игнорирует яд', GOLD);
      else k.tell(FRIEND, burn, end, 'hit', '{1}', 'ядом, если сработал бросок на эффект');
      k.tell(FRIEND, cure, end, 'heart', '+2 Здоровья', 'согласной цели на Средней', RED);
    },
  };
}

function toughNeedles(): SpellScene {
  const color = '#6fb8ff';
  const strike = 2.7;
  const end = 5;
  const wards: { at: Pt; tone: string; name: string }[] = [
    { at: [-0.4, -2.2], tone: '#8fe3ff', name: 'Нижняя' },
    { at: [2, -2.6], tone: '#6fb8ff', name: 'Средняя' },
    { at: [2.7, 1.1], tone: '#8f8cff', name: 'Верхняя' },
  ];
  const foe: Pt = [4.1, -3.2];
  return {
    color,
    board: 16,
    focus: [-0.1, -1],
    zoom: 1.2,
    length: end + 0.2,
    single: true,
    poster: strike + 0.1,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: strike - 0.7, label: 'Урон по союзнику', actions: 0 },
        { at: strike - 0.1, label: 'Реакция', actions: 0 },
      ]);
      const mage: Pt = [-3.4, 2.6];
      prelude(k, mage);
      k.mage(mage);
      k.units(mage, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.4, 0.8, 0.25));
      halo(k, mage, 0.05, 0.8, color, decay(t, strike - 0.1, 0.7), 0.1);
      wards.forEach(({ at, tone, name }, j) => {
        const fired = j === 1 ? seg(t, strike - 0.08, strike) : 0;
        const land = 0.45 + j * 0.15;
        const a = 2.2 + j * 0.9;
        const born: P3 = [mage[0] + Math.cos(a) * 0.7, mage[1] + Math.sin(a) * 0.7, 1.2];
        const goal: P3 = [at[0], at[1], 1.15];
        const up = seg(t, -1, -0.4, easeBack);
        if (t < land - 0.45) shard(k, born, goal, 0.45 * up, tone);
        dart(k, arcPath(born, goal, 0.8), land - 0.45, land, 0.45, tone);
        const hang = seg(t, land, land + 0.2) * (1 - fired);
        const bob = Math.sin(t * 2.5 + j) * 0.05;
        shard(k, [at[0], at[1], 1.35 + bob], [at[0], at[1], 0], 0.36, tone, hang);
        glow(k, [at[0], at[1], 1.35], 0.6, tone, hang * 0.6);
        k.pal(at, { hits: j === 1 ? [strike] : [] });
        k.status(at, name, land + 0.1, j === 1 ? end : strike, tone);
        if (j === 1) {
          const guard = windowed(t, strike - 0.05, end, 0.12);
          k.glass(...at, 0.02, 1, 0.95, tone, guard);
          k.lamp(...at, 0.5, tone, guard);
          k.badges(at, [{ icon: 'shield', at: strike, until: end }], 0.35);
        }
      });
      const target = wards[1].at;
      const push = seg(t, strike - 0.25, strike, easeIn) - seg(t, strike + 0.15, strike + 0.6);
      const p: Pt = [lerp(foe[0], target[0] + 1.05, push), lerp(foe[1], target[1] - 0.25, push)];
      k.foe(p);
      sweep(k, p, 0.45, 1.1, 2.2, 1.9, strike - 0.05, TEAM.ink, 0.35);
      shock(k, target, 1.3, strike, wards[1].tone, 16);
      k.tell(mage, 0.6, end, 'gear', 'До 3 Игл', 'разным целям или одной, 10 раундов');
      k.tell(target, strike, end, 'shield', 'Стойкость +2', 'этого уровня и от этого урона');
      k.tell(mage, strike + 0.6, end, 'lock', 'Не больше 6 Игл', 'могут существовать сразу', GREY);
    },
  };
}

function healingVisions(): SpellScene {
  const color = '#ff9ad0';
  const hit = 0.55;
  const cure = 1.9;
  const end = 4.8;
  const foe: Pt = [3.9, 0.3];
  const tones = ['#ff8aa8', '#ffc46b', '#f4ee7a', '#8fe08a', '#7fc8ff', '#c79bff'];
  return {
    color,
    ...FAR,
    length: end + 0.2,
    crit: true,
    poster: 2.6,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, CASTER);
      k.mage(CASTER);
      k.units(CASTER, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.4, 0.8, 0.25));
      const path = arcPath(HAND, [...FRIEND, 0.5], 0.9);
      for (let j = 0; j < 7; j++) {
        const u = (t - j * 0.03) / (hit - 0.15);
        if (u > 0 && u < 1) orb(k, path(u), 0.16 - j * 0.015, tones[j % 6]);
      }
      const trip = seg(t, hit, hit + 0.7);
      const charmed = k.crit ? 0 : trip;
      // The world around the target melts into warm colours.
      k.tint = (x, y) => {
        const d = Math.hypot(x - FRIEND[0], y - FRIEND[1]);
        const r = 3.3 * trip;
        if (d > r) return null;
        const j = Math.floor(phase(d * 0.16 - t * 0.35 + Math.sin(x + t) * 0.06) * 6);
        return [tones[j], 0.62 * trip * (1 - d / 4.2)];
      };
      k.lift = (x, y) => {
        const d = Math.hypot(x - FRIEND[0], y - FRIEND[1]);
        return d < 3.3 ? Math.sin(d * 2 - t * 3) * 0.08 * trip : 0;
      };
      for (let j = 0; j < 9; j++) {
        // Flowers nobody else can see.
        const a = j * 2.4;
        const r = 1.1 + (j % 3) * 0.6;
        const [x, y] = [FRIEND[0] + Math.cos(a) * r, FRIEND[1] + Math.sin(a) * r];
        const h = seg(t, hit + 0.1 + j * 0.06, hit + 0.5 + j * 0.06, easeBack);
        k.box(x, y, 0, 0.07, 0.34 * h, '#5fa85a', { alpha: 0.9 });
        k.box(x, y, 0.32 * h, 0.26 * h, 0.13 * h, tones[j % 6], { alpha: 0.95 });
      }
      const sway = Math.sin(t * 3) * 0.09 * charmed;
      k.pal(FRIEND, { hits: [hit], dx: sway, tint: [color, trip * 0.35] });
      k.foe(foe);
      const good = seg(t, cure, cure + 0.4);
      for (let j = 0; j < 6; j++) {
        const u = phase(t * 0.6 + j / 6);
        const at: P3 = [
          FRIEND[0] + (hash(j, 51) - 0.5) * 1.3,
          FRIEND[1] + (hash(j, 52) - 0.5) * 1.3,
          0.4 + u * 1.1,
        ];
        heart(k, at, 0.13, RED, good * Math.sin(Math.PI * u));
      }
      shock(k, FRIEND, 1.3, cure, RED, 10);
      k.units(FRIEND, 5, t > cure + 0.2 ? 4 : 2, 'health', windowed(t, hit, end, 0.25));
      if (!k.crit) k.say(FRIEND, 'Вы все такие милые!', cure + 0.9, end, color);
      k.badges(foe, [{ icon: 'heart', at: cure + 0.9, until: k.crit ? 0 : end }]);
      k.tell(FRIEND, cure, end, 'heart', '+2 Здоровья', 'согласной цели на Средней', RED);
      if (k.crit)
        k.tell(FRIEND, cure + 0.6, end, 'shield', 'Без Очарования', 'разум остаётся ясным', GOLD);
      else
        k.tell(
          FRIEND,
          cure + 0.6,
          end,
          'heart',
          'Очарование всеми',
          '2 раунда, если сработал бросок',
        );
    },
  };
}

function poisonDetection(): SpellScene {
  const color = '#a4e04a';
  const go = 0.2;
  const end = 5;
  // Everything lies within Near Distance of the caster.
  const mage: Pt = [-0.4, 0.6];
  const spots: { at: Pt; tone: string; find: number }[] = [
    { at: [-1.5, -0.9], tone: color, find: 0.8 },
    { at: [0.9, -0.9], tone: TOXIC, find: 1.2 },
    { at: [1.6, 1.1], tone: color, find: 1.6 },
  ];
  return {
    color,
    ...NEAR,
    focus: [-0.3, -1.1],
    zoom: 1.45,
    length: end + 0.2,
    single: true,
    poster: 2.6,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1.7, label: 'До 10 минут: Концентрация', actions: 2 },
      ]);
      prelude(k, mage);
      const live = windowed(t, go, end + 1, 0.4);
      k.area(mage, CELLS.near, live * 0.7, seg(t, go, go + 0.6));
      k.mage(mage);
      for (const s of [0, 0.5]) {
        const v = phase(t * 0.7 + s);
        halo(k, mage, 0.04, 0.5 + v * 2.2, color, live * (1 - v) * 0.8, 0.06);
      }
      const [[gx, gy], [bx, by], pal] = spots.map((s) => s.at);
      // A goblet with wine on a stone.
      k.block(gx, gy, 0, 0.45, '#77707e');
      k.box(gx, gy, 0.45, 0.14, 0.18, '#c9a24a', { depth: 0.3 });
      k.box(gx, gy, 0.62, 0.42, 0.34, '#e0b95a', { depth: 0.35 });
      slab(k, [gx, gy, 0.94], [0.3, 0.3], 0.03, '#7a2440', gx + gy + 0.4);
      // A dagger on a stone.
      k.block(bx, by, 0, 0.45, '#77707e');
      sword(k, [bx - 0.32, by + 0.32, 0.72], 0.2, 1, 1.35);
      k.pal(pal);
      spots.forEach(({ at, tone, find }, j) => {
        const on = seg(t, find, find + 0.4) * live;
        const z = j === 2 ? 0.4 : 0.8;
        glow(k, [...at, z], 1, tone, on * (0.55 + 0.25 * Math.sin(t * 5 + j)));
        k.lamp(...at, z, tone, on * 0.7);
        shock(k, at, 0.9, find, tone, 12);
        for (let q = 0; q < 12; q++) {
          const u = phase(t * 0.8 + q / 12);
          const a = q * 2.4 + t;
          const r = 0.25 + u * 0.35;
          const spark = 0.11 * Math.sin(Math.PI * u);
          const c: P3 = [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, z + u * 0.7];
          k.box(...c, spark, spark, mix(tone, '#ffffff', 0.4), { alpha: on, depth: 0.9 });
        }
      });
      k.tell(mage, spots[0].find, end, 'eye', 'Яд найден', 'в еде, на клинке или в крови');
      k.tell(
        mage,
        spots[2].find,
        end,
        'gear',
        'Природа и сила',
        'зелёные искры природные, лиловые от смеси',
      );
      k.tell(mage, 2.7, end, 'hidden', 'Рецепт неизвестен', 'точную формулу так не узнать', GREY);
    },
  };
}

function antivenom(): SpellScene {
  const color = '#7ff0c0';
  const touch = 0.4;
  const pulls = [1, 2.1];
  const end = 4;
  const ills: { icon: Icon; tone: string }[] = [
    { icon: 'flame', tone: TOXIC },
    { icon: 'wave', tone: '#a4e04a' },
  ];
  return {
    color,
    ...NEAR,
    length: end + 0.2,
    crit: true,
    poster: 1.35,
    draw(k, t) {
      k.introUntil = -1.6;
      prelude(k, MAGE, CELLS.near);
      k.units(MAGE, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.4, 0.3, 0.25));
      const lean = windowed(t, 0.1, (k.crit ? pulls[1] : pulls[0]) + 0.6, 0.3) * 0.35;
      k.mage([MAGE[0] + lean, MAGE[1] - lean]);
      const count = k.crit ? 2 : 1;
      const gone = pulls.slice(0, count).map((at) => seg(t, at, at + 0.6));
      const sick = 0.6 - gone.reduce((v, g) => v + g, 0) * 0.3;
      k.pal(PAL, { tint: [ills[0].tone, sick * (gone[0] < 1 ? 1 : 0.6)] });
      puffs(
        k,
        PAL,
        0.75,
        gone[0] < 1 ? TOXIC : ills[1].tone,
        k.crit ? 1 - gone[1] : 0.5 + (1 - gone[0]) * 0.5,
        12,
        71,
        0.8,
      );
      const palm: P3 = [MAGE[0] + 0.75, MAGE[1] - 0.75, 0.55];
      beam(
        k,
        [palm, [PAL[0] - 0.36, PAL[1] + 0.36, 0.5]],
        color,
        0.14,
        windowed(t, touch, end - 1, 0.2),
      );
      halo(k, PAL, 0.05, 0.85, color, windowed(t, touch, end + 1, 0.3) * 0.8, 0.09);
      ills.slice(0, count).forEach(({ tone }, j) => {
        // The venom leaves the body as a dark drop and burns up in the light.
        const at = pulls[j];
        const u = seg(t, at, at + 0.6);
        const out: P3 = [PAL[0], PAL[1], 0.6 + u * 1.15];
        const life = u > 0 ? 1 - seg(t, at + 0.75, at + 1) : 0;
        orb(k, out, 0.3 * seg(u, 0, 0.4), tone, life);
        const tail = Array.from({ length: 8 }, (_, q): P3 => {
          const s = q / 7;
          return [PAL[0] + Math.sin(s * 6 + t * 8) * 0.12, PAL[1], lerp(0.5, out[2], s)];
        });
        beam(k, tail, tone, 0.12, life * (1 - u * 0.5));
        if (t > at + 0.75)
          embers(k, [PAL[0], PAL[1], 1.4], 0.5, color, decay(t, at + 0.75, 0.8), 14);
        shock(k, PAL, 1.2, at + 0.7, color, 14);
      });
      k.badges(
        PAL,
        ills.map(({ icon, tone }, j) => ({
          icon,
          at: -1.5,
          until: j < count ? pulls[j] + 0.3 : end,
          color: tone,
        })),
        0.2,
      );
      k.tell(PAL, pulls[0] + 0.3, end, 'heart', 'Эффект яда снят', 'один, по выбору Заклинателя');
      if (k.crit)
        k.tell(PAL, pulls[1] + 0.3, end, 'gear', 'Ещё раз', 'Заклинание применяется дважды', GOLD);
      else
        k.tell(
          PAL,
          pulls[1],
          end,
          'hidden',
          'Сильный яд',
          'ритуал или артефакт может устоять',
          GREY,
        );
    },
  };
}

function blindRage(): SpellScene {
  const color = '#ff4d4d';
  const hit = 0.5;
  const turn = 1.4;
  const blind = 4.3;
  const end = 6;
  const foes: Pt[] = [
    [3.4, -3.4],
    [3.9, -0.7],
  ];
  return {
    color,
    ...FAR,
    zoom: 1.2,
    length: end + 0.2,
    crit: true,
    poster: 2.5,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: turn - 0.1, label: 'Ход цели', actions: 0 },
        { at: blind - 0.1, label: 'После хода', actions: 0 },
      ]);
      prelude(k, CASTER);
      k.mage(CASTER);
      k.units(CASTER, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.4, 0.8, 0.25));
      dart(k, arcPath(HAND, [...FRIEND, 0.5], 0.7), 0, hit, 0.36, color);
      const total = k.crit ? 6 : 5;
      const step = (blind - 0.4 - turn - 0.3) / total;
      const blows = Array.from({ length: total }, (_, j) => turn + 0.4 + j * step);
      const rage = windowed(t, hit, blind, 0.3);
      let at: Pt = FRIEND;
      const flash = blows.map((when, j) => {
        const foe = foes[j % 2];
        const goal: Pt = [foe[0] - 0.7, foe[1] + (j % 2 ? 0.1 : 0.7)];
        const u = seg(t, when - 0.16, when, easeIn);
        at = [lerp(at[0], goal[0], u), lerp(at[1], goal[1], u)];
        return decay(t, when, 0.3);
      });
      const dark = seg(t, blind, blind + 0.4);
      const stray = Math.sin(t * 2) * 0.12 * dark;
      const here: Pt = [at[0] + stray, at[1] + stray];
      k.pal(here, {
        tint: [color, rage * 0.65],
        size: 1 + rage * 0.18,
        dx: Math.sin(t * 40) * 0.02 * rage,
      });
      k.lamp(...here, 0.5, color, rage);
      glow(k, [...here, 0.4], 1.4, color, rage * 0.45);
      embers(k, [...here, 0.1], 0.9, color, rage, 14);
      foes.forEach((p, j) => {
        k.foe(p, { hits: blows.filter((_, q) => q % 2 === j) });
        k.badges(p, [{ icon: 'hit', at: blows[j], until: end }]);
      });
      blows.forEach((when, j) => {
        sweep(k, foes[j % 2], 0.45, 1, j * 2.1, 2.2, when - 0.05, j % 2 ? '#ffffff' : color, 0.4);
        if (flash[j] > 0) shock(k, foes[j % 2], 0.9, when, color, 8);
      });
      // A veil closes over the eyes and the world goes dark.
      k.tint = (x, y) =>
        dark > 0 && Math.hypot(x - here[0], y - here[1]) < 3.2
          ? ['#0c0508', 0.75 * dark * (1 - Math.hypot(x - here[0], y - here[1]) / 4)]
          : null;
      for (const z of [0.46, 0.58])
        beam(
          k,
          [
            [here[0] - 0.38, here[1] + 0.38, z],
            [here[0] + 0.38, here[1] + 0.38, z],
            [here[0] + 0.38, here[1] - 0.38, z],
          ],
          '#140f12',
          0.13,
          dark,
          here[0] + here[1] + 0.4,
          false,
        );
      const spent = blows.filter((when) => t > when).length;
      k.actions(here, total, spent, total - 3, windowed(t, hit + 0.3, blind, 0.2));
      k.badges(here, [{ icon: 'hidden', at: blind + 0.1, until: end, color: GREY }]);
      k.tell(
        FRIEND,
        hit + 0.3,
        end,
        'speed',
        k.crit ? '+3 Действия' : '+2 Действия',
        'на следующий ход цели',
      );
      k.tell(FRIEND, blind, end, 'hidden', 'Слепота (3)', 'в конце этого хода, на 3 раунда', GREY);
      if (k.crit)
        k.tell(
          FRIEND,
          blind + 0.6,
          end,
          'gear',
          'Или 5 раундов',
          'Слепоты вместо третьего Действия',
          GOLD,
        );
    },
  };
}

function deathlikeSleep(): SpellScene {
  const color = '#8f8cff';
  const drop = 0.4;
  const wake = 4.7;
  const end = 6.2;
  return {
    color,
    ...NEAR,
    zoom: 1.45,
    length: end + 0.2,
    single: true,
    poster: 3,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: '1 минута подготовки', actions: 0 },
        { at: drop + 0.6, label: 'Яд действует', actions: 0 },
        { at: wake - 0.1, label: 'Отмена', actions: 0 },
      ]);
      prelude(k, MAGE);
      const hide = windowed(t, 1.5, wake - 0.3, 0.6);
      const mage: Pt = [MAGE[0] - hide * 0.9, MAGE[1] + hide * 0.9];
      k.mage(mage);
      vial(
        k,
        arcPath([MAGE[0] + 0.4, MAGE[1] - 0.4, 0.7], [...PAL, 0.95], 0.2)(seg(t, -0.4, 0.2)),
        0.9,
        color,
        1 - seg(t, 0.2, drop + 0.3),
        windowed(t, -1.3, drop + 0.6, 0.3),
      );
      const dead = seg(t, drop + 0.4, drop + 1.1) - seg(t, wake, wake + 0.5);
      k.pal(PAL, { height: 1 - dead * 0.6, tint: ['#8f97a8', dead * 0.85] });
      // The heart beats, slows down, stops, and starts again.
      const calm = seg(t, drop + 0.3, drop + 1.6) - seg(t, wake, wake + 0.3);
      const beat = Math.max(0, Math.sin(t * lerp(9, 2.5, calm))) ** 4;
      const core: P3 = [PAL[0], PAL[1], 1.35];
      const shown = windowed(t, drop, end + 1, 0.3);
      heart(
        k,
        core,
        0.24 + beat * 0.07 * (1 - calm),
        mix(RED, '#5a5f70', calm),
        shown * (1 - calm * 0.35),
      );
      k.lamp(...PAL, 0.5, RED, shown * (1 - calm) * 0.6);
      halo(k, PAL, 0.04, 0.95, color, dead * 0.7, 0.07);
      // A guard comes, looks and believes.
      const come = seg(t, 1.6, 2.4) - seg(t, 3.7, 4.6);
      const foe: Pt = [lerp(7, 1.8, come), lerp(-4.4, -0.5, come)];
      k.foe(foe, { z: Math.abs(Math.sin(t * 8)) * 0.07 * (come > 0.02 && come < 0.98 ? 1 : 0) });
      k.say(foe, 'Мёртв. Уходим.', 2.5, 3.8, TEAM.foe);
      k.say(PAL, 'Фух, ушли.', wake + 0.45, end, TEAM.pal);
      shock(k, PAL, 1.2, wake, color, 12);
      k.tell(PAL, drop + 1, end, 'hidden', 'Выглядит мёртвым', 'до 1 дня или до отмены');
      k.tell(MAGE, 3.9, end, 'eye', 'Сильный маг заметит', 'Заклинатель выше уровнем', GREY);
    },
  };
}

function savingPoison(): SpellScene {
  const color = '#ff7a6b';
  const hit = 0.5;
  const second = 2;
  const crash = 3.3;
  const end = 5;
  return {
    color,
    ...FAR,
    length: end + 0.2,
    single: true,
    poster: 1.1,
    shakes: [{ at: crash, power: 0.08 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: second - 0.2, label: 'Раунд 2', actions: 0 },
        { at: crash - 0.2, label: 'Расплата', actions: 0 },
      ]);
      prelude(k, CASTER);
      k.mage(CASTER);
      k.units(CASTER, 3, t > 0 ? 1 : 3, 'will', windowed(t, -1.4, 0.8, 0.25));
      dart(k, arcPath(HAND, [...FRIEND, 0.5], 0.7), 0, hit, 0.42, color);
      const rise = seg(t, hit, hit + 0.4, easeBack);
      const fall = seg(t, crash, crash + 0.4, easeIn);
      const power = rise * (1 - fall);
      const weak = 0.72;
      k.pal(FRIEND, {
        hits: [crash],
        height: lerp(weak, 1, clamp01(power)),
        size: 1 + power * 0.12,
        tint: [fall > 0 ? '#6f7686' : color, power * 0.4 + fall * 0.45],
      });
      k.lamp(...FRIEND, 0.5, color, power);
      glow(k, [...FRIEND, 0.5], 1.6, color, power * 0.5);
      halo(k, FRIEND, 0.04, 0.95, color, power, 0.1);
      // A column of borrowed strength.
      for (let j = 0; j < 12; j++) {
        const u = phase(t * 1.2 + j / 12);
        const a = j * 2.4;
        const [x, y] = [FRIEND[0] + Math.cos(a) * 0.75, FRIEND[1] + Math.sin(a) * 0.75];
        beam(
          k,
          [
            [x, y, u * 1.5],
            [x, y, u * 1.5 + 0.35],
          ],
          color,
          0.06,
          power * Math.sin(Math.PI * u),
          undefined,
          false,
        );
      }
      shock(k, FRIEND, 1.6, hit, color, 18);
      blast(k, FRIEND, 0.3, crash, TOXIC, 8);
      puffs(k, FRIEND, 0.9, TOXIC, windowed(t, crash, end + 1, 0.3) * 0.8, 12, 81, 0.6);
      bubbles(k, FRIEND, 0.9, fall, 4);
      const now =
        t < hit
          ? 1
          : t < crash
            ? 1 + Math.min(4, Math.floor((t - hit) / 0.12))
            : Math.max(1, 5 - Math.floor((t - crash) / 0.1));
      k.units(FRIEND, 6, now, 'health', windowed(t, -1.2, end, 0.25));
      k.tell(FRIEND, hit, end, 'heart', '+4 Здоровья', 'согласной цели, сразу');
      k.tell(
        FRIEND,
        crash,
        end,
        'heart',
        'Здоровье: 1',
        'через 2 раунда, при любых условиях',
        TOXIC,
      );
    },
  };
}

export const remedyScenes: Record<string, () => SpellScene> = {
  антидот: antidote,
  'двойственный-яд': dualPoison,
  'иглы-стойкости': toughNeedles,
  'лечебные-галлюцинации': healingVisions,
  'обнаружение-ядов': poisonDetection,
  противоядие: antivenom,
  'слепая-ярость': blindRage,
  'смертельный-сон': deathlikeSleep,
  'спасительный-яд': savingPoison,
};
