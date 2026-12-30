import { PALETTE, type Point } from '../kit';
import { RANGE, zoomIn, fixed, mix, curve, decay, stroke, needle, arrow, slash } from '../props';
import { clamp01, lerp, easeIn, easeOut, seg, windowed, hash, phase } from '../timing';
import type { SpellScene } from '../types';

const TECH = '#5fc4ff';

function reaperKill(): SpellScene {
  const color = TECH;
  const [x, y]: Point = [8.5, 4.5];
  const cuts = [0.25, 0.42, 0.59, 0.76, 0.93];
  const done = 1.35;
  const spots: Point[] = [
    [7.5, 4.5],
    [9.4, 3.8],
    [8.5, 5.5],
    [7.7, 3.7],
    [9.5, 4.8],
  ];
  const place = (t: number): Point => {
    if (t < cuts[0] - 0.1) return mix([5.5, 6.5], [7.4, 4.9], seg(t, -2.8, -1.3));
    return spots[
      Math.max(
        0,
        cuts.findLastIndex((at) => t >= at - 0.1),
      )
    ];
  };
  return {
    color,
    lead: 3,
    length: 4.2,
    caster: [5.5, 4.5],
    camera: [...fixed(7.4, 4.6, 1.75), { at: -0.6, x: 7.8, y: 4.5, zoom: 2 }],
    poster: 0.65,
    shakes: cuts.map((at) => ({ at, power: 0.14 })),
    steps: [
      { at: -3, text: 'Жнец, автоматон с двумя серпами, подкрадывается невидимым.' },
      { at: -1.1, text: 'Приказ: 2 действия и 1 Воля.' },
      { at: 0.15, text: 'Серия быстрых ударов: 5d4 режущего урона.' },
      { at: done, text: 'Атака из Невидимости удваивает кости урона.' },
      { at: 2.8, text: 'После удара Жнец снова на виду.' },
    ],
    draw(k, t) {
      k.actor('caster', 5.5, 4.5);
      k.actor('enemy', x, y, {
        hits: cuts,
        mood: t > cuts[0] ? 'hurt' : 'normal',
        look: t < 0 ? 1 : -1,
      });

      const [rx, ry] = place(t);
      const seen = lerp(0.16 + Math.sin(t * 5) * 0.05, 1, seg(t, 0.05, 0.25));
      // Heat-haze outline while cloaked.
      stroke(k, color, (ctx) => ctx.ellipse(rx, ry, 0.42 + Math.sin(t * 9) * 0.03, 0.42, 0, 0, 7), {
        width: 0.03,
        alpha: (1 - seen) * 0.5,
        dash: [0.1, 0.14],
        dashOffset: t,
      });
      cuts.forEach((at, j) => {
        k.actor('automaton', ...spots[j], { alpha: decay(t, at + 0.05, 0.3) * 0.35, color });
      });
      const facing = rx > x ? -1 : 1;
      for (const side of [-1, 1]) {
        k.scoped(seen, (ctx) => {
          ctx.translate(rx + side * 0.36, ry + 0.08);
          ctx.scale(facing, 1);
          ctx.rotate(-0.5 + side * 0.3 + (t > cuts[0] - 0.1 && t < done ? t * 24 : 0));
          k.neon(color, 0.35);
          ctx.strokeStyle = '#d6f3ff';
          ctx.lineCap = 'round';
          ctx.lineWidth = 0.05;
          ctx.beginPath();
          ctx.moveTo(0, 0.25);
          ctx.lineTo(0, 0);
          ctx.stroke();
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.09;
          ctx.beginPath();
          ctx.arc(0.22, -0.05, 0.25, Math.PI, Math.PI * 1.85);
          ctx.stroke();
        });
      }
      k.actor('automaton', rx, ry, { alpha: seen, look: facing });
      cuts.forEach((at, j) => {
        slash(k, t - at, x, y, 1.05, j * 2.3, color, { sweep: 2.6, life: 0.4, width: 0.34 });
        slash(k, t - at - 0.04, x, y, 0.75, j * 2.3 + 1.6, '#ffffff', { sweep: 2.2, life: 0.3 });
        k.burst(t - at, x, y, '#d6f3ff', { n: 12, speed: 5, seed: j + 1 });
      });
      k.pop(t - 0.95, x - 0.95, y, '5d4', '#d6f3ff', 0.65);
      k.pop(t - done, x + 0.95, y, '× 2', color, 0.9);
      k.ring(t - done, x, y, 1.6, color, 0.5);
      k.status(
        lerp(5.5, 7.2, seg(t, -2.8, -1.3)),
        6.3,
        'Невидимость',
        color,
        windowed(t, -2.7, 0.1, 0.2),
      );
    },
  };
}

