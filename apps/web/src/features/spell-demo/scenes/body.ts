import { CELLS, REACH, TEAM, type P3, type Pt } from '../stage';
import {
  blend,
  arcPath,
  decay,
  beam,
  glow,
  orb,
  fire,
  embers,
  shock,
  ripple,
  heat,
  blast,
  sweep,
  lightning,
  puffs,
  afterimages,
  prelude,
} from '../fx';
import {
  clamp01,
  lerp,
  easeIn,
  easeOut,
  easeInOut,
  easeBack,
  seg,
  windowed,
  hash,
  phase,
} from '../timing';
import type { SpellScene } from '../types';

function instantStep(): SpellScene {
  const color = '#ffd24a';
  const from: Pt = [0.5, -0.5];
  const to: Pt = [-1.5, 1.5];
  const boom = 0.5;
  const fly = arcPath([4.5, -4.5, 0.8], [...from, 0.2], 2.2);
  return {
    color,
    board: 14,
    focus: [0.6, -0.8],
    zoom: 1.08,
    lead: 3,
    length: 3.4,
    reaction: true,
    poster: 0.6,
    shakes: [{ at: boom, power: 0.14 }],
    draw(k, t) {
      k.lift = ripple(t, from, 2, boom, 0.4);
      k.tint = heat(t, from, 1.6, boom, '#ff9a3c', '#7a2416', 2);
      prelude(k, from, 0, 3);
      k.area(
        from,
        1.6,
        windowed(t, -2.7, boom + 0.1, 0.3) * (0.75 + Math.sin(t * 9) * 0.25),
        1,
        '#ff6a3c',
      );
      k.foe([4.5, -4.5]);
      const shift: Pt = [1, 0];
      const step = seg(t, 0, 0.13, easeOut);
      const me = blend(from, to, step);
      const pal = blend(
        [from[0] + shift[0], from[1]],
        [to[0] + shift[0], to[1]],
        seg(t, 0.03, 0.16, easeOut),
      );
      if (t > 0) {
        afterimages(k, from, me, color, decay(t, 0, 0.9));
        afterimages(k, [from[0] + 1, from[1]], pal, '#7fbf78', decay(t, 0, 0.9));
      }
      k.mage(me);
      k.pal(pal);
      const u =
        seg(t, -2.2, -1.1, (v) => v) * 0.5 +
        seg(t, -1.1, 0, (v) => v) * 0.1 +
        seg(t, 0, boom, easeIn) * 0.4;
      if (t > -2.2 && t < boom) {
        const q = fly(u);
        orb(k, q, 0.26, '#ff7a35');
        k.lamp(...q, '#ff7a35', 0.9);
      }
      blast(k, from, 1.7, boom, '#ff7a35', 16);
      for (let j = 0; j < 7; j++) {
        const a = j * 0.9;
        fire(
          k,
          from[0] + Math.cos(a) * (0.4 + hash(j, 3) * 1.1),
          from[1] + Math.sin(a) * (0.4 + hash(j, 3) * 1.1),
          windowed(t, boom + 0.05, 2.8, 0.4) * 0.6,
          j,
        );
      }
      k.status(me, 'Уклонение +2', 0.2, 3.1);
      k.hurt(me, boom + 0.1, 'Мимо', { kind: '', life: 1.5 });
    },
  };
}

