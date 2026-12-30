import type { Spell } from '@/entities/compendium/types';
import { critDoubles, doubleDice, extractDice } from '@/features/spell-demo/dice';
import { willCost } from '@/features/spell-demo/render';

export interface Fact {
  label: string;
  value: string | string[];
  /** Collection the value links into. */
  link?: 'basics' | 'combat' | 'schools' | 'action-types' | 'actions';
}

export interface Rule {
  title: string;
  bonus: number | null;
  /** Split outcome; `html` is used when the text has no clear success and failure. */
  success?: string;
  failure?: string;
  html: string;
}

export interface SpellModel {
  title: string;
  /** Device or combo the spell belongs to. */
  parent: string | null;
  schools: string[];
  color: string;
  types: string[];
  actions: number;
  will: number;
  reaction: boolean;
  facts: Fact[];
  /** Opening picture of the spell, without rules. */
  image: string | null;
  body: string[];
  rules: Rule[];
  crit: string | null;
  scaling: string | null;
  damage: { dice: string; crit: string } | null;
  hit: number | null;
  apply: number | null;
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

function rule(title: string, html: string): Rule {
  const text = afterLabel(html);
  const bonus = plain(html).match(/^[^:]*\(([+-]?\d+)\)/)?.[1];
  const split = text.match(
    /^При успехе,?\s+([\s\S]*?[.!])\s*При (?:провале|промахе),?\s+([\s\S]*)$/,
  );
  return {
    title,
    bonus: bonus === undefined ? null : Number(bonus),
    ...(split ? { success: upper(split[1]), failure: upper(split[2]) } : {}),
    html: text,
  };
}

/** Breaks the description into the parts a player looks for at the table. */
export function readSpell(spell: Spell): SpellModel {
  const [title, ...rest] = spell.name.split(' — ').reverse();
  const model: SpellModel = {
    title,
    parent: rest.length ? rest.reverse().join(' — ') : null,
    schools: list(spell.school),
    color: SCHOOL_COLORS[list(spell.school)[0]] ?? '#10b981',
    types: list(spell.type),
    actions: spell.actions ?? 0,
    will: willCost(spell.resources),
    reaction: (spell as { actionType?: string }).actionType === 'Реакция',
    facts: [],
    image: null,
    body: [],
    rules: [],
    crit: null,
    scaling: null,
    damage: null,
    hit: null,
    apply: null,
  };

  for (const part of (spell.description ?? '').split(/\n{2,}/).map((p) => p.trim())) {
    const text = plain(part);
    if (!text) continue;
    if (/^Критический Успех/.test(text)) model.crit = upper(afterLabel(part));
    else if (/^Повышение Уровня/.test(text)) model.scaling = upper(afterLabel(part));
    else if (/^Бросок на Попадание/.test(text)) model.rules.push(rule('Попадание', part));
    else if (/^Бросок на Наложение/.test(text)) model.rules.push(rule('Наложение', part));
    else if (/^Всплеск:/.test(text)) model.rules.push(rule('Всплеск', part));
    else model.body.push(part);
  }
  // The first paragraph is a picture unless it already states rules.
  const first = model.body[0];
  if (model.body.length > 1 && first && !/\d|Дистанци|урон/i.test(plain(first))) {
    model.image = first;
    model.body = model.body.slice(1);
  }
  model.hit = model.rules.find((r) => r.title === 'Попадание')?.bonus ?? null;
  model.apply = model.rules.find((r) => r.title === 'Наложение')?.bonus ?? null;

  const damageType = list(spell.damageType);
  const dice =
    plain(spell.description ?? '').match(/(\d+d\d+(?:[+-]\d+)?)\s+[^.\d]{0,30}урон/)?.[1] ??
    (damageType.length ? extractDice(spell.description)[0] : undefined);
  if (dice) {
    model.damage = { dice, crit: critDoubles(spell.description) ? doubleDice(dice) : dice };
  }

  const add = (label: string, value?: string | string[], link?: Fact['link']) => {
    const items = list(value);
    if (items.length) model.facts.push({ label, value: items, link });
  };
  if (model.damage) add('Урон', [dice, damageType.join(' / ')].filter(Boolean).join(' · '));
  add('Дистанция', spell.range, 'basics');
  add('Цель или область', spell.target ? [spell.target] : undefined, 'basics');
  add('Длительность', spell.duration ? [spell.duration] : undefined);
  if (spell.concentration === 'Да') {
    add('Концентрация', spell.maintenance ? [`${spell.maintenance} в ход`] : ['Да']);
  }
  add('Уровень', spell.requiredLevel ? `с ${spell.requiredLevel}-го` : undefined);
  return model;
}
