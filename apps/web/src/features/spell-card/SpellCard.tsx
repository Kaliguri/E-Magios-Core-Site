import { useEffect, useState, type ReactNode } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { getScene } from '@/features/spell-demo/scenes';
import { SpellDemo } from '@/features/spell-demo/SpellDemo';
import { useDetailLinks } from '@/widgets/entity/links';
import linkStyles from '@/widgets/db-table/DetailModal.module.css';
import { readSpell } from './model';
import {
  Cost,
  Description,
  Facts,
  PartDescription,
  Rolls,
  Still,
  Zone,
  frameTimes,
  type Part,
} from './parts';
import styles from './SpellCard.module.css';

export const CARD_LAYOUTS = ['columns', 'ribbon', 'spread'] as const;
export type CardLayout = (typeof CARD_LAYOUTS)[number];

/** Descriptions longer than this read better in two columns when there is room. */
const LONG_TEXT = 620;

/** A video or a picture over the whole screen. */
function Lightbox({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // The card below also listens to Escape and must stay open.
      event.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <div className={styles.lightbox} role="dialog" aria-modal aria-label="Крупно" onClick={onClose}>
      <div onClick={(event) => event.stopPropagation()}>
        {children}
        <button type="button" className={styles.quiet} autoFocus onClick={onClose}>
          Закрыть
        </button>
      </div>
    </div>
  );
}

function useMedia(clips: Part[], compact: boolean) {
  const [pick, setPick] = useState(0);
  const [large, setLarge] = useState<'video' | number | null>(null);
  const spell = clips[pick]?.spell;
  const scene = spell && getScene(spell.id);
  if (!spell || !scene) return null;

  const player = (
    <div className={styles.player}>
      <SpellDemo key={spell.id} scene={scene} spell={spell} title={false} />
    </div>
  );
  const switcher = clips.length > 1 && (
    <div className={styles.clips} role="group" aria-label="Какую часть показать">
      {clips.map(({ spell: { id }, model }, j) => (
        <button
          key={id}
          type="button"
          className={styles.quiet}
          aria-pressed={j === pick}
          onClick={() => setPick(j)}
        >
          {model.title}
        </button>
      ))}
    </div>
  );
  return {
    video: (
      <Zone
        title="Видео"
        className={styles.video}
        extra={
          !compact && (
            <button type="button" className={styles.quiet} onClick={() => setLarge('video')}>
              Крупнее
            </button>
          )
        }
      >
        {switcher}
        {compact ? (
          <button
            type="button"
            className={styles.thumb}
            aria-label="Смотреть видео"
            onClick={() => setLarge('video')}
          >
            <Still scene={scene} spell={spell} at={scene.poster} />
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="23" />
              <path d="M19 14l16 10-16 10z" />
            </svg>
          </button>
        ) : (
          player
        )}
      </Zone>
    ),
    images: (
      <Zone title="Изображения" className={styles.images}>
        <div className={styles.frames}>
          {frameTimes(scene)
            .slice(compact ? 1 : 0, compact ? 3 : 2)
            .map((at) => (
              <button
                key={at}
                type="button"
                className={styles.thumb}
                aria-label="Открыть изображение крупно"
                onClick={() => setLarge(at)}
              >
                <Still scene={scene} spell={spell} at={at} />
              </button>
            ))}
        </div>
      </Zone>
    ),
    lightbox: large !== null && (
      <Lightbox onClose={() => setLarge(null)}>
        {large === 'video' ? player : <Still scene={scene} spell={spell} at={large} />}
      </Lightbox>
    ),
  };
}

interface SpellCardProps {
  spell: Spell;
  /** Full data of the parts, in order, for a combo or a device. */
  parts?: Spell[];
  layout: CardLayout;
  onBack?: () => void;
  onForward?: () => void;
  onClose: () => void;
}

/** Spell popup. The layouts share five zones and differ only in where these stand. */
export function SpellCard({
  spell,
  parts = [],
  layout,
  onBack,
  onForward,
  onClose,
}: SpellCardProps) {
  const { onNavigateTo } = useDetailLinks();
  const own: Part = { spell, model: readSpell(spell) };
  const subs = parts.map((part): Part => ({ spell: part, model: readSpell(part) }));
  const { model } = own;
  const media = useMedia(
    [own, ...subs].filter((part) => getScene(part.spell.id)),
    layout === 'spread',
  );
  // A combo itself is not cast, only its parts are.
  const rolled = subs.length ? subs.filter((part) => part.model.actions > 0) : [own];
  const length = [own, ...subs].reduce((sum, part) => sum + textLength(part.spell), 0);

  const params = (
    <Zone title="Параметры" className={styles.params}>
      <Facts model={model} />
    </Zone>
  );
  const rolls = rolled.length > 0 && (
    <Zone title="Броски" className={styles.rollZone}>
      <div className={styles.rollSets}>
        {rolled.map((part) => (
          <div key={part.spell.id}>
            {subs.length > 0 && <p className={styles.brief}>{part.model.title}</p>}
            <Rolls {...part} />
          </div>
        ))}
      </div>
    </Zone>
  );
  const text = (
    <Zone title="Описание" className={styles.text}>
      <div className={[styles.prose, length > LONG_TEXT ? styles.long : ''].join(' ')}>
        <Description {...own} />
        {subs.map((part) => (
          <PartDescription key={part.spell.id} {...part} />
        ))}
      </div>
    </Zone>
  );

  return (
    <article
      className={[styles.card, styles[layout], media ? '' : styles.plain].join(' ')}
      style={{ '--school': model.color } as React.CSSProperties}
      role="dialog"
      aria-modal
      aria-labelledby="spell-title"
    >
      <header className={styles.head}>
        <button type="button" aria-label="Назад" disabled={!onBack} onClick={onBack}>
          ←
        </button>
        <button type="button" aria-label="Вперёд" disabled={!onForward} onClick={onForward}>
          →
        </button>
        <div className={styles.name}>
          {model.parent && (
            <button
              type="button"
              className={linkStyles.inlineLink}
              onClick={() => onNavigateTo?.({ entityType: 'spells', id: spell.parentId ?? '' })}
            >
              {model.parent}
            </button>
          )}
          <h1 id="spell-title">
            {model.title}
            <Cost model={model} />
          </h1>
        </div>
        <button type="button" aria-label="Закрыть" onClick={onClose}>
          ✕
        </button>
      </header>

      <div className={styles.scroll} data-card-scroll>
        {layout === 'ribbon' && params}
        <div className={styles.grid}>
          {layout !== 'ribbon' && (
            <div className={styles.side}>
              {params}
              {rolls}
            </div>
          )}
          {text}
          {media && (
            <div className={styles.media}>
              {media.video}
              {media.images}
            </div>
          )}
        </div>
      </div>
      {layout === 'ribbon' && rolls && <footer className={styles.dock}>{rolls}</footer>}
      {media?.lightbox}
    </article>
  );
}

const textLength = (spell: Spell) => (spell.description ?? '').replace(/<[^>]+>/g, '').length;
