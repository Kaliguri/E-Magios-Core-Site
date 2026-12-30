import { DISTANCE, PALETTE, type Point } from '../kit';
import { clamp01, easeIn, easeOut, hash, lerp, seg, windowed } from '../timing';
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

function chainLightning(): SpellScene {
  const color = '#7fe9ff';
  const chain: Point[] = [
    [7.5, 3.5],
    [8.5, 4.5],
    [9.5, 3.5],
    [10.5, 4.5],
  ];
  const at = (j: number) => 0.2 + j * 0.45;
  const missAt = at(chain.length);
  return {
    color,
    lead: 2.2,
    length: 5,
    caster: [2.5, 4.5],
    range: { cells: DISTANCE.medium, label: 'Средняя дистанция' },
    poster: at(3) + 0.08,
    camera: [
      { at: -9, x: 8, y: 4.5, zoom: 1 },
      { at: -0.95, x: 7.6, y: 4, zoom: 1.35 },
    ],
    shakes: chain.map((_, j) => ({ at: at(j), power: 0.16 })),
    steps: [
      { at: -2.2, text: 'Первая цель должна быть на Средней Дистанции.' },
      { at: -1.1, text: '2 действия: молния бегает между ладонями.' },
      { at: at(0), text: 'Попадание: 2d6+2 урона молнией.' },
      { at: at(1), text: 'Разряд прыгает на соседа, если тот на Ближней Дистанции.' },
      { at: at(2), text: 'Всего можно выбрать до 1d6+2 существ, на каждое свой бросок.' },
      { at: missAt, text: 'Промах: цель уклонилась, и цепь обрывается.' },
      { at: missAt + 1.4, text: 'Дальше по цепочке никто не задет.' },
    ],
    draw(k, t) {
      const ready = windowed(t, -1, 0.25, 0.3);
      k.lightning([2.15, 4.95], [2.95, 4.95], color, ready, 9, 0.06);

      k.actor('caster', 2.5, 4.5);
      const dodge = seg(t, missAt - 0.05, missAt + 0.2, easeOut) - seg(t, missAt + 1, missAt + 1.6);
      chain.forEach(([x, y], j) => {
        k.actor('enemy', x, y, { hits: [at(j)], mood: t > at(j) ? 'hurt' : 'normal' });
      });
      k.actor('enemy', 11.5, 3.5 - dodge * 0.9, { tilt: dodge * 0.35 });
      k.actor('enemy', 12.5, 4.5);

      chain.forEach((point, j) => {
        const from: Point = j ? chain[j - 1] : [2.95, 4.5];
        const alpha =
          windowed(t, at(j) - 0.04, missAt + 0.5, 0.04) * (0.55 + hash(j, k.time) * 0.4);
        k.lightning(from, point, color, alpha, j + 1, j ? 0.09 : 0.12);
        const age = t - at(j);
        k.glow(...point, 1.3, color, 1 - clamp01(age / 0.5) - (age < 0 ? 1 : 0));
        k.ring(age, ...point, 0.8, color, 0.4);
        k.burst(age, ...point, color, { n: 18, speed: 4, seed: j + 2 });
        k.pop(age - 0.05, ...point, '2d6+2', '#c9f6ff', 0.42);
      });
      // The missed jump strikes the empty cell.
      k.lightning(
        [10.5, 4.5],
        [11.5, 3.95],
        color,
        windowed(t, missAt - 0.04, missAt + 0.4, 0.05),
        8,
      );
      k.burst(t - missAt, 11.5, 3.95, color, { n: 14, speed: 2.5, seed: 12 });
      k.pop(t - missAt - 0.05, 11.5, 2.7, 'Мимо', PALETTE.ink, 0.42);
    },
  };
}

