import {
  arcPath,
  arrowTo,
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
  puffs,
  ripple,
  rune,
  shard,
  shock,
  shot,
  sweep,
} from '../fx';
import { slab } from '../machines';
import { die, snore, tree } from '../props';
import { mix, shade, type Icon, type P3, type Pt } from '../stage';
import { easeBack, easeIn, easeOut, hash, lerp, phase, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

/** Poisons that harm: darts, needles, flowers, fits of rage and the sleepy rain. */

const MAGE: Pt = [-2.5, 2.5];
const FOE: Pt = [2.5, -1.5];
const VIEW = { board: 16, focus: [-0.8, -1.2] as Pt, zoom: 1.3 };
const GREY = '#8d96a3';
const GOLD = '#f2c14e';
const HAND: P3 = [MAGE[0] + 0.45, MAGE[1] - 0.45, 0.6];

function corrosiveArrow(): SpellScene {
  const color = '#a4e04a';
  const hit = 0.7;
  const next = 2.6;
  const end = 4.4;
  const path = arcPath(HAND, [...FOE, 0.45], 1.5);
  return {
    color,
    ...VIEW,
    length: end + 0.2,
    crit: true,
    poster: 1.3,
    shakes: [{ at: next, power: 0.1 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 1 },
        { at: next - 0.5, label: 'Следующая атака', actions: 0 },
      ]);
      prelude(k, MAGE);
      k.mage(MAGE);
      const pal: Pt = [-0.9, 4];
      k.pal(pal);
      dart(k, path, 0, hit, k.crit ? 0.55 : 0.42, color);
      for (let j = 0; j < 14; j++) {
        // Smoke hangs along the arc of the flight.
        const u = j / 14;
        const born = u * hit;
        const q = path(u);
        puffs(
          k,
          [q[0], q[1]],
          0.12,
          color,
          windowed(t, born, born + 1, 0.3) * 0.8,
          1,
          300 + j,
          q[2],
        );
      }
      k.foe(FOE, { hits: [hit, next], tint: [color, seg(t, hit, hit + 0.5) * 0.3] });
      // Armour of plates; the acid eats one or two of them.
      const eaten = k.crit ? 2 : 1;
      [0.52, 0.28, 0.04].forEach((z, j) => {
        const gone = j < eaten ? seg(t, hit + 0.1 + j * 0.15, hit + 1 + j * 0.15) : 0;
        const melt = gone * z;
        const tone = mix('#a8adb5', color, gone);
        const alpha = 1 - seg(gone, 0.75, 1);
        slab(
          k,
          [FOE[0], FOE[1] + 0.42, z - melt],
          [0.86, 0.1],
          0.2 * (1 - gone * 0.6),
          tone,
          FOE[0] + FOE[1] + 0.4,
          alpha,
        );
        slab(
          k,
          [FOE[0] + 0.42, FOE[1], z - melt],
          [0.1, 0.86],
          0.2 * (1 - gone * 0.6),
          tone,
          FOE[0] + FOE[1] + 0.41,
          alpha,
        );
      });
      k.tint = (x, y) =>
        Math.hypot(x - FOE[0], y - FOE[1]) < 1.1 ? [color, seg(t, hit, hit + 0.8) * 0.4] : null;
      embers(k, [...FOE, 0.2], 0.7, color, windowed(t, hit, hit + 1.6, 0.3), 14);
      shock(k, FOE, 1.2, hit, color, 14);
      arrowTo(k, arcPath([...pal, 0.7], [...FOE, 0.65], 0.7), next, 0.5);
      blast(k, FOE, 0.5, next, '#fff0b8', 14);
      k.badges(FOE, [{ icon: 'hit', at: hit, until: end }], 0.2);
      k.tell(FOE, hit, end, 'hit', '{1}', 'урон ядом');
      const drop = k.crit ? 'Стойкость −2' : 'Стойкость −1';
      k.tell(
        FOE,
        hit + 0.4,
        end,
        'shield',
        drop,
        'против следующей атаки по цели',
        k.crit ? GOLD : color,
      );
    },
  };
}

