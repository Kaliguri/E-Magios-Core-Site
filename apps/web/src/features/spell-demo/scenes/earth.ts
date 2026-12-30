import { PALETTE, type Point } from '../kit';
import {
  RANGE,
  zoomIn,
  fixed,
  mix,
  decay,
  stroke,
  arrow,
  slash,
  rock,
  slab,
  brick,
  puffs,
} from '../props';
import {
  clamp01,
  lerp,
  easeIn,
  easeOut,
  easeBack,
  easeInOut,
  seg,
  windowed,
  hash,
  phase,
} from '../timing';
import type { SpellScene } from '../types';

function earthPrison(): SpellScene {
  const color = '#d9a860';
  const [x, y]: Point = [7.5, 4.5];
  const shut = 0.55;
  const slabs = Array.from({ length: 10 }, (_, j) => {
    const a = (j / 10) * Math.PI * 2 + 0.2;
    return {
      x: x + Math.cos(a) * 0.95,
      y: y + 0.45 + Math.sin(a) * 0.62,
      at: 0.05 + hash(5, j) * 0.25,
    };
  }).sort((a, b) => a.y - b.y);
  return {
    color,
    lead: 2.2,
    length: 4.6,
    caster: [4.5, 4.5],
    range: RANGE.small,
    camera: zoomIn(6.3, 4.6, 1.85),
    poster: 1.2,
    shakes: [{ at: 0.3, power: 0.3 }],
    steps: [
      { at: -2.2, text: 'Одна цель на Малой Дистанции.' },
      { at: -1.1, text: '2 действия.' },
      { at: 0, text: 'Земля вздымается рывком, и стены смыкаются кольцом.' },
      { at: 1.2, text: 'Стены имеют 2 Здоровья. Пленник может ломать их или выбираться.' },
      { at: 3, text: 'Можно накрыть и согласного союзника: Реакция (2) и 2 Воли, уже для защиты.' },
    ],
    draw(k, t) {
      const thud = [1.8, 2.5];
      const bump = thud.reduce((v, at) => v + decay(t, at, 0.25), 0);
      k.actor('caster', 4.5, 4.5);
      const wall = (front: boolean) =>
        slabs.forEach((s, j) => {
          if (s.y > y + 0.45 !== front) return;
          const h =
            seg(t, s.at, shut + hash(6, j) * 0.1, easeBack) *
            (front ? 0.72 : 1.25) *
            (1 + hash(7, j) * 0.3);
          const lean = (s.x - x) * 0.05 * bump;
          slab(k, s.x + lean, s.y, 0.62, h);
          k.burst(t - s.at, s.x, s.y, '#b89a70', { n: 9, speed: 2.4, gravity: 3, seed: j + 30 });
        });
      wall(false);
      k.actor('enemy', x + Math.sin(t * 30) * 0.05 * bump, y, {
        mood: t > 0.4 ? 'hurt' : 'normal',
      });
      wall(true);
      puffs(k, x, y + 0.6, 1.5, '#b89a70', windowed(t, 0.1, 1.5, 0.4), { n: 14 });
      thud.forEach((at, j) => {
        k.pop(t - at, x + (j ? 0.7 : -0.7), y - 0.3, 'Тук!', '#e8d3ae', 0.38);
      });
      const shown = windowed(t, 1.2, 4.3, 0.25);
      k.status(x, y + 1.5, 'Здоровье стен', color, shown);
      k.pips(x, y + 1.95, 2, 2, color, shown);
    },
  };
}

