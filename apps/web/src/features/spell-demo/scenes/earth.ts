import { REACH, TEAM, mix, type P3, type Pt } from '../stage';
import { arcPath, decay, arrow, shock, ripple, sweep, puffs, debris, sword, prelude } from '../fx';
import { lerp, easeIn, easeOut, easeBack, seg, windowed, hash } from '../timing';
import type { SpellScene } from '../types';

function earthPrison(): SpellScene {
  const color = '#d9a860';
  const foe: Pt = [0.5, -1.5];
  const ring = Array.from({ length: 8 }, (_, j) => {
    const a = (j / 8) * Math.PI * 2 + Math.PI / 8;
    return {
      p: [foe[0] + Math.cos(a) * 0.98, foe[1] + Math.sin(a) * 0.98] as Pt,
      front: Math.sin(a) + Math.cos(a) > 0.2,
      j,
    };
  });
  return {
    color,
    board: 12,
    focus: [-0.3, -0.5],
    zoom: 1.4,
    length: 4.3,
    poster: 1.3,
    shakes: [{ at: 0.3, power: 0.1 }],
    draw(k, t) {
      const thuds = [1.6, 2.4];
      const bump = thuds.reduce((v, at) => v + decay(t, at, 0.25), 0);
      k.lift = ripple(t, foe, 1.6, 0.05, 0.25);
      prelude(k, [-1.5, 0.5], REACH.small);
      k.spot(foe, windowed(t, -0.6, 0.6, 0.2));
      k.mage([-1.5, 0.5]);
      k.foe(foe, { dx: Math.sin(t * 40) * 0.06 * bump });
      ring.forEach(({ p, front, j }) => {
        const at = 0.05 + hash(j, 5) * 0.2;
        const h = seg(t, at, at + 0.35, easeBack) * ((front ? 0.5 : 1.15) + hash(j, 6) * 0.25);
        k.box(p[0], p[1], 0, 0.72, h, '#9b8262', { depth: front ? 0.45 : -0.45 });
      });
      debris(k, [...foe, 0.2], 0.15, '#9b8262', 16, 1.7);
      puffs(k, foe, 1.4, '#b89a70', windowed(t, 0.1, 1.4, 0.4), 12, 9, 0.4);
      k.status(foe, 'Стены: 2 здоровья', 0.8, 4.1);
      thuds.forEach((at) => k.hurt(foe, at, 'Тук!', { kind: '', life: 0.6 }));
    },
  };
}

function stronghold(): SpellScene {
  const color = '#d9a860';
  const c: Pt = [0, 0];
  const r = 2.35;
  const shots = [1.6, 2.1, 2.6].map((at, j) => ({ at, a: [-0.9, 2.6, 0.1][j] }));
  const ring = Array.from({ length: 18 }, (_, j) => {
    const a = (j / 18) * Math.PI * 2;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, front: Math.cos(a) + Math.sin(a) > 0.1, j };
  });
  return {
    color,
    board: 16,
    focus: [0, -0.3],
    zoom: 1.05,
    length: 5,
    poster: 1.2,
    shakes: [{ at: 0.35, power: 0.12 }],
    draw(k, t) {
      k.lift = ripple(t, c, 3, 0, 0.2);
      prelude(k, [0.5, -0.5]);
      k.area(c, REACH.smallArea, windowed(t, -0.7, 0.5, 0.2), seg(t, -0.7, -0.1));
      k.mage([0.5, -0.5]);
      k.pal([-0.5, 0.5], { hp: 0.25 + seg(t, 2.8, 4.4) * 0.35 });
      ring.forEach(({ x, y, front, j }) => {
        const at = 0.05 + hash(j, 8) * 0.25;
        const h = seg(t, at, at + 0.35, easeBack) * ((front ? 0.62 : 1.5) + hash(j, 9) * 0.2);
        k.box(x, y, 0, 0.86, h, '#9b8262', { depth: front ? 0.4 : -0.4 });
      });
      k.glass(0, 0, 0, 5, 1.9, color, seg(t, 0.5, 0.9) * 0.6);
      puffs(k, c, 2.8, '#b89a70', windowed(t, 0.1, 1.5, 0.5), 18, 9, 0.4);
      shots.forEach(({ at, a }, j) => {
        const edge: P3 = [Math.cos(a) * 2.75, Math.sin(a) * 2.75, 1];
        const far: P3 = [Math.cos(a) * 7, Math.sin(a) * 7, 1.6];
        const fly = arcPath(far, edge, 0.4);
        const u = (t - at + 0.45) / 0.45;
        if (u > 0 && u < 1) arrow(k, fly(u), fly(Math.min(1, u + 0.03)));
        debris(k, edge, at, '#9b8262', 6, 0.9);
        shock(k, [edge[0], edge[1]], 0.5, at, color, 5);
        void j;
      });
      const left = 8 - shots.filter(({ at }) => t > at).length;
      k.status([1.6, 1.6], `Твердыня: ${left} здоровья`, 0.9, 4.8);
    },
  };
}

