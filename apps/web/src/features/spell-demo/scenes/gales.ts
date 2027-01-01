import { afterimages, beam, blend, debris, glow, halo, prelude, puffs, ripple, shock } from '../fx';
import { CELLS, TEAM, type P3, type Pt } from '../stage';
import { easeIn, easeOut, lerp, seg, thrust, windowed } from '../timing';
import type { SpellScene } from '../types';
import { gusts, swirl, updraft } from './winds';

/** Air: plain attacks, at one target and at a crowd. */

const color = '#9fdcec';
const WIND = '#d9f6fd';
const GOLD = '#f2c14e';

function squall(): SpellScene {
  const mage: Pt = [-7.5, 2.5];
  const centre: Pt = [2, 0];
  const foes: { at: Pt; way: Pt; wall?: boolean }[] = [
    { at: [1.5, -1.5], way: [0, -1], wall: true },
    { at: [3.5, 0.5], way: [1, 0] },
    { at: [0.5, 1.5], way: [-0.6, 0.8] },
  ];
  const wallY = -4.5;
  const boom = 1;
  const flown = boom + 0.3;
  const end = 3.9;
  return {
    color,
    board: 26,
    focus: [-1.2, -0.3],
    zoom: 0.92,
    length: end + 0.2,
    crit: true,
    poster: 1.2,
    shakes: [{ at: boom, power: 0.3 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      k.area(centre, CELLS.smallArea, windowed(t, -0.6, boom + 0.6, 0.3), seg(t, -0.6, 0));
      k.column = (x, y) =>
        y === wallY && Math.abs(x - 1.5) < 4 ? { h: 1.1, color: '#8a8177' } : null;
      k.lift = ripple(t, centre, 3.5, boom, 0.5);
      // All the air of the area is squeezed into one point and then lets go.
      const pull = seg(t, 0, boom, easeIn);
      const held = windowed(t, 0, boom + 0.04, 0.15);
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * Math.PI * 2 + t * 2;
        const line = Array.from({ length: 9 }, (_, q): P3 => {
          const r = lerp(3, 0.25, pull) + q * 0.13 * (1 - pull);
          return [
            centre[0] + Math.cos(a + q * 0.1) * r,
            centre[1] + Math.sin(a + q * 0.1) * r,
            0.3 + pull * 0.4,
          ];
        });
        beam(k, line, j % 2 ? WIND : color, 0.08, held);
      }
      glow(k, [...centre, 0.7], 0.6 + pull * 1.1, WIND, held * pull);
      k.lamp(...centre, 0.8, color, held * pull * 1.2 + windowed(t, boom, boom + 0.5, 0.1));
      for (let j = 0; j < 4; j++) {
        const u = seg(t, boom + j * 0.05, boom + 0.45 + j * 0.05, easeOut);
        halo(
          k,
          centre,
          0.1 + j * 0.22,
          0.2 + u * 3.1,
          j % 2 ? WIND : color,
          u > 0 ? 1 - u : 0,
          0.14,
        );
      }
      shock(k, centre, CELLS.smallArea, boom, WIND, 30);
      debris(k, [...centre, 0.2], boom, '#5a525e', 18, 2.6);
      foes.forEach(({ at, way, wall }) => {
        const u = seg(t, boom + 0.06, flown, easeOut);
        const far: Pt = [at[0] + way[0] * 2, at[1] + way[1] * 2];
        const place = blend(at, far, u);
        const moving = windowed(t, boom + 0.04, flown + 0.1, 0.06);
        if (moving > 0) afterimages(k, at, place, TEAM.foe, moving * 0.6);
        k.foe(place, {
          z: Math.sin(Math.PI * u) * 0.35,
          hits: wall ? [boom + 0.05, flown] : [boom + 0.05],
        });
        if (wall) {
          shock(k, far, 1, flown, '#d8cfc4', 16);
          debris(k, [far[0], far[1] - 0.5, 0.6], flown, '#8a8177', 12, 1.5);
        }
        k.badges(place, [{ icon: 'hit', at: boom + 0.1, until: end }]);
      });
      k.tell(centre, boom, end, 'hit', '{1}', 'дробящий урон каждому', k.crit ? GOLD : color);
      k.tell(centre, flown, end, 'wave', '10 футов', 'от центра во все стороны');
      k.tell([1.5, -3.5], flown + 0.3, end, 'stone', '+2d6', 'об стену');
    },
  };
}

