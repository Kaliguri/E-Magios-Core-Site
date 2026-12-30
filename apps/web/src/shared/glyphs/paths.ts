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
/** The same outline below the axis of the sign. */
const both = (x: number, points: [number, number][]) =>
  poly(x, points) +
  poly(
    x,
    points.map(([px, py]): [number, number] => [px, 20 - py]),
  );
const row = (count: number, step: number, draw: (x: number) => string) =>
  Array.from({ length: count }, (_, j) => draw(j * step)).join('');
const dot = (r: number) => `M0 10A${r} ${r} 0 1 1 ${2 * r} 10A${r} ${r} 0 1 1 0 10Z`;

export const SIGN_SETS = ['spark', 'feather', 'facet'] as const;
export type SignSet = (typeof SIGN_SETS)[number];

const SETS: Record<SignSet, Record<SignKind, (count: number) => Glyph>> = {
  // A round core. Actions are flat-cut arrows, Will is waves, a reaction turns back.
  spark: {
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
  },
  // Pairs of blades on both sides of the axis, like fletching or a fir branch.
  feather: {
    action: (count) => ({
      d:
        dot(2.9) +
        row(count, 9.4, (x) =>
          both(x + 2.4, [
            [0, 0],
            [5.2, 0.6],
            [14.6, 8.9],
            [7.2, 8.9],
          ]),
        ),
      width: 17 + (count - 1) * 9.4,
    }),
    will: (count) => {
      const petal = (x: number) =>
        `M${n(x)} 0C${n(x + 8.6)} 0 ${n(x + 13)} 3.6 ${n(x + 13)} 8.9L${n(x + 6.4)} 8.9C${n(x + 6.4)} 5 ${n(x + 4)} 2 ${n(x)} 0Z` +
        `M${n(x)} 20C${n(x + 8.6)} 20 ${n(x + 13)} 16.4 ${n(x + 13)} 11.1L${n(x + 6.4)} 11.1C${n(x + 6.4)} 15 ${n(x + 4)} 18 ${n(x)} 20Z`;
      return { d: dot(2.9) + row(count, 9, (x) => petal(x + 2)), width: 15 + (count - 1) * 9 };
    },
    // The same blades fly back to the core.
    reaction: () => ({
      d:
        dot(2.9) +
        row(2, 8, (x) =>
          both(x + 7.4, [
            [14.6, 0],
            [9.4, 0.6],
            [0, 8.9],
            [7.4, 8.9],
          ]),
        ),
      width: 30,
    }),
  },
  // Everything is cut from straight facets.
  facet: {
    action: (count) => ({
      d:
        poly(0, [
          [0, 5.6],
          [5.4, 10],
          [0, 14.4],
        ]) +
        row(count, 12, (x) =>
          poly(x + 2.4, [
            [0, 0],
            [5, 0],
            [15.4, 8.2],
            [15.4, 11.8],
            [5, 20],
            [0, 20],
            [6.4, 10],
          ]),
        ),
      width: 17.8 + (count - 1) * 12,
    }),
    will: (count) => ({
      d:
        poly(0, [
          [0, 10],
          [2, 6.6],
          [5, 6.6],
          [7, 10],
          [5, 13.4],
          [2, 13.4],
        ]) +
        row(count, 8.6, (x) =>
          poly(x + 2.6, [
            [0, 0],
            [7.4, 0],
            [13, 6],
            [13, 14],
            [7.4, 20],
            [0, 20],
            [7.2, 13],
            [7.2, 7],
          ]),
        ),
      width: 15.6 + (count - 1) * 8.6,
    }),
    reaction: () => ({
      d:
        poly(0, [
          [8.8, 8.9],
          [10.2, 6.5],
          [13, 6.5],
          [14.4, 8.9],
          [13, 11.3],
          [10.2, 11.3],
        ]) +
        poly(0, [
          [2, 0],
          [15, 0],
          [21, 6],
          [21, 11.8],
          [15.2, 17.6],
          [8, 17.6],
          [8, 20],
          [0, 15.4],
          [8, 10.6],
          [8, 13.4],
          [13.6, 13.4],
          [16.8, 10.2],
          [16.8, 7.4],
          [13.6, 4.2],
          [2, 4.2],
        ]),
      width: 21,
    }),
  },
};

export const signGlyph = (kind: SignKind, count: number, set: SignSet = 'feather') =>
  SETS[set][kind](Math.max(1, count));