function unstableCharge(): SpellScene {
  const color = '#d28bff';
  const hit = 0.6;
  const stop = 1.9;
  const end = 4.6;
  const tones = ['#ff6d86', '#ffd24a', '#7ddc5a', '#5fd6ff', '#d28bff', '#ff9a3c'];
  const effects: { icon: Icon; name: string }[] = [
    { icon: 'voice', name: 'Глухота' },
    { icon: 'heart', name: 'Очарование' },
    { icon: 'hidden', name: 'Слепота (2)' },
    { icon: 'wave', name: 'Тошнота' },
    { icon: 'gear', name: 'Немота' },
    { icon: 'lock', name: 'Обездвиженность' },
  ];
  return {
    color,
    ...VIEW,
    length: end + 0.2,
    crit: true,
    poster: 2.3,
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, MAGE);
      k.mage(MAGE);
      const path = arcPath(HAND, [...FOE, 0.45], 0.9);
      // A clot that cannot settle on one colour.
      const at = path(seg(t, 0, hit));
      const born = seg(t, -0.9, -0.2);
      if (t < hit)
        tones.forEach((tone, j) => {
          const a = t * 9 + (j / 6) * Math.PI * 2;
          const q: P3 = [
            at[0] + Math.cos(a) * 0.2,
            at[1] + Math.sin(a) * 0.2,
            at[2] + Math.sin(a * 2) * 0.14,
          ];
          orb(k, q, 0.17 * born, tone, born);
        });
      const picked = 5;
      const tone = tones[picked];
      const on = seg(t, stop + 0.4, stop + 0.8);
      k.foe(FOE, { hits: [hit], tint: [tone, on * 0.45] });
      tones.forEach((c, j) => shock(k, FOE, 0.8 + j * 0.16, hit + j * 0.03, c, 5));
      puffs(k, FOE, 0.9, color, windowed(t, hit, hit + 1, 0.3) * 0.7, 10, 31, 0.6);
      // The dice decide which effect sticks.
      const dice = k.crit ? [2, 6] : [6];
      dice.forEach((face, j) => {
        const u = seg(t, hit + 0.3, stop - 0.1 + j * 0.05, (v) => v);
        const hop = Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u) * 1.3;
        const from: Pt = [-0.6 + j * 1.2, 1.4 + j * 0.2];
        const p = blend([from[0] - 1.4, from[1] + 1.4], from, easeOut(u));
        const shown = windowed(t, hit + 0.3, end + 1, 0.15);
        const now = u < 1 ? 1 + ((Math.floor(t * 16) + j * 3) % 6) : face;
        const lost = j < dice.length - 1 ? seg(t, stop + 0.3, stop + 0.6) * 0.6 : 0;
        die(k, [p[0], p[1], hop], now, 0.75, shown * (1 - lost));
        if (j === dice.length - 1) halo(k, from, 0.04, 0.75, tone, on, 0.08);
      });
      for (let q = 0; q < 2; q++) {
        const r = 0.62 + q * 0.12;
        halo(k, FOE, 0.12 + q * 0.3, r, tone, on, 0.09);
      }
      k.badges(FOE, [
        { icon: 'hit', at: hit, until: end },
        { icon: effects[picked].icon, at: stop + 0.4, until: end, color: tone },
      ]);
      k.tell(FOE, hit, end, 'hit', '{1}', 'урон ядом');
      const roll = k.crit ? 'бросок 2d6, эффект на выбор' : 'бросок 1d6, один эффект из шести';
      k.tell(FOE, stop + 0.4, end, effects[picked].icon, effects[picked].name, roll, tone);
    },
  };
}

