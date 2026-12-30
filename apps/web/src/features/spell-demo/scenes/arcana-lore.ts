import {
  ablaze,
  arcPath,
  beam,
  decay,
  embers,
  glow,
  halo,
  orb,
  prelude,
  rune,
  shock,
  shot,
  sweep,
  tetherLight,
} from '../fx';
import { slab } from '../machines';
import { CELLS, TEAM, type P3, type Pt, type Stage } from '../stage';
import { easeOut, hash, lerp, seg, thrust, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Arcana that is not an attack: a weapon in hand, servants and the search for magic. */

const color = '#a78bff';
const GOLD = '#f2c14e';

const SHAPES: Record<'blade' | 'spear' | 'hammer', Pt[]> = {
  blade: [
    [-0.15, -0.05],
    [0.12, -0.05],
    [0.12, -0.2],
    [0.22, -0.2],
    [0.22, -0.08],
    [1.05, -0.09],
    [1.3, 0],
    [1.05, 0.09],
    [0.22, 0.08],
    [0.22, 0.2],
    [0.12, 0.2],
    [0.12, 0.05],
    [-0.15, 0.05],
  ],
  spear: [
    [-0.5, -0.04],
    [1.05, -0.04],
    [1.05, -0.15],
    [1.55, 0],
    [1.05, 0.15],
    [1.05, 0.04],
    [-0.5, 0.04],
  ],
  hammer: [
    [-0.25, -0.05],
    [0.75, -0.05],
    [0.75, -0.36],
    [1.2, -0.36],
    [1.2, 0.36],
    [0.75, 0.36],
    [0.75, 0.05],
    [-0.25, 0.05],
  ],
};

/** Weapon made of light; the angle is on screen. */
function ether(k: Stage, at: P3, shape: Pt[], rot: number, alpha: number) {
  if (alpha <= 0.01) return;
  glow(k, [at[0] + 0.4, at[1], at[2] + 0.2], 1.3, color, 0.4 * alpha);
  k.add(at[0] + at[1] + 0.9, () => {
    const { ctx } = k;
    ctx.translate(...k.p(...at));
    ctx.rotate(rot);
    ctx.globalAlpha = alpha * 0.9;
    k.poly(shape, color);
    ctx.globalAlpha = alpha;
    ctx.scale(1, 0.45);
    k.poly(shape, '#f1ecff');
  });
}

function arcaneWeapon(): SpellScene {
  const mage: Pt = [-1.3, 0.5];
  const foe: Pt = [0.6, 0.5];
  const made = 0.9;
  const hits = [2.1, 3.7];
  const end = 4.9;
  return {
    color,
    board: 12,
    focus: [-0.8, -0.3],
    zoom: 1.65,
    length: end + 0.2,
    crit: true,
    poster: hits[0] + 0.03,
    shakes: hits.map((at) => ({ at, power: 0.08 })),
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: 1.4, label: 'Удар', actions: 1 },
        { at: 2.9, label: 'Каждый ход: Концентрация', actions: 1 },
      ]);
      prelude(k, mage);
      const step = hits.reduce((v, at) => v + thrust(t, at, 0.2, 0.1, 0.4), 0);
      const at: Pt = [mage[0] + step * 0.45, mage[1]];
      k.mage(at);
      k.units(mage, 3, t > -0.35 ? 2 : 3, 'will', windowed(t, -1.4, 0.8, 0.25));
      const grip: P3 = [at[0] + 0.45, at[1] + 0.25, 0.5];
      // Threads run along the arms and weave the weapon.
      for (let j = 0; j < 5; j++) {
        const u = seg(t, -0.5 + j * 0.08, 0.2 + j * 0.08);
        const a = j * 1.3 + t * 5;
        const start: P3 = [at[0] + Math.cos(a) * 0.55, at[1] + Math.sin(a) * 0.55, 0.15 + j * 0.13];
        beam(k, [start, grip], color, 0.04, u * (1 - seg(t, made, made + 0.4)));
      }
      const swing = hits.reduce(
        (v, h) =>
          v -
          seg(t, h - 0.6, h - 0.2) * 0.9 +
          seg(t, h - 0.14, h + 0.02) * 2.2 -
          seg(t, h + 0.3, h + 0.7) * 1.3,
        0,
      );
      const rot = -0.85 + swing;
      // The caster tries every form and keeps the blade.
      const form = (from: number, to: number) => windowed(t, from, to, 0.12);
      ether(k, grip, SHAPES.hammer, rot, form(-0.1, 0.35));
      ether(k, grip, SHAPES.spear, rot, form(0.25, 0.75));
      ether(k, grip, SHAPES.blade, rot, form(0.65, end + 1));
      k.lamp(...grip, color, seg(t, -0.2, 0.2) * 0.6);
      k.foe(foe, { hits });
      hits.forEach((h, j) => {
        sweep(k, at, 0.45, 2.1, j ? 1 : -1, j ? -2 : 2, h - 0.05, color, 0.5);
        shock(k, foe, k.crit ? 1.4 : 0.9, h, '#d9ccff', k.crit ? 20 : 10);
      });
      k.badges(
        foe,
        hits.map((h) => ({ icon: 'hit' as const, at: h, until: end })),
      );
      k.tell(mage, 0, hits[0], 'gear', 'Любая форма', 'режущий, колющий или дробящий урон');
      if (k.crit) k.tell(foe, hits[0], end, 'hit', '{c1}', 'урон каждого Удара', GOLD);
      else k.tell(foe, hits[0], end, 'hit', 'Обычный Удар', 'атака Аркановым Оружием');
    },
  };
}

