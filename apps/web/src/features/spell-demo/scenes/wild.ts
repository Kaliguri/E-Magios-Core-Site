import {
  aim,
  arcPath,
  beam,
  decay,
  embers,
  glow,
  halo,
  prelude,
  sea,
  shock,
  tetherLight,
} from '../fx';
import { beast, bird, tree } from '../props';
import { shade, TEAM, type P3, type Pt, type Stage } from '../stage';
import { clamp01, easeOut, hash, lerp, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Peaceful nature: animals, tracks and the search for living things. */

const color = '#8fd14f';
const FUR = '#9a8268';
const GREY = '#8d96a3';
const linear = (u: number) => u;

function animalSenses(): SpellScene {
  const mage: Pt = [-4.5, 2.5];
  const link = 0.9;
  const go = 1.5;
  const spy = 3.3;
  const end = 5.8;
  const foes: Pt[] = [
    [4.5, -3.5],
    [6.5, -2.5],
  ];
  const place = (t: number): P3 => {
    const u = seg(t, go, spy);
    return [lerp(-2.8, 3, u), lerp(1.2, 0.2, u) + Math.sin(u * Math.PI) * 1.6, 0];
  };
  return {
    color,
    board: 20,
    focus: [-1.6, 0.4],
    zoom: 1.15,
    camera: [{ at: go, focus: [0.4, -1], zoom: 0.98 }],
    length: end + 0.2,
    single: true,
    poster: spy + 0.9,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: go - 0.2, label: 'До 10 минут: Концентрация', actions: 2 },
      ]);
      prelude(k, mage);
      const cat = place(t);
      const run = windowed(t, go, spy, 0.1);
      // A wall hides the enemies from the caster but not from the animal.
      k.column = (x, y) =>
        (x === 2.5 && y < -1 && y > -7) || (y === -1.5 && x > 2 && x < 5)
          ? { h: 1.7, color: '#77707e' }
          : null;
      const live = windowed(t, link, end + 1, 0.4);
      const seen = seg(t, spy - 0.2, spy + 0.4);
      k.mage(mage, { tint: ['#3a3640', live * 0.6] });
      for (const z of [0.46, 0.58])
        beam(
          k,
          [
            [mage[0] - 0.38, mage[1] + 0.38, z],
            [mage[0] + 0.38, mage[1] + 0.38, z],
            [mage[0] + 0.38, mage[1] - 0.38, z],
          ],
          '#140f12',
          0.13,
          live,
          mage[0] + mage[1] + 0.4,
          false,
        );
      beast(k, cat, FUR, { size: 1.15, step: t * 16 * run });
      glow(k, [cat[0], cat[1], 0.6], 1.2, color, live * 0.45);
      halo(k, [cat[0], cat[1]], 0.04, 0.85, color, live * 0.8, 0.06);
      k.lamp(cat[0], cat[1], 0.6, color, live * 0.7);
      aim(
        k,
        arcPath([...mage, 0.9], [cat[0], cat[1], 0.8], 1),
        seg(t, 0, link, linear),
        windowed(t, 0, link + 0.4, 0.2),
        color,
      );
      tetherLight(k, mage, [cat[0], cat[1]], color, live * 0.9);
      // What the animal sees is lit; everything else stays dim.
      const look = (x: number, y: number) => {
        const dx = x - cat[0];
        const dy = y - cat[1];
        const d = Math.hypot(dx, dy);
        const side = Math.atan2(dy, dx) + 0.75;
        return d < 6 && Math.abs(side) < 0.75 ? 1 - d / 7 : 0;
      };
      k.tint = (x, y) => {
        const v = look(x, y) * seen;
        return v > 0.02 ? [color, 0.55 * v] : ['#0b090d', 0.45 * live];
      };
      foes.forEach((p, j) => {
        k.foe(p, { tint: ['#0b090d', 0.6 * live * (1 - seen)] });
        k.badges(p, [{ icon: 'eye', at: spy + 0.2 + j * 0.2, until: end }]);
      });
      k.say(foes[0], 'Засада готова', spy + 0.6, spy + 1.8, TEAM.foe);
      k.tell(mage, link + 0.2, end, 'eye', 'Глазами зверя', 'зрение, слух и нюх животного');
      k.tell(
        mage,
        link + 0.7,
        end,
        'hidden',
        'Слепота (3)',
        'и глухота: свои чувства молчат',
        GREY,
      );
    },
  };
}

