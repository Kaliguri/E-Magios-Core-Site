import { arrow, beam, glow, orb, shock, sweep, debris, sword } from '../fx';
import { guard, hand, reaper, slab, SPARK, type MachineLook } from '../machines';
import { TEAM, type P3, type Pt } from '../stage';
import { easeIn, easeOut, lerp, seg } from '../timing';
import type { SpellScene } from '../types';

/** Temporary: looks of automatons and devices to choose from. */
export function lineup(look: MachineLook): SpellScene {
  const slash = 1.1;
  const block = 2.7;
  const punch = 4.3;
  return {
    color: SPARK,
    board: 12,
    focus: [0, 0.2],
    zoom: 1.25,
    lead: 0.4,
    length: 5.6,
    poster: 1.15,
    draw(k, t) {
      const step = seg(t, 0.2, 0.7) - seg(t, 1.7, 2.1);
      const r: Pt = [lerp(-3.5, -2.6, step), 1.5];
      k.foe([-1.5, 1.5], { hits: [slash], name: '' });
      reaper(k, r, { look, swing: seg(t, slash - 0.25, slash + 0.25) });
      sweep(k, [-1.9, 1.5], 0.5, 1.1, 2.4, -2.6, slash - 0.08, SPARK, 0.45);
      shock(k, [-1.5, 1.5], 0.8, slash, SPARK, 8);

      const g: Pt = [0.5, 0.5];
      const raise = seg(t, 2, 2.3, easeOut) - seg(t, 3.3, 3.6);
      guard(k, g, { look, raise, face: [0, 1] });
      const from: P3 = [0.5, 6.5, 0.6];
      const goal: P3 = [0.5, 1.3, 0.55];
      const u = (t - block + 0.5) / 0.5;
      if (u > 0 && u < 1) {
        const at = (v: number) => from.map((q, i) => lerp(q, goal[i], v)) as P3;
        arrow(k, at(u), at(Math.min(1, u + 0.03)));
      }
      shock(k, [0.5, 1.3], 0.7, block, SPARK, 10);

      const h: Pt = [2.5, -1.5];
      const back = seg(t, punch - 0.5, punch - 0.15);
      const out = seg(t, punch - 0.12, punch, easeIn) - seg(t, punch + 0.4, punch + 0.8);
      k.foe([4.5, -1.5], { hits: [punch], name: '' });
      hand(k, h, {
        look,
        reach: 0.95 - back * (1 - out) * 0.2 + out * 0.55,
        z: 0.16 + back * (1 - out) * 0.5,
      });
      shock(k, [4.2, -1.5], 1, punch, SPARK, 12);
      debris(k, [4.2, -1.5, 0.1], punch, '#5a525e', 8, 1.2);
    },
  };
}

/** Devices worn by the caster: one large steel part on the usual cube. */
export function gadgets(): SpellScene {
  const spots: Pt[] = [
    [-2.5, 1.5],
    [-0.5, -0.5],
    [1.5, -2.5],
    [-0.5, 3.5],
    [1.5, 1.5],
    [3.5, -0.5],
  ];
  const names = ['Щит', 'Глаз', 'Клинок', 'Револьвер', 'Протез', 'Броня'];
  return {
    color: SPARK,
    board: 14,
    focus: [0.4, 0.4],
    zoom: 1.6,
    lead: 0.4,
    length: 4,
    poster: 1,
    draw(k, t) {
      const pulse = 0.75 + Math.sin(t * 3) * 0.25;
      spots.forEach((p, j) => k.mage(p, { name: names[j] }));
      const at = (j: number, dx: number, dy: number, z: number): P3 => [
        spots[j][0] + dx,
        spots[j][1] + dy,
        z,
      ];
      const deep = (j: number, d: number) => spots[j][0] + spots[j][1] + 0.1 + d;
      // Backpack with an aerial.
      slab(k, at(0, -0.42, -0.05, 0.1), [0.3, 0.56], 0.62, TEAM.machine, deep(0, 0.2));
      beam(k, [at(0, -0.42, 0.1, 0.7), at(0, -0.42, 0.1, 1.15)], SPARK, 0.06, 1, deep(0, 0.3));
      orb(k, at(0, -0.42, 0.1, 1.18), 0.1 * pulse + 0.03, SPARK);
      // Lens over the face.
      slab(k, at(1, 0.4, 0.02, 0.36), [0.14, 0.4], 0.28, TEAM.machine, deep(1, 0.2));
      orb(k, at(1, 0.5, 0.05, 0.5), 0.13, SPARK);
      beam(
        k,
        [at(1, 0.5, 0.05, 0.5), at(1, 1.4, 0.05, 0.35)],
        SPARK,
        0.04,
        0.6 * pulse,
        undefined,
        false,
      );
      // Blade of light.
      sword(k, at(2, 0.5, 0.35, 0.45), -0.95, 1, 1.3);
      beam(k, [at(2, 0.6, 0.35, 0.62), at(2, 1.05, 0.35, 1.45)], SPARK, 0.05, pulse, deep(2, 0.5));
      // Revolver.
      slab(k, at(3, 0.62, 0.42, 0.42), [0.62, 0.13], 0.15, '#b9c6d0', deep(3, 0.3));
      slab(k, at(3, 0.42, 0.42, 0.2), [0.14, 0.12], 0.26, '#5b6873', deep(3, 0.29));
      glow(k, at(3, 0.5, 0.45, 0.5), 0.5, SPARK, pulse);
      // Arm of metal with a fist.
      slab(k, at(4, 0.3, 0.5, 0.2), [0.5, 0.26], 0.26, TEAM.machine, deep(4, 0.28));
      slab(k, at(4, 0.72, 0.5, 0.12), [0.4, 0.4], 0.42, '#b9c6d0', deep(4, 0.32));
      glow(k, at(4, 0.72, 0.5, 0.56), 0.5, SPARK, pulse);
      // Plates over the body.
      slab(k, at(5, 0.02, 0.38, 0.08), [0.6, 0.08], 0.42, TEAM.machine, deep(5, 0.2));
      slab(k, at(5, 0.38, 0.02, 0.08), [0.08, 0.6], 0.42, TEAM.machine, deep(5, 0.2));
      k.glass(...spots[5], 0, 0.95, 0.9, SPARK, 0.35 * pulse);
    },
  };
}
