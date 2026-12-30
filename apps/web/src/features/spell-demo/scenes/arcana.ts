import { CELLS, type P3, type Pt } from '../stage';
import {
  blend,
  arcPath,
  decay,
  beam,
  glow,
  orb,
  shot,
  shard,
  dart,
  shock,
  ripple,
  heat,
  blast,
  rune,
  debris,
  chain,
  bands,
  rift,
  sword,
  prelude,
  tetherLight,
} from '../fx';
import { easeBack, clamp01, lerp, easeIn, easeOut, seg, windowed } from '../timing';
import type { SpellScene } from '../types';
import { arcanaLoreScenes } from './arcana-lore';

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
  const mage: Pt = [-3.5, 3.5];
  const foes: Pt[] = [
    [2.5, -5.5],
    [4.5, -2.5],
    [5.5, 1.5],
  ];
  const second = 3.1;
  const flight = 0.55;
  const end = 5.4;
  // The first turn is spread over everybody, the second goes into one enemy.
  const shots = Array.from({ length: 12 }, (_, j) => ({
    wave: j < 6 ? 0 : 1,
    slot: j % 6,
    at: (j < 6 ? 0.3 : second) + (j % 6) * 0.13,
    target: j < 6 ? j % 3 : 1,
  }));
  const orbit = (slot: number, t: number): P3 => {
    const a = (slot / 6) * Math.PI * 2 + t * 3.2;
    return [mage[0] + Math.cos(a) * 1.05, mage[1] + Math.sin(a) * 1.05, 0.85];
  };
  return {
    color,
    board: 20,
    focus: [0.2, -0.8],
    zoom: 1,
    length: end + 0.2,
    crit: true,
    poster: 0.95,
    draw(k, t) {
      k.introUntil = 0;
      k.steps([
        { at: -9, label: 'Ход 1: каст', actions: 3 },
        { at: 1.9, label: 'Каждый ход: Концентрация', actions: 2 },
      ]);
      prelude(k, mage);
      k.mage(mage);
      k.lamp(...mage, 0.9, color, 0.6);
      foes.forEach((p, j) => {
        const mine = shots.filter((s) => s.target === j).map((s) => s.at + flight);
        k.foe(p, { hits: mine });
        k.badges(
          p,
          mine.map((at) => ({ icon: 'hit' as const, at, until: at < second ? 2.6 : end })),
        );
      });
      const size = k.crit ? 0.62 : 0.46;
      shots.forEach(({ wave, slot, at, target }) => {
        const born = wave ? 1.9 + slot * 0.12 : -0.9 + slot * 0.12;
        const from = orbit(slot, at);
        const goal: P3 = [...foes[target], 0.4];
        if (t < at) {
          const show = seg(t, born, born + 0.25);
          shard(k, orbit(slot, t), orbit(slot, t + 0.05), size * 0.85 * show, color, show);
        }
        dart(k, arcPath(from, goal, 1.1, (slot - 2.5) * 0.6), at, at + flight, size, color);
        if (t > at + flight)
          shock(k, foes[target], k.crit ? 1.1 : 0.7, at + flight, '#d9ccff', k.crit ? 9 : 5);
      });
      tetherLight(k, mage, foes[1], color, windowed(t, 1.9, second + 0.6, 0.3) * 0.6);
      k.tell(foes[1], shots[0].at + flight, end, 'hit', '{1}', 'колющий урон за каждую Стрелу');
      k.tell(foes[1], 1.9, end, 'gear', 'До 6 Стрел за ход', 'в одну цель или в разные');
    },
  };
}

