import { REACH, shade, type P3, type Pt } from '../stage';
import {
  blend,
  arcPath,
  beam,
  glow,
  orb,
  embers,
  shock,
  ripple,
  heat,
  blast,
  puffs,
  debris,
  prelude,
} from '../fx';
import { lerp, easeIn, easeOut, easeBack, seg, windowed, hash, phase } from '../timing';
import type { SpellScene } from '../types';

function poisonCloud(): SpellScene {
  const color = '#93dc55';
  const mage: Pt = [-3.5, 2.5];
  const c: Pt = [2, -2];
  const first = 1.3;
  const second = 2.9;
  const both = 4.2;
  return {
    color,
    board: 16,
    focus: [-0.1, -0.2],
    zoom: 1.05,
    length: 6,
    poster: 3,
    draw(k, t) {
      prelude(k, mage, REACH.medium);
      const alive = windowed(t, 0.05, 5.7, 0.4);
      const grow = seg(t, 0, 0.9, easeOut);
      k.area(c, REACH.smallArea, windowed(t, -0.6, 5.7, 0.3), seg(t, -0.6, 0));
      k.tint = (x, y) => (Math.hypot(x - c[0], y - c[1]) < 2.3 ? [color, alive * 0.18] : null);
      k.mage(mage);
      const inside: Pt = [1.5, -1.5];
      const guest = blend([5.5, -5.5], [2.5, -2.5], seg(t, 1.6, 2.5));
      k.foe(inside, { hits: [first, both], tint: [color, seg(t, first, first + 0.4) * 0.45] });
      k.foe(guest, { hits: [second, both], tint: [color, seg(t, second, second + 0.4) * 0.45] });
      k.lamp(...c, 0.4, color, alive * 0.7);
      puffs(k, c, REACH.smallArea * grow, color, alive, 34, 41, 0.8);
      embers(k, [...c, 0.1], 1.9, '#d6f7b0', alive, 16);
      shock(k, c, 2.2, 0.02, color, 12);
      k.hurt(inside, first, '{1}', { life: 1.4 });
      k.hurt(guest, second, '{1}', { life: 1.2 });
      k.hurt(inside, both, '{1}', { life: 1.4 });
      k.hurt(guest, both, '{1}', { life: 1.4 });
      k.status(mage, 'Концентрация', 0.4, 5.7);
    },
  };
}