function rockControl(): SpellScene {
  const color = '#d9a860';
  const y = 0.5;
  const go = 0.55;
  const hit = 1;
  return {
    color,
    board: 12,
    focus: [-0.2, 0.3],
    zoom: 1.25,
    length: 3.4,
    poster: 0.85,
    shakes: [{ at: hit, power: 0.12 }],
    draw(k, t) {
      prelude(k, [-3.5, y], REACH.near);
      k.strip(-2, 0, 3, 1, windowed(t, 0, 1.4, 0.2), seg(t, 0, 0.5));
      k.mage([-3.5, y]);
      const knock = seg(t, hit, hit + 0.3, easeOut) * 0.35;
      k.foe([0.9 + knock, y], { hits: [hit] });
      k.foe([3.5, y]);
      const rise = seg(t, -0.05, 0.35, easeBack);
      const x = lerp(-2.4, 0, seg(t, go, hit, easeIn));
      if (t < hit) {
        const h = 1.25 * rise;
        k.box(x, y, 0, 0.9, h, '#9b8262', { depth: 0.12 });
        k.box(x - 0.08, y + 0.05, h, 0.55, 0.28 * rise, '#a98f6d', { depth: 0.14 });
        if (t > go) puffs(k, [x - 0.8, y], 0.5, '#b89a70', 0.8, 8, 4, 0.3);
      }
      debris(k, [-2.4, y, 0.1], 0, '#9b8262', 10, 1.1);
      debris(k, [0.2, y, 0.7], hit, '#9b8262', 22, 2.2);
      puffs(k, [0.2, y], 0.9, '#b89a70', windowed(t, hit, hit + 1.1, 0.3), 12, 6, 0.6);
      shock(k, [0.4, y], 1.1, hit, color, 8);
      k.hurt([1.25, y], hit, '{1}');
    },
  };
}

function ruinToShield(): SpellScene {
  const color = '#e0b872';
  const mage: Pt = [-1.5, 0.5];
  const broken = -1.35;
  const bits = Array.from({ length: 16 }, (_, j) => ({
    from: [
      0.9 + (hash(j, 121) - 0.5) * 1.8,
      0.5 + (hash(j, 122) - 0.5) * 2.8,
      0.4 + hash(j, 124) * 1.1,
    ] as P3,
    size: 0.17 + hash(j, 123) * 0.13,
    a: (j / 16) * Math.PI * 2,
  }));
  return {
    color,
    board: 10,
    focus: [0, 0.2],
    zoom: 1.35,
    lead: 2.9,
    length: 3.5,
    reaction: true,
    poster: 0.9,
    shakes: [{ at: broken, power: 0.12 }],
    draw(k, t) {
      prelude(k, mage, 0, 2.9);
      k.mage(mage);
      const chop = seg(t, broken - 0.25, broken, easeIn) - seg(t, broken + 0.2, broken + 0.6);
      const foe: Pt = [lerp(4.5, 1.7, seg(t, -2.5, -1.7)) + seg(t, 0, 0.4) * 0.8, 0.5];
      k.foe(foe);
      sword(k, [foe[0] - 0.45, 0.8, 0.5], lerp(-1.4, -3, chop));
      sweep(k, foe, 0.6, 1.3, 2.4, 2, broken - 0.1, TEAM.ink, 0.35);
      if (t < broken) for (const y of [-0.5, 0.5, 1.5]) k.box(0.5, y, 0, 0.94, 1.4, '#9b8262');
      debris(k, [0.5, 0.5, 0.8], broken, '#9b8262', 12, 1.8);
      if (t >= broken) {
        bits.forEach((b, j) => {
          const u = seg(t, j * 0.02, 0.55 + j * 0.03);
          const a = b.a + t * 1.7;
          const hang: P3 = [b.from[0], b.from[1], b.from[2] + Math.sin(t * 2 + j) * 0.05];
          const goal: P3 = [
            mage[0] + Math.cos(a) * 0.85,
            mage[1] + Math.sin(a) * 0.85,
            0.35 + (j % 3) * 0.2,
          ];
          const q = hang.map((v, i) => lerp(v, goal[i], u)) as P3;
          k.box(...q, b.size, b.size, mix('#9b8262', color, u * 0.6));
        });
      }
      const shut = seg(t, 0.8, 1.1);
      k.lamp(...mage, 0.4, color, shut * 0.8);
      k.spot(mage, shut * (1 - seg(t, 3, 3.3)));
      shock(k, mage, 1.3, 1, color, 8);
      k.status(mage, 'Защита +1', 1.1, 3.3);
    },
  };
}

export const earthScenes: Record<string, () => SpellScene> = {
  'земляная-тюрьма': earthPrison,
  твердыня: stronghold,
  'управление-скалой': rockControl,
  'разрушение-в-защиту': ruinToShield,
};
