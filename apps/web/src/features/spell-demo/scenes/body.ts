import { PALETTE, type Point } from '../kit';
import {
  RANGE,
  zoomIn,
  fixed,
  mix,
  curve,
  decay,
  stroke,
  fill,
  slash,
  afterimages,
} from '../props';
import { clamp01, lerp, easeIn, easeOut, easeBack, seg, windowed, phase } from '../timing';
import type { SpellScene } from '../types';

function instantStep(): SpellScene {
  const color = '#ffd24a';
  const boom = 0.45;
  const [bx, by]: Point = [7.5, 4.5];
  return {
    color,
    lead: 3.1,
    length: 3.7,
    caster: [bx, by],
    reaction: true,
    camera: fixed(8, 4.4, 1.35),
    poster: 0.5,
    shakes: [{ at: boom, power: 0.4 }],
    steps: [
      { at: -3.1, text: 'По Заклинателю и союзнику готовят удар по области.' },
      { at: -1.1, text: 'Реакция: Мгновенный Шаг.' },
      { at: 0, text: 'Рывок на Малую Дистанцию быстрее, чем успевает глаз: Уклонение (+2).' },
      { at: boom, text: 'Взрыв накрывает пустое место.' },
      { at: 1.5, text: 'За 1 Волю можно утащить с собой и союзника рядом.' },
    ],
    draw(k, t) {
      const danger = windowed(t, -2.7, boom + 0.1, 0.3);
      k.cells(bx, by, 1.7, '#ff5a36', danger * (0.7 + Math.sin(t * 12) * 0.3));
      k.actor('enemy', 13, 4.5);
      const u = seg(t, 0, 0.14, easeOut);
      const cast: Point = mix([bx, by], [4.5, 4.5], u);
      const pal: Point = mix([bx, by - 1], [4.5, 3.5], seg(t, 0.03, 0.17, easeOut));
      if (t > 0 && t < 1) {
        afterimages(k, 'caster', [bx, by], cast, decay(t, 0, 1), color);
        afterimages(k, 'ally', [bx, by - 1], pal, decay(t, 0, 1), color);
      }
      for (const [row, a, b] of [
        [0, [bx, by], cast],
        [1, [bx, by - 1], pal],
      ] as [number, Point, Point][]) {
        for (let j = -1; j <= 1; j++) {
          stroke(
            k,
            j ? color : '#ffffff',
            (ctx) => {
              ctx.moveTo(a[0], a[1] + j * 0.17);
              ctx.lineTo(b[0], b[1] + j * 0.17);
            },
            { width: 0.05, alpha: decay(t, 0, 0.5) * (row ? 0.7 : 1) },
          );
        }
      }
      k.actor('ally', ...pal, { mood: t > 1 ? 'happy' : 'normal' });
      k.actor('caster', ...cast);
      k.ring(t, bx, by, 0.9, color, 0.35);
      k.burst(t - 0.12, 4.5, 4, color, { n: 20, speed: 4, dir: Math.PI, spread: 1.6 });

      // The bomb crawls through the air while time stands still for the reaction.
      const fly =
        seg(t, -2.2, -1.1, (v) => v) * 0.55 +
        seg(t, -1.1, 0, (v) => v) * 0.1 +
        seg(t, 0, boom, easeIn) * 0.35;
      const lane = curve([12.5, 4.3], [10, 1], [bx, by]);
      if (t > -2.2 && t < boom) k.orb(...lane(fly), 0.25, '#ff6a2b');
      k.glow(bx, by, 3.2, '#ff6a2b', decay(t, boom, 0.7));
      k.ring(t - boom, bx, by, 2.1, '#ffc23d', 0.6, 0.24);
      k.burst(t - boom, bx, by, '#ffb347', { n: 60, speed: 6, life: 0.9, size: 0.13 });
      k.embers(bx, by, 1.6, '#ffb347', windowed(t, boom, 2.6, 0.5), 26);
      k.status(4.5, 5.5, 'Уклонение +2', color, windowed(t, 0.2, 3.3, 0.2));
      k.pop(t - boom - 0.1, bx, by, 'Мимо', PALETTE.ink, 0.6);
    },
  };
}

