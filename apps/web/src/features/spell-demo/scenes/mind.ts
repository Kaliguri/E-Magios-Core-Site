import { DISTANCE, PALETTE, type Point } from '../kit';
import { RANGE, zoomIn, curve, decay, stroke, fill, heart } from '../props';
import { clamp01, lerp, easeIn, easeOut, easeInOut, seg, windowed, hash, phase } from '../timing';
import type { SpellScene } from '../types';

function command(): SpellScene {
  const color = '#c77dff';
  const target: Point = [9.5, 4.5];
  const [x, y] = target;
  const caught = 1.2;
  const drop = 2;
  const free = 3.2;
  return {
    color,
    lead: 2.2,
    length: 5.4,
    caster: [3.5, 4.5],
    range: { cells: DISTANCE.medium, label: 'Средняя дистанция' },
    poster: caught + 0.35,
    camera: [
      { at: -9, x: 8, y: 4.5, zoom: 1 },
      { at: -0.95, x: 6.5, y: 4.4, zoom: 1.65 },
    ],
    steps: [
      { at: -2.2, text: 'Одна цель на Средней Дистанции, и она должна слышать Заклинателя.' },
      { at: -1.1, text: '2 действия. За 2 Воли можно применить и как Реакцию.' },
      { at: 0.25, text: 'Приказ произносится вслух. Бросок на Попадание не нужен.' },
      { at: caught, text: 'Наложение: чужая воля заглушает мысли цели.' },
      { at: drop, text: 'Цель исполняет одно простое действие, например бросает оружие.' },
      { at: free, text: 'Эффект мгновенный: дальше цель снова владеет собой.' },
    ],
    draw(k, t) {
      const held = seg(t, caught - 0.1, caught + 0.2) - seg(t, free - 0.2, free + 0.2);

      // Voice waves travelling to the target.
      for (let j = 0; j < 5; j++) {
        const u = clamp01((t - 0.3 - j * 0.14) / 0.75);
        if (u <= 0 || u >= 1) continue;
        k.scoped(Math.sin(Math.PI * u) * 0.9, (ctx) => {
          k.neon(color, 0.3);
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.08;
          ctx.beginPath();
          ctx.arc(lerp(3.7, x - 0.8, u), y, 0.35 + u * 0.35, -0.8, 0.8);
          ctx.stroke();
        });
      }

      k.actor('caster', 3.5, 4.5);

      const fall = seg(t, drop, drop + 0.45, easeIn);
      const slide = seg(t, drop + 0.45, drop + 1, easeOut);
      k.blade(
        x - 0.4 - fall * 0.35 - slide * 0.7,
        y + 0.05 + fall * 0.95,
        lerp(-1.9, 0, fall) + slide * 2.6,
      );
      k.burst(t - drop - 0.45, x - 0.75, y + 1, PALETTE.ink, { n: 10, speed: 2, seed: 5 });

      k.glow(x, y, 1.3, color, held * 0.4);
      k.actor('enemy', x, y, { hits: [caught] });
      k.actor('enemy', x, y, { color, alpha: held, mood: 'closed' });
      k.ring(t - caught, x, y, 1.3, color, 0.5);

      // Crown of sparks circling the controlled head.
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2 + t * 3.2;
        k.orb(x + Math.cos(a) * 0.62, y - 0.42 + Math.sin(a) * 0.17, 0.035, '#ecd0ff', held);
      }

      k.bubble(3.5, 4.5, 'Брось оружие!', color, windowed(t, 0.27, 2.3, 0.12));
      k.bubble(x, y, 'Эй, что я?..', PALETTE.enemy, windowed(t, free + 0.3, 5, 0.12));
    },
  };
}

