import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import '@fontsource-variable/onest';
import type { Spell } from '@/entities/compendium/types';
import { KEYWORD_LINK_TYPES } from '@/features/db/linkifyEntities';
import type { EntityRef } from '@/features/db/useCompendiumIndex';
import { DiceProvider, DiceWidget } from '@/features/dice';
import { CARD_LAYOUTS, SpellCard, type CardLayout } from '@/features/spell-card/SpellCard';
import {
  CompendiumOverlayProvider,
  useCompendiumOverlay,
} from '@/shared/compendium/CompendiumOverlayContext';
import { GlobalDetailModal } from '@/shared/compendium/GlobalDetailModal';
import { ActionSign, GlyphStyleContext, ReactionSign, WillSign } from '@/shared/glyphs/Glyphs';
import {
  REACTION_STYLES,
  WILL_STYLES,
  type ReactionStyle,
  type WillStyle,
} from '@/shared/glyphs/paths';
import { Spinner } from '@/shared/ui';
import { DetailLinkContext } from '@/widgets/entity/links';
import styles from './SpellCardStand.module.css';

const LAYOUTS: Record<CardLayout, string> = {
  columns: '1. Три колонки',
  ribbon: '2. Лента',
  spread: '3. Разворот',
};
const WILL: Record<WillStyle, string> = { waves: 'Волны', flames: 'Пламя', crystals: 'Кристаллы' };
const REACTION: Record<ReactionStyle, string> = { hook: 'Дуга', turn: 'Поворот', bolt: 'Молния' };

const SAMPLES = [
  ['огненный-шар', 'Огненный Шар'],
  ['целительная-вода', 'Целительная Вода'],
  ['щит-арканы', 'Щит Арканы, реакция'],
  ['водяная-клетка', 'Водяная Клетка, длинный текст'],
  ['жнец-мк1-приказ-убить', 'Жнец, часть устройства'],
  ['вихрь-из-меток-пламени', 'Вихрь из Меток, составное'],
  ['антидот', 'Антидот, без видео'],
];

const oneOf = <T extends string>(values: readonly T[], value: string | null) =>
  values.find((item) => item === value) ?? values[0];

function Choice<T extends string>({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: Record<T, string>;
  value: T | null;
  onPick: (value: T) => void;
}) {
  return (
    <div className={styles.group} role="group" aria-label={label}>
      <span>{label}</span>
      {(Object.keys(options) as T[]).map((id) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onPick(id)}>
          {options[id]}
        </button>
      ))}
    </div>
  );
}

/** All drawings of the signs side by side, large and in a line of text. */
function Signs({ will, reaction }: { will: WillStyle; reaction: ReactionStyle }) {
  const row = (name: string, signs: React.ReactNode, chosen = false) => (
    <tr key={name} aria-selected={chosen}>
      <th scope="row">{name}</th>
      <td>{signs}</td>
      <td className={styles.small}>{signs}</td>
    </tr>
  );
  const counts = [1, 2, 3];
  return (
    <main className={styles.signs}>
      <h1>Знаки</h1>
      <table>
        <tbody>
          {row(
            'Действия',
            counts.map((count) => <ActionSign key={count} count={count} />),
          )}
          {WILL_STYLES.map((id) => (
            <GlyphStyleContext.Provider key={id} value={{ will: id, reaction }}>
              {row(
                `Воля: ${WILL[id]}`,
                counts.map((count) => <WillSign key={count} count={count} />),
                id === will,
              )}
            </GlyphStyleContext.Provider>
          ))}
          {REACTION_STYLES.map((id) => (
            <GlyphStyleContext.Provider key={id} value={{ will, reaction: id }}>
              {row(`Реакция: ${REACTION[id]}`, <ReactionSign />, id === reaction)}
            </GlyphStyleContext.Provider>
          ))}
        </tbody>
      </table>
    </main>
  );
}