function disruptingPoison(): SpellScene {
  const color = '#8fe06a';
  const hit = 0.55;
  const cast = 1.5;
  const stop = 2.7;
  const end = 4.7;
  return {
    color,
    ...VIEW,
    length: end + 0.2,
    single: true,
    poster: stop + 0.15,
    shakes: [{ at: stop, power: 0.12 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: cast - 0.2, label: 'Действие цели', actions: 0 },
        { at: stop - 0.2, label: 'Реакция', actions: 0 },
      ]);
      prelude(k, MAGE);
      k.mage(MAGE);
      const snap = decay(t, stop - 0.15, 0.6);
      halo(k, MAGE, 0.05, 0.8, color, snap, 0.1);
      dart(k, arcPath(HAND, [...FOE, 0.4], 0.5), 0, hit, 0.32, color);
      const sick = seg(t, stop, stop + 0.4);
      k.foe(FOE, { hits: [hit, stop], tint: [color, 0.12 * seg(t, hit, hit + 0.3) + sick * 0.45] });
      // The poison hides inside: only a small seed is seen through the body.
      const seed = windowed(t, hit, stop, 0.2);
      const beat = 0.5 + 0.5 * Math.sin(t * 7);
      k.add(FOE[0] + FOE[1] + 0.9, () => {
        k.ctx.globalAlpha = seed * (0.6 + beat * 0.4);
        k.ctx.fillStyle = color;
        k.ctx.beginPath();
        k.ctx.arc(...k.p(...FOE, 0.36), 0.11 + beat * 0.03, 0, 7);
        k.ctx.fill();
      });
      glow(k, [...FOE, 0.36], 0.55, color, seed * (0.4 + beat * 0.4));
      // Enemy magic that will never be finished.
      const top: P3 = [FOE[0] - 0.7, FOE[1] - 0.1, 1.35];
      const grow = seg(t, cast, stop) * (t < stop ? 1 : 0);
      orb(k, top, 0.42 * grow, '#ff7a45');
      k.lamp(...top, '#ff7a45', grow);
      for (let j = 0; j < 10; j++) {
        const u = phase(t * 1.3 + j / 10);
        const a = j * 2.4;
        const far: P3 = [top[0] + Math.cos(a) * 1.3, top[1] + Math.sin(a) * 1.3, top[2]];
        shard(k, far.map((v, i) => lerp(v, top[i], u)) as P3, top, 0.12, '#ff7a45', grow * (1 - u));
      }
      debris(k, top, stop, '#ff7a45', 18, 1.7);
      blast(k, FOE, 0.7, stop, color, 18);
      puffs(k, FOE, 1, color, windowed(t, stop, stop + 1.6, 0.3), 14, 21, 0.8);
      k.actions(FOE, 3, t > cast ? 2 : 0, 0, windowed(t, cast - 0.4, stop, 0.2));
      k.badges(FOE, [
        { icon: 'hit', at: stop, until: end },
        { icon: 'off', at: stop + 0.25, until: end },
      ]);
      k.tell(FOE, hit, stop - 0.1, 'hidden', 'Скрытый яд', 'ждёт своего часа до конца боя', GREY);
      k.tell(FOE, stop, end, 'hit', '{1}', 'урон ядом');
      k.tell(FOE, stop + 0.4, end, 'off', 'Действие сорвано', 'если удался бросок на эффект');
      k.tell(
        FOE,
        stop + 0.9,
        end,
        'gear',
        'Ничего не вернётся',
        'Действия, Реакция и Воля потрачены',
        GREY,
      );
    },
  };
}