/** Footprint pressed into the board. */
function print(k: Stage, [x, y]: Pt, tone: string, alpha: number) {
  if (alpha <= 0.02) return;
  k.add(-420, () => {
    const { ctx } = k;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = tone;
    for (const [dx, dy, r] of [
      [0, 0, 0.17],
      [0.24, -0.15, 0.075],
      [0.3, 0, 0.075],
      [0.24, 0.15, 0.075],
    ]) {
      const [a, b] = k.p(x + dx, y + dy);
      ctx.beginPath();
      ctx.ellipse(a, b, r, r * 0.55, 0, 0, 7);
      ctx.fill();
    }
  });
}

function trackSearch(): SpellScene {
  const go = 0.9;
  const end = 5.6;
  const path = (u: number): Pt => [-6.5 + u * 15, 2.5 - u * 4.5 + Math.sin(u * 7) * 1.3];
  const woods: Pt[] = [
    [-1.5, -3.5],
    [2.5, 6.5],
    [2.5, -3.5],
    [6.5, 2.5],
    [-7.5, -1.5],
  ];
  return {
    color,
    board: 24,
    focus: [-1.6, 0.2],
    zoom: 1,
    camera: [{ at: 2, focus: [1.4, -0.6], zoom: 1 }],
    length: end + 0.2,
    single: true,
    poster: 2.8,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: go - 0.1, label: 'До 1 часа по следу', actions: 0 },
      ]);
      const u = seg(t, go, end, linear) * 0.62;
      const mage = path(u);
      prelude(k, path(0));
      woods.forEach((p, j) => tree(k, p, { size: 0.85 + (j % 3) * 0.12 }));
      const walking = windowed(t, go, end, 0.2);
      k.mage(mage, { z: Math.abs(Math.sin(t * 7)) * 0.1 * walking });
      const live = seg(t, 0, 0.5);
      // Prints that time has nearly wiped away light up ahead of the caster.
      for (let j = 0; j < 30; j++) {
        const s = j / 30;
        const [x, y] = path(s);
        const side = j % 2 ? 0.22 : -0.22;
        const p: Pt = [x + side * 0.3, y + side];
        const near = clamp01(1.4 - Math.abs(s - u - 0.13) / 0.16) * live;
        const missing = j % 5 > 2;
        print(k, p, '#26212b', missing ? 0.12 : 0.55);
        print(k, p, missing ? '#e4ffb8' : color, near);
        if (near > 0.3) glow(k, [...p, 0.05], 0.55, color, near * 0.5, true);
      }
      // The picture of the passage: a faint shape of the one who walked here.
      const ghost = path(Math.min(0.98, u + 0.24));
      const shown = windowed(t, go + 0.7, end, 0.5);
      beast(k, [...ghost, 0], color, { size: 1.4, alpha: shown * 0.38, step: t * 6 });
      halo(k, mage, 0.04, 0.8, color, live * 0.7, 0.06);
      k.lamp(...mage, 0.4, color, live * 0.7);
      embers(k, [...mage, 0.1], 1.6, color, live * 0.6, 12);
      k.tell(mage, 0.6, end, 'eye', 'Старые следы', 'даже скрытые и почти стёртые');
      k.tell(mage, go + 0.8, end, 'gear', 'Куда и когда', 'примерный путь и давность');
      k.tell(mage, go + 1.8, end, 'hidden', 'Место неизвестно', 'по следу придётся идти', GREY);
    },
  };
}

