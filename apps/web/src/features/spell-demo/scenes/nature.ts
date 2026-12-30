import {
  bands,
  beam,
  blend,
  debris,
  decay,
  glow,
  halo,
  lightning,
  orb,
  prelude,
  ripple,
  shock,
} from '../fx';
import { easeIn, easeOut, hash, lerp, seg, windowed } from '../timing';
import type { P3, Pt } from '../stage';
import type { SpellScene } from '../types';
import { wildScenes } from './wild';

const GOLD = '#f2c14e';

function chainLightning(): SpellScene {
  const color = '#6fe3ff';
  const mage: Pt = [-4.5, 4];
  // Every next target stands within Near Distance of the one before.
  const line: Pt[] = [
    [0.5, 0.5],
    [1.5, -0.5],
    [2.5, -1.5],
    [2.5, -3.5],
  ];
  const dodger: Pt = [4.5, -3.5];
  const at = (j: number) => 0.2 + j * 0.4;
  const miss = at(4);
  const end = 4;
  return {
    color,
    board: 20,
    focus: [-0.3, -0.6],
    zoom: 0.96,
    length: end + 0.2,
    crit: true,
    poster: at(3) + 0.06,
    shakes: line.map((_, j) => ({ at: at(j), power: 0.06 })),
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const palms: [P3, P3] = [
        [mage[0] + 0.5, mage[1] + 0.35, 0.45],
        [mage[0] + 0.5, mage[1] - 0.75, 0.6],
      ];
      lightning(k, ...palms, color, windowed(t, -1, 0.2, 0.3), 9);
      k.mage(mage);
      line.forEach((p, j) => {
        k.foe(p, { hits: [at(j)], tint: [color, decay(t, at(j), 0.8) * 0.6] });
        const from: P3 = j ? [...line[j - 1], 0.45] : palms[1];
        const alpha = windowed(t, at(j) - 0.03, miss + 0.45, 0.04);
        lightning(k, from, [...p, 0.45], color, alpha, j + 1);
        if (k.crit) lightning(k, from, [...p, 0.45], '#ffffff', alpha, j + 21);
        glow(k, [...p, 0.45], k.crit ? 1.8 : 1.4, color, decay(t, at(j), 0.5));
        shock(k, p, k.crit ? 1.4 : 1, at(j), color, k.crit ? 14 : 8);
        k.badges(p, [{ icon: 'bolt', at: at(j), until: end }]);
      });
      // The first miss breaks the chain, so the last one is safe.
      const dodge = seg(t, miss - 0.05, miss + 0.15, easeOut) * 0.9;
      const away: Pt = [dodger[0] + dodge * 0.3, dodger[1] + dodge];
      k.foe(away);
      lightning(
        k,
        [...line[3], 0.45],
        [...dodger, 0],
        color,
        windowed(t, miss - 0.03, miss + 0.4, 0.05),
        8,
      );
      shock(k, dodger, 0.8, miss, color, 9);
      k.badges(away, [{ icon: 'off', at: miss, until: end, color: '#8d96a3' }]);
      k.tell(line[0], at(0), end, 'bolt', '{2}', 'урон молнией каждому в цепи');
      k.tell(line[0], at(1), end, 'gear', 'До 1d6+2 целей', 'на Ближней друг от друга');
      k.tell(dodger, miss, end, 'off', 'Промах', 'обрывает цепь', '#8d96a3');
    },
  };
}

