import {
  clamp01,
  easeIn,
  easeOut,
  hash,
  lerp,
  seg,
  windowed,
} from '../src/features/spell-demo/timing';
import type { Pt } from './iso';
import type { Iso2 } from './iso2';
import { SCENES, type StandScene } from './scenes';

export type Scene2 = Omit<StandScene, 'draw'> & { draw: (k: Iso2) => void };

const CASTER = '#f0a63a';
const ENEMY = '#e2604f';
const bump = (t: number, at: number) => Math.sin(Math.PI * clamp01((t - at) / 0.34));

const draws: Record<string, (k: Iso2) => void> = {
  'огненный-шар'(k) {
    const { t } = k;
    const from: Pt = [1.5, 5.5];
    const to: Pt = [5.5, 2.5];
    const boom = 3;
    const path = (u: number): [number, number, number] => [
      lerp(from[0], to[0], u),
      lerp(from[1], to[1], u),
      lerp(1.25, 0.15, u) + Math.sin(Math.PI * u) * 1.45,
    ];
    const u = seg(t, 2.1, boom, easeIn);
    const size = 0.24 * seg(t, 1.1, 2, easeOut);
    const ember = seg(t, boom, boom + 0.12) * (1 - seg(t, 4.4, 5.8));

    if (t < boom) k.lamp(...path(u), '#ff8a2f', size * 3.4);
    k.lamp(...to, 0.7, '#ffa040', (1 - seg(t, boom, 3.9)) * (t >= boom ? 1.8 : 0));
    k.lift = (x, y) => {
      const d = Math.hypot(x - to[0], y - to[1]);
      return d > 2.9 ? 0 : bump(t, boom + d * 0.07) * 0.4 * (1 - d / 4);
    };
    // Tiles heat up from the centre and cool down on their own.
    k.tint = (x, y) => {
      const d = Math.hypot(x - to[0], y - to[1]);
      if (d > 2.3 || t < boom + d * 0.05) return null;
      const heat = ember * (1 - d * 0.22);
      return [heat > 0.62 ? '#ff8f36' : '#b8321a', heat * 0.8];
    };
    k.tiles();
    k.area(...to, 2, '#ffb03a', windowed(t, 0.5, boom + 0.1, 0.2), seg(t, 0.4, 1));
    k.arc(from, to, 1.45, '#ffb03a', seg(t, 0.4, 1.1), windowed(t, 0.4, 2.3, 0.2), 0.9);
    if (t < boom) k.comet(path, u, size, ['#fff2c4', '#ffc14d', '#ff7a1f', '#c93a12']);

    k.cube(...from, CASTER, 'Заклинатель');
    const enemies: Pt[] = [
      [6.5, 1.5],
      [4.5, 3.5],
      [6.5, 3.5],
    ];
    enemies.forEach(([x, y], j) => {
      const hit = boom + 0.08;
      // The caption gives way to the damage label for a moment.
      const label = 1 - windowed(t, hit + j * 0.12, hit + j * 0.12 + 2.1, 0.15);
      k.cube(x, y, ENEMY, 'Враг', { hit, hp: 1 - 0.6 * seg(t, hit, hit + 0.4), label });
      k.damage(x, y, '4d6', 'урон огнём', '#ff8a3c', t - hit - j * 0.12);
    });
    k.cube(1.5, 1.5, ENEMY, 'Враг');

    const age = t - boom;
    if (age >= 0) {
      k.glow(...to, 0.5, 3.6, '#ff9a3c', 1 - clamp01(age / 0.5));
      k.glow(...to, 0.5, 1.7, '#fff2c4', 1 - clamp01(age / 0.28), 43);
    }
    k.shock(...to, 2.6, age, '#ffc977');
    for (let j = 0; j < 16; j++) {
      const a = hash(j, 1) * 7;
      const d = 0.3 + Math.sqrt(hash(j, 2)) * 1.9;
      const at = boom + d * 0.07 + 0.05;
      const x = to[0] + Math.cos(a) * d;
      const y = to[1] + Math.sin(a) * d;
      if (x < 0.2 || y < 0.2 || x > 7.8 || y > 7.8) continue;
      if (enemies.some(([ex, ey]) => Math.hypot(ex - x, ey - y) < 0.75)) continue;
      k.fire(
        x,
        y,
        seg(t, at, at + 0.2, easeOut) * (1 - seg(t, 4.3, 5.6)) * (0.55 + hash(j, 3) * 0.4),
        j,
      );
    }
  },

  'цепи-арканы'(k) {
    const { t } = k;
    const color = '#a78bff';
    const [x, y]: Pt = [4.5, 3.5];
    const tight = seg(t, 2.35, 2.65);
    const alive = 1 - seg(t, 6, 6.4);
    k.lamp(x, y, 0.4, color, tight * alive * 0.9);
    k.tiles();
    k.area(x, y, 0.2, color, windowed(t, 0.3, 6.2, 0.2));
    k.charge(3.5, 4.5, seg(t, 0.9, 1.8), color);
    k.cube(3.5, 4.5, CASTER, 'Заклинатель');
    const pull = t > 3.9 ? Math.sin((t - 3.9) * 9) * 0.06 * windowed(t, 3.9, 5.6, 0.3) : 0;
    k.cube(x, y, ENEMY, 'Враг', { hit: 2.6, dx: pull });
    const roots: Pt[] = [
      [x - 1.05, y - 0.75],
      [x + 0.75, y - 1.05],
      [x + 1.05, y + 0.75],
      [x - 0.55, y + 1.15],
    ];
    roots.forEach((q, j) => {
      const at = 1.8 + j * 0.08;
      k.rift(...q, seg(t, at, at + 0.15) * alive, color);
      k.links(q, [x, y], seg(t, at + 0.1, at + 0.45) * alive, 0.3 * (1 - tight), color);
    });
    k.bands(x, y, tight * alive, color, pull);
    k.shock(x, y, 0.9, t - 2.6, color, 8);
    k.status(x + 0.4, y + 0.4, 'Обездвижен', color, windowed(t, 2.7, 6.2, 0.2));
  },

  приказ(k) {
    const { t } = k;
    const color = '#c07bff';
    const a: Pt = [1.5, 5.5];
    const [x, y]: Pt = [5.5, 2.5];
    const held = windowed(t, 2.95, 5.3, 0.2);
    k.lamp(x, y, 0.5, color, held * 1.1);
    k.tiles();
    k.area(x, y, 0.2, color, windowed(t, 0.4, 5.3, 0.2));
    k.charge(...a, seg(t, 0.9, 1.9), color);
    k.waves(a, [x, y], 0.8, t - 2.05, color);
    k.cube(...a, CASTER, 'Заклинатель', { label: 1 - windowed(t, 1.95, 4.2, 0.12) });
    k.glow(x, y, 0.45, 1.2, color, held * 0.55, x + y);
    k.cube(x, y, ENEMY, 'Враг', {
      calm: held > 0.5,
      label: 1 - Math.max(held, windowed(t, 5.4, 6.8, 0.12)),
    });
    k.thought(x, y, seg(t, 3, 3.25, easeOut) * (1 - seg(t, 5.1, 5.3)), '#9b52dc');
    const fall = seg(t, 4, 4.4, easeIn);
    const sx = lerp(x - 0.45, x - 0.85, fall);
    const sy = lerp(y + 0.35, y + 0.95, fall);
    const sz = lerp(0.4, 0.06, fall) + Math.sin(Math.PI * fall) * 0.35 + k.top(sx, sy);
    k.sword(sx, sy, sz, lerp(-1.9, 0.35, fall));
    k.say(...a, 'Брось оружие!', color, windowed(t, 1.95, 4.2, 0.12));
    k.say(x, y, 'Эй, что я?..', ENEMY, windowed(t, 5.4, 6.8, 0.12));
  },
};

export const SCENES2: Scene2[] = SCENES.map((s) => ({ ...s, draw: draws[s.id] }));
