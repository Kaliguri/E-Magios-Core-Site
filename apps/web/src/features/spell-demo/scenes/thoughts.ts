import {
  arcPath,
  beam,
  blast,
  blend,
  dart,
  debris,
  decay,
  embers,
  glow,
  halo,
  orb,
  prelude,
  rune,
  shard,
  shock,
  sweep,
  tetherLight,
} from '../fx';
import { slab } from '../machines';
import { stars, tree } from '../props';
import { CELLS, mix, TEAM, type P3, type Pt, type Stage } from '../stage';
import { clamp01, easeBack, easeIn, easeOut, hash, lerp, phase, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Mind magic that guards, connects and remembers. */

const color = '#c07bff';
const GREY = '#8d96a3';
const GOLD = '#f2c14e';
const MAGE: Pt = [-2.5, 2.5];
const PAL: Pt = [2.5, -1.5];
const VIEW = { board: 16, focus: [-0.8, -1.2] as Pt, zoom: 1.3 };

type Memory = 'home' | 'sea' | 'camp';

/** Memory shown as a tiny piece of the world floating in the air. */
function diorama(k: Stage, [x, y, z]: P3, memory: Memory, s: number, alpha = 1) {
  if (s <= 0.02 || alpha <= 0) return;
  const deep = x + y + 1.5;
  const piece = (
    dx: number,
    dy: number,
    dz: number,
    w: number,
    h: number,
    tone: string,
    q: number,
  ) => slab(k, [x + dx * s, y + dy * s, z + dz * s], [w * s, w * s], h * s, tone, deep + q, alpha);
  glow(k, [x, y, z + 0.4 * s], 1.6 * s, color, alpha * 0.5);
  if (memory === 'home') {
    piece(0, 0, 0, 1.5, 0.16, '#5fa85a', 0);
    piece(-0.25, -0.2, 0.16, 0.66, 0.42, '#e0c9a0', 0.01);
    piece(-0.25, -0.2, 0.58, 0.8, 0.12, '#b5513f', 0.02);
    piece(-0.25, -0.2, 0.7, 0.5, 0.12, '#c9604b', 0.03);
    piece(-0.25, -0.2, 0.82, 0.22, 0.1, '#d8755f', 0.04);
    piece(0.42, 0.34, 0.16, 0.12, 0.26, '#7a5636', 0.05);
    piece(0.42, 0.34, 0.4, 0.4, 0.34, '#4c8a4a', 0.06);
  } else if (memory === 'sea') {
    for (let j = 0; j < 9; j++) {
      const [a, b] = [(j % 3) - 1, Math.floor(j / 3) - 1];
      const wave = 0.18 + Math.sin(k.t * 3 + a - b * 1.3) * 0.07;
      piece(a * 0.5, b * 0.5, 0, 0.5, wave, a + b < 0 ? '#e6cf9a' : '#3f86d8', (a + b) * 0.01);
    }
    const bob = 0.2 + Math.sin(k.t * 3) * 0.05;
    piece(0.35, 0.3, bob, 0.36, 0.13, '#8a6536', 0.05);
    piece(0.35, 0.3, bob + 0.12, 0.06, 0.5, '#cfa066', 0.06);
    piece(0.45, 0.2, bob + 0.24, 0.24, 0.3, '#f4efe6', 0.07);
  } else {
    piece(0, 0, 0, 1.5, 0.16, '#3c4a58', 0);
    piece(-0.42, 0.25, 0.16, 0.3, 0.3, TEAM.mage, 0.02);
    piece(0.42, -0.25, 0.16, 0.3, 0.3, TEAM.pal, 0.02);
    piece(0, 0, 0.16, 0.34, 0.08, '#6b4a30', 0.03);
    const flame = 0.3 + Math.sin(k.t * 13) * 0.05;
    piece(0, 0, 0.24, 0.24, flame, '#ff9a3c', 0.04);
    piece(0, 0, 0.24, 0.13, flame + 0.14, '#ffe08a', 0.05);
    glow(k, [x, y, z + 0.45 * s], 0.8 * s, '#ff9a3c', alpha * 0.8);
  }
}

function wanderingMind(): SpellScene {
  const pull = 0.6;
  const back = 1.5;
  const end = 4;
  return {
    color,
    ...VIEW,
    length: end + 0.2,
    crit: true,
    poster: 1.1,
    draw(k, t) {
      k.introUntil = -1.6;
      prelude(k, MAGE);
      k.mage(MAGE);
      const home = seg(t, back - 0.2, back + 0.1, easeIn);
      const wake = seg(t, back, back + 0.4, easeBack);
      k.pal(PAL, {
        hits: [back],
        height: lerp(0.62, 1, clamp01(wake)),
        dx: Math.sin(t * 3) * 0.05 * (1 - home),
        tint: ['#8f97a8', 0.5 * (1 - clamp01(wake))],
      });
      stars(k, PAL, 0.72, 1 - home);
      // The mind has flown out of the body and drifts above it.
      const reel = seg(t, pull, back);
      const drift = 1 - reel;
      const ghost: P3 = [
        PAL[0] + 0.5 + Math.sin(t * 1.3) * 0.5 * drift - reel * 0.5,
        PAL[1] - 0.2 + Math.cos(t * 1.1) * 0.4 * drift + reel * 0.2,
        lerp(2.1, 0.1, reel) + Math.sin(t * 2) * 0.1 * drift,
      ];
      const alive = 1 - home;
      k.glass(...ghost, 0.55, 0.55, '#e6d2ff', alive);
      orb(k, [ghost[0], ghost[1], ghost[2] + 0.28], 0.15, color, alive);
      // A string of thought catches it and brings it home.
      const throwing = seg(t, 0, pull, easeOut);
      const palm: P3 = [MAGE[0] + 0.45, MAGE[1] - 0.45, 0.6];
      const goal: P3 = [ghost[0], ghost[1], ghost[2] + 0.3];
      const line = Array.from({ length: 24 }, (_, j): P3 => {
        const u = (j / 23) * throwing;
        const sag = Math.sin(Math.PI * u) * (0.9 - reel * 0.5);
        const wave = Math.sin(u * 16 - t * 9) * 0.06;
        return [
          lerp(palm[0], goal[0], u),
          lerp(palm[1], goal[1], u),
          lerp(palm[2], goal[2], u) + sag + wave,
        ];
      });
      beam(k, line, color, 0.09, windowed(t, 0, back + 0.4, 0.2), 200);
      k.lamp(
        ...PAL,
        0.6,
        color,
        seg(t, pull, back) * 0.5 * (1 - clamp01(wake)) + decay(t, back, 1.2),
      );
      shock(k, PAL, 1.5, back, color, 18);
      if (k.crit) {
        halo(k, PAL, 0.05, 0.85, GOLD, seg(t, back + 0.4, back + 0.8), 0.1);
        k.badges(PAL, [{ icon: 'shield', at: back + 0.5, until: end, color: GOLD }]);
      } else k.badges(PAL, [{ icon: 'eye', at: back + 0.2, until: end }]);
      k.tell(PAL, back, end, 'eye', 'Оглушение снято', 'с цели на Средней Дистанции');
      k.tell(MAGE, back + 0.6, end, 'gear', '1 Воля', 'чтобы применить Реакцией (2)', TEAM.will);
      if (k.crit) k.tell(PAL, back + 0.9, end, 'shield', '+1 к Спасброску', 'к следующему', GOLD);
    },
  };
}

function mindGuard(): SpellScene {
  const on = 0.5;
  const hits = [2.1, 3.3];
  const end = 4.8;
  const foe: Pt = [4, -3.2];
  return {
    color,
    ...VIEW,
    focus: [-0.4, -1.4],
    zoom: 1.2,
    length: end + 0.2,
    crit: true,
    poster: hits[0] + 0.12,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: 1.4, label: 'Каждый ход: Концентрация', actions: 1 },
      ]);
      const pal: Pt = [1.2, -1.4];
      prelude(k, MAGE);
      k.mage(MAGE);
      tetherLight(k, MAGE, pal, color, windowed(t, 0, end + 1, 0.3) * 0.7);
      k.pal(pal);
      k.foe(foe);
      const born = seg(t, 0.1, on + 0.3, easeBack);
      const pulse = hits.reduce((v, at) => v + decay(t, at, 0.5), 0);
      const tone = k.crit ? GOLD : color;
      // Tiara: a band around the head with a gem in front.
      const w = 0.4;
      const z = 0.6 + (1 - born) * 0.7;
      const [x, y] = pal;
      const front: P3[] = [
        [x - w, y + w, z],
        [x + w, y + w, z],
        [x + w, y - w, z],
      ];
      beam(k, front, color, 0.17 + pulse * 0.05, born, x + y + 0.6);
      beam(k, [front[0], [x - w, y - w, z], front[2]], color, 0.09, born * 0.7, x + y - 0.3);
      for (let j = 0; j < (k.crit ? 5 : 3); j++) {
        const s = (j - (k.crit ? 2 : 1)) * 0.2;
        const at: P3 = s < 0 ? [x + w + s, y + w, z] : [x + w, y + w - s, z];
        const tall = 0.24 - Math.abs(s) * 0.35;
        beam(k, [at, [at[0], at[1], z + tall]], tone, 0.09, born, x + y + 0.7);
      }
      orb(k, [x + w, y + w, z + 0.02], 0.1 * born, tone, born);
      k.lamp(...pal, 0.7, color, born * 0.3 + pulse * 0.5);
      // Attacks on the mind break against an unseen dome.
      hits.forEach((at) => {
        for (let j = 0; j < 7; j++) {
          const a = hash(j, 201) - 0.5;
          const from: P3 = [foe[0] - 0.4, foe[1] + 0.4, 0.6];
          const goal: P3 = [x + 0.65 + a * 0.4, y - 0.55 + a * 0.6, 0.3 + hash(j, 202) * 0.7];
          dart(
            k,
            arcPath(from, goal, a * 0.8, a),
            at - 0.5 + j * 0.02,
            at + j * 0.02,
            0.24,
            '#ff4d8a',
          );
        }
        shock(k, [x + 0.6, y - 0.6], 0.9, at, color, 14);
        debris(k, [x + 0.6, y - 0.6, 0.6], at + 0.05, '#ff4d8a', 8, 1.3);
      });
      for (let j = 0; j < 3; j++)
        halo(k, pal, 0.15 + j * 0.35, 0.95 - j * 0.12, color, pulse * 0.9, 0.07);
      k.badges(pal, [{ icon: 'shield', at: on, until: end }], 0.4);
      k.tell(
        pal,
        on,
        end,
        'shield',
        k.crit ? 'Сопротивление +8' : 'Сопротивление +4',
        'к ментальному урону',
      );
    },
  };
}

