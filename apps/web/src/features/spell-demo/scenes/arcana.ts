import { DISTANCE, PALETTE, type Point } from '../kit';
import {
  RANGE,
  zoomIn,
  fixed,
  mix,
  curve,
  decay,
  stroke,
  fill,
  dart,
  needle,
  chain,
} from '../props';
import { clamp01, lerp, easeIn, easeOut, seg, windowed } from '../timing';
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

function arcaneVolley(): SpellScene {
  const color = '#b18cff';
  const [cx, cy]: Point = [2.5, 4.5];
  const enemies: Point[] = [
    [8.5, 2.5],
    [9.5, 4.5],
    [8.5, 6.5],
  ];
  const second = 3;
  const flight = 0.45;
  // First volley is spread between the enemies, the second one goes into a single target.
  const shots = Array.from({ length: 12 }, (_, j) => ({
    wave: j < 6 ? 0 : 1,
    slot: j % 6,
    at: (j < 6 ? 0.35 : second) + (j % 6) * 0.13,
    target: j < 6 ? j % 3 : 1,
  }));
  const orbit = (slot: number, t: number): Point => {
    const a = (slot / 6) * Math.PI * 2 + t * 3.4;
    return [cx + Math.cos(a) * 0.85, cy + Math.sin(a) * 0.85];
  };
  const hitsOf = (target: number) =>
    shots.filter((s) => s.target === target).map((s) => s.at + flight);
  return {
    color,
    lead: 2.2,
    length: 5.8,
    caster: [cx, cy],
    range: RANGE.medium,
    camera: zoomIn(6.6, 4.3, 1.3),
    poster: 0.95,
    steps: [
      { at: -2.2, text: 'Цели на Средней Дистанции, можно несколько сразу.' },
      { at: -1.1, text: '3 действия и 2 Воли: вокруг Заклинателя кружат аркановые стрелы.' },
      { at: 0.35, text: 'За ход вылетает до 6 стрел, каждая наносит 1d4 колющего урона.' },
      { at: 1.8, text: 'Концентрация держит залп: 2 действия в ход, и стрелы собираются снова.' },
      { at: second, text: 'Стрелы можно распределить между врагами или выпустить все в одного.' },
    ],
    draw(k, t) {
      k.actor('caster', cx, cy);
      k.status(cx, cy + 1.35, 'Концентрация', color, windowed(t, 1.8, 5.5));
      enemies.forEach((p, j) => {
        const hits = hitsOf(j);
        k.actor('enemy', ...p, { hits, mood: t > hits[0] ? 'hurt' : 'normal' });
      });
      shots.forEach(({ wave, slot, at, target }, j) => {
        const born = wave ? 1.9 + slot * 0.12 : -0.9 + slot * 0.12;
        if (t < at) {
          const show = seg(t, born, born + 0.25);
          const [x, y] = orbit(slot, t);
          const a = (slot / 6) * Math.PI * 2 + t * 3.4 + Math.PI / 2;
          k.trail((past) => orbit(slot, past), t, born, 0.07 * show, color, 0.22);
          needle(k, x, y, a, 0.42 * show, color, show);
          return;
        }
        const from = orbit(slot, at);
        const goal = enemies[target];
        const via: Point = [5.5, 4.5 + (slot - 2.5) * 1.5];
        dart(k, curve(from, via, goal), t, at, at + flight, color);
        k.burst(t - at - flight, ...goal, '#e2d4ff', { n: 10, speed: 3.5, seed: j + 1 });
        const lift = wave ? (slot % 3) * 0.5 - 0.1 : 0;
        const side = wave ? (slot < 3 ? -0.55 : 0.55) : slot < 3 ? -0.35 : 0.35;
        k.pop(t - at - flight, goal[0] + side, goal[1] - lift, '1d4', '#e2d4ff', 0.4);
      });
    },
  };
}

