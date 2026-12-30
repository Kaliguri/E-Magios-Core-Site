import { REACH, TEAM, type P3, type Pt } from '../stage';
import { arcPath, beam, glow, orb, heart, prelude } from '../fx';
import { clamp01, seg, windowed, phase } from '../timing';
import type { SpellScene } from '../types';

function bloodReading(): SpellScene {
  const color = '#ff5470';
  const mage: Pt = [-0.5, 0.5];
  const other: Pt = [0.5, -0.5];
  const top: P3 = [-0.9, -0.9, 2.1];
  const facts: [string, Pt][] = [
    ['Вид', [-2.4, 0.6]],
    ['Возраст', [0.6, -2.4]],
    ['Пол', [-1.6, 1.4]],
    ['Сила', [1.4, -1.6]],
  ];
  return {
    color,
    board: 8,
    focus: [-0.8, -0.8],
    zoom: 1.4,
    length: 5.2,
    poster: 3.4,
    draw(k, t) {
      prelude(k, mage, REACH.near);
      const open = windowed(t, 0.8, 4.9, 0.4);
      const u = phase(t * 1.1);
      const beat = Math.exp(-(((u - 0.1) * 14) ** 2)) + 0.6 * Math.exp(-(((u - 0.32) * 14) ** 2));
      k.mage(mage);
      k.cube(other, TEAM.pal, 'Хозяин крови');
      const path = arcPath([...other, 0.8], top, 0.3);
      for (let j = 0; j < 7; j++) {
        const v = clamp01(seg(t, 0, 0.9) * 1.6 - j * 0.1);
        orb(k, path(v), (0.13 - j * 0.012) * (1 - open), color, v > 0 ? 1 : 0);
      }
      k.lamp(...top, color, open * (0.9 + beat * 0.8));
      glow(k, top, 1.6 + beat * 0.5, color, open * (0.4 + beat * 0.35));
      heart(k, top, 0.4 + beat * 0.08, color, open);
      // Heartbeat travels outwards along a ring on the board.
      for (const s of [0, 0.5]) {
        const v = phase(t * 1.1 + s);
        const ring = Array.from({ length: 33 }, (_, j): P3 => {
          const a = (j / 32) * Math.PI * 2;
          return [Math.cos(a) * (0.9 + v * 2), Math.sin(a) * (0.9 + v * 2), 0.04];
        });
        beam(k, ring, color, 0.05, open * (1 - v) * 0.7, -300, false);
      }
      facts.forEach(([text, at], j) => {
        k.hurt(at, 1.4 + j * 0.4, text, {
          kind: '',
          life: 4.9 - 1.4 - j * 0.4,
          z: j < 2 ? 2.3 : 1.35,
        });
      });
    },
  };
}

export const soulScenes: Record<string, () => SpellScene> = {
  'изучение-крови': bloodReading,
};
