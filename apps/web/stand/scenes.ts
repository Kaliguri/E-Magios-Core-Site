import {
  clamp01,
  easeIn,
  easeOut,
  hash,
  lerp,
  seg,
  windowed,
} from '../src/features/spell-demo/timing';
import type { Iso, Pt } from './iso';

export interface StandScene {
  id: string;
  name: string;
  length: number;
  actions: number;
  will: number;
  color: string;
  focus?: Pt;
  zoom?: number;
  steps: [number, string][];
  draw: (k: Iso) => void;
}

const bump = (t: number, at: number) => Math.sin(Math.PI * clamp01((t - at) / 0.32));

const fireball: StandScene = {
  id: 'огненный-шар',
  name: 'Огненный Шар',
  length: 7,
  actions: 3,
  will: 1,
  color: '#ff6a2b',
  steps: [
    [0, 'Заклинатель выбирает точку на Средней Дистанции.'],
    [1, 'Тратит 3 действия и 1 Волю.'],
    [2.1, 'Шар летит по дуге. Контур на поле показывает, кого он накроет.'],
    [3, 'Взрыв: каждый в области получает 4d6 урона огнём.'],
    [5.2, 'Враг за краем области не пострадал.'],
  ],
  draw(k) {
    const { t } = k;
    const from: Pt = [1.5, 5.5];
    const to: Pt = [5.5, 2.5];
    const boom = 3;
    // The blast runs through the board as a wave of jumping tiles.
    k.lift = (x, y) => {
      const d = Math.hypot(x - to[0], y - to[1]);
      return d > 2.6 ? 0 : bump(t, boom + d * 0.07) * 0.42 * (1 - d / 4);
    };
    k.tiles();
    k.zone(...to, 2, '#ffb03a', windowed(t, 0.5, boom, 0.2), seg(t, 0.5, 1.1));
    k.zone(
      ...to,
      2,
      '#b8441d',
      windowed(t, boom, 5.6, 0.25),
      seg(t, boom, boom + 0.2, easeOut),
      true,
    );
    k.arc(from, to, 1.7, '#ffb03a', seg(t, 0.4, 1.1), windowed(t, 0.4, boom, 0.2));
    k.charge(...from, seg(t, 1, 2.1), '#ff6a2b');

    const u = seg(t, 2.1, boom, easeIn);
    const size = 0.27 * seg(t, 1.2, 2, easeOut);
    if (t < boom) {
      const x = lerp(from[0], to[0], u);
      const y = lerp(from[1], to[1], u);
      const z = lerp(1.35, 0.1, u) + Math.sin(Math.PI * u) * 1.5;
      k.fireball(x, y, z, size, u > 0 ? [-0.8, -0.55 + u] : [0, 0.4]);
    }
    k.actor('caster', ...from);
    const enemies: Pt[] = [
      [5.5, 1.5],
      [4.5, 3.5],
      [6.5, 3.5],
    ];
    enemies.forEach(([x, y], j) => {
      const hit = boom + 0.08;
      k.actor('enemy', x, y, { hit, mood: t > hit ? 'hurt' : 'normal' });
      k.damage(x, y, '4d6', 'урон огнём', '#ff9a5c', t - hit - j * 0.12);
    });
    k.actor('enemy', 1.5, 1.5);
    for (let j = 0; j < 13; j++) {
      const a = hash(j, 1) * 7;
      const d = Math.sqrt(hash(j, 2)) * 2.1;
      const at = boom + d * 0.07 + 0.05;
      k.flame(
        to[0] + Math.cos(a) * d,
        to[1] + Math.sin(a) * d,
        seg(t, at, at + 0.2, easeOut) * (1 - seg(t, 4.6, 5.5)),
        j,
      );
    }
  },
};

