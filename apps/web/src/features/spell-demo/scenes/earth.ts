import { CELLS, TEAM, mix, type P3, type Pt } from '../stage';
import {
  arcPath,
  decay,
  arrow,
  shock,
  sweep,
  puffs,
  debris,
  sword,
  prelude,
  STONE,
  shatter,
} from '../fx';
import { clamp01, lerp, easeIn, easeOut, easeBack, seg, windowed, hash } from '../timing';
import type { SpellScene } from '../types';
import { terrainScenes } from './terrain';

function earthPrison(): SpellScene {
  const color = '#d9a860';
  const mage: Pt = [-2.5, 1.5];
  const foe: Pt = [1.5, -2.5];
  const thuds = [1.9, 2.8];
  return {
    color,
    board: 16,
    focus: [-0.2, -0.5],
    zoom: 1.12,
    length: 4.8,
    crit: true,
    poster: 1.3,
    shakes: [{ at: 0.3, power: 0.12 }],
    draw(k, t) {
      k.introUntil = 0.2;
      prelude(k, mage, CELLS.small);
      k.spot(foe, windowed(t, -0.6, 0.5, 0.2));
      const bump = thuds.reduce((v, at) => v + decay(t, at, 0.25), 0);
      // Eight neighbouring tiles of the board shoot up around the target.
      k.column = (x, y) => {
        const dx = Math.round(x - foe[0]);
        const dy = Math.round(y - foe[1]);
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== 1) return null;
        const at = 0.05 + hash(dx + 3, dy + 3) * 0.2;
        const front = dx + dy > 0 || (dx === 1 && dy === 0) || (dx === 0 && dy === 1);
        const h = seg(t, at, at + 0.35, easeBack) * (k.crit ? 1.9 : 1.45) + bump * 0.05;
        return h > 0.01
          ? { h, color: STONE, alpha: front ? 1 - 0.62 * seg(t, 0.7, 1.1) : 1 }
          : null;
      };
      k.mage(mage);
      k.foe(foe, { dx: Math.sin(t * 40) * 0.07 * bump });
      puffs(k, foe, 2.2, '#b89a70', windowed(t, 0.1, 1.5, 0.4), 18, 9, 0.4);
      debris(k, [...foe, 0.2], 0.1, STONE, 14, 2.2);
      k.badges(foe, [{ icon: 'lock', at: 0.7, until: 4.4 }], 0.7);
      k.tell(foe, 0.7, 4.5, 'lock', 'В кольце стен', 'несогласная цель заперта');
      k.tell(
        foe,
        1,
        4.5,
        'stone',
        k.crit ? '4 здоровья' : '2 здоровья',
        'у стен, их можно сломать',
      );
    },
  };
}

function stronghold(): SpellScene {
  const color = '#d9a860';
  const mage: Pt = [0.5, -0.5];
  const c: Pt = [0.5, 0.5];
  const r = CELLS.smallArea;
  const hold = 2.6;
  const shots = [1.5, 2, 3.2, 3.7].map((at, j) => ({ at, a: [-1.2, 2.9, -0.5, 2.2][j] }));
  return {
    color,
    board: 22,
    focus: [0.2, 0],
    zoom: 0.86,
    length: 5.8,
    crit: true,
    poster: 1.2,
    shakes: [{ at: 0.4, power: 0.16 }],
    draw(k, t) {
      k.introUntil = 0.1;
      k.steps([
        { at: -9, label: 'Ход 1: каст', actions: 3 },
        { at: hold, label: 'Дальше: Концентрация', actions: 3 },
      ]);
      prelude(k, mage);
      k.area(c, r, windowed(t, -0.7, 0.4, 0.2), seg(t, -0.7, -0.1));
      const tall = 1.9;
      const up = (d: number, x: number, y: number) =>
        seg(t, 0.05 + hash(x, y) * 0.2 + d * 0.02, 0.5 + hash(x, y) * 0.2, easeBack);
      k.column = (x, y) => {
        const d = Math.hypot(x - c[0], y - c[1]);
        if (d < r - 0.55 || d > r + 0.45) return null;
        const front = x - c[0] + (y - c[1]) > 0.5;
        const h = up(d, x, y) * tall;
        return h > 0.01
          ? { h, color: STONE, alpha: front ? 1 - 0.65 * seg(t, 0.8, 1.2) : 1 }
          : null;
      };
      // Roof: the same tiles closing from the walls to the middle.
      for (let x = -4; x < 5; x++) {
        for (let y = -4; y < 5; y++) {
          const d = Math.hypot(x, y);
          if (d > r - 0.55) continue;
          const on = seg(t, 0.9 - d * 0.08, 1.15 - d * 0.08);
          k.block(c[0] + x, c[1] + y, tall - 0.12, 0.12, STONE, on * 0.2);
        }
      }
      k.mage(mage);
      k.pal([-0.5, 1.5], { name: 'Союзник' });
      puffs(k, c, r + 0.8, '#b89a70', windowed(t, 0.1, 1.6, 0.5), 30, 9, 0.4);
      shots.forEach(({ at, a }) => {
        const edge: P3 = [c[0] + Math.cos(a) * (r + 0.7), c[1] + Math.sin(a) * (r + 0.7), 1.3];
        const far: P3 = [c[0] + Math.cos(a) * 11, c[1] + Math.sin(a) * 11, 2.4];
        const fly = arcPath(far, edge, 0.8);
        const u = (t - at + 0.5) / 0.5;
        if (u > 0 && u < 1) arrow(k, fly(u), fly(Math.min(1, u + 0.03)));
        shock(k, [edge[0], edge[1]], 0.8, at, color, 8);
      });
      const full = k.crit ? 12 : 8;
      const left = full - shots.filter(({ at }) => t > at).length;
      k.tell(c, 0.9, 5.4, 'stone', `${left} из ${full}`, 'здоровье Твердыни');
      k.tell(c, 1.2, 5.4, 'shield', 'Укрытие', 'входа нет, внутри безопасно');
    },
  };
}

