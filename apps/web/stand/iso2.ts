import { clamp01, easeOut, hash, lerp } from '../src/features/spell-demo/timing';
import { Iso, shade, SIZE, type Pt } from './iso';

/** Second round: plain cubes with captions, thick tiles, light that belongs to magic only. */

export type LightKind = 'shot' | 'field' | 'neon';
export type TileKind = 'thick' | 'pillar' | 'relief';
export type NameKind = 'tag' | 'text' | 'health';

export interface Look {
  light: LightKind;
  tiles: TileKind;
  names: NameKind;
  eyes: boolean;
}

interface Light {
  x: number;
  y: number;
  z: number;
  color: string;
  power: number;
}

const TILE = ['#454049', '#4e4852'];
const FIRE = ['#fff2c4', '#ffc14d', '#ff7a1f', '#c93a12'];

export function mix(a: string, b: string, u: number): string {
  const k = clamp01(u);
  const parts = [1, 3, 5].map((at) => {
    const from = parseInt(a.slice(at, at + 2), 16);
    const to = parseInt(b.slice(at, at + 2), 16);
    return Math.round(lerp(from, to, k))
      .toString(16)
      .padStart(2, '0');
  });
  return `#${parts.join('')}`;
}

const alphaHex = (u: number) =>
  Math.round(clamp01(u) * 255)
    .toString(16)
    .padStart(2, '0');

export class Iso2 extends Iso {
  private lights: Light[] = [];
  /** Extra colour of a tile: burning, enchanted. */
  tint: (x: number, y: number) => [string, number] | null = () => null;

  constructor(
    ctx: CanvasRenderingContext2D,
    width: number,
    t: number,
    readonly look: Look,
  ) {
    super(ctx, width, t, 'slate', 'solid', 'tags');
  }

  /** Register lights before drawing tiles: they colour the board and the cubes. */
  lamp(x: number, y: number, z: number, color: string, power: number) {
    if (power > 0.01) this.lights.push({ x, y, z, color, power });
  }

  private lit(color: string, x: number, y: number, z = 0): string {
    if (this.look.light === 'shot') return color;
    const gain = this.look.light === 'neon' ? 1.5 : 0.95;
    let out = color;
    for (const l of this.lights) {
      const d2 = (l.x - x) ** 2 + (l.y - y) ** 2 + (l.z - z) ** 2;
      out = mix(out, l.color, Math.min(0.75, (l.power * gain) / (1 + d2 * 0.9)));
    }
    return out;
  }

  /** Uneven board for the relief variant; purely decorative, a few centimetres. */
  private step(cx: number, cy: number) {
    return this.look.tiles === 'relief' ? Math.floor(hash(cx * 7 + cy, 4) * 3) * 0.13 : 0;
  }

  top(x: number, y: number) {
    return this.lift(x, y) + this.step(Math.floor(x), Math.floor(y));
  }

