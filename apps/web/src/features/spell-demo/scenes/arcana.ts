import { REACH, type P3, type Pt } from '../stage';
import {
  blend,
  arcPath,
  decay,
  beam,
  glow,
  shard,
  dart,
  shock,
  chain,
  bands,
  rift,
  debris,
  sword,
  prelude,
} from '../fx';
import { clamp01, lerp, easeIn, easeOut, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

function arcaneShield(): SpellScene {
  const color = '#a78bff';
  const pal: Pt = [0.5, -0.5];
  const strike = 0.75;
  const gone = 2.1;
  return {
    color,
    board: 8,
    focus: [0.6, -0.8],
    zoom: 1.45,
    lead: 3,
    length: 3.8,
    reaction: true,
    poster: 0.6,
    draw(k, t) {
      const walk = seg(t, -2.7, -1.5);
      const swing = seg(t, strike - 0.18, strike, easeIn);
      const back = seg(t, strike, strike + 0.3, easeOut);
      const foe = blend([3.5, -3.5], [1.6, -1.6], walk);
      const at: Pt = [foe[0] - swing * 0.2 + back * 0.5, foe[1] + swing * 0.2 - back * 0.5];
      prelude(k, [-0.5, 0.5], REACH.near, 3);
      k.mage([-0.5, 0.5]);
      k.pal(pal);
      k.foe(at, { hits: [strike] });
      const raise = seg(t, -1.6, -1.2, easeOut);
      sword(k, [at[0] - 0.3, at[1] + 0.35, 0.55], lerp(-2.2, -1.1, raise) - swing * 1.9 + back * 2);
      const on = seg(t, 0, 0.25, easeOut) * (1 - seg(t, gone - 0.2, gone));
      const bump = 1 - clamp01(Math.abs(t - strike) / 0.2);
      k.lamp(...pal, 0.5, color, on * (0.7 + bump));
      k.glass(...pal, 0, 1.05 + bump * 0.1 + (1 - on) * 0.4, 1.1 + bump * 0.1, color, on);
      glow(k, [...pal, 0.5], 1.6, color, on * 0.35 + bump * 0.5);
      shock(k, [1.05, -1.05], 0.8, strike, '#d9ccff', 14);
      debris(k, [...pal, 0.6], gone - 0.15, color, 8, 1);
      k.status(pal, 'Уклонение +2', 0.2, gone);
      k.hurt(pal, strike, 'Мимо', { kind: '', life: 1.3 });
    },
  };
}

function arcaneVolley(): SpellScene {
  const color = '#a78bff';
  const mage: Pt = [-3.5, 2.5];
  const foes: Pt[] = [
    [1.5, -3.5],
    [2.5, -1.5],
    [3.5, 0.5],
  ];
  const second = 3;
  const flight = 0.5;
  const shots = Array.from({ length: 12 }, (_, j) => ({
    wave: j < 6 ? 0 : 1,
    slot: j % 6,
    at: (j < 6 ? 0.3 : second) + (j % 6) * 0.13,
    target: j < 6 ? j % 3 : 1,
  }));
  const orbit = (slot: number, t: number): P3 => {
    const a = (slot / 6) * Math.PI * 2 + t * 3.2;
    return [mage[0] + Math.cos(a) * 0.95, mage[1] + Math.sin(a) * 0.95, 0.85];
  };
  return {
    color,
    board: 16,
    focus: [-0.2, -0.3],
    zoom: 1.05,
    length: 5.6,
    poster: 1,
    draw(k, t) {
      prelude(k, mage, REACH.medium);
      k.mage(mage);
      k.lamp(...mage, 0.9, color, 0.6);
      foes.forEach((p, j) => {
        const mine = shots.filter((s) => s.target === j).map((s) => s.at + flight);
        k.foe(p, { hits: mine });
        k.hurt(p, mine[0], j === 1 ? '{1} × 2' : '{1} × 2');
      });
      k.hurt(foes[1], second + flight, '{1} × 6', { life: 2 });
      shots.forEach(({ wave, slot, at, target }) => {
        const born = wave ? 1.9 + slot * 0.12 : -0.9 + slot * 0.12;
        const from = orbit(slot, at);
        const goal: P3 = [...foes[target], 0.4];
        if (t < at) {
          const show = seg(t, born, born + 0.25);
          shard(k, orbit(slot, t), orbit(slot, t + 0.05), 0.3 * show, color, show);
        }
        dart(k, arcPath(from, goal, 0.7, (slot - 2.5) * 0.45), at, at + flight, 0.36, color);
        if (t > at + flight) shock(k, foes[target], 0.6, at + flight, '#d9ccff', 5);
      });
      k.status(mage, 'Концентрация', 1.8, 5.3);
    },
  };
}

function arcaneSlash(): SpellScene {
  const color = '#a78bff';
  const go = 0.55;
  const stop = 1;
  const y = 0.5;
  const reach = (x: number) => go + ((x + 2) / 3.4) * (stop - go);
  return {
    color,
    board: 12,
    focus: [-0.3, 0.3],
    zoom: 1.3,
    length: 3.6,
    poster: 0.8,
    shakes: [{ at: go + 0.1, power: 0.08 }],
    draw(k, t) {
      prelude(k, [-2.5, y], REACH.small);
      k.strip(-2, 0, 3, 1, windowed(t, -0.2, 2.6, 0.3), seg(t, -0.2, 0.4));
      k.mage([-2.5, y]);
      for (const x of [-0.5, 0.5]) k.foe([x, y], { hits: [reach(x)] });
      k.foe([2.5, y]);
      const open = seg(t, -0.7, 0.35);
      const fly = seg(t, go, stop);
      const alpha = open * (1 - seg(t, stop, stop + 0.25));
      const x = lerp(-1.9, 1.3, fly);
      const tall = lerp(0.2, 1.5, open);
      k.lamp(x, y, 0.6, color, alpha * 1.1);
      glow(k, [x, y, 0.7], 1.5, color, alpha * 0.7);
      // Upright crescent facing the flight.
      for (let j = 3; j >= 0; j--) {
        const back = j * 0.16 * fly;
        const edge = Array.from({ length: 13 }, (_, q): P3 => {
          const v = (q / 12) * Math.PI;
          return [x - back + Math.sin(v) * 0.42 * (0.2 + fly), y, tall * (0.5 - Math.cos(v) * 0.5)];
        });
        beam(k, edge, color, 0.15 - j * 0.02, alpha * (1 - j * 0.27), x + y + 0.6, j === 0);
      }
      beam(
        k,
        [
          [-2, y, 0.03],
          [lerp(-2, 1, fly), y, 0.03],
        ],
        color,
        0.07,
        decay(t, go, 1.8),
        -20,
      );
      for (const p of [-0.5, 0.5]) {
        shock(k, [p, y], 0.7, reach(p), '#d9ccff', 7);
        k.hurt([p, y], reach(p), '{1}', { z: p > 0 ? 1.55 : 2 });
      }
    },
  };
}

function arcaneChains(): SpellScene {
  const color = '#a78bff';
  const foe: Pt = [0.5, -0.5];
  const caught = 0.75;
  const end = 4.7;
  const roots: Pt[] = [
    [-0.75, -1.35],
    [1.35, -1.75],
    [1.8, 0.2],
    [0.1, 0.95],
  ];
  return {
    color,
    board: 12,
    focus: [0.2, -0.3],
    zoom: 1.15,
    length: 5,
    poster: 1.1,
    draw(k, t) {
      const alive = 1 - seg(t, end - 0.3, end);
      const tight = seg(t, caught - 0.25, caught);
      prelude(k, [-0.5, 0.5], REACH.near);
      k.mage([-0.5, 0.5]);
      const pull = Math.sin(t * 9) * 0.07 * windowed(t, 1.8, 4, 0.3);
      k.foe(foe, { hits: [caught], dx: pull });
      k.lamp(...foe, 0.4, color, tight * alive * 0.9);
      k.spot(foe, windowed(t, 0, end, 0.2));
      roots.forEach((q, j) => {
        const at = j * 0.07;
        rift(k, q, seg(t, at, at + 0.15) * alive, color);
        chain(
          k,
          [...q, 0],
          [...foe, 0.38],
          seg(t, at + 0.1, at + 0.45) * alive,
          0.3 * (1 - tight),
          color,
        );
      });
      bands(k, foe, tight * alive, color);
      shock(k, foe, 0.9, caught, color, 8);
      k.status(foe, 'Обездвиженность', caught + 0.1, end);
    },
  };
}

export const arcanaScenes: Record<string, () => SpellScene> = {
  'щит-арканы': arcaneShield,
  'аркановый-залп': arcaneVolley,
  'аркановый-разрез': arcaneSlash,
  'цепи-арканы': arcaneChains,
};
