import { DISTANCE, PALETTE, type Point } from '../kit';
import { RANGE, zoomIn, mix, curve, stroke, fill, tether } from '../props';
import { clamp01, lerp, easeIn, easeOut, seg, windowed, hash } from '../timing';
import type { SpellScene } from '../types';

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

function thornCage(): SpellScene {
  const color = '#7ddc5a';
  const [x, y]: Point = [8.5, 4.5];
  const shut = 0.7;
  const ticks = [2.6, 3.8];
  const vines = Array.from({ length: 9 }, (_, j) => {
    const a = (j / 9) * Math.PI * 2;
    return {
      path: curve(
        [x + Math.cos(a) * 1.15, y + 0.5 + Math.sin(a) * 0.45],
        [x + Math.cos(a + 0.5) * 1.5, y - 0.5 + Math.sin(a) * 0.3],
        [x + Math.cos(a + 2.4) * 0.45, y - 1 + Math.sin(a + 2.4) * 0.25],
      ),
      front: Math.sin(a) > 0,
      j,
    };
  });
  return {
    color,
    lead: 2.2,
    length: 5.4,
    caster: [2.5, 4.5],
    range: RANGE.medium,
    camera: [...zoomIn(6.2, 4.5, 1.4), { at: 0.9, x: 6.7, y: 4.4, zoom: 1.6 }],
    poster: 1.1,
    shakes: [{ at: shut, power: 0.15 }],
    steps: [
      { at: -2.2, text: 'Одна цель на Средней Дистанции.' },
      { at: -1.1, text: '2 действия, дальше Концентрация за 2 действия.' },
      { at: 0, text: 'Из земли рвутся тернистые побеги.' },
      { at: shut, text: 'Попадание: 2d4 колющего урона, Наложение: цель Обездвижена.' },
      {
        at: ticks[0] - 0.3,
        text: 'Терновник сжимается: 1d4 колющего урона в конце каждого хода цели.',
      },
    ],
    draw(k, t) {
      const squeeze = 1 - 0.1 * ticks.reduce((n, at) => n + seg(t, at - 0.2, at), 0);
      k.actor('caster', 2.5, 4.5);
      tether(k, [3, 4.3], [x - 1.2, y], color, windowed(t, 0.8, 5.1));
      const draw = (front: boolean) =>
        k.scoped(1, (ctx) => {
          ctx.translate(x, y);
          ctx.scale(squeeze, 1 - (1 - squeeze) * 0.5);
          ctx.translate(-x, -y);
          for (const v of vines) {
            if (v.front !== front) continue;
            const grown = seg(t, v.j * 0.03, shut, easeOut);
            const n = Math.round(grown * 20);
            if (n < 1) continue;
            for (const [tint, w] of [
              ['#2f5a28', 0.17],
              [color, 0.07],
            ] as const) {
              stroke(
                k,
                tint,
                (c) => {
                  for (let s = 0; s <= n; s++) c.lineTo(...v.path(s / 20));
                },
                { width: w, glow: tint === color ? 0.2 : 0 },
              );
            }
            for (let s = 2; s < n; s += 3) {
              const [px, py] = v.path(s / 20);
              const [qx, qy] = v.path((s + 1) / 20);
              const a = Math.atan2(qy - py, qx - px) + (s % 2 ? 1.2 : -1.2);
              stroke(
                k,
                '#d6f7b0',
                (c) => {
                  c.moveTo(px, py);
                  c.lineTo(px + Math.cos(a) * 0.17, py + Math.sin(a) * 0.17);
                },
                { width: 0.04, glow: 0 },
              );
            }
          }
        });
      draw(false);
      k.actor('enemy', x, y, { hits: [shut, ...ticks], mood: t > 0.5 ? 'hurt' : 'normal' });
      draw(true);
      k.burst(t, x, y + 0.6, '#8b6b45', { n: 30, speed: 3, gravity: 3, spread: 6 });
      // Leaves shaken off when the cage closes.
      k.burst(t - shut, x, y - 0.5, color, {
        n: 26,
        speed: 3,
        life: 1.2,
        gravity: 1,
        size: 0.13,
        seed: 7,
      });
      k.pop(t - shut, x, y - 0.6, '2d4', '#d6f7b0', 0.6);
      ticks.forEach((at) => k.pop(t - at, x, y - 0.6, '1d4', '#d6f7b0', 0.5));
      k.status(x, y + 1.5, 'Обездвиженность', color, windowed(t, shut + 0.15, 5.1, 0.2));
    },
  };
}