function infatuation(): SpellScene {
  const color = '#ff7fc4';
  const [cx, cy]: Point = [3.5, 4.5];
  const smitten = 1.2;
  return {
    color,
    lead: 2.2,
    length: 5.2,
    caster: [cx, cy],
    range: RANGE.medium,
    camera: zoomIn(6.4, 4.2, 1.65),
    poster: 1.9,
    steps: [
      { at: -2.2, text: 'Враг на Средней Дистанции и настроен решительно.' },
      { at: -1.1, text: '2 действия, Бросок на Попадание не нужен.' },
      { at: 0.1, text: 'Мягкий шёпот вплетается в сознание цели.' },
      { at: smitten, text: 'Наложение: Очарование. Заклинатель для неё теперь союзник.' },
      { at: 2.7, text: 'Навредить ему сознательно она не может.' },
      { at: 3.8, text: 'Каждый ход Заклинатель повторяет бросок, иначе чары развеются.' },
    ],
    draw(k, t) {
      const love = seg(t, smitten - 0.1, smitten + 0.4);
      const rush = seg(t, -1.9, -1.2) + seg(t, 1.8, 2.6) * 1.1;
      const ex = 10 - rush * 0.9;
      const lane = (j: number) => curve([cx + 0.4, cy], [6, 2.4 + (j % 4) * 1.4], [ex, cy - 0.1]);
      for (let j = 0; j < 9; j++) {
        const u = (t - 0.05 - j * 0.1) / 0.95;
        if (u <= 0 || u >= 1) continue;
        const [x, y] = lane(j)(easeInOut(u));
        k.glow(x, y, 0.6, color, 0.5);
        heart(
          k,
          x,
          y,
          0.13 + (j % 3) * 0.04,
          color,
          Math.sin(Math.PI * u) + 0.2,
          Math.sin(t * 6 + j) * 0.3,
        );
      }
      k.actor('caster', cx, cy);
      const sway = Math.sin(t * 4) * 0.14 * love;
      k.glow(ex, cy, 1.5, color, love * 0.45);
      k.actor('enemy', ex, cy, { tilt: sway, mood: love > 0.5 ? 'happy' : 'normal' });
      k.actor('enemy', ex, cy, { color, alpha: love * 0.55, mood: 'happy', tilt: sway });
      for (const side of [-1, 1])
        heart(k, ex + side * 0.13 - 0.07, cy - 0.02, 0.09, '#fff0f8', love);

      // The raised sword turns into a bouquet of hearts.
      const drop = seg(t, smitten + 0.1, smitten + 0.6);
      k.blade(ex - 0.38, cy + 0.05, lerp(-2, -4.5, drop), 1 - drop);
      const gift = seg(t, 2, 2.5, easeOut);
      stroke(
        k,
        '#7ddc5a',
        (ctx) => {
          for (const side of [-1, 0, 1]) {
            ctx.moveTo(ex - 0.5, cy + 0.35);
            ctx.lineTo(ex - 0.62 + side * 0.14, cy - 0.02);
          }
        },
        { width: 0.04, alpha: gift, glow: 0 },
      );
      for (const side of [-1, 0, 1]) {
        heart(
          k,
          ex - 0.62 + side * 0.17,
          cy - 0.12 - (side ? 0 : 0.1),
          0.12 * gift,
          '#ff9ed4',
          gift,
        );
      }
      for (let j = 0; j < 7; j++) {
        const u = phase(t * 0.55 + j / 7);
        heart(
          k,
          ex + (hash(141, j) - 0.5) * 1.1,
          cy - 0.4 - u * 1.1,
          0.08,
          color,
          love * Math.sin(Math.PI * u),
        );
      }
      k.ring(t - smitten, ex, cy, 1.4, color, 0.6);
      k.bubble(cx, cy, 'Мы же друзья?', color, windowed(t, 0.1, 1.7, 0.12));
      k.bubble(ex, cy - 0.35, 'Лучшие!', color, windowed(t, 2.7, 4.8, 0.15));
      k.status(ex, cy + 1, 'Очарование', color, windowed(t, smitten + 0.2, 4.9, 0.2));
    },
  };
}

