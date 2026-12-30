import { DISTANCE, PALETTE, type Point } from '../kit';
import { RANGE, fixed, mix, curve, stroke, fill, arrow, slash, rock } from '../props';
import { clamp01, lerp, easeIn, easeOut, seg, windowed, hash, phase } from '../timing';
import type { SpellScene } from '../types';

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

function eyeOfStorm(): SpellScene {
  const color = '#a9e4f2';
  const [cx, cy]: Point = [8, 4.5].map((v) => Math.floor(v) + 0.5) as Point;
  const hit = 0.75;
  const enemies: [Point, Point][] = [
    [
      [5.5, 4.5],
      [7.5, 4.5],
    ],
    [
      [10.5, 2.5],
      [9.5, 3.5],
    ],
    [
      [9.5, 6.5],
      [8.5, 5.5],
    ],
  ];
  return {
    color,
    lead: 1.7,
    length: 4.4,
    caster: [cx, cy],
    camera: fixed(cx, 4.3, 1.33),
    poster: 1,
    shakes: [{ at: hit, power: 0.3 }],
    steps: [
      { at: -1.7, text: 'Заклинатель сам становится центром бури.' },
      { at: -1.1, text: '2 действия: воздух закручивается в спираль.' },
      { at: 0, text: 'Глаз Бури накрывает Малую Область вокруг него.' },
      { at: hit, text: 'Попадание: 2d4 режущего урона всем выбранным существам.' },
      { at: hit + 0.35, text: 'Наложение: их стягивает к Заклинателю на Ближнюю Дистанцию.' },
    ],
    draw(k, t) {
      const power = windowed(t, -0.5, 3.2, 0.6);
      k.cells(cx, cy, 3, color, windowed(t, -0.3, 2.8, 0.4) * 0.8, seg(t, -0.3, 0.4));

      // Spiral arms tighten towards the centre.
      for (let arm = 0; arm < 7; arm++) {
        stroke(
          k,
          arm % 2 ? color : '#ffffff',
          (ctx) => {
            for (let j = 0; j <= 22; j++) {
              const u = j / 22;
              const a = (arm / 7) * Math.PI * 2 - t * 5.5 + u * 2.6;
              const r = 0.6 + u * 2.7;
              ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
            }
          },
          { width: arm % 2 ? 0.09 : 0.035, alpha: power * 0.4, glow: 0 },
        );
      }
      for (let j = 0; j < 20; j++) {
        const u = phase(t * 0.7 + hash(91, j));
        const r = lerp(3.3, 0.7, u);
        const a = hash(92, j) * 7 - t * 4 - u * 3;
        rock(k, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.06 + hash(93, j) * 0.1, j, {
          angle: t * 6 + j,
          alpha: power * Math.sin(Math.PI * u),
          color: '#7b7f7a',
        });
      }
      k.glow(cx, cy, 2.6, color, power * 0.25);

      k.actor('caster', cx, cy);
      enemies.forEach(([from, to], j) => {
        const u = seg(t, hit + 0.3, hit + 1);
        // They are dragged along an arc, not in a straight line.
        const [x, y] = mix(from, to, u);
        const swirl = Math.sin(Math.PI * u) * 0.5;
        const a = Math.atan2(to[1] - from[1], to[0] - from[0]) + Math.PI / 2;
        k.actor('enemy', x + Math.cos(a) * swirl, y + Math.sin(a) * swirl, {
          hits: [hit],
          mood: t > hit ? 'hurt' : 'normal',
          tilt: u * Math.PI * 2,
        });
        slash(k, t - hit, ...from, 0.65, j * 2, '#e6fbff');
        slash(k, t - hit - 0.08, ...from, 0.6, j * 2 + 2, color);
        k.pop(t - hit, ...from, '2d4', '#d9f6fd', 0.5);
      });
    },
  };
}

