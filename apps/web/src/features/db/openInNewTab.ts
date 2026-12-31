import type { MouseEvent } from 'react';
import type { EntityRef } from './useCompendiumIndex';

/** Address of the page that opens the given entity on load. */
export function entityHref({ entityType, id }: EntityRef): string {
  return `${window.location.pathname}#/db?${new URLSearchParams({ tab: entityType, detail: id })}`;
}

const MIDDLE = 1;

/**
 * Handlers that open an entity in a new tab on a middle click. `find` returns the
 * entity under the cursor, or null when the click is not ours.
 */
export function middleClick(find: (event: MouseEvent<HTMLElement>) => EntityRef | null) {
  return {
    // Without this the browser starts autoscroll instead of a click.
    onMouseDown: (event: MouseEvent<HTMLElement>) => {
      if (event.button === MIDDLE && find(event)) event.preventDefault();
    },
    onAuxClick: (event: MouseEvent<HTMLElement>) => {
      const ref = event.button === MIDDLE ? find(event) : null;
      if (!ref) return;
      event.preventDefault();
      event.stopPropagation();
      window.open(entityHref(ref), '_blank', 'noopener');
    },
  };
}
