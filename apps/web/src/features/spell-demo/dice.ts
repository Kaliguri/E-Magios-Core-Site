/**
 * Scenes never spell out damage themselves: they refer to the dice of the spell
 * description by position, so a rules change shows up in the demo on its own.
 *
 * "{1}" is the first distinct dice formula of the description, "{2}" the second;
 * "{b1}" is the first formula of the spell the scene borrows from.
 */
export interface DiceSource {
  own: string[];
  borrowed: string[];
  /** Formulas named only by the critical part of the description: "{c1}". */
  crit?: string[];
}

export const NO_DICE: DiceSource = { own: [], borrowed: [] };

const FORMULA = /\d+d\d+(?:[+-]\d+)?/g;

/** Distinct dice formulas of the base effect, without crits and level scaling. */
export function extractDice(description?: string): string[] {
  const base = (description ?? '')
    .replace(/<[^>]+>/g, '')
    .split(/Критический Успех|Повышение Уровня/)[0];
  return [...new Set(base.match(FORMULA) ?? [])];
}

/** Dice of the critical part, before the level scaling. */
export function critDice(description = ''): string[] {
  const part = description
    .replace(/<[^>]+>/g, '')
    .split('Повышение Уровня')[0]
    .split('Критический Успех')
    .slice(1)
    .join(' ');
  return [...new Set(part.match(FORMULA) ?? [])];
}

export function fillDice(text: string, dice: DiceSource): string {
  return text.replace(
    /\{([bc]?)(\d+)\}/g,
    (_all, from: string, index: string) =>
      (from === 'b' ? dice.borrowed : from === 'c' ? (dice.crit ?? []) : dice.own)[
        Number(index) - 1
      ] ?? '?',
  );
}

/** Critical success doubles both the number of dice and the numeric bonus. */
export const doubleDice = (formula: string): string =>
  formula.replace(
    /(\d+)d(\d+)(?:([+-])(\d+))?/,
    (_all, count: string, sides: string, sign?: string, bonus?: string) =>
      `${Number(count) * 2}d${sides}${sign ? sign + Number(bonus) * 2 : ''}`,
  );

/** Whether the spell's own crit text says that its dice are doubled. */
export const critDoubles = (description = '') =>
  /Критический Успех[^:]{0,60}:[^\n]*удва/i.test(description.replace(/<[^>]+>/g, ''));
