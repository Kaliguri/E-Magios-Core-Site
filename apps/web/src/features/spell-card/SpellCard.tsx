import { useEffect, useRef, useState, type ReactNode } from 'react';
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
  type CardLook,
  type Part,
} from './parts';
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
  const [pick, setPick] = useState(0);
  const [large, setLarge] = useState<'video' | number | null>(null);
  const spell = (clips[pick] ?? clips[0])?.spell;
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
        extra={
          <button type="button" className={styles.quiet} onClick={() => setLarge('video')}>
            Крупнее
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
  whole?: Spell | null;
  /** Full data of the parts of the whole, in order. */
  parts?: Spell[];
  look: CardLook;
  onBack?: () => void;
  onForward?: () => void;
  onClose: () => void;
}

const read = (spell: Spell): Part => ({ spell, model: readSpell(spell) });

/** Name of a part without the name of the whole. */
const shortName = (part: Spell, whole: Spell) => part.name.replace(`${whole.name} — `, '');

/** Parts of a combo or a device; a combo is numbered because its parts go in turn. */
function PartTabs({
  whole,
  parts,
  active,
  onPick,
}: {
  whole: Spell;
  parts: Spell[];
  active: string;
  onPick: (id: string) => void;
}) {
  // On a phone the open tab may start outside the strip.
  const current = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [active]);
  const inTurn = /Комбо/.test(whole.type ?? '');
  // A combo without a text of its own has nothing to show as a whole.
  const tabs = whole.description ? [whole, ...parts] : parts;
  return (
    <nav className={styles.tabs} aria-label="Части заклинания">
      {tabs.map((part, j) => (
        <button
          key={part.id}
          ref={part.id === active ? current : undefined}
          type="button"
          aria-current={part.id === active || undefined}
          onClick={() => onPick(part.id)}
        >
          {inTurn && <b>{j + 1}</b>}
          {part === whole ? 'Общее' : shortName(part, whole)}
          <Cost model={readSpell(part)} />
        </button>
      ))}
    </nav>
  );
}

/** Contents of a device: every part with its price, a click opens its tab. */
function PartList({
  whole,
  parts,
  onPick,
}: {
  whole: Spell;
  parts: Spell[];
  onPick: (id: string) => void;
}) {
  return (
    <ul className={styles.contents}>
      {parts.map((part) => {
        const { model } = read(part);
        const type = model.facts.find((fact) => fact.label === 'Тип')?.value ?? [];
        return (
          <li key={part.id}>
            <button type="button" className={linkStyles.inlineLink} onClick={() => onPick(part.id)}>
              {shortName(part, whole)}
            </button>
            <Cost model={model} />
            <span>{[type].flat().join(', ')}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Spell popup: parameters and rolls, the description, video and pictures. */
export function SpellCard({
  spell,
  whole,
  parts = [],
  look,
  onBack,
  onForward,
  onClose,
}: SpellCardProps) {
  const { onNavigateTo } = useDetailLinks();
  const tabbed = whole && parts.length > 0 && look.nest === 'tabs' ? whole : null;
  const [picked, setPicked] = useState<string | null>(null);
  const asked = tabbed && spell === whole && !whole.description ? parts[0].id : spell.id;
  const active = picked ?? asked;
  const shown = (tabbed && [tabbed, ...parts].find((part) => part.id === active)) || spell;
  const own = read(shown);
  const stacked = !tabbed && spell === whole ? parts.map(read) : [];
  const { model } = own;
  const media = useMedia([own, ...stacked].filter((part) => getScene(part.spell.id)));
  // A combo or a device itself is not cast, only its parts are.
  const cast = shown !== whole || !parts.length;

  return (
    <article
      className={styles.card}
      style={{ '--school': model.color } as React.CSSProperties}
      role="dialog"
      aria-modal
      aria-labelledby="spell-title"
      data-spell={shown.id}
    >
      <header className={styles.head}>
        <button type="button" aria-label="Назад" disabled={!onBack} onClick={onBack}>
          ←
        </button>
        <button type="button" aria-label="Вперёд" disabled={!onForward} onClick={onForward}>
          →
        </button>
        <div className={styles.name}>
          {model.parent && !tabbed && (
            <button
              type="button"
              className={linkStyles.inlineLink}
              onClick={() => onNavigateTo?.({ entityType: 'spells', id: spell.parentId ?? '' })}
            >
              {model.parent}
            </button>
          )}
          <h1 id="spell-title">
            {tabbed ? tabbed.name : model.title}
            {!tabbed && <Cost model={model} />}
          </h1>
        </div>
        <button type="button" aria-label="Закрыть" onClick={onClose}>
          ✕
        </button>
      </header>
      {tabbed && <PartTabs whole={tabbed} parts={parts} active={active} onPick={setPicked} />}

      <div className={styles.scroll} data-card-scroll key={shown.id}>
        <div className={styles.side}>
          <Zone title="Параметры" className={styles.params}>
            <Facts model={model} look={look.params} />
          </Zone>
          {cast && (
            <Zone title="Броски">
              <Rolls {...own} look={look.rolls} />
            </Zone>
          )}
        </div>
        <Zone title="Описание" className={styles.main}>
          <div className={styles.prose}>
            <Description {...own} />
            {shown === tabbed && <PartList whole={tabbed} parts={parts} onPick={setPicked} />}
            {stacked.map((part) => (
              <PartDescription key={part.spell.id} {...part} look={look} />
            ))}
          </div>
        </Zone>
        <div className={styles.media}>
          {media.video}
          {media.images}
        </div>
      </div>
      {media.lightbox}
    </article>
  );
}