function robotHandPull(): SpellScene {
  const color = TECH;
  const y = 4.5;
  const grab = 0.5;
  const pull = 0.95;
  const end = 1.5;
  const from = 10.5;
  return {
    color,
    lead: 2.2,
    length: 4.2,
    caster: [2.5, 5.5],
    camera: fixed(6.8, 4.6, 1.5),
    poster: 0.75,
    shakes: [
      { at: grab, power: 0.12 },
      { at: end, power: 0.25 },
    ],
    steps: [
      { at: -2.2, text: 'Робот-Рука достаёт на Среднюю Дистанцию.' },
      { at: -1.1, text: 'Приказ: 2 действия.' },
      { at: 0.05, text: 'Механическая рука вытягивается и цепляет цель.' },
      { at: pull, text: 'Наложение: рывок подтягивает её на Ближнюю Дистанцию к роботу.' },
      { at: 2.2, text: 'За 1 Волю этим же действием можно сразу отдать Приказ: Схватить.' },
    ],
    draw(k, t) {
      const rx = 3.6;
      const out = seg(t, 0, grab, easeOut);
      const u = seg(t, pull, end, easeIn);
      const ex = lerp(from, 4.75, u);
      const claw = lerp(4.1, t > grab ? ex - 0.45 : from - 0.45, out);
      const grip = seg(t, grab - 0.05, grab + 0.08);
      const strain = windowed(t, grab, pull, 0.1) * Math.sin(t * 55) * 0.05;
      k.actor('caster', 2.5, 5.5);
      if (u > 0 && u < 1)
        k.trail(
          (p) => [lerp(from, 4.75, seg(p, pull, end, easeIn)), y],
          t,
          pull,
          0.3,
          PALETTE.enemy,
          0.2,
        );
      k.actor('enemy', ex + strain, y, {
        hits: [grab, end],
        mood: t > grab ? 'hurt' : 'normal',
        tilt: u * 0.3,
      });
      k.actor('automaton', rx, y);
      k.actor('automaton', rx, y - 0.02, { alpha: seg(t, -0.6, 0) * 0.3, color });

      // Telescopic arm: nested segments with joints.
      const n = 7;
      for (let j = 0; j < n; j++) {
        const a = lerp(rx + 0.3, claw, j / n);
        const b = lerp(rx + 0.3, claw, (j + 1) / n);
        const w = 0.26 - j * 0.02;
        k.scoped(1, (ctx) => {
          ctx.fillStyle = j % 2 ? '#77838d' : PALETTE.automaton;
          ctx.strokeStyle = '#dbe5ec';
          ctx.lineWidth = 0.025;
          ctx.beginPath();
          ctx.roundRect(a, y - w / 2 + strain, Math.max(0.05, b - a), w, 0.05);
          ctx.fill();
          ctx.stroke();
        });
        k.glow(b, y, 0.22, color, 0.6);
      }
      for (const angle of [-0.75, 0, 0.75]) {
        const spread = angle * (1.25 - grip * 0.5);
        stroke(
          k,
          '#dbe5ec',
          (ctx) => {
            ctx.moveTo(claw, y);
            const mx = claw + 0.3;
            const my = y + spread * 0.55;
            ctx.lineTo(mx, my);
            ctx.lineTo(mx + 0.32, y + spread * (0.75 - grip * 0.35));
          },
          { width: 0.11, glow: 0.1 },
        );
      }
      k.orb(claw, y, 0.12, color);
      for (let j = 0; j < 5; j++) {
        const sy = y + (j - 2) * 0.24;
        stroke(
          k,
          color,
          (ctx) => {
            ctx.moveTo(ex + 0.5, sy);
            ctx.lineTo(ex + 1.1 + hash(j, 3), sy);
          },
          { width: 0.04, alpha: windowed(t, pull, end, 0.1) },
        );
      }
      k.burst(t - grab, from - 0.3, y, '#d6f3ff', { n: 20, speed: 4, seed: 2 });
      k.ring(t - end, 4.75, y, 1.1, color, 0.4);
      k.burst(t - end, 4.75, y + 0.3, '#b5a89a', { n: 20, speed: 3.5, gravity: 2, seed: 3 });
      k.status(4.6, y - 1.1, 'Притянут', color, windowed(t, end + 0.1, 3.9, 0.2));
    },
  };
}