function sharedMemories(): SpellScene {
  const mage: Pt = [-1.7, 1.7];
  const pal: Pt = [1.7, -1.7];
  const end = 6.2;
  const swaps: { at: number; from: Pt; to: Pt; what: Memory }[] = [
    { at: 0.8, from: mage, to: pal, what: 'home' },
    { at: 2.5, from: pal, to: mage, what: 'sea' },
    { at: 4.2, from: mage, to: pal, what: 'camp' },
  ];
  return {
    color,
    board: 12,
    focus: [-1, -1],
    zoom: 1.45,
    length: end + 0.2,
    single: true,
    poster: 2.1,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      const live = windowed(t, 0, end + 1, 0.5);
      const calm = 1 - 0.1 * live - Math.sin(t * 1.8) * 0.02 * live;
      k.mage(mage, { height: calm });
      k.pal(pal, { height: calm });
      for (const p of [mage, pal]) {
        halo(k, p, 0.04, 0.85, color, live * 0.7, 0.07);
        k.lamp(...p, 0.6, color, live * 0.5);
      }
      tetherLight(k, mage, pal, color, live);
      tetherLight(k, pal, mage, '#7fd1ff', live);
      swaps.forEach(({ at, from, to, what }, j) => {
        const u = seg(t, at + 0.55, at + 1.15);
        const p = blend(from, to, u);
        const size = seg(t, at, at + 0.4, easeBack) * (1 - seg(t, at + 1.55, at + 1.85, easeIn));
        const z = 1.35 + Math.sin(Math.PI * u) * 0.35;
        diorama(k, [p[0], p[1], z], what, size * 0.95);
        k.lamp(p[0], p[1], 1.2, j === 2 ? '#ff9a3c' : color, size * 0.7);
        shock(k, to, 1.1, at + 1.8, color, 8);
      });
      k.tell(mage, 0.6, end, 'eye', 'Общая память', 'картины и чувства как наяву');
      k.tell(pal, 2.5, end, 'heart', 'Без обмана', 'исказить или скрыть нельзя');
      k.tell(mage, 4.2, end, 'gear', '10 минут рядом', 'с добровольной целью, в покое', GREY);
    },
  };
}

