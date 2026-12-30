import { CELLS, TEAM, type P3, type Pt } from '../stage';
import {
  blend,
  arcPath,
  decay,
  beam,
  glow,
  halo,
  orb,
  fire,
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
import { contourScenes } from './contours';

function instantStep(): SpellScene {
  const color = '#ffd24a';
  const from: Pt = [1.5, -1.5];
  const to: Pt = [-2.7, 2.7];
  const boom = 0.5;
  const end = 3.6;
  const fly = arcPath([5.2, -5.2, 0.8], [...from, 0.2], 2.2);
  return {
    color,
    board: 18,
    focus: [0.7, -1.1],
    zoom: 1,
    lead: 2.4,
    length: end + 0.2,
    crit: true,
    poster: 0.6,
    shakes: [{ at: boom, power: 0.18 }],
    draw(k, t) {
      k.introUntil = -1.2;
      k.steps([
        { at: -9, label: 'Атака по области', actions: 0 },
        { at: 0, label: 'Реакция', actions: 0 },
      ]);
      k.lift = ripple(t, from, 2.6, boom, 0.5);
      k.tint = heat(t, from, 2.4, boom, '#ff9a3c', '#7a2416', 2);
      k.area(
        from,
        2.2,
        windowed(t, -2, boom + 0.1, 0.3) * (0.75 + Math.sin(t * 9) * 0.25),
        1,
        '#ff6a3c',
      );
      k.foe([5.2, -5.2]);
      // Everyone taken along keeps the same place around the caster.
      const crew: [Pt, number][] = [[[1.3, 1.3], 0.03]];
      if (k.crit) crew.push([[-1.3, -1.3], 0.06]);
      const me = blend(from, to, seg(t, 0, 0.16, easeOut));
      afterimages(k, from, me, color, decay(t, 0, 0.9) * (t > 0 ? 1 : 0));
      k.mage(me);
      const safe = windowed(t, 0.1, end + 1, 0.2);
      halo(k, me, 0.05, 0.75, color, safe, 0.08);
      crew.forEach(([d, late], j) => {
        const a: Pt = [from[0] + d[0], from[1] + d[1]];
        const at = blend(a, [to[0] + d[0], to[1] + d[1]], seg(t, late, late + 0.16, easeOut));
        const tone = j ? '#f2c14e' : '#7fbf78';
        if (t > 0) afterimages(k, a, at, tone, decay(t, 0, 0.9));
        beam(
          k,
          [
            [...me, 0.4],
            [...at, 0.4],
          ],
          j ? tone : TEAM.will,
          0.09,
          windowed(t, -0.3, 0.7, 0.15),
        );
        k.pal(at);
        halo(k, at, 0.05, 0.75, tone, safe, 0.08);
        k.badges(at, [{ icon: 'shield', at: 0.35, until: end, color: j ? tone : color }]);
      });
      k.units(me, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.2, 0.34, 0.2));
      k.badges(me, [{ icon: 'shield', at: 0.35, until: end }]);
      const u = seg(t, -1.6, 0, (v) => v) * 0.6 + seg(t, 0, boom, easeIn) * 0.4;
      if (t > -1.6 && t < boom) {
        const q = fly(u);
        orb(k, q, 0.3, '#ff7a35');
        k.lamp(...q, '#ff7a35', 0.9);
      }
      blast(k, from, 2.2, boom, '#ff7a35', 22);
      for (let j = 0; j < 9; j++) {
        const a = j * 0.9;
        const r = 0.4 + hash(j, 3) * 1.7;
        const power = windowed(t, boom + 0.05, 3, 0.4) * 0.7;
        fire(k, from[0] + Math.cos(a) * r, from[1] + Math.sin(a) * r, power, j);
      }
      k.tell(me, 0.2, end, 'shield', 'Уклонение +2', 'и отход на Малую Дистанцию');
      k.tell(me, 0.7, end, 'gear', '1 Воля за каждого', 'с Ближней, с теми же бонусами', TEAM.will);
      if (k.crit) k.tell(me, 1.1, end, 'shield', 'Ещё один', 'без траты Воли', '#f2c14e');
    },
  };
}