function revolverRapidFire(): SpellScene {
  const color = TECH;
  const [cx, cy]: Point = [2.5, 4.5];
  const enemies: Point[] = [
    [8.5, 2.5],
    [9.5, 4.5],
    [8.5, 6.5],
  ];
  const shots = [0.2, 0.7, 1.2];
  const flight = 0.16;
  const aim = (j: number) => Math.atan2(enemies[j][1] - cy, enemies[j][0] - cx - 0.5);
  return {
    color,
    lead: 2.2,
    length: 4,
    caster: [cx, cy],
    range: RANGE.medium,
    camera: zoomIn(6.6, 4.3, 1.3),
    poster: 0.82,
    shakes: shots.map((at) => ({ at, power: 0.18 })),
    steps: [
      { at: -2.2, text: 'Револьвер бьёт на Среднюю Дистанцию, в барабане 3 патрона.' },
      { at: -1.1, text: '1 действие.' },
      {
        at: shots[0],
        text: 'Очередь переводится от цели к цели: по 1d6 колющего урона за выстрел.',
      },
      { at: shots[2], text: 'Каждый выстрел считается отдельной атакой.' },
      { at: 2.2, text: 'Барабан пуст, дальше нужна Перезарядка.' },
    ],
    draw(k, t) {
      const angle =
        aim(0) * (1 - seg(t, 0.4, 0.62)) +
        aim(1) * (seg(t, 0.4, 0.62) - seg(t, 0.9, 1.12)) +
        aim(2) * seg(t, 0.9, 1.12);
      const kick = shots.reduce((v, at) => v + decay(t, at, 0.22), 0);
      enemies.forEach((p, j) => {
        const hit = shots[j] + flight;
        k.actor('enemy', ...p, { hits: [hit], mood: t > hit ? 'hurt' : 'normal' });
      });
      k.actor('caster', cx - kick * 0.08, cy);

      // Laser sight and the revolver itself.
      const held = seg(t, -0.9, -0.5);
      stroke(
        k,
        '#ff4d6d',
        (ctx) => {
          ctx.moveTo(cx + 0.5, cy);
          ctx.lineTo(cx + 0.5 + Math.cos(angle) * 7, cy + Math.sin(angle) * 7);
        },
        { width: 0.02, alpha: windowed(t, -0.3, 1.25, 0.15) * 0.5, glow: 0 },
      );
      k.scoped(held, (ctx) => {
        ctx.translate(cx + 0.48, cy + 0.05);
        ctx.rotate(angle - kick * 0.45);
        k.neon(color, 0.25);
        ctx.fillStyle = '#cfd9e0';
        ctx.beginPath();
        ctx.roundRect(0.05, -0.12, 0.62, 0.12, 0.03);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-0.08, -0.08);
        ctx.lineTo(0.12, -0.04);
        ctx.lineTo(0.02, 0.27);
        ctx.lineTo(-0.15, 0.24);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0.17, -0.04, 0.11, 0, 7);
        ctx.fill();
      });
      shots.forEach((at, j) => {
        const a = aim(j);
        const muzzle: Point = [cx + 0.5 + Math.cos(a) * 0.75, cy + Math.sin(a) * 0.75];
        const goal = enemies[j];
        const flash = decay(t, at, 0.12);
        k.glow(...muzzle, 1.1, '#fff2c8', flash);
        for (let s = 0; s < 5; s++)
          needle(k, ...muzzle, a + (s - 2) * 0.55, 0.5 * flash, '#fff2c8', flash);
        stroke(
          k,
          color,
          (ctx) => {
            ctx.moveTo(...muzzle);
            ctx.lineTo(...mix(muzzle, goal, clamp01((t - at) / flight)));
          },
          { width: 0.08, alpha: decay(t, at, 0.35) },
        );
        if (t > at && t < at + flight) k.orb(...mix(muzzle, goal, (t - at) / flight), 0.13, color);
        k.burst(t - at - flight, ...goal, '#d6f3ff', {
          n: 24,
          speed: 5.5,
          dir: a,
          spread: 2.2,
          seed: j,
        });
        k.ring(t - at - flight, ...goal, 0.9, color, 0.35);
        k.pop(t - at - flight, ...goal, '1d6', '#d6f3ff', 0.55);
      });
      // Ammo counter.
      const left = 3 - shots.filter((at) => t >= at).length;
      const hud = windowed(t, -2, 3.7, 0.25);
      k.pips(cx, cy + 1.25, 3, left, color, hud);
      k.status(cx, cy + 1.7, left ? 'Патроны' : 'Пусто', left ? color : '#ff8a7a', hud);
    },
  };
}