/** Servant: a cube one can see through. */
function ghost(k: Stage, at: Pt, alpha: number, { z = 0, tall = 1, name = '' } = {}) {
  k.cube(at, color, name, { alpha: alpha * 0.82, z, height: tall, name });
  k.glass(...at, z, 0.74, 0.74 * tall, color, alpha * 0.55);
  k.lamp(...at, 0.5, color, alpha * 0.35);
}

function servant(): SpellScene {
  const mage: Pt = [-1.5, 1.5];
  const orderAt = 0.9;
  const pick = 1.6;
  const drop = 2.8;
  const more = 3.1;
  const end = 5.6;
  const crate: Pt = [4.5, -2.5];
  const shelf: Pt = [-0.5, -2.5];
  return {
    color,
    board: 14,
    focus: [0.5, -0.6],
    zoom: 1.3,
    length: end + 0.2,
    single: true,
    poster: more + 1.5,
    draw(k, t) {
      k.introUntil = 0.5;
      prelude(k, mage);
      const ride = seg(t, more + 0.8, end);
      const horse: Pt = [lerp(-1.5, 0, ride), 3.5];
      const riding = seg(t, more + 0.4, more + 0.8);
      const at: Pt = [lerp(mage[0], horse[0], riding), lerp(mage[1], horse[1], riding)];
      k.mage(at, { z: riding * 0.82 + Math.sin(Math.PI * riding) * 0.7 });
      const born = seg(t, 0, 0.5);
      // The first one fetches a heavy crate.
      const go = seg(t, orderAt + 0.2, pick);
      const back = seg(t, pick + 0.1, drop - 0.1);
      const x = lerp(lerp(0.5, crate[0] - 0.9, go), shelf[0] + 0.9, back);
      const y = lerp(lerp(0.5, crate[1], go), shelf[1], back);
      ghost(k, [x, y], born, { tall: 1.25, name: 'Слуга' });
      const held = seg(t, pick, pick + 0.15) * (1 - seg(t, drop, drop + 0.15));
      const box: Pt = t < pick ? crate : t < drop ? [x, y] : [shelf[0], shelf[1]];
      k.box(box[0], box[1], held * 1.0, 0.72, 0.6, '#9b7445', { depth: 0.3 });
      shock(k, [0.5, 0.5], 1, 0.1, color, 12);
      k.say(at, 'Неси сюда!', orderAt, orderAt + 1, TEAM.mage);
      // Three more: a mount, a pair of hands and one more who minds the fire.
      const second = seg(t, more, more + 0.4);
      if (second > 0) {
        const [hx, hy] = horse;
        slab(k, [hx, hy, 0.32], [1.5, 0.62], 0.5, color, hx + hy + 0.05, second * 0.75);
        for (const [dx, dy] of [
          [-0.6, -0.2],
          [-0.6, 0.2],
          [0.6, -0.2],
          [0.6, 0.2],
        ])
          slab(k, [hx + dx, hy + dy, 0], [0.17, 0.17], 0.34, color, hx + hy + dy, second * 0.75);
        slab(k, [hx + 0.8, hy, 0.62], [0.4, 0.36], 0.75, color, hx + hy + 0.7, second * 0.75);
        glow(k, [hx, hy, 0.4], 1.2, color, 0.3 * second);
      }
      const third = seg(t, more + 0.2, more + 0.6);
      const pal: Pt = [2.5, 2.5];
      k.pal(pal);
      for (const s of [-1, 1]) {
        const q: P3 = [pal[0] + s * 0.5, pal[1] - s * 0.5, 0.95 + Math.sin(t * 6 + s) * 0.1];
        slab(k, q, [0.36, 0.36], 0.26, color, pal[0] + pal[1] + 0.8, third * 0.85);
        glow(k, q, 0.5, color, third * 0.5);
      }
      const fourth = seg(t, more + 0.4, more + 0.8);
      ghost(k, [4.5, 0.5], fourth, { tall: 1.25 });
      k.box(5.5, 0.5, 0, 0.5, 0.14, '#6b4a2c', { alpha: fourth });
      ablaze(k, [5.4, 0.2], seg(t, more + 1, more + 1.5) * 0.7);
      for (const p of [horse, pal, [4.5, 0.5] as Pt]) shock(k, p, 0.9, more + 0.3, color, 8);
      k.tell(mage, 0.2, end, 'gear', 'Слуга', 'носит, убирает, возит, гладит');
      k.tell(mage, more, end, 'gear', 'До 4 слуг', 'пока не отпущены или разрушены');
    },
  };
}