function airFist(): SpellScene {
  const color = '#a9e4f2';
  const hit = 0.65;
  const crash = 1.15;
  const start = 8.5;
  const end = start + DISTANCE.small;
  const y = 4.5;
  const wall = 12;
  return {
    color,
    lead: 2.2,
    length: 4.3,
    caster: [2.5, y],
    range: { cells: DISTANCE.medium, label: 'Средняя дистанция' },
    poster: hit - 0.06,
    camera: [
      { at: -9, x: 8, y: 4.5, zoom: 1 },
      { at: -0.95, x: 7.8, y: 4.4, zoom: 1.3 },
    ],
    shakes: [
      { at: hit, power: 0.2 },
      { at: crash, power: 0.4 },
    ],
    steps: [
      { at: -2.2, text: 'Цель на Средней Дистанции, за спиной у неё стена.' },
      { at: -1.1, text: '1 действие: ветер сжимается в кулак.' },
      { at: 0.1, text: 'Кулак летит в цель.' },
      { at: hit, text: 'Попадание: 1d6 дробящего урона и отброс на Малую Дистанцию.' },
      { at: crash, text: 'Цель врезалась в препятствие: ещё 2d6 дробящего урона.' },
    ],
    draw(k, t) {
      const x = lerp(
        start,
        end,
        seg(t, hit, crash, (u) => u * u),
      );
      const broken = t > crash;

      for (let row = 2; row <= 6; row++) {
        const jolt = broken && row === 4 ? 0.1 * (1 - clamp01((t - crash) / 0.3)) : 0;
        k.scoped(1, (ctx) => {
          ctx.fillStyle = '#5d554e';
          ctx.strokeStyle = '#8c8177';
          ctx.lineWidth = 0.04;
          ctx.beginPath();
          ctx.roundRect(wall + 0.06 + jolt, row + 0.04, 0.88, 0.92, 0.08);
          ctx.fill();
          ctx.stroke();
        });
      }
      if (broken) {
        k.scoped(1, (ctx) => {
          ctx.strokeStyle = PALETTE.dark;
          ctx.lineWidth = 0.05;
          ctx.beginPath();
          for (let j = 0; j < 5; j++) {
            const a = (j - 2) * 0.55;
            ctx.moveTo(wall + 0.08, y);
            ctx.lineTo(wall + 0.08 + Math.cos(a) * 0.4, y + Math.sin(a) * 0.45);
            ctx.lineTo(wall + 0.08 + Math.cos(a + 0.2) * 0.75, y + Math.sin(a + 0.2) * 0.95);
          }
          ctx.stroke();
        });
      }

      k.actor('caster', 2.5, y);
      k.trail(
        (past) => [
          lerp(
            start,
            end,
            seg(past, hit, crash, (u) => u * u),
          ),
          y,
        ],
        t,
        hit,
        0.3,
        PALETTE.enemy,
      );
      k.actor('enemy', x, y, {
        hits: [hit, crash],
        mood: t > hit ? 'hurt' : 'normal',
        tilt: t > hit ? 0.25 : 0,
      });

      // Wind streaks along the way, then the fist itself.
      const fly = seg(t, 0, hit, easeIn);
      const fx = lerp(3.2, start - 0.55, fly);
      const fade = 1 - clamp01((t - hit) / 0.35);
      k.scoped(windowed(t, 0, hit + 0.5, 0.2) * 0.7, (ctx) => {
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineWidth = 0.05;
        for (let j = 0; j < 9; j++) {
          const sy = y + (hash(31, j) - 0.5) * 1.5;
          const len = 0.6 + hash(32, j) * 1.8;
          const sx = Math.max(3, fx - 0.5 - hash(33, j) * 1.6);
          ctx.beginPath();
          ctx.moveTo(Math.max(3, sx - len * fly), sy);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
      });
      k.glow(fx, y, 1.5, color, seg(t, -0.7, 0) * fade * 0.8);
      k.scoped(seg(t, -0.7, 0) * fade * 0.92, (ctx) => {
        ctx.translate(fx, y);
        const s = 0.6 + seg(t, -0.7, hit) * 0.7;
        ctx.scale(s, s);
        k.neon(color, 0.35);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(-0.42, -0.4, 0.62, 0.8, 0.2);
        for (let j = 0; j < 4; j++) ctx.roundRect(0.02, -0.41 + j * 0.205, 0.36, 0.19, 0.09);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#3d6b78';
        ctx.lineWidth = 0.035;
        ctx.beginPath();
        for (let j = 1; j < 4; j++) {
          ctx.moveTo(0.06, -0.41 + j * 0.205);
          ctx.lineTo(0.34, -0.41 + j * 0.205);
        }
        ctx.stroke();
      });

      k.ring(t - hit, start, y, 1.4, color, 0.5, 0.16);
      k.burst(t - hit, start, y, color, { n: 26, speed: 5, dir: 0, spread: 2, seed: 3 });
      k.pop(t - hit, start, y, '1d6', color, 0.55);
      k.measure(start, end, y + 1.1, 'Малая дистанция', color, windowed(t, hit, crash + 1.6, 0.2));
      k.ring(t - crash, wall, y, 1.6, '#d8cfc4', 0.5, 0.18);
      k.burst(t - crash, wall, y, '#b5a89a', {
        n: 40,
        speed: 5,
        life: 1,
        size: 0.15,
        gravity: 2,
        dir: Math.PI,
        spread: 3,
        seed: 6,
      });
      k.pop(t - crash, end, y - 0.2, '+2d6', '#ffd08a', 0.75);
    },
  };
}

export const attackScenes: Record<string, () => SpellScene> = {
  'огненный-шар': fireball,
  'цепь-молний': chainLightning,
  'воздушный-кулак': airFist,
};