function swiftRush(): SpellScene {
  const color = '#ffd24a';
  const start: Pt = [-3.5, 1.5];
  const moves: { at: number; from: Pt; to: Pt; foe: Pt }[] = [
    { at: 0.1, from: start, to: [-1.5, -0.5], foe: [-0.5, -1.5] },
    { at: 2, from: [-1.5, -0.5], to: [1.5, -0.5], foe: [2.5, -1.5] },
  ];
  return {
    color,
    board: 12,
    focus: [-0.4, -0.2],
    zoom: 1.25,
    length: 4.3,
    borrows: 'усиленный-удар',
    damage: 'урон удара',
    poster: 0.38,
    shakes: moves.map(({ at }) => ({ at: at + 0.22, power: 0.08 })),
    draw(k, t) {
      prelude(k, start, REACH.small);
      const here = moves.reduce(
        (p, m) => blend(p, m.to, seg(t, m.at, m.at + 0.17, easeOut)),
        start,
      );
      moves.forEach(({ at, from, to, foe }, j) => {
        const hit = at + 0.22;
        if (t > at) {
          const head = blend(from, to, seg(t, at, at + 0.17, easeOut));
          afterimages(k, from, head, color, decay(t, at, 0.7));
          lightning(k, [...from, 0.4], [...head, 0.4], color, decay(t, at, 0.6), j + 3);
        }
        const push = seg(t, hit, hit + 0.25, easeOut) * 0.2;
        k.foe([foe[0] + push, foe[1] - push], { hits: [hit] });
        sweep(k, to, 0.45, 1.45, -1.8, 2.1, hit - 0.05, color, 0.45);
        shock(k, foe, 1, hit, '#fff0b8', 12);
        k.hurt(foe, hit, '{b1}', { life: 1.5 });
      });
      k.lamp(...here, 0.4, color, windowed(t, 0, 3.4, 0.4) * 0.6);
      k.mage(here);
      const spend = t - 1.75;
      if (spend > 0 && spend < 0.4)
        orb(k, [...here, 0.8 + spend * 2], 0.14, TEAM.will, 1 - spend / 0.4);
      k.status(here, '1 Воля', 1.55, 2.2, TEAM.will);
    },
  };
}

function kineticBoost(): SpellScene {
  const color = '#ffb03a';
  const y = 0.5;
  const hit = 1.45;
  return {
    color,
    board: 12,
    focus: [-1, -0.3],
    zoom: 1.3,
    length: 4.2,
    borrows: 'усиленный-удар',
    damage: 'урон удара',
    poster: hit + 0.12,
    shakes: [{ at: hit, power: 0.14 }],
    draw(k, t) {
      k.lift = ripple(t, [-1.5, y], 2, hit, 0.25);
      prelude(k, [-2.6, y]);
      const wind =
        seg(t, 1, 1.32) - seg(t, 1.36, hit, easeIn) * 1.7 + seg(t, hit + 0.3, hit + 0.8) * 0.7;
      const x = -2.6 - wind * 0.3;
      const charge = seg(t, -0.2, 1.1) * (1 - seg(t, hit, hit + 0.12));
      k.mage([x, y], { tint: [color, charge * 0.35] });
      k.lamp(x, y, 0.5, color, charge);
      // Three contours close around the body one after another.
      for (let j = 0; j < 3; j++) {
        const on = seg(t, j * 0.28, j * 0.28 + 0.22, easeOut) * (1 - seg(t, hit, hit + 0.1));
        const w = lerp(1.6, 0.85 + j * 0.05, on);
        const z = 0.14 + j * 0.24;
        const r = w / 2;
        const loop: P3[] = [
          [x - r, y + r, z],
          [x + r, y + r, z],
          [x + r, y - r, z],
        ];
        beam(k, loop, color, 0.08, on, x + y + 0.5);
        beam(k, [loop[0], [x - r, y - r, z], loop[2]], color, 0.05, on * 0.6, x + y - 0.3);
      }
      embers(k, [x, y, 0.1], 0.7, color, charge, 10);
      const fly = seg(t, hit, hit + 0.55, easeOut) * REACH.small;
      const fx = -1.5 + fly;
      if (t > hit)
        for (let j = 1; j < 4; j++)
          k.cube([Math.max(-1.5, fx - j * 0.4), y], '#e2604f', '', {
            alpha: decay(t, hit, 0.7) * (0.3 - j * 0.07),
            name: '',
          });
      k.foe([fx, y], {
        hits: [hit],
        z: Math.sin(Math.PI * seg(t, hit, hit + 0.55, (u) => u)) * 0.5,
      });
      k.strip(-1, 0, 3, 1, windowed(t, hit, 3.9, 0.2), seg(t, hit, hit + 0.4));
      for (let j = 0; j < 4; j++) {
        const u = clamp01((t - hit - j * 0.05) / 0.45);
        if (u <= 0 || u >= 1) continue;
        const r = 0.25 + u * 0.8;
        const ring = Array.from({ length: 17 }, (_, q): P3 => {
          const a = (q / 16) * Math.PI * 2;
          return [-1.7 + u * 3, y + Math.cos(a) * r * 0.8, 0.45 + Math.sin(a) * r * 0.55];
        });
        beam(k, ring, color, 0.09 * (1 - u) + 0.02, 1 - u);
      }
      blast(k, [-1.6, y], 0.9, hit, color, 14);
      k.hurt([-1.6, y], hit, '{b1}', { life: 1.8 });
      k.hurt([1.5, y], hit + 0.3, '+{1}', { kind: 'усиление', life: 1.9 });
    },
  };
}

