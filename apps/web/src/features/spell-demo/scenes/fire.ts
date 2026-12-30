import { DISTANCE, PALETTE, type Kit, type Point } from '../kit';
import { RANGE, zoomIn, mix, curve, decay, stroke, fill, slash, afterimages } from '../props';
import { clamp01, lerp, easeIn, easeOut, seg, windowed, hash } from '../timing';
import type { SpellScene } from '../types';

function fireball(): SpellScene {
  const color = '#ff6a2b';
  const hand: Point = [3.35, 4.5];
  const target: Point = [9.5, 4.5];
  const radius = 4;
  const launch = 0.35;
  const boom = 1.15;
  const enemies: Point[] = [
    [8.5, 3.5],
    [10.5, 5.5],
    [11.5, 2.5],
    [7.5, 6.5],
  ];
  const path = (t: number): Point => {
    const u = seg(t, launch, boom, easeIn);
    return [lerp(hand[0], target[0], u), lerp(hand[1], target[1], u) - Math.sin(Math.PI * u) * 0.7];
  };
  return {
    color,
    lead: 2.2,
    length: 5,
    caster: [2.5, 4.5],
    range: { cells: DISTANCE.medium, label: 'Средняя дистанция' },
    poster: boom + 0.22,
    shakes: [{ at: boom, power: 0.45 }],
    steps: [
      { at: -2.2, text: 'Заклинатель выбирает точку на Средней Дистанции.' },
      { at: -1.1, text: 'Тратит 3 действия и 1 Волю: в ладони растёт шар пламени.' },
      { at: launch, text: 'Шар летит к точке, под ударом Средняя Область.' },
      { at: boom, text: 'Взрыв: все существа в области получают 4d6 урона огнём.' },
      { at: boom + 1.8, text: 'Враг за краем области не пострадал.' },
    ],
    draw(k, t) {
      const age = t - boom;
      k.cells(...target, radius, color, windowed(t, 0, boom + 2.2, 0.4), seg(t, 0, 0.6, easeOut));
      k.measure(
        target[0] - radius,
        target[0] + radius,
        7.6,
        'Средняя область',
        color,
        windowed(t, 0.2, boom + 0.05, 0.2),
      );
      k.embers(...target, radius, '#ffb347', windowed(t, boom, boom + 2.6, 0.6), 60);

      k.actor('caster', 2.5, 4.5);
      enemies.forEach(([x, y], j) => {
        const dx = x - target[0];
        const dy = y - target[1];
        const d = Math.hypot(dx, dy);
        const hitAt = boom + d * 0.05;
        const push = seg(t, hitAt, hitAt + 0.35, easeOut) * 0.35;
        const ex = x + (dx / d) * push;
        const ey = y + (dy / d) * push;
        k.actor('enemy', ex, ey, { hits: [hitAt], mood: t > hitAt ? 'hurt' : 'normal' });
        k.embers(ex, ey, 0.3, color, windowed(t, hitAt, hitAt + 2.4, 0.5), 10);
        k.pop(t - hitAt - 0.12, ex, ey, '4d6', '#ffd08a', 0.6 + j * 0.001);
      });
      k.actor('enemy', 14.5, 4.5);

      if (t < boom) {
        const size = 0.36 * seg(t, -0.9, launch, easeOut) + Math.sin(t * 30) * 0.015;
        if (t > launch) k.trail(path, t, launch, 0.34, color, 0.35);
        const [x, y] = path(t);
        k.orb(x, y, size, color);
      } else {
        const fade = 1 - clamp01(age / 0.7);
        k.glow(...target, 2 + easeOut(clamp01(age / 0.25)) * 3.6, color, fade);
        k.glow(...target, 3 * fade, '#ffe2a8', fade);
        k.ring(age, ...target, radius + 0.45, '#ffc23d', 0.7, 0.28);
        k.ring(age - 0.08, ...target, radius * 0.75, color, 0.6, 0.16);
        k.burst(age, ...target, '#ffb347', { n: 90, speed: 7, life: 1, size: 0.14, seed: 4 });
        k.fillScreen('#fff1d6', 0.75 * (1 - clamp01(age / 0.14)));
      }
    },
  };
}

