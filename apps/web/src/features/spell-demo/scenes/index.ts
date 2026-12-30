import type { SpellScene } from '../types';
import { attackScenes } from './attack';
import { controlScenes } from './control';
import { supportScenes } from './support';

const factories: Record<string, () => SpellScene> = {
  ...attackScenes,
  ...controlScenes,
  ...supportScenes,
};

/** Scenes by spell id (the ids of data/spells.json). Add a new demo to one of the maps above. */
export const SCENES: Record<string, SpellScene> = Object.fromEntries(
  Object.entries(factories).map(([id, create]) => [id, create()]),
);

export const getScene = (spellId: string): SpellScene | undefined =>
  Object.hasOwn(SCENES, spellId) ? SCENES[spellId] : undefined;