function swiftRush(): SpellScene {
  const color = '#ffd24a';
  const start: Point = [3.5, 5.5];
  const stops: { at: number; from: Point; to: Point; foe: Point }[] = [
    { at: 0.1, from: start, to: [6.5, 5.5], foe: [7.5, 5.5] },
    { at: 2.1, from: [6.5, 5.5], to: [8.5, 3.5], foe: [9.5, 3.5] },
  ];
  const place = (t: number): Point =>
    stops.reduce((p, s) => mix(p, s.to, seg(t, s.at, s.at + 0.18, easeOut)), start);
  return {
    color,
    lead: 2.2,
    length: 4.6,
    caster: start,
    range: RANGE.small,
    camera: zoomIn(6.5, 4.4, 1.7),
    poster: 0.34,
    shakes: stops.map(({ at }) => ({ at: at + 0.22, power: 0.25 })),
    steps: [
      { at: -2.2, text: 'Рывок покрывает Малую Дистанцию.' },
      { at: -1.1, text: '1 действие.' },
      { at: 0.1, text: 'Заклинатель срывается с места…' },
      { at: 0.35, text: '…и тем же действием применяет Заклинание Ближнего Действия.' },
      { at: 1.9, text: 'Второй раз за ход: ещё 1 Воля, и рывок повторяется.' },
    ],
    draw(k, t) {
      const here = place(t);
      stops.forEach(({ at, from, to, foe }, j) => {
        const hit = at + 0.22;
        if (t > at) {
          k.lightning(
            from,
            mix(from, to, seg(t, at, at + 0.18, easeOut)),
            color,
            decay(t, at, 0.7),
            j + 3,
            0.12,
          );
          afterimages(k, 'caster', from, to, decay(t, at, 0.6), color);
        }
        k.burst(t - at, ...from, color, { n: 18, speed: 4, dir: Math.PI, spread: 2, seed: j });
        const push = seg(t, hit, hit + 0.25, easeOut) * 0.25;
        k.actor('enemy', foe[0] + push, foe[1], { hits: [hit], mood: t > hit ? 'hurt' : 'normal' });
        slash(k, t - hit + 0.05, to[0] + 0.1, to[1], 1.25, 0, color, { sweep: 2.4, width: 0.4 });
        k.ring(t - hit, ...foe, 1.1, color, 0.4);
        k.burst(t - hit, ...foe, '#fff0b8', { n: 28, speed: 6, spread: 1.8, seed: j + 5 });
        k.pop(t - hit, foe[0] + 0.3, foe[1], '1d6+1', '#fff0b8', 0.5);
      });
      k.glow(...here, 1.2, color, windowed(t, 0, 3.2, 0.4) * 0.6);
      k.actor('caster', ...here);
      const spend = t - 1.95;
      if (spend > 0 && spend < 0.5)
        k.orb(here[0], here[1] - 0.6 - spend, 0.13 * (1 - spend * 1.8), PALETTE.will);
      k.text(here[0], here[1] - 1.25, '1 Воля', 0.28, PALETTE.will, {
        alpha: windowed(t, 1.8, 2.2, 0.1),
        outline: PALETTE.dark,
      });
    },
  };
}