function vertigo(): SpellScene {
  const color = '#b78cff';
  const [x, y]: Point = [8.5, 5];
  const hit = 0.5;
  const lost = 1.5;
  const orb: Point = [8.5, 2.9];
  return {
    color,
    lead: 2.2,
    length: 4.4,
    caster: [2.5, 5],
    range: RANGE.medium,
    camera: [...zoomIn(6, 4.3, 1.4), { at: 0.1, x: 6.4, y: 4.2, zoom: 1.6 }],
    poster: 1,
    steps: [
      { at: -2.2, text: 'Вражеский маг удерживает своё заклинание Концентрацией.' },
      { at: -1.1, text: '2 действия.' },
      { at: 0.1, text: 'Мир перед глазами цели смазывается в кольца.' },
      { at: hit, text: 'Попадание: 2d4 ментального урона.' },
      { at: lost, text: 'Наложение (+1): цель теряет Концентрацию, её заклинание распадается.' },
    ],
    draw(k, t) {
      const spin = windowed(t, 0, 3.6, 0.5);
      // Tilted rings make the ground around the victim swim.
      for (let j = 0; j < 7; j++) {
        const r = 0.5 + j * 0.27 + Math.sin(t * 3 + j) * 0.06;
        const off = Math.sin(t * 2.6 + j * 0.8) * 0.18 * spin;
        stroke(
          k,
          j % 2 ? color : '#e6d5ff',
          (ctx) =>
            ctx.ellipse(
              x + off,
              y + 0.1,
              r,
              r * 0.72,
              Math.sin(t * 1.4 + j * 0.5) * 0.6,
              t * 3 + j,
              t * 3 + j + 4.6,
            ),
          { width: 0.06, alpha: spin * (1 - j / 9), glow: 0.15 },
        );
      }
      stroke(
        k,
        color,
        (ctx) => {
          for (let j = 0; j <= 50; j++) {
            const a = j * 0.26 + t * 6;
            ctx.lineTo(x + Math.cos(a) * j * 0.017, y - 0.95 + Math.sin(a) * j * 0.009);
          }
        },
        { width: 0.05, alpha: spin },
      );
      for (let j = 0; j < 3; j++) {
        const u = clamp01((t - 0.02 - j * 0.12) / 0.45);
        if (u > 0 && u < 1) k.ring(0.15, lerp(2.9, x, u), 5, 0.5, color, 0.5);
      }

      k.actor('caster', 2.5, 5);
      const wobble = Math.sin(t * 4.5) * 0.55 * spin;
      const ex = x + Math.sin(t * 2.6) * 0.2 * spin;
      for (const side of [-1, 1]) {
        k.actor('enemy', ex + side * 0.28 * spin, y, { alpha: spin * 0.25, tilt: wobble, color });
      }
      k.actor('enemy', ex, y, {
        hits: [hit, lost],
        tilt: wobble,
        mood: t > hit ? 'hurt' : 'normal',
      });

      // Enemy spell: a fire orb held by a concentration thread.
      const kept = 1 - seg(t, lost, lost + 0.15);
      const shaky = seg(t, hit, lost) * 0.12;
      const ox = orb[0] + Math.sin(t * 37) * shaky;
      stroke(
        k,
        '#ff8a5c',
        (ctx) => {
          ctx.moveTo(ex, y - 0.5);
          ctx.lineTo(ox, orb[1] + 0.4);
        },
        { width: 0.05, alpha: kept * 0.7, dash: [0.12, 0.12], dashOffset: t },
      );
      k.orb(ox, orb[1], 0.33 * kept, '#ff8a5c', kept);
      k.burst(t - lost, ...orb, '#ff8a5c', { n: 34, speed: 3.5, life: 1, gravity: 1.5, seed: 5 });
      k.ring(t - lost, ...orb, 1, '#ff8a5c', 0.5);
      k.status(orb[0] - 1.9, orb[1], 'Концентрация', '#ff9f7a', windowed(t, -2, lost + 0.1, 0.2));
      k.status(
        orb[0] + 0.2,
        orb[1],
        'Концентрация потеряна',
        color,
        windowed(t, lost + 0.35, 4.1, 0.2),
      );
      k.pop(t - hit, x + 1.2, y + 0.2, '2d4', '#e6d5ff', 0.6);
    },
  };
}