function moonRaven(): SpellScene {
  const color = '#ff7a3c';
  const target: Point = [9.5, 4.5];
  const launch = 0.25;
  const boom = 1.35;
  const fly = (t: number): Point => [
    lerp(
      3.4,
      target[0],
      seg(t, launch, boom, (u) => u * u),
    ),
    4.5,
  ];
  const pass = (x: number) => launch + Math.sqrt((x - 3.4) / (target[0] - 3.4)) * (boom - launch);
  const path: Point[] = [
    [5.5, 3.5],
    [6.5, 5.5],
  ];
  const near: Point = [10.5, 5.5];
  return {
    color,
    lead: 2.2,
    length: 4.9,
    caster: [2.5, 4.5],
    range: RANGE.medium,
    camera: zoomIn(7.3, 4.3, 1.3),
    poster: 1.05,
    shakes: [{ at: boom, power: 0.45 }],
    steps: [
      { at: -2.2, text: 'Главная цель на Средней Дистанции.' },
      { at: -1.1, text: '2 действия и 2 Воли: из пламени рождается ворон.' },
      { at: launch, text: 'Размах крыльев равен Малой Дистанции: всем на пути 1d6 урона огнём.' },
      { at: boom, text: 'Взрыв: главной цели 6d6, остальным в Малой Области 1d6.' },
    ],
    draw(k, t) {
      k.strip(3, 3, 6, 3, color, windowed(t, 0, boom + 0.6, 0.3) * 0.7, seg(t, 0, boom));
      k.cells(...target, 1.6, '#ffc23d', windowed(t, 0.4, boom + 1.6, 0.4), seg(t, 0.4, 0.9));
      k.actor('caster', 2.5, 4.5);
      path.forEach((p, j) => {
        const at = pass(p[0]);
        k.actor('enemy', ...p, { hits: [at], mood: t > at ? 'hurt' : 'normal' });
        k.embers(...p, 0.4, color, windowed(t, at, at + 1.6, 0.4), 10);
        k.pop(t - at, ...p, '1d6', '#ffd08a', 0.45 + j * 0.001);
      });
      for (const p of [target, near]) {
        k.actor('enemy', ...p, { hits: [boom], mood: t > boom ? 'hurt' : 'normal' });
        k.embers(...p, 0.5, color, windowed(t, boom, boom + 2.4, 0.5), 14);
      }

      if (t < boom) {
        const born = seg(t, -0.8, launch, easeOut);
        const [x, y] = t < launch ? [3.4, 4.5] : fly(t);
        const flap = Math.sin(t * 13) * 0.35;
        if (t > launch) k.trail(fly, t, launch, 0.55, color, 0.45);
        k.glow(x, y, 2.4, color, born * 0.7);
        k.scoped(born, (ctx) => {
          ctx.translate(x, y);
          ctx.scale(born, born);
          for (const [tint, s] of [
            [color, 1],
            ['#ffd27a', 0.6],
          ] as const) {
            k.neon(color, 0.4);
            ctx.fillStyle = tint;
            for (const side of [-1, 1]) {
              // Wing with ragged flame feathers.
              ctx.beginPath();
              ctx.moveTo(0.35 * s, 0);
              ctx.quadraticCurveTo(0.25 * s, side * 0.8 * s, (-0.15 - flap) * s, side * 1.5 * s);
              for (let j = 0; j < 4; j++) {
                const u = 1 - (j + 1) / 5;
                ctx.lineTo(
                  (-0.55 - hash(j, 5) * 0.25 - flap * u) * s,
                  side * 1.5 * u * s + side * 0.1 * s,
                );
                ctx.lineTo((-0.2 - flap * u * 0.5) * s, side * 1.35 * u * s);
              }
              ctx.lineTo(-0.3 * s, 0);
              ctx.fill();
            }
            ctx.beginPath();
            ctx.moveTo(0.85 * s, 0);
            ctx.lineTo(0.45 * s, -0.17 * s);
            ctx.lineTo(-0.5 * s, -0.12 * s);
            ctx.lineTo(-1 * s, -0.28 * s);
            ctx.lineTo(-0.85 * s, 0);
            ctx.lineTo(-1 * s, 0.28 * s);
            ctx.lineTo(-0.5 * s, 0.12 * s);
            ctx.lineTo(0.45 * s, 0.17 * s);
            ctx.fill();
          }
          ctx.fillStyle = PALETTE.dark;
          ctx.beginPath();
          ctx.arc(0.45, -0.07, 0.045, 0, 7);
          ctx.arc(0.45, 0.07, 0.045, 0, 7);
          ctx.fill();
        });
        k.embers(x - 0.5, y, 0.8, '#ffb347', born * 0.9, 24);
      }
      const age = t - boom;
      k.glow(...target, 3.4, color, decay(t, boom, 0.7));
      k.glow(...target, 1.8, '#ffe2a8', decay(t, boom, 0.5));
      k.ring(age, ...target, 2.1, '#ffc23d', 0.6, 0.24);
      k.burst(age, ...target, '#ffb347', { n: 70, speed: 6, life: 1, size: 0.13, seed: 3 });
      // Black feathers drift down after the blast.
      for (let j = 0; j < 9; j++) {
        const fall = clamp01(age / 2.2);
        const px = target[0] + (hash(101, j) - 0.5) * 3 + Math.sin(t * 2 + j) * 0.2;
        const py = target[1] - 1.3 + hash(102, j) * 0.8 + fall * 1.8;
        fill(
          k,
          j % 2 ? '#ff9a5c' : '#5a3226',
          (ctx) => {
            ctx.ellipse(px, py, 0.17, 0.05, Math.sin(t * 2.4 + j) * 1.2, 0, 7);
          },
          { alpha: windowed(t, boom + 0.1, boom + 2.4, 0.4) },
        );
      }
      k.fillScreen('#fff1d6', decay(t, boom, 0.12) * 0.6);
      k.pop(age - 0.05, ...target, '6d6', '#ffd08a', 0.9);
      k.pop(age - 0.1, near[0] + 0.5, near[1] + 0.2, '1d6', '#ffd08a', 0.45);
    },
  };
}