function bullBlessing(): SpellScene {
  const color = '#ff5c4d';
  const charge = 1.6;
  const hit = 1.85;
  const y = 0.5;
  return {
    color,
    board: 8,
    focus: [-0.4, 0.4],
    zoom: 1.45,
    length: 4,
    poster: 1.1,
    shakes: [{ at: hit, power: 0.12 }],
    draw(k, t) {
      prelude(k, [-2.5, 1.5], REACH.near);
      k.mage([-2.5, 1.5]);
      const on = seg(t, 0.2, 0.55, easeBack);
      const paw = windowed(t, 0.9, charge, 0.1) * Math.abs(Math.sin(t * 14)) * 0.08;
      const x =
        -1.5 -
        paw -
        seg(t, 1.3, charge) * 0.2 +
        seg(t, charge, hit, easeIn) * 2.25 -
        seg(t, hit, hit + 0.4) * 0.35;
      k.pal([x, y], { tint: [color, clamp01(on) * 0.55] });
      k.lamp(x, y, 0.4, color, clamp01(on) * (0.7 + Math.sin(t * 7) * 0.15));
      glow(k, [x, y, 0.4], 1.3, color, clamp01(on) * 0.35);
      // Horns on the front corners.
      for (const s of [-1, 1]) {
        k.add(x + y + 0.35, () => {
          const at = (dx: number, dy: number, z: number) => k.p(x + 0.3 + dx, y + s * dy, z);
          k.ctx.globalAlpha = clamp01(on * 2);
          k.poly(
            [at(-0.08, 0.2, 0.7), at(0.06, 0.34, 0.7), at(0.2 * on, 0.55 * on, 0.7 + 0.42 * on)],
            s > 0 ? '#fff3df' : '#d8c7ac',
          );
        });
      }
      for (let j = 0; j < 6; j++) {
        const u = phase(t * 1.3 + j / 6);
        puffs(
          k,
          [x + 0.5 + u * 0.5, y + (j % 2 ? 0.2 : -0.2)],
          0.05,
          '#ffffff',
          clamp01(on) * (1 - u) * 0.5,
          1,
          300 + j,
          0.35,
        );
      }
      const back = seg(t, hit, hit + 0.35, easeOut) * 0.8;
      k.foe([1.4 + back, y], { hits: [hit], height: 1 - seg(t, hit, hit + 0.1) * 0.2 });
      shock(k, [-1.5, y], 1.2, 0.3, color, 10);
      if (t > charge)
        puffs(k, [-1.6, y], 0.5, '#b89a70', windowed(t, charge, charge + 0.8, 0.25), 8, 5, 0.3);
      blast(k, [1.1, y], 0.8, hit, color, 14);
      k.say([x, y], 'Муууу!', 0.65, 1.5);
      k.hurt([1.4 + back, y], hit, '+2', { kind: 'к урону вблизи' });
    },
  };
}