function serpentDive(): SpellScene {
  const color = '#8fe3d8';
  const ground = 6;
  const sky = 2.7;
  const x0 = 6.5;
  const [tx, ty]: Point = [7.5, ground];
  const dive = 0.15;
  const hit = 0.45;
  const place = (t: number): Point => {
    if (t < dive) return [x0, lerp(ground, sky, seg(t, -2.7, -1.6, easeOut))];
    const u = seg(t, dive, hit, easeIn);
    return [lerp(x0, tx - 0.55, u) - Math.sin(Math.PI * u) * 0.5, lerp(sky, ty - 0.35, u)];
  };
  return {
    color,
    lead: 3.2,
    length: 3.8,
    caster: [x0, sky],
    camera: fixed(7.3, 4.5, 1.65),
    poster: 0.36,
    shakes: [{ at: hit, power: 0.45 }],
    steps: [
      {
        at: -3.2,
        text: 'Сначала приём «Подъём Змея»: ветер поднимает Заклинателя на Малую Дистанцию.',
      },
      { at: -1.1, text: 'Пикирующий Удар: 1 действие.' },
      { at: dive, text: 'Заклинатель падает на цель под собой.' },
      { at: hit, text: 'Попадание: 1d8 дробящего урона за каждый Уровень Расстояния до цели.' },
      { at: 1.6, text: 'Наложение (+1): цель Сбита с ног.' },
    ],
    draw(k, t) {
      const [x, y] = place(t);
      const height = clamp01((ground - y) / (ground - sky));
      stroke(
        k,
        '#ffffff',
        (ctx) => {
          ctx.moveTo(1, ground + 0.5);
          ctx.lineTo(15, ground + 0.5);
        },
        { width: 0.03, alpha: 0.25, glow: 0 },
      );
      fill(
        k,
        '#000000',
        (ctx) => ctx.ellipse(x, ground + 0.45, 0.35 - height * 0.12, 0.1, 0, 0, 7),
        {
          alpha: 0.4,
        },
      );
      const airborne = windowed(t, -1.6, dive + 0.05, 0.25);
      stroke(
        k,
        color,
        (ctx) => {
          ctx.moveTo(x0 - 1, ground + 0.4);
          ctx.lineTo(x0 - 1, sky);
          ctx.moveTo(x0 - 1.12, sky);
          ctx.lineTo(x0 - 0.88, sky);
        },
        { width: 0.04, alpha: airborne * (1 - seg(t, -1.2, -1)), glow: 0, dash: [0.14, 0.1] },
      );
      k.text(x0 - 1.1, (ground + sky) / 2, 'Малая', 0.28, color, {
        alpha: airborne * (1 - seg(t, -1.2, -1)),
        outline: PALETTE.dark,
      });

      const down = seg(t, hit, hit + 0.25);
      k.actor('enemy', tx + down * 0.35, ty + down * 0.12, {
        hits: [hit],
        mood: t > hit ? 'hurt' : 'normal',
        tilt: down * 1.45,
      });

      // The wind serpent coils up around the caster and follows the dive.
      const body = (u: number): Point => {
        const past = t - u * 0.55;
        const [px, py] = place(Math.max(-2.7, past));
        const w = Math.sin(u * 9 - t * 10) * (0.45 + u * 0.35);
        return t < dive ? [px + w, py + u * 1.7 * height] : [px + w * 0.7, py - u * 0.6];
      };
      const life = windowed(t, -2.6, hit + 0.5, 0.35);
      for (const [tint, width] of [
        [color, 0.3],
        ['#eafffb', 0.1],
      ] as const) {
        for (let j = 0; j < 22; j++) {
          stroke(
            k,
            tint,
            (ctx) => {
              ctx.moveTo(...body(j / 22));
              ctx.lineTo(...body((j + 1) / 22));
            },
            { width: width * (1 - j / 26), alpha: life * 0.75 * (1 - j / 24), glow: 0 },
          );
        }
      }
      k.glow(x, y, 1.3, color, life * 0.6);
      k.actor('caster', x, y, { tilt: t > dive && t < hit ? 0.5 : 0 });

      k.ring(t - hit, tx, ty + 0.3, 2.2, color, 0.6, 0.22);
      k.ring(t - hit - 0.08, tx, ty + 0.3, 1.4, '#ffffff', 0.45);
      k.burst(t - hit, tx, ty + 0.4, '#d9fff8', {
        n: 46,
        speed: 7,
        life: 0.9,
        size: 0.12,
        gravity: 2.5,
        dir: -Math.PI / 2,
        spread: 2.6,
      });
      k.pop(t - hit, tx + 0.6, ty - 0.2, '1d8 × N', '#d9fff8', 0.7);
      k.status(tx + 0.4, ty - 1, 'Сбитый с ног', color, windowed(t, 1.7, 3.6, 0.2));
    },
  };
}