function frogTongue(): SpellScene {
  const color = '#ff86ac';
  const y = 4.5;
  const from = 8.5;
  const grab = 0.3;
  const pull = 0.75;
  const slam = 1.25;
  return {
    color,
    lead: 2.2,
    length: 3.9,
    caster: [2.5, y],
    range: RANGE.medium,
    camera: zoomIn(5.8, 4.2, 1.55),
    poster: 0.5,
    shakes: [{ at: slam, power: 0.4 }],
    steps: [
      { at: -2.2, text: 'Одна цель на Средней Дистанции.' },
      { at: -1.1, text: '2 действия. Магия Природы не обещала быть изящной.' },
      { at: 0.05, text: 'Язык Заклинателя выстреливает и цепляет цель.' },
      { at: pull, text: 'Наложение: рывок притягивает её на Ближнюю Дистанцию.' },
      { at: slam, text: 'Удар о землю: 2d4 дробящего урона.' },
    ],
    draw(k, t) {
      const u = seg(t, pull, slam, easeIn);
      const ex = lerp(from, 3.75, u);
      const ey = y - Math.sin(Math.PI * u) * 1.7;
      const out = seg(t, 0, grab, easeOut);
      const back = seg(t, slam, slam + 0.25);
      const strain = t > grab && t < pull ? Math.sin(t * 60) * 0.05 : 0;
      const tip: Point = [
        lerp(lerp(2.9, ex - 0.2, out), 2.9, back) + strain,
        lerp(lerp(y + 0.1, ey, out), y + 0.1, back),
      ];
      k.actor('caster', 2.5, y, { mood: t > 0 && t < slam + 0.25 ? 'closed' : 'normal' });
      k.actor('enemy', ex + strain, ey, {
        hits: [grab, slam],
        mood: t > grab ? 'hurt' : 'normal',
        tilt: u * Math.PI * 2 + seg(t, slam, slam + 0.1) * 0.5,
      });
      const mouth = seg(t, -0.5, -0.1) * (1 - seg(t, slam + 0.25, slam + 0.4));
      fill(k, '#7a2440', (ctx) => ctx.ellipse(2.72, y + 0.12, 0.13 * mouth, 0.11 * mouth, 0, 0, 7));
      if (out > 0 && back < 1) {
        const sag = t > grab && t < pull ? 0.25 : 0.05;
        const lane = curve([2.75, y + 0.12], [(2.75 + tip[0]) / 2, (y + tip[1]) / 2 + sag], tip);
        for (const [tint, w] of [
          [color, 0.24],
          ['#ffd0e0', 0.07],
        ] as const) {
          stroke(
            k,
            tint,
            (ctx) => {
              for (let j = 0; j <= 20; j++) {
                const [px, py] = lane(j / 20);
                ctx.lineTo(px, py + Math.sin(j * 0.9 - t * 25) * 0.05 * (1 - out * 0.6));
              }
            },
            { width: w },
          );
        }
        k.orb(...tip, 0.2, color);
        // The sticky end wraps around the target.
        if (t > grab) {
          stroke(k, color, (ctx) => ctx.ellipse(ex, ey, 0.44, 0.18, 0.3, 0, 7), { width: 0.13 });
        }
      }
      k.burst(t - grab, from, y, color, { n: 18, speed: 3.5, seed: 4 });
      k.ring(t - grab, from, y, 0.9, color, 0.35);
      k.ring(t - slam, 3.75, y + 0.3, 1.7, '#ffd0e0', 0.5, 0.18);
      k.burst(t - slam, 3.75, y + 0.4, '#b89a70', {
        n: 34,
        speed: 5,
        gravity: 3,
        dir: -Math.PI / 2,
        spread: 3,
      });
      k.pop(t - slam, 3.9, y - 0.1, '2d4', '#ffd0e0', 0.7);
    },
  };
}

