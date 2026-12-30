import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Spell } from '@/entities/compendium/types';
import { OVERVIEWS } from './overviews';

it('has an overview for every combo, device and their parts, and for nothing else', () => {
  const spells = JSON.parse(readFileSync('public/data/spells.json', 'utf8')) as Spell[];
  const ids = spells
    .filter((spell) => spell.subSpells?.length)
    .flatMap((spell) => [spell.id, ...(spell.subSpells ?? []).map((part) => part.id)]);
  expect(Object.keys(OVERVIEWS).sort()).toEqual(ids.sort());
});
