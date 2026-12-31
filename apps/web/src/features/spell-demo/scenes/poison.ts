import { snore } from '../props';
import { CELLS, shade, type P3, type Pt } from '../stage';
import {
  blend,
  arcPath,
  arrowTo,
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
import { remedyScenes } from './remedies';
import { toxinScenes } from './toxins';

const GOLD = '#f2c14e';

function poisonCloud(): SpellScene {
  const color = '#93dc55';
  const mage: Pt = [-4.4, 3.6];
  const c: Pt = [1.5, -1.5];
  const r = CELLS.smallArea;
  const first = 1.4;
  const second = 2.9;
  const both = 4.4;
  const end = 5.9;
  return {
    color,
    board: 22,
    focus: [-0.9, -0.7],
    zoom: 0.95,
    length: end + 0.2,
    crit: true,
    poster: 3.1,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: first - 0.2, label: 'Каждый ход: Концентрация', actions: 1 },
      ]);
      prelude(k, mage);
      const alive = windowed(t, 0.05, end + 1, 0.4);
      const grow = seg(t, 0, 0.9, easeOut);
      k.area(c, r, windowed(t, -0.6, end + 1, 0.3), seg(t, -0.6, 0));
      k.tint = (x, y) =>
        Math.hypot(x - c[0], y - c[1]) < r + 0.4 ? [color, alive * 0.2 * grow] : null;
      k.mage(mage);
      const inside: Pt = [0.5, 0.5];
      // The second one walks into the fog and stays there.
      const guest = blend([7.5, -5.5], [3.2, -2.2], seg(t, 1.5, second - 0.2));
      k.foe(inside, { hits: [first, both], tint: [color, seg(t, first, first + 0.4) * 0.45] });
      k.foe(guest, { hits: [second, both], tint: [color, seg(t, second, second + 0.4) * 0.45] });
      k.lamp(...c, 0.4, color, alive * 0.8);
      puffs(k, c, r * grow, color, alive * 0.9, 70, 41, 0.8);
      embers(k, [...c, 0.1], r * 0.9, '#d6f7b0', alive, 22);
      shock(k, c, r + 0.5, 0.02, color, 16);
      k.badges(inside, [{ icon: 'hit', at: first, until: end }], 0.25);
      k.badges(guest, [{ icon: 'hit', at: second, until: end }], 0.25);
      const words = k.crit ? 'первый урон ядом, дальше 2d4' : 'ядом в конце каждого хода жертвы';
      k.tell(inside, first, end, 'hit', '{1}', words);
      k.tell(guest, second, end, 'wave', 'Вошёл в облако', 'и тоже получает урон');
      k.tell(c, both, end, 'gear', 'До 10 раундов', 'пока облако поддерживают', '#8d96a3');
    },
  };
}

