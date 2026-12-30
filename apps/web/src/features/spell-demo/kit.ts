import { clamp01, easeOut, hash, lerp, phase, seg } from './timing';

/** The field is 16x9 cells and all coordinates are in cells. */
export const COLS = 16;
export const ROWS = 9;

/**
 * Rulebook distances are abstract categories, not numbers. These are the cell
 * counts the demos use to draw them, kept in the same order of magnitude.
 */
export const DISTANCE = { near: 1, small: 3, medium: 8 };

export const PALETTE = {
  bgInner: '#2b2623',
  bgOuter: '#12100e',
  ink: '#f5f4f2',
  dark: '#171310',
  caster: '#f5a524',
  ally: '#8fbf8a',
  enemy: '#ef6f5e',
  automaton: '#97a3ad',
  will: '#6fb7ff',
};

const FONT = '"Unbounded Variable", system-ui, sans-serif';

export type Point = [number, number];
export type ActorKind = 'caster' | 'ally' | 'enemy' | 'automaton';

export interface ActorOptions {
  /** Times of hits received; drives the white flash and the recoil. */
  hits?: number[];
  /** Horizontal look direction: -1..1. */
  look?: number;
  mood?: 'normal' | 'hurt' | 'closed' | 'happy';
  color?: string;
  alpha?: number;
  tilt?: number;
}

interface BurstOptions {
  n?: number;
  speed?: number;
  life?: number;
  size?: number;
  gravity?: number;
  /** Direction in radians and spread; a full circle by default. */
  dir?: number;
  spread?: number;
  seed?: number;
}

const spriteCache = new Map<string, HTMLCanvasElement>();

/** Soft round glow, pre-rendered per colour: far cheaper than shadowBlur per particle. */
function glowSprite(color: string): HTMLCanvasElement {
  let sprite = spriteCache.get(color);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = 128;
    const ctx = sprite.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, color);
      g.addColorStop(0.35, `${color}80`);
      g.addColorStop(1, `${color}00`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    spriteCache.set(color, sprite);
  }
  return sprite;
}

/** Drawing vocabulary shared by all scenes. */
export class Kit {
  readonly ctx: CanvasRenderingContext2D;
  /** Device pixels per cell. */
  readonly px: number;
  /** Scene time relative to the cast. */
  readonly time: number;
  /** Left and right edges of the camera view, in cells; labels stay inside them. */
  readonly bounds: [number, number];

  constructor(
    ctx: CanvasRenderingContext2D,
    px: number,
    time: number,
    bounds: [number, number] = [0, COLS],
  ) {
    this.ctx = ctx;
    this.px = px;
    this.time = time;
    this.bounds = bounds;
  }

  /** Neon outline glow; shadowBlur ignores the transform, hence the px factor. */
  neon(color: string, blur = 0.25) {
    this.ctx.shadowColor = color;
    this.ctx.shadowBlur = blur * this.px;
  }