function stronghold(): SpellScene {
  const color = '#d9a860';
  const [cx, cy]: Point = [8.5, 4.7];
  const r = 2.3;
  const closed = 0.9;
  const shots = [1.7, 2.2, 2.7].map((at, j) => ({ at, a: [-0.5, 3.5, -2.2][j] }));
  const ring = Array.from({ length: 18 }, (_, j) => {
    const a = (j / 18) * Math.PI * 2;
    return { x: cx + Math.cos(a) * r, y: cy + 0.6 + Math.sin(a) * r * 0.62, j };
  }).sort((a, b) => a.y - b.y);
  return {
    color,
    lead: 1.8,
    length: 5.2,
    caster: [cx, cy],
    camera: fixed(cx, 4.5, 1.33),
    poster: 1.3,
    shakes: [{ at: 0.4, power: 0.35 }, ...shots.map(({ at }) => ({ at, power: 0.12 }))],
    steps: [
      { at: -1.8, text: 'Заклинатель и раненый союзник под обстрелом.' },
      { at: -1.1, text: '3 действия и 2 Воли.' },
      { at: 0, text: 'Каменные плиты поднимаются вокруг и накрывают Малую Область.' },
      { at: 1.5, text: 'У Твердыни 8 Здоровья. Входа нет, снаружи не достать.' },
      { at: 3.2, text: 'Внутри можно перевести дыхание, пока её держат за 3 действия в ход.' },
    ],
    draw(k, t) {
      const roof = seg(t, 0.55, closed, easeOut);
      k.cells(cx, cy, 2.4, color, windowed(t, -0.6, 0.8, 0.3), seg(t, -0.6, 0));
      const wall = (front: boolean) =>
        ring.forEach((s) => {
          if (s.y > cy + 0.6 !== front) return;
          const at = 0.05 + hash(8, s.j) * 0.3;
          const h = seg(t, at, at + 0.35, easeBack) * (1.5 + hash(9, s.j) * 0.3);
          slab(k, s.x, s.y, 0.86, h, front ? 0.92 : 1);
          k.burst(t - at, s.x, s.y, '#b89a70', { n: 6, speed: 2.4, gravity: 3, seed: s.j + 40 });
        });
      wall(false);
      const calm = t > 3 ? 'happy' : 'normal';
      k.actor('caster', cx, cy, { mood: calm });
      k.actor('ally', cx - 1, cy + 0.2, { mood: t > 3 ? 'happy' : 'hurt' });
      k.embers(cx - 0.5, cy, 1, '#ffe2a8', windowed(t, 3, 5, 0.5) * 0.7, 10);

      // Translucent dome plates, so the people inside stay visible.
      k.scoped(roof, (ctx) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy - 0.6, r + 0.35, (r + 0.2) * roof, 0, Math.PI, 0);
        ctx.fillStyle = `${color}2b`;
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = `${color}b0`;
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        for (let row = 0; row < 6; row++) {
          const py = cy - 0.6 - row * 0.5;
          ctx.moveTo(cx - 3, py);
          ctx.lineTo(cx + 3, py);
          for (let col = -4; col <= 4; col++) {
            const px = cx + (col + (row % 2) / 2) * 0.75;
            ctx.moveTo(px, py);
            ctx.lineTo(px, py - 0.5);
          }
        }
        ctx.stroke();
      });
      stroke(
        k,
        '#e8d3ae',
        (ctx) => ctx.ellipse(cx, cy - 0.6, r + 0.35, (r + 0.2) * roof, 0, Math.PI, 0),
        {
          width: 0.12,
          alpha: roof,
        },
      );
      wall(true);

      shots.forEach(({ at, a }, j) => {
        const edge: Point = [cx + Math.cos(a) * (r + 0.3), cy - 0.7 + Math.sin(a) * 1.7];
        const far: Point = [cx + Math.cos(a) * 7, cy - 0.7 + Math.sin(a) * 4];
        const u = (t - at + 0.45) / 0.45;
        if (u > 0 && u < 1)
          arrow(k, ...mix(far, edge, u), Math.atan2(edge[1] - far[1], edge[0] - far[0]));
        k.burst(t - at, ...edge, '#e8d3ae', {
          n: 16,
          speed: 3.5,
          gravity: 2,
          dir: a,
          spread: 2,
          seed: j,
        });
        k.ring(t - at, ...edge, 0.7, color, 0.35);
      });
      const shown = windowed(t, 1.3, 4.9, 0.25);
      k.status(cx, 7.1, 'Твердыня', color, shown);
      k.pips(cx, 7.5, 8, 8 - shots.filter(({ at }) => t > at).length, color, shown);
    },
  };
}

