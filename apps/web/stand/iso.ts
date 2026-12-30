import { clamp01, easeOut, hash, lerp, seg } from '../src/features/spell-demo/timing';

/** Isometric prototype for the style stand. Not used by the site. */

export type Pt = [number, number];
export type BoardKind = 'slate' | 'island' | 'card';
export type FigureKind = 'solid' | 'pawn' | 'standee';
export type PlateKind = 'chips' | 'dice' | 'tags';
export type Who = 'caster' | 'ally' | 'enemy';
export type Mood = 'normal' | 'hurt' | 'closed' | 'happy';

export const SIZE = 8;
const S = 0.8;
const TOP = 1.85;
/** Figures are drawn larger than life so faces stay readable in a small video. */
const FIGURE = 1.32;
const DARK = '#171310';
const LIGHT = '#f5f4f2';
const TEAM: Record<Who, string> = { caster: '#f0a63a', ally: '#86b97f', enemy: '#e2705f' };

export function shade(color: string, amount: number): string {
  const target = amount < 0 ? 0 : 255;
  const parts = [1, 3, 5].map((at) => {
    const c = parseInt(color.slice(at, at + 2), 16);
    const mixed = Math.round(c + (target - c) * Math.abs(amount));
    return mixed.toString(16).padStart(2, '0');
  });
  return `#${parts.join('')}`;
}

interface ActorOptions {
  mood?: Mood;
  /** Time of the hit: recoil and a wince. */
  hit?: number;
  /** Extra height above the tile. */
  z?: number;
  dx?: number;
}

