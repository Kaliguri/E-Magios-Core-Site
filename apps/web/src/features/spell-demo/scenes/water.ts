import { DISTANCE, PALETTE, type Point } from '../kit';
import {
  RANGE,
  zoomIn,
  fixed,
  mix,
  decay,
  stroke,
  fill,
  tether,
  dart,
  needle,
  brick,
} from '../props';
import { clamp01, lerp, easeIn, easeOut, seg, windowed, hash, phase } from '../timing';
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

function wave(): SpellScene {
  const color = '#4f9bff';
  const second = 2.2;
  const slam = second + 0.45;
  const wall = 9;
  return {
    color,
    lead: 2.2,
    length: 5,
    caster: [2.5, 4.5],
    range: RANGE.near,
    camera: fixed(6, 4.4, 1.6),
    poster: 0.7,
    shakes: [{ at: slam, power: 0.35 }],
    steps: [
      { at: -2.2, text: 'Волна поднимается прямо перед Заклинателем.' },
      { at: -1.1, text: '1 действие, дальше Концентрация.' },
      { at: 0.1, text: 'Волна проходит Малую Дистанцию и при Наложении уносит существ с собой.' },
      {
        at: second - 0.4,
        text: 'Следующий ход: действие Концентрации снова двигает Волну, теперь в стену.',
      },
      { at: slam, text: 'Удар о стену: 2d6 дробящего урона, Волна и цель остаются на месте.' },
    ],
    draw(k, t) {
      const rise = seg(t, -0.6, 0.1, easeOut);
      const move = seg(t, 0.15, 1.15) * 3;
      const push = Math.sin(Math.PI * clamp01((t - second) / 0.9));
      const x = 3.6 + move + push * 0.7;
      const fade = 1 - seg(t, 4.2, 4.8);

      for (let row = 2; row <= 6; row++)
        brick(k, wall, row, t > slam ? decay(t, slam, 0.3) * 0.1 : 0);
      k.actor('caster', 2.5, 4.5);
      const ex = 4.5 + move + push;
      k.actor('enemy', ex, 4.5, {
        hits: [slam],
        mood: t > slam ? 'hurt' : 'normal',
        tilt: Math.sin(t * 9) * 0.2 * windowed(t, 0.2, 1.3, 0.2),
      });
      tether(k, [2.9, 4.3], [x - 0.6, 4.2], color, windowed(t, 0.4, 4.6) * fade);

      // Crest: a tall curl with foam along the leading edge.
      k.glow(x, 4.5, 2.2, color, rise * fade * 0.4);
      const edge = (u: number): Point => {
        const bulge = Math.sin(Math.PI * u) * 0.55;
        return [x + bulge + Math.sin(u * 14 + t * 9) * 0.05, 4.5 + (u - 0.5) * 3.2 * rise];
      };
      k.scoped(rise * fade * 0.85, (ctx) => {
        k.neon(color, 0.35);
        const g = ctx.createLinearGradient(x - 1, 0, x + 0.6, 0);
        g.addColorStop(0, `${color}00`);
        g.addColorStop(0.6, `${color}b0`);
        g.addColorStop(1, '#a8d2ff');
        ctx.fillStyle = g;
        ctx.beginPath();
        for (let j = 0; j <= 24; j++) ctx.lineTo(...edge(j / 24));
        ctx.lineTo(x - 1.1, 4.5 + 1.2 * rise);
        ctx.lineTo(x - 1.1, 4.5 - 1.2 * rise);
        ctx.closePath();
        ctx.fill();
      });
      stroke(
        k,
        '#e8f4ff',
        (ctx) => {
          for (let j = 0; j <= 24; j++) ctx.lineTo(...edge(j / 24));
        },
        { width: 0.12, alpha: rise * fade },
      );
      for (let j = 0; j < 26; j++) {
        const u = hash(71, j);
        const v = phase(t * 1.6 + hash(72, j));
        const [px, py] = edge(u);
        fill(k, '#e8f4ff', (ctx) => ctx.arc(px + v * 0.35, py - v * 0.4, 0.05 * (1 - v), 0, 7), {
          alpha: rise * fade * (1 - v),
        });
      }
      k.burst(t - slam, wall, 4.5, '#a8d2ff', {
        n: 50,
        speed: 6,
        life: 0.9,
        size: 0.13,
        gravity: 2,
        dir: Math.PI,
        spread: 3,
      });
      k.ring(t - slam, wall, 4.5, 1.5, '#d6ecff', 0.45);
      k.pop(t - slam, 8, 4.4, '2d6', '#d6ecff', 0.7);
    },
  };
}