function poisonDevourer(): SpellScene {
  const color = '#7fd14a';
  const mage: Pt = [-3.5, 2.5];
  const foe: Pt = [2.5, -2.5];
  const other: Pt = [3.5, -0.5];
  const arrive = 1;
  const bites = [1.3, 1.7, 2.1];
  const boom = 2.9;
  const tones = ['#c6e34f', '#6c8cff', '#d06bff'];
  const path = arcPath([-3, 2, 0.7], [1.75, -1.75, 0.55], 0.5);
  return {
    color,
    board: 18,
    focus: [0, -0.2],
    zoom: 1,
    length: 5,
    poster: 1.75,
    shakes: [{ at: boom, power: 0.16 }],
    draw(k, t) {
      k.lift = ripple(t, foe, REACH.small, boom, 0.4);
      k.tint = heat(t, foe, REACH.small, boom, color, '#2c4a1c', 2);
      prelude(k, mage, REACH.medium);
      const eaten = bites.filter((at) => t >= at).length;
      const alive = 1 - seg(t, boom, boom + 0.08);
      k.mage(mage);
      k.foe(foe, { hits: bites, alpha: alive, tint: ['#8fbf3f', 0.35] });
      k.foe(other, { hits: [boom + 0.12] });
      tones.forEach((tone, j) => {
        const a = t * 1.8 + (j / 3) * Math.PI * 2;
        const u = seg(t, bites[j] - 0.22, bites[j], easeIn);
        const at: P3 = [foe[0] + Math.cos(a) * 0.8, foe[1] + Math.sin(a) * 0.8, 0.75];
        const q = at.map((v, i) => lerp(v, [1.85, -1.85, 0.55][i], u)) as P3;
        orb(k, q, 0.14 * (1 - seg(t, bites[j] - 0.03, bites[j])), tone);
      });
      // The living clot with a mouth.
      const born = seg(t, -0.7, 0.2, easeOut);
      const swell = seg(t, bites[2] + 0.2, boom, easeIn);
      const size = (0.34 + eaten * 0.09 + swell * 0.6) * born * alive;
      const u = seg(t, 0.2, arrive);
      const at = path(u);
      if (size > 0.02) {
        const bite =
          t > arrive - 0.2 && t < bites[2] + 0.1
            ? Math.abs(Math.sin((t - bites[0]) * Math.PI * 2.5))
            : 0.3;
        k.lamp(...at, color, 0.6 + swell);
        glow(k, at, size * 3, color, 0.6);
        if (u > 0 && u < 1)
          beam(
            k,
            [0.2, 0.13, 0.06, 0].map((d) => path(Math.max(0, u - d))),
            color,
            0.3,
            0.5,
            undefined,
            false,
          );
        k.add(at[0] + at[1] + 1, () => {
          const { ctx } = k;
          ctx.translate(...k.p(...at));
          const open = 0.12 + bite * 0.6 * (1 - swell);
          ctx.fillStyle = shade(color, -0.35);
          ctx.beginPath();
          ctx.moveTo(-size * 0.2, 0);
          ctx.arc(0, 0, size, open, Math.PI * 2 - open);
          ctx.fill();
          ctx.fillStyle = shade(color, 0.05);
          ctx.beginPath();
          ctx.arc(-size * 0.18, -size * 0.22, size * 0.62, 0, 7);
          ctx.fill();
          ctx.fillStyle = '#f2ffe0';
          for (const s of [-1, 1]) {
            for (let j = 1; j <= 3; j++) {
              const d = -size * 0.2 + (j / 4) * size * 1.15;
              const jaw = (s * Math.sin(open) * size * j) / 4;
              k.poly(
                [
                  [d - 0.06, jaw],
                  [d + 0.06, jaw],
                  [d, jaw - s * 0.14 * (1 - swell)],
                ],
                '#f2ffe0',
              );
            }
          }
          ctx.beginPath();
          ctx.arc(-size * 0.05, -size * 0.52, size * 0.15, 0, 7);
          ctx.fill();
        });
      }
      k.hurt(foe, bites[0], `{1} × ${Math.max(1, eaten)}`, { life: boom - bites[0] });
      blast(k, foe, REACH.small, boom, color, 22);
      puffs(k, foe, 2.6, color, windowed(t, boom, boom + 2, 0.4), 28, 70, 0.9);
      k.hurt(other, boom + 0.15, '{2} × 3', { life: 1.8 });
    },
  };
}

function blastMushrooms(): SpellScene {
  const color = '#c3dc55';
  const mage: Pt = [-2.5, 1.5];
  const patches: Pt[] = [
    [-0.5, -0.5],
    [-3.5, -0.5],
    [-0.5, 2.5],
  ];
  const boom = 2.4;
  const trap = patches[0];
  return {
    color,
    board: 12,
    focus: [0, -0.1],
    zoom: 1.2,
    length: 4.5,
    poster: boom + 0.2,
    shakes: [{ at: boom, power: 0.14 }],
    draw(k, t) {
      k.lift = ripple(t, trap, 1.6, boom, 0.4);
      k.tint = heat(t, trap, 1.2, boom, color, '#3c4a1c', 1.8);
      prelude(k, mage, REACH.small);
      k.mage(mage);
      patches.forEach((p, n) => {
        debris(k, [...p, 0.05], n * 0.15, '#6b5a45', 6, 0.7);
        if (n === 0 && t > boom) return;
        for (let j = 0; j < 4; j++) {
          const at = n * 0.15 + j * 0.06;
          const h = seg(t, at, at + 0.35, easeBack);
          if (h <= 0) continue;
          const x = p[0] + (j % 2 ? 0.2 : -0.2) + (hash(j, n) - 0.5) * 0.1;
          const y = p[1] + (j > 1 ? 0.2 : -0.2);
          const pulse =
            1 + Math.sin(t * 5 + j + n) * 0.08 + (n === 0 ? seg(t, boom - 0.25, boom) * 0.4 : 0);
          k.box(x, y, 0, 0.1, 0.2 * h, '#efe6cf');
          k.box(x, y, 0.2 * h, 0.27 * h * pulse, 0.13 * h * pulse, j % 2 ? color : '#a06fd6', {
            depth: 0.12,
          });
        }
        k.lamp(...p, 0.2, color, 0.3 * seg(t, n * 0.15, n * 0.15 + 0.4));
      });
      const walk = seg(t, 0.8, boom, (u) => u);
      const hop = t < boom && walk > 0 ? Math.abs(Math.sin(t * 8)) * 0.12 : 0;
      const push = seg(t, boom, boom + 0.35, easeOut) * 0.4;
      const lead = blend([2.7, -3.7], trap, walk);
      const mate = blend([3.7, -4.7], [0.5, -1.5], walk);
      k.foe([lead[0] + push, lead[1] - push], { hits: [boom], z: hop });
      k.foe([mate[0] + push, mate[1] - push], { hits: [boom], z: hop });
      blast(k, trap, 1.2, boom, color, 18);
      puffs(k, trap, 1.5, color, windowed(t, boom, boom + 1.8, 0.4), 24, 77, 0.8);
      k.say(lead, 'О, грибочки!', 1.1, boom - 0.05, '#e2604f');
      k.hurt([lead[0] + push, lead[1] - push], boom, '{1}');
      k.hurt([mate[0] + push, mate[1] - push], boom + 0.08, '{1}');
    },
  };
}