function thornCage(): SpellScene {
  const color = '#7ddc5a';
  const mage: Pt = [-3.5, 3.5];
  const foe: Pt = [2.5, -1.5];
  const shut = 0.75;
  const ticks = [2.3, 3.6];
  const end = 5;
  const vines = Array.from({ length: 11 }, (_, j) => {
    const a = (j / 11) * Math.PI * 2 + 0.2;
    return (u: number): P3 => {
      const b = a + u * 1.9;
      const r = 1.25 * (1 - u * u * 0.85);
      return [
        foe[0] + Math.cos(b) * r,
        foe[1] + Math.sin(b) * r,
        Math.sin((u * Math.PI) / 1.75) * 1.45,
      ];
    };
  });
  return {
    color,
    board: 18,
    focus: [-0.4, 0.1],
    zoom: 1.1,
    camera: [{ at: 0.9, focus: [1.2, -1.9], zoom: 1.5 }],
    length: end + 0.2,
    crit: true,
    poster: 1.5,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1.6, label: 'Каждый ход: Концентрация', actions: 2 },
      ]);
      k.lift = ripple(t, foe, 1.8, 0, 0.25);
      prelude(k, mage);
      k.spot(foe, windowed(t, -0.6, end + 1, 0.3));
      k.mage(mage);
      const grip = ticks.reduce((v, at) => v + decay(t, at, 0.5), 0);
      k.foe(foe, { hits: [shut, ...ticks], size: 1 - grip * 0.06 });
      k.lamp(...foe, 0.3, color, seg(t, 0, shut) * 0.6 + grip * 0.5);
      vines.forEach((path, j) => {
        const u = seg(t, j * 0.025, shut, easeOut);
        if (u <= 0) return;
        const points = Array.from({ length: 15 }, (_, q): P3 => {
          const p = path((q / 14) * u);
          const s = 1 - grip * 0.14;
          return [foe[0] + (p[0] - foe[0]) * s, foe[1] + (p[1] - foe[1]) * s, p[2]];
        });
        const mid = points[4];
        const depth = mid[0] + mid[1] + (mid[0] + mid[1] > foe[0] + foe[1] ? 0.5 : -0.4);
        const gold = k.crit && j % 3 === 0;
        beam(k, points, '#3f7a34', 0.2, 1, depth, false);
        beam(k, points, gold ? GOLD : color, 0.07, 1, depth + 0.01, false);
        for (let q = 2; q < 14; q += 2) {
          const [a, b, z] = points[q];
          const spike: P3 = [a + (q % 4 ? 0.17 : -0.17), b, z + 0.2];
          beam(k, [[a, b, z], spike], '#d6f7b0', 0.055, seg(u, q / 14, 1), depth + 0.02, false);
        }
      });
      debris(k, [...foe, 0.1], 0.02, '#6b5a45', 14, 1.6);
      [shut, ...ticks].forEach((at) => shock(k, foe, 1.3, at, color, 10));
      k.badges(
        foe,
        [
          { icon: 'hit', at: shut, until: end },
          { icon: 'lock', at: shut + 0.2, until: end },
        ],
        0.65,
      );
      k.tell(foe, shut, end, 'hit', '{1}', 'колющий урон и Обездвиженность');
      k.tell(foe, ticks[0], end, 'hit', '{2} за ход', 'пока терновник сжимается');
      if (k.crit) k.tell(foe, shut + 0.4, end, 'lock', '−2', 'к попыткам освободиться', GOLD);
    },
  };
}

function frogTongue(): SpellScene {
  const color = '#ff86ac';
  const mage: Pt = [-3.5, 3.5];
  const far: Pt = [3.5, -3.5];
  const near: Pt = [-2.3, 2.3];
  const grab = 0.35;
  const pull = 0.8;
  const slam = 1.35;
  const end = 3.4;
  return {
    color,
    board: 18,
    focus: [0, -0.6],
    zoom: 1.12,
    length: end + 0.2,
    crit: true,
    poster: 1.05,
    shakes: [{ at: slam, power: 0.2 }],
    draw(k, t) {
      k.introUntil = 0;
      k.lift = ripple(t, near, k.crit ? 3 : 2.2, slam, k.crit ? 0.8 : 0.5);
      prelude(k, mage);
      const u = seg(t, pull, slam, easeIn);
      const p = blend(far, near, u);
      const z = Math.sin(Math.PI * u) * 2.4;
      const strain = windowed(t, grab, pull, 0.08) * Math.sin(t * 55) * 0.06;
      k.mage(mage);
      const squash = seg(t, slam, slam + 0.08) - seg(t, slam + 0.5, slam + 0.8) * 0.7;
      k.foe(p, { hits: [grab, slam], z, dx: strain, height: 1 - squash * 0.4 });
      const out = seg(t, 0, grab, easeOut);
      const back = seg(t, slam, slam + 0.25);
      const mouth: P3 = [mage[0] + 0.4, mage[1] - 0.4, 0.35];
      const goal: P3 = t > grab ? [p[0], p[1], z + 0.35] : [...far, 0.35];
      const tip = mouth.map((v, i) => lerp(lerp(v, goal[i], out), v, back)) as P3;
      if (out > 0 && back < 1) {
        const line = Array.from({ length: 19 }, (_, j): P3 => {
          const s = j / 18;
          const wob = Math.sin(s * 9 - t * 22) * 0.1 * (1 - out * 0.7);
          return [
            lerp(mouth[0], tip[0], s),
            lerp(mouth[1], tip[1], s),
            lerp(mouth[2], tip[2], s) - Math.sin(Math.PI * s) * 0.14 + wob,
          ];
        });
        beam(k, line, color, 0.34, 1, tip[0] + tip[1] + 0.35);
        orb(k, tip, 0.3, color);
        if (t > grab) bands(k, p, z < 0.1 ? 1 : 0, color);
      }
      shock(k, far, 1, grab, color, 10);
      shock(k, near, 2, slam, '#ffd0e0', 18);
      debris(k, [...near, 0.1], slam, '#5a525e', k.crit ? 20 : 13, 2);
      k.badges(p, [
        { icon: 'hit', at: slam, until: end },
        { icon: 'wave', at: slam + 0.2, until: end },
      ]);
      k.tell(near, slam, end, 'hit', '{1}', 'дробящий урон от удара о землю');
      k.tell(near, slam + 0.3, end, 'wave', 'Притянут', 'к Заклинателю на Ближнюю');
    },
  };
}