function fieryRetribution(): SpellScene {
  const color = '#ff5a36';
  const from: Point = [3.5, 4.5];
  const to: Point = [6.5, 4.5];
  const dash = 0.15;
  const land = 0.4;
  const hit = 0.6;
  const enemies: Point[] = [
    [7.5, 4.5],
    [8.5, 3.5],
    [7.5, 5.5],
  ];
  return {
    color,
    lead: 2.2,
    length: 4,
    caster: from,
    range: RANGE.small,
    camera: zoomIn(6.2, 4.2, 1.75),
    poster: 0.7,
    shakes: [{ at: hit, power: 0.4 }],
    steps: [
      { at: -2.2, text: 'Рывок возможен к точке на Малой Дистанции.' },
      { at: -1.1, text: '3 действия и 1 Воля: в руках вспыхивает алебарда из чистого пламени.' },
      { at: dash, text: 'Огненный рывок к цели.' },
      { at: hit, text: 'Удар по цели и всем рядом с ней: 3d10 урона огнём.' },
      { at: 1.6, text: 'На каждую цель два Броска на Попадание, берётся лучший.' },
    ],
    draw(k, t) {
      const u = seg(t, dash, land, easeOut);
      const [x, y] = mix(from, to, u);
      const swing = seg(t, land + 0.02, hit + 0.12, easeOut);

      // Burning ground along the dash.
      for (let j = 0; j < 12; j++) {
        const px = lerp(from[0], to[0], j / 11);
        if (u < j / 11) continue;
        const h = (0.35 + Math.sin(t * 14 + j * 2) * 0.1) * decay(t, dash + j * 0.02, 1.9);
        fill(
          k,
          j % 2 ? color : '#ffb347',
          (ctx) => {
            ctx.moveTo(px - 0.14, y + 0.42);
            ctx.quadraticCurveTo(px - 0.1, y + 0.42 - h, px, y + 0.42 - h * 1.7);
            ctx.quadraticCurveTo(px + 0.12, y + 0.42 - h, px + 0.14, y + 0.42);
          },
          { alpha: 0.75, glow: 0.2 },
        );
      }
      if (t > dash && t < land + 0.3)
        afterimages(k, 'caster', from, [x, y], decay(t, land, 0.3) || 1, color);

      enemies.forEach(([ex, ey], j) => {
        const at = hit + j * 0.03;
        k.actor('enemy', ex + seg(t, at, at + 0.3, easeOut) * 0.25, ey, {
          hits: [at],
          mood: t > at ? 'hurt' : 'normal',
        });
        k.embers(ex + 0.25, ey, 0.4, color, windowed(t, at, at + 2, 0.4), 12);
      });
      k.actor('caster', x, y);

      // Halberd: shaft, axe head and spike, all of flame.
      const ready = seg(t, -0.8, -0.1, easeOut) * (1 - seg(t, 2, 2.4));
      k.scoped(ready, (ctx) => {
        ctx.translate(x + 0.1, y);
        ctx.rotate(lerp(-2.2, 1.5, swing));
        ctx.scale(ready, ready);
        k.neon(color, 0.45);
        ctx.strokeStyle = '#ffcf7a';
        ctx.lineCap = 'round';
        ctx.lineWidth = 0.09;
        ctx.beginPath();
        ctx.moveTo(-0.5, 0);
        ctx.lineTo(1.45, 0);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0.95, 0);
        ctx.quadraticCurveTo(0.8, 0.55, 1.05 + Math.sin(t * 20) * 0.04, 0.62);
        ctx.quadraticCurveTo(1.6, 0.4, 1.35, 0);
        ctx.lineTo(1.85, 0);
        ctx.lineTo(1.35, -0.12);
        ctx.lineTo(1.1, -0.35);
        ctx.lineTo(1.05, 0);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffe2a8';
        ctx.beginPath();
        ctx.moveTo(1.08, 0.05);
        ctx.quadraticCurveTo(1, 0.4, 1.12, 0.45);
        ctx.quadraticCurveTo(1.4, 0.3, 1.28, 0.05);
        ctx.fill();
      });
      const cut = t - land - 0.05;
      slash(k, cut, x + 0.1, y, 2.1, -0.1, color, { sweep: 3.2, life: 0.75, width: 0.75 });
      slash(k, cut - 0.04, x + 0.1, y, 1.7, -0.1, '#ffb347', {
        sweep: 2.8,
        life: 0.6,
        width: 0.45,
      });
      k.glow(...enemies[0], 2.6, color, decay(t, hit, 0.6));
      k.burst(t - hit, ...enemies[0], '#ffb347', {
        n: 60,
        speed: 6.5,
        life: 0.9,
        size: 0.12,
        spread: 3.4,
      });
      enemies.forEach(([ex, ey], j) =>
        k.pop(
          t - hit - j * 0.06,
          ex + (j === 1 ? 0.7 : j ? 0.5 : 0.2),
          ey + (j === 2 ? 0.25 : 0),
          '3d10',
          '#ffd08a',
          0.55,
        ),
      );
    },
  };
}

