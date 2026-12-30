import { GLYPH_HEIGHT, signGlyph, type SignKind } from '@/shared/glyphs/paths';
import { fillDice, NO_DICE, type DiceSource } from './dice';
import { clamp01, easeOut, lerp, seg } from './timing';

/** Isometric stage: a board of stone pillars, plain cubes, and light that belongs to magic. */

export type Pt = [number, number];
export type P3 = [number, number, number];

/** Rulebook distance categories in cells; areas use the lower bound of their category. */
export const REACH = { near: 1, small: 3, medium: 8, smallArea: 2, mediumArea: 4 };

/**
 * The rulebook gives distances in feet (near 5-10, small 10-30, medium 30-90);
 * a cell is five feet. Areas are drawn smaller than their full radius, which
 * equals the whole distance of the category.
 */
export const CELLS = { near: 2, small: 6, medium: 18, smallArea: 4, mediumArea: 8, largeArea: 12 };

export const TEAM = {
  mage: '#f0a63a',
  pal: '#7fbf78',
  foe: '#e2604f',
  machine: '#93a3b0',
  will: '#6aa9ee',
  ink: '#f5f4f2',
  dark: '#171310',
};

const BACK = '#15120f';
const PLATE = '#2b2622';
const TILE = ['#454049', '#4e4852'];
const DEPTH = 1.7;
/** Inner tiles show their side only within the gap, so a redrawn tile never covers a neighbour. */
const SEAM = 0.045;
const S = 0.8;
const FONT = '"Onest Variable", Onest, system-ui, sans-serif';

const channels = (color: string) =>
  [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)) as [number, number, number];
