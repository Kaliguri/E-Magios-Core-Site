import '@fontsource-variable/unbounded';
import { SCENES as OLD } from '../src/features/spell-demo/scenes';
import { renderScene, sceneDuration } from '../src/features/spell-demo/render';
import { Iso, type BoardKind, type FigureKind, type PlateKind } from './iso';
import { SCENES } from './scenes';

const STYLES: {
  id: string;
  name: string;
  text: string;
  board?: BoardKind;
  figures?: FigureKind;
  recommended?: boolean;
}[] = [
  {
    id: 'slate',
    name: '1. Тёмная плитка, объёмные фигуры',
    text: 'Наш круг, квадрат и ромб стали телами. Поле нейтральное, поэтому любой цвет на нём что-то значит. Проще всего перевести сюда остальные сцены. Минус: поле само по себе суховато.',
    board: 'slate',
    figures: 'solid',
    recommended: true,
  },
  {
    id: 'island',
    name: '2. Летающий остров, пешки',
    text: 'Ближе всего к Into the Breach: трава, камни, деревья. Самый живой вариант, есть ощущение мира. Минус: зелёное поле спорит с ядами и природой, а под огонь и лёд захочется рисовать разные острова.',
    board: 'island',
    figures: 'pawn',
  },
  {
    id: 'card',
    name: '3. Картонная настолка, фишки',
    text: 'Светлое поле и вырезанные фигурки в подставках. Честно говорит «это настолка». Минус: светлый кадр будет ярким пятном на тёмном сайте.',
    board: 'card',
    figures: 'standee',
  },
  {
    id: 'now',
    name: 'Как сейчас',
    text: 'Для сравнения. Переключатели фигурок и плашек на него не действуют.',
  },
];
const FIGURES: [FigureKind | 'own', string][] = [
  ['own', 'Свои у каждого'],
  ['solid', 'Объёмные'],
  ['pawn', 'Пешки'],
  ['standee', 'Картонки'],
];
const PLATES: [PlateKind, string, string][] = [
  [
    'chips',
    'Фишки',
    'Цветная плашка с крупной надписью. Быстрее всего читается, хорошо видна на телефоне. Моя рекомендация.',
  ],
  [
    'dice',
    'Кубики',
    'Рисует сами кости: сразу видно, сколько и каких бросать. Шире остальных, и если цели стоят рядом, плашкам тесно.',
  ],
  ['tags', 'Ярлыки', 'Подписывает и урон, и его тип. Самый подробный и самый мелкий вариант.'],
];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const state = {
  scene: SCENES[0],
  figures: 'own' as FigureKind | 'own',
  plates: 'chips' as PlateKind,
  pick: '',
  big: '',
  u: 0,
  playing: !matchMedia('(prefers-reduced-motion: reduce)').matches,
};

function choices<T extends string>(
  id: string,
  items: [T, string][],
  get: () => T,
  set: (v: T) => void,
) {
  const box = $(id);
  const buttons = items.map(([value, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = () => {
      set(value);
      sync();
    };
    box.append(b);
    return [value, b] as const;
  });
  return () =>
    buttons.forEach(([value, b]) => b.setAttribute('aria-pressed', String(value === get())));
}

const updates = [
  choices(
    'spell',
    SCENES.map((s) => [s.id, s.name]),
    () => state.scene.id,
    (id) => {
      state.scene = SCENES.find((s) => s.id === id)!;
      state.u = 0;
    },
  ),
  choices(
    'figures',
    FIGURES,
    () => state.figures,
    (v) => (state.figures = v),
  ),
  choices(
    'plates',
    PLATES.map(([v, name]) => [v, name]),
    () => state.plates,
    (v) => (state.plates = v),
  ),
];

const views = STYLES.map((style) => {
  const figure = document.createElement('figure');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', style.name);
  const head = document.createElement('div');
  head.className = 'head';
  const h = document.createElement('h3');
  h.textContent = style.name;
  head.append(h);
  if (style.recommended) {
    const rec = document.createElement('span');
    rec.className = 'rec';
    rec.textContent = 'рекомендую';
    head.append(rec);
  }
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.onclick = () => {
    state.big = state.big === style.id ? '' : style.id;
    sync();
  };
  const pick = document.createElement('button');
  pick.type = 'button';
  pick.textContent = 'Выбрать';
  pick.style.marginLeft = '0';
  pick.onclick = () => {
    state.pick = state.pick === style.name ? '' : style.name;
    sync();
  };
  head.append(zoom);
  if (style.board) head.append(pick);
  const text = document.createElement('p');
  text.textContent = style.text;
  figure.append(canvas, head, text);
  $('styles').append(figure);
  return { style, figure, canvas, zoom, pick };
});

const specimens = PLATES.map(([kind, name, note]) => {
  const figure = document.createElement('figure');
  const canvas = document.createElement('canvas');
  const head = document.createElement('div');
  head.className = 'head';
  const h = document.createElement('h3');
  h.textContent = name;
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'Показать в видео';
  b.onclick = () => {
    state.plates = kind;
    sync();
    scrollTo({ top: 0, behavior: 'smooth' });
  };
  head.append(h, b);
  const text = document.createElement('p');
  text.textContent = note;
  figure.append(canvas, head, text);
  $('plate-list').append(figure);
  return { kind, canvas };
});

function fit(canvas: HTMLCanvasElement) {
  const width = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)) || 960;
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round((width * 9) / 16);
  }
  return width;
}

