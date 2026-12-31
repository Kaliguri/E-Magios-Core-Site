import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isCompendiumKey } from '@/entities/compendium/config';
import type { EntityRef } from '@/features/db/useCompendiumIndex';
import { ENTITY_NAME_ATTR, ENTITY_TYPE_ATTR } from '@/features/db/linkifyEntities';
import { extractDbLinkRef } from '@/widgets/entity/links';
import { parseEntityRoute, useCompendiumOverlay } from './CompendiumOverlayContext';
import styles from './EntityHint.module.css';

/** Sections of the combat chapter that have an entry in the database. */
const COMBAT_ANCHORS: Record<string, string> = {
  level: 'уровень',
  arcana: 'аркана',
  health: 'здоровье',
  will: 'воля',
  evasion: 'уклонение',
  'damage-levels': 'уровни-повреждений',
  fortitude: 'стойкость',
  protection: 'защита',
  'hit-bonus': 'бонус-к-попаданию',
  'saving-throw': 'спасбросок',
  'effect-bonus': 'бонус-к-наложению',
  'critical-success': 'критический-успех',
  resistance: 'сопротивление',
  vulnerability: 'уязвимость',
  'actions-per-turn': 'действие',
  reactions: 'реакция',
  concentration: 'концентрация',
  'attacking-actions': 'серия-атак',
  'team-attack': 'командная-атака',
  'highest-value': 'правило-наибольшего-значения',
};

/** The database entry a link or a button leads to, whatever kind of link it is. */
export function hintedEntity(link: Element): EntityRef | null {
  const name = link.getAttribute(ENTITY_NAME_ATTR);
  const type = link.getAttribute(ENTITY_TYPE_ATTR);
  if (name && isCompendiumKey(type)) return { entityType: type, id: name };
  const route = link.getAttribute('data-route');
  const anchor = COMBAT_ANCHORS[link.getAttribute('data-anchor') ?? ''];
  if (route === '/phb/combat' && anchor) return { entityType: 'combat', id: anchor };
  if (route) return parseEntityRoute(route);
  return extractDbLinkRef(link.getAttribute('onclick') ?? link.getAttribute('href'));
}

const LINKS = `[${ENTITY_NAME_ATTR}], a[data-route], a[onclick], a[href]`;
const DELAY = 200;
const GAP = 8;

/** One line about the entry behind the link under the cursor or in focus. */
export function EntityHint() {
  const { resolve, ensureLoaded } = useCompendiumOverlay();
  const [spot, setSpot] = useState<{ ref: EntityRef; box: DOMRect } | null>(null);
  const bubble = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer = 0;
    let shown: Element | null = null;
    const hide = () => {
      window.clearTimeout(timer);
      shown = null;
      setSpot(null);
    };
    const show = (target: EventTarget | null, delay: number) => {
      const link = target instanceof Element ? target.closest(LINKS) : null;
      if (link === shown) return;
      hide();
      const ref = link && hintedEntity(link);
      if (!ref) return;
      shown = link;
      ensureLoaded(ref.entityType);
      timer = window.setTimeout(() => {
        if (link.isConnected) setSpot({ ref, box: link.getClientRects()[0]! });
      }, delay);
    };
    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') show(event.target, DELAY);
    };
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target.matches(':focus-visible'))
        show(event.target, 0);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };
    document.addEventListener('pointerover', onOver);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide);
    document.addEventListener('scroll', hide, true);
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('pointerdown', hide);
      document.removeEventListener('scroll', hide, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [ensureLoaded]);

  const entity = spot && (resolve(spot.ref) as { name: string; brief?: string } | null);
  const brief = entity?.brief;

  // Above the link when there is room, below it otherwise; never past the edges.
  useLayoutEffect(() => {
    const node = bubble.current;
    if (!node || !spot) return;
    const { width, height } = node.getBoundingClientRect();
    const above = spot.box.top - height - GAP;
    const left = spot.box.left + spot.box.width / 2 - width / 2;
    node.style.top = `${above >= GAP ? above : spot.box.bottom + GAP}px`;
    node.style.left = `${Math.max(GAP, Math.min(left, window.innerWidth - width - GAP))}px`;
  }, [spot, brief]);

  if (!entity || !brief) return null;
  return (
    <div ref={bubble} className={styles.hint} role="tooltip">
      <b>{entity.name}</b>
      {brief}
    </div>
  );
}