function arcaneSlash(): SpellScene {
  const color = '#a98bff';
  const y = 4.5;
  const go = 0.55;
  const stop = 0.95;
  const start = 4.1;
  const end = 7;
  const reach = (x: number) => go + ((x - start) / (end - start)) * (stop - go);
  return {
    color,
    lead: 2.2,
    length: 3.9,
    caster: [3.5, y],
    range: RANGE.small,
    camera: zoomIn(5.6, 4.3, 1.9),
    poster: 0.78,
    shakes: [{ at: go + 0.1, power: 0.25 }],
    steps: [
      { at: -2.2, text: 'Бьёт по линии перед Заклинателем на Малую Дистанцию.' },
      { at: -1.1, text: '2 действия: рука медленно опускается и вспарывает воздух.' },
      { at: 0, text: 'Разрез на миг замирает…' },
      { at: go, text: '…и летит вперёд: 2d6 режущего урона всем на линии.' },
      { at: 2, text: 'Кто стоит дальше Малой Дистанции, вне опасности.' },
    ],
    draw(k, t) {
      k.strip(4, 4, 3, 1, color, windowed(t, -0.2, 2.4, 0.3), seg(t, -0.2, 0.5));
      k.actor('caster', 3.5, y);
      for (const x of [5.5, 6.5]) {
        const hit = reach(x);
        k.actor('enemy', x, y, { hits: [hit], mood: t > hit ? 'hurt' : 'normal' });
      }
      k.actor('enemy', 8.5, y);

      // The rift: a thin vertical slit that swells into a flying crescent.
      const open = seg(t, -0.7, 0.35);
      const fly = seg(t, go, stop);
      const fade = 1 - seg(t, stop, stop + 0.25);
      const x = lerp(start, end + 0.3, fly);
      const h = lerp(0.15, 1.05, open) * (1 + fly * 0.35);
      const w = 0.05 + fly * 0.42 + Math.sin(t * 40) * 0.01;
      if (t > go)
        k.trail((p) => [lerp(start, end + 0.3, seg(p, go, stop)), y], t, go, 0.5, color, 0.3);
      k.glow(x, y, 1.6, color, open * fade * 0.7);
      for (const [tint, scale] of [
        [color, 1],
        ['#ffffff', 0.55],
      ] as const) {
        fill(
          k,
          tint,
          (ctx) => {
            ctx.moveTo(x - 0.05, y - h * scale);
            ctx.quadraticCurveTo(x + w * 2 * scale, y, x - 0.05, y + h * scale);
            ctx.quadraticCurveTo(x + w * 0.5 * scale - 0.05, y, x - 0.05, y - h * scale);
          },
          { alpha: open * fade, glow: 0.4 },
        );
      }
      // The cut it leaves in the air.
      stroke(
        k,
        '#e2d4ff',
        (ctx) => {
          ctx.moveTo(start, y);
          ctx.lineTo(lerp(start, end, fly), y);
        },
        { width: 0.05, alpha: decay(t, go, 1.4) },
      );
      [5.5, 6.5].forEach((ex, j) => {
        k.burst(t - reach(ex), ex, y, '#e2d4ff', { n: 24, speed: 5, spread: 2, seed: j + 4 });
        k.pop(t - reach(ex), ex + (j ? 0.45 : -0.35), y, '2d6', '#e2d4ff', 0.42);
      });
    },
  };
}

function arcaneChains(): SpellScene {
  const color = '#c3a6ff';
  const [x, y]: Point = [7.5, 4.5];
  const caught = 0.5;
  const anchors = Array.from({ length: 6 }, (_, j): Point => {
    const a = (j / 6) * Math.PI * 2 + 0.4;
    return [x + Math.cos(a) * 1.9, y + Math.sin(a) * 1.5];
  });
  return {
    color,
    lead: 2.2,
    length: 4.8,
    caster: [6.5, 5.5],
    range: RANGE.near,
    camera: fixed(7.3, 4.6, 2.1),
    poster: 0.62,
    shakes: [{ at: caught, power: 0.14 }],
    steps: [
      { at: -2.2, text: 'Цель стоит вплотную, на Близкой Дистанции.' },
      { at: -1.1, text: '2 действия, дальше Концентрация.' },
      { at: 0.1, text: 'Из земли и воздуха вырываются сияющие цепи.' },
      { at: caught, text: 'Попадание и Наложение: цель Обездвижена.' },
      {
        at: 2.2,
        text: 'Цель рвётся, а Заклинатель каждый ход бросает Наложение, чтобы удержать её.',
      },
    ],
    draw(k, t) {
      const pull = t > 1.4 ? Math.sin(t * 13) * 0.06 * windowed(t, 1.4, 4.4, 0.5) : 0;
      const hold = seg(t, caught, caught + 0.15);
      k.actor('caster', 6.5, 5.5);
      k.actor('enemy', x + pull, y, { hits: [caught], mood: hold > 0.5 ? 'hurt' : 'normal' });
      anchors.forEach((a, j) => {
        const from = 0.05 + j * 0.04;
        const out = seg(t, from, caught, easeIn);
        const tip = mix(a, [x + pull, y], out * 0.88);
        k.glow(...a, 0.55, color, seg(t, from - 0.1, from + 0.1) * 0.8);
        k.ring(t - from, ...a, 0.5, color, 0.4, 0.07);
        if (t > from) chain(k, a, tip, color);
        k.burst(t - from, ...a, color, { n: 8, speed: 2, seed: j + 20 });
      });
      // Two loops tighten around the body.
      for (const tilt of [-0.5, 0.5]) {
        stroke(
          k,
          '#efe6ff',
          (ctx) =>
            ctx.ellipse(x + pull, y, lerp(0.9, 0.46, hold), lerp(0.5, 0.2, hold), tilt, 0, 7),
          { width: 0.07, alpha: hold },
        );
      }
      k.ring(t - caught, x, y, 1.1, color, 0.45);
      k.status(x, y - 1.05, 'Обездвиженность', color, windowed(t, caught + 0.1, 4.5, 0.2));
    },
  };
}

export const arcanaScenes: Record<string, () => SpellScene> = {
  'щит-арканы': arcaneShield,
  'аркановый-залп': arcaneVolley,
  'аркановый-разрез': arcaneSlash,
  'цепи-арканы': arcaneChains,
};