function haste(): SpellScene {
  const color = '#ffd24a';
  const start: Pt = [-6.5, 0.5];
  const next = 1.9;
  const paid = next + 0.35;
  const go = next + 0.9;
  const step = CELLS.small;
  const stops = [start[0], start[0] + step * 2];
  const run = 0.7;
  const hit = go + run + 0.7;
  const foe: Pt = [stops[1] + 1, 0.5];
  return {
    color,
    board: 26,
    focus: [-1.5, -0.5],
    zoom: 1,
    length: 6,
    crit: true,
    poster: go + run * 0.62,
    draw(k, t) {
      k.introUntil = 0.1;
      k.steps([
        { at: -9, label: 'Ход 1: каст', actions: 1 },
        { at: next, label: 'Ход 2: Концентрация', actions: 1 },
      ]);
      prelude(k, start);
      const moved = seg(t, go, go + run, easeInOut);
      const at: Pt = [lerp(stops[0], stops[1], moved), 0.5];
      const on = windowed(t, 0, 5.7, 0.25);
      // How far one move goes: the usual way and a Small Distance on top of it.
      const seen = windowed(t, paid + 0.1, 5, 0.25);
      k.strip(start[0] + 0.5, 0, step, 1, seen * 0.8, seg(t, paid + 0.1, paid + 0.4), TEAM.ink);
      k.strip(start[0] + 0.5 + step, 0, step, 1, seen, seg(t, paid + 0.35, paid + 0.65), color);
      const fast = windowed(t, go, go + run, 0.1);
      if (t > go) afterimages(k, [Math.max(stops[0], at[0] - 3.2), 0.5], at, color, fast);
      lightning(k, [Math.max(stops[0], at[0] - 4), 0.5, 0.3], [...at, 0.4], color, fast, 5);
      k.lamp(...at, 0.5, color, on * 0.9 + fast);
      glow(k, [...at, 0.4], 1.5, color, on * 0.45);
      blast(k, start, 1.4, 0, color, 18);
      const push = seg(t, hit - 0.12, hit, easeIn) - seg(t, hit + 0.05, hit + 0.3);
      k.mage([at[0] + push * 0.35, 0.5], { tint: [color, on * 0.25] });
      // Light runs around the body.
      for (let j = 0; j < 3; j++) {
        const a = t * 9 + (j / 3) * Math.PI * 2;
        const arc = Array.from({ length: 9 }, (_, q): P3 => {
          const b = a - (q / 8) * 1.5;
          return [at[0] + Math.cos(b) * 0.68, at[1] + Math.sin(b) * 0.68, 0.12 + j * 0.28];
        });
        beam(k, arc, color, 0.07, on);
      }
      k.foe(foe, { hits: [hit] });
      sweep(k, foe, 0.5, 1, 2.2, 1.9, hit - 0.05, TEAM.ink, 0.35);
      // Three actions of the turn and those given by the spell.
      const extra = t < next && k.crit ? 2 : 1;
      const total = t < 0.35 ? 3 : 3 + extra;
      const spent = t < next ? (t > -0.2 ? 1 : 0) : [paid, go, hit].filter((s) => t > s).length;
      k.actions(at, total, spent, total - 3, windowed(t, -1.1, 5.7, 0.2));
      if (t < next) {
        k.tell(at, 0.4, next, 'speed', k.crit ? '+2 Действия' : '+1 Действие', 'в этот ход');
      } else {
        k.tell(at, next + 0.1, 5.7, 'speed', '+1 Действие', 'каждый ход, пока держится');
        k.tell(at, paid + 0.4, 5.7, 'speed', '+6 клеток', 'Скорость: на Малую Дистанцию больше');
      }
    },
  };
}

export const bodyScenes: Record<string, () => SpellScene> = {
  ускорение: haste,
  'мгновенный-шаг': instantStep,
  'стремительный-рывок': swiftRush,
  'трех-контурное-наступательное-усиление-3-контур-кинетическое-усиление': kineticBoost,
  'благословение-быка': bullBlessing,
};