const toHex = (parts: number[]) =>
  `#${parts.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

export function mix(a: string, b: string, u: number): string {
  const k = clamp01(u);
  const to = channels(b);
  return toHex(channels(a).map((v, j) => lerp(v, to[j], k)));
}
/** Towards black (negative amount) or white (positive). */
export const shade = (color: string, amount: number) =>
  mix(color, amount < 0 ? '#000000' : '#ffffff', Math.abs(amount));
export const fade = (color: string, alpha: number) =>
  color +
  Math.round(clamp01(alpha) * 255)
    .toString(16)
    .padStart(2, '0');

interface Lamp {
  at: P3;
  color: string;
  power: number;
}

export interface CubeOptions {
  /** Moments of hits: white flash and recoil. */
  hits?: number[];
  z?: number;
  alpha?: number;
  /** Colour poured over the cube, 0..1. */
  tint?: [string, number];
  /** 1 is a normal cube, less is flattened (knocked down). */
  height?: number;
  size?: number;
  /** Sideways shift on screen, for trembling. */
  dx?: number;
  hp?: number;
  /** Empty string hides the caption. */
  name?: string;
}

interface Caption {
  x: number;
  y: number;
  z: number;
  name: string;
  color: string;
  alpha: number;
  hp?: number;
}

/** Label waiting for a free place on screen; (x, y) is its centre in canvas units. */
interface Plate {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Direction in which it looks for room: -1 up, 1 down. */
  way: -1 | 1;
  alpha: number;
  scale?: number;
  draw: () => void;
}

export interface Frame {
  width: number;
  /** Seconds relative to the cast. */
  time: number;
  /** Cells along one side of the board. */
  board: number;
  focus: Pt;
  zoom: number;
  color: string;
  /** Words for the damage plate, e.g. "урон огнём". */
  damage: string;
  dice?: DiceSource;
  /** Critical success: scenes show their stronger version. */
  crit?: boolean;
  /** Where results are written: a list in the corner or one plate per group of targets. */
  labels?: LabelMode;
  /** Closest zoom of the scene, the board texture is painted for it. */
  maxZoom?: number;
}

export type LabelMode = 'feed' | 'group';
export type Icon =
  | 'hit'
  | 'flame'
  | 'lock'
  | 'shield'
  | 'heart'
  | 'stone'
  | 'wave'
  | 'speed'
  | 'gear'
  | 'off'
  | 'hidden'
  | 'eye'
  | 'bolt'
  | 'voice';

export interface Turn {
  at: number;
  label: string;
  /** Actions paid on this turn. */
  actions: number;
}

interface Note {
  at: number;
  until: number;
  icon: Icon;
  value: string;
  text: string;
  color: string;
}

/** Part of the board raised by a spell: stone walls, a wave. */
export interface Column {
  h: number;
  color: string;
  alpha?: number;
}

/** Painted resting boards by framing; a handful is enough for one screen of demos. */
const boards = new Map<string, HTMLCanvasElement>();

export class Stage {
  readonly t: number;
  readonly color: string;
  private readonly unit: number;
  private readonly half: number;
  private readonly dice: DiceSource;
  private readonly kind: string;
  private readonly view: { x: number; y: number; w: number; h: number };
  private queue: { depth: number; run: () => void }[] = [];
  private lamps: Lamp[] = [];
  private captions: Caption[] = [];
  private covers: { x: number; y: number; alpha: number }[] = [];
  private plates: Plate[] = [];
  private notes: Note[] = [];
  private turns: Turn[] = [];
  /** Top of the row of turns: right under the name plate. */
  private turnsAt = 1.42;
  /** Right end of the name plate with its cost; 0 when the plate is hidden. */
  private titleEnd = 0;
  /** Text keeps its size on screen whatever the camera does. */
  private readonly ui: number;
  private readonly texture: number;
  private readonly labels: LabelMode;
  readonly crit: boolean;

  /** Height of a tile: explosions make the board jump. */
  lift: (x: number, y: number) => number = () => 0;
  /** Tiles raised into walls and waves; they stay exactly on the grid. */
  column: (x: number, y: number) => Column | null = () => null;
  /** When set, captions are shown once per role and leave at this moment. */
  introUntil: number | null = null;
  /** Colour poured over a tile: heat, frost, a curse. */
  tint: (x: number, y: number) => [string, number] | null = () => null;

  constructor(
    readonly ctx: CanvasRenderingContext2D,
    frame: Frame,
  ) {
    this.t = frame.time;
    this.color = frame.color;
    this.kind = frame.damage;
    this.dice = frame.dice ?? NO_DICE;
    this.half = frame.board / 2;
    this.unit = frame.width / 16;
    const px = this.unit;
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = BACK;
    ctx.fillRect(0, 0, 16, 9);
    const [fx, fy] = this.p(...frame.focus);
    ctx.translate(8, 5);
    ctx.scale(frame.zoom, frame.zoom);
    ctx.translate(-fx, -fy);
    this.ui = 1 / frame.zoom;
    this.texture = px * (frame.maxZoom ?? frame.zoom);
    this.labels = frame.labels ?? 'feed';
    this.crit = frame.crit ?? false;
    const w = 8 / frame.zoom;
    this.view = { x: fx, y: fy, w, h: 5 / frame.zoom };
  }

  /** Board coordinates (the centre is 0, 0) to canvas units. */
  p(x: number, y: number, z = 0): Pt {
    return [(x - y) * S, ((x + y) * S) / 2 - z * S];
  }

  add(depth: number, run: () => void) {
    this.queue.push({ depth, run });
  }

  lamp(x: number, y: number, z: number, color: string, power: number) {
    if (power > 0.02) this.lamps.push({ at: [x, y, z], color, power });
  }

  lit(color: string, x: number, y: number, z: number, gain = 1): string {
    let out = color;
    for (const { at, color: tone, power } of this.lamps) {
      const d2 = (at[0] - x) ** 2 + (at[1] - y) ** 2 + (at[2] - z) ** 2;
      const u = (power * gain) / (1 + d2 * 0.9);
      if (u > 0.02) out = mix(out, tone, Math.min(0.72, u));
    }
    return out;
  }

  poly(points: Pt[], color: string) {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const q of points) ctx.lineTo(...q);
    ctx.closePath();
    ctx.fill();
  }

  /** Paints the collected objects, far ones first. */
  flush() {
    this.tiles();
    this.layout();
    this.queue.sort((a, b) => a.depth - b.depth);
    for (const { run } of this.queue) {
      this.ctx.save();
      run();
      this.ctx.restore();
    }
    this.queue = [];
    this.plates = [];
    this.captions = [];
  }

  /**
   * Labels of neighbours step aside. Captions are placed first and only among
   * themselves, so they stay still when damage appears; damage goes around them.
   */
  private layout() {
    const roles = new Set<string>();
    const captions = this.captions
      .filter((c) => {
        if (this.introUntil === null) return true;
        const first = !roles.has(c.name);
        roles.add(c.name);
        c.alpha *= clamp01((this.introUntil - this.t) / 0.3);
        return first;
      })
      .map((c) => this.caption(c))
      .filter((c) => c.alpha > 0.01);
    for (const q of [...captions, ...this.plates]) {
      q.w *= this.ui;
      q.h *= this.ui;
    }
    const place = (list: Plate[], taken: Plate[]) => {
      list.sort((a, b) => (b.y - a.y) * -a.way || a.x - b.x);
      for (const plate of list) {
        for (let tries = 0; tries < 12; tries++) {
          const hit = taken.find(
            (q) =>
              Math.abs(q.x - plate.x) < (q.w + plate.w) / 2 + 0.06 * this.ui &&
              Math.abs(q.y - plate.y) < (q.h + plate.h) / 2 + 0.04 * this.ui,
          );
          if (!hit) break;
          plate.y = hit.y + plate.way * ((hit.h + plate.h) / 2 + 0.05 * this.ui);
        }
        taken.push(plate);
      }
    };
    const top: Plate[] = [];
    place(captions, top);
    place(
      this.plates.filter((q) => q.way < 0),
      top,
    );
    place(
      this.plates.filter((q) => q.way > 0),
      [],
    );
    for (const q of [...captions, ...this.plates]) {
      this.add(900 + q.y / 100 + (q.w > 0 && this.plates.includes(q) ? 100 : 0), () => {
        const { ctx } = this;
        ctx.globalAlpha = q.alpha;
        ctx.translate(q.x, q.y);
        const size = this.ui * (q.scale ?? 1);
        ctx.scale(size, size);
        q.draw();
      });
    }
  }

  /** Visits the tiles that fall into the frame; boards may be 64 cells wide. */
  private eachTile(visit: (x: number, y: number, deep: number) => void, all = false) {
    const n = this.half;
    const { x: vx, y: vy, w, h } = this.view;
    for (let x = -n; x < n; x++) {
      for (let y = -n; y < n; y++) {
        const deep = x === n - 1 || y === n - 1 ? DEPTH : SEAM;
        const [sx, sy] = this.p(x + 0.5, y + 0.5);
        const near = Math.abs(sx - vx) < w + 1 && Math.abs(sy - vy) < h + 2.5;
        if (!all && !near) continue;
        visit(x, y, deep);
      }
    }
  }

  /**
   * The resting board is painted once per size and reused; only tiles that are
   * lit, tinted or moving are drawn again on top of it.
   */
  private tiles() {
    const board = this.restingBoard();
    if (board) {
      const w = this.half * 2 * S;
      this.add(-2000, () => this.ctx.drawImage(board, -w, -w / 2, w * 2, w + DEPTH));
    }
    this.eachTile((x, y, deep) => {
      const mx = x + 0.5;
      const my = y + 0.5;
      const column = this.column(mx, my);
      const h = column?.h ?? 0;
      const z = this.lift(mx, my) + h;
      const extra = this.tint(mx, my);
      const rest = TILE[(((x + y) % 2) + 2) % 2];
      const base = column ? mix(rest, column.color, h / 0.3) : rest;
      let color = this.lit(base, mx, my, z);
      if (extra) color = mix(color, extra[0], extra[1]);
      if (board && color === rest && Math.abs(z) < 0.002) return;
      // Raised tiles are objects: they hide what stands behind them.
      const depth = h > 0.2 ? mx + my + 0.05 : x + y - 1000;
      this.add(depth, () => {
        this.ctx.globalAlpha = column?.alpha ?? 1;
        this.tile(x, y, deep, z, color);
      });
    });
  }

  /** Loose block in the look of the board; (x, y) is the centre of its cell. */
  block(x: number, y: number, z: number, h: number, color: string, alpha = 1) {
    if (h <= 0.01 || alpha <= 0) return;
    this.add(x + y + 0.08, () => {
      this.ctx.globalAlpha = alpha;
      this.ctx.translate(0, -z * S);
      this.tile(x - 0.5, y - 0.5, 0, h, this.lit(color, x, y, z + h, 0.7));
    });
  }

  private restingBoard(): HTMLCanvasElement | null {
    const w = this.half * 2 * S;
    const scale = Math.min(Math.ceil(this.texture / 10) * 10, 4096 / (w * 2));
    const key = `${this.half}|${scale}`;
    const known = boards.get(key);
    if (known) return known;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * 2 * scale);
    canvas.height = Math.round((w + DEPTH) * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(scale, 0, 0, scale, w * scale, (w / 2) * scale);
    this.eachTile(
      (tx, ty, deep) => this.tile(tx, ty, deep, 0, TILE[(((tx + ty) % 2) + 2) % 2], ctx),
      true,
    );
    if (boards.size >= 6) boards.delete(boards.keys().next().value!);
    boards.set(key, canvas);
    return canvas;
  }

  private tile(
    x: number,
    y: number,
    rest: number,
    z: number,
    color: string,
    ctx: CanvasRenderingContext2D = this.ctx,
  ) {
    const gap = 0.045;
    const [a, b, c, d] = [x + gap, y + gap, x + 1 - gap, y + 1 - gap];
    const deep = (rest + Math.max(0, z)) * S;
    const side = (q: Pt, r: Pt, tone: number) => {
      const [px, py] = this.p(...q, z);
      const [qx, qy] = this.p(...r, z);
      if (rest > 0.5) {
        const g = ctx.createLinearGradient(0, Math.min(py, qy), 0, Math.max(py, qy) + deep);
        g.addColorStop(0, shade(color, tone));
        g.addColorStop(1, BACK);
        ctx.fillStyle = g;
      } else ctx.fillStyle = shade(color, z > 0.2 ? tone * 0.75 : tone - 0.2);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(qx, qy);
      ctx.lineTo(qx, qy + deep);
      ctx.lineTo(px, py + deep);
      ctx.fill();
    };
    side([a, d], [c, d], -0.32);
    side([c, d], [c, b], -0.52);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const q of [this.p(a, b, z), this.p(c, b, z), this.p(c, d, z), this.p(a, d, z)]) {
      ctx.lineTo(...q);
    }
    ctx.fill();
    ctx.strokeStyle = shade(color, 0.2);
    ctx.lineWidth = 0.022;
    ctx.beginPath();
    ctx.moveTo(...this.p(a, d, z));
    ctx.lineTo(...this.p(a, b, z));
    ctx.lineTo(...this.p(c, b, z));
    ctx.stroke();
  }

  /** One contour around all the cells that satisfy the test, with a faint fill. */
  zone(
    inside: (x: number, y: number) => boolean,
    reach: number,
    at: Pt,
    color: string,
    alpha: number,
  ) {
    if (alpha <= 0) return;
    const n = this.half;
    const test = (x: number, y: number) => x > -n && y > -n && x < n && y < n && inside(x, y);
    const x0 = Math.floor(at[0] - reach - 1);
    const y0 = Math.floor(at[1] - reach - 1);
    for (let cx = x0; cx <= at[0] + reach + 1; cx++) {
      for (let cy = y0; cy <= at[1] + reach + 1; cy++) {
        const mx = cx + 0.5;
        const my = cy + 0.5;
        if (!test(mx, my)) continue;
        this.add(cx + cy - 600, () => {
          const { ctx } = this;
          const z = this.lift(mx, my) + 0.01;
          const q = (a: number, b: number) => this.p(cx + a, cy + b, z);
          const corners = [q(0.03, 0.03), q(0.97, 0.03), q(0.97, 0.97), q(0.03, 0.97)];
          ctx.globalAlpha = alpha;
          this.poly(corners, fade(color, 0.14));
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.07;
          ctx.lineCap = 'round';
          [
            [0, -1],
            [1, 0],
            [0, 1],
            [-1, 0],
          ].forEach(([nx, ny], j) => {
            if (test(mx + nx, my + ny)) return;
            ctx.beginPath();
            ctx.moveTo(...corners[j]);
            ctx.lineTo(...corners[(j + 1) % 4]);
            ctx.stroke();
          });
        });
      }
    }
  }

  /** Round area; `grow` 0..1 spreads it from the centre. */
  area(at: Pt, r: number, alpha: number, grow = 1, color = this.color) {
    // The slack keeps diagonal neighbours inside a radius of one cell.
    const now = Math.min(r + 0.45, grow * (r + 1));
    this.zone((x, y) => Math.hypot(x - at[0], y - at[1]) <= now, r, at, color, alpha);
  }

  /** Square highlighting of a single cell. */
  spot(at: Pt, alpha: number, color = this.color) {
    this.area(at, 0.2, alpha, 1, color);
  }

  /** Axis-aligned strip of cells: corner, width along x, height along y. */
  strip(x: number, y: number, w: number, h: number, alpha: number, grow = 1, color = this.color) {
    this.zone(
      (a, b) => a > x && a < x + w * grow && b > y && b < y + h,
      Math.max(w, h),
      [x + w / 2, y + h / 2],
      color,
      alpha,
    );
  }

  /** Box standing on the board; (x, y) is its centre. */
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    color: string,
    { alpha = 1, depth = 0.1, gain = 1 }: { alpha?: number; depth?: number; gain?: number } = {},
  ) {
    if (h <= 0.01 || w <= 0.01 || alpha <= 0) return;
    this.add(x + y + depth, () => {
      this.ctx.globalAlpha *= Math.min(1, alpha);
      this.boxNow(x, y, z, w, h, this.lit(color, x, y, z + h / 2, 0.55 * gain));
    });
  }

  boxNow(x: number, y: number, z: number, w: number, h: number, color: string) {
    const r = w / 2;
    const q = (a: number, b: number, up: number) => this.p(x + a, y + b, z + up);
    this.poly([q(-r, r, h), q(r, r, h), q(r, r, 0), q(-r, r, 0)], shade(color, -0.14));
    this.poly([q(r, -r, h), q(r, r, h), q(r, r, 0), q(r, -r, 0)], shade(color, -0.4));
    this.poly([q(-r, -r, h), q(r, -r, h), q(r, r, h), q(-r, r, h)], shade(color, 0.2));
  }

  /** Transparent box with glowing edges: wards, water, cages of light. */
  glass(x: number, y: number, z: number, w: number, h: number, color: string, alpha: number) {
    if (alpha <= 0) return;
    const r = w / 2;
    const q = (a: number, b: number, up: number) => this.p(x + a, y + b, z + up);
    const edge = (points: Pt[], close = true) => {
      const { ctx } = this;
      for (const [tone, width] of [
        [color, 0.085],
        ['#ffffff', 0.025],
      ] as [string, number][]) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (const s of points) ctx.lineTo(...s);
        if (close) ctx.closePath();
        ctx.stroke();
      }
    };
    this.add(x + y - 0.4, () => {
      this.ctx.globalAlpha = alpha * 0.45;
      edge([q(-r, -r, 0), q(-r, -r, h)], false);
      edge([q(-r, r, 0), q(-r, -r, 0), q(r, -r, 0)], false);
    });
    this.add(x + y + 0.6, () => {
      const { ctx } = this;
      ctx.globalAlpha = alpha;
      this.poly([q(-r, r, h), q(r, r, h), q(r, r, 0), q(-r, r, 0)], fade(color, 0.24));
      this.poly([q(r, -r, h), q(r, r, h), q(r, r, 0), q(r, -r, 0)], fade(color, 0.36));
      this.poly([q(-r, -r, h), q(r, -r, h), q(r, r, h), q(-r, r, h)], fade(color, 0.16));
      edge([q(-r, r, h), q(r, r, h), q(r, r, 0), q(-r, r, 0)]);
      edge([q(r, r, h), q(r, -r, h), q(r, -r, 0), q(r, r, 0)]);
      edge([q(-r, r, h), q(-r, -r, h), q(r, -r, h)], false);
    });
  }

  /** Character: a plain cube with a caption. */
  cube([x, y]: Pt, color: string, name: string, o: CubeOptions = {}) {
    const { hits = [], z = 0, alpha = 1, tint, height = 1, size = 1, dx = 0 } = o;
    let shake = dx;
    let flash = false;
    for (const at of hits) {
      const age = this.t - at;
      if (age < 0 || age > 0.45) continue;
      flash ||= age < 0.1;
      shake += Math.sin(age * 38) * 0.09 * (1 - age / 0.45);
    }
    const h = 0.72 * height * size;
    const w = (0.7 + (1 - Math.min(1, height)) * 0.12) * size;
    this.add(x + y + 0.1, () => {
      const { ctx } = this;
      const ground = this.lift(x, y);
      const [gx, gy] = this.p(x, y, ground);
      ctx.globalAlpha = alpha;
      ctx.translate(shake, 0);
      // The higher the cube, the fainter its shadow on the ground.
      ctx.globalAlpha = alpha * clamp01(1 - z / 2);
      this.poly(
        [
          [gx - 0.55 * size, gy + 0.02],
          [gx, gy - 0.26 * size],
          [gx + 0.55 * size, gy + 0.02],
          [gx, gy + 0.32 * size],
        ],
        '#00000055',
      );
      ctx.globalAlpha = alpha;
      let body = tint ? mix(color, tint[0], tint[1]) : color;
      body = flash ? '#ffffff' : mix(body, this.lit(body, x, y, z + 0.4), 0.55);
      this.boxNow(x, y, ground + z, w, h, body);
    });
    const label = o.name ?? name;
    if (label && alpha > 0.4) {
      this.captions.push({ x, y, z: z + h + 0.62, name: label, color, alpha, hp: o.hp });
    }
  }

  mage(at: Pt, o?: CubeOptions) {
    this.cube(at, TEAM.mage, 'Заклинатель', o);
  }
  pal(at: Pt, o?: CubeOptions) {
    this.cube(at, TEAM.pal, 'Союзник', o);
  }
  foe(at: Pt, o?: CubeOptions) {
    this.cube(at, TEAM.foe, 'Враг', o);
  }

  private caption({ x, y, z, name, color, alpha, hp }: Caption): Plate {
    // Captions give way to plates and speech over the same character.
    const covered = this.covers.reduce(
      (v, c) => (Math.hypot(c.x - x, c.y - y) < 0.7 ? Math.max(v, c.alpha) : v),
      0,
    );
    const size = 0.34;
    const w = this.textWidth(name, size);
    const tall = hp === undefined ? 0.5 : 0.7;
    const [sx, sy] = this.p(x, y, this.lift(x, y) + z);
    const draw = () => {
      const { ctx } = this;
      ctx.fillStyle = '#1d1a1fe6';
      ctx.fillRect(-w / 2 - 0.17, -tall / 2, w + 0.34, tall);
      ctx.fillStyle = color;
      ctx.fillRect(-w / 2 - 0.17, -tall / 2, 0.08, tall);
      this.text(0.03, hp === undefined ? 0.02 : -0.1, name, size, TEAM.ink);
      if (hp === undefined) return;
      ctx.fillStyle = '#ffffff30';
      ctx.fillRect(-w / 2, 0.16, w, 0.1);
      ctx.fillStyle = hp > 0.5 ? '#7fcf78' : '#e65a5a';
      ctx.fillRect(-w / 2, 0.16, w * clamp01(hp), 0.1);
    };
    return { x: sx, y: sy, w: w + 0.34, h: tall, way: -1, alpha: alpha * (1 - covered), draw };
  }

  // ---- text and plates ------------------------------------------------------

  text(x: number, y: number, source: string, size: number, color: string, alpha = 1) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    // Fonts below 1px render badly, so text is laid out at 100 units per cell.
    ctx.scale(0.01, 0.01);
    ctx.font = `800 ${Math.round(size * 100)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(fillDice(source, this.dice), 0, 0);
    ctx.restore();
  }

  textWidth(source: string, size: number): number {
    const { ctx } = this;
    ctx.save();
    ctx.font = `800 ${Math.round(size * 100)}px ${FONT}`;
    const w = ctx.measureText(fillDice(source, this.dice)).width / 100;
    ctx.restore();
    return w;
  }

  /** Paper-like label: dark body, colour band on the left, notch on the right. */
  tag(w: number, h: number, color: string) {
    const [l, r] = [-w / 2, w / 2];
    for (const [dy, tone] of [
      [0.06, '#00000059'],
      [0, PLATE],
    ] as [number, string][]) {
      this.poly(
        [
          [l, -h / 2 + dy],
          [r + 0.15, -h / 2 + dy],
          [r, dy],
          [r + 0.15, h / 2 + dy],
          [l, h / 2 + dy],
        ],
        tone,
      );
    }
    this.ctx.fillStyle = color;
    this.ctx.fillRect(l, -h / 2, 0.11, h);
  }

  /** Damage or any other result over a character, `at` is the moment it appears. */
  hurt(
    [x, y]: Pt,
    at: number,
    dice: string,
    o: { kind?: string; color?: string; life?: number; z?: number } = {},
  ) {
    const { kind = this.kind, color = this.color, life = 1.8, z = 1.75 } = o;
    const age = this.t - at;
    if (age < 0 || age > life) return;
    const alpha = Math.min(clamp01(age / 0.1), clamp01((life - age) / 0.3));
    this.covers.push({ x, y, alpha });
    const [sx, sy] = this.p(x, y, z + easeOut(clamp01(age / 0.3)) * 0.12);
    const w = Math.max(this.textWidth(dice, 0.44), kind ? this.textWidth(kind, 0.23) : 0) + 0.5;
    const h = kind ? 0.88 : 0.62;
    this.plates.push({
      x: sx,
      y: sy,
      w: w + 0.15,
      h,
      way: -1,
      alpha,
      scale: 0.6 + 0.4 * easeOut(clamp01(age / 0.15)),
      draw: () => {
        this.tag(w, h, color);
        this.text(0.06, kind ? -0.15 : 0.02, dice, 0.44, TEAM.ink);
        if (kind) this.text(0.06, 0.24, kind, 0.23, TEAM.ink, 0.8);
      },
    });
  }

  /** Condition label at the foot of a character. */
  status([x, y]: Pt, label: string, from: number, to: number, color = this.color, row = 0) {
    const alpha = Math.min(clamp01((this.t - from) / 0.2), clamp01((to - this.t) / 0.2));
    if (alpha <= 0) return;
    const [sx, sy] = this.p(x, y);
    const w = this.textWidth(label, 0.32) + 0.46;
    this.plates.push({
      x: sx,
      y: sy + 0.95 + row * 0.62,
      w: w + 0.15,
      h: 0.55,
      way: 1,
      alpha,
      draw: () => {
        this.tag(w, 0.55, color);
        this.text(0.05, 0.02, label, 0.32, TEAM.ink);
      },
    });
  }

  say([x, y]: Pt, label: string, from: number, to: number, color = this.color) {
    const alpha = Math.min(clamp01((this.t - from) / 0.12), clamp01((to - this.t) / 0.12));
    if (alpha <= 0) return;
    this.covers.push({ x, y, alpha });
    this.add(1100, () => {
      const { ctx } = this;
      ctx.globalAlpha = alpha;
      ctx.translate(...this.p(x, y, 1.95));
      ctx.scale(this.ui, this.ui);
      const w = this.textWidth(label, 0.37) + 0.6;
      this.poly(
        [
          [-w / 2, -0.3],
          [w / 2, -0.3],
          [w / 2, 0.42],
          [-w / 2, 0.42],
        ],
        '#00000040',
      );
      this.poly(
        [
          [-w / 2, -0.36],
          [w / 2, -0.36],
          [w / 2, 0.36],
          [-w / 2, 0.36],
        ],
        TEAM.ink,
      );
      this.poly(
        [
          [-0.14, 0.34],
          [0.18, 0.34],
          [0.02, 0.72],
        ],
        TEAM.ink,
      );
      ctx.fillStyle = color;
      ctx.fillRect(-w / 2, 0.28, w, 0.09);
      this.text(0, 0, label, 0.37, TEAM.dark);
    });
  }

  /**
   * Result of the spell, said once for everybody it touches. In the "feed" mode it
   * goes to the list in the corner, in the "group" mode to one plate over `point`.
   */
  tell(
    point: Pt,
    at: number,
    until: number,
    icon: Icon,
    value: string,
    text: string,
    color = this.color,
  ) {
    if (this.t < at || this.t > until) return;
    if (this.labels === 'feed') {
      this.notes.push({ at, until, icon, value, text, color });
      return;
    }
    const alpha = Math.min(clamp01((this.t - at) / 0.15), clamp01((until - this.t) / 0.25));
    const [sx, sy] = this.p(...point, 1.9);
    const w = Math.max(this.textWidth(value, 0.5), this.textWidth(text, 0.3)) + 1.2;
    this.plates.push({
      x: sx,
      y: sy,
      w,
      h: 0.95,
      way: -1,
      alpha,
      draw: () => this.notePlate({ at, until, icon, value, text, color }, w),
    });
  }

  private notePlate({ icon, value, text, color }: Note, w: number) {
    const { ctx } = this;
    ctx.fillStyle = '#1d1a1fee';
    ctx.beginPath();
    ctx.roundRect(-w / 2, -0.47, w, 0.94, 0.12);
    ctx.fill();
    this.glyph(icon, -w / 2 + 0.47, 0, 0.3, color);
    const left = -w / 2 + 0.92;
    this.text(left + this.textWidth(value, 0.5) / 2, -0.12, value, 0.5, TEAM.ink);
    this.text(left + this.textWidth(text, 0.3) / 2, 0.27, text, 0.3, TEAM.ink, 0.8);
  }

  /** Round icon; the same one hangs over the targets and stands next to its text. */
  private glyph(icon: Icon, x: number, y: number, r: number, color: string) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r, r);
    ctx.fillStyle = TEAM.dark;
    ctx.beginPath();
    ctx.arc(0, 0, 1.14, 0, 7);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 7);
    ctx.fill();
    ctx.fillStyle = ctx.strokeStyle = TEAM.dark;
    ctx.lineWidth = 0.22;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    if (icon === 'hit') {
      for (let j = 0; j < 16; j++) {
        const a = (j / 16) * Math.PI * 2;
        const d = j % 2 ? 0.32 : 0.74;
        ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      }
      ctx.fill();
    } else if (icon === 'flame') {
      ctx.moveTo(0.05, -0.75);
      ctx.bezierCurveTo(0.7, -0.1, 0.62, 0.62, 0, 0.66);
      ctx.bezierCurveTo(-0.66, 0.62, -0.6, 0, -0.28, -0.22);
      ctx.bezierCurveTo(-0.2, 0.02, 0.1, -0.1, 0.05, -0.75);
      ctx.fill();
    } else if (icon === 'lock') {
      ctx.arc(0, -0.12, 0.32, Math.PI, 0);
      ctx.stroke();
      ctx.fillRect(-0.48, -0.12, 0.96, 0.68);
    } else if (icon === 'shield') {
      ctx.moveTo(0, -0.66);
      ctx.lineTo(0.55, -0.42);
      ctx.quadraticCurveTo(0.55, 0.35, 0, 0.7);
      ctx.quadraticCurveTo(-0.55, 0.35, -0.55, -0.42);
      ctx.fill();
    } else if (icon === 'heart') {
      ctx.moveTo(0, 0.6);
      ctx.bezierCurveTo(-1.05, -0.1, -0.5, -0.85, 0, -0.32);
      ctx.bezierCurveTo(0.5, -0.85, 1.05, -0.1, 0, 0.6);
      ctx.fill();
    } else if (icon === 'stone') {
      ctx.moveTo(0, -0.62);
      ctx.lineTo(0.58, -0.3);
      ctx.lineTo(0.58, 0.32);
      ctx.lineTo(0, 0.64);
      ctx.lineTo(-0.58, 0.32);
      ctx.lineTo(-0.58, -0.3);
      ctx.fill();
    } else if (icon === 'speed') {
      for (const x of [-0.5, 0.02]) {
        ctx.moveTo(x, -0.42);
        ctx.lineTo(x + 0.42, 0);
        ctx.lineTo(x, 0.42);
      }
      ctx.stroke();
    } else if (icon === 'gear') {
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2;
        ctx.moveTo(Math.cos(a) * 0.42, Math.sin(a) * 0.42);
        ctx.lineTo(Math.cos(a) * 0.66, Math.sin(a) * 0.66);
      }
      ctx.moveTo(0.36, 0);
      ctx.arc(0, 0, 0.36, 0, 7);
      ctx.stroke();
    } else if (icon === 'off') {
      ctx.arc(0, 0.05, 0.48, -0.9, Math.PI + 0.9);
      ctx.moveTo(0, -0.66);
      ctx.lineTo(0, -0.02);
      ctx.stroke();
    } else if (icon === 'eye') {
      ctx.ellipse(0, 0, 0.66, 0.42, 0, 0, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 0.2, 0, 7);
      ctx.fill();
    } else if (icon === 'bolt') {
      for (const [x, y] of [
        [0.2, -0.75],
        [-0.42, 0.12],
        [-0.04, 0.12],
        [-0.2, 0.75],
        [0.42, -0.14],
        [0.04, -0.14],
      ])
        ctx.lineTo(x, y);
      ctx.fill();
    } else if (icon === 'voice') {
      ctx.moveTo(-0.5, -0.24);
      ctx.lineTo(-0.28, -0.24);
      ctx.lineTo(0, -0.5);
      ctx.lineTo(0, 0.5);
      ctx.lineTo(-0.28, 0.24);
      ctx.lineTo(-0.5, 0.24);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0.02, 0, 0.5, -0.8, 0.8);
      ctx.stroke();
    } else if (icon === 'hidden') {
      ctx.ellipse(0, 0, 0.62, 0.36, 0, 0, 7);
      ctx.moveTo(-0.5, 0.56);
      ctx.lineTo(0.5, -0.56);
      ctx.stroke();
    } else {
      ctx.moveTo(-0.62, 0.2);
      ctx.quadraticCurveTo(-0.3, -0.5, 0, 0.05);
      ctx.quadraticCurveTo(0.3, 0.55, 0.62, -0.15);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Icons over a character: what has happened to exactly this one. */
  badges([x, y]: Pt, list: { icon: Icon; at: number; until: number; color?: string }[], z = 0) {
    const shown = list.filter((b) => this.t >= b.at && this.t < b.until);
    if (!shown.length) return;
    this.add(890 + (x + y) / 100, () => {
      const { ctx } = this;
      ctx.translate(...this.p(x, y, 1.02 + z));
      ctx.scale(this.ui, this.ui);
      shown.forEach((b, j) => {
        const pop = easeOut(clamp01((this.t - b.at) / 0.18));
        ctx.globalAlpha = Math.min(pop, clamp01((b.until - this.t) / 0.25));
        const step = (j - (shown.length - 1) / 2) * 0.6;
        this.glyph(b.icon, step, -0.12, 0.25 * (1.5 - pop * 0.5), b.color ?? this.color);
      });
    });
  }

  /** Row of resource units over a character. */
  units(
    [x, y]: Pt,
    total: number,
    filled: number,
    kind: 'will' | 'health' | 'action' | 'ammo' | 'guard',
    alpha = 1,
    { bonus = 0, z = 1.15 }: { bonus?: number; z?: number } = {},
  ) {
    if (alpha <= 0) return;
    this.add(895 + (x + y) / 100, () => {
      const { ctx } = this;
      ctx.translate(...this.p(x, y, z));
      ctx.scale(this.ui, this.ui);
      ctx.globalAlpha = alpha;
      const w = total * 0.36 + 0.2;
      ctx.fillStyle = '#1d1a1fe0';
      ctx.beginPath();
      ctx.roundRect(-w / 2, -0.36, w, 0.48, 0.12);
      ctx.fill();
      for (let j = 0; j < total; j++) {
        const cx = (j - (total - 1) / 2) * 0.36;
        const tone = {
          will: TEAM.will,
          health: '#ef6b78',
          action: TEAM.ink,
          ammo: '#ffc65c',
          guard: this.color,
        }[kind];
        const lit = kind === 'action' ? j >= total - filled : j < filled;
        ctx.fillStyle = !lit ? '#ffffff2e' : j >= total - bonus ? this.color : tone;
        if (kind === 'ammo') {
          ctx.beginPath();
          ctx.moveTo(cx - 0.07, 0.03);
          ctx.lineTo(cx - 0.07, -0.16);
          ctx.quadraticCurveTo(cx, -0.38, cx + 0.07, -0.16);
          ctx.lineTo(cx + 0.07, 0.03);
          ctx.fill();
        } else if (kind === 'guard') {
          ctx.beginPath();
          ctx.moveTo(cx, -0.29);
          ctx.lineTo(cx + 0.13, -0.23);
          ctx.quadraticCurveTo(cx + 0.13, -0.03, cx, 0.05);
          ctx.quadraticCurveTo(cx - 0.13, -0.03, cx - 0.13, -0.23);
          ctx.fill();
        } else if (kind !== 'health') {
          ctx.save();
          ctx.translate(cx - 0.135, -0.255);
          ctx.scale(0.27 / GLYPH_HEIGHT, 0.27 / GLYPH_HEIGHT);
          ctx.fill(new Path2D(signGlyph(kind, 1).d));
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.moveTo(cx, 0.03);
          ctx.bezierCurveTo(cx - 0.27, -0.14, cx - 0.13, -0.34, cx, -0.2);
          ctx.bezierCurveTo(cx + 0.13, -0.34, cx + 0.27, -0.14, cx, 0.03);
          ctx.fill();
        }
      }
    });
  }

  /** Actions of the current turn: spent ones go out from the left, given ones are coloured. */
  actions(at: Pt, total: number, spent: number, bonus: number, alpha = 1) {
    this.units(at, total, total - spent, 'action', alpha, { bonus });
  }

  /** Turns the spell lives through; the current one is bright. */
  steps(turns: Turn[]) {
    this.turns = turns;
  }

  /**
   * The same sign as on the spell card, from `x` to the right and centred on `y`.
   * `lit` is how much of it is bright, so points light up one by one. Returns its width.
   */
  private sign(kind: SignKind, count: number, x: number, y: number, h: number, lit = 1) {
    const { ctx } = this;
    const { d, width } = signGlyph(kind, count);
    const path = new Path2D(d);
    const alpha = ctx.globalAlpha;
    ctx.save();
    ctx.translate(x, y - h / 2);
    ctx.scale(h / GLYPH_HEIGHT, h / GLYPH_HEIGHT);
    ctx.fillStyle = TEAM.ink;
    if (lit < 1) {
      ctx.globalAlpha = alpha * 0.3;
      ctx.fill(path);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.rect(0, -GLYPH_HEIGHT, width * lit, GLYPH_HEIGHT * 3);
      ctx.clip();
    }
    ctx.fill(path);
    ctx.restore();
    return (width / GLYPH_HEIGHT) * h;
  }

  /** Turns, results and the mark of a critical success; drawn over the scene. */
  hud() {
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(this.unit, 0, 0, this.unit, 0, 0);
    ctx.globalAlpha = 1;
    const top = this.turnsAt;
    let right = 0;
    if (this.turns.length > 1) {
      const now = this.turns.reduce((v, turn, j) => (this.t >= turn.at ? j : v), 0);
      let x = 0.5;
      this.turns.forEach((turn, j) => {
        const sign = turn.actions
          ? 0.16 + (signGlyph('action', turn.actions).width / GLYPH_HEIGHT) * 0.24
          : 0;
        const w = this.textWidth(turn.label, 0.3) + sign + 0.36;
        ctx.globalAlpha = j === now ? 1 : 0.4;
        ctx.fillStyle = PLATE;
        ctx.fillRect(x, top, w, 0.56);
        ctx.fillStyle = j <= now ? this.color : '#ffffff40';
        ctx.fillRect(x, top + 0.52, w, 0.07);
        const tw = this.textWidth(turn.label, 0.3);
        this.text(x + 0.18 + tw / 2, top + 0.28, turn.label, 0.3, TEAM.ink);
        if (turn.actions) this.sign('action', turn.actions, x + tw + 0.34, top + 0.27, 0.24);
        x += w + 0.12;
      });
      right = x;
    }
    let y = 0.45;
    if (this.crit) {
      const w = this.textWidth('Критический успех', 0.34) + 0.5;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(15.5 - w, y, w, 0.6);
      this.text(15.5 - w / 2, y + 0.32, 'Критический успех', 0.34, TEAM.dark);
      y += 0.75;
    }
    for (const note of this.notes) {
      const w = Math.max(this.textWidth(note.value, 0.5), this.textWidth(note.text, 0.3)) + 1.2;
      if (15.5 - w < this.titleEnd && y < top - 0.1) y = top - 0.1;
      // Results step below the row of turns when the two would meet.
      if (15.5 - w < right && y < top + 0.59 && y + 0.94 > top) y = top + 0.7;
      const enter = easeOut(clamp01((this.t - note.at) / 0.25));
      ctx.save();
      ctx.globalAlpha = Math.min(enter, clamp01((note.until - this.t) / 0.3));
      ctx.translate(15.5 - w / 2 + (1 - enter) * 1.2, y + 0.47);
      this.notePlate(note, w);
      ctx.restore();
      y += 1.06;
    }
    ctx.restore();
  }

  /** Spell name with its cost, fixed to the frame. */
  title(name: string, actions: number, will: number, reaction: boolean) {
    const { ctx } = this;
    // "Жнец МК1 — Приказ: Убить": the part before the dash is the device or the combo.
    const [title, ...rest] = name.split(' — ').reverse();
    const parent = rest.reverse().join(' — ');
    ctx.save();
    ctx.setTransform(this.unit, 0, 0, this.unit, 0, 0);
    ctx.globalAlpha = 1;
    const w =
      Math.max(this.textWidth(title, 0.44), parent ? this.textWidth(parent, 0.26) : 0) + 0.5;
    const h = parent ? 1.08 : 0.78;
    this.turnsAt = 0.45 + h + 0.19;
    ctx.translate(0.5 + w / 2, 0.45 + h / 2);
    this.tag(w, h, this.color);
    const left = -w / 2 + 0.28;
    if (parent)
      this.text(left + this.textWidth(parent, 0.26) / 2, -0.27, parent, 0.26, TEAM.ink, 0.7);
    this.text(left + this.textWidth(title, 0.44) / 2, parent ? 0.2 : 0.02, title, 0.44, TEAM.ink);
    const y = parent ? 0.18 : 0;
    const lit = (from: number, count: number) =>
      seg(this.t, -1.05 + from * 0.2, -0.9 + (from + count - 1) * 0.2);
    let x = w / 2 + 0.3;
    if (reaction) x += this.sign('reaction', 1, x, y, 0.34, lit(0, 1));
    else if (actions) x += this.sign('action', actions, x, y, 0.34, lit(0, actions));
    if (will) {
      if (reaction || actions) {
        this.text(x + 0.2, y, '/', 0.36, TEAM.ink, 0.6);
        x += 0.4;
      }
      x += this.sign('will', will, x, y, 0.34, lit(actions, will));
    }
    this.titleEnd = 0.5 + w / 2 + x;
    ctx.restore();
  }
}
