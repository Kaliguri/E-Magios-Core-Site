import { createContext, useContext } from 'react';
import { GLYPH_HEIGHT, signGlyph, type SignKind, type SignSet } from './paths';

/** Drawing of the signs; switched on the stand until one of the sets is chosen. */
export const SignSetContext = createContext<SignSet>('feather');

const plural = (count: number, one: string, few: string, many: string) => {
  if (count % 10 === 1 && count % 100 !== 11) return one;
  return [2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100) ? few : many;
};
export const actionWords = (count: number) =>
  `${count} ${plural(count, 'действие', 'действия', 'действий')}`;

const LABELS: Record<SignKind, (count: number) => string> = {
  action: actionWords,
  will: (count) => `Воля: ${count}`,
  reaction: () => 'Реакция',
};

/** Price sign, sized by `font-size` and coloured by `color`. */
export function Sign({ kind, count = 1 }: { kind: SignKind; count?: number }) {
  const { d, width } = signGlyph(kind, count, useContext(SignSetContext));
  const label = LABELS[kind](count);
  return (
    <svg
      viewBox={`0 0 ${width} ${GLYPH_HEIGHT}`}
      height="1em"
      width={`${width / GLYPH_HEIGHT}em`}
      fill="currentColor"
      overflow="visible"
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <path d={d} />
    </svg>
  );
}
