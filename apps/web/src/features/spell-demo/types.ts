import type { Kit } from './kit';

export interface SceneStep {
  /** Seconds relative to the cast moment (negative = before the cast). */
  at: number;
  text: string;
}

/** The camera starts moving to this framing at `at` and settles in 0.8 s. */
export interface CameraKey {
  at: number;
  /** Centre of the view, in cells. */
  x: number;
  y: number;
  /** 1 shows the whole field. */
  zoom: number;
}

export interface SpellScene {
  /** Main colour of the spell: banner, charge, highlights. Must be #rrggbb. */
  color: string;
  /** Seconds before the cast: range display, then the name banner. */
  lead: number;
  /** Seconds after the cast. */
  length: number;
  /** Caster position in cells. */
  caster: [number, number];
  /** Reach shown before the cast, in cells. */
  range?: { cells: number; label: string };
  /** Shown as a reaction instead of action pips. */
  reaction?: boolean;
  /** Frame (relative to the cast) shown when autoplay is off. */
  poster: number;
  /** Camera path, ordered by time; the first key is the opening shot. Whole field by default. */
  camera?: CameraKey[];
  /** Camera shakes, relative to the cast; `power` is in cells. */
  shakes?: { at: number; power: number }[];
  steps: SceneStep[];
  /** Draws the frame; `t` is relative to the cast. Must not keep state between calls. */
  draw: (k: Kit, t: number) => void;
}

/** What the renderer needs from the compendium entry. */
export interface SpellInfo {
  name: string;
  actions?: number;
  resources?: string;
}