function markWhirl(): SpellScene {
  const color = '#ff8a3c';
  const [cx, cy]: Point = [2.5, 4.5];
  const target: Point = [9.5, 4.5];
  const enemies: Point[] = [
    [7.5, 3.5],
    [9.5, 5.5],
    [10.5, 2.5],
    [11.5, 5.5],
  ];
  const go = 0.2;
  const land = (j: number) => 1.15 + j * 0.12;
  const orbit = (j: number, t: number): Point => {
    const a = (j / 4) * Math.PI * 2 + t * 4;
    return [cx + Math.cos(a) * 0.95, cy + Math.sin(a) * 0.95];
  };
  /** Fire rune: a ring with a flame triangle inside. */
  const rune = (k: Kit, x: number, y: number, r: number, spin: number, alpha: number) =>
    stroke(
      k,
      color,
      (ctx) => {
        ctx.arc(x, y, r, 0, 7);
        for (let j = 0; j <= 3; j++) {
          const a = spin + (j / 3) * Math.PI * 2 - Math.PI / 2;
          const p: Point = [x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72];
          if (j) ctx.lineTo(...p);
          else ctx.moveTo(...p);
        }
      },
      { width: 0.055, alpha, glow: 0.4 },
    );
  return {
    color,
    lead: 2.2,
    length: 5,
    caster: [cx, cy],
    range: RANGE.medium,
    camera: zoomIn(7.4, 4.3, 1.2),
    poster: 1.4,
    shakes: [{ at: land(0), power: 0.25 }],
    steps: [
      { at: -2.2, text: 'Второй приём комбо: Метки уже подготовлены и кружат вокруг Заклинателя.' },
      { at: -1.1, text: '2 действия и 1 Воля.' },
      { at: go, text: 'Вихрь Меток накрывает Среднюю Область.' },
      { at: land(0), text: 'Попадание: 2d6 урона огнём, и на цели остаётся Метка.' },
      { at: 2.4, text: 'Наложение: Сопротивление огню ниже на 6 против следующей огненной атаки.' },
      { at: 3.7, text: 'Дальше комбо можно закончить приёмом «Взрыв Меток».' },
    ],
    draw(k, t) {
      k.cells(...target, 4, color, windowed(t, 0, 2.6, 0.4) * 0.8, seg(t, 0, 0.7));
      k.actor('caster', cx, cy);
      // Fire spirals fill the area for a moment.
      const storm = windowed(t, 0.7, 2.1, 0.35);
      for (let arm = 0; arm < 5; arm++) {
        stroke(
          k,
          arm % 2 ? '#ffc23d' : color,
          (ctx) => {
            for (let j = 0; j <= 24; j++) {
              const a = (arm / 5) * Math.PI * 2 + t * 4 + (j / 24) * 3;
              const r = 0.3 + (j / 24) * 3.6;
              ctx.lineTo(target[0] + Math.cos(a) * r, target[1] + Math.sin(a) * r * 0.95);
            }
          },
          { width: 0.13, alpha: storm * 0.45 },
        );
      }
      k.embers(...target, 3.6, '#ffb347', windowed(t, 0.7, 3.4, 0.6), 46);
      enemies.forEach((p, j) => {
        const at = land(j);
        k.actor('enemy', ...p, { hits: [at], mood: t > at ? 'hurt' : 'normal' });
        const path = curve(orbit(j, go), [6, j % 2 ? 8.4 : 0.6], p);
        if (t < go) {
          rune(k, ...orbit(j, t), 0.27, t * 3, seg(t, -1.6, -1.2));
        } else if (t < at) {
          const pos = (time: number) => path(seg(time, go, at, easeIn));
          k.trail(pos, t, go, 0.2, color, 0.35);
          rune(k, ...pos(t), 0.27, t * 12, 1);
        } else {
          const slam = 1 + decay(t, at, 0.25) * 1.6;
          const pulse = 0.75 + Math.sin(t * 6 + j) * 0.25;
          rune(k, ...p, 0.52 * slam, t * 1.2, pulse * (1 - seg(t, 4.4, 4.8)));
        }
        k.glow(...p, 1.5, color, decay(t, at, 0.5));
        k.burst(t - at, ...p, '#ffb347', { n: 22, speed: 4.5, seed: j + 9 });
        k.pop(t - at, ...p, '2d6', '#ffd08a', 0.5);
      });
      k.status(target[0], 7.4, 'Сопротивление огню −6', color, windowed(t, 2.4, 4.7, 0.25));
    },
  };
}

export const fireScenes: Record<string, () => SpellScene> = {
  'огненный-шар': fireball,
  'огненный-ворон-селены': moonRaven,
  'огненная-кара': fieryRetribution,
  'вихрь-из-меток-пламени-вихрь-меток': markWhirl,
};