function poisonDevourer(): SpellScene {
  const color = '#7fd14a';
  const mage: Pt = [-3.4, 3.2];
  const foe: Pt = [2.5, -2.5];
  const other: Pt = [5.8, 0.2];
  const arrive = 1;
  const bites = [1.3, 1.7, 2.1];
  const boom = 2.9;
  const tones = ['#c6e34f', '#6c8cff', '#d06bff'];
  const path = arcPath([-2.8, 2.6, 0.8], [1.5, -1.5, 0.75], 0.7);
  return {
    color,
    board: 24,
    focus: [0.7, -1.2],
    zoom: 0.9,
    length: 5.6,
    crit: true,
    poster: 1.75,
    shakes: [{ at: boom, power: 0.16 }],
    draw(k, t) {
      k.lift = ripple(t, foe, CELLS.small, boom, 0.5);
      k.tint = heat(t, foe, CELLS.small, boom, color, '#2c4a1c', 2);
      k.introUntil = 0;
      prelude(k, mage);
      k.units(mage, 3, t > 0 ? 1 : 3, 'will', windowed(t, -1.4, 0.9, 0.25));
      const last = 5.4;
      const eaten = bites.filter((at) => t >= at).length;
      const alive = 1 - seg(t, boom, boom + 0.08);
      k.mage(mage);
      k.foe(foe, { hits: bites, alpha: alive, tint: ['#8fbf3f', 0.35] });
      k.foe(other, { hits: [boom + 0.12] });
      k.area(foe, CELLS.small, windowed(t, boom - 0.5, boom + 0.9, 0.2), seg(t, boom - 0.5, boom));
      tones.forEach((tone, j) => {
        const a = t * 1.8 + (j / 3) * Math.PI * 2;
        const u = seg(t, bites[j] - 0.22, bites[j], easeIn);
        const at: P3 = [foe[0] + Math.cos(a) * 0.95, foe[1] + Math.sin(a) * 0.95, 0.85];
        const q = at.map((v, i) => lerp(v, [1.7, -1.7, 0.7][i], u)) as P3;
        orb(k, q, 0.2 * (1 - seg(t, bites[j] - 0.03, bites[j])), tone);
      });
      // The living clot with a mouth.
      const born = seg(t, -0.7, 0.2, easeOut);
      const swell = seg(t, bites[2] + 0.2, boom, easeIn);
      const size = (0.5 + eaten * 0.13 + swell * 0.7) * born * alive;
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
      k.badges(foe, [{ icon: 'hit', at: bites[0], until: boom }], 0.7);
      k.badges(other, [{ icon: 'hit', at: boom + 0.12, until: last }]);
      k.tell(
        foe,
        bites[0],
        last,
        'hit',
        `{1} × ${Math.max(1, eaten)}`,
        'ядом за каждый поглощённый яд',
      );
      blast(k, foe, 3, boom, color, 22);
      puffs(k, foe, 4.5, color, windowed(t, boom, boom + 2.2, 0.4), 44, 70, 0.9);
      k.tell(other, boom + 0.12, last, 'flame', '2d4 × 3', 'если цель умирает: всем на Малой');
    },
  };
}

function blastMushrooms(): SpellScene {
  const color = '#c3dc55';
  const mage: Pt = [-3.5, 3];
  const patches: Pt[] = [
    [0.5, -0.5],
    [-3.5, -1.5],
    [0.5, 3.5],
  ];
  const boom = 2.4;
  const trap = patches[0];
  return {
    color,
    board: 16,
    focus: [-0.3, -0.5],
    zoom: 1.15,
    length: 5,
    crit: true,
    poster: boom + 0.2,
    shakes: [{ at: boom, power: 0.14 }],
    draw(k, t) {
      k.lift = ripple(t, trap, CELLS.near + 0.6, boom, 0.4);
      k.tint = heat(t, trap, 1.2, boom, color, '#3c4a1c', 1.8);
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1, label: 'Враг наступает', actions: 0 },
      ]);
      prelude(k, mage, CELLS.small);
      k.area(trap, CELLS.near, windowed(t, boom - 0.2, boom + 1.2, 0.15));
      const last = 4.8;
      k.mage(mage);
      patches.forEach((p, n) => {
        debris(k, [...p, 0.05], n * 0.15, '#6b5a45', 6, 0.7);
        if (n === 0 && t > boom) return;
        for (let j = 0; j < 4; j++) {
          const big = 1.6;
          const at = n * 0.15 + j * 0.06;
          const h = seg(t, at, at + 0.35, easeBack);
          if (h <= 0) continue;
          const x = p[0] + (j % 2 ? 0.26 : -0.26) + (hash(j, n) - 0.5) * 0.1;
          const y = p[1] + (j > 1 ? 0.26 : -0.26);
          const pulse =
            1 + Math.sin(t * 5 + j + n) * 0.08 + (n === 0 ? seg(t, boom - 0.25, boom) * 0.4 : 0);
          k.box(x, y, 0, 0.1 * big, 0.2 * h * big, '#efe6cf');
          k.box(
            x,
            y,
            0.2 * h * big,
            0.27 * h * pulse * big,
            0.13 * h * pulse * big,
            j % 2 ? color : '#a06fd6',
            {
              depth: 0.12,
            },
          );
        }
        k.lamp(...p, 0.2, color, 0.3 * seg(t, n * 0.15, n * 0.15 + 0.4));
      });
      const walk = seg(t, 0.8, boom, (u) => u);
      const hop = t < boom && walk > 0 ? Math.abs(Math.sin(t * 8)) * 0.12 : 0;
      const push = seg(t, boom, boom + 0.35, easeOut) * 0.4;
      const lead = blend([3.9, -3.9], trap, walk);
      const mate = blend([5.1, -5.1], [1.8, -1.8], walk);
      k.foe([lead[0] + push, lead[1] - push], { hits: [boom], z: hop });
      k.foe([mate[0] + push, mate[1] - push], { hits: [boom], z: hop });
      blast(k, trap, k.crit ? 1.8 : 1.3, boom, color, 18);
      puffs(k, trap, 2.3, color, windowed(t, boom, boom + 1.8, 0.4), 24, 77, 0.8);
      k.say(lead, 'О, грибочки!', 1.1, boom - 0.05, '#e2604f');
      k.badges([lead[0] + push, lead[1] - push], [{ icon: 'hit', at: boom, until: last }]);
      k.badges([mate[0] + push, mate[1] - push], [{ icon: 'hit', at: boom, until: last }]);
      k.tell(mage, 0.5, last, 'gear', 'До 3 групп', 'на Малой, и не больше 6 сразу', '#8d96a3');
      k.tell(trap, boom, last, 'hit', '{1}', 'урон ядом всем в Ближней Области');
    },
  };
}

