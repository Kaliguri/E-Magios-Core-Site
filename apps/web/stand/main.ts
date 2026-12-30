import { Iso } from './iso';
import { Iso2, type LightKind, type NameKind, type TileKind } from './iso2';
import { SCENES as FIRST } from './scenes';
import { SCENES2 as SCENES } from './scenes2';

const STYLES: {
  id: string;
  name: string;
  text: string;
  light?: LightKind;
  recommended?: boolean;
}[] = [
  {
    id: 'field',
    name: '1. Свет ложится на поле',
    text: 'Снаряд светится сам и подсвечивает плитку и кубики рядом. Магия становится частью сцены, а не наклейкой сверху. Когда магии нет, свет гаснет.',
    light: 'field',
    recommended: true,
  },
  {
    id: 'shot',
    name: '2. Светится только снаряд',
    text: 'Самый сдержанный вариант: ореол вокруг магии, поле на него не отвечает. Спокойно и чётко, но магия выглядит слегка оторванной от доски.',
    light: 'shot',
  },
  {
    id: 'neon',
    name: '3. Яркий неон',
    text: 'Сильное свечение, контуры областей тоже горят. Эффектнее всех, но ближе всего к тому, что тебя смутило в первых сценах.',
    light: 'neon',
  },
  {
    id: 'before',
    name: 'Прошлый круг',
    text: 'Для сравнения: кристаллы, плоская плитка, эффекты без света.',
  },
];
const TILES: [TileKind, string][] = [
  ['thick', 'Толстая'],
  ['pillar', 'Столбы'],
  ['relief', 'Неровная'],
];
const NAMES: [NameKind, string][] = [
  ['tag', 'Ярлык'],
  ['text', 'Просто текст'],
  ['health', 'Со здоровьем'],
];
const EYES: ['no' | 'yes', string][] = [
  ['no', 'Нет'],
  ['yes', 'Есть'],
];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const state = {
  scene: SCENES[0],
  tiles: 'relief' as TileKind,
  names: 'tag' as NameKind,
  eyes: 'no' as 'no' | 'yes',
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
    'tiles',
    TILES,
    () => state.tiles,
    (v) => (state.tiles = v),
  ),
  choices(
    'names',
    NAMES,
    () => state.names,
    (v) => (state.names = v),
  ),
  choices(
    'eyes',
    EYES,
    () => state.eyes,
    (v) => (state.eyes = v),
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
  if (style.light) head.append(pick);
  const text = document.createElement('p');
  text.textContent = style.text;
  figure.append(canvas, head, text);
  $('styles').append(figure);
  return { style, figure, canvas, zoom, pick };
});

function fit(canvas: HTMLCanvasElement) {
  const width = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)) || 960;
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round((width * 9) / 16);
  }
  return width;
}

function paint() {
  const { scene, u } = state;
  const t = u * scene.length;
  for (const { style, figure, canvas } of views) {
    if (figure.hidden) continue;
    const width = fit(canvas);
    const ctx = canvas.getContext('2d')!;
    if (!style.light) {
      const old = FIRST.find((s) => s.id === scene.id)!;
      const k = new Iso(ctx, width, t, 'slate', 'solid', 'chips');
      k.begin(old.focus, old.zoom);
      old.draw(k);
      k.flush();
      k.title(old.name, old.actions, old.will, old.color);
      continue;
    }
    const k = new Iso2(ctx, width, t, {
      light: style.light,
      tiles: state.tiles,
      names: state.names,
      eyes: state.eyes === 'yes',
    });
    k.begin(scene.focus, scene.zoom ?? 1);
    scene.draw(k);
    k.flush();
    k.title(scene.name, scene.actions, scene.will, scene.color);
  }
  $<HTMLInputElement>('time').value = String(u);
  const step = scene.steps.filter(([at]) => at <= t).at(-1);
  if (step && $('caption').textContent !== step[1]) $('caption').textContent = step[1];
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
  const label = <T extends string>(items: [T, string][], value: T) =>
    items.find(([v]) => v === value)![1].toLowerCase();
  return `Свет: ${state.pick || 'пока не выбран'}. Плитка: ${label(TILES, state.tiles)}. Подписи: ${label(NAMES, state.names)}. Глазки: ${label(EYES, state.eyes)}.`;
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
addEventListener('resize', paint);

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

await document.fonts.load('800 40px Onest', 'Огонь 4d6').catch(() => undefined);
sync();
requestAnimationFrame(loop);
