import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import '@fontsource-variable/onest';
import type { Spell } from '@/entities/compendium/types';
import { KEYWORD_LINK_TYPES } from '@/features/db/linkifyEntities';
import type { EntityRef } from '@/features/db/useCompendiumIndex';
import { DiceProvider, DiceWidget } from '@/features/dice';
import { SpellCard } from '@/features/spell-card/SpellCard';
import { TEXT_VIEWS, type TextView } from '@/features/spell-card/parts';
import {
  CompendiumOverlayProvider,
  useCompendiumOverlay,
} from '@/shared/compendium/CompendiumOverlayContext';
import { GlobalDetailModal } from '@/shared/compendium/GlobalDetailModal';
import { Sign, SignSetContext } from '@/shared/glyphs/Glyphs';
import { SIGN_SETS, type SignSet } from '@/shared/glyphs/paths';
import { Spinner } from '@/shared/ui';
import { DetailLinkContext } from '@/widgets/entity/links';
import styles from './SpellCardStand.module.css';

const VIEWS: Record<TextView, string> = { panels: '1. Плашки', rail: '2. Рельс' };
const SETS: Record<SignSet, string> = { spark: 'Искра', feather: 'Перо', facet: 'Грани' };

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

const COUNTS = [1, 2, 3];

/** All sets of signs, large and at the size of a line of text. */
function Signs({ chosen }: { chosen: SignSet }) {
  return (
    <main className={styles.signs}>
      <h1>Знаки</h1>
      <table>
        <thead>
          <tr>
            {['Набор', 'Действия', 'Воля', 'Реакция'].map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SIGN_SETS.map((set) => (
            <SignSetContext.Provider key={set} value={set}>
              {[false, true].map((small) => (
                <tr
                  key={String(small)}
                  aria-selected={set === chosen}
                  className={small ? styles.small : undefined}
                >
                  <th scope="row">{!small && SETS[set]}</th>
                  <td>
                    {COUNTS.map((count) => (
                      <Sign key={count} kind="action" count={count} />
                    ))}
                  </td>
                  <td>
                    {COUNTS.map((count) => (
                      <Sign key={count} kind="will" count={count} />
                    ))}
                  </td>
                  <td>
                    <Sign kind="reaction" />
                  </td>
                </tr>
              ))}
            </SignSetContext.Provider>
          ))}
        </tbody>
      </table>
    </main>
  );
}

/** Working prototype of the spell popup for choosing its text and signs. */
function Stand() {
  const overlay = useCompendiumOverlay();
  const { ensureLoaded, openEntity, resolve, resolveByName } = overlay;
  const [params, setParams] = useSearchParams();
  const view = oneOf(TEXT_VIEWS, params.get('text'));
  const set = oneOf(SIGN_SETS, params.get('set') ?? 'feather');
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

  const update = (patch: Record<string, string | null>) => {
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
    <SignSetContext.Provider value={set}>
      <div className={styles.stand}>
        {/* `bare` hides the bar so the popup gets the same room as on the site. */}
        {!params.has('bare') && (
          <div className={styles.choice}>
            <Choice
              label="Описание"
              options={VIEWS}
              value={signs ? null : view}
              onPick={(value) => {
                setOpen(true);
                update({ text: value, view: null });
              }}
            />
            <Choice
              label="Знаки"
              options={SETS}
              value={set}
              onPick={(value) => update({ set: value })}
            />
            <button
              type="button"
              aria-pressed={signs}
              onClick={() => update({ view: signs ? null : 'signs' })}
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
          <Signs chosen={set} />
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
                      key={id}
                      spell={spell}
                      parts={parts}
                      view={view}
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
    </SignSetContext.Provider>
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
