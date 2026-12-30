import { REACH, type P3, type Pt } from '../stage';
import {
  blend,
  decay,
  beam,
  glow,
  orb,
  shock,
  ripple,
  lightning,
  bands,
  debris,
  prelude,
} from '../fx';
import { lerp, easeIn, easeOut, seg, windowed, hash } from '../timing';
import type { SpellScene } from '../types';

function chainLightning(): SpellScene {
  const color = '#6fe3ff';
  const mage: Pt = [-4.5, 2.5];
  const line: Pt[] = [
    [0.5, -2.5],
    [1.5, -2.5],
    [1.5, -3.5],
    [2.5, -4.5],
  ];
  const dodger: Pt = [3.5, -4.5];
  const at = (j: number) => 0.2 + j * 0.42;
  const miss = at(4);
  return {
    color,
    board: 18,
    focus: [0, -1],
    zoom: 0.95,
    length: 4.4,
    poster: at(3) + 0.06,
    draw(k, t) {
      prelude(k, mage, REACH.medium);
      lightning(k, [-4.1, 2.9, 0.3], [-4.1, 2.1, 0.5], color, windowed(t, -1, 0.2, 0.3), 9);
      k.mage(mage);
      line.forEach((p, j) => {
        k.foe(p, { hits: [at(j)], tint: [color, decay(t, at(j), 0.8) * 0.6] });
        const from: P3 = j ? [...line[j - 1], 0.45] : [-4.1, 2.1, 0.5];
        lightning(
          k,
          from,
          [...p, 0.45],
          color,
          windowed(t, at(j) - 0.03, miss + 0.45, 0.04),
          j + 1,
        );
        glow(k, [...p, 0.45], 1.3, color, decay(t, at(j), 0.5));
        shock(k, p, 0.8, at(j), color, 7);
        k.hurt(p, at(j), '{2}', { z: [1.7, 1.55, 2.1, 2.2][j], life: 1.6 });
      });
      const dodge = seg(t, miss - 0.05, miss + 0.15, easeOut);
      k.foe([dodger[0] + dodge, dodger[1] + dodge * 0.2]);
      k.foe([5.5, -3.5]);
      lightning(
        k,
        [...line[3], 0.45],
        [...dodger, 0],
        color,
        windowed(t, miss - 0.03, miss + 0.4, 0.05),
        8,
      );
      shock(k, dodger, 0.6, miss, color, 7);
      k.hurt([4.5, -4.3], miss, 'Мимо', { kind: '' });
    },
  };
}

function thornCage(): SpellScene {
  const color = '#7ddc5a';
  const mage: Pt = [-3.5, 2.5];
  const foe: Pt = [2.5, -2.5];
  const shut = 0.75;
  const ticks = [2.4, 3.5];
  const vines = Array.from({ length: 8 }, (_, j) => {
    const a = (j / 8) * Math.PI * 2 + 0.2;
    return (u: number): P3 => {
      const b = a + u * 1.9;
      const r = 1.05 * (1 - u * u * 0.85);
      return [
        foe[0] + Math.cos(b) * r,
        foe[1] + Math.sin(b) * r,
        Math.sin((u * Math.PI) / 1.75) * 1.25,
      ];
    };
  });
  return {
    color,
    board: 16,
    focus: [-0.2, 0],
    zoom: 1.08,
    length: 5,
    poster: 1.2,
    draw(k, t) {
      k.lift = ripple(t, foe, 1.4, 0, 0.18);
      prelude(k, mage, REACH.medium);
      k.spot(foe, windowed(t, -0.6, 4.7, 0.3));
      k.mage(mage);
      k.foe(foe, { hits: [shut, ...ticks] });
      const alive = 1 - seg(t, 4.5, 4.9);
      k.lamp(...foe, 0.3, color, seg(t, 0, shut) * alive * 0.5);
      vines.forEach((path, j) => {
        const u = seg(t, j * 0.03, shut, easeOut);
        if (u <= 0) return;
        const points = Array.from({ length: 15 }, (_, q) => path((q / 14) * u));
        const mid = points[4];
        const depth = mid[0] + mid[1] + (mid[0] + mid[1] > foe[0] + foe[1] ? 0.5 : -0.4);
        beam(k, points, '#3f7a34', 0.17, alive, depth, false);
        beam(k, points, color, 0.06, alive, depth + 0.01, false);
        for (let q = 2; q < 14; q += 2) {
          const [a, b, z] = points[q];
          beam(
            k,
            [
              [a, b, z],
              [a + (q % 4 ? 0.12 : -0.12), b, z + 0.16],
            ],
            '#d6f7b0',
            0.045,
            alive * seg(u, q / 14, 1),
            depth + 0.02,
            false,
          );
        }
      });
      debris(k, [...foe, 0.1], 0.02, '#6b5a45', 12, 1.3);
      shock(k, foe, 1, shut, color, 8);
      k.hurt(foe, shut, '{1}', { life: 1.4 });
      ticks.forEach((at) => k.hurt(foe, at, '{2}', { life: 0.95 }));
      k.status(foe, 'Обездвиженность', shut + 0.15, 4.7);
      k.status(mage, 'Концентрация', 0.8, 4.7);
    },
  };
}

