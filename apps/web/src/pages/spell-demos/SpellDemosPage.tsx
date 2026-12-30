import { useEffect } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { SpellDemo } from '@/features/spell-demo/SpellDemo';
import { SCENES } from '@/features/spell-demo/scenes';
import { useCompendiumOverlay } from '@/shared/compendium/CompendiumOverlayContext';
import { Spinner } from '@/shared/ui';
import styles from './SpellDemosPage.module.css';

/** All finished spell demos on one page, to compare their style side by side. */
export function SpellDemosPage() {
  const { ensureLoaded, resolve, openEntity } = useCompendiumOverlay();
  useEffect(() => ensureLoaded('spells'), [ensureLoaded]);

  const items = Object.entries(SCENES).flatMap(([id, scene]) => {
    const spell = resolve({ entityType: 'spells', id }) as Spell | null;
    return spell ? [{ id, scene, spell }] : [];
  });

  return (
    <div className={styles.page}>
      <h1>Магия в движении</h1>
      {items.length === 0 && <Spinner label="Загружаем..." />}
      <div className={styles.grid}>
        {items.map(({ id, scene, spell }) => (
          <section key={id} className={styles.item}>
            <h2 className={styles.name}>
              <button type="button" onClick={() => openEntity({ entityType: 'spells', id })}>
                {spell.name}
              </button>
            </h2>
            <SpellDemo scene={scene} spell={spell} />
          </section>
        ))}
      </div>
    </div>
  );
}
