/**
 * Signs for the price of a spell. Plain path data, so the page (SVG) and the demo
 * canvas (`new Path2D(d)`) can draw exactly the same shapes. Every sign is 20 units tall.
 */
export interface Glyph {
  d: string;
  width: number;
}

/** Repeats a shape along the row. */
const row = (count: number, step: number, draw: (x: number) => string) =>
  Array.from({ length: count }, (_, j) => draw(j * step)).join('');
const n = (value: number) => Number(value.toFixed(2));

const HEIGHT = 20;
export const GLYPH_HEIGHT = HEIGHT;

/** A small rhombus followed by one chevron per action. */
export function actionGlyph(count: number): Glyph {
  const chevron = (x: number) =>
    `M${n(x + 10)} 0L${n(x + 20)} 10L${n(x + 10)} 20L${n(x + 5.3)} 15.3L${n(x + 10.6)} 10L${n(x + 5.3)} 4.7Z`;
  return { d: `M0 10L3.6 6.4L7.2 10L3.6 13.6Z${row(count, 12, chevron)}`, width: 8 + count * 12 };
}

export const WILL_STYLES = ['waves', 'flames', 'crystals'] as const;
export type WillStyle = (typeof WILL_STYLES)[number];

const WILL: Record<WillStyle, (count: number) => Glyph> = {
  // The round twin of the action sign: a core and one wave per point of Will.
  waves: (count) => {
    const wave = (x: number) =>
      `M${n(x + 17.86)} .15A10 10 0 1 1 ${n(x + 17.86)} 19.85A12.6 12.6 0 0 0 ${n(x + 17.86)} .15Z`;
    return {
      d: `M0 10A3.4 3.4 0 1 1 6.8 10A3.4 3.4 0 1 1 0 10ZM2.04 3.95A10 10 0 1 1 2.04 16.05A6.2 6.2 0 1 0 2.04 3.95Z${row(count - 1, 9.6, wave)}`,
      width: 20 + (count - 1) * 9.6,
    };
  },
  flames: (count) => ({
    d: row(
      count,
      14.5,
      (x) =>
        `M${n(x + 7.4)} 0C${n(x + 8.2)} 4.6 ${n(x + 13)} 7.4 ${n(x + 13)} 13C${n(x + 13)} 17 ${n(x + 10)} 20 ${n(x + 6.5)} 20C${n(x + 3)} 20 ${n(x)} 17 ${n(x)} 13.2C${n(x)} 9.8 ${n(x + 2.4)} 8 ${n(x + 2.8)} 4.8C${n(x + 4.4)} 6 ${n(x + 5)} 7.4 ${n(x + 5.1)} 9C${n(x + 7)} 6.8 ${n(x + 7.9)} 3.6 ${n(x + 7.4)} 0Z` +
        `M${n(x + 6.6)} 11.4C${n(x + 5.4)} 13 ${n(x + 4)} 14 ${n(x + 4)} 15.6C${n(x + 4)} 17 ${n(x + 5.1)} 18 ${n(x + 6.5)} 18C${n(x + 7.9)} 18 ${n(x + 9)} 17 ${n(x + 9)} 15.6C${n(x + 9)} 14 ${n(x + 7.6)} 13 ${n(x + 6.6)} 11.4Z`,
    ),
    width: count * 14.5 - 1.5,
  }),
  crystals: (count) => ({
    d: row(
      count,
      14,
      (x) =>
        `M${n(x + 6)} 0L${n(x + 12)} 4.8L${n(x + 12)} 5.4L${n(x)} 10.4L${n(x)} 4.8Z` +
        `M${n(x + 12)} 8.2L${n(x + 12)} 15.2L${n(x + 6)} 20L${n(x)} 15.2L${n(x)} 13.2Z`,
    ),
    width: count * 14 - 2,
  }),
};
export const willGlyph = (count: number, style: WillStyle = 'waves') => WILL[style](count);

export const REACTION_STYLES = ['hook', 'turn', 'bolt'] as const;
export type ReactionStyle = (typeof REACTION_STYLES)[number];

const REACTION: Record<ReactionStyle, Glyph> = {
  // A sweeping stroke that comes back.
  hook: {
    d: 'M0 8.4C2 2.6 7.6 0 13 0C19.4 0 24 3.8 24 9C24 14 19 17 12.4 17.2L13 20L1.6 15.4L11.4 9.4L11.8 12.4C16 12.4 18.8 11.4 18.8 8.8C18.8 5.8 15.6 3.6 11.4 3.6C7 3.6 3 5.2 0 8.4Z',
    width: 24,
  },
  // The same turn cut at the angles of the action sign.
  turn: {
    d: 'M3 0H16.6L25 7.8L16.6 15.6H10.4V20L0 13.3L10.4 6.6V11H14.6L18 7.8L14.6 4.6H3Z',
    width: 25,
  },
  // An action split by a sudden answer.
  bolt: {
    d: 'M11.4 0L20 8.6L12.2 7.8L14 3.6ZM10 0L10.9 .2L6.4 11H10.2L7.6 19.2L8 18L0 10ZM10 20L9.4 19.4L15.6 9.6L20 10Z',
    width: 20,
  },
};
export const reactionGlyph = (style: ReactionStyle = 'hook') => REACTION[style];