function armorRedirect(): SpellScene {
  const color = TECH;
  const [cx, cy]: Point = [5.5, 4.5];
  const allies: Point[] = [
    [6.5, 2.5],
    [5.5, 6.5],
  ];
  const hits = [1.5, 2.6];
  const lane = (j: number) => {
    const from: Point = [12.6, j ? 6.6 : 2.4];
    const near: Point = [allies[j][0] + 1.2, allies[j][1]];
    const bend = curve(
      near,
      [allies[j][0] + 0.2, allies[j][1]],
      [cx + 0.4, cy + (j ? 0.25 : -0.25)],
    );
    return (u: number): Point => (u < 0.6 ? mix(from, near, u / 0.6) : bend((u - 0.6) / 0.4));
  };
  return {
    color,
    lead: 1.8,
    length: 5,
    caster: [cx, cy],
    camera: fixed(8, 4.4, 1.4),
    poster: 1.36,
    shakes: hits.map((at) => ({ at, power: 0.18 })),
    steps: [
      { at: -1.8, text: 'Заклинатель в Энергетической Броне прикрывает команду.' },
      { at: -1.1, text: '1 действие.' },
      { at: 0, text: 'Вокруг раскрывается Малая Область перенаправления на 2 раунда.' },
      { at: 0.9, text: 'Дальняя атака летит в союзника, и броня переманивает её на себя.' },
      { at: hits[1], text: 'Дополнительных действий это не требует.' },
    ],
    draw(k, t) {
      const on = windowed(t, 0, 4.7, 0.35);
      k.cells(cx, cy, 2.8, color, on * 0.9, seg(t, 0, 0.5, easeOut));
      stroke(k, color, (ctx) => ctx.arc(cx, cy, 3 * seg(t, 0, 0.5, easeOut), 0, 7), {
        width: 0.05,
        alpha: on * 0.8,
        dash: [0.35, 0.2],
        dashOffset: -t * 1.2,
      });
      // Field lines flowing towards the armour.
      for (let j = 0; j < 12; j++) {
        const a = (j / 12) * Math.PI * 2 + t * 0.4;
        const r = 3 - phase(t * 0.8 + hash(171, j)) * 2.3;
        stroke(
          k,
          color,
          (ctx) => {
            ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
            ctx.lineTo(cx + Math.cos(a) * (r - 0.35), cy + Math.sin(a) * (r - 0.35));
          },
          { width: 0.045, alpha: on * 0.6 },
        );
      }
      allies.forEach((p, j) => k.actor('ally', ...p, { mood: t > hits[j] ? 'happy' : 'normal' }));
      for (const row of [2.4, 6.6]) {
        k.actor('enemy', 13, row);
        stroke(k, PALETTE.ink, (ctx) => ctx.arc(12.8, row, 0.5, 2.2, 4.1), { width: 0.06 });
      }
      k.actor('caster', cx, cy, { hits });
      // Armour plates.
      const flare = hits.reduce((v, at) => v + decay(t, at, 0.5), 0);
      k.glow(cx, cy, 1.1 + flare, color, 0.35 + flare * 0.6);
      for (let j = 0; j < 4; j++) {
        const a = j * (Math.PI / 2) + 0.2;
        stroke(k, flare > 0.4 ? '#ffffff' : color, (ctx) => ctx.arc(cx, cy, 0.5, a, a + 1.15), {
          width: 0.12,
        });
      }
      hits.forEach((at, j) => {
        const path = lane(j);
        const u = (t - at + 0.8) / 0.8;
        if (u > 0 && u < 1) {
          const [x, y] = path(u);
          const [nx, ny] = path(Math.min(1, u + 0.03));
          if (u > 0.6) {
            k.trail((p) => path(clamp01((p - at + 0.8) / 0.8)), t, at - 0.32, 0.12, color, 0.2);
            k.glow(x, y, 0.7, color, 0.8);
          }
          arrow(k, x, y, Math.atan2(ny - y, nx - x));
        }
        k.ring(t - at, cx, cy, 1.2, color, 0.45);
        k.burst(t - at, cx + 0.4, cy, '#d6f3ff', { n: 22, speed: 4.5, spread: 2.6, seed: j });
      });
      k.status(cx, cy + 0.95, 'Перенаправление', color, windowed(t, 0.3, 4.7, 0.2));
    },
  };
}

export const devicesScenes: Record<string, () => SpellScene> = {
  'жнец-мк1-приказ-убить': reaperKill,
  'робот-рука-мк1-приказ-притащить': robotHandPull,
  'трехзарядный-магический-револьвер-м1-быстрые-выстрелы': revolverRapidFire,
  'энергетическая-броня-мк1-перенаправление': armorRedirect,
};