function imprint(): SpellScene {
  const mage: Pt = [-1.5, 1.3];
  const item: Pt = [0.4, -0.4];
  const sink = 1.2;
  const touch = 3.5;
  const end = 5.9;
  return {
    color,
    board: 12,
    focus: [-0.9, -1.8],
    zoom: 1.45,
    length: end + 0.2,
    single: true,
    poster: 4.4,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: touch - 1.1, label: 'Кто-то касается предмета', actions: 0 },
      ]);
      prelude(k, mage, CELLS.near);
      const away = seg(t, 1.9, 2.7);
      const lean = windowed(t, 0, sink + 0.3, 0.3) * 0.25;
      k.mage([mage[0] + lean - away * 1.6, mage[1] - lean + away * 1.6]);
      const come = seg(t, touch - 1.1, touch - 0.1);
      const pal: Pt = [lerp(6, 1.55, come), lerp(-4.6, -1.35, come)];
      k.pal(pal, { z: Math.abs(Math.sin(t * 8)) * 0.07 * (come > 0 && come < 1 ? 1 : 0) });
      // A plain box on a stone that keeps the picture.
      k.block(...item, 0, 0.42, '#77707e');
      const charged = seg(t, sink, sink + 0.4);
      const beat = decay(t, sink + 0.3, 1.2) + windowed(t, touch, end + 1, 0.3) * 0.7;
      const [ix, iy] = item;
      slab(k, [ix, iy, 0.42], [0.5, 0.38], 0.26, '#8a6536', ix + iy + 0.3);
      slab(k, [ix, iy, 0.68], [0.54, 0.42], 0.1, '#a67c45', ix + iy + 0.31);
      slab(k, [ix, iy + 0.2, 0.58], [0.1, 0.04], 0.13, '#f2c14e', ix + iy + 0.32);
      glow(k, [ix, iy, 0.7], 1.1, color, charged * 0.2 + beat * 0.6);
      k.lamp(ix, iy, 0.8, color, beat);
      // Written: the memory leaves the caster and folds into the box.
      const grow = seg(t, -0.6, 0.1, easeBack);
      const fold = seg(t, 0.5, sink, easeIn);
      const over = arcPath([mage[0], mage[1], 1.35], [ix, iy, 0.75], 0.5)(fold);
      diorama(k, over, 'home', 0.85 * grow * (1 - fold * 0.97), 1 - seg(t, sink, sink + 0.1));
      shock(k, item, 1.1, sink, color, 14);
      // Read: it opens over the one who touches the box on purpose.
      const open = seg(t, touch + 0.1, touch + 0.6, easeBack);
      beam(
        k,
        [
          [ix, iy, 0.8],
          [pal[0] - 0.36, pal[1] + 0.36, 0.55],
        ],
        color,
        0.09,
        windowed(t, touch - 0.05, end + 1, 0.2),
      );
      diorama(k, [pal[0], pal[1], 1.2 + Math.sin(t * 2) * 0.04], 'home', 0.8 * open);
      shock(k, pal, 1.1, touch + 0.1, color, 10);
      k.tell(item, sink, end, 'eye', 'Образ в предмете', 'лицо, место, сцена или чувство');
      k.tell(mage, sink + 0.7, end, 'gear', 'Можно подряд', 'сложится череда образов', GREY);
      k.tell(pal, touch + 0.2, end, 'heart', 'Касание', 'передаёт образ и его эмоции');
    },
  };
}