function swiftRush(): SpellScene {
  const color = '#ffd24a';
  const start: Pt = [-6.5, 1.5];
  const moves: { at: number; from: Pt; to: Pt; foe: Pt }[] = [
    { at: 0.1, from: start, to: [-1.3, -0.5], foe: [-0.4, -1.4] },
    { at: 2.2, from: [-1.3, -0.5], to: [4.3, 0.2], foe: [5.2, -0.7] },
  ];
  const end = 4.4;
  return {
    color,
    board: 20,
    focus: [-1.6, -1.3],
    zoom: 1.1,
    length: end + 0.2,
    crit: true,
    borrows: 'усиленный-удар',
    damage: 'урон удара',
    poster: 0.42,
    shakes: moves.map(({ at }) => ({ at: at + 0.3, power: 0.1 })),
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Рывок', actions: 1 },
        { at: moves[1].at - 0.4, label: 'Ещё Рывок', actions: 1 },
      ]);
      prelude(k, start, CELLS.small);
      const here = moves.reduce(
        (p, m) => blend(p, m.to, seg(t, m.at, m.at + 0.22, easeOut)),
        start,
      );
      moves.forEach(({ at, from, to, foe }, j) => {
        const hit = at + 0.3;
        if (t > at) {
          const head = blend(from, to, seg(t, at, at + 0.22, easeOut));
          afterimages(k, from, head, color, decay(t, at, 0.8));
          lightning(k, [...from, 0.4], [...head, 0.4], color, decay(t, at, 0.7), j + 3);
          puffs(k, from, 0.6, '#b89a70', windowed(t, at, at + 0.8, 0.25), 8, 5 + j, 0.3);
        }
        const push = seg(t, hit, hit + 0.25, easeOut) * 0.45;
        const p: Pt = [foe[0] + push, foe[1] - push];
        k.foe(p, { hits: [hit] });
        sweep(k, to, 0.45, 1.6, -1.8, 2.1, hit - 0.05, color, 0.45);
        shock(k, foe, 1.2, hit, '#fff0b8', 14);
        k.badges(p, [{ icon: 'hit', at: hit, until: end }]);
      });
      k.lamp(...here, 0.4, color, windowed(t, 0, end, 0.4) * 0.7);
      k.mage(here);
      const pay = moves[1].at - 0.25;
      k.units(
        here,
        3,
        t > pay && !k.crit ? 2 : 3,
        'will',
        windowed(t, pay - 0.5, moves[1].at, 0.12),
      );
      k.tell(here, 0.2, end, 'speed', 'Рывок на Малую', 'и сразу Заклинание Ближнего Действия');
      k.tell(moves[0].foe, 0.4, end, 'hit', '{b1}', 'урон, если это Усиленный Удар');
      if (k.crit) k.tell(here, pay, end, 'speed', 'Второй раз даром', 'без траты Воли', '#f2c14e');
      else
        k.tell(here, pay, end, 'gear', '1 Воля', 'за каждый Рывок сверх первого в ход', TEAM.will);
    },
  };
}

function bullBlessing(): SpellScene {
  const color = '#ff5c4d';
  const mage: Pt = [-3.2, 1.5];
  const charge = 2.1;
  const hit = 2.35;
  const end = 4.4;
  const y = 0.5;
  return {
    color,
    board: 12,
    focus: [-0.4, -0.2],
    zoom: 1.45,
    length: end + 0.2,
    crit: true,
    poster: 1.4,
    shakes: [{ at: hit, power: 0.16 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: 1.5, label: 'Удар цели вблизи', actions: 0 },
      ]);
      prelude(k, mage, CELLS.near);
      k.mage(mage);
      const on = seg(t, 0.1, 0.55, easeBack);
      const glowing = clamp01(on);
      const paw = windowed(t, 1.3, charge, 0.1) * Math.abs(Math.sin(t * 14)) * 0.08;
      const x =
        -1.5 -
        paw -
        seg(t, 1.7, charge) * 0.25 +
        seg(t, charge, hit, easeIn) * 2.4 -
        seg(t, hit, hit + 0.4) * 0.35;
      k.pal([x, y], { tint: [color, glowing * 0.55], size: 1 + glowing * 0.12 });
      k.lamp(x, y, 0.4, color, glowing * (0.7 + Math.sin(t * 7) * 0.15));
      glow(k, [x, y, 0.4], 1.4, color, glowing * 0.4);
      const long = k.crit ? 1.5 : 1.15;
      // Horns on the front corners.
      for (const s of [-1, 1]) {
        k.add(x + y + 0.35, () => {
          const at = (dx: number, dy: number, z: number) => k.p(x + 0.1 + dx, y + s * dy, z);
          k.ctx.globalAlpha = clamp01(on * 2);
          const tip = at(-0.15 * s, 0.4 + 0.35 * on * long, 0.7 + 0.5 * on * long);
          k.poly([at(0, 0.12, 0.8), at(0, 0.42, 0.62), tip], s > 0 ? '#fff3df' : '#d8c7ac');
        });
      }
      // Steam from the nostrils.
      for (let j = 0; j < 6; j++) {
        const u = phase(t * 1.3 + j / 6);
        const nose: Pt = [x + 0.5 + u * 0.6, y + (j % 2 ? 0.2 : -0.2)];
        puffs(k, nose, 0.05, '#ffffff', glowing * (1 - u) * 0.55, 1, 300 + j, 0.35);
      }
      const back = seg(t, hit, hit + 0.35, easeOut) * (k.crit ? 1.5 : 1);
      const foe: Pt = [1.5 + back, y];
      k.foe(foe, { hits: [hit], height: 1 - decay(t, hit, 0.5) * 0.3 });
      shock(k, [-1.5, y], 1.3, 0.15, color, 14);
      puffs(k, [-1.7, y], 0.5, '#b89a70', windowed(t, charge, charge + 0.8, 0.25), 8, 5, 0.3);
      blast(k, [1.2, y], k.crit ? 1.1 : 0.8, hit, color, k.crit ? 22 : 14);
      k.say([x, y], 'Муууу!', 0.75, 1.6);
      k.badges(foe, [{ icon: 'hit', at: hit, until: end }]);
      k.tell(
        [x, y],
        0.5,
        end,
        'gear',
        k.crit ? '+4 к урону' : '+2 к урону',
        'атак на Ближней Дистанции',
      );
      k.tell([x, y], 1, end, 'flame', '3 раунда', 'действует Благословение', '#8d96a3');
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
  'благословение-быка': bullBlessing,
  ...contourScenes,
};