function sleepParalysis(): SpellScene {
  const color = '#7f9bff';
  const mage: Pt = [-3.5, 2.5];
  const foe: Pt = [2.5, -2.5];
  const asleep = 1.2;
  return {
    color,
    board: 16,
    focus: [-0.2, -0.3],
    zoom: 1.08,
    length: 4.8,
    poster: 2.8,
    draw(k, t) {
      prelude(k, mage, REACH.medium);
      const sleep = seg(t, asleep, asleep + 0.6);
      const dream = windowed(t, 1.9, 4.5, 0.5);
      k.tint = (x, y) => {
        const d = Math.hypot(x - foe[0], y - foe[1]);
        return dream > 0 && d < 4.5 ? ['#0b0d22', dream * 0.75 * (1 - d / 5)] : null;
      };
      k.spot(foe, windowed(t, -0.6, 4.5, 0.3));
      k.mage(mage);
      k.foe(foe, {
        tint: [color, sleep * 0.55],
        height: 1 - sleep * 0.45 + Math.sin(t * 1.8) * 0.03 * sleep,
      });
      k.lamp(...foe, 0.4, color, seg(t, 0.8, asleep) * 0.5);
      const path = arcPath([-3, 2, 0.6], [...foe, 0.4], 0.6, 0.4);
      const flow = windowed(t, 0, 1.7, 0.3);
      for (let j = 0; j < 20; j++) {
        const u = phase(t * 0.8 + j / 20);
        if (u > seg(t, 0, 0.8) || u < seg(t, 1.1, 1.6)) continue;
        const q = path(u);
        puffs(k, [q[0], q[1]], 0.12, color, flow * 0.9, 1, 200 + j, q[2]);
      }
      puffs(k, foe, 0.9, color, windowed(t, 0.8, 4.6, 0.4) * 0.8, 14, 61, 0.7);
      // Nightmare: something watches from the dark.
      const eyes: P3[] = [
        [foe[0] - 1.7, foe[1] - 0.6, 1.2],
        [foe[0] - 0.7, foe[1] - 1.7, 1.5],
        [foe[0] + 0.6, foe[1] - 1.5, 0.9],
      ];
      eyes.forEach((at, j) => {
        const open = seg(t, 2.1 + j * 0.25, 2.4 + j * 0.25) * dream;
        const blink = phase(t * 0.6 + j * 0.3) > 0.92 ? 0.15 : 1;
        for (const s of [-1, 1]) {
          const q: P3 = [at[0] + s * 0.14, at[1] - s * 0.14, at[2]];
          glow(k, q, 0.4, '#ff4d6d', open * 0.7);
          k.add(q[0] + q[1] + 1, () => {
            const { ctx } = k;
            ctx.globalAlpha = open;
            ctx.fillStyle = '#ff6d86';
            ctx.beginPath();
            ctx.ellipse(...k.p(...q), 0.11, 0.055 * blink, s * 0.35, 0, 7);
            ctx.fill();
          });
        }
      });
      for (let j = 0; j < 3; j++) {
        const u = phase(t * 0.45 + j / 3);
        k.add(1000, () => {
          const [x, y] = k.p(...foe, 0.8 + u * 1.2);
          k.text(
            x + 0.6 + u * 0.5,
            y,
            'Z',
            0.26 + u * 0.24,
            '#c9d4ff',
            Math.sin(Math.PI * u) * sleep,
          );
        });
      }
      shock(k, foe, 1.1, asleep, color, 6);
      k.status(foe, 'Сон', asleep + 0.2, 4.6);
    },
  };
}

export const poisonScenes: Record<string, () => SpellScene> = {
  'облако-яда': poisonCloud,
  'яд-поглотитель': poisonDevourer,
  'взрывные-грибы': blastMushrooms,
  'сонный-паралич': sleepParalysis,
};
