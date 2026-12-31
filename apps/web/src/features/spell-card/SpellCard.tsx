import { useEffect, useRef, useState, type ReactNode } from 'react';
import '@fontsource-variable/onest';
import type { Spell } from '@/entities/compendium/types';
import { getScene } from '@/features/spell-demo/scenes';
import { SpellDemo } from '@/features/spell-demo/SpellDemo';
import { useDetailLinks } from '@/widgets/entity/links';
import linkStyles from '@/widgets/db-table/DetailModal.module.css';
import { readSpell } from './model';
import { OVERVIEWS } from './overviews';
import { Cost, Description, Facts, Rolls, Still, Zone, frameTimes, type Part } from './parts';
import styles from './SpellCard.module.css';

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

function useMedia(clips: Part[]) {
  const [pick, setPick] = useState('');
  const [large, setLarge] = useState<'video' | number | null>(null);
  const spell = (clips.find((clip) => clip.spell.id === pick) ?? clips[0])?.spell;
  const scene = spell && getScene(spell.id);
  if (!spell || !scene) {
    // The places stay the same in every spell, with or without pictures yet.
    return {
      video: (
        <Zone title="Видео">
          <p className={styles.empty}>Видео пока нет</p>
        </Zone>
      ),
      images: (
        <Zone title="Изображения">
          <p className={[styles.empty, styles.low].join(' ')}>Изображений пока нет</p>
        </Zone>
      ),
      lightbox: null,
    };
  }

  const player = (
    <div className={styles.player}>
      <SpellDemo key={spell.id} scene={scene} spell={spell} title={false} />
    </div>
  );
  const switcher = clips.length > 1 && (
    <div className={styles.clips} role="group" aria-label="Какую часть показать">
      {clips.map(({ spell: { id }, model }) => (
        <button
          key={id}
          type="button"
          className={styles.quiet}
          aria-pressed={id === spell.id}
          onClick={() => setPick(id)}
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
        extra={
          <button type="button" className={styles.quiet} onClick={() => setLarge('video')}>
            Раскрыть
          </button>
        }
      >
        {switcher}
        {player}
      </Zone>
    ),
    images: (
      <Zone title="Изображения">
        <div className={styles.frames}>
          {frameTimes(scene).map((at) => (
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
  /** Combo or device the spell belongs to, or the spell itself when it has parts. */
  whole: Spell | null;
  /** Full data of the parts of the whole, in order. */
  parts: Spell[];
  onBack?: () => void;
  onForward?: () => void;
  onClose: () => void;
}

const read = (spell: Spell): Part => ({ spell, model: readSpell(spell) });

/** Name of a part without the name of the whole. */
const shortName = (part: Spell, whole: Spell) =>
  part.id === whole.id ? 'Обзор' : part.name.replace(`${whole.name} — `, '');

/** The parts of a combo go in turn, so they are numbered. */
const inTurn = (whole: Spell) => /Комбо/.test(whole.type ?? '');

interface PartsProps {
  whole: Spell;
  parts: Spell[];
  onPick: (id: string) => void;
}

/** Switches between the overview and the parts of a combo or a device. */
function PartTabs({ whole, parts, active, onPick }: PartsProps & { active: string }) {
  return (
    <nav className={styles.tabs} aria-label="Части заклинания">
      {[whole, ...parts].map((part, j) => (
        <button
          key={part.id}
          type="button"
          aria-current={part.id === active || undefined}
          onClick={() => onPick(part.id)}
        >
          <span>
            {j > 0 && inTurn(whole) && <b>{j}</b>}
            {shortName(part, whole)}
          </span>
          {part !== whole && <Cost model={readSpell(part)} />}
        </button>
      ))}
    </nav>
  );
}

/** The main page of a combo or a device: the idea of the whole, then of every part. */
function Overview({ whole, parts, onPick }: PartsProps) {
  return (
    <>
      <p className={styles.gist}>{OVERVIEWS[whole.id]}</p>
      <ul className={styles.contents}>
        {parts.map((part, j) => (
          <li key={part.id}>
            <h3>
              {inTurn(whole) && <b>{j + 1}</b>}
              <button
                type="button"
                className={linkStyles.inlineLink}
                onClick={() => onPick(part.id)}
              >
                {shortName(part, whole)}
              </button>
              <Cost model={readSpell(part)} />
            </h3>
            <p>{OVERVIEWS[part.id]}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Spell popup: parameters and rolls, the description, video and pictures. */
export function SpellCard({ spell, whole, parts, onBack, onForward, onClose }: SpellCardProps) {
  const { onNavigateTo } = useDetailLinks();
  // Tabs go through the history of the window, so "back" returns to the same part.
  const pick = (id: string) => onNavigateTo?.({ entityType: 'spells', id });
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
  }, [spell.id]);
  const own = read(spell);
  const { model } = own;
  // A combo or a device itself is not cast, only its parts are.
  const overview = spell.id === whole?.id;
  const clips = overview ? [spell, ...parts] : [spell];
  const media = useMedia(clips.filter((part) => getScene(part.id)).map(read));

  return (
    <article
      className={styles.card}
      style={{ '--school': model.color } as React.CSSProperties}
      role="dialog"
      aria-modal
      aria-labelledby="spell-title"
      data-spell={spell.id}
    >
      <header className={styles.head}>
        <button type="button" aria-label="Назад" disabled={!onBack} onClick={onBack}>
          ←
        </button>
        <button type="button" aria-label="Вперёд" disabled={!onForward} onClick={onForward}>
          →
        </button>
        <h1 id="spell-title" className={styles.name}>
          {whole ? `${whole.name} — ${shortName(spell, whole)}` : spell.name}
          <Cost model={model} />
        </h1>
        <button type="button" aria-label="Закрыть" onClick={onClose}>
          ✕
        </button>
      </header>

      <div className={styles.scroll} data-card-scroll ref={scroll}>
        <div className={styles.side}>
          <Zone title="Параметры">
            <Facts model={model} />
          </Zone>
          {!overview && (
            <Zone title="Броски" className={styles.throws}>
              <Rolls {...own} />
            </Zone>
          )}
        </div>
        <div className={styles.main}>
          {whole && (
            <Zone title="Части заклинания" className={styles.parts}>
              <PartTabs whole={whole} parts={parts} active={spell.id} onPick={pick} />
            </Zone>
          )}
          <Zone title={overview ? 'Обзор' : 'Описание'}>
            <div className={styles.prose}>
              {spell.brief && <p className={styles.brief}>{spell.brief}</p>}
              <Description {...own} />
              {whole && overview && <Overview whole={whole} parts={parts} onPick={pick} />}
            </div>
          </Zone>
        </div>
        <div className={styles.media}>
          {media.video}
          {media.images}
        </div>
      </div>
      {media.lightbox}
    </article>
  );
}