function deadlyNeedle(): SpellScene {
  const color = '#9ad13f';
  const hits = [0.45, 0.85];
  const ticks = [2, 3.2, 4.4];
  const end = 5.6;
  const second: Pt = [2.5, 0.9];
  return {
    color,
    ...VIEW,
    length: end + 0.2,
    crit: true,
    poster: 2.1,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: ticks[0] - 0.2, label: 'Конец каждого хода', actions: 0 },
      ]);
      prelude(k, MAGE);
      k.mage(MAGE);
      const targets = k.crit ? [FOE, second] : [FOE];
      targets.forEach((p, n) => {
        const at = hits[n];
        const stuck: P3 = [p[0] - 0.45, p[1] + 0.35, 0.5];
        const born: P3 = [HAND[0], HAND[1], 0.9 + n * 0.4];
        const gather = seg(t, -0.9 + n * 0.1, -0.3 + n * 0.1, easeBack);
        if (t < at - 0.3) shard(k, born, stuck, 0.55 * gather, '#5b7a1c');
        dart(k, arcPath(born, stuck, 0.2), at - 0.3, at, 0.55, color);
        if (t >= at) shard(k, stuck, [...p, 0.3], 0.42, '#5b7a1c');
        const ill = ticks.filter((s) => t >= s).length;
        const pulse = ticks.reduce((v, s) => v + decay(t, s, 0.7), 0);
        k.foe(p, {
          hits: [at, ...ticks],
          tint: [color, seg(t, at, at + 0.8) * 0.2 + ill * 0.14],
          size: 1 + pulse * 0.05,
        });
        // The poison runs through the veins on the faces of the body.
        const veins = seg(t, at + 0.1, at + 1.1);
        for (let j = 0; j < 7; j++) {
          const side = j % 2;
          const line = Array.from({ length: 6 }, (_, q): P3 => {
            const u = (q / 5) * veins;
            const across = -0.3 + u * 0.62;
            const z = 0.5 + (hash(j, 5 + n) - 0.5) * u * 1.1 + Math.sin(q * 2 + j) * 0.05;
            const up = Math.max(0.05, Math.min(0.68, z));
            return side
              ? [p[0] + 0.36, p[1] + 0.3 - u * 0.6, up]
              : [p[0] + across, p[1] + 0.36, up];
          });
          beam(
            k,
            line,
            color,
            0.045 + pulse * 0.03,
            seg(veins, 0, 0.15) * 0.9,
            p[0] + p[1] + 0.7,
            false,
          );
        }
        glow(k, [...p, 0.4], 1.2, color, veins * 0.25 + pulse * 0.6);
        k.lamp(...p, 0.4, color, veins * 0.3 + pulse * 0.6);
        ticks.forEach((s) => shock(k, p, 1, s, color, 9));
        k.badges(p, [
          { icon: 'hit', at, until: end },
          { icon: 'flame', at: ticks[0], until: end },
        ]);
      });
      if (k.crit) k.tell(MAGE, 0.1, end, 'gear', 'Две Иглы', 'Заклинание применяется дважды', GOLD);
      k.tell(FOE, hits[0], end, 'hit', '{1}', 'колющий урон');
      k.tell(FOE, ticks[0], end, 'flame', '{2}', 'ядом в конце каждого хода, 10 раундов');
      if (!k.crit)
        k.tell(FOE, ticks[1], end, 'gear', 'Бросок каждый ход', 'при провале яд развеется', GREY);
    },
  };
}

function nauseousFlower(): SpellScene {
  const color = '#c583e0';
  const leaf = '#7ddc5a';
  const grow = 0.1;
  const shut = 1.4;
  const end = 4.6;
  return {
    color,
    ...VIEW,
    length: end + 0.2,
    crit: true,
    poster: 1.1,
    draw(k, t) {
      k.introUntil = 0;
      k.lift = ripple(t, FOE, 1.8, grow, 0.25);
      prelude(k, MAGE);
      k.mage(MAGE);
      k.spot(FOE, windowed(t, -0.6, shut, 0.3), leaf);
      const sick = seg(t, shut, shut + 0.6);
      const sway = Math.sin(t * 3) * 0.08 * sick;
      k.foe(FOE, {
        hits: [shut],
        dx: sway,
        tint: [leaf, sick * 0.5],
        height: 1 - Math.sin(t * 6) * 0.05 * sick,
      });
      debris(k, [...FOE, 0.05], grow, '#6b5a45', 12, 1.3);
      // Two rows of petals open around the target and fold over it.
      const [fx, fy] = FOE;
      for (const row of [0, 1]) {
        const open = seg(t, grow + row * 0.15, grow + 0.6 + row * 0.15, easeBack);
        const fold = seg(t, shut - 0.4, shut, easeIn) - seg(t, shut + 0.25, shut + 0.9) * 0.45;
        for (let j = 0; j < 8; j++) {
          const a = ((j + row * 0.5) / 8) * Math.PI * 2 + t * 0.12;
          const at = (r: number, side: number, z: number): P3 => [
            fx + Math.cos(a) * r - Math.sin(a) * side,
            fy + Math.sin(a) * r + Math.cos(a) * side,
            z,
          ];
          const big = (row ? 1 : 1.25) * open;
          const base = at(0.45, 0, 0.02);
          const mid = lerp(1.2, 0.85, fold) * big;
          const rise = lerp(0.25, 0.75, fold) * big;
          const tip = at(lerp(2, 0.35, fold) * big, 0, lerp(0.45, 1.5, fold) * big);
          const front = Math.cos(a) + Math.sin(a) > 0;
          const tone = shade(row ? color : '#a35fc4', front ? 0.05 : -0.18);
          k.add(fx + fy + (front ? 0.55 + row * 0.05 : -0.4 - row * 0.05), () => {
            k.ctx.globalAlpha = open * (front ? 0.92 - fold * 0.25 : 1);
            const [b, l, r, top] = [
              base,
              at(mid, 0.38 * big, rise),
              at(mid, -0.38 * big, rise),
              tip,
            ].map((q) => k.p(...q));
            k.poly([b, l, top], tone);
            k.poly([b, r, top], shade(tone, -0.18));
          });
        }
      }
      k.lamp(...FOE, 0.4, color, seg(t, grow, 0.8) * 0.7);
      puffs(k, FOE, 1.4, leaf, windowed(t, shut, end + 1, 0.4) * 0.6, 14, 91, 1);
      embers(k, [...FOE, 0.3], 1.4, '#ffe08a', windowed(t, 0.5, end + 1, 0.4), 16);
      shock(k, FOE, 1.6, shut, color, 14);
      k.badges(
        FOE,
        [
          { icon: 'hit', at: shut, until: end },
          { icon: 'wave', at: shut + 0.3, until: end, color: leaf },
          ...(k.crit ? [{ icon: 'voice' as Icon, at: shut + 0.7, until: end, color: GOLD }] : []),
        ],
        0.6,
      );
      k.tell(FOE, shut, end, 'hit', '{1}', 'урон ядом');
      k.tell(FOE, shut + 0.4, end, 'wave', 'Тошнота', 'до 10 раундов, бросок каждый ход', leaf);
      if (k.crit) k.tell(FOE, shut + 0.8, end, 'voice', 'Немота', 'на столько же раундов', GOLD);
    },
  };
}

