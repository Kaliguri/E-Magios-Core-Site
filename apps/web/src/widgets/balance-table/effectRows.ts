import type { Spell } from '@/entities/compendium/types';
import { readSpell, type Block } from '@/features/spell-card/model';
import { FOES, odds } from '@/features/spell-odds/odds';
import { oddsRows } from '@/features/spell-odds/profiles';

export interface EffectRow {
  key: string;
  spell: Spell;
  school: string;
  bonus: number | null;
  /** Condition of the roll: "по союзнику", "при Всплеске". */
  when: string | null;
  effect: string;
  fail: string | null;
  critFail: string | null;
  /** Bonus of the roll that keeps the effect going, for effects that must be kept. */
  keep: string | null;
  /** Chances of the effect and of its weaker version against an equal foe. */
  chance?: number;
  weakChance?: number;
}

const EQUAL = FOES.find((foe) => foe.key === 'equal')!;
const isRoll = (block: Block) => /^(Наложение|Попадание)/.test(block.title ?? '');

/** Every effect roll of the book with what happens on a success and on both failures. */
export function effectRows(spells: Spell[]): EffectRow[] {
  const chances = new Map(
    oddsRows(spells)
      .map((row) => [row.spell.id, odds(row.attack, EQUAL)] as const)
      .filter(([, cell]) => cell.effect !== undefined)
      .reverse(),
  );
  return spells
    .flatMap((spell) => {
      const { blocks } = readSpell(spell);
      const plain = (spell.description ?? '').replace(/<[^>]+>/g, '');
      return blocks.flatMap((block, index): EffectRow[] => {
        if (!block.title?.startsWith('Наложение')) return [];
        const after = blocks.slice(index + 1);
        const next = after.findIndex(isRoll);
        const own = next < 0 ? after : after.slice(0, next);
        const text = (title: string) => own.find((other) => other.title === title)?.html ?? null;
        return [
          {
            key: `${spell.id}:${index}`,
            spell,
            school: [spell.school ?? ''].flat()[0] ?? '',
            bonus: block.bonus,
            when: block.title.split(': ')[1] ?? null,
            effect: block.html,
            fail: text('Провал'),
            critFail: text('Критический провал'),
            keep: /повторяет [^.]*уже с \(([+-]\d+)\)/.exec(plain)?.[1] ?? null,
            chance: chances.get(spell.id)?.effect,
            weakChance: chances.get(spell.id)?.weak,
          },
        ];
      });
    })
    .sort((a, b) => a.school.localeCompare(b.school, 'ru'));
}