function lifeSearch(): SpellScene {
  const mage: Pt = [-1.5, 1.5];
  const go = 0.3;
  const wide = 23;
  const end = 5.4;
  const finds: { at: Pt; text: string }[] = [
    { at: [8.2, -8], text: 'Далеко' },
    { at: [-11.5, -1.5], text: 'Ближе' },
    { at: [9.5, 4.5], text: 'Ближе' },
  ];
  const wood = (x: number, y: number) =>
    Math.sin(x * 0.42 + 1) + Math.cos(y * 0.5 - x * 0.12) > 0.75;
  return {
    color,
    board: 48,
    focus: [-1.4, -1.6],
    zoom: 0.47,
    length: end + 0.2,
    single: true,
    poster: 2.6,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1.9, label: 'До 1 часа: Концентрация', actions: 2 },
      ]);
      prelude(k, mage);
      const front = seg(t, go, go + 1.6, easeOut) * wide;
      const live = windowed(t, go, end + 1, 0.3);
      // A whole country: forests and a river seen from above.
      k.column = (x, y) => {
        const d = Math.hypot(x - mage[0], y - mage[1]);
        if (d < 3.2 || finds.some((f) => Math.hypot(f.at[0] - x, f.at[1] - y) < 1.8)) return null;
        if (Math.abs(x + y * 0.2 - 4 - Math.sin(y * 0.4) * 1.5) < 1.1) return sea(t, x, y, 0.21);
        if (!wood(x, y)) return null;
        const h = 0.75 + hash(x * 2 + 100, y * 2 + 100) * 0.7;
        const edge = clamp01(1 - Math.abs(front - d) / 1.6) * live;
        return {
          h: h + edge * 0.35,
          color: shade('#4c8a4a', edge * 0.5 - hash(x + 60, y + 60) * 0.2),
        };
      };
      k.tint = (x, y) => {
        const d = Math.hypot(x - mage[0], y - mage[1]);
        const edge = clamp01(1 - Math.abs(front - d) / 1.3);
        return edge > 0 && t < go + 1.7 ? [color, 0.6 * edge * live] : null;
      };
      k.mage(mage, { size: 1.6 });
      glow(k, [...mage, 0.8], 2.2, color, live * 0.6);
      k.lamp(...mage, 0.8, color, live);
      finds.forEach(({ at, text }, j) => {
        const d = Math.hypot(at[0] - mage[0], at[1] - mage[1]);
        const when = go + 0.45 + (d / wide) * 0.8 + j * 0.15;
        const on = seg(t, when, when + 0.4) * live;
        beast(k, [...at, 0], j ? FUR : '#b08a5a', {
          size: 2,
          way: j ? 1 : -1,
          step: Math.sin(t + j),
        });
        halo(k, at, 0.05, 1.5 + 0.15 * Math.sin(t * 3 + j), color, on, 0.14);
        glow(k, [...at, 0.8], 2.6, color, on * 0.7);
        shock(k, at, 2.6, when, color, 10);
        // The caster feels the direction, not the exact place.
        const dir: Pt = [(at[0] - mage[0]) / d, (at[1] - mage[1]) / d];
        const tip = 3 + Math.sin(t * 3 + j) * 0.25;
        const head: P3 = [mage[0] + dir[0] * tip, mage[1] + dir[1] * tip, 0.9];
        beam(k, [[mage[0] + dir[0] * 1.3, mage[1] + dir[1] * 1.3, 0.9], head], color, 0.2, on, 300);
        for (const s of [-1, 1])
          beam(
            k,
            [
              [
                head[0] - dir[0] * 0.7 - dir[1] * s * 0.5,
                head[1] - dir[1] * 0.7 + dir[0] * s * 0.5,
                0.9,
              ],
              head,
            ],
            color,
            0.2,
            on,
            300,
          );
        k.status(at, text, when + 0.2, end);
      });
      k.tell(mage, go + 1.2, end, 'eye', 'Направление', 'и примерная даль до искомых');
      k.tell(mage, go + 1.8, end, 'gear', 'Огромная Область', 'вид зверя, растения или особь');
    },
  };
}

/** Thought bubble with a picture: animals talk with images, not with words. */
function thought(k: Stage, [x, y]: Pt, z: number, alpha: number, paint: () => void) {
  if (alpha <= 0) return;
  k.add(1100, () => {
    const { ctx } = k;
    ctx.globalAlpha = alpha;
    ctx.translate(...k.p(x, y, z));
    ctx.scale(k.ui, k.ui);
    ctx.fillStyle = '#f4efe6';
    ctx.beginPath();
    ctx.ellipse(0, -1.05, 1.5, 0.72, 0, 0, 7);
    ctx.fill();
    for (const [dx, dy, r] of [
      [-0.35, -0.24, 0.14],
      [-0.12, 0, 0.08],
    ]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, 7);
      ctx.fill();
    }
    ctx.translate(0, -1.05);
    paint();
  });
}

