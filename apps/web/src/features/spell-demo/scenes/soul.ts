import { type Point } from '../kit';
import { RANGE, fixed, curve, stroke, heart } from '../props';
import { clamp01, seg, windowed, phase } from '../timing';
import type { SpellScene } from '../types';

function bloodReading(): SpellScene {
  const color = '#ff5470';
  const [x, y]: Point = [7.5, 5];
  const facts = ['Вид', 'Возраст', 'Пол', 'Сила'];
  const at = (j: number) => 1.5 + j * 0.45;
  const [hx, hy]: Point = [7, 2.9];
  const beat = (t: number) => {
    const u = phase(t * 1.15);
    return Math.exp(-(((u - 0.1) * 14) ** 2)) + 0.6 * Math.exp(-(((u - 0.32) * 14) ** 2));
  };
  return {
    color,
    lead: 2.2,
    length: 5.6,
    caster: [6.5, 5],
    range: RANGE.near,
    camera: fixed(7, 4, 1.85),
    poster: 3.4,
    steps: [
      { at: -2.2, text: 'Образец крови должен быть на Ближней Дистанции.' },
      { at: -1.1, text: '2 действия. Заклинание небоевое.' },
      { at: 0, text: 'Капля крови поднимается и отзывается ритмом сердца.' },
      { at: at(0), text: 'Заклинатель узнаёт вид, примерный возраст, пол и общий уровень силы.' },
      {
        at: 3.9,
        text: 'Мастер может подсказать и больше: проклятия, мутации, искажённые родовые линии.',
      },
    ],
    draw(k, t) {
      const lift = seg(t, 0, 0.9);
      const open = windowed(t, 0.8, 5.2, 0.4);
      const pulse = beat(t);
      k.actor('caster', 6.5, y, { mood: t > 0.6 && t < 5 ? 'closed' : 'normal' });
      k.actor('ally', x, y, { look: -1 });

      // Beads of blood follow each other up to the vision.
      for (let j = 0; j < 7; j++) {
        const u = clamp01(lift * 1.6 - j * 0.1);
        const [px, py] = curve([x - 0.15, y + 0.1], [7.9, 3.8], [hx, hy])(u);
        k.orb(px, py, (0.1 - j * 0.009) * (1 - open), color, u > 0 ? 1 : 0);
      }
      k.glow(hx, hy, 1.8 + pulse * 0.6, color, open * (0.35 + pulse * 0.35));
      heart(k, hx, hy, 0.42 + pulse * 0.09, color, open * 0.95);
      // Vessels branching from the heart.
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2 + 0.3;
        const len = 0.65 * open * seg(t, 0.9 + j * 0.05, 1.5 + j * 0.05);
        stroke(
          k,
          '#ff90a2',
          (ctx) => {
            for (let s = 0; s <= 6; s++) {
              const r = 0.42 + (s / 6) * len;
              const b = a + Math.sin(s * 1.3 + j) * 0.16;
              ctx.lineTo(hx + Math.cos(b) * r, hy + Math.sin(b) * r);
            }
          },
          { width: 0.045 + pulse * 0.02, alpha: open * 0.8 },
        );
      }
      // Heartbeat line runs behind the vision.
      stroke(
        k,
        color,
        (ctx) => {
          for (let j = 0; j <= 90; j++) {
            const px = hx - 3.4 + (j / 90) * 6.8;
            const past = t - Math.abs(px - hx) * 0.22;
            const edge = clamp01(3.4 - Math.abs(px - hx));
            ctx.lineTo(px, hy - beat(past) * 0.55 * clamp01(Math.abs(px - hx) - 0.7) * edge);
          }
        },
        { width: 0.035, alpha: open * 0.5 },
      );
      const places: Point[] = [
        [hx - 2.1, hy - 0.75],
        [hx + 2.1, hy - 0.75],
        [hx - 2.1, hy + 0.75],
        [hx + 2.1, hy + 0.75],
      ];
      facts.forEach((text, j) => {
        k.status(...places[j], text, '#ffb3c0', windowed(t, at(j), 5.2, 0.25));
        k.ring(t - at(j), ...places[j], 0.8, color, 0.5, 0.06);
      });
    },
  };
}

export const soulScenes: Record<string, () => SpellScene> = {
  'изучение-крови': bloodReading,
};
