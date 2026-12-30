import { REACH, shade, type P3, type Pt } from '../stage';
import {
  blend,
  decay,
  beam,
  glow,
  arrow,
  shock,
  ripple,
  blast,
  sweep,
  debris,
  prelude,
} from '../fx';
import { clamp01, lerp, easeIn, easeOut, seg, windowed, hash, phase } from '../timing';
import type { SpellScene } from '../types';

function airFist(): SpellScene {
  const color = '#9fdcec';
  const y = 0.5;
  const hit = 0.7;
  const crash = 1.2;
  return {
    color,
    board: 18,
    focus: [0.4, 0.5],
    zoom: 0.98,
    length: 3.9,
    poster: 0.6,
    shakes: [
      { at: hit, power: 0.08 },
      { at: crash, power: 0.15 },
    ],
    draw(k, t) {
      const x = lerp(
        1.5,
        4.55,
        seg(t, hit, crash, (u) => u * u),
      );
      prelude(k, [-5.5, y], REACH.medium);
      k.strip(2, 0, 3, 1, windowed(t, hit - 0.4, crash + 1.4, 0.2), 1);
      k.mage([-5.5, y]);
      for (let row = -2; row <= 2; row++) {
        const jolt = row === 0 ? decay(t, crash, 0.3) * 0.1 : 0;
        k.box(5.5 + jolt, y + row, 0, 0.94, 1.5, '#7b746c');
      }
      if (t > hit && t < crash + 0.3) {
        for (let j = 1; j < 4; j++)
          k.cube([Math.max(1.5, x - j * 0.45), y], '#e2604f', '', {
            alpha: 0.25 - j * 0.06,
            name: '',
          });
      }
      k.foe([x, y], { hits: [hit, crash] });
      // A fist of packed air: a palm and four knuckles.
      const born = seg(t, -0.8, 0);
      const alpha = born * (1 - seg(t, hit, hit + 0.3));
      const fx = lerp(-4.6, 0.75, seg(t, 0, hit, easeIn));
      const s = 0.6 + born * 0.4;
      k.lamp(fx, y, 0.5, color, alpha * 1.1);
      glow(k, [fx, y, 0.5], 1.6, color, alpha * 0.5);
      k.box(fx - 0.1, y, 0.12, 0.85 * s, 0.85 * s, color, { alpha: alpha * 0.85 });
      for (const dy of [-0.2, 0.22]) {
        for (const z of [0.16, 0.56]) {
          k.box(fx + 0.42 * s, y + dy * s, z * s, 0.38 * s, 0.36 * s, shade(color, 0.25), {
            alpha,
            depth: 0.3 + z * 0.1,
          });
        }
      }
      for (let j = 0; j < 8; j++) {
        const dy = (hash(j, 31) - 0.5) * 1.3;
        const z = 0.1 + hash(j, 32) * 1;
        const end = fx - 0.6 - hash(j, 33);
        const len = 0.6 + hash(j, 34) * 1.6;
        beam(
          k,
          [
            [Math.max(-5, end - len), y + dy, z],
            [Math.max(-5, end), y + dy, z],
          ],
          color,
          0.035,
          windowed(t, 0.1, hit + 0.3, 0.15) * 0.7,
          undefined,
          false,
        );
      }
      shock(k, [1.6, y], 1.1, hit, color, 12);
      shock(k, [5, y], 1.4, crash, '#d8cfc4', 14);
      debris(k, [4.9, y, 0.8], crash, '#7b746c', 16, 1.5);
      k.hurt([x, y], hit, '{1}', { life: crash - hit });
      k.hurt([4.55, y], crash, '+{2}', { life: 2.2 });
    },
  };
}

