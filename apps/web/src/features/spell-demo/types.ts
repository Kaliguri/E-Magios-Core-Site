import type { Pt, Stage } from './stage';

export interface SpellScene {
  /** Main colour of the spell: light, areas, labels. Must be #rrggbb. */
  color: string;
  /** Cells along one side of the board: 8 at least, up to 64. */
  board: number;
  /** Point of the board in the middle of the picture; the board centre is 0, 0. */
  focus: Pt;
  /** 1 fits about 10 cells of the diagonal, larger is closer. */
  zoom: number;
  /** Camera moves after the opening shot: starts at `at`, settles in 0.9 s. */
  camera?: { at: number; focus: Pt; zoom: number }[];
  /** The scene has its own version for a critical success. */
  crit?: boolean;
  /** The rules describe no critical success, so the scene has one version. */
  single?: boolean;
  /** Seconds before the cast; 1.7 unless the scene has its own opening. */
  lead?: number;
  /** Seconds after the cast. */
  length: number;
  /** Id of another spell whose dice the scene also shows ("{b1}"). */
  borrows?: string;
  /** Words under the damage dice; taken from the spell's damage type by default. */
  damage?: string;
  /** Frame (relative to the cast) shown when autoplay is off. */
  poster: number;
  /** Camera shakes, relative to the cast; `power` is in canvas units. */
  shakes?: { at: number; power: number }[];
  /** Draws the frame; `t` is relative to the cast. Must not keep state between calls. */
  draw: (k: Stage, t: number) => void;
}

/** What the renderer needs from the compendium entry. */
export interface SpellInfo {
  name: string;
  actions?: number;
  resources?: string;
  /** "Реакция" replaces the action sign with the sign of a reaction. */
  actionType?: string;
  description?: string;
  damageType?: string | string[];
}
