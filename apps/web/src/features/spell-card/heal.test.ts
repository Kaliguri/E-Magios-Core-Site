import { describe, expect, it } from 'vitest';
import { arcanaOf, healDifficulty, healWorks } from './heal';

describe('healing check', () => {
  it('grows Arcana by two a level', () => {
    expect([1, 2, 5].map(arcanaOf)).toEqual([2, 4, 10]);
  });

  it('asks for a check only above the level of the caster', () => {
    expect(healDifficulty(3, 2)).toBeNull();
    expect(healDifficulty(3, 3)).toBeNull();
    expect(healDifficulty(1, 2)).toBe(11);
    expect(healDifficulty(1, 4)).toBe(15);
  });

  it('compares the total with the difficulty', () => {
    expect(healWorks(3, false, null)).toBe(true);
    expect(healWorks(11, false, 11)).toBe(true);
    expect(healWorks(10, false, 11)).toBe(false);
    expect(healWorks(14, true, 15)).toBe(true);
  });
});