function eyeOfStorm(): SpellScene {
  const color = '#9fdcec';
  const hit = 0.75;
  const foes: [Pt, Pt][] = [
    [
      [-2.5, 0.5],
      [-0.5, 0.5],
    ],
    [
      [2.5, -1.5],
      [1.5, -0.5],
    ],
    [
      [0.5, 3.5],
      [0.5, 1.5],
    ],
  ];
  const mage: Pt = [0.5, 0.5];
  return {
    color,
    board: 12,
    focus: [0.4, 0.4],
    zoom: 1.15,
    length: 4.2,
    poster: 0.95,
    shakes: [{ at: hit, power: 0.08 }],
    draw(k, t) {
      prelude(k, mage);
      const power = windowed(t, -0.5, 3.1, 0.6);
      k.area(mage, REACH.small, windowed(t, -0.5, 2.8, 0.4) * 0.8, seg(t, -0.5, 0.2));
      k.mage(mage);
      // Funnel: rings that widen with height.
      for (let j = 0; j < 7; j++) {
        const z = 0.1 + j * 0.33;
        const r = 0.8 + j * 0.24 + Math.sin(t * 2 + j) * 0.06;
        const a = -t * (6 - j * 0.35) + j;
        const ring = Array.from({ length: 18 }, (_, q): P3 => {
          const b = a + (q / 17) * 4.3;
          return [mage[0] + Math.cos(b) * r, mage[1] + Math.sin(b) * r, z];
        });
        beam(
          k,
          ring,
          j % 2 ? '#d9f6fd' : color,
          0.06,
          power * 0.65,
          mage[0] + mage[1] + (j < 2 ? -0.5 : 1),
          false,
        );
      }
      for (let arm = 0; arm < 5; arm++) {
        const line = Array.from({ length: 16 }, (_, j): P3 => {
          const u = j / 15;
          const a = (arm / 5) * Math.PI * 2 - t * 4 + u * 2.4;
          const d = 0.9 + u * 2.3;
          return [mage[0] + Math.cos(a) * d, mage[1] + Math.sin(a) * d, 0.06];
        });
        beam(k, line, color, 0.05, power * 0.5, -300, false);
      }
      for (let j = 0; j < 14; j++) {
        const u = phase(t * 0.6 + hash(j, 91));
        const d = lerp(3.3, 0.9, u);
        const a = hash(j, 92) * 7 - t * 3.4 - u * 3;
        k.box(
          mage[0] + Math.cos(a) * d,
          mage[1] + Math.sin(a) * d,
          0.2 + u * 1.3,
          0.12 + hash(j, 93) * 0.14,
          0.14,
          '#8a9095',
          { alpha: power * Math.sin(Math.PI * u) },
        );
      }
      foes.forEach(([from, to], j) => {
        const u = seg(t, hit + 0.3, hit + 1);
        const p = blend(from, to, u);
        const bow = Math.sin(Math.PI * u) * 0.45;
        k.foe([p[0] + bow, p[1] - bow], { hits: [hit], z: bow * 0.8 });
        sweep(k, from, 0.45, 0.85, j * 2, 3, hit, '#e6fbff');
        k.hurt(from, hit, '{1}', { life: 1.5 });
      });
    },
  };
}