function psychicShield(): SpellScene {
  const mage: Pt = [-7.5, 7.5];
  const pal: Pt = [8.5, -8.5];
  const foe: Pt = [10.4, -9.4];
  const raise = 0.7;
  const hit = 2.7;
  const end = 4.8;
  return {
    color,
    board: 44,
    focus: [0, -1],
    zoom: 0.52,
    camera: [{ at: 0.6, focus: [7.9, -9.6], zoom: 1.35 }],
    length: end + 0.2,
    crit: true,
    poster: 2.2,
    shakes: [{ at: hit, power: 0.1 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      k.units(mage, 3, t > 0 ? 2 : 3, 'will', windowed(t, -1.4, 0.9, 0.25));
      const go = seg(t, 0, raise);
      const path = arcPath([...mage, 0.8], [...pal, 0.6], 4);
      if (go > 0 && go < 1) {
        const trail = Array.from({ length: 10 }, (_, j) => path(Math.max(0, go - j * 0.03)));
        beam(k, trail, color, 0.3, 0.9, 300);
        orb(k, path(go), 0.4, color);
      }
      k.pal(pal);
      const layers = k.crit ? 2 : 1;
      const lost = seg(t, hit, hit + 0.12);
      for (let j = 0; j < layers; j++) {
        const on = seg(t, raise + j * 0.25, raise + 0.35 + j * 0.25, easeBack);
        const stay = j === layers - 1 ? 1 - lost : 1;
        const flash = decay(t, hit, 0.4) * stay;
        // Six panes of thought turn around the target.
        const r = 0.95 + j * 0.3;
        for (let q = 0; q < 6; q++) {
          const a = (q / 6) * Math.PI * 2 + t * (j ? -0.5 : 0.5);
          const b = a + (Math.PI / 3) * 0.86;
          const p = (angle: number, z: number): P3 => [
            pal[0] + Math.cos(angle) * r * on,
            pal[1] + Math.sin(angle) * r * on,
            z,
          ];
          const mid = p((a + b) / 2, 0.6);
          k.add(
            mid[0] + mid[1] + (Math.sin((a + b) / 2) + Math.cos((a + b) / 2) > 0 ? 0.4 : -0.4),
            () => {
              k.ctx.globalAlpha = Math.max(0, on * stay) * (0.28 + flash * 0.4);
              k.poly(
                [k.p(...p(a, 0.05)), k.p(...p(b, 0.05)), k.p(...p(b, 1.15)), k.p(...p(a, 1.15))],
                j ? GOLD : color,
              );
            },
          );
          beam(
            k,
            [p(a, 1.15), p(b, 1.15)],
            j ? GOLD : color,
            0.07,
            on * stay,
            mid[0] + mid[1] + 0.3,
          );
          beam(
            k,
            [p(a, 0.05), p(b, 0.05)],
            j ? GOLD : color,
            0.05,
            on * stay * 0.7,
            mid[0] + mid[1] + 0.3,
          );
        }
      }
      k.lamp(...pal, 0.6, color, seg(t, raise, raise + 0.4) * (1 - lost * 0.6));
      shock(k, pal, 1.5, raise, color, 14);
      const push = seg(t, hit - 0.2, hit, easeIn) - seg(t, hit + 0.15, hit + 0.6);
      const at: Pt = [foe[0] - push * 0.5, foe[1] + push * 0.2];
      k.foe(at);
      sweep(k, at, 0.45, 1.3, 2, 2, hit - 0.05, TEAM.ink, 0.4);
      debris(k, [pal[0] + 0.8, pal[1] - 0.4, 0.7], hit, k.crit ? GOLD : color, 18, 1.8);
      shock(k, pal, 1.4, hit, k.crit ? GOLD : color, 10);
      k.units(
        pal,
        layers,
        t > hit ? layers - 1 : layers,
        'guard',
        windowed(t, raise + 0.3, end, 0.2),
        { z: 1.45 },
      );
      k.tell(
        pal,
        raise + 0.2,
        end,
        'shield',
        k.crit ? '2 ед. Защиты' : '1 ед. Защиты',
        'цели на Дальней, на 10 раундов',
      );
      k.tell(pal, hit, end, 'lock', 'Повреждение ниже', 'на 1 уровень за единицу Защиты');
    },
  };
}

function weakWill(): SpellScene {
  const hit = 0.7;
  const next = 2.5;
  const end = 4.2;
  const ally: Pt = [-0.7, 4.1];
  return {
    color,
    ...VIEW,
    length: end + 0.2,
    crit: true,
    poster: 1.5,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: next - 0.6, label: 'Следующий Спасбросок', actions: 0 },
      ]);
      prelude(k, MAGE);
      k.mage(MAGE);
      k.pal(ally);
      const drain = seg(t, hit, hit + 0.9);
      const deep = k.crit ? 0.34 : 0.24;
      const caught = seg(t, next, next + 0.3);
      k.foe(PAL, { hits: [next], height: 1 - drain * deep, tint: ['#5c6070', drain * 0.6] });
      // Inner fire: it is choked by rings that fall from above.
      const fire = 1 - drain * (k.crit ? 0.85 : 0.65);
      const core: P3 = [PAL[0], PAL[1], 1.25 - drain * 0.25];
      const calm = Math.sin(t * 12) * 0.03 * fire;
      orb(k, core, 0.24 * fire + calm, mix('#ffb347', color, drain), windowed(t, -1.4, next, 0.3));
      for (let j = 0; j < 9; j++) {
        const u = phase(t * 0.9 + j / 9);
        const a = j * 2.4;
        const q: P3 = [
          core[0] + Math.cos(a) * u * 0.7,
          core[1] + Math.sin(a) * u * 0.7,
          core[2] - u * 0.7,
        ];
        shard(k, q, [q[0], q[1], 0], 0.1 * (1 - u), '#ffb347', windowed(t, hit, hit + 1.3, 0.3));
      }
      const reach = seg(t, 0, hit, easeOut);
      const wave = Array.from({ length: 26 }, (_, j): P3 => {
        const u = (j / 25) * reach;
        const p = blend(MAGE, PAL, u);
        return [p[0], p[1], 0.6 + Math.sin(u * 14 - t * 8) * 0.12 + u * 0.4];
      });
      beam(k, wave, color, 0.08, windowed(t, 0, hit + 0.7, 0.2), 200);
      for (let j = 0; j < (k.crit ? 3 : 2); j++) {
        const u = seg(t, hit + j * 0.18, hit + 0.5 + j * 0.18, easeIn);
        const z = lerp(1.9, 0.14 + j * 0.16, u);
        halo(k, PAL, z, 0.75, j === 2 ? GOLD : color, seg(u, 0, 0.3) * (1 - caught), 0.1);
      }
      k.lamp(...PAL, 0.5, color, drain * 0.6 * (1 - caught));
      // Somebody else's spell now takes hold easily.
      dart(k, arcPath([...ally, 0.7], [...PAL, 0.4], 0.6), next - 0.5, next, 0.4, '#7ddc5a');
      blast(k, PAL, 0.4, next, '#7ddc5a', 14);
      for (const z of [0.12, 0.34]) halo(k, PAL, z, 0.72, '#7ddc5a', caught, 0.1);
      k.badges(PAL, [
        { icon: 'wave', at: hit + 0.5, until: next + 0.3 },
        { icon: 'lock', at: next + 0.1, until: end, color: '#7ddc5a' },
      ]);
      k.tell(
        PAL,
        hit + 0.3,
        end,
        'wave',
        k.crit ? '−3 к Спасброску' : '−2 к Спасброску',
        'только к следующему',
      );
      k.tell(
        PAL,
        next + 0.2,
        end,
        'lock',
        'Чужой эффект прошёл',
        'слабость на этом израсходована',
        GREY,
      );
    },
  };
}

