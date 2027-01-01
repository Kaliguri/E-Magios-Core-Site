import type { Spell } from '@/entities/compendium/types';
import { critDoubles, doubleDice, extractDice } from '@/features/spell-demo/dice';
import { willCost } from '@/features/spell-demo/render';
import type { SignKind } from '@/shared/glyphs/paths';

type LinkType = 'basics' | 'combat' | 'schools' | 'action-types' | 'actions';

export interface Fact {
  label: string;
  /** What it costs, how it is used, what it is. */
  group: 'cost' | 'use' | 'about';
  /** Collection where the label itself is explained. */
  term?: LinkType;
  value?: string | string[];
  /** Collection the value links into. */
  link?: LinkType;
  /** Price shown as a sign before the value. */
  sign?: { kind: SignKind; count: number };
}

/** A paragraph of the description; rolls and bonuses have a title. */
export interface Block {
  /** `story` is the opening picture without rules, `boost` a bonus nearly every spell has. */
  kind: 'story' | 'text' | 'check' | 'boost';
  title: string | null;
  /** Legacy `onclick` of the link in the title. */
  ref: string | null;
  bonus: number | null;
  /** Split outcome; `html` keeps the whole text for blocks without one. */
  success?: string;
  failure?: string;
  /** The failure changes something, not just "the target dodges". */
  failureMatters?: boolean;
  html: string;
}

export interface SpellModel {
  title: string;
  /** Device or combo the spell belongs to. */
  parent: string | null;
  color: string;
  actions: number;
  will: number;
  reaction: boolean;
  facts: Fact[];
  /** The description in its own order. */
  blocks: Block[];
  damage: { dice: string; crit: string } | null;
  hit: number | null;
  apply: number | null;
  /** Restores Health, so a target of a higher level needs a check. */
  heals: boolean;
}

export const SCHOOL_COLORS: Record<string, string> = {
  'Базовая Аркана': '#a78bff',
  Огонь: '#ff8a3c',
  Вода: '#4f9bff',
  Воздух: '#9fdcec',
  Земля: '#d9a860',
  Природа: '#7ddc5a',
  Разум: '#d06bff',
  Яды: '#b5d94c',
  'Физические усиления': '#ffd24a',
  'Магические приспособления': '#5fc4ff',
  Душа: '#ff5470',
};

const plain = (html: string) => html.replace(/<[^>]+>/g, '').trim();
const list = (value?: string | string[]) =>
  (Array.isArray(value) ? value : (value ?? '').split(','))
    .map((part) => part.trim())
    .filter((part) => part && part !== '—');
const upper = (html: string) =>
  html.replace(
    /^(\s*(?:<[^>]+>)*)(\p{L})/u,
    (_all, tags: string, letter: string) => tags + letter.toLocaleUpperCase('ru'),
  );

/** Removes the leading "Label (+0):" together with the link that may wrap it. */
function afterLabel(html: string): string {
  let depth = 0;
  for (let i = 0; i < html.length; i++) {
    if (html[i] === '<') depth++;
    else if (html[i] === '>') depth--;
    else if (html[i] === ':' && depth === 0) return html.slice(i + 1).trim();
  }
  return html;
}

const TITLES: [RegExp, string][] = [
  [/^Бросок на Попадание/, 'Попадание'],
  [/^Бросок на Наложение/, 'Наложение'],
  [/^Всплеск:/, 'Всплеск'],
  [/^\**Провал/, 'Провал'],
  [/^\**Критический Провал/, 'Критический провал'],
  [/^Критический Успех/, 'Критический успех'],
  [/^Повышение Уровня/, 'Повышение уровня'],
  [/^Бонус Фирменного Заклинания/, 'Бонус фирменного заклинания'],
  [/^Тактика/, 'Тактика'],
];

function readBlock(html: string): Block {
  const label = plain(html).match(/^[^:.]*:/)?.[0] ?? '';
  const known = TITLES.find(([pattern]) => pattern.test(label));
  if (!known) return { kind: 'text', title: null, ref: null, bonus: null, html };
  const text = upper(afterLabel(html));
  const bonus = label.match(/\(([+-]?\d+)\)/)?.[1];
  // "Критический Успех (попадание в стену)" keeps its condition.
  const condition = label.match(/\(([^)\d]+)\)/)?.[1];
  // "Бросок на Наложение эффекта по союзнику" keeps whom or when it concerns.
  const aim = label.match(/^Бросок на \S+(?: эффекта)?\s+(?!эффекта)([^(:]+?)\s*\(/)?.[1];
  const more = condition ?? aim;
  const split = text.match(
    /^При успехе,?\s+([\s\S]*?[.!])\s*При (?:провале|промахе),?\s+([\s\S]*)$/i,
  );
  return {
    kind: /^(Критический успех|Повышение|Бонус|Тактика)/.test(known[1]) ? 'boost' : 'check',
    title: more ? `${known[1]}: ${more}` : known[1],
    ref: html.match(/^\s*<a[^>]*onclick="([^"]+)"/)?.[1] ?? null,
    bonus: bonus === undefined ? null : Number(bonus),
    ...(split
      ? {
          success: upper(split[1]),
          failure: upper(split[2]),
          failureMatters: /половин|решени|приземл|пропада/i.test(split[2]),
        }
      : {}),
    html: text,
  };
}