function serpentDive(): SpellScene {
  const color = '#5fd6c4';
  const start: Pt = [-1.5, 0.5];
  const foe: Pt = [0.5, -0.5];
  const high = 3;
  const dive = 0.1;
  const hit = 0.42;
  const place = (t: number): P3 => {
    const up = seg(t, -2.6, -1.4, easeOut) * high;
    const u = seg(t, dive, hit, easeIn);
    const p = blend(start, [-0.35, -0.1], u);
    return [p[0], p[1], t < dive ? up : lerp(high, 0, u)];
  };
  return {
    color,
    board: 12,
    focus: [-0.9, -0.9],
    zoom: 1.2,
    lead: 2.9,
    length: 3.7,
    poster: 0.3,
    shakes: [{ at: hit, power: 0.16 }],
    draw(k, t) {
      k.lift = ripple(t, foe, 1.8, hit, 0.4);
      const at = place(t);
      prelude(k, start, 0, 2.9, at[2]);
      k.spot(foe, windowed(t, -1.2, hit + 0.1, 0.2));
      k.mage([at[0], at[1]], { z: at[2] });
      const down = seg(t, hit, hit + 0.15);
      k.foe(foe, { hits: [hit], height: 1 - down * 0.5 });
      // Serpent of wind: segments winding around the rise and following the dive.
      const alive = windowed(t, -2.5, hit + 0.6, 0.3);
      for (let j = 0; j < 22; j++) {
        const past = place(Math.max(-2.6, t - j * 0.018));
        const a = j * 0.5 - t * 6;
        const r = 0.75 + j * 0.012;
        const drop = t < dive ? (j / 22) * at[2] : 0;
        const size = 0.3 * (1 - j / 28);
        const q: P3 = [
          past[0] + Math.cos(a) * r,
          past[1] + Math.sin(a) * r,
          Math.max(0, past[2] - drop + 0.3),
        ];
        k.box(...q, size, size, j ? color : shade(color, 0.4), {
          alpha: alive * 0.9,
          depth: Math.sin(a) > 0 ? 0.5 : -0.2,
        });
      }
      k.lamp(...at, color, alive * 0.9);
      glow(k, at, 1.4, color, alive * 0.4);
      blast(k, foe, 1.2, hit, color, 16);
      k.hurt(foe, hit, '{1} × N', { life: 2 });
      k.status(foe, 'Сбитый с ног', 1.3, 3.5);
    },
  };
}

function deflectProjectile(): SpellScene {
  const color = '#9fdcec';
  const pal: Pt = [-1.5, 1.5];
  const archer: Pt = [2.5, -2.5];
  const turn = 0.45;
  const flight = (t: number): P3 => {
    if (t < 0) {
      const u = seg(t, -1.6, -1.1, (v) => v) * 0.25 + clamp01((t + 1.1) / 1.1) * 0.1;
      return [...blend(archer, pal, 0.08 + u), 0.45];
    }
    if (t < turn) return [...blend(archer, pal, 0.43 + (t / turn) * 0.32), 0.45];
    const u = (t - turn) / 0.75;
    const p = blend(archer, pal, 0.75);
    return [p[0] - u * 3.4, p[1] - u * 2.2, 0.45 + u * u * 3.6];
  };
  return {
    color,
    board: 12,
    focus: [0.2, -0.2],
    zoom: 1.2,
    lead: 2.9,
    length: 3.2,
    reaction: true,
    poster: 0.75,
    draw(k, t) {
      prelude(k, [-2.5, 2.5], REACH.near, 2.9);
      k.mage([-2.5, 2.5]);
      k.pal(pal);
      k.foe(archer);
      const gust = windowed(t, 0, 1.6, 0.3);
      k.lamp(...pal, 0.5, color, gust * 0.6);
      for (let j = 0; j < 6; j++) {
        const a = t * (6 - j * 0.4) + j * 1.7;
        const r = 0.7 + (j % 3) * 0.16;
        const ring = Array.from({ length: 12 }, (_, q): P3 => {
          const b = a + (q / 11) * 2.6;
          return [pal[0] + Math.cos(b) * r, pal[1] + Math.sin(b) * r, 0.1 + j * 0.2];
        });
        beam(k, ring, color, 0.055, gust, pal[0] + pal[1] + (j % 2 ? 0.6 : -0.4));
      }
      if (t > -1.6 && t < turn + 0.75) {
        const at = flight(t);
        if (t > turn)
          beam(
            k,
            [0.15, 0.1, 0.05, 0].map((d) => flight(Math.max(turn, t - d))),
            color,
            0.08,
            0.8,
          );
        arrow(k, at, flight(t + 0.02));
      }
      const bend = flight(turn);
      shock(k, [bend[0], bend[1]], 0.8, turn, color, 10);
      k.status(pal, 'Уклонение +5', 0.15, 2.9);
      k.hurt(pal, turn + 0.35, 'Мимо', { kind: '', life: 1.5 });
    },
  };
}

export const airScenes: Record<string, () => SpellScene> = {
  'воздушный-кулак': airFist,
  'глаз-бури': eyeOfStorm,
  'удар-парящего-змея-пикирующий-удар-парящего-змея': serpentDive,
  'перенаправление-снаряда': deflectProjectile,
};