function rockControl(): SpellScene {
  const color = '#d9a860';
  const y = 0.5;
  const go = 0.6;
  const hit = 1.25;
  return {
    color,
    board: 18,
    focus: [-1.2, 0.5],
    zoom: 1.02,
    length: 4,
    crit: true,
    poster: 1,
    shakes: [{ at: hit, power: 0.16 }],
    draw(k, t) {
      k.introUntil = 0.2;
      const mage: Pt = [-5.5, y];
      prelude(k, mage, CELLS.near);
      k.strip(-4, 0, 6, 1, windowed(t, 0, 1.6, 0.2), seg(t, 0, 0.5));
      k.mage(mage);
      const back = seg(t, hit, hit + 0.3, easeOut) * 0.4;
      const foe: Pt = [1.5 + back, y];
      k.foe(foe, { hits: [hit] });
      k.foe([4.5, y]);
      // One tile of the board rises to a man's height and slides along the row.
      const h = seg(t, 0, 0.4, easeBack) * (k.crit ? 1.9 : 1.45);
      const x = lerp(-3.5, 0.6, seg(t, go, hit, easeIn));
      if (t > 0 && t < hit) k.block(x, y, 0, h, STONE);
      k.lift = (tx, ty) => {
        if (Math.abs(ty - y) > 0.6 || t < go || t > hit + 0.3) return 0;
        const d = x - tx;
        return d > -0.5 && d < 2 ? Math.sin(((d + 0.5) / 2.5) * Math.PI) * 0.16 : 0;
      };
      if (t > go && t < hit) puffs(k, [x - 1, y], 0.7, '#b89a70', 0.8, 10, 4, 0.3);
      shatter(k, [0.8, y], hit, k.crit ? 1.9 : 1.45);
      shock(k, [1.2, y], 1.8, hit, color, 12);
      k.badges(foe, [{ icon: 'hit', at: hit, until: 3.7 }]);
      k.tell(foe, hit, 3.8, 'hit', '{1}', 'дробящий урон первой цели на пути');
    },
  };
}

function ruinToShield(): SpellScene {
  const color = '#e0b872';
  const mage: Pt = [-1.5, 0.5];
  const broken = -1.35;
  const ring: Pt[] = [
    [-1, -1],
    [0, -1],
    [1, -1],
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
  ];
  return {
    color,
    board: 14,
    focus: [-0.1, 0.2],
    zoom: 1.2,
    lead: 3,
    length: 3.9,
    crit: true,
    poster: 1.1,
    shakes: [{ at: broken, power: 0.14 }],
    draw(k, t) {
      k.introUntil = -1.5;
      prelude(k, mage, 0, 3);
      const chop = seg(t, broken - 0.25, broken, easeIn) - seg(t, broken + 0.2, broken + 0.6);
      const foe: Pt = [lerp(5.5, 1.75, seg(t, -2.6, -1.7)) + seg(t, 0, 0.4) * 1.2, 0.5];
      // His own wall: three tiles of the board.
      k.column = (x, y) =>
        x > 0 && x < 1 && Math.abs(y - 0.5) < 1.6 && t < broken ? { h: 1.45, color: STONE } : null;
      k.mage(mage);
      k.foe(foe);
      sword(k, [foe[0] - 0.45, 0.8, 0.5], lerp(-1.4, -3, chop));
      sweep(k, foe, 0.6, 1.4, 2.4, 2, broken - 0.1, TEAM.ink, 0.35);
      shock(k, [0.8, 0.5], 1.4, broken, color, 10);
      // Pieces are eighths of a tile; they settle on a half-cell ring around the caster.
      if (t >= broken) {
        const count = k.crit ? 16 : 8;
        for (let j = 0; j < count; j++) {
          const spot = ring[j % 8];
          const row = Math.floor(j / 8);
          const u = seg(t, j * 0.025, 0.55 + j * 0.025);
          const from: P3 = [
            0.5 + (hash(j, 121) - 0.4) * 1.6,
            0.5 + (hash(j, 122) - 0.5) * 3,
            0.2 + hash(j, 124),
          ];
          const drift = easeOut(clamp01((t - broken) / 0.5));
          const goal: P3 = [mage[0] + spot[0] * 0.62, mage[1] + spot[1] * 0.62, 0.12 + row * 0.5];
          const q = from.map((v, i) => lerp(v * (i === 2 ? drift : 1), goal[i], u)) as P3;
          k.box(...q, 0.42, 0.42, mix(STONE, color, u * 0.5), {
            depth: spot[0] + spot[1] > 0 ? 0.3 : -0.3,
          });
        }
        puffs(k, [0.6, 0.5], 1.4, '#b89a70', windowed(t, broken, 0.2, 0.4), 16, 5, 0.5);
      }
      const shut = seg(t, 0.7, 1);
      k.lamp(...mage, 0.4, color, shut);
      k.spot(mage, shut * (1 - seg(t, 3.4, 3.7)));
      shock(k, mage, 1.6, 0.95, color, 8);
      k.badges(mage, [{ icon: 'shield', at: 1, until: 3.6 }], 0.2);
      k.tell(
        mage,
        1,
        3.7,
        'shield',
        k.crit ? 'Защита +2' : 'Защита +1',
        'из обломков своей же стены',
      );
    },
  };
}

export const earthScenes: Record<string, () => SpellScene> = {
  'земляная-тюрьма': earthPrison,
  твердыня: stronghold,
  'управление-скалой': rockControl,
  'разрушение-в-защиту': ruinToShield,
  ...terrainScenes,
};
