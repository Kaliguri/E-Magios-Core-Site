import { automatonScenes } from './automatons';
import { REACH, type P3, type Pt } from '../stage';
import { blend, decay, beam, glow, orb, arrow, shock, prelude } from '../fx';
import { clamp01, lerp, easeOut, seg, windowed, hash, phase } from '../timing';
import type { SpellScene } from '../types';

function revolverRapidFire(): SpellScene {
  const color = '#5fc4ff';
  const mage: Pt = [-3.5, 2.5];
  const foes: Pt[] = [
    [1.5, -3.5],
    [2.5, -1.5],
    [3.5, 0.5],
  ];
  const shots = [0.2, 0.7, 1.2];
  const flight = 0.14;
  return {
    color,
    board: 16,
    focus: [-0.2, -0.3],
    zoom: 1.05,
    length: 3.7,
    poster: 0.8,
    shakes: shots.map((at) => ({ at, power: 0.05 })),
    draw(k, t) {
      prelude(k, mage, REACH.medium);
      const kick = shots.reduce((v, at) => v + decay(t, at, 0.2), 0);
      const now =
        t < 0.5 ? seg(t, -0.5, -0.4) * 0 : t < 1 ? seg(t, 0.4, 0.6) : 1 + seg(t, 0.9, 1.1);
      const low = Math.floor(Math.min(1.999, now));
      const aimed = blend(foes[low], foes[Math.min(2, low + 1)], now - low);
      const len = Math.hypot(aimed[0] - mage[0], aimed[1] - mage[1]);
      const dir: Pt = [(aimed[0] - mage[0]) / len, (aimed[1] - mage[1]) / len];
      k.mage(mage, { dx: -kick * 0.06 });
      foes.forEach((p, j) => {
        const hit = shots[j] + flight;
        k.foe(p, { hits: [hit] });
        k.hurt(p, hit, '{1}');
        shock(k, p, 0.8, hit, color, 10);
      });
      const gun = (d: number, z = 0.55): P3 => [
        mage[0] + dir[0] * d,
        mage[1] + dir[1] * d,
        z + kick * 0.1,
      ];
      beam(k, [gun(0.45), gun(1.05)], '#c7d3dc', 0.15, seg(t, -0.9, -0.6), undefined, false);
      orb(k, gun(0.6), 0.11 * seg(t, -0.9, -0.6), color);
      beam(
        k,
        [gun(1.1), [...aimed, 0.45]],
        '#ff4d6d',
        0.02,
        windowed(t, -0.4, 1.25, 0.15) * 0.7,
        undefined,
        false,
      );
      shots.forEach((at, j) => {
        const goal: P3 = [...foes[j], 0.4];
        const d = Math.hypot(goal[0] - mage[0], goal[1] - mage[1]);
        const muzzle: P3 = [
          mage[0] + ((goal[0] - mage[0]) / d) * 1.1,
          mage[1] + ((goal[1] - mage[1]) / d) * 1.1,
          0.55,
        ];
        const u = clamp01((t - at) / flight);
        const head = muzzle.map((v, i) => lerp(v, goal[i], u)) as P3;
        beam(k, [muzzle, head], color, 0.09, t >= at ? decay(t, at, 0.35) : 0);
        glow(k, muzzle, 1.1, '#fff2c8', decay(t, at, 0.12));
        k.lamp(...head, color, t >= at ? decay(t, at, 0.4) * 1.2 : 0);
      });
      const left = 3 - shots.filter((at) => t >= at).length;
      k.status(mage, left ? `Патроны: ${left}` : 'Пусто', -1.5, 3.5, left ? color : '#e2604f');
    },
  };
}

function armorRedirect(): SpellScene {
  const color = '#5fc4ff';
  const mage: Pt = [-1.5, 1.5];
  const pals: Pt[] = [
    [-1.5, -0.5],
    [0.5, 1.5],
  ];
  const archers: Pt[] = [
    [3.5, -5.5],
    [5.5, -3.5],
  ];
  const hits = [1.5, 2.6];
  const lane = (j: number) => {
    const near = blend(pals[j], archers[j], 0.16);
    return (u: number): P3 => {
      if (u < 0.6) return [...blend(archers[j], near, u / 0.6), 0.5];
      const v = (u - 0.6) / 0.4;
      const p = blend(near, mage, v);
      return [
        p[0] + Math.sin(Math.PI * v) * 0.3,
        p[1] - Math.sin(Math.PI * v) * 0.3,
        0.5 + Math.sin(Math.PI * v) * 0.35,
      ];
    };
  };
  return {
    color,
    board: 16,
    focus: [0.5, -0.6],
    zoom: 1,
    length: 4.6,
    poster: 1.36,
    draw(k, t) {
      prelude(k, mage);
      const on = windowed(t, 0, 4.4, 0.35);
      k.area(mage, REACH.smallArea + 0.4, on, seg(t, 0, 0.4, easeOut));
      const flare = hits.reduce((v, at) => v + decay(t, at, 0.5), 0);
      k.mage(mage, { hits });
      k.glass(...mage, 0, 0.92 + flare * 0.08, 0.9, color, on * (0.6 + flare * 0.4));
      k.lamp(...mage, 0.5, color, on * (0.6 + flare));
      for (let j = 0; j < 10; j++) {
        const a = (j / 10) * Math.PI * 2 + t * 0.4;
        const d = 2.6 - phase(t * 0.7 + hash(j, 171)) * 1.8;
        beam(
          k,
          [
            [mage[0] + Math.cos(a) * d, mage[1] + Math.sin(a) * d, 0.05],
            [mage[0] + Math.cos(a) * (d - 0.35), mage[1] + Math.sin(a) * (d - 0.35), 0.05],
          ],
          color,
          0.05,
          on * 0.7,
          -300,
          false,
        );
      }
      pals.forEach((p) => k.pal(p));
      archers.forEach((p) => k.foe(p));
      hits.forEach((at, j) => {
        const path = lane(j);
        const u = (t - at + 0.8) / 0.8;
        if (u > 0 && u < 1) {
          if (u > 0.6) {
            beam(
              k,
              [0.12, 0.08, 0.04, 0].map((d) => path(Math.max(0.6, u - d))),
              color,
              0.1,
              0.9,
            );
            k.lamp(...path(u), color, 0.6);
          }
          arrow(k, path(u), path(Math.min(1, u + 0.03)));
        }
        shock(k, mage, 1, at, color, 10);
      });
      k.status(mage, 'Перенаправление', 0.3, 4.4);
    },
  };
}

export const devicesScenes: Record<string, () => SpellScene> = {
  ...automatonScenes,
  'трехзарядный-магический-револьвер-м1-быстрые-выстрелы': revolverRapidFire,
  'энергетическая-броня-мк1-перенаправление': armorRedirect,
};
