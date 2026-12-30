import { useEffect, useMemo } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { KEYWORD_LINK_TYPES } from '@/features/db/linkifyEntities';
import { useCompendiumOverlay } from '@/shared/compendium/CompendiumOverlayContext';
import { Spinner } from '@/shared/ui';
import { Modal } from '@/shared/ui/Modal';
import { DetailLinkContext } from '@/widgets/entity/links';
import { SpellCard } from './SpellCard';

/** The site window of a spell: shares its history with the windows of other entities. */
export function SpellWindow() {
  const { current, resolve, openEntity, resolveByName, ensureLoaded, ...overlay } =
    useCompendiumOverlay();
  // Rules named in the text become links only when their collections are here.
  useEffect(() => {
    for (const type of KEYWORD_LINK_TYPES) ensureLoaded(type);
  }, [ensureLoaded]);
  const links = useMemo(
    () => ({ onNavigateTo: openEntity, resolveEntityByName: resolveByName, ensureLoaded }),
    [openEntity, resolveByName, ensureLoaded],
  );

  const get = (id: string) => resolve({ entityType: 'spells', id }) as Spell | null;
  const spell = current && get(current.id);
  // Any part opens inside the whole it belongs to.
  const whole = spell?.parentId ? get(spell.parentId) : spell;
  const parts = whole?.subSpells?.flatMap((sub) => get(sub.id) ?? []) ?? [];

  return (
    <Modal open onClose={overlay.close} size="full">
      {spell ? (
        <DetailLinkContext.Provider value={links}>
          <SpellCard
            spell={spell}
            whole={parts.length ? whole : null}
            parts={parts}
            onBack={overlay.canGoBack ? overlay.goBack : undefined}
            onForward={overlay.canGoForward ? overlay.goForward : undefined}
            onClose={overlay.close}
          />
        </DetailLinkContext.Provider>
      ) : (
        <Spinner label="Загружаем..." />
      )}
    </Modal>
  );
}