  tiles() {
    const deep = { thick: 0.7, pillar: 1.7, relief: 0.8 }[this.look.tiles];
    const gap = 0.045;
    for (let x = 0; x < SIZE; x++) {
      for (let y = 0; y < SIZE; y++) {
        this.add(x + y - 100, () => {
          const z = this.top(x + 0.5, y + 0.5);
          let color = this.lit(TILE[(x + y) % 2], x + 0.5, y + 0.5, z);
          const extra = this.tint(x + 0.5, y + 0.5);
          if (extra) color = mix(color, extra[0], extra[1]);
          const a = x + gap;
          const b = y + gap;
          const c = x + 1 - gap;
          const d = y + 1 - gap;
          const side = (p: Pt, q: Pt, tone: number) => {
            const [px, py] = this.p(...p, z);
            const [qx, qy] = this.p(...q, z);
            const h = deep * 0.8;
            const g = this.ctx.createLinearGradient(0, Math.min(py, qy), 0, Math.max(py, qy) + h);
            g.addColorStop(0, shade(color, tone));
            g.addColorStop(1, shade(TILE[0], this.look.tiles === 'pillar' ? -0.92 : -0.72));
            this.ctx.fillStyle = g;
            this.ctx.beginPath();
            this.ctx.moveTo(px, py);
            this.ctx.lineTo(qx, qy);
            this.ctx.lineTo(qx, qy + h);
            this.ctx.lineTo(px, py + h);
            this.ctx.fill();
          };
          side([a, d], [c, d], -0.32);
          side([c, d], [c, b], -0.52);
          this.poly([this.p(a, b, z), this.p(c, b, z), this.p(c, d, z), this.p(a, d, z)], color);
          // Bevel catching the light along the two far edges.
          this.ctx.strokeStyle = shade(color, 0.22);
          this.ctx.lineWidth = 0.025;
          this.ctx.beginPath();
          this.ctx.moveTo(...this.p(a, d, z));
          this.ctx.lineTo(...this.p(a, b, z));
          this.ctx.lineTo(...this.p(c, b, z));
          this.ctx.stroke();
        });
      }
    }
  }

  /** Area as one contour around all its tiles, with a faint fill. */
  area(x: number, y: number, r: number, color: string, alpha: number, grow = 1) {
    if (alpha <= 0) return;
    const inside = (cx: number, cy: number) =>
      cx >= 0 &&
      cy >= 0 &&
      cx < SIZE &&
      cy < SIZE &&
      Math.hypot(cx + 0.5 - x, cy + 0.5 - y) <= Math.min(r + 0.3, grow * (r + 0.8));
    for (let cx = 0; cx < SIZE; cx++) {
      for (let cy = 0; cy < SIZE; cy++) {
        if (!inside(cx, cy)) continue;
        this.add(cx + cy - 60, () => {
          const { ctx } = this;
          const z = this.top(cx + 0.5, cy + 0.5) + 0.01;
          const q = (a: number, b: number) => this.p(cx + a, cy + b, z);
          ctx.globalAlpha = alpha;
          this.poly([q(0.04, 0.04), q(0.96, 0.04), q(0.96, 0.96), q(0.04, 0.96)], `${color}2e`);
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.075;
          ctx.lineCap = 'round';
          if (this.look.light === 'neon') {
            ctx.shadowColor = color;
            ctx.shadowBlur = (0.35 * this.width) / 16;
          }
          for (const [nx, ny, from, to] of [
            [0, -1, q(0.04, 0.04), q(0.96, 0.04)],
            [1, 0, q(0.96, 0.04), q(0.96, 0.96)],
            [0, 1, q(0.96, 0.96), q(0.04, 0.96)],
            [-1, 0, q(0.04, 0.96), q(0.04, 0.04)],
          ] as [number, number, Pt, Pt][]) {
            if (inside(cx + nx, cy + ny)) continue;
            ctx.beginPath();
            ctx.moveTo(...from);
            ctx.lineTo(...to);
            ctx.stroke();
          }
        });
      }
    }
  }

  /** Soft additive light; `flat` squashes it onto the ground. */
  glow(
    x: number,
    y: number,
    z: number,
    r: number,
    color: string,
    alpha: number,
    depth = 40,
    flat = false,
  ) {
    if (alpha <= 0.01 || r <= 0) return;
    this.add(depth, () => {
      const { ctx } = this;
      ctx.translate(...this.p(x, y, z));
      if (flat) ctx.scale(1, 0.5);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      const a = alpha * (this.look.light === 'neon' ? 1 : 0.75);
      g.addColorStop(0, color + alphaHex(a));
      g.addColorStop(0.35, color + alphaHex(a * 0.4));
      g.addColorStop(1, `${color}00`);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    });
  }

