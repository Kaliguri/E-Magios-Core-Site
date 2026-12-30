import { DISTANCE, PALETTE, type Point } from '../kit';
import { clamp01, easeIn, easeOut, hash, lerp, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

function waterCage(): SpellScene {
  const color = '#4f9bff';
  const target: Point = [8.5, 4.5];
  const [x, y] = target;
  const closed = 1.05;
  const roundsFrom = 3.6;
  const roundsTo = 5.6;
  const choke = 5.8;
  return {
    color,
    lead: 2.2,
    length: 7.8,
    caster: [2.5, 4.5],
    range: { cells: DISTANCE.medium, label: 'Средняя дистанция' },
    poster: 1.9,
    camera: [
      { at: -9, x: 8, y: 4.5, zoom: 1 },
      { at: -0.95, x: 6.2, y: 4.5, zoom: 1.35 },
      { at: 1.1, x: 6.6, y: 4.7, zoom: 1.5 },
    ],
    shakes: [{ at: closed, power: 0.18 }],
    steps: [
      { at: -2.2, text: 'Одна цель на Средней Дистанции.' },
      { at: -1.1, text: '2 действия и 1 Воля.' },
      { at: 0.1, text: 'Попадание: вокруг цели поднимаются столбы воды.' },
      {
        at: closed,
        text: 'Наложение: столбы смыкаются в шар, цель получает Обездвиженность и Немоту.',
      },
      { at: 2.3, text: 'Заклинания и реплики, которым нужен голос, недоступны.' },
      {
        at: roundsFrom,
        text: 'Каждый ход Заклинатель повторяет бросок на Наложение, чтобы удержать клетку.',
      },
      { at: choke, text: '10 раундов подряд в клетке: 2d10 урона удушьем в конце хода цели.' },
    ],
    draw(k, t) {
      const inside = t > closed;
      const form = seg(t, closed - 0.2, closed + 0.15, easeOut);
      k.actor('caster', 2.5, 4.5);
      k.actor('enemy', x, y - form * 0.12, {
        hits: [closed, choke],
        mood: t > choke ? 'hurt' : inside ? 'closed' : 'normal',
        tilt: inside ? Math.sin(t * 2) * 0.12 : 0,
      });

      // Pillars rise from the ground, then lean in and merge into the sphere.
      const lean = seg(t, 0.65, closed, easeIn);
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2 + 0.3;
        const d = lerp(1.05, 0.25, lean);
        const px = x + Math.cos(a) * d;
        const base = y + 0.5 + Math.sin(a) * d * 0.45;
        const h = seg(t, 0.05 + j * 0.05, 0.6 + j * 0.05, easeOut) * 1.7;
        k.scoped((1 - form) * 0.8, (ctx) => {
          if (h <= 0) return;
          k.neon(color, 0.25);
          const g = ctx.createLinearGradient(0, base - h, 0, base);
          g.addColorStop(0, '#d6ecff');
          g.addColorStop(0.3, color);
          g.addColorStop(1, '#2a5fae');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(px - 0.16, base - h, 0.32, h, 0.16);
          ctx.fill();
        });
        k.burst(t - 0.05 - j * 0.05, px, base, '#a8d2ff', { n: 8, speed: 2, gravity: 2, seed: j });
      }

      if (form > 0) {
        const r = 0.86 * form + Math.sin(t * 5) * 0.02;
        k.glow(x, y, 1.9, color, form * 0.25);
        k.scoped(form, (ctx) => {
          k.neon(color, 0.35);
          ctx.fillStyle = `${color}38`;
          ctx.strokeStyle = '#a8d2ff';
          ctx.lineWidth = 0.06;
          ctx.beginPath();
          for (let j = 0; j <= 48; j++) {
            const a = (j / 48) * Math.PI * 2;
            const wave = r + Math.sin(a * 5 + t * 6) * 0.025;
            ctx.lineTo(x + Math.cos(a) * wave, y + Math.sin(a) * wave);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#ffffffb0';
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(x, y, r * 0.76, 3.6, 4.5);
          ctx.stroke();
        });
        k.embers(x, y, 0.6, '#d6ecff', form * 0.75, 7, true);
      }
      k.ring(t - closed, x, y, 1.7, color, 0.5);

      const badge = (at: number) => windowed(t, at, 7.4, 0.2);
      k.status(x, y + 1.35, 'Обездвиженность', '#a8d2ff', badge(closed + 0.1));
      k.status(x, y + 1.98, 'Немота', '#a8d2ff', badge(closed + 0.4));
      k.bubble(x, y - 0.15, 'Буль-буль…', color, windowed(t, 2.3, 3.5, 0.15));

      // Ten rounds tick around the sphere.
      const shown = windowed(t, roundsFrom - 0.2, 7.4, 0.25);
      const round = clamp01((t - roundsFrom) / (roundsTo - roundsFrom)) * 10;
      for (let j = 0; j < 10; j++) {
        const a = (j / 10) * Math.PI * 2 - Math.PI / 2;
        const lit = clamp01(round - j);
        const rx = x + Math.cos(a) * 1.08;
        const ry = y + Math.sin(a) * 1.08;
        k.orb(rx, ry, 0.045 + lit * 0.035, lit > 0 ? '#d6ecff' : color, shown * (0.3 + lit * 0.7));
      }
      k.text(x, y - 1.55, `Раунд ${Math.min(10, Math.floor(round) + 1)}`, 0.34, '#d6ecff', {
        alpha: windowed(t, roundsFrom, choke, 0.15),
        outline: PALETTE.dark,
      });
      k.pop(t - choke, x, y - 0.35, '2d10', '#d6ecff', 0.75);
    },
  };
}

function poisonCloud(): SpellScene {
  const color = '#9be15d';
  const target: Point = [9.5, 4.5];
  const radius = 2;
  const enter = 2;
  const tickA = 1.4;
  const tickB = 3;
  const tickBoth = 4.6;
  return {
    color,
    lead: 2.2,
    length: 6.8,
    caster: [2.5, 4.5],
    range: { cells: DISTANCE.medium, label: 'Средняя дистанция' },
    poster: tickB + 0.3,
    camera: [
      { at: -9, x: 8, y: 4.5, zoom: 1 },
      { at: -0.95, x: 8.3, y: 4.8, zoom: 1.2 },
    ],
    steps: [
      { at: -2.2, text: 'Заклинатель указывает точку на Средней Дистанции.' },
      { at: -1.1, text: '2 действия, дальше нужна Концентрация.' },
      { at: 0.1, text: 'Из точки вырывается ядовитый туман и занимает Малую Область.' },
      {
        at: tickA,
        text: 'Кто был внутри сразу: Наложение со штрафом -2, при успехе 2d4 урона ядом.',
      },
      { at: enter, text: 'Кто вошёл позже: Наложение уже без штрафа.' },
      {
        at: tickBoth - 0.3,
        text: 'Облако жжёт в конце каждого хода жертвы, пока его держат за 1 действие.',
      },
    ],
    draw(k, t) {
      const grow = seg(t, 0.05, 1, easeOut);
      const life = windowed(t, 0.05, 6.4, 0.4);
      k.cells(...target, radius, color, life * 0.9, grow);
      k.measure(
        target[0] - radius,
        target[0] + radius,
        7.4,
        'Малая область',
        color,
        windowed(t, 0.2, 1.9, 0.2),
      );

      // Concentration thread between the caster and the cloud.
      k.scoped(life * 0.5, (ctx) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 0.045;
        ctx.setLineDash([0.16, 0.2]);
        ctx.lineDashOffset = -t * 0.9;
        ctx.beginPath();
        ctx.moveTo(3, 4.5);
        ctx.quadraticCurveTo(5.4, 3.7, lerp(3, target[0] - radius, grow), 4.4);
        ctx.stroke();
      });

      k.actor('caster', 2.5, 4.5);
      k.status(2.5, 5.45, 'Концентрация', color, windowed(t, 0.5, 6.4, 0.25));

      const bx = lerp(14.5, 10.5, seg(t, enter - 0.5, enter + 0.4));
      const sick = '#b9c25a';
      const poisoned = (at: number) => seg(t, at, at + 0.4) * 0.6;
      k.actor('enemy', 8.5, 5.5, { hits: [tickA, tickBoth], mood: t > tickA ? 'hurt' : 'normal' });
      k.actor('enemy', 8.5, 5.5, { color: sick, alpha: poisoned(tickA), mood: 'hurt' });
      k.actor('enemy', bx, 3.5, { hits: [tickB, tickBoth], mood: t > tickB ? 'hurt' : 'normal' });
      k.actor('enemy', bx, 3.5, { color: sick, alpha: poisoned(tickB), mood: 'hurt' });

      // Fog: slow overlapping puffs plus rising bubbles.
      for (let j = 0; j < 30; j++) {
        const a = hash(41, j) * Math.PI * 2 + t * (0.1 + hash(42, j) * 0.18);
        const d = Math.sqrt(hash(43, j)) * radius * grow;
        const r = (0.55 + hash(44, j) * 0.55 + Math.sin(t * 1.5 + j) * 0.08) * grow;
        k.scoped(life * 0.07, (ctx) => {
          ctx.fillStyle = j % 3 ? color : '#5fae4a';
          ctx.beginPath();
          ctx.arc(target[0] + Math.cos(a) * d, target[1] + Math.sin(a) * d * 0.92, r, 0, 7);
          ctx.fill();
        });
      }
      k.glow(...target, radius * 1.7 * grow, color, life * 0.22);
      k.embers(...target, radius, '#d6f7b0', life * 0.8, 30, true);
      k.burst(t - 0.05, ...target, color, { n: 40, speed: 3.5, life: 0.9, seed: 8 });
      k.ring(t - 0.05, ...target, radius + 0.4, color, 0.7);

      k.pop(t - tickA, 8.5, 5.5, '2d4', '#d6f7b0', 0.55);
      k.pop(t - tickB, 10.5, 3.5, '2d4', '#d6f7b0', 0.55);
      k.pop(t - tickBoth, 8.5, 5.5, '2d4', '#d6f7b0', 0.55);
      k.pop(t - tickBoth - 0.15, 10.5, 3.5, '2d4', '#d6f7b0', 0.55);
    },
  };
}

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

export const controlScenes: Record<string, () => SpellScene> = {
  'водяная-клетка': waterCage,
  'облако-яда': poisonCloud,
  приказ: command,
};