function verdict(): SpellScene {
  const mage: Pt = [-5.5, 3.5];
  const foe: Pt = [3.5, -1.5];
  const rise = 0.1;
  const strike = 2.2;
  const end = 4.3;
  const high = CELLS.small * 0.75;
  return {
    color,
    board: 26,
    focus: [-2.4, -2.3],
    zoom: 0.88,
    length: end + 0.2,
    crit: true,
    poster: 2.14,
    shakes: [{ at: strike + 0.12, power: 0.36 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Вертикальный Подъём', actions: 1 },
        { at: 1.1, label: 'Приговор Ветра', actions: 2 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      const land = strike + 0.12;
      const up = seg(t, rise, rise + 0.7, easeOut) * (1 - seg(t, strike, land, easeIn));
      const z = up * high + Math.sin(t * 3) * 0.1 * windowed(t, rise + 0.7, strike, 0.2);
      k.lift = ripple(t, foe, 3, land, 0.8);
      k.foe(foe, { z: Math.max(0, z), hits: [strike, land] });
      updraft(k, foe, 0.7, up * high, windowed(t, rise, 1.3, 0.2));
      // Wind from the whole board gathers above the target.
      const gather = windowed(t, 1.1, strike, 0.3);
      const top = high + 2.6;
      for (let j = 0; j < 10; j++) {
        const a = (j / 10) * Math.PI * 2 + t * 2.2;
        const near = seg(t, 1.1, strike - 0.1, easeIn);
        const line = Array.from({ length: 12 }, (_, q): P3 => {
          const r = lerp(3.4, 0.35, near) + q * 0.16;
          return [
            foe[0] + Math.cos(a - q * 0.13) * r,
            foe[1] + Math.sin(a - q * 0.13) * r,
            top + q * 0.03,
          ];
        });
        beam(k, line, j % 2 ? WIND : color, 0.1, gather, foe[0] + foe[1] + 3);
      }
      glow(k, [...foe, top], 1.7, WIND, gather * 0.9);
      // One straight blow down through the target.
      const head = lerp(top, 0, seg(t, strike - 0.1, land, easeIn));
      const blow = windowed(t, strike - 0.1, land + 0.35, 0.08);
      const wide = k.crit ? 1.3 : 0.85;
      if (blow > 0) {
        for (const [w, tone] of [
          [wide, color],
          [wide * 0.5, WIND],
        ] as const)
          beam(
            k,
            [
              [...foe, top],
              [...foe, (top + head) / 2],
              [...foe, head],
            ],
            tone,
            w,
            blow * 0.8,
            foe[0] + foe[1] + 1.2,
          );
      }
      k.lamp(...foe, 1, color, blow * 2);
      shock(k, foe, k.crit ? 3.4 : 2.5, land, WIND, 28);
      debris(k, [...foe, 0.2], land, '#5a525e', 20, 2.4);
      puffs(k, foe, 1.6, '#b9b2b8', windowed(t, land, land + 1, 0.2) * 0.5, 16);
      k.badges(foe, [{ icon: 'hit', at: land, until: end }]);
      k.tell(foe, 1.1, strike, 'eye', '+2 к Попаданию', 'по тем, кто в воздухе');
      k.tell(foe, land, end, 'hit', '{1}', 'дробящий урон', k.crit ? GOLD : color);
      k.tell(foe, land + 0.4, end, 'wave', 'И ещё падение', 'урон за высоту отдельно');
    },
  };
}

function runningBlow(): SpellScene {
  const from: Pt = [-6.5, 3.5];
  const stop: Pt = [-0.5, 3.5];
  const foe: Pt = [4.5, -2.5];
  const run = 0.1;
  const halt = 1;
  const hit = halt + 0.55;
  const end = 3.5;
  return {
    color,
    board: 24,
    focus: [-0.9, 0.2],
    zoom: 0.98,
    length: end + 0.2,
    crit: true,
    poster: 1.35,
    shakes: [{ at: hit, power: 0.24 }],
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Перемещение', actions: 1 },
        { at: halt - 0.05, label: 'Удар с Разбега', actions: 2 },
      ]);
      const u = seg(t, run, halt);
      const mage = blend(from, stop, u);
      k.strip(-6, 3, CELLS.small, 1, windowed(t, -0.6, halt + 0.2, 0.2), seg(t, -0.6, 0));
      prelude(k, mage);
      const fast = windowed(t, run + 0.1, halt + 0.05, 0.12);
      if (fast > 0) afterimages(k, blend(from, mage, 0.5), mage, TEAM.mage, fast * 0.6);
      k.mage(blend(mage, [mage[0] + 0.5, mage[1] - 0.6], thrust(t, halt + 0.1)), {
        z: Math.abs(Math.sin(u * 13)) * 0.12,
      });
      // The wind that ran behind does not stop with the caster.
      gusts(k, [mage[0] - 3, mage[1]], mage, fast, { n: 16, wide: 1.1 });
      const fly = seg(t, halt, hit, easeIn);
      const at = blend(stop, foe, fly);
      const live = windowed(t, halt - 0.05, hit + 0.05, 0.08);
      const size = k.crit ? 1.25 : 0.8;
      for (let j = 0; j < 5; j++) {
        const tail = blend(stop, foe, Math.max(0, fly - j * 0.07));
        swirl(k, tail, live * (1 - j * 0.17), { r: size * (1 - j * 0.13), n: 3, tall: 0.8 });
      }
      glow(k, [...at, 0.5], 1.8 * size, color, live * 0.8);
      k.lamp(...at, 0.6, color, live * 1.4);
      const away: Pt = [
        foe[0] + thrust(t, hit + 0.08) * 0.35,
        foe[1] - thrust(t, hit + 0.08) * 0.35,
      ];
      k.foe(away, { hits: [hit] });
      shock(k, foe, k.crit ? 2.4 : 1.7, hit, WIND, 24);
      debris(k, [...foe, 0.3], hit, '#5a525e', 14, 2);
      k.badges(foe, [{ icon: 'hit', at: hit, until: end }]);
      k.tell(stop, halt - 0.1, end, 'speed', 'Пробежал 30 футов', 'удар становится сильнее');
      k.tell(foe, hit, end, 'hit', '{2}', 'дробящий урон', k.crit ? GOLD : color);
      k.tell(foe, hit + 0.4, end, 'off', 'С места: {1}', 'тоже неплохо', '#8d96a3');
    },
  };
}

export const galeScenes: Record<string, () => SpellScene> = {
  шквал: squall,
  'приговор-ветра': verdict,
  'удар-с-разбега': runningBlow,
};