function detectMagic(): SpellScene {
  const mage: Pt = [0.5, 0.5];
  const r = CELLS.smallArea;
  const finds: { at: Pt; tone: string; text: string }[] = [
    { at: [3.5, -0.5], tone: '#ff8a4a', text: 'Предмет' },
    { at: [-1.5, -2.5], tone: '#5fd0ff', text: 'Существо' },
    { at: [-0.5, 3.5], tone: '#8fd14f', text: 'Руда' },
  ];
  const plain: Pt = [2.5, 2.5];
  const end = 4.8;
  return {
    color,
    board: 14,
    focus: [0, -0.4],
    zoom: 1.28,
    length: end + 0.2,
    single: true,
    poster: 1.9,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 2.6, label: '10 минут: Концентрация', actions: 2 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      const live = windowed(t, 0, end + 1, 0.4);
      k.area(mage, r, live, seg(t, 0, 0.8, easeOut));
      // Threads feel their way from the caster to the edge of the area.
      for (let j = 0; j < 14; j++) {
        const a = (j / 14) * Math.PI * 2;
        const far = seg(t, 0.05 + (j % 3) * 0.1, 1 + (j % 3) * 0.1, easeOut) * (r + 0.2);
        const line = Array.from({ length: 12 }, (_, q): P3 => {
          const d = 0.5 + (q / 11) * Math.max(0, far - 0.5);
          const b = a + Math.sin(d * 1.3 + t * 2 + j) * 0.16;
          return [
            mage[0] + Math.cos(b) * d,
            mage[1] + Math.sin(b) * d,
            0.12 + Math.sin(d * 2 - t * 4) * 0.08,
          ];
        });
        beam(k, line, color, 0.04, live * 0.8, -200, false);
      }
      k.box(...finds[0].at, 0, 0.66, 0.5, '#8a6a44');
      k.box(...plain, 0, 0.66, 0.5, '#8a6a44');
      k.cube(finds[1].at, '#8d96a3', '', { name: '' });
      k.block(...finds[2].at, 0, 0.55, '#77707e');
      finds.forEach(({ at, tone, text }, j) => {
        const when = 0.8 + j * 0.3;
        const on = seg(t, when, when + 0.35);
        const beat = 0.8 + 0.2 * Math.sin(t * 3 + j);
        glow(k, [...at, 0.4], 1.5, tone, on * beat);
        halo(k, at, 0.35, 0.65 + 0.12 * Math.sin(t * 2 + j), tone, on * 0.8, 0.05);
        embers(k, [...at, 0.4], 0.4, tone, on, 9, j + 2);
        k.lamp(...at, 0.5, tone, on * 0.8);
        shock(k, at, 1, when, tone, 7);
        k.status(at, text, when, end, tone);
      });
      k.tell(mage, 0.9, end, 'eye', 'Где магия', 'существа, руда, предметы и аномалии');
      k.tell(mage, 2.6, end, 'hidden', 'Свойства не видны', 'а сильные прячут ауру', '#8d96a3');
    },
  };
}

