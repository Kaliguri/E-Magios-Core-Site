import { TEAM, type P3, type Pt, type Stage } from '../stage';
import {
  blend,
  arcPath,
  decay,
  beam,
  glow,
  orb,
  shard,
  shot,
  shock,
  ripple,
  blast,
  debris,
  sword,
  heart,
  prelude,
} from '../fx';
import { clamp01, lerp, easeIn, easeOut, easeInOut, seg, windowed, hash, phase } from '../timing';
import type { SpellScene } from '../types';
import { thoughtScenes } from './thoughts';

const GOLD = '#f2c14e';
const GREY = '#8d96a3';

function command(): SpellScene {
  const color = '#c07bff';
  const mage: Pt = [-2.5, 2.5];
  const foe: Pt = [2.5, -1.5];
  const victim: Pt = [2.5, 1.2];
  const caught = 1.1;
  const drop = 2;
  const free = 3.3;
  return {
    color,
    board: 16,
    focus: [-0.8, -1.2],
    zoom: 1.3,
    length: 5.2,
    crit: true,
    poster: 1.7,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const held = windowed(t, caught, free, 0.2);
      k.spot(foe, windowed(t, -0.6, free, 0.2));
      k.mage(mage);
      k.foe(foe, { tint: [color, held * 0.7], hits: [caught] });
      k.lamp(...foe, 0.5, color, held);
      glow(k, [...foe, 0.4], 1.3, color, held * 0.5);
      // The voice: arcs travelling to the target.
      for (let j = 0; j < 4; j++) {
        const u = clamp01((t - 0.2 - j * 0.15) / 0.75);
        if (u <= 0 || u >= 1) continue;
        const p = blend(mage, foe, 0.1 + u * 0.82);
        const r = 0.28 + u * 0.2;
        const ring = Array.from({ length: 9 }, (_, q): P3 => {
          const v = (q / 8 - 0.5) * 2;
          const bow = (1 - v * v) * 0.16;
          return [p[0] + v * r * 0.7 + bow, p[1] + v * r * 0.7 - bow, 0.6 + v * r * 0.5];
        });
        beam(k, ring, color, 0.09, Math.sin(Math.PI * u));
        k.lamp(...p, 0.6, color, 0.3 * Math.sin(Math.PI * u));
      }
      thought(
        k,
        foe,
        (k.crit ? 0 : seg(t, caught, caught + 0.2, easeOut)) * (1 - seg(t, free - 0.2, free)),
        '#9b52dc',
      );
      const fall = seg(t, drop, drop + 0.4, easeIn);
      sword(
        k,
        [
          lerp(2.1, 1.7, fall),
          lerp(-1.1, -0.5, fall),
          lerp(0.5, 0.06, fall) + Math.sin(Math.PI * fall) * 0.35,
        ],
        lerp(-1.9, 0.35, fall),
        k.crit ? 0 : 1,
      );
      if (k.crit) {
        // A strong order: the target spends a whole spell on its own friend.
        const gather = seg(t, caught + 0.3, drop, easeIn) * (t < drop ? 1 : 0);
        orb(k, [foe[0] - 0.2, foe[1] + 0.5, 0.7], 0.32 * gather, '#ff7a45');
        shot(
          k,
          arcPath([foe[0] - 0.2, foe[1] + 0.5, 0.7], [...victim, 0.45], 0.5),
          drop,
          drop + 0.35,
          0.3,
          '#ff7a45',
        );
        k.foe(victim, { hits: [drop + 0.35] });
        blast(k, victim, 1, drop + 0.35, '#ff7a45', 20);
        k.badges(victim, [{ icon: 'hit', at: drop + 0.35, until: 5, color: '#ff7a45' }]);
      }
      k.say(mage, k.crit ? 'Огненный шар в своего!' : 'Брось оружие!', 0.15, 2.4);
      k.badges(foe, [{ icon: 'voice', at: caught, until: free }]);
      const limit = k.crit ? '3 Действия или Реакция (2)' : 'до 2 Действий или Реакция (1)';
      k.tell(
        foe,
        caught + 0.2,
        5,
        'voice',
        k.crit ? 'Большой приказ' : 'Простой приказ',
        limit,
        k.crit ? GOLD : color,
      );
      k.tell(mage, drop + 0.6, 5, 'gear', '2 Воли', 'чтобы приказать Реакцией (1)', TEAM.will);
      k.say(foe, 'Эй, что я?..', free + 0.1, 5, '#e2604f');
    },
  };
}