function berserkPoison(): SpellScene {
  const color = '#ff5a3c';
  const hit = 0.6;
  const blows = [2, 2.7, 3.4];
  const end = 4.8;
  const friend: Pt = [3.9, 0.4];
  return {
    color,
    ...VIEW,
    length: end + 0.2,
    single: true,
    poster: blows[1] + 0.05,
    shakes: blows.map((at) => ({ at, power: 0.1 })),
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, MAGE);
      k.mage(MAGE);
      const path = arcPath(HAND, [...FOE, 0.5], 1.2);
      // The mixture is not stable: it boils on the way.
      const flight = seg(t, 0, hit, (u) => u);
      if (t < hit) {
        const at = path(flight);
        orb(k, at, 0.24 * seg(t, -0.9, -0.2) * (1 + Math.sin(t * 40) * 0.2), color);
        puffs(k, [at[0], at[1]], 0.25, '#a4e04a', seg(t, -0.9, -0.2) * 0.8, 5, 12, at[2]);
      }
      const rage = seg(t, hit, hit + 0.8);
      const wild = windowed(t, hit + 0.2, end + 1, 0.4);
      const jolt = Math.sin(t * 45) * 0.035 * wild;
      // Every blow goes somewhere else: into the air, the ground and a friend.
      const goals: Pt[] = [
        [0.7, -2.6],
        [2.1, -0.9],
        [3.2, -0.3],
      ];
      let at: Pt = FOE;
      goals.forEach((goal, j) => {
        at = blend(at, goal, seg(t, blows[j] - 0.3, blows[j], easeIn));
      });
      k.foe(at, { hits: [hit], tint: [color, rage * 0.6], dx: jolt, size: 1 + rage * 0.15 });
      k.foe([friend[0] + seg(t, blows[2], blows[2] + 0.3, easeOut) * 0.5, friend[1]], {
        hits: [blows[2]],
      });
      k.lamp(...at, 0.5, color, rage * (0.7 + 0.3 * Math.sin(t * 12)));
      glow(k, [...at, 0.4], 1.4, color, rage * 0.4);
      for (let j = 0; j < 6; j++) {
        const u = phase(t * 1.4 + j / 6);
        puffs(
          k,
          [at[0] + (hash(j, 7) - 0.5) * 0.7, at[1]],
          0.08,
          '#ff8a6a',
          wild * (1 - u) * 0.7,
          1,
          400 + j,
          0.7 + u,
        );
      }
      const hitsAt: Pt[] = [
        [0, -2.9],
        [1.6, -0.3],
        [3.7, 0.1],
      ];
      hitsAt.forEach((p, j) => {
        sweep(k, goals[j], 0.45, 1.3, j * 1.9 + 1, 2.3, blows[j] - 0.05, color, 0.4);
        shock(k, p, 1, blows[j], j === 2 ? color : '#d8cfc4', 10);
        if (j < 2) debris(k, [...p, 0.1], blows[j], '#5a525e', 10, 1.5);
      });
      blast(k, FOE, 0.5, hit, color, 14);
      k.badges(at, [{ icon: 'flame', at: hit + 0.2, until: end }], 0.15);
      k.tell(FOE, hit + 0.3, end, 'flame', 'Агрессия', 'рвётся в драку, забыв о тактике');
      k.tell(FOE, blows[1], end, 'off', 'Промахи', 'хуже владеет собой и ошибается', GREY);
    },
  };
}

