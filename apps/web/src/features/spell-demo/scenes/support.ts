import { DISTANCE, PALETTE, type Point } from '../kit';
import { clamp01, easeIn, easeOut, hash, lerp, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

function arcaneShield(): SpellScene {
  const color = '#b18cff';
  const ally: Point = [7.5, 4.5];
  const [x, y] = ally;
  const strike = 0.75;
  const gone = 2;
  return {
    color,
    lead: 3.4,
    length: 3.9,
    caster: [6.5, 5.5],
    range: { cells: DISTANCE.near, label: 'Близкая дистанция' },
    reaction: true,
    poster: strike + 0.05,
    camera: [
      { at: -9, x: 8.7, y: 4.8, zoom: 1.6 },
      { at: -0.95, x: 7.9, y: 4.6, zoom: 2.1 },
    ],
    shakes: [{ at: strike, power: 0.22 }],
    steps: [
      { at: -3.4, text: 'Союзник стоит на Близкой Дистанции от Заклинателя.' },
      { at: -2.2, text: 'Триггер: враг проводит Атакующее действие.' },
      { at: -1.1, text: 'Реакция: Заклинатель отвечает прямо посреди чужого хода.' },
      { at: 0.05, text: 'Вокруг цели вспыхивает контур: Уклонение (+2) от следующей Атаки.' },
      { at: strike, text: 'Удар уходит в сторону.' },
      { at: gone - 0.2, text: 'Щит держится до этой Атаки, потом гаснет.' },
    ],
    draw(k, t) {
      const approach = seg(t, -2.7, -1.5);
      const swing = seg(t, strike - 0.18, strike, easeIn);
      const recoil = seg(t, strike, strike + 0.3, easeOut);
      const raise = seg(t, -1.6, -1.2, easeOut);
      const ex = lerp(13.5, 9, approach) - swing * 0.35 + recoil * 0.85;

      k.actor('caster', 6.5, 5.5);
      k.actor('ally', x, y, { mood: t > strike + 0.4 ? 'happy' : 'normal' });
      k.actor('enemy', ex, y, { hits: [strike], tilt: recoil * 0.2 - swing * 0.2 });
      const angle = lerp(-2.2, -1.1, raise) - swing * 1.9 + recoil * 2.1;
      k.blade(ex - 0.32, y - 0.05, angle);

      // Hexagonal ward: two counter-rotating outlines with a spark on every corner.
      const on = seg(t, 0, 0.25, easeOut);
      const off = seg(t, gone - 0.2, gone + 0.2);
      const alpha = on * (1 - off);
      const bump = 1 - clamp01(Math.abs(t - strike) / 0.2);
      const r = lerp(1.6, 0.78, on) + off * 0.5;
      k.glow(x, y, 1.6 + bump, color, alpha * (0.45 + bump * 0.5));
      for (const [spin, scale] of [
        [0.7, 1],
        [-0.9, 0.86],
      ] as const) {
        k.scoped(alpha, (ctx) => {
          ctx.translate(x, y);
          ctx.rotate(t * spin);
          k.neon(color, 0.35);
          ctx.strokeStyle = scale === 1 ? '#e2d4ff' : color;
          ctx.fillStyle = `${color}22`;
          ctx.lineWidth = 0.055;
          ctx.beginPath();
          for (let j = 0; j < 6; j++) {
            const a = (j / 6) * Math.PI * 2;
            ctx.lineTo(Math.cos(a) * r * scale, Math.sin(a) * r * scale);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });
      }
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2 + t * 0.7;
        k.orb(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.05, '#e2d4ff', alpha);
      }

      k.ring(t - strike, x + 0.7, y, 1.5, '#e2d4ff', 0.45, 0.14);
      k.burst(t - strike, x + 0.75, y, '#e2d4ff', { n: 34, speed: 6, spread: 2.4, seed: 9 });
      k.pop(t - strike - 0.05, x + 2.5, y + 0.15, 'Мимо', PALETTE.ink, 0.45);
      k.burst(t - gone, x, y, color, { n: 22, speed: 2.4, seed: 2 });
      k.status(x, y - 1.35, 'Уклонение +2', '#e2d4ff', windowed(t, 0.2, gone, 0.15));
    },
  };
}

function healingWater(): SpellScene {
  const color = '#5fd0ff';
  const from: Point = [4.95, 4.45];
  const to: Point = [7.5, 4.5];
  const heals = [1, 1.45, 1.9];
  const flow = (u: number): Point => [
    lerp(from[0], to[0], u),
    lerp(from[1], to[1], u) - Math.sin(Math.PI * u) * 0.75 + Math.sin(u * 9) * 0.06,
  ];
  return {
    color,
    lead: 2.2,
    length: 4.6,
    caster: [4.5, 4.5],
    range: { cells: DISTANCE.small, label: 'Малая дистанция' },
    poster: 1.5,
    camera: [{ at: -9, x: 6, y: 4.4, zoom: 1.7 }],
    steps: [
      { at: -2.2, text: 'Раненый союзник на Малой Дистанции.' },
      { at: -1.1, text: '1 действие: в ладонях собирается светящаяся вода.' },
      { at: 0.1, text: 'Поток тянется к цели и закрывает раны.' },
      { at: heals[0], text: 'Восстанавливает 1 Здоровье за каждую 1 Волю Заклинателя.' },
      { at: heals[2] + 0.7, text: 'В примере у Заклинателя 3 Воли, значит +3 Здоровья.' },
    ],
    draw(k, t) {
      const restored = heals.filter((at) => t >= at).length;
      const active = windowed(t, 0.1, 2.3, 0.25);
      const head = seg(t, 0.1, 0.9, easeOut);
      const tail = seg(t, 1.9, 2.3, easeIn);

      k.actor('caster', 4.5, 4.5);
      k.glow(...to, 1.4, color, windowed(t, 0.8, 3.6, 0.5) * 0.6);
      k.actor('ally', ...to, { look: -1, mood: restored === 3 ? 'happy' : 'hurt' });

      // Stream body, highlight and drops running along it.
      for (const [stroke, width, wobble] of [
        [color, 0.24, 0],
        ['#d9f5ff', 0.08, 0.05],
      ] as const) {
        k.scoped(active * 0.9, (ctx) => {
          k.neon(color, 0.35);
          ctx.strokeStyle = stroke;
          ctx.lineWidth = width;
          ctx.lineCap = ctx.lineJoin = 'round';
          ctx.beginPath();
          for (let j = 0; j <= 30; j++) {
            const u = lerp(tail, head, j / 30);
            const [px, py] = flow(u);
            ctx.lineTo(px, py + Math.sin(u * 14 - t * 11) * (0.05 + wobble));
          }
          ctx.stroke();
        });
      }
      for (let j = 0; j < 14; j++) {
        const u = (hash(51, j) + t * 1.1) % 1;
        if (u < tail || u > head) continue;
        const [px, py] = flow(u);
        k.orb(px, py + (hash(52, j) - 0.5) * 0.5, 0.045, '#d9f5ff', active);
      }

      // Water film swirling around the healed ally.
      k.scoped(windowed(t, 0.9, 3.2, 0.4) * 0.8, (ctx) => {
        k.neon(color, 0.3);
        ctx.strokeStyle = '#a5e6ff';
        ctx.lineWidth = 0.06;
        ctx.lineCap = 'round';
        for (let j = 0; j < 3; j++) {
          ctx.beginPath();
          const start = t * 3 + (j / 3) * Math.PI * 2;
          ctx.ellipse(to[0], to[1] + (j - 1) * 0.22, 0.62, 0.24, 0, start, start + 1.7);
          ctx.stroke();
        }
      });
      k.embers(...to, 0.6, '#d9f5ff', windowed(t, 0.9, 3.8, 0.5), 9, true);

      k.pips(to[0], to[1] + 0.78, 5, 2 + restored, '#ff7d8f');
      k.status(to[0], to[1] + 1.25, 'Здоровье', '#ff9dab', windowed(t, -0.9, 4.4, 0.3));
      k.pips(4.5, 4.5 + 0.78, 3, 3, PALETTE.will);
      k.status(4.5, 4.5 + 1.25, 'Воля', PALETTE.will, windowed(t, -0.9, 4.4, 0.3));
      heals.forEach((at, j) => {
        k.ring(t - at, ...to, 1.05, color, 0.5);
        k.burst(t - at, ...to, '#d9f5ff', { n: 14, speed: 2.6, seed: j + 3 });
        k.pop(t - at, to[0] + (j - 1) * 0.75, to[1], '+1', '#a6f0b8', 0.55);
      });
    },
  };
}

export const supportScenes: Record<string, () => SpellScene> = {
  'щит-арканы': arcaneShield,
  'целительная-вода': healingWater,
};
