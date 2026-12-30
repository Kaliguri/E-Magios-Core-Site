import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Spell } from '@/entities/compendium/types';
import type { EntityRef } from '@/features/db/useCompendiumIndex';
import { DiceProvider, DiceWidget } from '@/features/dice';
import { SpellCard, type CardLayout } from '@/features/spell-card/SpellCard';
import { readSpell } from '@/features/spell-card/model';
import {
  CompendiumOverlayProvider,
  useCompendiumOverlay,
} from '@/shared/compendium/CompendiumOverlayContext';
import { GlobalDetailModal } from '@/shared/compendium/GlobalDetailModal';
import { Spinner } from '@/shared/ui';
import { DetailLinkContext } from '@/widgets/entity/links';
import styles from './SpellCardStand.module.css';

const LAYOUTS: { id: CardLayout; name: string; note: string }[] = [
  {
    id: 'console',
    name: '1. Пульт',
    note: 'Видео и всё для хода рядом, на первом экране. Текст ниже.',
  },
  {
    id: 'cinema',
    name: '2. Сцена',
    note: 'Видео во всю ширину, броски всегда закреплены внизу.',
  },
  {
    id: 'grimoire',
    name: '3. Гримуар',
    note: 'Слева карта с параметрами и бросками, справа чтение. Видео после текста.',
  },
];

const SAMPLES = [
  ['огненный-шар', 'Огненный Шар'],
  ['целительная-вода', 'Целительная Вода'],
  ['водяная-клетка', 'Водяная Клетка, длинный текст'],
  ['жнец-мк1-приказ-убить', 'Жнец, часть устройства'],
  ['антидот', 'Антидот, без видео'],
];

/** Working prototype of the spell card for choosing its layout. */
function Stand() {
  const overlay = useCompendiumOverlay();
  const { ensureLoaded, openEntity, resolve, resolveByName } = overlay;
  const [layout, setLayout] = useState<CardLayout>('console');
  const [trail, setTrail] = useState({ list: [SAMPLES[0][0]], at: 0 });
  useEffect(() => ensureLoaded('spells'), [ensureLoaded]);

  const id = trail.list[trail.at];
  const spell = resolve({ entityType: 'spells', id }) as Spell | null;
  const open = useCallback((next: string) => {
    setTrail(({ list, at }) =>
      list[at] === next ? { list, at } : { list: [...list.slice(0, at + 1), next], at: at + 1 },
    );
  }, []);
  const links = useMemo(
    () => ({
      // Spells open in the card itself, everything else in the present window.
      onNavigateTo: (ref: EntityRef) =>
        ref.entityType === 'spells' ? open(ref.id) : openEntity(ref),
      resolveEntityByName: resolveByName,
      ensureLoaded,
    }),
    [open, openEntity, resolveByName, ensureLoaded],
  );
  const step = (by: number) => setTrail(({ list, at }) => ({ list, at: at + by }));

  return (
    <div className={styles.stand}>
      <div className={styles.choice}>
        <div className={styles.group}>
          {LAYOUTS.map(({ id: value, name }) => (
            <button
              key={value}
              type="button"
              aria-pressed={layout === value}
              onClick={() => setLayout(value)}
            >
              {name}
            </button>
          ))}
          <span>{LAYOUTS.find((l) => l.id === layout)?.note}</span>
        </div>
        <label>
          Пример{' '}
          <select value={id} onChange={(event) => open(event.target.value)}>
            {!SAMPLES.some(([value]) => value === id) && <option value={id}>{spell?.name}</option>}
            {SAMPLES.map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.window}>
        <nav className={styles.bar} aria-label="Навигация по карточкам">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={trail.at === 0}
            aria-label="Назад"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            disabled={trail.at === trail.list.length - 1}
            aria-label="Вперёд"
          >
            →
          </button>
          <span className={styles.path}>
            База знаний <i>/</i> Заклинания{' '}
            {spell && (
              <>
                <i>/</i> {readSpell(spell).title}
              </>
            )}
          </span>
          <button type="button" className={styles.close} aria-label="Закрыть">
            ✕
          </button>
        </nav>
        <main className={styles.body} key={`${id}-${layout}`}>
          <DetailLinkContext.Provider value={links}>
            {spell ? <SpellCard spell={spell} layout={layout} /> : <Spinner label="Загружаем..." />}
          </DetailLinkContext.Provider>
        </main>
      </div>
      <GlobalDetailModal />
      <DiceWidget />
    </div>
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
