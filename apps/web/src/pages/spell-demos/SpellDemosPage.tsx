import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Spell } from '@/entities/compendium/types';
import { SpellDemo } from '@/features/spell-demo/SpellDemo';
import { SCHOOLS } from '@/features/spell-demo/scenes';
import { useCompendiumOverlay } from '@/shared/compendium/CompendiumOverlayContext';
import { Spinner } from '@/shared/ui';
import styles from './SpellDemosPage.module.css';

const REWORKED = 'Переделанные';

/** All finished spell demos, grouped by magic school. */
export function SpellDemosPage() {
  const { ensureLoaded, resolve, openEntity } = useCompendiumOverlay();
  const [params, setParams] = useSearchParams();
  useEffect(() => ensureLoaded('spells'), [ensureLoaded]);

  // Scenes redrawn at the rulebook scale have a critical version or are marked as single.
  const reworked = params.get('school') === REWORKED;
  const labels = params.get('labels') === 'group' ? 'group' : 'feed';
  const selected = SCHOOLS.find((school) => school.name === params.get('school'))?.name;
  const show = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  };
  const groups = SCHOOLS.filter((school) => !selected || school.name === selected).map(
    ({ name, scenes }) => ({
      name,
      items: Object.entries(scenes).flatMap(([id, scene]) => {
        const spell = resolve({ entityType: 'spells', id }) as Spell | null;
        return spell && (!reworked || scene.crit || scene.single) ? [{ id, scene, spell }] : [];
      }),
    }),
  );
  const loading = groups.every((group) => group.items.length === 0);

  return (
    <div className={styles.page}>
      <h1>Магия в движении</h1>
      <div className={styles.filter} role="group" aria-label="Школа магии">
        <button type="button" aria-pressed={reworked} onClick={() => show({ school: REWORKED })}>
          {REWORKED}
        </button>
        {[undefined, ...SCHOOLS.map((school) => school.name)].map((name) => (
          <button
            key={name ?? 'all'}
            type="button"
            aria-pressed={!reworked && name === selected}
            onClick={() => show({ school: name })}
          >
            {name ?? 'Все школы'}
          </button>
        ))}
      </div>
      <div className={styles.filter} role="group" aria-label="Где показывать результат">
        <span className={styles.hint}>Результат:</span>
        {(
          [
            ['feed', 'Списком в углу'],
            ['group', 'Одной плашкой над целями'],
          ] as const
        ).map(([value, text]) => (
          <button
            key={value}
            type="button"
            aria-pressed={labels === value}
            onClick={() => show({ labels: value })}
          >
            {text}
          </button>
        ))}
      </div>
      {loading && <Spinner label="Загружаем..." />}
      {!loading &&
        groups
          .filter(({ items }) => items.length > 0)
          .map(({ name, items }) => (
            <section key={name}>
              <h2 className={styles.school}>{name}</h2>
              <div className={styles.grid}>
                {items.map(({ id, scene, spell }) => (
                  <article key={id} className={styles.item}>
                    <h3 className={styles.name}>
                      <button
                        type="button"
                        onClick={() => openEntity({ entityType: 'spells', id })}
                      >
                        {spell.name}
                      </button>
                    </h3>
                    <SpellDemo scene={scene} spell={spell} labels={labels} />
                  </article>
                ))}
              </div>
            </section>
          ))}
    </div>
  );
}
