import { DISTANCE, PALETTE, type Point } from '../kit';
import { RANGE, zoomIn, mix, curve, decay, fill, puffs } from '../props';
import { lerp, easeIn, easeOut, easeBack, seg, windowed, hash, phase } from '../timing';
import type { SpellScene } from '../types';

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

function poisonDevourer(): SpellScene {
  const color = '#7fd14a';
  const [x, y]: Point = [8.5, 4.5];
  const launch = 0.2;
  const arrive = 1;
  const bites = [1.35, 1.75, 2.15];
  const boom = 2.9;
  const other: Point = [10.5, 5.5];
  const tints = ['#c6e34f', '#6c8cff', '#d06bff'];
  const fly = (t: number): Point => {
    const u = seg(t, launch, arrive);
    return [lerp(3.3, x - 0.95, u), y + Math.sin(u * 9) * 0.5 * (1 - u)];
  };
  return {
    color,
    lead: 2.2,
    length: 5.4,
    caster: [2.5, 4.5],
    range: RANGE.medium,
    camera: [...zoomIn(6.4, 4.5, 1.35), { at: 0.6, x: 7, y: 4.5, zoom: 1.55 }],
    poster: 1.8,
    shakes: [{ at: boom, power: 0.5 }],
    steps: [
      { at: -2.2, text: 'На цели уже висят три эффекта яда.' },
      { at: -1.1, text: '3 действия и 2 Воли.' },
      { at: launch, text: 'Живой сгусток яда летит к цели.' },
      { at: bites[0] - 0.1, text: 'Он пожирает её яды: 4d4 урона за каждый поглощённый.' },
      { at: boom, text: 'Если цель умирает, раздувшийся яд взрывается.' },
      { at: boom + 1.1, text: 'Всем на Малой Дистанции 2d4 урона за каждый поглощённый яд.' },
    ],
    draw(k, t) {
      const eaten = bites.filter((at) => t >= at).length;
      const alive = 1 - seg(t, boom, boom + 0.1);
      k.actor('caster', 2.5, 4.5);
      k.actor('enemy', ...other, { hits: [boom + 0.15], mood: t > boom + 0.1 ? 'hurt' : 'normal' });
      k.actor('enemy', x, y, { hits: bites, mood: t > bites[0] ? 'hurt' : 'normal', alpha: alive });
      k.actor('enemy', x, y, { color: '#8a9a3c', alpha: alive * 0.55, mood: 'hurt' });

      // Poisons circling the victim until they are swallowed.
      tints.forEach((tint, j) => {
        const a = t * 1.8 + (j / 3) * Math.PI * 2;
        const at = bites[j];
        const u = seg(t, at - 0.22, at, easeIn);
        const [mx, my]: Point = [x - 0.75, y];
        const [px, py] = mix([x + Math.cos(a) * 0.72, y - 0.1 + Math.sin(a) * 0.4], [mx, my], u);
        k.orb(px, py, 0.12 * (1 - seg(t, at - 0.03, at)), tint);
      });

      const born = seg(t, -0.7, launch, easeOut);
      const [bx, by] = t < launch ? [3.3, y] : fly(t);
      const swell = seg(t, bites[2] + 0.2, boom, easeIn);
      const size = (0.34 + eaten * 0.09 + swell * 0.55) * born * alive;
      const chomp =
        t > arrive - 0.2 && t < bites[2] + 0.1
          ? Math.abs(Math.sin((t - bites[0]) * Math.PI * 2.5))
          : 0.25;
      const cx = lerp(bx, x - 0.1, swell);
      if (size > 0.02) {
        if (t > launch) k.trail(fly, t, launch, 0.3, color, 0.4);
        k.glow(cx, by, size * 3, color, 0.55);
        k.scoped(1, (ctx) => {
          ctx.translate(cx, by);
          k.neon(color, 0.35);
          ctx.fillStyle = '#2f5a1e';
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.06;
          const open = 0.15 + chomp * 0.6 * (1 - swell);
          ctx.beginPath();
          for (let j = 0; j <= 30; j++) {
            const a = lerp(open, Math.PI * 2 - open, j / 30);
            const r = size * (1 + Math.sin(a * 5 + t * 9) * 0.06);
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.lineTo(-size * 0.25, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
          // Teeth along both jaws.
          ctx.fillStyle = '#eaffd0';
          for (const side of [-1, 1]) {
            for (let j = 1; j <= 3; j++) {
              const d = -size * 0.25 + (j / 4) * size * 1.2;
              const jaw = (side * Math.sin(open) * size * j) / 4;
              ctx.beginPath();
              ctx.moveTo(d - 0.05, jaw);
              ctx.lineTo(d + 0.05, jaw);
              ctx.lineTo(d, jaw - side * 0.12 * (1 - swell));
              ctx.fill();
            }
          }
          ctx.beginPath();
          ctx.arc(-size * 0.1, -size * 0.5, size * 0.15, 0, 7);
          ctx.fill();
        });
      }
      bites.forEach((at, j) => {
        k.burst(t - at, x - 0.6, y, tints[j], { n: 16, speed: 3, seed: j + 6 });
        k.pop(t - at, x + (j - 1) * 1.55, y - 0.35, '4d4', '#d6f7b0', 0.5);
      });
      k.cells(x, y, 3, color, windowed(t, boom, boom + 1.8, 0.3), seg(t, boom, boom + 0.3));
      k.glow(x, y, 4, color, decay(t, boom, 0.8));
      k.ring(t - boom, x, y, 3.2, color, 0.7, 0.26);
      k.burst(t - boom, x, y, color, { n: 80, speed: 6.5, life: 1.1, size: 0.14, seed: 8 });
      puffs(k, x, y, 2.4, color, windowed(t, boom, boom + 2.1, 0.4), { n: 24 });
      k.pop(t - boom - 0.2, other[0], other[1], '2d4 × 3', '#d6f7b0', 0.6);
    },
  };
}

function blastMushrooms(): SpellScene {
  const color = '#c8e05a';
  const patches: Point[] = [
    [6.5, 4.5],
    [4.5, 2.5],
    [4.5, 6.5],
  ];
  const boom = 2.5;
  const [bx, by] = patches[0];
  return {
    color,
    lead: 2.2,
    length: 5,
    caster: [3.5, 4.5],
    range: RANGE.small,
    camera: zoomIn(6.4, 4.4, 1.55),
    poster: boom + 0.15,
    shakes: [{ at: boom, power: 0.4 }],
    steps: [
      { at: -2.2, text: 'Грибы можно вырастить на Малой Дистанции.' },
      { at: -1.1, text: '2 действия.' },
      { at: 0, text: 'Появляется до трёх групп, они живут 10 раундов.' },
      { at: 1.3, text: 'Прямо под врагом их не вырастить: он заметит и отойдёт. Нужна засада.' },
      { at: boom, text: 'Кто-то наступил: 2d6 урона ядом всем в Ближней Области.' },
      { at: 3.8, text: 'Остальные группы ждут своего часа.' },
    ],
    draw(k, t) {
      k.actor('caster', 3.5, 4.5);
      k.cells(bx, by, 1, color, windowed(t, boom, boom + 1.6, 0.3), 1);
      patches.forEach(([px, py], p) => {
        const blown = p === 0 && t > boom;
        k.burst(t - p * 0.15, px, py + 0.3, '#8b6b45', {
          n: 14,
          speed: 2,
          gravity: 3,
          seed: p + 2,
        });
        if (blown) return;
        for (let j = 0; j < 4; j++) {
          const h = seg(t, p * 0.15 + j * 0.06, p * 0.15 + 0.4 + j * 0.06, easeBack);
          if (h <= 0) continue;
          const mx = px + (j - 1.5) * 0.2;
          const my = py + 0.35 - (j % 2) * 0.12;
          const pulse =
            1 + Math.sin(t * 5 + j + p) * 0.1 + (p === 0 ? seg(t, boom - 0.25, boom) * 0.5 : 0);
          const size = (0.13 + hash(p, j) * 0.05) * h * pulse;
          fill(k, '#efe6cf', (ctx) => ctx.rect(mx - 0.03, my - 0.28 * h, 0.06, 0.28 * h));
          fill(
            k,
            j % 2 ? color : '#9b6bd0',
            (ctx) => ctx.arc(mx, my - 0.26 * h, size, Math.PI, 0),
            { glow: 0.25 },
          );
          fill(k, '#ffffffb0', (ctx) =>
            ctx.arc(mx - size * 0.3, my - 0.26 * h - size * 0.45, size * 0.17, 0, 7),
          );
        }
        k.glow(px, py + 0.1, 0.9, color, seg(t, p * 0.15, p * 0.15 + 0.4) * 0.25);
      });

      // Two enemies stroll in, the first one steps on the patch.
      const walk = seg(t, 0.9, boom, (u) => u);
      const hop = t < boom && walk > 0 ? Math.abs(Math.sin(t * 7)) * 0.12 : 0;
      const push = seg(t, boom, boom + 0.35, easeOut);
      k.actor('enemy', lerp(10.5, 6.5, walk) + push * 0.3, 4.5 - hop - push * 0.15, {
        hits: [boom],
        mood: t > boom ? 'hurt' : 'normal',
        tilt: push * 0.4,
      });
      k.actor('enemy', lerp(11.5, 7.5, walk) + push * 0.5, 4.5 - hop, {
        hits: [boom],
        mood: t > boom ? 'hurt' : 'normal',
      });
      const age = t - boom;
      k.glow(bx, by, 2.6, color, decay(t, boom, 0.7));
      k.ring(age, bx, by, 1.7, color, 0.5, 0.2);
      k.burst(age, bx, by, '#f2ffa0', { n: 60, speed: 5.5, life: 1, size: 0.12, seed: 3 });
      puffs(k, bx, by, 1.5, '#a9c24a', windowed(t, boom, boom + 2, 0.4), { n: 26 });
      k.embers(bx, by, 1.4, '#f2ffa0', windowed(t, boom, boom + 2.2, 0.5), 30, true);
      k.pop(age, 6.4, 4.2, '2d6', '#f2ffa0', 0.65);
      k.pop(age - 0.1, 8.1, 4.6, '2d6', '#f2ffa0', 0.65);
      k.bubble(
        lerp(10.5, 6.5, walk),
        4.5,
        'О, грибочки!',
        PALETTE.enemy,
        windowed(t, 1.2, boom - 0.1, 0.12),
      );
    },
  };
}

function sleepParalysis(): SpellScene {
  const color = '#7f9bff';
  const [x, y]: Point = [8.5, 4.5];
  const reach = 0.8;
  const asleep = 1.3;
  return {
    color,
    lead: 2.2,
    length: 5.2,
    caster: [2.5, 4.5],
    range: RANGE.medium,
    camera: [...zoomIn(6.2, 4.4, 1.4), { at: 0.9, x: 6.8, y: 4.1, zoom: 1.6 }],
    poster: 2.8,
    steps: [
      { at: -2.2, text: 'Одна цель на Средней Дистанции.' },
      { at: -1.1, text: '2 действия.' },
      { at: 0, text: 'Мутный синий яд тянется к жертве и обволакивает её прохладой.' },
      { at: asleep, text: 'Наложение: Сон на 10 минут.' },
      { at: 2.4, text: 'Сон кошмарный, но тело не шевелится.' },
      { at: 3.8, text: 'Любой полученный урон сразу разбудит цель.' },
    ],
    draw(k, t) {
      const flow = windowed(t, 0, 1.7, 0.3);
      const sleep = seg(t, asleep, asleep + 0.6);
      const dream = windowed(t, 2.1, 4.8, 0.5);
      // Nightmare: the room darkens and something looks back.
      k.fillScreen('#04050f', dream * 0.45);
      k.actor('caster', 2.5, 4.5);
      const lane = curve([3, 4.5], [5.8, 3], [x, y]);
      for (let j = 0; j < 34; j++) {
        const u = phase(t * 0.9 + j / 34);
        if (u > seg(t, 0, reach) || u < seg(t, 1.2, 1.7)) continue;
        const [px, py] = lane(u);
        fill(
          k,
          j % 2 ? color : '#4a5fd0',
          (ctx) => ctx.arc(px, py + Math.sin(t * 4 + j) * 0.25, 0.16 + hash(161, j) * 0.18, 0, 7),
          { alpha: flow * 0.28 },
        );
      }
      const lie = sleep * 1.5;
      k.actor('enemy', x, y + sleep * 0.12, {
        mood: t > 0.95 ? 'closed' : 'normal',
        tilt: lie + Math.sin(t * 1.6) * 0.03 * sleep,
      });
      k.actor('enemy', x, y + sleep * 0.12, {
        color,
        alpha: seg(t, reach, asleep) * 0.45,
        mood: 'closed',
        tilt: lie,
      });
      puffs(k, x, y + 0.1, 0.95, color, windowed(t, reach, 5, 0.4) * 0.9, { n: 16 });

      const eyes: Point[] = [
        [x - 1.5, y - 1.3],
        [x + 0.1, y - 1.75],
        [x + 1.6, y - 1],
      ];
      eyes.forEach(([ex, ey], j) => {
        const open = seg(t, 2.3 + j * 0.25, 2.6 + j * 0.25) * dream;
        const blink = phase(t * 0.6 + j * 0.3) > 0.92 ? 0.1 : 1;
        puffs(k, ex, ey, 0.7, '#0b0d1e', open * 3, { n: 10, seed: 160 + j });
        for (const side of [-1, 1]) {
          k.glow(ex + side * 0.17, ey, 0.3, '#ff4d6d', open * 0.7);
          fill(
            k,
            '#ff4d6d',
            (ctx) => ctx.ellipse(ex + side * 0.17, ey, 0.1, 0.05 * open * blink, side * 0.35, 0, 7),
            {
              alpha: open,
            },
          );
        }
      });
      for (let j = 0; j < 3; j++) {
        const u = phase(t * 0.5 + j / 3);
        k.text(
          x + 0.55 + u * 0.5 + Math.sin(u * 6) * 0.1,
          y - 0.3 - u * 1,
          'Z',
          0.22 + u * 0.24,
          '#c9d4ff',
          {
            alpha: Math.sin(Math.PI * u) * sleep,
          },
        );
      }
      k.ring(t - asleep, x, y, 1.3, color, 0.6);
      k.status(x, y + 1.05, 'Сон', color, windowed(t, asleep + 0.2, 4.9, 0.2));
    },
  };
}

export const poisonScenes: Record<string, () => SpellScene> = {
  'облако-яда': poisonCloud,
  'яд-поглотитель': poisonDevourer,
  'взрывные-грибы': blastMushrooms,
  'сонный-паралич': sleepParalysis,
};