function insectSwarm(): SpellScene {
  const color = '#c9dc4a';
  const mage: Pt = [-3.5, 3.5];
  const foe: Pt = [2.5, -1.5];
  const bites = [0.95, 1.2, 1.45, 1.7];
  const gone = 2.3;
  const end = 3.4;
  const bug = (j: number, t: number): P3 => {
    const a = hash(132, j) * Math.PI * 2;
    const r = 0.5 + hash(133, j) * 0.7;
    const b = a + t * (2.6 + hash(134, j) * 3) * (j % 2 ? 1 : -1);
    const from = 0.05 + hash(131, j) * 0.5;
    const u =
      seg(t, from, from + 0.55, easeOut) - seg(t, gone + hash(135, j) * 0.3, gone + 1.1, easeIn);
    const close: P3 = [
      foe[0] + Math.cos(b) * r,
      foe[1] + Math.sin(b) * r,
      0.2 + hash(136, j) * 1.1 + Math.sin(t * 8 + j) * 0.09,
    ];
    const far: P3 = [foe[0] + Math.cos(a) * 7, foe[1] + Math.sin(a) * 7, 2];
    return close.map((v, i) => lerp(far[i], v, u)) as P3;
  };
  return {
    color,
    board: 18,
    focus: [-0.3, 0],
    zoom: 1.15,
    camera: [{ at: 0, focus: [0.8, -1.2], zoom: 1.45 }],
    length: end + 0.2,
    crit: true,
    poster: 1.4,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.spot(foe, windowed(t, -0.5, gone + 0.3, 0.3));
      k.mage(mage);
      const sick = seg(t, bites[0], bites[3]) * 0.4;
      const swat = Math.sin(t * 18) * 0.06 * windowed(t, bites[0], gone, 0.2);
      k.foe(foe, { hits: bites, tint: [color, sick], dx: swat });
      k.lamp(...foe, 0.6, color, windowed(t, 0.5, gone + 0.4, 0.3) * 0.7);
      const alpha = windowed(t, 0.05, gone + 1.1, 0.2);
      const size = 1.3;
      for (let j = 0; j < (k.crit ? 105 : 62); j++) {
        const at = bug(j, t);
        k.add(at[0] + at[1] + 0.3, () => {
          const { ctx } = k;
          const [x, y] = k.p(...at);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffffff90';
          const wing = 0.35 + 0.5 * Math.abs(Math.sin(t * 40 + j));
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(x + side * 0.05, y - 0.05, 0.085, 0.035, -side * wing, 0, 7);
            ctx.fill();
          }
          ctx.fillStyle = j % 3 ? color : '#5f6b22';
          ctx.beginPath();
          ctx.ellipse(x, y, 0.075 * size, 0.045 * size, 0, 0, 7);
          ctx.fill();
        });
      }
      halo(k, foe, 0.04, 1.1, color, windowed(t, 0.6, gone, 0.3) * 0.5, 0.05);
      k.badges(foe, [{ icon: 'hit', at: bites[1], until: end }], 0.4);
      k.tell(foe, bites[1], end, 'hit', '{1}', 'урон ядом от укусов роя');
    },
  };
}

export const natureScenes: Record<string, () => SpellScene> = {
  'цепь-молний': chainLightning,
  'терновая-клетка': thornCage,
  'язык-лягушки': frogTongue,
  'рой-насекомых': insectSwarm,
  ...wildScenes,
};