function greatDetection(): SpellScene {
  const mage: Pt = [0.5, 0.5];
  const houses = Array.from({ length: 22 }, (_, j) => {
    const a = hash(j, 41) * Math.PI * 2;
    const d = 4 + hash(j, 42) * 11;
    return {
      at: [Math.round(Math.cos(a) * d) + 0.5, Math.round(Math.sin(a) * d) + 0.5] as Pt,
      h: 0.9 + hash(j, 43) * 1.2,
    };
  });
  const tones = ['#ff8a4a', '#5fd0ff', '#8fd14f', '#ff6fa8'];
  const strong: { at: Pt; tone: string }[] = [
    { at: [8.5, -5.5], tone: GOLD },
    { at: [-7.5, 3.5], tone: '#ff5a4a' },
    { at: [6.5, 8.5], tone: '#5fd0ff' },
  ];
  const wide = 17;
  const go = 0.3;
  const time = 1.6;
  const pick = 3.2;
  const end = 5.2;
  return {
    color,
    board: 36,
    focus: [-0.6, -0.6],
    zoom: 0.52,
    length: end + 0.2,
    single: true,
    poster: 2.6,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Ритуал', actions: 0 },
        { at: go, label: 'Сетка по всей Локации', actions: 0 },
        { at: pick, label: 'Нужная цель', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      rune(k, [...mage, 0.03], 1.8, t * 0.8, color, windowed(t, -1.4, end + 1, 0.4));
      const front = seg(t, go, go + time, easeOut) * wide;
      const live = seg(t, go, go + 0.3);
      const dim = 1 - seg(t, pick, pick + 0.5) * 0.6;
      k.column = (x, y) => {
        const house = houses.find(({ at }) => at[0] === x && at[1] === y);
        const tower = strong.find(({ at }) => at[0] === x && at[1] === y);
        return house || tower ? { h: tower ? 2.4 : house!.h, color: '#8a8177' } : null;
      };
      // Lines of force follow the streets and grow through the walls.
      for (let j = -5; j <= 5; j++) {
        const s = j * 3;
        const far = Math.sqrt(Math.max(0, front * front - s * s));
        if (far <= 0) continue;
        beam(
          k,
          [
            [s, -far, 0.04],
            [s, far, 0.04],
          ],
          color,
          0.07,
          live * 0.75 * dim,
          -400,
          false,
        );
        beam(
          k,
          [
            [-far, s, 0.04],
            [far, s, 0.04],
          ],
          color,
          0.07,
          live * 0.75 * dim,
          -400,
          false,
        );
      }
      halo(k, mage, 0.1, front, '#e6dcff', t < go + time ? live : 0, 0.16);
      const met = ([x, y]: Pt) =>
        go + time * (1 - Math.cbrt(1 - Math.min(0.999, Math.hypot(x - 0.5, y - 0.5) / wide)));
      houses.forEach(({ at, h }, j) => {
        if (j % 2) return;
        const on = seg(t, met(at), met(at) + 0.3) * dim;
        orb(k, [at[0], at[1], h + 0.35], 0.16, tones[(j / 2) % 4], on * 0.75);
      });
      strong.forEach(({ at, tone }, j) => {
        const on = seg(t, met(at), met(at) + 0.4);
        const chosen = j === 0 ? 1 + seg(t, pick, pick + 0.4) * 0.8 : dim;
        const up = 2.4 + on * 4.5;
        beam(
          k,
          [
            [...at, 2.4],
            [...at, up],
          ],
          tone,
          0.34 * chosen,
          on * Math.min(1, chosen),
          at[0] + at[1] + 1,
        );
        glow(k, [...at, 2.8], 2.4 * chosen, tone, on * 0.8 * Math.min(1, chosen));
        k.lamp(...at, 1.5, tone, on * chosen * 1.6);
        shock(k, at, 2.6, met(at), tone, 12);
      });
      if (t > pick) {
        k.area(strong[0].at, 1, seg(t, pick, pick + 0.3), 1, GOLD);
        shot(k, arcPath([...strong[0].at, 5], [...mage, 1], 2), pick + 0.2, pick + 1, 0.2, GOLD);
        tetherLight(k, mage, strong[0].at, GOLD, windowed(t, pick, end + 1, 0.4));
      }
      shock(k, mage, 4, go, color, 20);
      glow(k, [...mage, 0.6], 2.5, color, decay(t, go, 1));
      k.tell(mage, go + 0.6, end, 'eye', 'Вся Локация', 'слабый след отличим от источника');
      k.tell(mage, pick, end, 'eye', 'Точный поиск', 'вид магии или один артефакт', GOLD);
    },
  };
}

export const arcanaLoreScenes: Record<string, () => SpellScene> = {
  'аркановое-оружие': arcaneWeapon,
  'магический-слуга': servant,
  'обнаружение-магии': detectMagic,
  'великое-обнаружение-магии': greatDetection,
};
