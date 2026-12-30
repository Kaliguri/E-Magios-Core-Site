import { createContext, useContext } from 'react';
import {
  GLYPH_HEIGHT,
  actionGlyph,
  reactionGlyph,
  willGlyph,
  type Glyph,
  type ReactionStyle,
  type WillStyle,
} from './paths';

/** Drawing of the signs; switched on the stand until one of them is chosen. */
export const GlyphStyleContext = createContext<{ will: WillStyle; reaction: ReactionStyle }>({
  will: 'waves',
  reaction: 'hook',
});

/** Sized by `font-size`, coloured by `color`. */
function Sign({ glyph, label }: { glyph: Glyph; label: string }) {
  return (
    <svg
      viewBox={`0 0 ${glyph.width} ${GLYPH_HEIGHT}`}
      height="1em"
      width={`${glyph.width / GLYPH_HEIGHT}em`}
      fill="currentColor"
      fillRule="evenodd"
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <path d={glyph.d} />
    </svg>
  );
}

const plural = (count: number, one: string, few: string, many: string) => {
  if (count % 10 === 1 && count % 100 !== 11) return one;
  return [2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100) ? few : many;
};
export const actionWords = (count: number) =>
  `${count} ${plural(count, 'действие', 'действия', 'действий')}`;

export function ActionSign({ count }: { count: number }) {
  return <Sign glyph={actionGlyph(count)} label={actionWords(count)} />;
}

export function WillSign({ count }: { count: number }) {
  const { will } = useContext(GlyphStyleContext);
  return <Sign glyph={willGlyph(count, will)} label={`Воля: ${count}`} />;
}

export function ReactionSign() {
  const { reaction } = useContext(GlyphStyleContext);
  return <Sign glyph={reactionGlyph(reaction)} label="Реакция" />;
}