function insectSwarm(): SpellScene {
  const color = '#d3e34f';
  const [x, y]: Point = [8.5, 4.5];
  const bites = [0.9, 1.15, 1.4, 1.65];
  const gone = 2.3;
  const bug = (j: number, t: number): Point => {
    const arrive = 0.05 + hash(131, j) * 0.55;
    const a0 = hash(132, j) * Math.PI * 2;
    const r = 0.35 + hash(133, j) * 0.65;
    const spin = t * (3 + hash(134, j) * 4) * (j % 2 ? 1 : -1);
    const near: Point = [
      x + Math.cos(a0 + spin) * r + Math.sin(t * 17 + j) * 0.09,
      y + Math.sin(a0 + spin * 1.2) * r * 0.85 + Math.cos(t * 19 + j) * 0.09,
    ];
    const far: Point = [x + Math.cos(a0) * 6, y + Math.sin(a0) * 4.5];
    const u =
      seg(t, arrive, arrive + 0.5, easeOut) - seg(t, gone + hash(135, j) * 0.3, gone + 1.1, easeIn);
    return mix(far, near, u);
  };
  return {
    color,
    lead: 2.2,
    length: 3.7,
    caster: [2.5, 4.5],
    range: RANGE.medium,
    camera: [...zoomIn(6.2, 4.5, 1.4), { at: 0.2, x: 6.9, y: 4.4, zoom: 1.6 }],
    poster: 1.5,
    steps: [
      { at: -2.2, text: 'Одна цель на Средней Дистанции.' },
      { at: -1.1, text: '1 действие.' },
      { at: 0, text: 'Со всех сторон слетаются жужжащие насекомые.' },
      { at: bites[0], text: 'Попадание: ядовитые укусы наносят 1d6 урона ядом.' },
      { at: gone, text: 'Рой так же быстро рассеивается.' },
    ],
    draw(k, t) {
      const stung = seg(t, bites[0], bites[3]);
      const panic = windowed(t, bites[0], gone, 0.2);
      k.actor('caster', 2.5, 4.5);
      const ex = x + Math.sin(t * 23) * 0.08 * panic;
      const mood = t > 0.7 ? 'hurt' : 'normal';
      k.actor('enemy', ex, y, { hits: bites, mood, tilt: Math.sin(t * 11) * 0.2 * panic });
      k.actor('enemy', ex, y, { color: '#b9c25a', alpha: stung * 0.5, mood: 'hurt' });
      const shown = windowed(t, 0.05, gone + 1.1, 0.2);
      for (let j = 0; j < 60; j++) {
        const [px, py] = bug(j, t);
        const [qx, qy] = bug(j, t - 0.03);
        k.scoped(shown, (ctx) => {
          ctx.translate(px, py);
          ctx.rotate(Math.atan2(py - qy, px - qx));
          ctx.fillStyle = '#ffffff70';
          const wing = 0.09 * Math.abs(Math.sin(t * 60 + j));
          ctx.beginPath();
          ctx.ellipse(-0.02, 0, 0.035, 0.03 + wing, 0, 0, 7);
          ctx.fill();
          ctx.fillStyle = j % 3 ? color : '#6d7a22';
          ctx.beginPath();
          ctx.ellipse(0, 0, 0.07, 0.035, 0, 0, 7);
          ctx.fill();
        });
      }
      k.glow(x, y, 1.6, color, shown * 0.25);
      bites.forEach((at, j) => {
        k.burst(t - at, x + (hash(j, 1) - 0.5) * 0.6, y + (hash(j, 2) - 0.5) * 0.6, '#f2ffa0', {
          n: 8,
          speed: 2,
          seed: j,
        });
      });
      k.pop(t - bites[1], x, y - 0.4, '1d6', '#f2ffa0', 0.65);
      k.bubble(x, y - 0.4, 'Кыш! Кыш!', PALETTE.enemy, windowed(t, 2.7, 3.5, 0.12));
    },
  };
}

export const natureScenes: Record<string, () => SpellScene> = {
  'цепь-молний': chainLightning,
  'терновая-клетка': thornCage,
  'язык-лягушки': frogTongue,
  'рой-насекомых': insectSwarm,
};