interface Spell {
  id: string;
  name: string;
  actions?: number;
  resources?: string;
}
let spells: Spell[] = [];

function paint() {
  const { scene, u } = state;
  const t = u * scene.length;
  for (const { style, figure, canvas } of views) {
    if (figure.hidden) continue;
    const width = fit(canvas);
    const ctx = canvas.getContext('2d')!;
    if (!style.board) {
      const old = OLD[scene.id];
      const spell = spells.find((s) => s.id === scene.id) ?? { name: scene.name };
      renderScene(ctx, width, old, spell, u * sceneDuration(old));
      continue;
    }
    const figures = state.figures === 'own' ? style.figures! : state.figures;
    const k = new Iso(ctx, width, t, style.board, figures, state.plates);
    k.begin(scene.focus, scene.zoom);
    scene.draw(k);
    k.flush();
    k.title(scene.name, scene.actions, scene.will, scene.color);
  }
  $<HTMLInputElement>('time').value = String(u);
  const step = scene.steps.filter(([at]) => at <= t).at(-1);
  if (step && $('caption').textContent !== step[1]) $('caption').textContent = step[1];
}

function paintPlates() {
  for (const { kind, canvas } of specimens) {
    const width = fit(canvas);
    const ctx = canvas.getContext('2d')!;
    const k = new Iso(ctx, width, 9, 'slate', 'solid', kind);
    k.begin();
    const put = (x: number, y: number, s: number, fn: () => void) => {
      const px = width / 16;
      ctx.setTransform(px * s, 0, 0, px * s, x * px, y * px);
      fn();
    };
    put(3.6, 3, 1.7, () => k.damagePlate('4d6', 'урон огнём', '#ff9a5c'));
    put(11.4, 3, 1.7, () => k.damagePlate('2d4', 'урон ядом', '#a9d86a'));
    put(4.4, 5.3, 1.6, () => k.statusPlate('Обездвижен', '#b79cff'));
    put(11.6, 5, 1.6, () => k.sayPlate('Брось оружие!', '#a45bdc'));
    put(4.4, 7.4, 1.6, () => k.statusPlate('Уклонение +2', '#6aa9ee'));
    k.title('Огненный Шар', 3, 1, '#ff6a2b');
  }
}

function sync() {
  updates.forEach((update) => update());
  $('play').textContent = state.playing ? 'Пауза' : 'Пуск';
  $('styles').classList.toggle('one', Boolean(state.big));
  for (const { style, figure, zoom, pick } of views) {
    figure.hidden = Boolean(state.big) && state.big !== style.id;
    zoom.textContent = state.big === style.id ? 'Показать все' : 'Крупнее';
    pick.setAttribute('aria-pressed', String(state.pick === style.name));
  }
  $('summary').textContent = summary();
  paint();
}

function summary() {
  const figures = FIGURES.find(([v]) => v === state.figures)![1];
  const plates = PLATES.find(([v]) => v === state.plates)![1];
  return `Стиль: ${state.pick || 'пока не выбран'}. Фигурки: ${figures.toLowerCase()}. Плашки: ${plates.toLowerCase()}.`;
}

$('play').onclick = () => {
  state.playing = !state.playing;
  sync();
};
$<HTMLInputElement>('time').oninput = (event) => {
  state.playing = false;
  state.u = Number((event.target as HTMLInputElement).value);
  sync();
};
$('copy').onclick = async () => {
  const note = $<HTMLTextAreaElement>('note').value.trim();
  const text = summary() + (note ? `\n${note}` : '');
  try {
    await navigator.clipboard.writeText(text);
    $('copied').textContent = 'Скопировано, вставь в чат';
  } catch {
    $('copied').textContent = `Не вышло скопировать. Текст: ${text}`;
  }
};
addEventListener('resize', () => {
  paint();
  paintPlates();
});

let last = 0;
function loop(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state.playing) {
    state.u = (state.u + dt / state.scene.length) % 1;
    paint();
  }
  requestAnimationFrame(loop);
}

// Lets the storyboard be checked frame by frame from the console.
Object.assign(window, {
  stand: (patch: Partial<typeof state> & { spell?: number; t?: number }) => {
    if (patch.spell !== undefined) state.scene = SCENES[patch.spell];
    Object.assign(state, { playing: false }, patch);
    if (patch.t !== undefined) state.u = patch.t / state.scene.length;
    sync();
  },
});

spells = (await (await fetch(`${import.meta.env.BASE_URL}data/spells.json`)).json()) as Spell[];
await Promise.all([
  document.fonts.load('800 40px Onest', 'Огонь 4d6'),
  document.fonts.load('800 40px "Unbounded Variable"', 'Огонь 4d6'),
]).catch(() => undefined);
sync();
paintPlates();
requestAnimationFrame(loop);
