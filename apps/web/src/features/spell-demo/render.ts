import { critDice, critDoubles, doubleDice, extractDice } from './dice';
import { Stage, type LabelMode, type Pt } from './stage';
import { clamp01, hash, lerp, seg } from './timing';
import type { SpellInfo, SpellScene } from './types';

export const sceneLead = (scene: SpellScene) => scene.lead ?? 1.7;
export const sceneDuration = (scene: SpellScene) => sceneLead(scene) + scene.length;

/** Will spent on the cast, parsed from the compendium value "Воля (1)"; optional spending is ignored. */
export function willCost(resources?: string): number {
  return Number(resources?.match(/^Воля\s*\((\d+)\)/i)?.[1] ?? 0);
}

const DAMAGE_WORDS: Record<string, string> = {
  Огонь: 'урон огнём',
  Яд: 'урон ядом',
  Молния: 'урон молнией',
  Ментальный: 'ментальный урон',
  Дробящий: 'дробящий урон',
  Режущий: 'режущий урон',
  Колющий: 'колющий урон',
};

export function damageWords(type?: string | string[]): string {
  const first = Array.isArray(type) ? type[0] : type;
  return (first && DAMAGE_WORDS[first]) || 'урон';
}

function cameraAt(scene: SpellScene, t: number): { focus: Pt; zoom: number } {
  let { focus, zoom } = scene;
  for (const key of scene.camera ?? []) {
    const u = seg(t, key.at, key.at + 0.9);
    focus = [lerp(focus[0], key.focus[0], u), lerp(focus[1], key.focus[1], u)];
    zoom = lerp(zoom, key.zoom, u);
  }
  return { focus, zoom };
}

export interface RenderOptions {
  /** Spell whose dice the scene borrows. */
  borrowed?: SpellInfo;
  crit?: boolean;
  labels?: LabelMode;
  /** The name plate is not needed where the page already has a heading. */
  title?: boolean;
}

/**
 * Renders one frame of a spell scene. Pure in `time`: the same time always gives
 * the same picture, which is what makes scrubbing (and later video export) possible.
 */
export function renderScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  scene: SpellScene,
  spell: SpellInfo,
  time: number,
  { borrowed, crit = false, labels = 'feed', title = true }: RenderOptions = {},
) {
  const t = time - sceneLead(scene);
  const own = extractDice(spell.description);
  ctx.save();
  const stage = new Stage(ctx, {
    width,
    time: t,
    board: scene.board,
    ...cameraAt(scene, t),
    maxZoom: Math.max(scene.zoom, ...(scene.camera ?? []).map((key) => key.zoom)),
    crit,
    labels,
    color: scene.color,
    damage: scene.damage ?? damageWords(spell.damageType),
    dice: {
      own: crit && critDoubles(spell.description) ? own.map(doubleDice) : own,
      borrowed: extractDice(borrowed?.description),
      crit: critDice(spell.description),
    },
  });
  for (const { at, power } of scene.shakes ?? []) {
    if (t < at || t > at + 0.4) continue;
    const amp = power * (1 - (t - at) / 0.4);
    const frame = Math.floor(t * 30);
    ctx.translate((hash(frame, 1) - 0.5) * 2 * amp, (hash(frame, 2) - 0.5) * 2 * amp);
  }
  scene.draw(stage, t);
  stage.flush();
  if (title)
    stage.title(
      spell.name,
      spell.actions ?? 0,
      willCost(spell.resources),
      spell.actionType === 'Реакция',
    );
  stage.hud();

  // Loop seam: dip to the background instead of a hard cut.
  const edge = Math.min(time, sceneDuration(scene) - time);
  const seam = 1 - clamp01(edge / 0.25);
  if (seam > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = seam;
    ctx.fillStyle = '#15120f';
    ctx.fillRect(0, 0, width, width);
  }
  ctx.restore();
}