function mindBlast(): SpellScene {
  const color = '#d06bff';
  const [x, y]: Point = [8.5, 4.5];
  const hit = 0.45;
  return {
    color,
    lead: 2.2,
    length: 3.2,
    caster: [2.5, 4.5],
    range: RANGE.medium,
    camera: [...zoomIn(5.8, 4.5, 1.45), { at: 0, x: 6.7, y: 4.4, zoom: 1.65 }],
    poster: 0.6,
    shakes: [{ at: hit, power: 0.4 }],
    steps: [
      { at: -2.2, text: 'Одна цель на Средней Дистанции.' },
      { at: -1.1, text: '1 действие.' },
      { at: 0, text: 'Боль собирается точкой прямо в сознании.' },
      { at: hit, text: 'Попадание: 2d4 ментального урона, мир на миг рвётся на части.' },
      { at: 1.7, text: 'Критический Успех дополнительно ранит Волю на 1.' },
    ],
    draw(k, t) {
      const torn = decay(t, hit, 1.1);
      const gather = seg(t, -0.2, hit, easeIn) * (t < hit ? 1 : 0);
      k.actor('caster', 2.5, 4.5);
      // Everything around the target implodes first.
      for (let j = 0; j < 26; j++) {
        const a = hash(151, j) * 7;
        const r = 2.4 * (1 - gather) + 0.2;
        stroke(
          k,
          j % 2 ? color : '#ffffff',
          (ctx) => {
            ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
            ctx.lineTo(x + Math.cos(a) * (r + 0.5), y + Math.sin(a) * (r + 0.5));
          },
          { width: 0.04, alpha: gather, glow: 0 },
        );
      }
      // Split-colour copies of the victim, like a broken picture.
      const jump = Math.floor(t * 22);
      const gap = torn * 0.4;
      k.actor('enemy', x - gap, y + (hash(jump, 1) - 0.5) * gap, {
        color: '#36e4ff',
        alpha: torn * 0.65,
        mood: 'hurt',
      });
      k.actor('enemy', x + gap, y + (hash(jump, 2) - 0.5) * gap, {
        color: '#ff3b8d',
        alpha: torn * 0.65,
        mood: 'hurt',
      });
      k.actor('enemy', x, y, { hits: [hit], mood: t > 0.1 ? 'hurt' : 'normal' });
      for (let j = 0; j < 9; j++) {
        if (hash(jump, j + 20) > torn) continue;
        const w = 0.6 + hash(jump, j) * 2.4;
        const tint = ['#36e4ff', '#ff3b8d', '#ffffff'][j % 3];
        fill(
          k,
          tint,
          (ctx) => ctx.rect(x - w / 2 + (hash(jump, j + 40) - 0.5), y + (j - 4) * 0.27, w, 0.05),
          {
            alpha: 0.6,
          },
        );
      }
      // Cracks in the air.
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * Math.PI * 2 + 0.2;
        const len = (1.2 + hash(152, j) * 1.3) * easeOut(clamp01((t - hit) / 0.12));
        stroke(
          k,
          '#f3dcff',
          (ctx) => {
            for (let s = 0; s <= 5; s++) {
              const r = 0.35 + (s / 5) * len;
              const b = a + (hash(j, s) - 0.5) * 0.45;
              ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r);
            }
          },
          { width: 0.06, alpha: decay(t, hit, 0.9) },
        );
      }
      k.glow(x, y, 0.7 + gather * 0.8, color, gather);
      k.glow(x, y, 3, color, decay(t, hit, 0.5));
      k.ring(t - hit, x, y, 2.6, color, 0.5, 0.2);
      k.fillScreen('#e9c8ff', decay(t, hit, 0.12) * 0.5);
      k.pop(t - hit - 0.05, x, y - 0.3, '2d4', '#f3dcff', 0.8);
    },
  };
}

export const mindScenes: Record<string, () => SpellScene> = {
  приказ: command,
  влюбленность: infatuation,
  головокружение: vertigo,
  'взрыв-разума': mindBlast,
};
