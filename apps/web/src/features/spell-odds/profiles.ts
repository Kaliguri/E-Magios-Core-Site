import type { Spell } from '@/entities/compendium/types';
import { critDice, extractDice } from '@/features/spell-demo/dice';
import type { Attack } from './odds';

/**
 * Most spells are read straight from their description. A variant only states what
 * the text cannot tell a parser; dice are given by position, so new numbers in the
 * rules reach the table on their own.
 */
interface Variant extends Partial<
  Pick<Attack, 'damageOn' | 'projectiles' | 'best' | 'mul' | 'repeats' | 'series'>
> {
  label?: string;
  /** 1-based positions of the dice formulas in the description. */
  dice?: number[];
  /** Position of the dice dealt only when the effect lands too. */
  extra?: number;
  /** The same for a Failure of the effect roll. */
  weakExtra?: number;
  /** Add the first dice of another spell: contours empower a strike. */
  strike?: string;
  crit?: 'again' | 'listed';
  /** Hit modifier for strikes whose own text has no roll. */
  hit?: number;
  /** The hit itself imposes the effect, or the variant has none. */
  effect?: 'hit' | 'none';
}

const tick = (label: string, dice: number): Variant => ({
  label,
  dice: [dice],
  damageOn: 'tick',
  effect: 'none',
  repeats: 1,
});
const hidden: Variant[] = [{}, { label: 'из Скрытности', dice: [1, 2], repeats: 1 }];
const STRIKE = 'усиленный-удар';
const CONTOUR = 'трех-контурное-наступательное-усиление-';
const CLIP = 'трехзарядный-магический-револьвер-м1-';

export const VARIANTS: Record<string, Variant[]> = {
  'аркановое-оружие': [{ label: 'удар оружием', hit: 0, crit: 'listed', repeats: 2, series: true }],
  'аркановый-залп': [
    { label: 'семь стрел в одного', projectiles: 7 },
    { label: 'одна стрела', repeats: 1 },
  ],
  'аркановый-разрез': [{ crit: 'again' }],
  'взрывные-грибы': [{ hit: 0 }],
  'водяная-клетка': [
    { dice: [] },
    tick('удушье с 3-го раунда, за ход', 1),
    tick('Всплеск, вода схлопывается', 2),
  ],
  'водяная-сфера': [
    { label: 'сразу', dice: [1], repeats: 1 },
    { label: 'на 2-й ход', dice: [2], repeats: 1 },
    { label: 'на 3-й ход', dice: [3], repeats: 1 },
    { label: 'на 5-й ход', dice: [5], repeats: 1 },
  ],
  'водяной-толчок': [{ label: 'в стену', damageOn: 'effect' }],
  'водяные-иглы': [
    { label: 'шесть игл в одного', projectiles: 6 },
    { label: 'две иглы', projectiles: 2 },
  ],
  'воздушный-кулак': [
    { label: 'без стены', dice: [1] },
    { label: 'у стены', dice: [1], extra: 2, weakExtra: 1 },
  ],
  'вертикальный-подъем': [
    { label: 'одна цель', dice: [1], damageOn: 'effect', weakExtra: 2, repeats: 1 },
  ],
  'воздушный-молот': [
    { label: 'по врагу на 30 футах', dice: [1], damageOn: 'effect', weakExtra: 2, repeats: 1 },
  ],
  шквал: [
    { label: 'без стены', dice: [1] },
    { label: 'у стены', dice: [1], extra: 1 },
  ],
  'приговор-ветра': [{ label: 'по стоящему' }, { label: 'по взлетевшему', hit: 2 }],
  'удар-с-разбега': [
    { label: 'с места', dice: [1] },
    { label: 'с разбега', dice: [2] },
  ],
  'серп-ветра': [{ label: 'один пролёт' }, { label: 'туда и обратно', projectiles: 2 }],
  'большая-волна': [{ label: 'в стену', damageOn: 'effect', weakExtra: 2 }],
  волна: [{ label: 'в стену', damageOn: 'effect', weakExtra: 2 }],
  'двойная-вспышка': [{ label: 'обе стрелы в одного', projectiles: 2 }],
  'жнец-мк1-приказ-разрезать': hidden,
  'жнец-мк1-приказ-убить': hidden,
  'земляная-тюрьма': [{ effect: 'hit' }],
  'облако-яда': [{ label: 'за ход в облаке', damageOn: 'effect' }],
  'огненная-кара': [{ best: true }],
  'огненная-стена': [
    { label: 'при появлении', damageOn: 'effect' },
    tick('проход сквозь стену', 1),
  ],
  'огненный-ворон-селены': [
    { label: 'главная цель', dice: [2] },
    { label: 'остальные', dice: [1] },
  ],
  поджог: [{ label: 'первый удар' }, tick('горение без Серии Атак', 2)],
  'сверхлегкий-клинок-м1-рассекающая-серия': [{}, { label: 'против Уязвимости', dice: [1, 2] }],
  'смертельная-игла': [{ label: 'укол', dice: [1] }, tick('яд без Серии Атак', 2)],
  'терновая-клетка': [{ label: 'первый удар' }, tick('шипы без Серии Атак', 2)],
  [`${CONTOUR}1-контур-силовое-усиление`]: [
    { label: 'вместе с Усиленным Ударом', strike: STRIKE, repeats: 1 },
  ],
  [`${CONTOUR}2-контур-точное-усиление`]: [
    { label: 'вместе с Усиленным Ударом', strike: STRIKE, repeats: 1 },
  ],
  [`${CONTOUR}3-контур-кинетическое-усиление`]: [
    { label: 'вместе с Усиленным Ударом', strike: STRIKE, repeats: 1 },
    { label: 'с Ударом у стены', strike: STRIKE, extra: 2, weakExtra: 3, repeats: 1 },
  ],
  [`${CLIP}быстрые-выстрелы`]: [
    { label: 'три пули в одного', projectiles: 3, repeats: 1 },
    { label: 'одна пуля' },
  ],
  'универсальный-протез-руки-м1-режим-атакующий-режим': [
    { label: 'Удар Рукой в этом режиме', hit: 0, repeats: 2, series: true },
  ],
  'удар-парящего-змея-пикирующий-удар-парящего-змея': [{ label: 'с 30 футов', dice: [2] }],
  'управление-скалой': [{ repeats: 3, series: true }],
  'цепь-молний': [{ dice: [2] }],
  'яд-поглотитель': [{ label: 'один яд на цели' }, { label: 'два яда на цели', mul: 2 }],
};