function poisonAura(): SpellScene {
  const color = '#7fd14a';
  const hits = [2, 2.9];
  const end = 4.6;
  const foes: Pt[] = [
    [1.4, -3],
    [2.8, -0.9],
  ];
  return {
    color,
    ...VIEW,
    length: end + 0.2,
    crit: true,
    poster: hits[0] + 0.15,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Каст', actions: 2 },
        { at: 1.5, label: 'Любая атака: 10 раундов', actions: 0 },
      ]);
      prelude(k, MAGE);
      const on = seg(t, 0, 0.8);
      k.mage(MAGE);
      puffs(k, MAGE, 0.95, color, on * 0.75, k.crit ? 26 : 16, 51, 0.9);
      embers(k, [...MAGE, 0.1], 1, color, on, k.crit ? 24 : 14);
      halo(k, MAGE, 0.04, 0.05 + seg(t, 0, 0.6, easeOut) * 1.15, color, on, 0.1);
      k.lamp(...MAGE, 0.5, color, on * 0.9);
      foes.forEach((p, j) => {
        const at = hits[j];
        const path = arcPath(HAND, [...p, 0.45], 0.4);
        shot(k, path, at - 0.45, at, 0.17, '#ffd98a');
        // Drops of poison follow the spell wherever it flies.
        for (let q = 0; q < (k.crit ? 9 : 5); q++) {
          const u = (t - (at - 0.4) - q * 0.02) / 0.45;
          if (u <= 0 || u >= 1) continue;
          const c = path(u);
          const a = q * 1.9 + t * 14;
          orb(
            k,
            [c[0] + Math.cos(a) * 0.3, c[1] + Math.sin(a) * 0.3, c[2] + Math.sin(a) * 0.15],
            0.09,
            color,
          );
        }
        k.foe(p, { hits: [at, at + 0.35], tint: [color, seg(t, at + 0.3, at + 0.7) * 0.4] });
        shock(k, p, 0.9, at, '#ffd98a', 9);
        shock(k, p, k.crit ? 1.6 : 1.2, at + 0.3, color, k.crit ? 18 : 10);
        puffs(k, p, 0.8, color, windowed(t, at + 0.3, at + 1.6, 0.3), k.crit ? 16 : 9, 60 + j, 0.7);
        k.badges(p, [
          { icon: 'hit', at, until: end, color: '#ffd98a' },
          { icon: 'hit', at: at + 0.35, until: end },
        ]);
      });
      const bonus = k.crit ? '+2 урона ядом' : '+1 урон ядом';
      k.tell(MAGE, 0.5, end, 'hit', bonus, 'к каждому атакующему действию');
    },
  };
}