  /** Plain cube of the team colour with its caption above. */
  cube(
    x: number,
    y: number,
    color: string,
    name: string,
    o: { hit?: number; dx?: number; calm?: boolean; hp?: number; label?: number } = {},
  ) {
    const { hit = -9, dx = 0, calm = false, hp = 1, label = 1 } = o;
    const age = this.t - hit;
    const shake = age >= 0 && age < 0.45 ? Math.sin(age * 38) * 0.09 * (1 - age / 0.45) : 0;
    const w = 0.35;
    const h = 0.72;
    this.add(x + y + 0.1, () => {
      const { ctx } = this;
      const z = this.top(x, y);
      const ox = shake + dx;
      const [gx, gy] = this.p(x, y, z);
      ctx.translate(ox, 0);
      this.poly(
        [
          [gx - 0.52, gy + 0.02],
          [gx, gy - 0.24],
          [gx + 0.52, gy + 0.02],
          [gx, gy + 0.3],
        ],
        '#00000055',
      );
      const body =
        age >= 0 && age < 0.12 ? '#ffffff' : mix(color, this.lit(color, x, y, z + 0.4), 0.55);
      const q = (a: number, b: number, up: number) => this.p(x + a, y + b, z + up);
      this.poly([q(-w, w, h), q(w, w, h), q(w, w, 0), q(-w, w, 0)], shade(body, -0.14));
      this.poly([q(w, -w, h), q(w, w, h), q(w, w, 0), q(w, -w, 0)], shade(body, -0.4));
      this.poly([q(-w, -w, h), q(w, -w, h), q(w, w, h), q(-w, w, h)], shade(body, 0.2));
      if (this.look.eyes) {
        // Eyes sit on the left visible face and are sheared with it.
        for (const a of [-0.13, 0.13]) {
          const [ex, ey] = q(a, w, h * 0.62);
          ctx.fillStyle = '#171310';
          ctx.save();
          ctx.translate(ex, ey);
          ctx.transform(1, 0.5, 0, 1, 0, 0);
          ctx.fillRect(-0.035, calm ? 0 : -0.08, 0.07, calm ? 0.035 : 0.16);
          ctx.restore();
        }
      }
    });
    this.add(90 + (x + y) / 100, () => {
      const { ctx } = this;
      ctx.globalAlpha = label;
      ctx.translate(...this.p(x, y, this.top(x, y) + 1.36));
      const size = 0.35;
      const tw = this.textWidth(name, size);
      if (this.look.names === 'text') {
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = (0.12 * this.width) / 16;
        this.text(0, 0, name, size, shade(color, 0.35));
        return;
      }
      const tall = this.look.names === 'health' ? 0.72 : 0.52;
      ctx.fillStyle = '#1d1a1fe6';
      ctx.beginPath();
      ctx.roundRect(-tw / 2 - 0.17, -tall / 2, tw + 0.34, tall, 0.07);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillRect(-tw / 2 - 0.17, -tall / 2, 0.07, tall);
      this.text(0.03, this.look.names === 'health' ? -0.11 : 0.02, name, size, '#f5f4f2');
      if (this.look.names === 'health') {
        ctx.fillStyle = '#ffffff2e';
        ctx.fillRect(-tw / 2, 0.17, tw, 0.1);
        ctx.fillStyle = '#e65a5a';
        ctx.fillRect(-tw / 2, 0.17, tw * hp, 0.1);
      }
    });
  }