/** Small cube of a picture inside a thought. */
function icon(k: Stage, x: number, y: number, s: number, tone: string) {
  const at = (a: number, b: number): Pt => [x + a * s, y + b * s];
  k.poly([at(-1, -0.5), at(0, 0), at(0, 1.1), at(-1, 0.6)], shade(tone, -0.1));
  k.poly([at(1, -0.5), at(0, 0), at(0, 1.1), at(1, 0.6)], shade(tone, -0.35));
  k.poly([at(-1, -0.5), at(0, -1), at(1, -0.5), at(0, 0)], shade(tone, 0.2));
}

function animalTalk(): SpellScene {
  const mage: Pt = [-0.5, 1.5];
  const wolf: Pt = [2.2, 0.8];
  const owl: Pt = [2.8, -1.9];
  const ask = 0.7;
  const reply = 1.7;
  const smart = 3.4;
  const end = 5.4;
  return {
    color,
    board: 14,
    focus: [0.2, -0.9],
    zoom: 1.4,
    length: end + 0.2,
    single: true,
    poster: 2.6,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: '1 минута сосредоточения', actions: 0 },
        { at: ask - 0.1, label: '1 час разговоров', actions: 0 },
      ]);
      prelude(k, mage);
      const live = windowed(t, 0, end + 1, 0.4);
      k.mage(mage);
      halo(k, mage, 0.04, 0.05 + seg(t, 0, 0.9, easeOut) * 3.2, color, live * 0.5, 0.06);
      tree(k, [-2.5, 3], { size: 0.9 });
      k.block(...owl, 0, 0.8, '#77707e');
      const nod = Math.abs(Math.sin(t * 9)) * 0.08 * windowed(t, reply, reply + 0.7, 0.1);
      beast(k, [...wolf, nod], '#8b8f99', { way: -1, size: 1.35 });
      bird(k, [...owl, 1.15], '#b89a70', { size: 0.95, way: 1 });
      for (const [p, z] of [
        [wolf, 0.6],
        [owl, 1.2],
      ] as [Pt, number][])
        glow(k, [...p, z], 1.1, color, live * 0.35);
      tetherLight(k, mage, wolf, color, windowed(t, ask, smart, 0.3));
      tetherLight(k, mage, owl, '#a78bff', windowed(t, smart - 0.3, end + 1, 0.3));
      // The caster passes an image of enemies, the wolf answers where they went.
      thought(k, mage, 1.35, windowed(t, ask, reply - 0.05, 0.15), () => {
        icon(k, -0.45, 0, 0.28, TEAM.foe);
        icon(k, 0.45, 0, 0.28, TEAM.foe);
      });
      thought(k, wolf, 1.5, windowed(t, reply, smart - 0.15, 0.15), () => {
        icon(k, -0.75, 0, 0.24, TEAM.foe);
        const { ctx } = k;
        ctx.strokeStyle = '#3a3640';
        ctx.lineWidth = 0.09;
        ctx.beginPath();
        ctx.moveTo(-0.35, 0);
        ctx.lineTo(0.25, 0);
        ctx.moveTo(0.05, -0.17);
        ctx.lineTo(0.27, 0);
        ctx.lineTo(0.05, 0.17);
        ctx.stroke();
        icon(k, 0.75, -0.1, 0.32, '#4c8a4a');
      });
      k.say(owl, 'Они ушли в лес', smart, end, '#a78bff');
      k.lamp(...owl, 1, '#a78bff', windowed(t, smart - 0.3, end + 1, 0.3) * 0.7);
      k.tell(mage, ask, end, 'voice', 'Образы и эмоции', 'сложное передать трудно');
      k.tell(owl, smart, end, 'voice', 'Умные и магические', 'иногда отвечают словами', '#a78bff');
      k.lamp(...mage, 0.5, color, live * 0.4 + decay(t, 0, 0.8) * 0.5);
    },
  };
}

export const wildScenes: Record<string, () => SpellScene> = {
  'животные-чувства': animalSenses,
  'поиск-следов': trackSearch,
  'поиск-животных-и-растений': lifeSearch,
  'разговор-с-животными': animalTalk,
};
