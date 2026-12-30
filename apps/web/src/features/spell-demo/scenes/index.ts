import type { SpellScene } from '../types';
import { arcanaScenes } from './arcana';
import { fireScenes } from './fire';
import { waterScenes } from './water';
import { airScenes } from './air';
import { earthScenes } from './earth';
import { natureScenes } from './nature';
import { mindScenes } from './mind';
import { poisonScenes } from './poison';
import { bodyScenes } from './body';
import { devicesScenes } from './devices';
import { soulScenes } from './soul';

type SceneMap = Record<string, SpellScene>;

const build = (factories: Record<string, () => SpellScene>): SceneMap =>
  Object.fromEntries(Object.entries(factories).map(([id, create]) => [id, create()]));

/** Scenes grouped by magic school. To add a demo, register it in the file of its school. */
export const SCHOOLS: { name: string; scenes: SceneMap }[] = [
  { name: 'Базовая Аркана', scenes: build(arcanaScenes) },
  { name: 'Огонь', scenes: build(fireScenes) },
  { name: 'Вода', scenes: build(waterScenes) },
  { name: 'Воздух', scenes: build(airScenes) },
  { name: 'Земля', scenes: build(earthScenes) },
  { name: 'Природа', scenes: build(natureScenes) },
  { name: 'Разум', scenes: build(mindScenes) },
  { name: 'Яды', scenes: build(poisonScenes) },
  { name: 'Физические усиления', scenes: build(bodyScenes) },
  { name: 'Магические приспособления', scenes: build(devicesScenes) },
  { name: 'Душа', scenes: build(soulScenes) },
];

/** Scenes by spell id (the ids of data/spells.json). */
export const SCENES: SceneMap = Object.assign({}, ...SCHOOLS.map((school) => school.scenes));

export const getScene = (spellId: string): SpellScene | undefined =>
  Object.hasOwn(SCENES, spellId) ? SCENES[spellId] : undefined;