const chains: StandScene = {
  id: 'цепи-арканы',
  name: 'Цепи Арканы',
  length: 6.5,
  actions: 2,
  will: 0,
  color: '#a98bff',
  focus: [4.1, 3.9],
  zoom: 1.55,
  steps: [
    [0, 'Цель стоит вплотную, на Близкой Дистанции.'],
    [0.9, 'Тратит 2 действия.'],
    [1.8, 'Из земли поднимаются четыре опоры, от них тянутся цепи.'],
    [2.6, 'Цепи натянулись: цель Обездвижена.'],
    [3.9, 'Она рвётся, но сдвинуться с клетки не может.'],
  ],
  draw(k) {
    const { t } = k;
    const color = '#b79cff';
    const [x, y]: Pt = [4.5, 3.5];
    const tight = seg(t, 2.35, 2.65);
    k.tiles();
    k.zone(x, y, 0.2, '#a98bff', windowed(t, 0.3, 2.6, 0.2), 1);
    k.zone(x, y, 0.2, '#8468d8', windowed(t, 2.6, 6.2, 0.2), 1, true);
    k.charge(3.5, 4.5, seg(t, 0.9, 1.8), color);
    k.actor('caster', 3.5, 4.5);
    const pull = t > 3.9 ? Math.sin((t - 3.9) * 9) * 0.07 * windowed(t, 3.9, 5.6, 0.3) : 0;
    k.actor('enemy', x, y, { hit: 2.6, mood: t > 2.6 ? 'hurt' : 'normal', dx: pull });
    const pegs: Pt[] = [
      [x - 0.95, y - 0.6],
      [x + 0.6, y - 0.95],
      [x + 0.95, y + 0.6],
      [x - 0.45, y + 1.05],
    ];
    pegs.forEach((q, j) => {
      const at = 1.8 + j * 0.08;
      k.peg(...q, seg(t, at, at + 0.2, easeOut), '#a98bff');
      k.chain(q, [x, y], seg(t, at + 0.15, at + 0.45), 0.22 * (1 - tight), color);
    });
    k.belt(x, y, tight, color);
    k.status(x, y, 'Обездвижен', color, windowed(t, 2.7, 6.2, 0.2));
  },
};

const command: StandScene = {
  id: 'приказ',
  name: 'Приказ',
  length: 7,
  actions: 2,
  will: 0,
  color: '#c77dff',
  steps: [
    [0, 'Цель на Средней Дистанции и слышит Заклинателя.'],
    [0.9, 'Тратит 2 действия.'],
    [1.9, 'Приказ произносится вслух.'],
    [3, 'Наложение удалось: в голове цели теперь чужая мысль.'],
    [4, 'Она исполняет одно простое действие, бросает оружие.'],
    [5.3, 'Эффект закончился, цель снова владеет собой.'],
  ],
  draw(k) {
    const { t } = k;
    const color = '#a45bdc';
    const a: Pt = [1.5, 5.5];
    const [x, y]: Pt = [5.5, 2.5];
    const held = windowed(t, 3, 5.3, 0.2);
    k.tiles();
    k.zone(x, y, 0.2, color, windowed(t, 0.4, 3, 0.2), 1);
    k.zone(x, y, 0.2, color, held, 1, true);
    k.charge(...a, seg(t, 0.9, 1.9), color);
    k.arc(a, [x, y], 0.7, color, seg(t, 2.1, 2.8), windowed(t, 2.1, 3.3, 0.15), 0.8, 1.35);
    k.actor('caster', ...a);
    k.actor('enemy', x, y, { mood: held > 0.5 ? 'closed' : 'normal' });
    k.thought(x, y, seg(t, 3, 3.25, easeOut) * (1 - seg(t, 5.1, 5.3)), color);
    // The sword leaves the hand, falls on the next tile and stays there.
    const fall = seg(t, 4, 4.4, easeIn);
    const sx = lerp(x - 0.42, x - 0.8, fall);
    const sy = lerp(y + 0.3, y + 0.95, fall);
    k.sword(
      sx,
      sy,
      lerp(0.55, 0.06, fall) + Math.sin(Math.PI * fall) * 0.35,
      lerp(-1.9, 0.35, fall),
    );
    k.say(...a, 'Брось оружие!', color, windowed(t, 1.95, 4.2, 0.12));
    k.say(x, y, 'Эй, что я?..', '#e2705f', windowed(t, 5.4, 6.8, 0.12));
  },
};

export const SCENES = [fireball, chains, command];