function rockControl(): SpellScene {
  const color = '#d9a860';
  const y = 4.5;
  const go = 0.55;
  const hit = 1;
  return {
    color,
    lead: 2.2,
    length: 3.6,
    caster: [4.5, y],
    range: RANGE.near,
    camera: fixed(7, 4.3, 1.75),
    poster: 0.85,
    shakes: [
      { at: 0.05, power: 0.15 },
      { at: hit, power: 0.35 },
    ],
    steps: [
      { at: -2.2, text: 'Скала вырастет вплотную к Заклинателю.' },
      { at: -1.1, text: '1 действие.' },
      { at: 0, text: 'Из земли поднимается глыба ростом с человека.' },
      { at: go, text: 'Тем же действием она летит вперёд на Малую Дистанцию.' },
      { at: hit, text: 'Первая цель на пути получает 1d6 дробящего урона, скала ломается.' },
      { at: 2.2, text: 'Второго врага она уже не достанет.' },
    ],
    draw(k, t) {
      const rise = seg(t, -0.05, 0.35, easeBack);
      const roll = seg(t, go, hit, easeIn);
      const x = lerp(5.6, 7.75, roll);
      k.strip(5, 4, 3, 1, color, windowed(t, 0.2, 1.4, 0.2), seg(t, 0.2, 0.6));
      k.actor('caster', 4.5, y);
      const knock = seg(t, hit, hit + 0.3, easeOut) * 0.3;
      k.actor('enemy', 8.5 + knock, y, { hits: [hit], mood: t > hit ? 'hurt' : 'normal' });
      k.actor('enemy', 10.5, y);
      // Cracked ground where it came from.
      stroke(
        k,
        '#0c0a09',
        (ctx) => {
          for (let j = 0; j < 7; j++) {
            const a = (j / 7) * Math.PI * 2;
            ctx.moveTo(5.6, y + 0.4);
            ctx.lineTo(5.6 + Math.cos(a) * 0.6, y + 0.4 + Math.sin(a) * 0.25);
          }
        },
        { width: 0.05, alpha: rise, glow: 0 },
      );
      if (t < hit) {
        rock(k, x, y + (1 - rise) * 0.7, 0.62 * rise, 11, { angle: roll * 5 });
        for (let j = 0; j < 8; j++) {
          const u = phase(t * 2.5 + j / 8);
          rock(k, x - 0.4 - u * 0.9, y + 0.45 - Math.sin(u * 3) * 0.3, 0.07, j, {
            alpha: roll > 0.02 ? 1 - u : 0,
          });
        }
      }
      k.burst(t, 5.6, y + 0.4, '#b89a70', { n: 24, speed: 3, gravity: 3, seed: 14 });
      // Fragments.
      for (let j = 0; j < 14; j++) {
        const age = t - hit;
        if (age < 0) break;
        const a = -Math.PI / 2 + (hash(111, j) - 0.5) * 3;
        const d = 2.4 * (0.4 + hash(112, j)) * easeOut(clamp01(age / 0.8));
        rock(
          k,
          8 + Math.cos(a) * d,
          y + Math.sin(a) * d * 0.8 + clamp01(age) ** 2 * 1.4,
          0.1 + hash(113, j) * 0.14,
          j,
          {
            angle: age * 8,
            alpha: decay(t, hit + 0.5, 1),
          },
        );
      }
      puffs(k, 8.1, y, 1, '#b89a70', windowed(t, hit, hit + 1, 0.3));
      k.ring(t - hit, 8.1, y, 1.3, '#e8d3ae', 0.45);
      k.pop(t - hit, 8.6, y, '1d6', '#ffd08a', 0.6);
    },
  };
}

