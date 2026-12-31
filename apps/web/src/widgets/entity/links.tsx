import { createContext, useContext, useEffect, type MouseEvent } from 'react';
import type { CompendiumEntityKey } from '@/entities/compendium/types';
import { isCompendiumKey } from '@/entities/compendium/config';
import type { EntityRef } from '@/features/db/useCompendiumIndex';
import { middleClick } from '@/features/db/openInNewTab';
import {
  ENTITY_NAME_ATTR,
  ENTITY_TYPE_ATTR,
  hintAttrs,
  linkifyKeywords,
} from '@/features/db/linkifyEntities';
import { DICE_ROLL_ATTR, linkifyDiceExpressions, useDice } from '@/features/dice';
import { renderLegacyTextHtml } from '@/shared/ui/LegacyText';
import styles from '@/widgets/db-table/DetailModal.module.css';

/**
 * Shared link context so any nested value can turn a name into an overlay link
 * without prop-drilling. Mirrors the legacy behaviour where nearly every
 * parameter (school, action type, resource…) was a clickable cross-reference.
 */
export interface DetailLinkValue {
  onNavigateTo?: (ref: EntityRef) => void;
  resolveEntityByName?: (name: string, type: CompendiumEntityKey) => EntityRef | null;
  ensureLoaded?: (entityType: CompendiumEntityKey) => void;
}
export const DetailLinkContext = createContext<DetailLinkValue>({});
export function useDetailLinks() {
  return useContext(DetailLinkContext);
}

/** A single name rendered as an overlay link when it resolves, else plain text. */
export function EntityRefLink({
  name,
  entityType,
}: {
  name: string;
  entityType: CompendiumEntityKey;
}) {
  const { onNavigateTo, resolveEntityByName, ensureLoaded } = useDetailLinks();
  useEffect(() => {
    ensureLoaded?.(entityType);
  }, [entityType, ensureLoaded]);
  const ref = resolveEntityByName?.(name.trim(), entityType) ?? null;
  if (!ref || !onNavigateTo) return <span>{name}</span>;
  return (
    <button
      type="button"
      className={styles.inlineLink}
      onClick={() => onNavigateTo(ref)}
      {...hintAttrs(ref.entityType, ref.id)}
      {...middleClick(() => ref)}
    >
      {name}
    </button>
  );
}

/** Render a comma/`;`-separated value as a row of {@link EntityRefLink}s. */
export function LinkedValue({
  value,
  entityType,
}: {
  value: string | string[];
  entityType: CompendiumEntityKey;
}) {
  const parts = (Array.isArray(value) ? value : String(value).split(/[,;]/))
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <>
      {parts.map((part, i) => (
        <span key={`${part}-${i}`}>
          {i > 0 ? ', ' : ''}
          <EntityRefLink name={part} entityType={entityType} />
        </span>
      ))}
    </>
  );
}

export function extractDbLinkRef(raw: string | null): EntityRef | null {
  if (!raw) return null;
  const patterns: Array<[RegExp, CompendiumEntityKey]> = [
    [/showSpellPage\(['"]([^'"]+)['"]\)/, 'spells'],
    [/showSchoolPage\(['"]([^'"]+)['"]\)/, 'schools'],
    [/showEffectPage\(['"]([^'"]+)['"]\)/, 'effects'],
    [/showBasicPage\(['"]([^'"]+)['"]\)/, 'basics'],
    [/showCombatPage\(['"]([^'"]+)['"]\)/, 'combat'],
    [/showActionTypePage\(['"]([^'"]+)['"]\)/, 'action-types'],
    [/showCraftComponentPage\(['"]([^'"]+)['"]\)/, 'craft-components'],
  ];
  for (const [pattern, entityType] of patterns) {
    const match = raw.match(pattern);
    if (match?.[1]) return { entityType, id: match[1] };
  }
  return null;
}

export function HtmlBlock({
  html,
  rollLabel,
  className = styles.htmlBlock,
}: {
  className?: string;
  html: string;
  /** Label used when a dice formula inside the text is clicked to roll. */
  rollLabel?: string;
}) {
  const dice = useDice();
  const { onNavigateTo, resolveEntityByName } = useDetailLinks();

  /** The entity behind the link under the cursor, if there is one. */
  function linkedEntity(target: HTMLElement | null): EntityRef | null {
    // An auto-linked keyword (Воля, Концентрация…) opens the named entity.
    const kw = target?.closest(`[${ENTITY_NAME_ATTR}]`);
    const kwName = kw?.getAttribute(ENTITY_NAME_ATTR);
    const kwType = kw?.getAttribute(ENTITY_TYPE_ATTR) ?? null;
    if (kwName && isCompendiumKey(kwType)) {
      const ref = resolveEntityByName?.(kwName, kwType);
      if (ref) return ref;
    }
    const anchor = target?.closest('a');
    return anchor
      ? extractDbLinkRef(anchor.getAttribute('onclick') ?? anchor.getAttribute('href'))
      : null;
  }

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement | null;

    // A clicked dice formula rolls it literally (damage formulas don't take a
    // character bonus) in the global widget.
    const diceEl = target?.closest(`[${DICE_ROLL_ATTR}]`);
    const expression = diceEl?.getAttribute(DICE_ROLL_ATTR);
    if (expression) {
      event.preventDefault();
      dice.roll({ expression, label: rollLabel ?? null, applyCharacterBonus: false });
      return;
    }

    const ref = linkedEntity(target);
    if (!ref || !onNavigateTo) return;
    event.preventDefault();
    onNavigateTo(ref);
  }

  const rendered = linkifyKeywords(linkifyDiceExpressions(renderLegacyTextHtml(html, true)));
  return (
    <div
      className={className}
      onClick={handleClick}
      {...middleClick((event) => linkedEntity(event.target as HTMLElement | null))}
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
}

export function formatBonus(value: number) {
  return value >= 0 ? `+${value}` : String(value);
}
