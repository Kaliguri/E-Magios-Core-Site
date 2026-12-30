import { REACH, CELLS, type P3, type Pt } from '../stage';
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
  sword,
  prelude,
  tetherLight,
} from '../fx';
import { clamp01, lerp, easeIn, easeOut, seg, windowed } from '../timing';
import type { SpellScene } from '../types';

function arcaneShield(): SpellScene {
  const color = '#a78bff';
  const pal: Pt = [0.5, -0.5];
  const strike = 0.8;
  const gone = 2.6;
  return {
    color,
    board: 12,
    focus: [0.4, -0.6],
    zoom: 1.3,
    lead: 3,
    length: 4,
    reaction: true,
    crit: true,
    poster: 0.6,
    draw(k, t) {
      k.introUntil = -1.1;
      const walk = seg(t, -2.7, -1.5);
      const swing = seg(t, strike - 0.18, strike, easeIn);
      const back = seg(t, strike, strike + 0.3, easeOut);
      const foe = blend([4.5, -4.5], [1.7, -1.7], walk);
      const at: Pt = [foe[0] - swing * 0.3 + back * 0.6, foe[1] + swing * 0.3 - back * 0.6];
      prelude(k, [-0.5, 0.5], CELLS.near, 3);
      k.mage([-0.5, 0.5]);
      k.pal(pal);
      k.foe(at, { hits: [strike] });
      const raise = seg(t, -1.6, -1.2, easeOut);
      sword(k, [at[0] - 0.3, at[1] + 0.35, 0.55], lerp(-2.2, -1.1, raise) - swing * 1.9 + back * 2);
      // The ward takes exactly the cell of the ally; a crit adds a second shell.
      const on = seg(t, 0, 0.25, easeOut) * (1 - seg(t, gone - 0.2, gone));
      const bump = 1 - clamp01(Math.abs(t - strike) / 0.2);
      k.lamp(...pal, 0.5, color, on * (0.7 + bump));
      k.spot(pal, on);
      k.glass(...pal, 0, 0.98, 1.15, color, on);
      if (k.crit) k.glass(...pal, 0, 1.3, 1.45, color, on * 0.6);
      glow(k, [...pal, 0.5], 1.6, color, on * 0.35 + bump * 0.5);
      shock(k, [1.05, -1.05], 1, strike, '#d9ccff', 14);
      k.badges(pal, [{ icon: 'shield', at: 0.2, until: gone }], 0.45);
      k.tell(
        pal,
        0.2,
        3.8,
        'shield',
        k.crit ? 'Уклонение +3' : 'Уклонение +2',
        'от следующей атаки',
      );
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
  const y = 0.5;
  const go = 0.5;
  const time = 0.5;
  const from = -5;
  const reach = CELLS.small;
  const foes: Pt[] = [
    [-2.5, 0.5],
    [-0.5, -0.5],
    [0.5, 1.5],
  ];
  return {
    color,
    board: 20,
    focus: [-1.5, 0.5],
    zoom: 1,
    length: 4.2,
    crit: true,
    poster: 0.85,
    shakes: [{ at: go + 0.2, power: 0.1 }],
    draw(k, t) {
      k.introUntil = 0.2;
      const waves = k.crit ? [go, go + 1.3] : [go];
      const edge = (at: number) => from + seg(t, at, at + time) * reach;
      prelude(k, [-5.5, y], CELLS.small);
      k.strip(from, -1, reach, 3, windowed(t, -0.3, 3.6, 0.3), seg(t, -0.3, 0.3));
      // The impulse ploughs the floor: tiles sink and glow behind the edge.
      k.tint = (x, ty) => {
        if (x < from || x > from + reach || Math.abs(ty - y) > 1.5) return null;
        const passed = waves.filter((at) => edge(at) > x);
        if (!passed.length) return null;
        return [
          color,
          0.65 * decay(t, passed[passed.length - 1] + ((x - from) / reach) * time, 1.6),
        ];
      };
      k.lift = (x, ty) =>
        waves.reduce((v, at) => {
          const d = edge(at) - x;
          const live = t > at && t < at + time + 0.25 && Math.abs(ty - y) < 1.6 && x < from + reach;
          return (
            v + (live && d > -0.6 && d < 1.2 ? Math.sin(((d + 0.6) / 1.8) * Math.PI) * 0.3 : 0)
          );
        }, 0);
      k.mage([-5.5, y]);
      const hit = (p: Pt, at: number) => at + ((p[0] - from) / reach) * time;
      foes.forEach((p) => {
        k.foe(p, { hits: waves.map((at) => hit(p, at)) });
        k.badges(
          p,
          waves.map((at) => ({ icon: 'hit' as const, at: hit(p, at), until: 3.8 })),
        );
      });
      k.foe([3.5, y]);
      waves.forEach((at, n) => {
        const born = n ? at - 0.35 : -0.7;
        const open = seg(t, born, at);
        const alpha = open * (1 - seg(t, at + time, at + time + 0.2));
        if (alpha <= 0) return;
        const wide = 0.1 + seg(t, at - 0.1, at + 0.15) * 1.5;
        const x = edge(at) + 0.2;
        k.lamp(x, y, 0.8, color, alpha * 1.6);
        glow(k, [x, y, 0.8], 2.6, color, alpha * 0.6);
        // Crescent wall as wide as the whole strip, with two echoes behind it.
        for (let j = 2; j >= 0; j--) {
          const wall = (v: number, top: boolean): P3 => {
            const bow = 1 - v * v;
            return [
              x - v * v * 1.1 - j * 0.45 * wide,
              y + v * wide,
              top ? 2.1 * open * Math.sqrt(bow) : 0,
            ];
          };
          const line = Array.from({ length: 15 }, (_, q) => (q / 14) * 2 - 1);
          k.add(x + y + 1 - j * 0.2, () => {
            k.ctx.globalAlpha = alpha * (0.42 - j * 0.12);
            k.poly(
              [
                ...line.map((v) => k.p(...wall(v, true))),
                ...line.reverse().map((v) => k.p(...wall(v, false))),
              ],
              color,
            );
          });
          beam(
            k,
            Array.from({ length: 15 }, (_, q) => wall((q / 14) * 2 - 1, true)),
            color,
            0.13 - j * 0.03,
            alpha * (1 - j * 0.3),
            x + y + 1.1 - j * 0.2,
            j === 0,
          );
        }
      });
      k.tell([-1, 0], hit(foes[0], go), 3.9, 'hit', '{1}', 'режущий урон всем на линии');
      if (k.crit) k.tell([-1, 0], waves[1], 3.9, 'hit', 'ещё {1}', 'разрез бьёт дважды', '#f2c14e');
    },
  };
}

function arcaneChains(): SpellScene {
  const color = '#a78bff';
  const foe: Pt = [1.5, -1.5];
  const caught = 0.8;
  const end = 5.4;
  const roots: Pt[] = [
    [-0.5, -3.5],
    [3.5, -3.5],
    [3.5, 0.5],
    [-0.5, 0.5],
  ];
  return {
    color,
    board: 14,
    focus: [0.6, -0.8],
    zoom: 1.12,
    length: 5.8,
    crit: true,
    poster: 1.1,
    draw(k, t) {
      k.introUntil = 0.2;
      k.steps([
        { at: -9, label: 'Ход 1: каст', actions: 2 },
        { at: 2.4, label: 'Дальше: Концентрация', actions: 1 },
      ]);
      const alive = 1 - seg(t, end - 0.3, end);
      const tight = seg(t, caught - 0.25, caught);
      const mage: Pt = [0.5, 0.5];
      prelude(k, mage, CELLS.near);
      k.mage(mage);
      if (t > 2.4) tetherLight(k, mage, foe, color, windowed(t, 2.4, end, 0.3));
      const pull = Math.sin(t * 9) * 0.08 * windowed(t, 1.7, 4.8, 0.3);
      k.foe(foe, { hits: [caught], dx: pull });
      k.lamp(...foe, 0.4, color, tight * alive * 1.1);
      k.spot(foe, windowed(t, 0, end, 0.2));
      // Four corner cells open, each sends a chain (two on a crit).
      roots.forEach((q, j) => {
        const at = j * 0.07;
        k.spot(q, seg(t, at, at + 0.15) * alive * 0.8);
        rift(k, q, seg(t, at, at + 0.15) * alive * 1.6, color);
        const u = seg(t, at + 0.1, at + 0.5) * alive;
        chain(k, [...q, 0], [...foe, 0.5], u, 0.5 * (1 - tight), color);
        if (k.crit) chain(k, [...q, 0], [...foe, 0.15], u, 0.3 * (1 - tight), '#f2c14e');
      });
      bands(k, foe, tight * alive, color);
      shock(k, foe, 1.6, caught, color, 12);
      k.badges(foe, [{ icon: 'lock', at: caught + 0.1, until: end }]);
      k.tell(foe, caught + 0.1, end, 'lock', 'Обездвиженность', 'цель не может сдвинуться');
      if (k.crit)
        k.tell(foe, caught + 0.3, end, 'lock', '−2', 'к попыткам разрушить цепи', '#f2c14e');
    },
  };
}

export const arcanaScenes: Record<string, () => SpellScene> = {
  'щит-арканы': arcaneShield,
  'аркановый-залп': arcaneVolley,
  'аркановый-разрез': arcaneSlash,
  'цепи-арканы': arcaneChains,
};