/** Working prototype of the spell popup for choosing its layout and signs. */
function Stand() {
  const overlay = useCompendiumOverlay();
  const { ensureLoaded, openEntity, resolve, resolveByName } = overlay;
  const [params, setParams] = useSearchParams();
  const layout = oneOf(CARD_LAYOUTS, params.get('layout'));
  const will = oneOf(WILL_STYLES, params.get('will'));
  const reaction = oneOf(REACTION_STYLES, params.get('reaction'));
  const signs = params.get('view') === 'signs';
  const asked = params.get('spell') ?? SAMPLES[0][0];
  const [trail, setTrail] = useState({ list: [asked], at: 0 });
  const [open, setOpen] = useState(true);
  useEffect(() => {
    for (const type of ['spells', ...KEYWORD_LINK_TYPES] as const) ensureLoaded(type);
  }, [ensureLoaded]);

  const show = useCallback((next: string) => {
    setOpen(true);
    setTrail(({ list, at }) =>
      list[at] === next ? { list, at } : { list: [...list.slice(0, at + 1), next], at: at + 1 },
    );
  }, []);
  useEffect(() => show(asked), [asked, show]);

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };
  const get = (id: string) => resolve({ entityType: 'spells', id }) as Spell | null;
  const id = trail.list[trail.at];
  const spell = get(id);
  const parts = spell?.subSpells?.flatMap((sub) => get(sub.id) ?? []) ?? [];
  const step = (by: number) => () => setTrail(({ list, at }) => ({ list, at: at + by }));

  const links = useMemo(
    () => ({
      // Spells open in the popup itself, everything else in the present window.
      onNavigateTo: (ref: EntityRef) =>
        ref.entityType === 'spells' ? show(ref.id) : openEntity(ref),
      resolveEntityByName: resolveByName,
      ensureLoaded,
    }),
    [show, openEntity, resolveByName, ensureLoaded],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !overlay.isOpen) setOpen(false);
    };
    // Capture: runs before the window on top handles the same key and closes itself.
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [overlay.isOpen]);

  return (
    <GlyphStyleContext.Provider value={{ will, reaction }}>
      <div className={styles.stand}>
        {/* `bare` hides the bar so the popup gets the same room as on the site. */}
        {!params.has('bare') && (
          <div className={styles.choice}>
            <Choice
              label="Попап"
              options={LAYOUTS}
              value={signs ? null : layout}
              onPick={(value) => {
                setOpen(true);
                set({ layout: value, view: null });
              }}
            />
            <Choice
              label="Воля"
              options={WILL}
              value={will}
              onPick={(value) => set({ will: value })}
            />
            <Choice
              label="Реакция"
              options={REACTION}
              value={reaction}
              onPick={(value) => set({ reaction: value })}
            />
            <button
              type="button"
              aria-pressed={signs}
              onClick={() => set({ view: signs ? null : 'signs' })}
            >
              Все знаки
            </button>
            <select
              aria-label="Заклинание"
              value={id}
              onChange={(event) => show(event.target.value)}
            >
              {!SAMPLES.some(([value]) => value === id) && (
                <option value={id}>{spell?.name}</option>
              )}
              {SAMPLES.map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        )}
        {signs ? (
          <Signs will={will} reaction={reaction} />
        ) : (
          <div className={styles.page}>
            <button type="button" onClick={() => setOpen(true)}>
              Открыть заклинание
            </button>
            {open && (
              <div
                className={styles.overlay}
                onClick={(event) => event.target === event.currentTarget && setOpen(false)}
              >
                <DetailLinkContext.Provider value={links}>
                  {spell ? (
                    <SpellCard
                      key={`${id}-${layout}`}
                      spell={spell}
                      parts={parts}
                      layout={layout}
                      onBack={trail.at > 0 ? step(-1) : undefined}
                      onForward={trail.at < trail.list.length - 1 ? step(1) : undefined}
                      onClose={() => setOpen(false)}
                    />
                  ) : (
                    <Spinner label="Загружаем..." />
                  )}
                </DetailLinkContext.Provider>
              </div>
            )}
          </div>
        )}
        <GlobalDetailModal />
        <DiceWidget />
      </div>
    </GlyphStyleContext.Provider>
  );
}

export function SpellCardStand() {
  return (
    <DiceProvider>
      <CompendiumOverlayProvider>
        <Stand />
      </CompendiumOverlayProvider>
    </DiceProvider>
  );
}