function telepathy(): SpellScene {
  const mage: Pt = [-0.5, 0.5];
  const link = 0.6;
  const go = 1.6;
  const end = 5.4;
  const crew: { near: Pt; far: Pt }[] = [
    { near: [-2.2, 0], far: [-11, 1] },
    { near: [-1, -1.5], far: [-5.5, -7] },
    { near: [1.3, -0.6], far: [6, -4.5] },
    { near: [0.9, 1.7], far: [9, 4] },
    { near: [-1.4, 2.2], far: [-4, 9.5] },
  ];
  return {
    color,
    board: 44,
    focus: [-0.6, -0.8],
    zoom: 1.6,
    camera: [{ at: go, focus: [-0.4, -1.4], zoom: 0.62 }],
    length: end + 0.2,
    single: true,
    poster: 3.8,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage, CELLS.near);
      const live = windowed(t, link, end + 1, 0.4);
      const run = seg(t, go, go + 1.3);
      const wide = lerp(0.05, 0.12, run);
      k.mage(mage);
      const all: Pt[] = [mage, ...crew.map(({ near, far }) => blend(near, far, run))];
      // Every mind is joined with every other one.
      const pair: [number, number][] = [];
      for (let a = 0; a < all.length; a++)
        for (let b = a + 1; b < all.length; b++) pair.push([a, b]);
      pair.forEach(([a, b], j) => {
        const bow = lerp(0.35, 1.6, run);
        const line = arcPath([...all[a], 0.75], [...all[b], 0.75], bow);
        const points = Array.from({ length: 15 }, (_, q) =>
          line((q / 14) * seg(t, 0.1 + j * 0.03, link + j * 0.03)),
        );
        const main = a === 0;
        beam(k, points, color, main ? wide : wide * 0.6, (main ? 0.8 : 0.35) * live, 60);
        // Thoughts run along the threads both ways.
        const u = phase(t * 0.55 + hash(j, 211));
        orb(
          k,
          line(j % 2 ? u : 1 - u),
          main ? wide * 1.6 : wide,
          j % 3 ? color : '#7fd1ff',
          live * Math.sin(Math.PI * u),
        );
      });
      const hop = run > 0 && run < 1 ? Math.abs(Math.sin(t * 9)) * 0.12 : 0;
      all.forEach((p, j) => {
        if (j) k.pal(p, { z: hop });
        halo(k, p, 0.04, lerp(0.75, 1.1, run), color, live * 0.8, wide);
        glow(k, [...p, 0.6], lerp(0.9, 1.6, run), color, live * 0.4);
      });
      k.badges(all[3], [{ icon: 'voice', at: go + 1.6, until: go + 2.6 }]);
      k.badges(all[1], [{ icon: 'voice', at: go + 2.4, until: end }]);
      k.badges(all[5], [{ icon: 'voice', at: go + 2.8, until: end }]);
      k.tell(mage, link, end, 'voice', 'До 10 существ', 'выбрать на Ближней, на 10 раундов');
      k.tell(mage, go + 0.8, end, 'voice', 'Связь на Дальней', 'без голоса, языка и жестов');
    },
  };
}

