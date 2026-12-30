/**
 * Signs for the price of a spell. Plain path data, so the page (SVG) and the demo
 * canvas (`new Path2D(d)`) can draw exactly the same shapes. Every sign is 20 units tall.
 *
 * All signs share one idea: a core on the left and marks that spread from it, one per
 * point. The drawing is our own; the icon font of Pathfinder belongs to Paizo.
 */
export interface Glyph {
  d: string;
  width: number;
}

export type SignKind = 'action' | 'will' | 'reaction';

export const GLYPH_HEIGHT = 20;

const n = (value: number) => Number(value.toFixed(2));
const poly = (x: number, points: [number, number][]) =>
  `M${points.map(([px, py]) => `${n(x + px)} ${n(py)}`).join('L')}Z`;
const row = (count: number, step: number, draw: (x: number) => string) =>
  Array.from({ length: count }, (_, j) => draw(j * step)).join('');
const dot = (r: number) => `M0 10A${r} ${r} 0 1 1 ${2 * r} 10A${r} ${r} 0 1 1 0 10Z`;

// Actions are flat-cut arrows, Will is waves, a reaction turns back around its core.
const SIGNS: Record<SignKind, (count: number) => Glyph> = {
  action: (count) => ({
    d:
      dot(3.3) +
      row(count, 9.6, (x) =>
        poly(x + 3.6, [
          [0, 0],
          [6.6, 0],
          [14.4, 10],
          [6.6, 20],
          [0, 20],
          [7.8, 10],
        ]),
      ),
    width: 18 + (count - 1) * 9.6,
  }),
  will: (count) => ({
    d: `${dot(3.4)}M2.04 3.95A10 10 0 1 1 2.04 16.05A6.2 6.2 0 1 0 2.04 3.95Z${row(
      count - 1,
      9.6,
      (x) =>
        `M${n(x + 17.86)} .15A10 10 0 1 1 ${n(x + 17.86)} 19.85A12.6 12.6 0 0 0 ${n(x + 17.86)} .15Z`,
    )}`,
    width: 20 + (count - 1) * 9.6,
  }),
  reaction: () => ({
    d:
      'M6.7 10A3.3 3.3 0 1 1 13.3 10A3.3 3.3 0 1 1 6.7 10Z' +
      'M0.94 5.77A10 10 0 1 1 12.08 19.78L11.25 15.87A6 6 0 1 0 4.56 7.46Z' +
      'M2.6 17.8L11.4 13.9V21.7Z',
    width: 20,
  }),
};

export const signGlyph = (kind: SignKind, count: number) => SIGNS[kind](Math.max(1, count));
