import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import '@fontsource-variable/onest';
import type { Spell } from '@/entities/compendium/types';
import { KEYWORD_LINK_TYPES } from '@/features/db/linkifyEntities';
import type { EntityRef } from '@/features/db/useCompendiumIndex';
import { DiceProvider, DiceWidget } from '@/features/dice';
import { SpellCard } from '@/features/spell-card/SpellCard';
import type { CardLook } from '@/features/spell-card/parts';
import {
  CompendiumOverlayProvider,
  useCompendiumOverlay,
} from '@/shared/compendium/CompendiumOverlayContext';
import { GlobalDetailModal } from '@/shared/compendium/GlobalDetailModal';
import { Spinner } from '@/shared/ui';
import { DetailLinkContext } from '@/widgets/entity/links';
import styles from './SpellCardStand.module.css';

const LOOKS: { [K in keyof CardLook]: { label: string; options: Record<CardLook[K], string> } } = {
  params: { label: 'Параметры', options: { tiles: '1. Плитки', list: '2. Список' } },
  rolls: { label: 'Броски', options: { dice: '1. Кости', rows: '2. Строки' } },
  nest: { label: 'Составные', options: { tabs: '1. Вкладки', stack: '2. Подряд' } },
};
const LOOK_KEYS = ['params', 'rolls', 'nest'] as const;

const SAMPLES = [
  ['огненный-шар', 'Огненный Шар'],
  ['целительная-вода', 'Целительная Вода'],
  ['щит-арканы', 'Щит Арканы, реакция'],
  ['водяная-клетка', 'Водяная Клетка, длинный текст'],
  ['жнец-мк1-приказ-убить', 'Жнец, часть устройства'],
  ['вихрь-из-меток-пламени', 'Вихрь из Меток, составное'],
  ['глаз-разведчик-мк1', 'Глаз-Разведчик, шесть частей'],
  ['антидот', 'Антидот, без видео'],
];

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

/** Working prototype of the spell popup for choosing its look. */
function Stand() {
  const overlay = useCompendiumOverlay();
  const { ensureLoaded, openEntity, resolve, resolveByName } = overlay;
  const [params, setParams] = useSearchParams();
  const look: CardLook = {
    params: params.get('params') === 'list' ? 'list' : 'tiles',
    rolls: params.get('rolls') === 'rows' ? 'rows' : 'dice',
    nest: params.get('nest') === 'stack' ? 'stack' : 'tabs',
  };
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

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next, { replace: true });
  };
  const get = (id: string) => resolve({ entityType: 'spells', id }) as Spell | null;
  const id = trail.list[trail.at];
  const spell = get(id);
  // Any part opens inside the whole it belongs to.
  const whole = spell?.parentId ? get(spell.parentId) : spell?.subSpells?.length ? spell : null;
  const parts = whole?.subSpells?.flatMap((sub) => get(sub.id) ?? []) ?? [];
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
    <div className={styles.stand}>
      {/* `bare` hides the bar so the popup gets the same room as on the site. */}
      {!params.has('bare') && (
        <div className={styles.choice}>
          {LOOK_KEYS.map((key) => (
            <Choice<string>
              key={key}
              label={LOOKS[key].label}
              options={LOOKS[key].options}
              value={look[key]}
              onPick={(value) => update(key, value)}
            />
          ))}
          <select aria-label="Заклинание" value={id} onChange={(event) => show(event.target.value)}>
            {!SAMPLES.some(([value]) => value === id) && <option value={id}>{spell?.name}</option>}
            {SAMPLES.map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </div>
      )}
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
                  whole={whole}
                  parts={parts}
                  look={look}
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
