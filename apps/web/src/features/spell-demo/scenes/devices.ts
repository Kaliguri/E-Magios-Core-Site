import type { SpellScene } from '../types';
import { armsScenes } from './arms';
import { automatonScenes } from './automatons';
import { wornScenes } from './worn';

/** School of magic devices. */
export const devicesScenes: Record<string, () => SpellScene> = {
  ...automatonScenes,
  ...wornScenes,
  ...armsScenes,
};