/** Spells for allies: the odds against an enemy would say nothing about them. */
const FOR_ALLIES = new Set(['двойственный-яд', 'лечебные-галлюцинации']);
/** These lower incoming damage instead of dealing it. */
const NOT_AN_ATTACK = new Set(['поглощение-стихии']);

export interface OddsRow {
  key: string;
  spell: Spell;
  label?: string;
  attack: Attack;
}

const TURN = 3;

const modifier = (text: string, name: string): number | undefined => {
  // Only the line of the roll itself: the text above also names other rolls.
  const found = new RegExp(`^Бросок на ${name}[^(:.]*\\(([+-]?\\d+)\\):`, 'im').exec(text)?.[1];
  return found === undefined ? undefined : Number(found);
};

function toAttack(spell: Spell, variant: Variant, strike: Spell | undefined): Attack {
  const text = (spell.description ?? '').replace(/<[^>]+>/g, '');
  const base = text.split('Повышение Уровня')[0]!;
  const own = extractDice(text);
  const pick = (position: number) => own[position - 1] ?? '';
  const rolled = variant.hit ?? modifier(base, 'попадание');
  const hit = variant.strike ? 0 : rolled;
  const effect =
    variant.effect === 'none'
      ? undefined
      : variant.effect === 'hit'
        ? 'hit'
        : modifier(base, 'наложение');
  const dice = (variant.dice ?? (own.length ? [1] : [])).map(pick);
  if (variant.strike) dice.push(extractDice(strike?.description)[0] ?? '');
  const once =
    spell.actionType === 'Реакция' || !!spell.resources || /^Да/.test(spell.concentration ?? '');
  const listed = critDice(text)[0];
  return {
    hit,
    effect,
    dice: dice.filter(Boolean),
    extra: variant.extra ? pick(variant.extra) || undefined : undefined,
    weakExtra: variant.weakExtra ? pick(variant.weakExtra) || undefined : undefined,
    weak: /^\**Провал\**:/m.test(text) && variant.effect === undefined,
    damageOn: variant.damageOn ?? 'hit',
    projectiles: variant.projectiles ?? 1,
    best: variant.best ?? false,
    mul: variant.mul ?? 1,
    crit:
      variant.crit === 'again'
        ? 'again'
        : variant.crit === 'listed' && listed
          ? { dice: listed }
          : 'double',
    fire: [spell.school].flat().includes('Огонь'),
    repeats:
      variant.repeats ?? (once ? 1 : Math.max(1, Math.floor(TURN / (spell.actions || TURN)))),
    series: variant.series ?? (spell.type ?? '').includes('Быстрое'),
  };
}

/** Every spell that can hurt or control an enemy, one row per way to use it. */
export function oddsRows(spells: Spell[]): OddsRow[] {
  const strike = spells.find((spell) => spell.id === STRIKE);
  return spells.flatMap((spell) => {
    if (FOR_ALLIES.has(spell.id) || NOT_AN_ATTACK.has(spell.id)) return [];
    return (VARIANTS[spell.id] ?? [{}]).flatMap((variant, index) => {
      const attack = toAttack(spell, variant, strike);
      const row = { key: `${spell.id}:${index}`, spell, label: variant.label, attack };
      return attack.dice.length || attack.effect !== undefined ? [row] : [];
    });
  });
}