function memoryJourney(): SpellScene {
  const mage: Pt = [-6.5, 6.5];
  const owner: Pt = [0.5, 0.5];
  const enter = 1.4;
  const beastAt = 3.7;
  const end = 6.6;
  const crew = Array.from({ length: 5 }, (_, j): Pt => {
    const a = (j / 5) * Math.PI * 2 + 0.5;
    return [owner[0] + Math.cos(a) * 3, owner[1] + Math.sin(a) * 3];
  });
  const monster: Pt = [5, -3.9];
  return {
    color,
    board: 28,
    focus: [0, -1.7],
    zoom: 0.8,
    length: end + 0.2,
    single: true,
    poster: 4.9,
    shakes: [{ at: beastAt + 0.4, power: 0.14 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Ритуал: 4–10 часов', actions: 0 },
        { at: enter, label: 'Внутри воспоминания', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      const live = windowed(t, -1.4, end + 1, 0.5);
      rune(k, [...owner, 0.03], 2.1, t * 0.6, color, live);
      halo(k, owner, 0.03, 4, color, live * 0.8, 0.09);
      crew.forEach((p) => halo(k, p, 0.03, 0.8, color, live * 0.8, 0.07));
      // The memory grows out of the floor ring by ring; the hall is gone.
      const front = seg(t, enter, enter + 1.7, easeOut) * 17;
      const seen = (x: number, y: number) =>
        clamp01(front - Math.hypot(x - owner[0], y - owner[1]));
      k.tint = (x, y) => {
        const u = seen(x, y);
        const edge = u > 0 && u < 1 ? 1 : 0;
        const calm = Math.hypot(x - owner[0], y - owner[1]) < 4.3 ? 0.35 : 0.75;
        return u > 0 ? [edge ? color : '#1f2a4a', edge ? 0.9 : calm * u] : null;
      };
      k.column = (x, y) => {
        const d = Math.hypot(x - owner[0], y - owner[1]);
        const u = seen(x, y);
        if (d < 5 || u <= 0 || Math.hypot(x - mage[0], y - mage[1]) < 2.5) return null;
        if (Math.hypot(x - monster[0], y - monster[1]) < 2.6 || Math.abs(x + y) < 1.6) return null;
        const n = hash(x + 80, y + 120);
        if (n < 0.72) return null;
        // Nothing tall stands between the viewer and the circle.
        const tall = x + y > 2 ? 0.45 : 1 + n * 1.5;
        return { h: tall * u, color: n > 0.88 ? '#6a5f8a' : '#3f4a78' };
      };
      tree(k, [-3.5, -5.5], {
        size: seg(t, enter + 0.7, enter + 1.2, easeBack) * 1.1,
        tone: '#5a62a8',
      });
      tree(k, [2.5, 7.5], {
        size: seg(t, enter + 0.8, enter + 1.3, easeBack) * 1.1,
        tone: '#5a62a8',
      });
      const inside = seg(t, enter, enter + 0.6);
      const fear = seg(t, beastAt + 0.4, beastAt + 0.8);
      k.pal(owner, { tint: [color, 0.25 + inside * 0.2], dx: Math.sin(t * 34) * 0.03 * fear });
      crew.forEach((p, j) =>
        k.pal(p, { tint: [color, inside * 0.3], z: Math.sin(t * 1.6 + j) * 0.04 + 0.05 }),
      );
      glow(k, [...owner, 0.6], 1.6, color, live * 0.5);
      // Something forgotten steps out of the dark.
      const come = seg(t, beastAt, beastAt + 0.8, easeBack);
      const [mx, my] = monster;
      const s = 2.3 * come;
      k.box(mx, my, 0, s, s * 1.15, '#1a1226', { alpha: clamp01(come * 1.2) });
      for (const side of [-1, 1])
        k.box(mx - 0.4 * side, my + 0.4 * side, s * 1.1, s * 0.22, s * 0.4, '#2a1c3c', {
          alpha: come,
          depth: 0.2,
        });
      for (const [ex, ey] of [
        [mx - s * 0.25, my + s * 0.5],
        [mx + s * 0.25, my + s * 0.5],
      ]) {
        glow(k, [ex, ey, s * 0.75], 0.9, '#ff4d6d', come * 0.9);
        k.add(mx + my + 2, () => {
          k.ctx.globalAlpha = clamp01(come);
          const e = (a: number, z: number) => k.p(ex + a, ey, s * 0.75 + z);
          k.poly([e(-0.26, 0.12), e(0.26, 0.12), e(0.2, -0.12), e(-0.2, -0.12)], '#ff6d86');
        });
      }
      k.lamp(...monster, 1, '#ff4d6d', come * 0.8);
      embers(k, [...owner, 0.1], 3.4, color, live * 0.7, 18);
      k.tell(owner, enter + 0.3, end, 'eye', 'Чужая память', 'до 10 участников видят её изнутри');
      k.tell(
        owner,
        enter + 1.3,
        end,
        'heart',
        'Исцеление и ответы',
        'травмы, забытые лица и детали',
      );
      k.tell(
        monster,
        beastAt + 0.4,
        end,
        'hit',
        'Опасно',
        'возможны Раны и даже смерть',
        '#ff6d86',
      );
    },
  };
}

export const thoughtScenes: Record<string, () => SpellScene> = {
  'блуждающий-разум': wanderingMind,
  'защита-разума': mindGuard,
  'общение-воспоминаниями': sharedMemories,
  'передача-образа': imprint,
  'психический-щит': psychicShield,
  слабовольность: weakWill,
  'телепатическая-связь': telepathy,
  'путешествие-в-воспоминание': memoryJourney,
};