function sleepParalysis(): SpellScene {
  const color = '#7f9bff';
  const mage: Pt = [-2.5, 2.5];
  const foe: Pt = [2.5, -1.5];
  const asleep = 1.2;
  const hit = 4.1;
  const end = 5.6;
  return {
    color,
    board: 16,
    focus: [-0.8, -1.2],
    zoom: 1.3,
    length: end + 0.2,
    crit: true,
    poster: 2.8,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      // Any damage ends the dream; a critical success forgives the first blow.
      const wake = k.crit ? 0 : seg(t, hit, hit + 0.3);
      const sleep = seg(t, asleep, asleep + 0.6) * (1 - wake);
      const dream = windowed(t, 1.9, end + 1, 0.5) * (1 - wake);
      k.tint = (x, y) => {
        const d = Math.hypot(x - foe[0], y - foe[1]);
        return dream > 0 && d < 4.5 ? ['#0b0d22', dream * 0.75 * (1 - d / 5)] : null;
      };
      k.spot(foe, windowed(t, -0.6, asleep, 0.3));
      k.mage(mage);
      k.foe(foe, {
        hits: [hit],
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
      puffs(k, foe, 0.9, color, windowed(t, 0.8, end + 1, 0.4) * 0.8 * (1 - wake), 14, 61, 0.7);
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
      snore(k, foe, sleep);
      shock(k, foe, 1.1, asleep, color, 6);
      arrowTo(k, arcPath([5.5, 2.5, 0.8], [...foe, 0.35], 0.6), hit, 0.4);
      shock(k, foe, 0.9, hit, '#ffffff', 8);
      k.badges(foe, [
        { icon: 'off', at: asleep + 0.2, until: k.crit ? end : hit },
        { icon: 'hit', at: hit, until: end, color: '#f4efe6' },
      ]);
      k.tell(foe, asleep + 0.2, end, 'off', 'Сон', 'на 10 минут');
      if (k.crit)
        k.tell(foe, hit, end, 'shield', 'Первый урон не будит', 'цель продолжает спать', GOLD);
      else k.tell(foe, hit, end, 'hit', 'Урон будит', 'любой, и эффект пропадает', '#8d96a3');
    },
  };
}

export const poisonScenes: Record<string, () => SpellScene> = {
  'облако-яда': poisonCloud,
  'яд-поглотитель': poisonDevourer,
  'взрывные-грибы': blastMushrooms,
  'сонный-паралич': sleepParalysis,
  ...toxinScenes,
  ...remedyScenes,
};