  /** Runs drawing code and undoes its alpha, blend and transform changes afterwards. */
  scoped(alpha: number, fn: (ctx: CanvasRenderingContext2D) => void, add = false) {
    if (alpha <= 0) return;
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, alpha);
    if (add) ctx.globalCompositeOperation = 'lighter';
    fn(ctx);
    ctx.restore();
  }

  fillScreen(color: string, alpha: number) {
    this.scoped(alpha, (ctx) => {
      ctx.fillStyle = color;
      ctx.fillRect(-1, -1, COLS + 2, ROWS + 2);
    });
  }

  background() {
    const { ctx } = this;
    const g = ctx.createRadialGradient(COLS / 2, ROWS / 2, 0.5, COLS / 2, ROWS / 2, 9.5);
    g.addColorStop(0, PALETTE.bgInner);
    g.addColorStop(1, PALETTE.bgOuter);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, COLS + 2, ROWS + 2);
  }

  grid() {
    const { ctx } = this;
    this.scoped(0.075, () => {
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 0.02;
      ctx.beginPath();
      for (let x = 0; x <= COLS; x++) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, ROWS);
      }
      for (let y = 0; y <= ROWS; y++) {
        ctx.moveTo(0, y);
        ctx.lineTo(COLS, y);
      }
      ctx.stroke();
    });
  }

  glow(x: number, y: number, r: number, color: string, alpha = 1) {
    if (r <= 0) return;
    this.scoped(alpha, (ctx) => ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2), true);
  }

  /** Glowing ball with a hot centre. */
  orb(x: number, y: number, r: number, color: string, alpha = 1) {
    if (r <= 0) return;
    this.glow(x, y, r * 3.2, color, alpha * 0.8);
    this.scoped(alpha, (ctx) => {
      this.neon(color, 0.3);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffffc0';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.5, 0, 7);
      ctx.fill();
    });
  }

  /** Fading tail behind a moving point; `path` maps time to a position. */
  trail(path: (t: number) => Point, t: number, from: number, r: number, color: string, len = 0.4) {
    const n = 22;
    for (let j = 1; j <= n; j++) {
      const past = t - (j / n) * len;
      if (past < from) break;
      const [x, y] = path(past);
      const u = 1 - j / n;
      this.scoped(u * 0.5, (ctx) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r * (0.25 + u * 0.75), 0, 7);
        ctx.fill();
      });
    }
  }

  /** Square sparks flying out of a point; `age` is seconds since the burst. */
  burst(age: number, x: number, y: number, color: string, options: BurstOptions = {}) {
    const {
      n = 24,
      speed = 3,
      life = 0.7,
      size = 0.09,
      gravity = 0,
      dir = 0,
      spread = Math.PI * 2,
      seed = 1,
    } = options;
    if (age < 0 || age > life) return;
    this.scoped(1, (ctx) => {
      ctx.fillStyle = color;
      for (let j = 0; j < n; j++) {
        const own = life * (0.5 + hash(seed, j) * 0.5);
        if (age > own) continue;
        const a = dir + (hash(seed + 7, j) - 0.5) * spread;
        const d = speed * (0.25 + hash(seed + 13, j) * 0.75) * easeOut(age / own) * own;
        const s = size * (1 - (age / own) * 0.6);
        ctx.globalAlpha = 1 - age / own;
        ctx.fillRect(
          x + Math.cos(a) * d - s / 2,
          y + Math.sin(a) * d + gravity * age * age - s / 2,
          s,
          s,
        );
      }
    });
  }

  /** Sparks floating up inside a circle for as long as `alpha` is above zero. */
  embers(x: number, y: number, r: number, color: string, alpha: number, n = 20, round = false) {
    this.scoped(alpha, (ctx) => {
      const base = ctx.globalAlpha;
      ctx.fillStyle = color;
      for (let j = 0; j < n; j++) {
        const u = phase(this.time * (0.5 + hash(21, j) * 0.5) + hash(22, j));
        const a = hash(23, j) * Math.PI * 2;
        const d = Math.sqrt(hash(24, j)) * r;
        const px = x + Math.cos(a) * d + Math.sin(this.time * 3 + j) * 0.06;
        const py = y + Math.sin(a) * d + 0.3 - u * 0.9;
        const s = 0.05 + hash(25, j) * 0.05;
        ctx.globalAlpha = base * Math.sin(Math.PI * u);
        ctx.beginPath();
        if (round) ctx.arc(px, py, s, 0, 7);
        else ctx.rect(px - s / 2, py - s / 2, s, s);
        ctx.fill();
      }
    });
  }

  ring(age: number, x: number, y: number, r: number, color: string, life = 0.6, width = 0.12) {
    if (age < 0 || age > life) return;
    const u = age / life;
    this.scoped(1 - u, (ctx) => {
      this.neon(color);
      ctx.strokeStyle = color;
      ctx.lineWidth = width * (1 - u * 0.6);
      ctx.beginPath();
      ctx.arc(x, y, r * easeOut(u), 0, 7);
      ctx.stroke();
    });
  }

  /** Highlights cells whose centre lies within `r` of the point; `grow` 0..1 spreads them out. */
  cells(x: number, y: number, r: number, color: string, alpha: number, grow = 1) {
    this.scoped(alpha, (ctx) => {
      const base = ctx.globalAlpha;
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.lineWidth = 0.025;
      for (let cx = 0; cx < COLS; cx++) {
        for (let cy = 0; cy < ROWS; cy++) {
          const d = Math.hypot(cx + 0.5 - x, cy + 0.5 - y);
          // The slack makes a radius of 1 include the diagonal neighbours.
          if (d > r + 0.45) continue;
          const own = clamp01((grow * (r + 1.7) - d) / 1.2);
          if (own <= 0) continue;
          const pad = 0.06 + (1 - own) * 0.3;
          ctx.beginPath();
          ctx.roundRect(cx + pad, cy + pad, 1 - pad * 2, 1 - pad * 2, 0.1);
          ctx.globalAlpha = base * own * 0.16;
          ctx.fill();
          ctx.globalAlpha = base * own * 0.4;
          ctx.stroke();
        }
      }
    });
  }

  /** Highlights the cells of a rectangle; `col` and `row` are its top-left cell. */
  strip(col: number, row: number, w: number, h: number, color: string, alpha: number, grow = 1) {
    this.scoped(alpha, (ctx) => {
      const base = ctx.globalAlpha;
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.lineWidth = 0.025;
      for (let cx = 0; cx < w; cx++) {
        const own = clamp01(grow * w - cx);
        for (let cy = 0; cy < h && own > 0; cy++) {
          ctx.beginPath();
          ctx.roundRect(col + cx + 0.06, row + cy + 0.06, 0.88, 0.88, 0.1);
          ctx.globalAlpha = base * own * 0.16;
          ctx.fill();
          ctx.globalAlpha = base * own * 0.4;
          ctx.stroke();
        }
      }
    });
  }

  text(
    x: number,
    y: number,
    text: string,
    size: number,
    color: string,
    options: { alpha?: number; outline?: string; maxWidth?: number } = {},
  ) {
    const { alpha = 1, outline, maxWidth } = options;
    this.scoped(alpha, (ctx) => {
      // Fonts below 1px render badly, so text is laid out at 100 units per cell.
      ctx.translate(x, y);
      ctx.scale(0.01, 0.01);
      ctx.font = `800 ${Math.round(size * 100)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const width = ctx.measureText(text).width;
      if (maxWidth && width > maxWidth * 100) {
        const fit = (maxWidth * 100) / width;
        ctx.scale(fit, fit);
      }
      if (outline) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = size * 22;
        ctx.strokeStyle = outline;
        ctx.strokeText(text, 0, 0);
      }
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
    });
  }

  private textWidth(text: string, size: number) {
    const { ctx } = this;
    ctx.save();
    ctx.font = `800 ${Math.round(size * 100)}px ${FONT}`;
    const width = ctx.measureText(text).width / 100;
    ctx.restore();
    return width;
  }

  /** Keeps a box of width `w` centred at `x` inside the camera view. */
  private fitX(x: number, w: number) {
    const [left, right] = this.bounds;
    return Math.max(left + w / 2 + 0.15, Math.min(right - w / 2 - 0.15, x));
  }

  /** Text popping out of a target: damage dice, healing, a miss. */
  pop(age: number, x: number, y: number, text: string, color: string, size = 0.6) {
    const life = 1.5;
    if (age < 0 || age > life) return;
    const grow = age < 0.14 ? lerp(0.4, 1.25, age / 0.14) : lerp(1.25, 1, seg(age, 0.14, 0.28));
    this.text(x, y - 0.75 - easeOut(age / life) * 0.55, text, size * grow, color, {
      alpha: clamp01((life - age) / 0.35),
      outline: PALETTE.dark,
    });
  }

  /** Badge with a condition or a rule term. */
  status(x: number, y: number, text: string, color: string, alpha: number) {
    if (alpha <= 0) return;
    const size = 0.27;
    const w = this.textWidth(text, size) + 0.44;
    const cx = this.fitX(x, w);
    this.scoped(alpha, (ctx) => {
      ctx.fillStyle = `${PALETTE.dark}e6`;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.035;
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, y - 0.27, w, 0.54, 0.27);
      ctx.fill();
      ctx.stroke();
      this.text(cx, y + 0.02, text, size, color);
    });
  }

  /** Speech bubble above a character. */
  bubble(x: number, y: number, text: string, color: string, alpha: number) {
    if (alpha <= 0) return;
    const size = 0.32;
    const w = this.textWidth(text, size) + 0.6;
    const cx = this.fitX(x, w);
    const cy = y - 1.05 + (1 - alpha) * 0.2;
    this.scoped(alpha, (ctx) => {
      ctx.fillStyle = PALETTE.ink;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.05;
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - 0.33, w, 0.66, 0.28);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 0.13, cy + 0.31);
      ctx.lineTo(x, cy + 0.53);
      ctx.lineTo(x + 0.13, cy + 0.31);
      ctx.fill();
      this.text(cx, cy + 0.02, text, size, PALETTE.dark);
    });
  }

  /** Dimension line with a caption: which distance category is in play. */
  measure(x0: number, x1: number, y: number, text: string, color: string, alpha: number) {
    if (alpha <= 0) return;
    this.scoped(alpha, (ctx) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.045;
      ctx.beginPath();
      ctx.moveTo(x0, y - 0.16);
      ctx.lineTo(x0, y + 0.16);
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.moveTo(x1, y - 0.16);
      ctx.lineTo(x1, y + 0.16);
      ctx.stroke();
      const cx = this.fitX((x0 + x1) / 2, this.textWidth(text, 0.3));
      this.text(cx, y + 0.42, text, 0.3, color, { outline: PALETTE.dark });
    });
  }

  /** Row of round markers, `filled` of them lit. */
  pips(x: number, y: number, total: number, filled: number, color: string, alpha = 1) {
    this.scoped(alpha, (ctx) => {
      const base = ctx.globalAlpha;
      ctx.fillStyle = color;
      for (let j = 0; j < total; j++) {
        const px = x + (j - (total - 1) / 2) * 0.27;
        ctx.globalAlpha = base * (j < filled ? 1 : 0.22);
        ctx.beginPath();
        ctx.arc(px, y, 0.095, 0, 7);
        ctx.fill();
      }
    });
  }

  lightning(a: Point, b: Point, color: string, alpha: number, seed: number, width = 0.09) {
    if (alpha <= 0) return;
    // The bolt re-forks about 18 times per second.
    const fork = Math.floor(this.time * 18) + seed * 31;
    const n = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2.6));
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
    const points: Point[] = [];
    for (let j = 0; j <= n; j++) {
      const off = j === 0 || j === n ? 0 : (hash(fork, j) - 0.5) * 0.6;
      points.push([
        lerp(a[0], b[0], j / n) + Math.cos(angle) * off,
        lerp(a[1], b[1], j / n) + Math.sin(angle) * off,
      ]);
    }
    this.scoped(alpha, (ctx) => {
      ctx.lineJoin = ctx.lineCap = 'round';
      this.neon(color, 0.4);
      for (const [stroke, w] of [
        [color, width],
        ['#ffffff', width * 0.4],
      ] as const) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = w;
        ctx.beginPath();
        points.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
    });
  }

  /** Simple sword held at (x, y) and pointing along `angle`. */
  blade(x: number, y: number, angle: number, alpha = 1) {
    this.scoped(alpha, (ctx) => {
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.lineCap = 'round';
      this.neon(PALETTE.ink, 0.15);
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 0.09;
      ctx.beginPath();
      ctx.moveTo(0.12, 0);
      ctx.lineTo(0.8, 0);
      ctx.moveTo(0.14, -0.14);
      ctx.lineTo(0.14, 0.14);
      ctx.stroke();
    });
  }

  /** Characters differ by shape as well as colour: caster round, ally square, enemy diamond, automaton octagonal. */
  actor(kind: ActorKind, x: number, y: number, options: ActorOptions = {}) {
    const {
      hits = [],
      look = kind === 'enemy' ? -1 : 1,
      mood = 'normal',
      color = PALETTE[kind],
      alpha = 1,
      tilt = 0,
    } = options;
    const time = this.time;
    let flash = 0;
    let shift = 0;
    for (const at of hits) {
      const age = time - at;
      if (age < 0 || age > 0.6) continue;
      flash = Math.max(flash, 1 - age / 0.35);
      shift += Math.sin(age * 45) * 0.12 * (1 - age / 0.6);
    }
    const bob = Math.sin(time * 2.6 + x * 1.7 + y) * 0.035;
    const wince = flash > 0 || mood === 'hurt';

    this.scoped(alpha, (ctx) => {
      ctx.translate(x + shift, y);
      this.scoped(0.35, () => {
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.ellipse(0, 0.44, 0.33, 0.1, 0, 0, 7);
        ctx.fill();
      });
      ctx.translate(0, bob);
      ctx.rotate(tilt);

      this.scoped(1, () => {
        this.neon(color, 0.32);
        ctx.fillStyle = color;
        ctx.beginPath();
        if (kind === 'caster') {
          ctx.arc(0, 0, 0.36, 0, 7);
        } else if (kind === 'ally') {
          ctx.roundRect(-0.33, -0.33, 0.66, 0.66, 0.14);
        } else if (kind === 'automaton') {
          for (let j = 0; j < 8; j++) {
            const a = ((j + 0.5) / 8) * Math.PI * 2;
            ctx.lineTo(Math.cos(a) * 0.4, Math.sin(a) * 0.4);
          }
          ctx.closePath();
        } else {
          ctx.rotate(Math.PI / 4);
          ctx.roundRect(-0.31, -0.31, 0.62, 0.62, 0.09);
        }
        ctx.fill();
        if (flash > 0) {
          ctx.globalAlpha *= flash;
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
      });

      if (kind === 'automaton') {
        ctx.fillStyle = PALETTE.dark;
        ctx.beginPath();
        ctx.roundRect(-0.27, -0.14, 0.54, 0.24, 0.08);
        ctx.fill();
      }
      ctx.fillStyle = ctx.strokeStyle = kind === 'automaton' ? '#7fdcff' : PALETTE.dark;
      ctx.lineWidth = 0.05;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const ex = side * 0.12 + look * 0.07;
        ctx.beginPath();
        if (wince) {
          ctx.moveTo(ex + side * 0.05, -0.09);
          ctx.lineTo(ex - side * 0.04, -0.03);
          ctx.lineTo(ex + side * 0.05, 0.03);
          ctx.stroke();
        } else if (mood === 'closed') {
          ctx.moveTo(ex - 0.05, -0.02);
          ctx.lineTo(ex + 0.05, -0.02);
          ctx.stroke();
        } else if (mood === 'happy') {
          ctx.arc(ex, 0, 0.055, Math.PI, 0);
          ctx.stroke();
        } else {
          ctx.ellipse(ex, -0.03, 0.045, 0.075, 0, 0, 7);
          ctx.fill();
        }
      }
    });
  }
}
