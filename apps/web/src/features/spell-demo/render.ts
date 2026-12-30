import { COLS, Kit, PALETTE, ROWS, type Point } from './kit';
import { clamp01, easeIn, easeOut, hash, lerp, phase, seg, windowed } from './timing';
import type { SpellInfo, SpellScene } from './types';

export const sceneDuration = (scene: SpellScene) => scene.lead + scene.length;

/** Will spent on the cast, parsed from the compendium value "Воля (1)"; optional spending is ignored. */
export function willCost(resources?: string): number {
  return Number(resources?.match(/^Воля\s*\((\d+)\)/i)?.[1] ?? 0);
}

/** Action and Will pips light up above the caster while the spell charges. */
function drawCost(k: Kit, scene: SpellScene, spell: SpellInfo, t: number) {
  const [x, y] = scene.caster;
  const alpha = windowed(t, -1.15, 0.25, 0.2);
  if (scene.reaction) {
    k.status(x, y + 0.85, 'Реакция', scene.color, alpha);
    return;
  }
  const will = willCost(spell.resources);
  const total = (spell.actions ?? 0) + will;
  for (let j = 0; j < total; j++) {
    const lit = seg(t, -1.05 + j * 0.2, -0.9 + j * 0.2);
    const isWill = j >= total - will;
    const color = isWill ? PALETTE.will : PALETTE.ink;
    const px = x + (j - (total - 1) / 2) * 0.36;
    k.scoped(alpha * (0.25 + lit * 0.75), (ctx) => {
      ctx.translate(px, y - 0.78);
      if (!isWill) ctx.rotate(Math.PI / 4);
      ctx.fillStyle = color;
      ctx.beginPath();
      if (isWill) ctx.arc(0, 0, 0.13, 0, 7);
      else ctx.roundRect(-0.1, -0.1, 0.2, 0.2, 0.03);
      ctx.fill();
    });
    k.glow(px, y - 0.78, 0.3, color, alpha * lit * 0.6);
  }
}

/** Sparks gathering into the caster before the release. */
function drawCharge(k: Kit, scene: SpellScene, t: number) {
  const power = seg(t, -1.1, 0, easeIn) * (1 - seg(t, 0, 0.25));
  if (power <= 0) return;
  const [x, y] = scene.caster;
  k.glow(x, y, 0.8 + power * 0.9, scene.color, power * 0.8);
  k.scoped(1, (ctx) => {
    ctx.fillStyle = scene.color;
    for (let j = 0; j < 26; j++) {
      const u = phase(k.time * 1.4 + hash(3, j));
      const a = hash(5, j) * 7 + u * 1.6;
      const d = (1 - u) * 1.7 + 0.3;
      ctx.globalAlpha = power * u;
      ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.07, 0.07);
    }
  });
}

/** Anime-style name card with speed lines, right before the release. */
function drawBanner(k: Kit, scene: SpellScene, spell: SpellInfo, t: number, focus: Point) {
  const from = -1.1;
  const to = -0.05;
  if (t < from || t > to) return;
  const [cx, cy] = focus;
  const alpha = windowed(t, from, to, 0.15);
  k.scoped(alpha * 0.4, (ctx) => {
    const flicker = Math.floor(t * 15);
    ctx.strokeStyle = scene.color;
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    for (let j = 0; j < 46; j++) {
      const a = hash(flicker, j) * Math.PI * 2;
      const d = 1.7 + hash(flicker + 9, j) * 2;
      ctx.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
      ctx.lineTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
    }
    ctx.stroke();
  });

  const enter = (1 - easeOut(clamp01((t - from) / 0.25))) * COLS;
  const leave = easeIn(clamp01((t - (to - 0.18)) / 0.18)) * -COLS;
  k.scoped(1, (ctx) => {
    ctx.translate(COLS / 2 + enter + leave, 1.7);
    ctx.transform(1, 0, -0.22, 1, 0, 0);
    // "Жнец МК1 — Приказ: Убить": the part before the dash becomes a small line above.
    const [title, ...rest] = spell.name.split(' — ').reverse();
    const style = { outline: PALETTE.dark, maxWidth: COLS * 0.88 };
    if (rest.length) {
      const parent = rest.reverse().join(' — ');
      k.text(0.2, -0.85, parent.toLocaleUpperCase('ru'), 0.42, PALETTE.ink, style);
    }
    k.text(0, 0, title.toLocaleUpperCase('ru'), 1.05, scene.color, style);
  });
}

/** Camera framing at the given moment. */
function cameraAt(scene: SpellScene, t: number) {
  let view = { x: COLS / 2, y: ROWS / 2, zoom: 1 };
  scene.camera?.forEach((key, j) => {
    const u = j === 0 ? 1 : seg(t, key.at, key.at + 0.8);
    view = {
      x: lerp(view.x, key.x, u),
      y: lerp(view.y, key.y, u),
      zoom: lerp(view.zoom, key.zoom, u),
    };
  });
  return view;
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
) {
  const px = width / COLS;
  const t = time - scene.lead;
  const view = cameraAt(scene, t);
  const half = COLS / 2 / view.zoom;
  const k = new Kit(ctx, px * view.zoom, t, [view.x - half, view.x + half]);
  const [x, y] = scene.caster;

  ctx.save();
  ctx.setTransform(px, 0, 0, px, 0, 0);

  let amp = 0;
  for (const { at, power } of scene.shakes ?? []) {
    if (t >= at && t < at + 0.5) amp = Math.max(amp, power * (1 - (t - at) / 0.5));
  }
  const frame = Math.floor(t * 60);
  ctx.translate((hash(frame, 1) - 0.5) * amp, (hash(frame, 2) - 0.5) * amp);

  k.background();

  ctx.save();
  ctx.translate(COLS / 2, ROWS / 2);
  ctx.scale(view.zoom, view.zoom);
  ctx.translate(-view.x, -view.y);
  k.grid();

  if (scene.range) {
    const { cells, label } = scene.range;
    const base = -scene.lead + 0.15;
    const grow = seg(t, base, base + 0.6, easeOut);
    k.cells(x, y, cells, PALETTE.caster, windowed(t, base, 0.35, 0.3) * 0.85, grow);
    k.measure(
      x,
      x + cells * grow,
      Math.min(ROWS - 0.8, y + 1.1),
      label,
      PALETTE.caster,
      windowed(t, base, -1.05, 0.2),
    );
  }

  // The field dims under the name card, the characters stay bright.
  k.fillScreen('#000000', windowed(t, -1.1, -0.05, 0.15) * 0.5);
  drawCharge(k, scene, t);
  scene.draw(k, t);
  drawCost(k, scene, spell, t);
  ctx.restore();

  // The name card lives in screen space, its speed lines start at the caster.
  drawBanner(k, scene, spell, t, [
    COLS / 2 + (x - view.x) * view.zoom,
    ROWS / 2 + (y - view.y) * view.zoom,
  ]);

  // Loop seam: dip to the background colour instead of a hard cut.
  k.fillScreen(PALETTE.bgOuter, 1 - windowed(time, 0, sceneDuration(scene), 0.3));
  ctx.restore();
}