function deflectProjectile(): SpellScene {
  const color = '#bfeefa';
  const [ax, ay]: Point = [7.5, 4.5];
  const turn = 0.5;
  // The arrow crawls while the name card is up, then the wind takes it away.
  const flight = (t: number): Point => {
    if (t < -1.1)
      return [
        lerp(
          12.6,
          11.2,
          seg(t, -1.6, -1.1, (u) => u),
        ),
        ay,
      ];
    if (t < 0) return [lerp(11.2, 10.6, t + 1 > 0 ? clamp01((t + 1.1) / 1.1) : 0), ay];
    if (t < turn) return [lerp(10.6, 8.6, t / turn), ay];
    const u = (t - turn) / 0.7;
    return curve([8.6, ay], [6.9, 4.2], [6.4, -1.5])(u);
  };
  return {
    color,
    lead: 3,
    length: 3.6,
    caster: [6.5, 5.5],
    range: RANGE.near,
    reaction: true,
    camera: fixed(9.2, 4.3, 1.55),
    poster: 0.72,
    steps: [
      { at: -3, text: 'Союзник рядом, на Близкой Дистанции.' },
      { at: -1.7, text: 'Триггер: по нему выпускают Снаряд.' },
      { at: -1.1, text: 'Реакция и 1 Воля.' },
      { at: 0.1, text: 'Ветер подхватывает снаряд: Уклонение (+5) от этой атаки.' },
      { at: 1.2, text: 'Стрела уходит в сторону.' },
    ],
    draw(k, t) {
      const gust = windowed(t, 0, 1.6, 0.3);
      k.actor('caster', 6.5, 5.5);
      k.actor('ally', ax, ay, { mood: t > 1.1 ? 'happy' : 'normal' });
      k.actor('enemy', 13.3, ay);
      // Bow.
      stroke(k, PALETTE.ink, (ctx) => ctx.arc(13.1, ay, 0.5, 2.2, 4.1), { width: 0.06 });

      for (let j = 0; j < 9; j++) {
        const r = 0.65 + j * 0.13;
        const a = t * (7 - j * 0.35) + j * 1.9;
        stroke(k, j % 3 ? color : '#ffffff', (ctx) => ctx.arc(ax, ay, r, a, a + 1.5), {
          width: 0.05,
          alpha: gust * 0.7,
        });
      }
      k.glow(ax, ay, 2, color, gust * 0.35);
      // Updraft that carries the arrow off.
      for (let j = 0; j < 7; j++) {
        const u = phase(t * 1.7 + j / 7);
        const lane = curve([9.2 + j * 0.06, ay], [7.2 + j * 0.05, 4.1], [6.5 + j * 0.12, 0]);
        stroke(
          k,
          color,
          (ctx) => {
            for (let s = 0; s <= 6; s++) ctx.lineTo(...lane(clamp01(u + s * 0.03)));
          },
          { width: 0.05, alpha: windowed(t, 0.35, 1.5, 0.2) * Math.sin(Math.PI * u) },
        );
      }
      if (t > -1.6 && t < turn + 0.7) {
        const [x, y] = flight(t);
        const [nx, ny] = flight(t + 0.02);
        if (t > turn) k.trail(flight, t, turn, 0.1, color, 0.25);
        arrow(k, x, y, Math.atan2(ny - y, nx - x));
      }
      k.burst(t - turn, 8.5, ay, '#ffffff', { n: 18, speed: 4, seed: 6 });
      k.status(ax + 0.2, ay + 1.4, 'Уклонение +5', color, windowed(t, 0.15, 3, 0.2));
      k.pop(t - 0.95, ax + 0.9, ay, 'Мимо', PALETTE.ink, 0.5);
    },
  };
}

export const airScenes: Record<string, () => SpellScene> = {
  'воздушный-кулак': airFist,
  'глаз-бури': eyeOfStorm,
  'удар-парящего-змея-пикирующий-удар-парящего-змея': serpentDive,
  'перенаправление-снаряда': deflectProjectile,
};