function ruinToShield(): SpellScene {
  const color = '#e0b872';
  const [cx, cy]: Point = [6.5, 4.5];
  const broken = -1.35;
  const wall = 8;
  const shards = Array.from({ length: 16 }, (_, j) => ({
    x: wall + 0.5 + (hash(121, j) - 0.3) * 1.4,
    y: 4.5 + (hash(122, j) - 0.5) * 3.2,
    r: 0.1 + hash(123, j) * 0.13,
    a: (j / 16) * Math.PI * 2,
  }));
  const enemyX = (t: number) =>
    lerp(11.5, 9.65, seg(t, -2.5, -1.7)) -
    decay(t, broken - 0.05, 0.3) * 0.3 +
    seg(t, 0, 0.4) * 0.5;
  return {
    color,
    lead: 3,
    length: 3.8,
    caster: [cx, cy],
    reaction: true,
    camera: fixed(8, 4.4, 1.8),
    poster: 0.85,
    shakes: [{ at: broken, power: 0.35 }],
    steps: [
      { at: -3, text: 'Заклинателя прикрывает его же каменная стена.' },
      { at: broken, text: 'Триггер: стена, созданная магией Земли, разрушена.' },
      { at: -1, text: 'Реакция (2).' },
      { at: 0, text: 'Обломки слетаются к Заклинателю и собираются в плотный щит.' },
      { at: 1.1, text: '1 Защита. Больше одной от этого заклинания хранить нельзя.' },
    ],
    draw(k, t) {
      const ex = enemyX(t);
      k.actor('enemy', ex, 4.5);
      const chop = seg(t, broken - 0.25, broken, easeIn) - seg(t, broken + 0.2, broken + 0.6);
      k.blade(ex - 0.32, 4.45, lerp(-1.3, -3.1, chop));
      if (t < broken) for (let row = 3; row <= 5; row++) brick(k, wall, row);
      slash(k, t - broken + 0.05, ex - 0.2, 4.5, 1.2, Math.PI, PALETTE.ink);

      const gather = (j: number) => seg(t, j * 0.02, 0.55 + j * 0.03, easeInOut);
      shards.forEach((s, j) => {
        if (t < broken) return;
        const drift = easeOut(clamp01((t - broken) / 0.6));
        const hang: Point = [s.x + (s.x - 8) * 0.5 * drift, s.y + Math.sin(t * 2 + j) * 0.05];
        const a = s.a + t * 1.7;
        const orbit: Point = [cx + Math.cos(a) * 0.78, cy + Math.sin(a) * 0.78];
        const [x, y] = mix(hang, orbit, gather(j));
        k.glow(x, y, s.r * 3, color, gather(j) * 0.5);
        rock(k, x, y, s.r, j + 50, { angle: t * 2 + j, color: '#a48a63' });
      });
      k.actor('caster', cx, cy);
      const shut = seg(t, 0.8, 1.1);
      stroke(k, color, (ctx) => ctx.arc(cx, cy, 0.78, 0, 7), { width: 0.05, alpha: shut * 0.8 });
      k.ring(t - 1, cx, cy, 1.5, color, 0.6);
      k.glow(cx, cy, 1.8, color, decay(t, 1, 0.8) * 0.7);
      k.burst(t - broken, wall + 0.4, 4.5, '#b89a70', {
        n: 40,
        speed: 5,
        gravity: 2,
        dir: Math.PI,
        spread: 4,
      });
      puffs(k, wall + 0.3, 4.6, 1.3, '#b89a70', windowed(t, broken, 0, 0.4));
      k.status(cx, cy - 1.3, 'Защита +1', color, windowed(t, 1.1, 3.5, 0.2));
    },
  };
}

export const earthScenes: Record<string, () => SpellScene> = {
  'земляная-тюрьма': earthPrison,
  твердыня: stronghold,
  'управление-скалой': rockControl,
  'разрушение-в-защиту': ruinToShield,
};