  /** Glowing comet: hot core, colour shell and a smooth tail along the path. */
  comet(path: (u: number) => [number, number, number], u: number, r: number, tones: string[]) {
    if (r <= 0) return;
    const [x, y, z] = path(u);
    const [hot, warm, main, dark] = tones;
    this.glow(x, y, this.top(x, y) + 0.02, r * 4.5, main, 0.45 * (1 - clamp01(z / 4)), -50, true);
    this.add(41, () => {
      const { ctx } = this;
      ctx.globalCompositeOperation = 'lighter';
      const n = 26;
      for (let j = n; j >= 1; j--) {
        const past = u - j * 0.014;
        if (past < 0) continue;
        const k = 1 - j / n;
        const [px, py] = this.p(...path(past));
        ctx.fillStyle = mix(dark, warm, k) + alphaHex(0.12 + k * 0.4);
        ctx.beginPath();
        ctx.arc(px, py + Math.sin(this.t * 30 + j) * 0.03 * (1 - k), r * (0.15 + k * 0.8), 0, 7);
        ctx.fill();
      }
    });
    this.glow(x, y, z, r * (this.look.light === 'neon' ? 6 : 4.2), main, 0.85, 42);
    this.add(43, () => {
      const { ctx } = this;
      const [ox, oy] = this.p(x, y, z);
      const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, hot);
      g.addColorStop(0.75, warm);
      g.addColorStop(1, main);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, 7);
      ctx.fill();
    });
  }

  /** Living flame made of soft rising blobs. */
  fire(x: number, y: number, power: number, seed: number) {
    if (power <= 0.02) return;
    this.add(x + y + 0.05, () => {
      const { ctx } = this;
      const [ox, oy] = this.p(x, y, this.top(x, y));
      ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 9; j++) {
        const u = (((this.t * 1.5 + j / 9 + hash(seed, 1)) % 1) + 1) % 1;
        const rise = u * 0.95 * power;
        const r = 0.21 * power * (1 - u) ** 0.7 + 0.02;
        const px = ox + Math.sin(this.t * 6 + seed + u * 5) * 0.09 * u;
        ctx.fillStyle = mix(FIRE[1], FIRE[3], u * 1.3) + alphaHex(0.5 * (1 - u));
        ctx.beginPath();
        ctx.ellipse(px, oy - rise, r, r * 1.35, 0, 0, 7);
        ctx.fill();
      }
    });
  }

  /** Ring of force running over the ground, plus sparks thrown along ballistic arcs. */
  shock(x: number, y: number, r: number, age: number, color: string, sparks = 16) {
    if (age < 0) return;
    const u = clamp01(age / 0.55);
    if (u < 1) {
      this.add(39, () => {
        const { ctx } = this;
        ctx.translate(...this.p(x, y, 0.1));
        ctx.globalAlpha = 1 - u;
        ctx.strokeStyle = color;
        ctx.lineWidth = 0.16 * (1 - u) + 0.03;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.13 * easeOut(u), r * 0.565 * easeOut(u), 0, 0, 7);
        ctx.stroke();
      });
    }
    if (age > 1.1) return;
    this.add(44, () => {
      const { ctx } = this;
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let j = 0; j < sparks; j++) {
        const a = hash(j, 11) * Math.PI * 2;
        const speed = 1 + hash(j, 12) * 1.9;
        const up = 2 + hash(j, 13) * 2.4;
        const at = (s: number): Pt =>
          this.p(
            x + Math.cos(a) * speed * s,
            y + Math.sin(a) * speed * s,
            Math.max(0, up * s - 4.4 * s * s),
          );
        ctx.strokeStyle = color + alphaHex(1 - age / 1.1);
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        ctx.moveTo(...at(Math.max(0, age - 0.05)));
        ctx.lineTo(...at(age));
        ctx.stroke();
      }
    });
  }

  /** Crack in a tile from which magic comes out. */
  rift(x: number, y: number, u: number, color: string) {
    if (u <= 0) return;
    this.glow(x, y, this.top(x, y), 0.6 * u, color, 0.7 * u, x + y - 40, true);
    this.add(x + y - 39, () => {
      const [ox, oy] = this.p(x, y, this.top(x, y) + 0.01);
      const w = 0.24 * u;
      this.poly(
        [
          [ox - w, oy],
          [ox - 0.04, oy - 0.05],
          [ox + w, oy - 0.02],
          [ox + 0.05, oy + 0.06],
        ],
        '#ffffff',
      );
    });
  }

  /** Links of solid light; a chain sags until it is pulled tight. */
  links(a: Pt, b: Pt, u: number, sag: number, color: string) {
    if (u <= 0) return;
    const front = a[0] + a[1] > b[0] + b[1];
    this.add(b[0] + b[1] + (front ? 0.5 : -0.3), () => {
      const { ctx } = this;
      const za = this.top(...a);
      const zb = this.top(...b);
      const at = (s: number): Pt =>
        this.p(
          lerp(a[0], b[0], s),
          lerp(a[1], b[1], s),
          lerp(za, zb + 0.36, s) + Math.sin(Math.PI * s) * (0.12 - sag),
        );
      const n = 10;
      if (this.look.light !== 'shot') {
        ctx.shadowColor = color;
        ctx.shadowBlur = ((this.look.light === 'neon' ? 0.45 : 0.2) * this.width) / 16;
      }
      for (let j = 0; j < n * u; j++) {
        const [x, y] = at((j + 0.5) / n);
        const [nx, ny] = at((j + 0.9) / n);
        const angle = Math.atan2(ny - y, nx - x);
        for (const [tint, w] of [
          [color, 0.085],
          ['#ffffff', 0.03],
        ] as [string, number][]) {
          ctx.strokeStyle = tint;
          ctx.lineWidth = w;
          ctx.beginPath();
          if (j % 2) ctx.ellipse(x, y, 0.12, 0.065, angle, 0, 7);
          else {
            ctx.moveTo(x - Math.cos(angle) * 0.1, y - Math.sin(angle) * 0.1);
            ctx.lineTo(x + Math.cos(angle) * 0.1, y + Math.sin(angle) * 0.1);
          }
          ctx.stroke();
        }
      }
    });
  }

  /** Two bands of light across the visible faces of a cube. */
  bands(x: number, y: number, alpha: number, color: string, dx = 0) {
    if (alpha <= 0) return;
    this.add(x + y + 0.2, () => {
      const { ctx } = this;
      const z = this.top(x, y);
      ctx.translate(dx, 0);
      ctx.globalAlpha = alpha;
      ctx.lineJoin = 'round';
      if (this.look.light !== 'shot') {
        ctx.shadowColor = color;
        ctx.shadowBlur = (0.25 * this.width) / 16;
      }
      const w = 0.36;
      for (const up of [0.24, 0.48]) {
        for (const [tint, width] of [
          [color, 0.1],
          ['#ffffff', 0.035],
        ] as [string, number][]) {
          ctx.strokeStyle = tint;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(...this.p(x - w, y + w, z + up));
          ctx.lineTo(...this.p(x + w, y + w, z + up));
          ctx.lineTo(...this.p(x + w, y - w, z + up));
          ctx.stroke();
        }
      }
    });
  }

  /** Rings of sound travelling towards the target. */
  waves(a: Pt, b: Pt, z: number, t: number, color: string) {
    for (let j = 0; j < 4; j++) {
      const u = clamp01((t - j * 0.16) / 0.75);
      if (u <= 0 || u >= 1) continue;
      const x = lerp(a[0], b[0], u);
      const y = lerp(a[1], b[1], u);
      this.glow(x, y, z, 0.7, color, 0.35 * Math.sin(Math.PI * u), 40);
      this.add(41, () => {
        const { ctx } = this;
        ctx.translate(...this.p(x, y, z));
        ctx.globalAlpha = Math.sin(Math.PI * u);
        for (const [tint, w] of [
          [color, 0.1],
          ['#ffffff', 0.03],
        ] as [string, number][]) {
          ctx.strokeStyle = tint;
          ctx.lineWidth = w;
          ctx.beginPath();
          ctx.ellipse(0, 0, 0.13 + u * 0.1, 0.32 + u * 0.16, 0, -1.3, 1.3);
          ctx.stroke();
        }
      });
    }
  }
}