function frogTongue(): SpellScene {
  const color = '#ff86ac';
  const mage: Pt = [-3.5, 2.5];
  const far: Pt = [2.5, -2.5];
  const near: Pt = [-2.5, 1.5];
  const grab = 0.3;
  const pull = 0.75;
  const slam = 1.25;
  return {
    color,
    board: 16,
    focus: [-0.4, -0.4],
    zoom: 1.08,
    length: 3.5,
    poster: 0.95,
    shakes: [{ at: slam, power: 0.14 }],
    draw(k, t) {
      k.lift = ripple(t, near, 1.8, slam, 0.4);
      prelude(k, mage, REACH.medium);
      const u = seg(t, pull, slam, easeIn);
      const p = blend(far, near, u);
      const z = Math.sin(Math.PI * u) * 2;
      const strain = windowed(t, grab, pull, 0.08) * Math.sin(t * 55) * 0.05;
      k.mage(mage);
      k.foe(p, { hits: [grab, slam], z, dx: strain, height: 1 - seg(t, slam, slam + 0.1) * 0.35 });
      const out = seg(t, 0, grab, easeOut);
      const back = seg(t, slam, slam + 0.25);
      const mouth: P3 = [-3.1, 2.1, 0.35];
      const goal: P3 = t > grab ? [p[0], p[1], z + 0.35] : [...far, 0.35];
      const tip = mouth.map((v, i) => lerp(lerp(v, goal[i], out), v, back)) as P3;
      if (out > 0 && back < 1) {
        const line = Array.from({ length: 15 }, (_, j): P3 => {
          const s = j / 14;
          const wob = Math.sin(s * 9 - t * 22) * 0.07 * (1 - out * 0.7);
          return [
            lerp(mouth[0], tip[0], s),
            lerp(mouth[1], tip[1], s),
            lerp(mouth[2], tip[2], s) - Math.sin(Math.PI * s) * 0.12 + wob,
          ];
        });
        beam(k, line, color, 0.24, 1, tip[0] + tip[1] + 0.35);
        orb(k, tip, 0.22, color);
        if (t > grab) bands(k, p, z < 0.1 ? 1 : 0, color);
      }
      shock(k, far, 0.8, grab, color, 9);
      shock(k, near, 1.4, slam, '#ffd0e0', 12);
      debris(k, [...near, 0.1], slam, '#5a525e', 12, 1.6);
      k.hurt(near, slam, '{1}');
    },
  };
}

function insectSwarm(): SpellScene {
  const color = '#c9dc4a';
  const foe: Pt = [2.5, -2.5];
  const bites = [0.95, 1.2, 1.45, 1.7];
  const gone = 2.3;
  const bug = (j: number, t: number): P3 => {
    const a = hash(132, j) * Math.PI * 2;
    const r = 0.5 + hash(133, j) * 0.55;
    const b = a + t * (2.6 + hash(134, j) * 3) * (j % 2 ? 1 : -1);
    const from = 0.05 + hash(131, j) * 0.5;
    const u =
      seg(t, from, from + 0.55, easeOut) - seg(t, gone + hash(135, j) * 0.3, gone + 1.1, easeIn);
    const close: P3 = [
      foe[0] + Math.cos(b) * r,
      foe[1] + Math.sin(b) * r,
      0.2 + hash(136, j) * 0.95 + Math.sin(t * 8 + j) * 0.09,
    ];
    const far: P3 = [foe[0] + Math.cos(a) * 7, foe[1] + Math.sin(a) * 7, 2];
    return close.map((v, i) => lerp(far[i], v, u)) as P3;
  };
  return {
    color,
    board: 16,
    focus: [-0.2, 0],
    zoom: 1.08,
    length: 3.4,
    poster: 1.4,
    draw(k, t) {
      prelude(k, [-3.5, 2.5], REACH.medium);
      k.spot(foe, windowed(t, -0.5, 2.6, 0.3));
      k.mage([-3.5, 2.5]);
      const sick = seg(t, bites[0], bites[3]) * 0.4;
      k.foe(foe, { hits: bites, tint: [color, sick] });
      k.lamp(...foe, 0.6, color, windowed(t, 0.5, gone + 0.4, 0.3) * 0.6);
      const alpha = windowed(t, 0.05, gone + 1.1, 0.2);
      for (let j = 0; j < 55; j++) {
        const at = bug(j, t);
        k.add(at[0] + at[1] + 0.3, () => {
          const { ctx } = k;
          const [x, y] = k.p(...at);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffffff80';
          const wing = 0.05 + 0.05 * Math.abs(Math.sin(t * 40 + j));
          ctx.beginPath();
          ctx.ellipse(x, y - 0.04, 0.05, wing, 0, 0, 7);
          ctx.fill();
          ctx.fillStyle = j % 3 ? color : '#5f6b22';
          ctx.beginPath();
          ctx.ellipse(x, y, 0.075, 0.045, 0, 0, 7);
          ctx.fill();
        });
      }
      k.hurt(foe, bites[1], '{1}', { life: 1.6 });
      k.say(foe, 'Кыш! Кыш!', 2.75, 3.25);
    },
  };
}

export const natureScenes: Record<string, () => SpellScene> = {
  'цепь-молний': chainLightning,
  'терновая-клетка': thornCage,
  'язык-лягушки': frogTongue,
  'рой-насекомых': insectSwarm,
};
