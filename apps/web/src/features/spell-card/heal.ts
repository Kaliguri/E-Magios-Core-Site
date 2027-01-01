/** Arcana by the rules: +2 for every level. */
export const arcanaOf = (level: number): number => level * 2;

/** What a healing check has to reach; `null` when the target is not above the caster. */
export const healDifficulty = (caster: number, target: number): number | null =>
  target > caster ? 7 + target * 2 : null;

/** A critical success always heals. */
export const healWorks = (total: number, crit: boolean, difficulty: number | null): boolean =>
  difficulty === null || crit || total >= difficulty;