function waterNeedles(): SpellScene {
  const color = '#6fc3ff';
  const [cx, cy]: Point = [2.5, 4.5];
  const turns = [0.1, 1, 1.9];
  const surge = 3.1;
  const enemies: Point[] = [
    [8.5, 3.5],
    [9.5, 5.5],
  ];
  const home = (j: number, t: number): Point => {
    const side = j % 2 ? 1 : -1;
    const row = Math.floor(j / 2);
    return [cx - 0.35 + row * 0.12, cy + side * (0.65 + row * 0.38) + Math.sin(t * 2.5 + j) * 0.05];
  };
  const hit = (j: number) => surge + 0.08 * j + 0.32;
  return {
    color,
    lead: 2.2,
    length: 5.8,
    caster: [cx, cy],
    range: RANGE.medium,
    camera: zoomIn(6.2, 4.4, 1.4),
    poster: 3.3,
    shakes: [{ at: surge + 0.4, power: 0.12 }],
    steps: [
      { at: -2.2, text: 'Иглы копятся рядом, а бьют на Среднюю Дистанцию.' },
      { at: -1.1, text: '2 действия, дальше Концентрация за 1 действие.' },
      { at: turns[0], text: 'Каждый ход из воздуха стягиваются 2 водяные иглы.' },
      { at: turns[2], text: 'Больше 6 игл хранить нельзя.' },
      {
        at: surge - 0.1,
        text: 'Всплеск! Все иглы срываются разом, каждая наносит 1d4+1 колющего урона.',
      },
    ],
    draw(k, t) {
      k.actor('caster', cx, cy);
      enemies.forEach((p, e) => {
        const hits = [0, 1, 2, 3, 4, 5].filter((j) => j % 2 === e).map(hit);
        k.actor('enemy', ...p, { hits, mood: t > hits[0] ? 'hurt' : 'normal' });
      });
      turns.forEach((at, j) => {
        k.text(cx, cy - 1.95, `Ход ${j + 1}`, 0.32, '#d6ecff', {
          alpha: windowed(t, at, (turns[j + 1] ?? surge) - 0.02, 0.1),
          outline: PALETTE.dark,
        });
      });
      k.text(cx + 0.4, cy - 1.95, 'Всплеск!', 0.42, color, {
        alpha: windowed(t, surge - 0.1, surge + 1, 0.12),
        outline: PALETTE.dark,
      });
      for (let j = 0; j < 6; j++) {
        const born = turns[Math.floor(j / 2)];
        const [x, y] = home(j, t);
        const goal = enemies[j % 2];
        // Droplets converge, then the needle hangs ready.
        const u = clamp01((t - born) / 0.5);
        if (u > 0 && u < 1) {
          for (let d = 0; d < 8; d++) {
            const a = hash(80 + j, d) * 7;
            const r = (1 - u) * 1.1;
            fill(k, color, (ctx) => ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.05, 0, 7), {
              alpha: u,
            });
          }
        }
        const launch = surge + 0.08 * j;
        if (t < launch) {
          const show = seg(t, born + 0.3, born + 0.55, easeOut);
          k.glow(x, y, 0.5, color, show * 0.5);
          needle(k, x, y, Math.atan2(goal[1] - y, goal[0] - x) * show, 0.62 * show, color, show);
        }
        dart(k, (v) => mix(home(j, launch), goal, v * v), t, launch, hit(j), color, 0.62);
        k.burst(t - hit(j), ...goal, '#d6ecff', { n: 14, speed: 4, spread: 2.5, seed: j + 3 });
        if (j < 2) k.pop(t - hit(j), ...goal, '1d4+1 × 3', '#d6ecff', 0.45);
      }
    },
  };
}

export const waterScenes: Record<string, () => SpellScene> = {
  'водяная-клетка': waterCage,
  волна: wave,
  'водяные-иглы': waterNeedles,
  'целительная-вода': healingWater,
};