function arcaneBurst(): SpellScene {
  const color = '#a78bff';
  const mage: Pt = [-6.5, 5.5];
  const to: Pt = [2.5, -2.5];
  const r = CELLS.smallArea;
  const boom = 0.9;
  const end = 3.6;
  const foes: Pt[] = [
    [0.5, -3.5],
    [3.5, -5.5],
    [5.5, -1.5],
    [2.5, 0.5],
  ];
  return {
    color,
    board: 26,
    focus: [-1.2, 0.4],
    zoom: 0.82,
    camera: [{ at: 0.1, focus: [1.7, -2.6], zoom: 1.02 }],
    length: end + 0.2,
    crit: true,
    poster: boom + 0.1,
    shakes: [{ at: boom, power: 0.18 }],
    draw(k, t) {
      k.introUntil = 0;
      prelude(k, mage);
      k.mage(mage);
      const pull = seg(t, -0.2, boom, easeIn) * (t < boom ? 1 : 0);
      const wave = ripple(t, to, r, boom, k.crit ? 1 : 0.65);
      // The knot drags the board up towards itself, then throws everything away.
      k.lift = (x, y) => {
        const d = Math.hypot(x - to[0], y - to[1]);
        return wave(x, y) + (d < r ? pull * 0.55 * (1 - d / r) ** 1.5 : 0);
      };
      k.tint = heat(t, to, r, boom, '#d9ccff', '#3b2b66', 2.4);
      k.area(to, r, windowed(t, -0.7, boom + 0.1, 0.2), seg(t, -0.7, -0.1, easeOut));
      const core: P3 = [...to, 1.6];
      if (t < boom) {
        orb(k, core, 0.12 + 0.3 * seg(t, -0.6, 0.5) - pull * 0.28, color, seg(t, -0.6, -0.3));
        for (let j = 0; j < 14; j++) {
          const v = clamp01((t + 0.3 - (j % 5) * 0.16) / 0.55);
          if (v <= 0 || v >= 1) continue;
          const a = j * 0.9;
          const at = (u: number): P3 => {
            const far = r * (1 - easeIn(u));
            return [to[0] + Math.cos(a + u) * far, to[1] + Math.sin(a + u) * far, 0.2 + 1.4 * u];
          };
          beam(k, [at(Math.max(0, v - 0.12)), at(v)], color, 0.07, v, undefined, false);
        }
        k.lamp(...core, color, seg(t, -0.6, boom) * 1.4);
      }
      foes.forEach((p) => {
        const d = Math.hypot(p[0] - to[0], p[1] - to[1]);
        const at = boom + d * 0.04;
        const push = seg(t, at, at + 0.25, easeOut) * 0.5 - pull * 0.25;
        const q: Pt = [p[0] + ((p[0] - to[0]) / d) * push, p[1] + ((p[1] - to[1]) / d) * push];
        k.foe(q, { hits: [at], z: pull * 0.2 });
        k.badges(q, [{ icon: 'hit', at: at + 0.05, until: end }]);
      });
      blast(k, to, k.crit ? 3.4 : 2.4, boom, color, k.crit ? 40 : 26);
      debris(k, [...to, 0.3], boom, '#8f7fc4', k.crit ? 22 : 14, 3);
      k.tell(to, boom + 0.1, end, 'hit', '{1}', 'дробящий урон всем в Малой Области');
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
      // The floor is cleaved: a dark gash along the middle, slabs tilt up on both sides.
      const last = (x: number) => {
        const passed = waves.filter((at) => edge(at) > x);
        return passed.length ? passed[passed.length - 1] + ((x - from) / reach) * time : 99;
      };
      k.tint = (x, ty) => {
        if (x < from || x > from + reach || Math.abs(ty - y) > 1.5) return null;
        const u = decay(t, last(x), 2.6);
        return Math.abs(ty - y) < 0.5 ? ['#0d0718', 0.9 * Math.min(1, u * 2)] : [color, 0.35 * u];
      };
      k.lift = (x, ty) => {
        const side = Math.abs(ty - y);
        if (x < from || x > from + reach || side < 0.5 || side > 1.5) return 0;
        const at = last(x);
        return 0.42 * easeBack(clamp01((t - at) / 0.18)) * decay(t, at + 0.5, 1.6);
      };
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
        const x = edge(at) - 0.4;
        const tall = 3.4;
        k.lamp(x + 1, y, 1, color, alpha * 1.3);
        // A blade of light standing on edge: thin slit first, then a flying crescent.
        const width = 0.12 + seg(t, at - 0.08, at + 0.1);
        const drawn = seg(t, born, at - 0.08, easeIn);
        const side = (v: number, bulge: number): Pt =>
          k.p(x + bulge * width * Math.sin(v * Math.PI), y, tall * (1 - v * drawn));
        const line = Array.from({ length: 21 }, (_, q) => q / 20);
        const blade = (outer: number, inner: number) => [
          ...line.map((v) => side(v, outer)),
          ...[...line].reverse().map((v) => side(v, inner)),
        ];
        const moving = seg(t, at, at + 0.1);
        k.add(x + y + 1.4, () => {
          const { ctx } = k;
          for (let j = 3; j >= 1; j--) {
            ctx.save();
            ctx.translate(-j * 0.42 * moving, -j * 0.21 * moving);
            ctx.globalAlpha = alpha * moving * (0.34 - j * 0.08);
            k.poly(blade(1.5, 0.9), color);
            ctx.restore();
          }
          ctx.globalAlpha = alpha;
          k.poly(blade(1.62, 0.5), color);
          k.poly(blade(1.6, 1.02), '#f4efff');
        });
        glow(k, [x + 0.9, y, 1.5], 2, color, alpha * 0.45);
        // Bright edges of the gash right behind the blade.
        const head = edge(at);
        for (const dy of [-0.5, 0.5]) {
          beam(
            k,
            [
              [from, y + dy, 0.02],
              [head, y + dy, 0.02],
            ],
            color,
            0.07,
            alpha,
            -350,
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

function arcaneShot(): SpellScene {
  const color = '#a78bff';
  const mage: Pt = [-3.5, 2.5];
  const foe: Pt = [3.5, -2.5];
  const go = 0.15;
  const hit = 0.75;
  const path = arcPath([mage[0] + 0.7, mage[1] - 0.6, 0.8], [...foe, 0.45], 0.5);
  return {
    color,
    board: 28,
    focus: [-0.1, -0.3],
    zoom: 1.25,
    length: 3.4,
    crit: true,
    poster: hit + 0.12,
    shakes: [{ at: hit, power: 0.12 }],
    draw(k, t) {
      k.introUntil = 0.1;
      prelude(k, mage, CELLS.medium);
      const big = k.crit ? 0.62 : 0.42;
      const u = seg(t, go, hit, easeIn);
      const head = path(u);
      // The charge is heavy: tiles sink under it and jump behind it.
      const splash = ripple(t, foe, k.crit ? 3 : 2, hit, k.crit ? 0.7 : 0.45);
      const flying = t > go && t < hit;
      k.lift = (x, y) => {
        const d = Math.hypot(x - head[0], y - head[1]);
        return splash(x, y) + (flying && d < 1.8 ? 0.22 * (1 - d / 1.8) : 0);
      };
      k.tint = heat(t, foe, k.crit ? 3 : 2, hit, '#d9ccff', '#3b2b66', 2.2);
      k.mage(mage, { dx: -0.12 * decay(t, go, 0.3) });
      k.foe(foe, { hits: [hit] });
      if (t < go) {
        // Light gathers in the palm from all sides.
        const grow = seg(t, -1, -0.1, easeOut);
        for (let j = 0; j < 8; j++) {
          const v = clamp01((t + 1.1 - j * 0.07) / 0.55);
          const a = j * 0.79 + 0.3;
          const far = 1.3 * (1 - easeIn(v));
          const at: P3 = [
            head[0] + Math.cos(a) * far,
            head[1] + Math.sin(a) * far,
            0.8 + far * 0.4,
          ];
          if (v > 0 && v < 1) orb(k, at, 0.09, color, v);
        }
        orb(k, head, big * grow, color);
        k.lamp(...head, color, grow);
      }
      shot(k, path, go, hit, big, color, easeIn);
      if (flying)
        for (let j = 0; j < (k.crit ? 3 : 2); j++)
          rune(k, path(Math.max(0, u - 0.06 - j * 0.09)), 0.75 - j * 0.16, t * 9, color, 0.8);
      blast(k, foe, k.crit ? 1.9 : 1.2, hit, color, k.crit ? 26 : 16);
      debris(k, [...foe, 0.2], hit, '#8f7fc4', k.crit ? 16 : 9, 1.8);
      k.badges(foe, [{ icon: 'hit', at: hit, until: 3.2 }]);
      k.tell(foe, hit, 3.3, 'hit', '{1}', 'дробящий урон одной цели');
    },
  };
}

export const arcanaScenes: Record<string, () => SpellScene> = {
  'выстрел-арканы': arcaneShot,
  'щит-арканы': arcaneShield,
  'аркановый-залп': arcaneVolley,
  'взрыв-арканы': arcaneBurst,
  ...arcanaLoreScenes,
  'аркановый-разрез': arcaneSlash,
  'цепи-арканы': arcaneChains,
};
