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

export function fillDice(text: string, dice: DiceSource): string {
  return text.replace(
    /\{(b?)(\d+)\}/g,
    (_all, borrowed: string, index: string) =>
      (borrowed ? dice.borrowed : dice.own)[Number(index) - 1] ?? '?',
  );
}