function kineticBoost(): SpellScene {
  const color = '#ffb03a';
  const y = 4.5;
  const hit = 1.45;
  return {
    color,
    lead: 1.8,
    length: 4.7,
    caster: [5.5, y],
    camera: [...fixed(6.6, 4.4, 2), { at: 1, x: 7.9, y: 4.4, zoom: 1.6 }],
    poster: hit + 0.1,
    shakes: [{ at: hit, power: 0.5 }],
    steps: [
      { at: -1.8, text: 'Третий контур усиливает следующий Усиленный Удар.' },
      { at: -1.1, text: '1 действие.' },
      { at: 0, text: 'Тело наполняется кинетической силой.' },
      { at: hit, text: 'Усиленный Удар: 1d6+1, и сверху ещё 1d4.' },
      { at: hit + 0.45, text: 'Наложение: цель отлетает на Малую Дистанцию.' },
      { at: 3.1, text: 'За 1 Волю бонусы Критического Успеха гарантированы.' },
    ],
    draw(k, t) {
      const charge = seg(t, -0.2, 1.1) * (1 - seg(t, hit, hit + 0.15));
      const wind =
        seg(t, 1, 1.32) - seg(t, 1.36, hit, easeIn) * 1.6 + seg(t, hit + 0.3, hit + 0.8) * 0.6;
      const cx = 5.5 - wind * 0.4;
      const fly = seg(t, hit, hit + 0.55, easeOut) * 3;
      const ex = 6.5 + fly;

      // Three contours lock around the body one after another.
      for (let j = 0; j < 3; j++) {
        const on = seg(t, j * 0.28, j * 0.28 + 0.22, easeOut) * (1 - seg(t, hit, hit + 0.1));
        const r = lerp(1.5, 0.5 + j * 0.16, on);
        const a = t * (3 + j * 1.5) * (j % 2 ? -1 : 1);
        for (let s = 0; s < 3; s++) {
          stroke(
            k,
            j === 2 ? '#fff0c2' : color,
            (ctx) => ctx.arc(cx, y, r, a + s * 2.09, a + s * 2.09 + 1.5),
            {
              width: 0.07,
              alpha: on,
            },
          );
        }
      }
      k.embers(cx, y, 0.7, color, charge, 18);
      if (t > hit)
        k.trail(
          (p) => [6.5 + seg(p, hit, hit + 0.55, easeOut) * 3, y],
          t,
          hit,
          0.32,
          PALETTE.enemy,
          0.4,
        );
      k.actor('enemy', ex, y, {
        hits: [hit],
        mood: t > hit ? 'hurt' : 'normal',
        tilt: seg(t, hit, hit + 0.55, easeOut) * Math.PI * 2 + (t > hit ? 0.25 : 0),
      });
      k.actor('caster', cx, y);
      // Fist.
      const fist =
        cx + 0.42 + seg(t, 1.36, hit, easeIn) * 0.25 - seg(t, hit + 0.3, hit + 0.8) * 0.25;
      k.orb(
        fist,
        y + 0.08,
        0.15 + charge * 0.05,
        color,
        seg(t, -0.2, 0.2) * (1 - seg(t, 2.4, 2.8)),
      );

      // Shock cone.
      const age = t - hit;
      for (let j = 0; j < 4; j++) {
        const u = clamp01((age - j * 0.05) / 0.45);
        if (u <= 0 || u >= 1) continue;
        stroke(
          k,
          j % 2 ? '#ffffff' : color,
          (ctx) => ctx.ellipse(6.3 + u * 3.2, y, 0.16 + u * 0.12, 0.35 + u * 0.95, 0, 0, 7),
          {
            width: 0.09 * (1 - u) + 0.02,
            alpha: 1 - u,
          },
        );
      }
      k.glow(6.3, y, 2.4, color, decay(t, hit, 0.35));
      k.burst(age, 6.3, y, '#fff0c2', { n: 50, speed: 8, spread: 1.5, size: 0.11 });
      k.pop(age, 6.2, y, '1d6+1', '#fff0c2', 0.55);
      k.pop(age - 0.18, 8.5, y, '+1d4', color, 0.65);
      k.measure(6.5, 9.5, y + 0.95, 'Малая дистанция', color, windowed(t, hit + 0.4, 4.3, 0.2));
    },
  };
}

