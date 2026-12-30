import { arcPath, beam, debris, glow, halo, heart, orb, prelude, shock } from '../fx';
import { CELLS, mix, type P3, type Pt } from '../stage';
import { clamp01, easeOut, lerp, phase, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

function bloodReading(): SpellScene {
  const color = '#ff5470';
  const mage: Pt = [-1.9, 1.5];
  const stain: Pt = [-0.5, 0.5];
  const vision: Pt = [1.4, -1.4];
  const show = 1;
  const end = 5.6;
  // Pool of blood on the floor: a few flat tiles.
  const drops: [number, number, number][] = [
    [0, 0, 0.62],
    [0.42, 0.12, 0.34],
    [-0.3, 0.34, 0.3],
    [0.2, -0.45, 0.22],
    [0.75, 0.35, 0.16],
  ];
  return {
    color,
    board: 12,
    focus: [-0.6, -1.3],
    zoom: 1.45,
    length: end + 0.2,
    single: true,
    poster: 3,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage, CELLS.near);
      k.mage(mage);
      drops.forEach(([dx, dy, s]) => {
        const p = (a: number, b: number) => k.p(stain[0] + dx + a * s, stain[1] + dy + b * s, 0.02);
        k.add(-410, () =>
          k.poly([p(-0.5, -0.5), p(0.5, -0.5), p(0.5, 0.5), p(-0.5, 0.5)], '#9c1f36'),
        );
      });
      const open = windowed(t, show, end + 1, 0.5);
      const u = phase(t * 1.1);
      const beat = Math.exp(-(((u - 0.1) * 14) ** 2)) + 0.6 * Math.exp(-(((u - 0.32) * 14) ** 2));
      const core: P3 = [...vision, 0.95];
      const path = arcPath([...stain, 0.1], core, 1.1);
      for (let j = 0; j < 9; j++) {
        const v = clamp01(seg(t, 0, show) * 1.7 - j * 0.08);
        orb(k, path(v), 0.17 - j * 0.013, color, v > 0 && v < 1 ? 1 : 0);
      }
      // The owner is not here: his image grows out of the drop, with a living heart inside.
      const size = lerp(0.4, 1.5, seg(t, show, show + 0.7, easeOut)) + beat * 0.05;
      k.glass(...vision, 0.05, size, size * 1.05, color, open);
      heart(k, core, 0.5 + beat * 0.12, color, open);
      glow(k, core, 1.9 + beat * 0.6, color, open * (0.45 + beat * 0.35));
      k.lamp(...core, color, open * (0.8 + beat * 0.8));
      for (const s of [0, 0.5]) {
        const v = phase(t * 1.1 + s);
        halo(k, vision, 0.04, 1 + v * 2.2, color, open * (1 - v) * 0.7, 0.06);
      }
      // Veins of light run between the caster, the blood and the image.
      const pulse = 0.5 + beat * 0.5;
      beam(
        k,
        [
          [...mage, 0.35],
          [...stain, 0.05],
        ],
        mix(color, '#ffffff', 0.3),
        0.07,
        open * pulse,
        undefined,
        false,
      );
      shock(k, vision, 1.6, show + 0.2, color, 12);
      debris(k, [...stain, 0.05], 0.05, color, 8, 0.8);
      k.tell(vision, show + 0.3, end, 'heart', 'Вид, пол, возраст', 'возраст лишь примерный');
      k.tell(vision, show + 1.1, end, 'bolt', 'Общая сила', 'магическая или физическая');
      k.tell(
        vision,
        show + 1.9,
        end,
        'eye',
        'Намёк Мастера',
        'проклятие, мутация, искажённый род',
        '#8d96a3',
      );
    },
  };
}

export const soulScenes: Record<string, () => SpellScene> = {
  'изучение-крови': bloodReading,
};