function sleepyRain(): SpellScene {
  const color = '#8d9bff';
  const mage: Pt = [-5.5, 5.5];
  const rain = 1;
  const end = 6;
  const houses: Pt[] = [
    [-1.5, -5.5],
    [3.5, -6.5],
    [6.5, -2.5],
    [-3.5, 0.5],
    [4.5, 3.5],
  ];
  const people: { from: Pt; to: Pt; at: number }[] = [
    { from: [0.5, -2.5], to: [2.5, -3.5], at: 2.5 },
    { from: [3.5, 0.5], to: [1.5, 0.5], at: 2.9 },
    { from: [6.5, 0.5], to: [5.5, -4.5], at: 3.3 },
    { from: [-2.5, 4.5], to: [0.5, 4.5], at: 3.6 },
    { from: [-4.5, -3.5], to: [-1.5, -2.5], at: 4 },
  ];
  return {
    color,
    board: 28,
    focus: [0, -1.6],
    zoom: 0.68,
    length: end + 0.2,
    single: true,
    poster: 4.4,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Ритуал', actions: 0 },
        { at: rain, label: 'Дождь', actions: 0 },
        { at: people[0].at, label: 'Сон', actions: 0 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      rune(k, [...mage, 0.03], 1.7, t, color, windowed(t, -1.4, end + 1, 0.4));
      const wet = seg(t, rain - 0.4, rain + 1);
      k.tint = (x, y) => ['#141a33', wet * (0.42 + hash(x + 50, y + 50) * 0.16)];
      k.column = (x, y) => {
        const house = houses.find((h) => h[0] === x && h[1] === y);
        return house ? { h: 1.25 + hash(x + 9, y + 9) * 0.5, color: '#8a7466' } : null;
      };
      tree(k, [-7.5, -1.5], { size: 1.1 });
      tree(k, [8.5, 1.5], { size: 1.1 });
      people.forEach(({ from, to, at }) => {
        const u = seg(t, 0, at, (v) => v);
        const p = blend(from, to, u);
        const sleep = seg(t, at, at + 0.7);
        const hop = Math.abs(Math.sin(t * lerp(8, 3, seg(t, rain, at)))) * 0.12 * (1 - sleep);
        k.pal(p, {
          z: t < at ? hop : 0,
          height: 1 - sleep * 0.5,
          tint: [color, sleep * 0.4],
          size: 1.15,
        });
        snore(k, p, sleep, 1.35);
      });
      // Heavy clouds of blocks and slanting rain under them.
      const sky = seg(t, 0, rain + 0.4);
      for (let j = 0; j < 26; j++) {
        const x = (hash(j, 181) - 0.5) * 20 + (1 - sky) * 5;
        const y = (hash(j, 182) - 0.5) * 20 - (1 - sky) * 5;
        const w = 1.8 + hash(j, 183) * 1.8;
        const z = 6.2 + hash(j, 184) * 0.7 + Math.sin(t + j) * 0.08;
        k.add(500 + x + y, () => {
          k.ctx.globalAlpha = sky * 0.3;
          k.boxNow(x, y, z, w, 0.5, '#5a6080');
        });
      }
      k.add(400, () => {
        const { ctx } = k;
        ctx.strokeStyle = '#aebcff';
        ctx.lineWidth = 0.045;
        ctx.globalAlpha = wet * 0.6;
        ctx.beginPath();
        for (let j = 0; j < 190; j++) {
          const x = (hash(j, 185) - 0.5) * 27;
          const y = (hash(j, 186) - 0.5) * 27;
          const z = 6.5 * (1 - phase(t * 1.5 + hash(j, 187)));
          ctx.moveTo(...k.p(x, y, z));
          ctx.lineTo(...k.p(x + 0.08, y - 0.08, z + 0.7));
        }
        ctx.stroke();
      });
      for (let j = 0; j < 14; j++) {
        const p: Pt = [(hash(j, 188) - 0.5) * 20, (hash(j, 189) - 0.5) * 20];
        const u = phase(t * 1.1 + j * 0.37);
        halo(k, p, 0.04, 0.1 + u * 0.7, '#aebcff', wet * (1 - u) * 0.6, 0.05);
      }
      k.tell(mage, rain, end, 'wave', 'Усыпляющий Дождь', 'над Локацией или её частью');
      k.tell(
        people[0].to,
        people[0].at + 0.3,
        end,
        'off',
        'Глубокий сон',
        'до 24 часов, если нет защиты',
      );
      k.tell(
        people[0].to,
        people[4].at,
        end,
        'bolt',
        'Разбудит',
        'сильная боль или мощная магия',
        GREY,
      );
    },
  };
}

export const toxinScenes: Record<string, () => SpellScene> = {
  'коррозийная-стрела': corrosiveArrow,
  'нестабильный-заряд-элая': unstableCharge,
  'сбивающий-яд': disruptingPoison,
  'смертельная-игла': deadlyNeedle,
  'тошнотворный-цветок': nauseousFlower,
  'яд-берсерка': berserkPoison,
  'ядовитая-аура': poisonAura,
  'усыпляющий-дождь': sleepyRain,
};