function bullBlessing(): SpellScene {
  const color = '#ff5c4d';
  const charge = 1.6;
  const hit = 1.85;
  return {
    color,
    lead: 2.2,
    length: 4.4,
    caster: [5.5, 5.5],
    range: RANGE.near,
    camera: fixed(7.6, 4.6, 1.9),
    poster: 1.2,
    shakes: [
      { at: 0.35, power: 0.12 },
      { at: hit, power: 0.4 },
    ],
    steps: [
      { at: -2.2, text: 'Союзник рядом, на Ближней Дистанции.' },
      { at: -1.1, text: '1 действие.' },
      { at: 0.1, text: 'Красная вспышка: союзник чувствует себя быком. Буквально.' },
      { at: charge, text: 'Атаки на Ближней Дистанции становятся тяжелее…' },
      { at: hit, text: '…и наносят на 2 урона больше. Хватит на 3 раунда.' },
    ],
    draw(k, t) {
      const on = seg(t, 0.2, 0.55, easeBack);
      const paw = windowed(t, 0.9, charge, 0.1) * Math.abs(Math.sin(t * 16)) * 0.08;
      const x =
        6.5 -
        paw -
        seg(t, 1.3, charge) * 0.25 +
        seg(t, charge, hit, easeIn) * 1.7 -
        seg(t, hit, hit + 0.4) * 0.35;
      const y = 4.5;
      const ex = 8.8 + seg(t, hit, hit + 0.35, easeOut) * 0.9;
      k.actor('caster', 5.5, 5.5);
      if (t > charge && t < hit + 0.3)
        k.trail((p) => [6.25 + seg(p, charge, hit, easeIn) * 1.7, y], t, charge, 0.35, color, 0.25);
      k.glow(x, y, 1.4, color, clamp01(on) * (0.45 + Math.sin(t * 8) * 0.1));
      k.actor('ally', x, y);
      k.actor('ally', x, y, { color, alpha: clamp01(on) * 0.45 });
      // Horns.
      for (const side of [-1, 1]) {
        stroke(
          k,
          '#fff3df',
          (ctx) => {
            ctx.moveTo(x + side * 0.2, y - 0.3);
            ctx.quadraticCurveTo(
              x + side * 0.55 * on,
              y - 0.34,
              x + side * 0.46 * on,
              y - 0.3 - 0.36 * on,
            );
          },
          { width: 0.11, alpha: clamp01(on * 2) },
        );
      }
      // Steam from the nostrils, in puffs.
      for (let j = 0; j < 8; j++) {
        const u = phase(t * 1.5 + j / 8);
        const side = j % 2 ? 1 : -1;
        fill(
          k,
          '#ffffff',
          (ctx) =>
            ctx.arc(
              x + 0.2 + side * 0.12 + u * 0.5,
              y + 0.12 + u * side * 0.22,
              0.05 + u * 0.12,
              0,
              7,
            ),
          {
            alpha: clamp01(on) * (1 - u) * 0.4,
          },
        );
      }
      k.actor('enemy', ex, y, {
        hits: [hit],
        mood: t > hit ? 'hurt' : 'normal',
        tilt: t > hit ? 0.35 : 0,
      });
      k.ring(t - 0.3, 6.5, y, 1.5, color, 0.6, 0.18);
      k.burst(t - 0.3, 6.5, y, color, { n: 36, speed: 4, seed: 4 });
      k.burst(t - charge, 6.2, y + 0.4, '#b89a70', {
        n: 16,
        speed: 3,
        dir: Math.PI,
        spread: 1.5,
        gravity: 2,
      });
      k.ring(t - hit, 8.5, y, 1.5, '#ffd0c8', 0.45, 0.18);
      k.burst(t - hit, 8.5, y, '#ffd0c8', { n: 40, speed: 6.5, spread: 2.2, seed: 7 });
      k.pop(t - hit - 0.05, ex, y, '+2 урона', '#ffd0c8', 0.6);
      k.bubble(x, y - 0.25, 'Муууу!', color, windowed(t, 0.7, 1.55, 0.12));
    },
  };
}

export const bodyScenes: Record<string, () => SpellScene> = {
  'мгновенный-шаг': instantStep,
  'стремительный-рывок': swiftRush,
  'трех-контурное-наступательное-усиление-3-контур-кинетическое-усиление': kineticBoost,
  'благословение-быка': bullBlessing,
};