/** Thought cloud with the order inside: a sword and an arrow down. */
function thought(k: Stage, [x, y]: Pt, u: number, color: string) {
  if (u <= 0) return;
  k.add(1050, () => {
    const { ctx } = k;
    ctx.translate(...k.p(x, y, 1.25));
    ctx.scale(u, u);
    const puff = (cx: number, cy: number, w: number, h: number) => {
      ctx.fillStyle = TEAM.ink;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      for (let j = 0; j < 48; j++) {
        const a = (j / 48) * Math.PI * 2;
        const r = 1 + Math.abs(Math.sin(a * 4)) * 0.13;
        ctx.lineTo(cx + Math.cos(a) * w * r, cy + Math.sin(a) * h * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    puff(0.22, -0.05, 0.07, 0.07);
    puff(0.38, -0.26, 0.12, 0.11);
    puff(0.9, -0.95, 0.82, 0.52);
    ctx.strokeStyle = '#7f8d96';
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    ctx.moveTo(0.6, -1.12);
    ctx.lineTo(0.6, -0.62);
    ctx.stroke();
    ctx.strokeStyle = '#8a6536';
    ctx.beginPath();
    ctx.moveTo(0.46, -1.14);
    ctx.lineTo(0.74, -1.14);
    ctx.moveTo(0.6, -1.28);
    ctx.lineTo(0.6, -1.14);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.11;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(1.2, -1.2);
    ctx.lineTo(1.2, -0.7);
    ctx.moveTo(1.02, -0.88);
    ctx.lineTo(1.2, -0.68);
    ctx.lineTo(1.38, -0.88);
    ctx.stroke();
  });
}

function infatuation(): SpellScene {
  const color = '#ff7fc4';
  const mage: Pt = [-2.5, 2.5];
  const friend: Pt = [-0.6, 3.8];
  const smitten = 1.2;
  return {
    color,
    board: 16,
    focus: [-0.8, -1.2],
    zoom: 1.3,
    length: 5.4,
    crit: true,
    poster: 1.7,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const love = seg(t, smitten - 0.1, smitten + 0.4);
      const walk = seg(t, -1.6, -0.9) * 0.15 + seg(t, 1.9, 2.8) * 0.45;
      const foe = blend([2.5, -1.5], mage, walk);
      k.mage(mage);
      const sway = Math.sin(t * 4) * 0.08 * love;
      k.foe(foe, { tint: [color, love * 0.6], dx: sway, name: love > 0.5 ? 'Друг?' : undefined });
      k.lamp(...foe, 0.5, color, love * 0.8);
      const lane = arcPath([...mage, 0.7], [...blend([2.5, -1.5], mage, 0.15), 0.5], 0.9);
      for (let j = 0; j < 8; j++) {
        const u = (t - 0.05 - j * 0.11) / 0.95;
        if (u <= 0 || u >= 1) continue;
        const q = lane(easeInOut(u));
        k.lamp(...q, color, 0.25);
        heart(
          k,
          [q[0], q[1], q[2] + Math.sin(j * 2 + t * 5) * 0.2],
          0.15 + (j % 3) * 0.04,
          color,
          Math.sin(Math.PI * u) + 0.2,
        );
      }
      const gone = seg(t, smitten + 0.1, smitten + 0.6);
      sword(k, [foe[0] - 0.4, foe[1] + 0.4, 0.5], lerp(-2, -4.5, gone), 1 - gone);
      const gift = seg(t, 1.9, 2.4, easeOut);
      for (const j of [-1, 0, 1]) {
        heart(
          k,
          [foe[0] - 0.4 + j * 0.16, foe[1] + 0.45 - j * 0.16, 0.6 + (j ? 0 : 0.12)],
          0.13 * gift,
          color,
          gift,
        );
      }
      for (let j = 0; j < 6; j++) {
        const u = phase(t * 0.5 + j / 6);
        heart(
          k,
          [foe[0] + (hash(j, 141) - 0.5), foe[1] + (hash(j, 142) - 0.5), 0.8 + u],
          0.08,
          color,
          love * Math.sin(Math.PI * u),
        );
      }
      shock(k, blend([2.5, -1.5], mage, 0.15), 1.1, smitten, color, 8);
      k.say(mage, 'Мы же друзья?', 0.1, 1.6);
      k.say(foe, 'Лучшие!', 3, 4.6);
      if (k.crit) {
        k.pal(friend);
        heart(k, [...friend, 1], 0.16 * love, GOLD, love);
      }
      k.badges(foe, [{ icon: 'heart', at: smitten + 0.2, until: 2.9 }]);
      k.tell(foe, smitten + 0.2, 5.2, 'heart', 'Очарование', 'не причинит вреда Заклинателю');
      if (k.crit) k.tell(foe, 2, 5.2, 'heart', 'И его союзникам', 'до конца сцены', GOLD);
      else k.tell(foe, 2.4, 5.2, 'gear', 'Бросок каждый ход', 'при провале чары спадут', GREY);
    },
  };
}

function vertigo(): SpellScene {
  const color = '#a987ff';
  const mage: Pt = [-2.5, 2.5];
  const foe: Pt = [2.5, -1.5];
  const hit = 0.55;
  const lost = 1.6;
  return {
    color,
    board: 16,
    focus: [-0.8, -1.2],
    zoom: 1.3,
    length: 4.6,
    crit: true,
    poster: 1.1,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const spin = windowed(t, 0, 4.4, 0.5);
      // The floor around the victim swims.
      k.lift = (x, y) => {
        const d = Math.hypot(x - foe[0], y - foe[1]);
        return d > 3.2 ? 0 : Math.sin(d * 2.4 - t * 6) * 0.12 * spin * (1 - d / 3.2);
      };
      for (let arm = 0; arm < 2; arm++) {
        const line = Array.from({ length: 40 }, (_, j): P3 => {
          const a = arm * Math.PI + (j / 39) * 8 - t * 4;
          const d = 0.5 + (j / 39) * 2.1;
          return [foe[0] + Math.cos(a) * d, foe[1] + Math.sin(a) * d, 0.12];
        });
        beam(k, line, color, 0.08, spin * 0.85, -300);
      }
      k.lamp(...foe, 0.3, color, spin * 0.9);
      k.mage(mage);
      const off = Math.sin(t * 3.2) * 0.35 * spin;
      for (const s of [-1, 1])
        k.cube([foe[0] + off * s, foe[1] - off * s], color, '', { alpha: spin * 0.3, name: '' });
      k.foe(foe, { hits: [hit, lost], dx: Math.sin(t * 5) * 0.1 * spin, name: 'Вражеский маг' });
      // Enemy spell kept by concentration.
      const kept = 1 - seg(t, lost, lost + 0.12);
      const shake = seg(t, hit, lost) * 0.1 * Math.sin(t * 37);
      const top: P3 = [foe[0] - 0.8 + shake, foe[1] + 0.3, 1.6];
      if (k.crit) {
        const also: P3 = [foe[0] + 0.9 + shake, foe[1] + 0.1, 1.5];
        orb(k, also, 0.26 * kept, '#5fd6ff', kept);
        beam(k, [[...foe, 0.75], also], '#5fd6ff', 0.05, kept * 0.8, undefined, false);
        debris(k, also, lost, '#5fd6ff', 12, 1.5);
      }
      orb(k, top, 0.32 * kept, '#ff7a45', kept);
      beam(k, [[...foe, 0.75], top], '#ff7a45', 0.05, kept * 0.8, undefined, false);
      k.lamp(...top, '#ff7a45', kept * 0.7);
      debris(k, top, lost, '#ff7a45', 14, 1.5);
      const end = 4.4;
      k.badges(foe, [
        { icon: 'hit', at: hit, until: end },
        { icon: 'off', at: lost, until: end },
      ]);
      k.tell(foe, hit, end, 'hit', '{2}', 'ментальный урон');
      const spells = k.crit
        ? 'на двух поддерживаемых Заклинаниях'
        : 'на одном поддерживаемом Заклинании';
      k.tell(foe, lost + 0.1, end, 'off', 'Концентрация сбита', spells, k.crit ? GOLD : color);
    },
  };
}

function mindBlast(): SpellScene {
  const color = '#d06bff';
  const mage: Pt = [-2.5, 2.5];
  const foe: Pt = [2.5, -1.5];
  const hit = 0.5;
  return {
    color,
    board: 16,
    focus: [-0.8, -1.2],
    zoom: 1.3,
    length: 3.4,
    crit: true,
    poster: 0.62,
    shakes: [{ at: hit, power: 0.14 }],
    draw(k, t) {
      k.lift = ripple(t, foe, 2.6, hit, 0.35);
      k.introUntil = 0;
      prelude(k, mage);
      const gather = seg(t, -0.3, hit, easeIn) * (t < hit ? 1 : 0);
      const torn = decay(t, hit, 1);
      k.mage(mage);
      for (let j = 0; j < 16; j++) {
        const a = hash(j, 151) * Math.PI * 2;
        const d = 2.6 * (1 - gather) + 0.3;
        const z = 0.3 + hash(j, 152) * 1.3 * (1 - gather);
        shard(
          k,
          [foe[0] + Math.cos(a) * d, foe[1] + Math.sin(a) * d, z + 0.1],
          [...foe, 0.4],
          0.2,
          color,
          gather,
        );
      }
      const jump = Math.floor(t * 18);
      const gap = torn * 0.45;
      k.cube([foe[0] - gap, foe[1] + gap], '#36e4ff', '', {
        alpha: torn * 0.6,
        z: hash(jump, 1) * gap * 0.5,
        name: '',
      });
      k.cube([foe[0] + gap, foe[1] - gap], '#ff3b8d', '', {
        alpha: torn * 0.6,
        z: hash(jump, 2) * gap * 0.5,
        name: '',
      });
      k.foe(foe, { hits: [hit], tint: [color, gather * 0.6] });
      // Cracks running through the board.
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2 + 0.3;
        const len = (1.2 + hash(j, 153) * 1.6) * easeOut(clamp01((t - hit) / 0.12));
        const line = Array.from({ length: 6 }, (_, s): P3 => {
          const d = 0.45 + (s / 5) * len;
          const b = a + (hash(j, s) - 0.5) * 0.5;
          return [foe[0] + Math.cos(b) * d, foe[1] + Math.sin(b) * d, 0.05];
        });
        beam(k, line, color, 0.07, t > hit ? decay(t, hit, 1.2) : 0, -300);
      }
      k.lamp(...foe, 0.5, color, gather * 0.8);
      glow(k, [...foe, 0.45], 0.8 + gather, color, gather);
      blast(k, foe, 1.1, hit, color, 14);
      k.badges(foe, [{ icon: 'hit', at: hit, until: 3.2 }], k.crit ? 0.55 : 0);
      k.tell(foe, hit, 3.2, 'hit', '{1}', 'ментальный урон');
      if (!k.crit) return;
      k.units(foe, 3, t > hit + 0.4 ? 2 : 3, 'will', windowed(t, hit, 3.2, 0.2));
      k.tell(foe, hit + 0.4, 3.2, 'gear', '−1 Воля', 'сверх урона', TEAM.will);
    },
  };
}

export const mindScenes: Record<string, () => SpellScene> = {
  приказ: command,
  влюбленность: infatuation,
  головокружение: vertigo,
  'взрыв-разума': mindBlast,
  ...thoughtScenes,
};