export class Iso {
  private queue: { depth: number; run: () => void }[] = [];
  /** Height of the tile under a point; explosions make tiles jump. */
  lift: (x: number, y: number) => number = () => 0;

  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly width: number,
    readonly t: number,
    readonly board: BoardKind,
    readonly figures: FigureKind,
    readonly plates: PlateKind,
  ) {}

  /** Cell coordinates to canvas units (the canvas is 16 x 9). */
  p(x: number, y: number, z = 0): Pt {
    return [8 + (x - y) * S, TOP + ((x + y) * S) / 2 - z * S];
  }

  begin(focus: Pt = [4, 4], zoom = 1) {
    const { ctx } = this;
    const px = this.width / 16;
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = { slate: '#15120f', island: '#1d2a33', card: '#2a1d14' }[this.board];
    ctx.fillRect(0, 0, 16, 9);
    const [fx, fy] = this.p(...focus);
    ctx.translate(8, 5);
    ctx.scale(zoom, zoom);
    ctx.translate(-fx, -fy);
  }

  add(depth: number, run: () => void) {
    this.queue.push({ depth, run });
  }

  /** Paints everything collected so far, far objects first. */
  flush() {
    this.queue.sort((a, b) => a.depth - b.depth);
    for (const { run } of this.queue) {
      this.ctx.save();
      run();
      this.ctx.restore();
    }
    this.queue = [];
  }

  poly(points: Pt[], color: string, edge?: string, width = 0.035) {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const q of points) ctx.lineTo(...q);
    ctx.closePath();
    ctx.fill();
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  /** Box with three visible faces, each in its own flat tone. */
  box(x: number, y: number, w: number, h: number, z0: number, z1: number, color: string) {
    const edge = shade(color, -0.55);
    this.poly(
      [
        this.p(x, y + h, z1),
        this.p(x + w, y + h, z1),
        this.p(x + w, y + h, z0),
        this.p(x, y + h, z0),
      ],
      shade(color, -0.22),
      edge,
      0.02,
    );
    this.poly(
      [
        this.p(x + w, y, z1),
        this.p(x + w, y + h, z1),
        this.p(x + w, y + h, z0),
        this.p(x + w, y, z0),
      ],
      shade(color, -0.42),
      edge,
      0.02,
    );
    this.poly(
      [this.p(x, y, z1), this.p(x + w, y, z1), this.p(x + w, y + h, z1), this.p(x, y + h, z1)],
      color,
      edge,
      0.02,
    );
  }

  tiles() {
    const kind = this.board;
    for (let x = 0; x < SIZE; x++) {
      for (let y = 0; y < SIZE; y++) {
        const seed = x * 11 + y;
        const z = this.lift(x + 0.5, y + 0.5);
        let color = (x + y) % 2 ? '#4b443b' : '#585046';
        let gap = 0.035;
        let deep = 0.32;
        if (kind === 'island') {
          const stone = hash(seed, 1) > 0.8;
          color = stone ? '#8f9aa0' : (x + y) % 2 ? '#7fa765' : '#8bb36f';
          gap = 0;
          deep = 0.25;
        } else if (kind === 'card') {
          color = (x + y) % 2 ? '#d9c49a' : '#e6d4ae';
          gap = 0;
          deep = 0.14;
        }
        this.add(x + y - 100, () => {
          if (kind === 'island') {
            const depth = 0.55 + (x === 7 || y === 7 ? hash(seed, 2) * 0.55 : 0);
            this.box(x, y, 1, 1, z - deep - depth, z - deep, '#7a5a3f');
          }
          this.box(x + gap, y + gap, 1 - gap * 2, 1 - gap * 2, z - deep, z, color);
        });
      }
    }
    if (kind === 'island') {
      this.tree(0.5, 0.5);
      this.tree(7.5, 0.6);
      this.tree(0.6, 3.4);
      this.stone(7.4, 6.5);
    }
  }

  private tree(x: number, y: number) {
    this.add(x + y, () => {
      const [ox, oy] = this.p(x, y, this.lift(x, y));
      this.oval(ox, oy, 0.3, 0.13, '#00000040');
      this.poly(
        [
          [ox - 0.06, oy],
          [ox + 0.06, oy],
          [ox + 0.06, oy - 0.3],
          [ox - 0.06, oy - 0.3],
        ],
        '#6b4a31',
      );
      for (const [h, w] of [
        [0.2, 0.36],
        [0.5, 0.28],
      ]) {
        this.poly(
          [
            [ox - w, oy - h],
            [ox, oy - h + 0.09],
            [ox, oy - h - 0.55],
          ],
          '#4f8a57',
        );
        this.poly(
          [
            [ox + w, oy - h],
            [ox, oy - h + 0.09],
            [ox, oy - h - 0.55],
          ],
          '#3a6b46',
        );
      }
    });
  }

  private stone(x: number, y: number) {
    this.add(x + y, () => {
      const [ox, oy] = this.p(x, y, this.lift(x, y));
      this.poly(
        [
          [ox - 0.32, oy],
          [ox - 0.2, oy - 0.36],
          [ox + 0.04, oy - 0.42],
          [ox, oy + 0.12],
        ],
        '#a4aeb3',
      );
      this.poly(
        [
          [ox + 0.04, oy - 0.42],
          [ox + 0.3, oy - 0.18],
          [ox + 0.28, oy + 0.02],
          [ox, oy + 0.12],
        ],
        '#76828a',
      );
    });
  }

  oval(x: number, y: number, rx: number, ry: number, color: string, edge?: string) {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 7);
    ctx.fill();
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 0.035;
      ctx.stroke();
    }
  }

  /**
   * Colours the tiles within `r`. `armed` false is a warning (outline and stripes),
   * true is the moment the spell takes hold (solid colour).
   */
  zone(x: number, y: number, r: number, color: string, alpha: number, grow = 1, armed = false) {
    if (alpha <= 0) return;
    for (let cx = 0; cx < SIZE; cx++) {
      for (let cy = 0; cy < SIZE; cy++) {
        const d = Math.hypot(cx + 0.5 - x, cy + 0.5 - y);
        if (d > r + 0.3) continue;
        const own = clamp01((grow * (r + 1.5) - d) / 1.1);
        if (own <= 0) continue;
        this.add(cx + cy - 60, () => {
          const { ctx } = this;
          const z = this.lift(cx + 0.5, cy + 0.5) + 0.01;
          const pad = 0.08 + (1 - own) * 0.35;
          const quad = [
            this.p(cx + pad, cy + pad, z),
            this.p(cx + 1 - pad, cy + pad, z),
            this.p(cx + 1 - pad, cy + 1 - pad, z),
            this.p(cx + pad, cy + 1 - pad, z),
          ];
          ctx.globalAlpha = alpha * own;
          this.poly(quad, armed ? color : `${color}55`, armed ? shade(color, -0.35) : color, 0.06);
          if (!armed) {
            ctx.clip();
            ctx.strokeStyle = `${color}b0`;
            ctx.lineWidth = 0.06;
            ctx.beginPath();
            for (let j = 0; j < 7; j++) {
              const [qx, qy] = quad[3];
              ctx.moveTo(qx + j * 0.24, qy - 0.7);
              ctx.lineTo(qx + j * 0.24, qy + 0.7);
            }
            ctx.stroke();
          }
        });
      }
    }
  }

  private face(ox: number, oy: number, mood: Mood, look: number, r = 1) {
    const { ctx } = this;
    ctx.fillStyle = ctx.strokeStyle = DARK;
    ctx.lineWidth = 0.05;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const x = ox + (side * 0.11 + look * 0.06) * r;
      ctx.beginPath();
      if (mood === 'hurt') {
        ctx.moveTo(x + side * 0.05, oy - 0.05);
        ctx.lineTo(x - side * 0.04, oy);
        ctx.lineTo(x + side * 0.05, oy + 0.05);
        ctx.stroke();
      } else if (mood === 'closed') {
        ctx.moveTo(x - 0.05, oy);
        ctx.lineTo(x + 0.05, oy);
        ctx.stroke();
      } else if (mood === 'happy') {
        ctx.arc(x, oy + 0.02, 0.05, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.ellipse(x, oy, 0.036, 0.062, 0, 0, 7);
        ctx.fill();
      }
    }
  }

  /** Upright cylinder or truncated cone with a light left and a dark right side. */
  private drum(
    ox: number,
    oy: number,
    r0: number,
    r1: number,
    h: number,
    color: string,
    cap = true,
  ) {
    const { ctx } = this;
    const edge = shade(color, -0.55);
    const body = (from: number, to: number, tint: string) => {
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.moveTo(ox + r1 * from, oy - h);
      for (let j = 0; j <= 8; j++) {
        const u = lerp(from, to, j / 8);
        ctx.lineTo(ox + r0 * u, oy + r0 * 0.5 * Math.sqrt(Math.max(0, 1 - u * u)));
      }
      ctx.lineTo(ox + r1 * to, oy - h);
      ctx.fill();
    };
    body(-1, 1, shade(color, -0.08));
    body(0.25, 1, shade(color, -0.3));
    ctx.strokeStyle = edge;
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.moveTo(ox - r1, oy - h);
    ctx.lineTo(ox - r0, oy);
    ctx.ellipse(ox, oy, r0, r0 * 0.5, 0, Math.PI, 0, true);
    ctx.lineTo(ox + r1, oy - h);
    ctx.stroke();
    if (cap && r1 > 0.02) this.oval(ox, oy - h, r1, r1 * 0.5, shade(color, 0.18), edge);
  }

  private hat(ox: number, oy: number, s: number) {
    const color = '#7c4d8f';
    this.oval(ox, oy, 0.38 * s, 0.17 * s, shade(color, -0.25), shade(color, -0.6));
    this.poly(
      [
        [ox - 0.23 * s, oy],
        [ox, oy + 0.08 * s],
        [ox + 0.07 * s, oy - 0.62 * s],
      ],
      color,
    );
    this.poly(
      [
        [ox + 0.23 * s, oy],
        [ox, oy + 0.08 * s],
        [ox + 0.07 * s, oy - 0.62 * s],
      ],
      shade(color, -0.3),
    );
  }

  private horns(ox: number, oy: number, s: number) {
    for (const side of [-1, 1]) {
      this.poly(
        [
          [ox + side * 0.1 * s, oy],
          [ox + side * 0.26 * s, oy + 0.06 * s],
          [ox + side * 0.33 * s, oy - 0.26 * s],
        ],
        '#f0e2cf',
        '#6b5a48',
        0.025,
      );
    }
  }

  private shield(ox: number, oy: number) {
    this.poly(
      [
        [ox - 0.15, oy - 0.16],
        [ox + 0.15, oy - 0.16],
        [ox + 0.13, oy + 0.08],
        [ox, oy + 0.22],
        [ox - 0.13, oy + 0.08],
      ],
      '#cfd8dd',
      '#56636b',
    );
  }

  actor(who: Who, x: number, y: number, o: ActorOptions = {}) {
    const { mood = 'normal', hit = -9, z = 0, dx = 0 } = o;
    const age = this.t - hit;
    const shake = age >= 0 && age < 0.45 ? Math.sin(age * 38) * 0.09 * (1 - age / 0.45) : 0;
    const color = TEAM[who];
    const look = who === 'enemy' ? -1 : 1;
    this.add(x + y + 0.1, () => {
      const ground = this.lift(x, y);
      const [gx, gy] = this.p(x, y, ground);
      const [cx, oy] = this.p(x, y, ground + z);
      const ox = cx + shake + dx;
      this.oval(gx + dx, gy, 0.42, 0.21, '#0000004d');
      this.ctx.translate(ox, oy);
      this.ctx.scale(FIGURE, FIGURE);
      this.ctx.translate(-ox, -oy);
      if (this.figures === 'solid') this.solid(who, ox, oy, color, mood, look);
      else if (this.figures === 'pawn') this.pawn(who, ox, oy, color, mood, look);
      else this.standee(who, ox, oy, color, mood, look);
    });
  }

  /** Variant 1: our circle, square and diamond grown into volumes. */
  private solid(who: Who, ox: number, oy: number, color: string, mood: Mood, look: number) {
    const edge = shade(color, -0.55);
    if (who === 'caster') {
      this.drum(ox, oy, 0.3, 0.3, 0.52, color);
      this.face(ox, oy - 0.2, mood, look);
      this.hat(ox, oy - 0.55, 0.95);
    } else if (who === 'ally') {
      const w = 0.33;
      const h = 0.52;
      this.poly(
        [
          [ox - w, oy - h],
          [ox, oy - h + 0.17],
          [ox, oy + 0.17],
          [ox - w, oy],
        ],
        shade(color, -0.08),
        edge,
      );
      this.poly(
        [
          [ox + w, oy - h],
          [ox, oy - h + 0.17],
          [ox, oy + 0.17],
          [ox + w, oy],
        ],
        shade(color, -0.3),
        edge,
      );
      this.poly(
        [
          [ox - w, oy - h],
          [ox, oy - h - 0.17],
          [ox + w, oy - h],
          [ox, oy - h + 0.17],
        ],
        shade(color, 0.18),
        edge,
      );
      this.face(ox, oy - 0.14, mood, look);
    } else {
      const m = oy - 0.42;
      this.poly(
        [
          [ox - 0.36, m],
          [ox, oy + 0.06],
          [ox, m + 0.16],
        ],
        shade(color, -0.2),
        edge,
      );
      this.poly(
        [
          [ox + 0.36, m],
          [ox, oy + 0.06],
          [ox, m + 0.16],
        ],
        shade(color, -0.45),
        edge,
      );
      this.poly(
        [
          [ox - 0.36, m],
          [ox, m + 0.16],
          [ox, m - 0.48],
        ],
        shade(color, 0.1),
        edge,
      );
      this.poly(
        [
          [ox + 0.36, m],
          [ox, m + 0.16],
          [ox, m - 0.48],
        ],
        shade(color, -0.22),
        edge,
      );
      this.face(ox, m - 0.02, mood, look);
    }
  }

  /** Variant 2: chess-like pawns with a head and an attribute. */
  private pawn(who: Who, ox: number, oy: number, color: string, mood: Mood, look: number) {
    this.drum(ox, oy, 0.28, 0.12, 0.42, color, false);
    const hy = oy - 0.58;
    const edge = shade(color, -0.55);
    if (who === 'enemy') this.horns(ox, hy - 0.16, 1);
    this.oval(ox, hy, 0.25, 0.25, shade(color, 0.12), edge);
    const { ctx } = this;
    ctx.fillStyle = shade(color, -0.18);
    ctx.beginPath();
    ctx.ellipse(ox, hy, 0.235, 0.235, 0, -0.9, 1.6);
    ctx.fill();
    this.face(ox, hy, mood, look, 0.9);
    if (who === 'caster') this.hat(ox, hy - 0.17, 0.85);
    if (who === 'ally') this.shield(ox + 0.17, oy - 0.17);
  }

  /** Variant 3: flat cardboard figures in a stand. */
  private standee(who: Who, ox: number, oy: number, color: string, mood: Mood, look: number) {
    this.oval(ox, oy + 0.05, 0.28, 0.14, shade(color, -0.6));
    this.oval(ox, oy, 0.28, 0.14, shade(color, -0.35));
    const cy = oy - 0.46;
    const circle = Array.from({ length: 24 }, (_, j): Pt => {
      const a = (j / 24) * Math.PI * 2;
      return [ox + Math.cos(a) * 0.34, cy + Math.sin(a) * 0.34];
    });
    const s = 0.31;
    const outline: Pt[] =
      who === 'caster'
        ? circle
        : who === 'ally'
          ? [
              [ox - s, cy - s],
              [ox + s, cy - s],
              [ox + s, cy + s],
              [ox - s, cy + s],
            ]
          : [
              [ox, cy - 0.43],
              [ox + 0.41, cy],
              [ox, cy + 0.43],
              [ox - 0.41, cy],
            ];
    this.poly(
      outline.map(([a, b]): Pt => [a + 0.07, b + 0.02]),
      '#a98a5f',
      '#5f4a2e',
    );
    this.poly(outline, color, '#f7efdc', 0.06);
    if (who === 'enemy') this.horns(ox, cy - 0.27, 0.95);
    if (who === 'caster') this.hat(ox, cy - 0.25, 0.9);
    this.face(ox, cy + 0.02, mood, look);
  }

  /** Ring around the caster's feet filling up while the spell is prepared. */
  charge(x: number, y: number, u: number, color: string) {
    if (u <= 0 || u >= 1) return;
    this.add(x + y - 0.2, () => {
      const { ctx } = this;
      const [ox, oy] = this.p(x, y, this.lift(x, y) + 0.02);
      for (const [to, tint] of [
        [1, `${color}50`],
        [u, color],
      ] as [number, string][]) {
        ctx.strokeStyle = tint;
        ctx.lineWidth = 0.1;
        ctx.beginPath();
        ctx.ellipse(ox, oy, 0.6, 0.3, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * to);
        ctx.stroke();
      }
    });
  }

  /** Dotted flight arc over the board with an arrow head at the target. */
  arc(a: Pt, b: Pt, height: number, color: string, u: number, alpha: number, z0 = 0.5, z1 = 0) {
    if (u <= 0 || alpha <= 0) return;
    this.add(50, () => {
      const n = 18;
      this.ctx.globalAlpha = alpha;
      for (let j = 0; j <= n * u; j++) {
        const s = j / n;
        const [x, y] = this.p(
          lerp(a[0], b[0], s),
          lerp(a[1], b[1], s),
          lerp(z0, z1, s) + Math.sin(Math.PI * s) * height,
        );
        this.oval(x, y, 0.055, 0.055, color);
      }
      if (u >= 1) {
        const [x, y] = this.p(b[0], b[1], z1);
        this.poly(
          [
            [x - 0.18, y - 0.26],
            [x + 0.18, y - 0.26],
            [x, y],
          ],
          color,
          DARK,
          0.03,
        );
      }
    });
  }

  fireball(x: number, y: number, z: number, r: number, back: Pt) {
    if (r <= 0) return;
    this.add(x + y + 0.5, () => {
      const [gx, gy] = this.p(x, y, this.lift(x, y));
      this.oval(gx, gy, r * 0.9, r * 0.45, '#00000055');
      const [ox, oy] = this.p(x, y, z);
      for (let j = 3; j >= 1; j--) {
        const q = r * (1 - j * 0.2);
        this.oval(
          ox + back[0] * j * r * 0.8,
          oy + back[1] * j * r * 0.8,
          q,
          q,
          j % 2 ? '#ffb347' : '#e8552a',
        );
      }
      this.oval(ox, oy, r, r, '#ff6a2b', '#8a2f10');
      this.oval(ox - r * 0.12, oy - r * 0.15, r * 0.52, r * 0.52, '#ffd27a');
    });
  }

  flame(x: number, y: number, h: number, seed: number) {
    if (h <= 0.03) return;
    this.add(x + y, () => {
      const [ox, oy] = this.p(x, y, this.lift(x, y));
      const lean = Math.sin(this.t * 8 + seed) * 0.05;
      for (const [s, left, right] of [
        [1, '#ff7a35', '#d94f1e'],
        [0.5, '#ffd98a', '#ffb347'],
      ] as [number, string, string][]) {
        const w = 0.2 * s;
        const top = oy - 0.75 * h * (s === 1 ? 1 : 0.55);
        this.poly(
          [
            [ox - w, oy],
            [ox, oy + w * 0.5],
            [ox + lean, top],
          ],
          left,
        );
        this.poly(
          [
            [ox + w, oy],
            [ox, oy + w * 0.5],
            [ox + lean, top],
          ],
          right,
        );
      }
    });
  }

  peg(x: number, y: number, u: number, color: string) {
    if (u <= 0) return;
    this.add(x + y, () => {
      const [ox, oy] = this.p(x, y, this.lift(x, y));
      this.drum(ox, oy, 0.14, 0.1, 0.32 * u, shade(color, -0.25));
    });
  }

  chain(a: Pt, b: Pt, u: number, sag: number, color: string) {
    if (u <= 0) return;
    this.add((a[0] + a[1] + b[0] + b[1]) / 2 + (a[0] + a[1] > b[0] + b[1] ? 0.4 : -0.4), () => {
      const { ctx } = this;
      const at = (s: number): Pt =>
        this.p(
          lerp(a[0], b[0], s),
          lerp(a[1], b[1], s),
          lerp(0.36, 0.42, s) - Math.sin(Math.PI * s) * sag,
        );
      const n = 9;
      for (const [tint, w] of [
        [DARK, 0.12],
        [color, 0.06],
      ] as [string, number][]) {
        ctx.strokeStyle = tint;
        ctx.lineWidth = w;
        for (let j = 0; j < n * u; j++) {
          const [x, y] = at((j + 0.5) / n);
          const [nx, ny] = at((j + 0.8) / n);
          ctx.beginPath();
          ctx.ellipse(x, y, 0.1, j % 2 ? 0.06 : 0.018, Math.atan2(ny - y, nx - x), 0, 7);
          ctx.stroke();
        }
      }
    });
  }

  /** Belt of links around the captive. */
  belt(x: number, y: number, alpha: number, color: string) {
    if (alpha <= 0) return;
    this.add(x + y + 0.2, () => {
      const { ctx } = this;
      const [ox, oy] = this.p(x, y, this.lift(x, y) + 0.36);
      ctx.globalAlpha = alpha;
      for (const [tint, w] of [
        [DARK, 0.15],
        [color, 0.08],
      ] as [string, number][]) {
        ctx.strokeStyle = tint;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.ellipse(ox, oy, 0.38, 0.17, 0, 0, Math.PI);
        ctx.stroke();
      }
    });
  }

  sword(x: number, y: number, z: number, rot: number, depth = 0.15) {
    this.add(x + y + depth, () => {
      const { ctx } = this;
      ctx.translate(...this.p(x, y, z));
      ctx.rotate(rot);
      this.poly(
        [
          [0.1, -0.055],
          [0.62, -0.055],
          [0.76, 0],
          [0.1, 0],
        ],
        '#eef3f6',
      );
      this.poly(
        [
          [0.1, 0],
          [0.76, 0],
          [0.62, 0.055],
          [0.1, 0.055],
        ],
        '#a9b6be',
      );
      this.poly(
        [
          [0.05, -0.16],
          [0.13, -0.16],
          [0.13, 0.16],
          [0.05, 0.16],
        ],
        '#b58a52',
      );
      this.poly(
        [
          [-0.12, -0.045],
          [0.05, -0.045],
          [0.05, 0.045],
          [-0.12, 0.045],
        ],
        '#7d5b33',
      );
    });
  }

  /** Thought cloud with the order inside: a sword and an arrow down. */
  thought(x: number, y: number, u: number, color: string) {
    if (u <= 0) return;
    this.add(60, () => {
      const { ctx } = this;
      ctx.translate(...this.p(x, y, 1.5));
      ctx.scale(u, u);
      this.oval(0.22, -0.05, 0.07, 0.07, LIGHT, color);
      this.oval(0.36, -0.24, 0.11, 0.11, LIGHT, color);
      const puff = Array.from({ length: 48 }, (_, j): Pt => {
        const a = (j / 48) * Math.PI * 2;
        const r = 1 + Math.abs(Math.sin(a * 4)) * 0.13;
        return [0.85 + Math.cos(a) * 0.72 * r, -0.85 + Math.sin(a) * 0.45 * r];
      });
      this.poly(puff, LIGHT, color, 0.07);
      ctx.save();
      ctx.translate(0.6, -1.12);
      ctx.rotate(Math.PI / 2);
      this.poly(
        [
          [0.1, -0.05],
          [0.48, -0.05],
          [0.58, 0],
          [0.48, 0.05],
          [0.1, 0.05],
        ],
        '#7f8d96',
      );
      this.poly(
        [
          [0.04, -0.13],
          [0.11, -0.13],
          [0.11, 0.13],
          [0.04, 0.13],
        ],
        '#8a6536',
      );
      this.poly(
        [
          [-0.08, -0.04],
          [0.04, -0.04],
          [0.04, 0.04],
          [-0.08, 0.04],
        ],
        '#8a6536',
      );
      ctx.restore();
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.1;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(1.12, -1.08);
      ctx.lineTo(1.12, -0.64);
      ctx.moveTo(0.96, -0.8);
      ctx.lineTo(1.12, -0.62);
      ctx.lineTo(1.28, -0.8);
      ctx.stroke();
    });
  }

  // ---- plates ---------------------------------------------------------------

  text(x: number, y: number, value: string, size: number, color: string, alpha = 1) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.scale(0.01, 0.01);
    ctx.font = `800 ${Math.round(size * 100)}px Onest, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value, 0, 0);
    ctx.restore();
  }

  textWidth(value: string, size: number) {
    this.ctx.save();
    this.ctx.font = `800 ${Math.round(size * 100)}px Onest, system-ui, sans-serif`;
    const w = this.ctx.measureText(value).width / 100;
    this.ctx.restore();
    return w;
  }

  private card(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
    edge?: string,
  ) {
    const { ctx } = this;
    for (const [dy, tint] of [
      [0.06, '#00000059'],
      [0, color],
    ] as [number, string][]) {
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h / 2 + dy, w, h, r);
      ctx.fill();
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 0.05;
      ctx.stroke();
    }
  }

  private tag(x: number, y: number, w: number, h: number, color: string) {
    const l = x - w / 2;
    const r = x + w / 2;
    for (const [dy, tint] of [
      [0.06, '#00000059'],
      [0, '#2b2622'],
    ] as [number, string][]) {
      this.poly(
        [
          [l, y - h / 2 + dy],
          [r + 0.15, y - h / 2 + dy],
          [r, y + dy],
          [r + 0.15, y + h / 2 + dy],
          [l, y + h / 2 + dy],
        ],
        tint,
      );
    }
    this.poly(
      [
        [l, y - h / 2],
        [l + 0.11, y - h / 2],
        [l + 0.11, y + h / 2],
        [l, y + h / 2],
      ],
      color,
    );
  }

  /** Isometric-looking die whose silhouette tells the number of sides. */
  private die(x: number, y: number, sides: number, r: number, color: string) {
    const edge = shade(color, -0.55);
    if (sides === 6) {
      const k = r * 0.9;
      this.poly(
        [
          [x - k, y - k * 0.5],
          [x, y],
          [x, y + k],
          [x - k, y + k * 0.5],
        ],
        shade(color, -0.1),
        edge,
        0.025,
      );
      this.poly(
        [
          [x + k, y - k * 0.5],
          [x, y],
          [x, y + k],
          [x + k, y + k * 0.5],
        ],
        shade(color, -0.32),
        edge,
        0.025,
      );
      this.poly(
        [
          [x - k, y - k * 0.5],
          [x, y - k],
          [x + k, y - k * 0.5],
          [x, y],
        ],
        shade(color, 0.25),
        edge,
        0.025,
      );
    } else {
      this.poly(
        [
          [x - r, y + r * 0.6],
          [x, y + r],
          [x, y - r],
        ],
        shade(color, 0.1),
        edge,
        0.025,
      );
      this.poly(
        [
          [x + r, y + r * 0.6],
          [x, y + r],
          [x, y - r],
        ],
        shade(color, -0.3),
        edge,
        0.025,
      );
    }
  }

  damage(x: number, y: number, dice: string, kind: string, color: string, age: number, life = 2.1) {
    if (age < 0 || age > life) return;
    this.add(100 + y, () => {
      const { ctx } = this;
      const [ox, oy] = this.p(x, y, 1.95 + easeOut(clamp01(age / 0.3)) * 0.12);
      ctx.globalAlpha = clamp01((life - age) / 0.3);
      ctx.translate(ox, oy);
      const s = 0.6 + 0.4 * easeOut(clamp01(age / 0.15));
      ctx.scale(s, s);
      this.damagePlate(dice, kind, color);
    });
  }

  damagePlate(dice: string, kind: string, color: string) {
    if (this.plates === 'chips') {
      this.card(0, 0, this.textWidth(dice, 0.4) + 0.4, 0.6, 0.16, color);
      this.text(0, 0.03, dice, 0.4, DARK);
    } else if (this.plates === 'dice') {
      const [count, sides] = dice.split('d').map(Number);
      const w = count * 0.4 + this.textWidth(dice, 0.27) + 0.4;
      this.card(0, 0, w, 0.58, 0.12, '#2b2622', color);
      for (let j = 0; j < count; j++) this.die(-w / 2 + 0.33 + j * 0.4, 0, sides, 0.18, color);
      this.text(w / 2 - 0.16 - this.textWidth(dice, 0.27) / 2, 0.02, dice, 0.27, LIGHT);
    } else {
      const w = Math.max(this.textWidth(dice, 0.37), this.textWidth(kind, 0.2)) + 0.46;
      this.tag(0, 0, w, 0.78, color);
      this.text(0.06, -0.14, dice, 0.37, LIGHT);
      this.text(0.06, 0.2, kind, 0.2, LIGHT, 0.75);
    }
  }

  status(x: number, y: number, label: string, color: string, alpha: number) {
    if (alpha <= 0) return;
    this.add(101 + y, () => {
      this.ctx.globalAlpha = alpha;
      this.ctx.translate(...this.p(x, y, -0.8));
      this.statusPlate(label, color);
    });
  }

  statusPlate(label: string, color: string) {
    const { ctx } = this;
    const w = this.textWidth(label, 0.28);
    if (this.plates === 'chips') {
      this.card(0, 0, w + 0.46, 0.5, 0.25, '#2b2622', color);
      this.text(0, 0.02, label, 0.28, LIGHT);
    } else if (this.plates === 'dice') {
      const full = w + 0.86;
      const lx = -full / 2 + 0.32;
      this.card(0, 0, full, 0.56, 0.12, '#2b2622');
      this.oval(lx, 0, 0.21, 0.21, color);
      ctx.strokeStyle = ctx.fillStyle = DARK;
      ctx.lineWidth = 0.045;
      if (label.startsWith('Обездвиж')) {
        ctx.beginPath();
        ctx.arc(lx, -0.03, 0.065, Math.PI, 0);
        ctx.stroke();
        ctx.fillRect(lx - 0.1, -0.03, 0.2, 0.14);
      } else {
        this.poly(
          [
            [lx - 0.1, -0.1],
            [lx + 0.1, -0.1],
            [lx + 0.09, 0.03],
            [lx, 0.13],
            [lx - 0.09, 0.03],
          ],
          DARK,
        );
      }
      this.text(0.18, 0.02, label, 0.28, LIGHT);
    } else {
      this.tag(0, 0, w + 0.42, 0.5, color);
      this.text(0.05, 0.02, label, 0.28, LIGHT);
    }
  }

  say(x: number, y: number, label: string, color: string, alpha: number) {
    if (alpha <= 0) return;
    this.add(102, () => {
      this.ctx.globalAlpha = alpha;
      this.ctx.translate(...this.p(x, y, 2.35));
      this.sayPlate(label, color);
    });
  }

  sayPlate(label: string, color: string) {
    const w = this.textWidth(label, 0.33) + 0.6;
    const round = { chips: 0.3, dice: 0.12, tags: 0.03 }[this.plates];
    this.poly(
      [
        [-0.14, 0.2],
        [0.18, 0.2],
        [0.02, 0.6],
      ],
      LIGHT,
    );
    this.card(0, 0, w, 0.66, round, LIGHT, this.plates === 'chips' ? color : undefined);
    this.poly(
      [
        [-0.12, 0.27],
        [0.16, 0.27],
        [0.02, 0.58],
      ],
      LIGHT,
    );
    if (this.plates === 'tags') {
      this.poly(
        [
          [-w / 2, 0.25],
          [w / 2, 0.25],
          [w / 2, 0.33],
          [-w / 2, 0.33],
        ],
        color,
      );
    }
    this.text(0, 0.02, label, 0.33, DARK);
  }

  /** Spell name with its cost, fixed to the frame. */
  title(name: string, actions: number, will: number, color: string) {
    const { ctx } = this;
    const px = this.width / 16;
    ctx.setTransform(px, 0, 0, px, 0, 0);
    const size = 0.42;
    const w = this.textWidth(name, size);
    const total = actions + will;
    const pips = (x: number, y: number) => {
      for (let j = 0; j < total; j++) {
        const isWill = j >= actions;
        ctx.save();
        ctx.translate(x + j * 0.38, y);
        ctx.globalAlpha *= 0.3 + 0.7 * seg(this.t, 1.1 + j * 0.2, 1.25 + j * 0.2);
        if (isWill) this.oval(0, 0, 0.13, 0.13, '#6aa9ee');
        else
          this.poly(
            [
              [0, -0.16],
              [0.16, 0],
              [0, 0.16],
              [-0.16, 0],
            ],
            LIGHT,
          );
        ctx.restore();
      }
    };
    if (this.plates === 'chips') {
      const full = w + total * 0.38 + 0.9;
      this.card(0.4 + full / 2, 0.8, full, 0.78, 0.2, '#2b2622');
      this.text(0.75 + w / 2, 0.83, name, size, LIGHT);
      pips(1.1 + w, 0.81);
    } else if (this.plates === 'dice') {
      ctx.fillStyle = '#2b2622';
      ctx.fillRect(0, 0, 16, 0.95);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0.95, 16, 0.07);
      this.text(0.5 + w / 2, 0.5, name, size, LIGHT);
      pips(16 - total * 0.38 - 0.05, 0.48);
    } else {
      this.tag(0.5 + (w + 0.45) / 2, 0.82, w + 0.45, 0.74, color);
      this.text(0.77 + w / 2, 0.85, name, size, LIGHT);
      pips(w + 1.65, 0.83);
    }
  }
}