const count = (value?: string) => Number(value?.match(/\d+/)?.[0] ?? 0);

/** Breaks the description into the parts a player looks for at the table. */
export function readSpell(spell: Spell): SpellModel {
  const extra = spell as { actionType?: string; trigger?: string };
  const [title, ...rest] = spell.name.split(' — ').reverse();
  const schools = list(spell.school);
  const blocks = (spell.description ?? '')
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter((part) => plain(part))
    .map(readBlock);
  const [first] = blocks;
  if (blocks.length > 1 && !first.title && !/\d|Дистанци|урон/i.test(plain(first.html))) {
    first.kind = 'story';
  }
  const bonusOf = (name: string) =>
    blocks.find((block) => block.title?.split(':')[0] === name)?.bonus ?? null;
  const model: SpellModel = {
    title,
    parent: rest.length ? rest.reverse().join(' — ') : null,
    color: SCHOOL_COLORS[schools[0]] ?? '#10b981',
    actions: spell.actions ?? 0,
    will: willCost(spell.resources),
    reaction: extra.actionType === 'Реакция',
    facts: [],
    blocks,
    damage: null,
    hit: bonusOf('Попадание'),
    apply: bonusOf('Наложение'),
    heals: list(spell.type).includes('Исцеление'),
  };

  const damageType = list(spell.damageType);
  const dice =
    plain(spell.description ?? '').match(/(\d+d\d+(?:[+-]\d+)?)\s+[^.\d]{0,30}урон/)?.[1] ??
    (damageType.length ? extractDice(spell.description)[0] : undefined);
  if (dice) {
    model.damage = { dice, crit: critDoubles(spell.description) ? doubleDice(dice) : dice };
  }

  const add = (label: string, value?: string | string[], more?: Partial<Fact>) => {
    const items = list(value);
    if (items.length || more?.sign)
      model.facts.push({ label, group: 'use', value: items, ...more });
  };
  if (model.actions || model.reaction) {
    add('Действия', undefined, {
      group: 'cost',
      sign: { kind: model.reaction ? 'reaction' : 'action', count: model.actions },
    });
  }
  if (spell.resources) {
    add('Воля', /^Опционально/.test(spell.resources) ? ['по желанию'] : undefined, {
      group: 'cost',
      term: 'combat',
      sign: { kind: 'will', count: count(spell.resources) },
    });
  }
  add('Триггер', extra.trigger ? [extra.trigger] : undefined);
  // The data says both "Средняя" and "Средняя Дистанция"; the label already names it.
  add('Дистанция', spell.range?.replace(/^(\S+[ая]я) Дистанция$/, '$1'), { link: 'basics' });
  add('Цель', spell.target ? [spell.target] : undefined, { link: 'basics' });
  add('Длительность', spell.duration ? [spell.duration.replace(/\.$/, '')] : undefined);
  if (spell.concentration === 'Да') {
    add('Концентрация', ['в ход'], {
      term: 'actions',
      sign: { kind: 'action', count: count(spell.maintenance) || 1 },
    });
  }
  const note = spell.damageTypeNote ? ` (${spell.damageTypeNote})` : '';
  add('Тип урона', damageType.length ? [damageType.join(', ') + note] : undefined, {
    group: 'about',
  });
  add('Школа', schools, { group: 'about', link: 'schools' });
  // The tabs of a combo or a device already show what is a part of what.
  const types = list(spell.type).filter(
    (type) => !/^(Подзаклинание|Группа Заклинаний)$/.test(type),
  );
  add('Тип', types, { group: 'about', link: 'action-types' });
  add('Уровень', spell.requiredLevel ? String(spell.requiredLevel) : undefined, {
    group: 'about',
  });
  add('Редкость', spell.rarity, { group: 'about' });
  add('Источник', spell.source, { group: 'about' });
  return model;
}
