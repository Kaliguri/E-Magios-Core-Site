import { describe, expect, it } from 'vitest';
import data from '../../../../../data/spells.json';
import type { Spell } from '@/entities/compendium/types';
import { effectRows } from './effectRows';

const rows = effectRows(data as unknown as Spell[]);
const row = (id: string) => rows.find((item) => item.spell.id === id)!;

describe('effect rows', () => {
  it('puts a success, a Failure and the upkeep side by side', () => {
    const chains = row('цепи-арканы');
    expect(chains.effect).toContain('Обездвиженность');
    expect(chains.effect).toContain('(2)');
    expect(chains.fail).toContain('(1) на 1 ход');
    expect(chains.critFail).toBeNull();
    expect([chains.bonus, chains.keep]).toEqual([2, '+1']);
    expect(chains.chance).toBeGreaterThan(chains.weakChance!);
  });

  it('names the condition of a roll that does not always happen', () => {
    expect(row('водяной-щит').when).toBe('при Всплеске');
    expect(row('двойственный-яд').when).toBe('по союзнику');
  });

  it('shows a Critical Failure only where the rules have one', () => {
    const named = rows.filter((item) => item.critFail).map((item) => item.spell.name);
    expect(named).toHaveLength(2);
  });
});
