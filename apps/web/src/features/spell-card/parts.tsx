import { useEffect, useRef, type ReactNode } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { useDice, type RollType } from '@/features/dice';
import { renderScene, sceneLead } from '@/features/spell-demo/render';
import type { SpellScene } from '@/features/spell-demo/types';
import { Sign, actionWords } from '@/shared/glyphs/Glyphs';
import {
  EntityRefLink,
  HtmlBlock,
  LinkedValue,
  extractDbLinkRef,
  formatBonus,
  useDetailLinks,
} from '@/widgets/entity/links';
import linkStyles from '@/widgets/db-table/DetailModal.module.css';
import type { Block, Fact, SpellModel } from './model';
import styles from './SpellCard.module.css';

/** A spell of the card: the spell itself or one part of a combo or a device. */
export interface Part {
  spell: Spell;
  model: SpellModel;
}

/** One of the five zones of the card. */
export function Zone({
  title,
  extra,
  className,
  children,
}: {
  title: string;
  extra?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={[styles.zone, className].filter(Boolean).join(' ')}>
      <div className={styles.zoneHead}>
        <h2>{title}</h2>
        {extra}
      </div>
      {children}
    </section>
  );
}

/** Price of the spell in signs only, as next to a name in a rulebook. */
export function Cost({ model }: { model: SpellModel }) {
  const { actions, will, reaction } = model;
  if (!actions && !will && !reaction) return null;
  return (
    <span className={styles.cost}>
      {reaction ? <Sign kind="reaction" /> : actions > 0 && <Sign kind="action" count={actions} />}
      {will > 0 && <Sign kind="will" count={will} />}
    </span>
  );
}

function FactValue({ value = [], link, sign }: Fact) {
  const text = [value].flat();
  return (
    <>
      {sign && <Sign {...sign} />}
      <span>
        {sign?.kind === 'reaction' && 'Реакция'}
        {sign?.kind === 'action' && `${actionWords(sign.count)} `}
        {sign?.kind === 'will' && `${sign.count} `}
        {link ? <LinkedValue value={text} entityType={link} /> : text.join(', ')}
      </span>
    </>
  );
}

export function Facts({ model }: { model: SpellModel }) {
  return (
    <dl className={styles.facts}>
      {model.facts.map((fact) => (
        <div key={fact.label}>
          <dt>
            {fact.term ? <EntityRefLink name={fact.label} entityType={fact.term} /> : fact.label}
          </dt>
          <dd>
            <FactValue {...fact} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Quick rolls; every button names the dice it throws. */
export function Rolls({ spell, model }: Part) {
  const dice = useDice();
  const check = (label: string, rollType: RollType, bonus: number | null) => {
    const expression = bonus ? `1d12${formatBonus(bonus)}` : '1d12';
    return { label, dice: expression.slice(1), roll: { expression, rollType } };
  };
  const damage = (label: string, expression: string) => ({
    label,
    dice: expression,
    roll: { expression, applyCharacterBonus: false },
  });
  const buttons = [
    check('Аркана', 'arcana', null),
    model.hit !== null && check('Попадание', 'hit', model.hit),
    model.apply !== null && check('Наложение', 'apply', model.apply),
    model.damage && damage('Урон', model.damage.dice),
    model.damage &&
      model.damage.crit !== model.damage.dice &&
      damage('Крит. урон', model.damage.crit),
  ].filter((button) => button !== null && button !== false);
  return (
    <div className={styles.rolls} role="group" aria-label={`Броски: ${model.title}`}>
      {buttons.map(({ label, dice: shown, roll }) => (
        <button
          key={label}
          type="button"
          onClick={() =>
            dice.roll({ ...roll, label: `${spell.name}: ${label}`, spellId: spell.id })
          }
        >
          {label} <b>{shown}</b>
        </button>
      ))}
    </div>
  );
}

const MARKS: Record<string, string> = {
  'Критический успех':
    'M10 0l2.4 5.3 5.3-2.7-2.6 5.2L20 10l-4.9 2.2 2.6 5.2-5.3-2.7L10 20l-2.4-5.3-5.3 2.7 2.6-5.2L0 10l4.9-2.2-2.6-5.2 5.3 2.7z',
  'Повышение уровня': 'M10 0l9 9h-5.2L10 5.2 6.2 9H1zM10 10l9 9h-5.2L10 15.2 6.2 19H1z',
};

function BlockTitle({ block }: { block: Block }) {
  const { onNavigateTo } = useDetailLinks();
  const ref = extractDbLinkRef(block.ref);
  const mark = MARKS[block.title?.split(':')[0] ?? ''];
  return (
    <h3>
      {mark && (
        <svg viewBox="0 0 20 20" width="0.9em" height="0.9em" aria-hidden="true">
          <path d={mark} fill="currentColor" />
        </svg>
      )}
      {block.title}
      {block.bonus !== null && <span>{formatBonus(block.bonus)}</span>}
      {ref && onNavigateTo && (
        <button
          type="button"
          className={styles.help}
          title="Открыть правило"
          aria-label={`Правило: ${block.title}`}
          onClick={() => onNavigateTo(ref)}
        >
          ?
        </button>
      )}
    </h3>
  );
}

function BlockText({ block, name }: { block: Block; name: string }) {
  const html = (text: string, className = '') => (
    <HtmlBlock html={text} rollLabel={name} className={[styles.html, className].join(' ')} />
  );
  if (!block.success) return html(block.html, block.kind === 'story' ? styles.faint : '');
  return (
    <>
      {html(`<strong>Успех.</strong> ${block.success}`)}
      {html(`<strong>Провал.</strong> ${block.failure}`, block.failureMatters ? '' : styles.faint)}
    </>
  );
}

export const TEXT_VIEWS = ['panels', 'rail'] as const;
export type TextView = (typeof TEXT_VIEWS)[number];

/** Description in its own order, with one left edge for the whole text. */
export function Description({ spell, model, view }: Part & { view: TextView }) {
  const { blocks } = model;
  if (!blocks.length) return null;
  const item = (block: Block, key: number, label: ReactNode) => (
    <div key={key} className={[styles.block, styles[block.kind]].join(' ')}>
      {label}
      <div>
        <BlockText block={block} name={spell.name} />
      </div>
    </div>
  );
  if (view === 'rail') {
    const effect = blocks.findIndex((block) => block.kind === 'text');
    return (
      <div className={styles.rail}>
        {blocks.map((block, j) => {
          const plainLabel = block.kind === 'story' ? 'Образ' : j === effect ? 'Эффект' : '';
          return item(block, j, block.title ? <BlockTitle block={block} /> : <h3>{plainLabel}</h3>);
        })}
      </div>
    );
  }
  // Neighbouring bonuses stand side by side.
  const runs: { boost: boolean; from: number; items: Block[] }[] = [];
  blocks.forEach((block, j) => {
    const boost = block.kind === 'boost';
    const last = runs.at(-1);
    if (last?.boost === boost) last.items.push(block);
    else runs.push({ boost, from: j, items: [block] });
  });
  return (
    <div className={styles.panels}>
      {runs.map(({ boost, from, items }) => (
        <div key={from} className={boost ? styles.boosts : undefined}>
          {items.map((block, j) =>
            item(block, from + j, block.title && <BlockTitle block={block} />),
          )}
        </div>
      ))}
    </div>
  );
}

const BRIEF = ['Триггер', 'Дистанция', 'Цель', 'Длительность'];

/** A part of a combo or a device, printed in full inside the card of the whole. */
export function PartDescription({ spell, model, view }: Part & { view: TextView }) {
  const { onNavigateTo } = useDetailLinks();
  const brief = model.facts.filter((fact) => BRIEF.includes(fact.label));
  return (
    <div className={styles.part}>
      <h3>
        <button
          type="button"
          className={linkStyles.inlineLink}
          onClick={() => onNavigateTo?.({ entityType: 'spells', id: spell.id })}
        >
          {model.title}
        </button>
        <Cost model={model} />
      </h3>
      {brief.length > 0 && (
        <p className={styles.brief}>
          {brief.map((fact) => `${fact.label}: ${[fact.value ?? []].flat().join(', ')}`).join('. ')}
        </p>
      )}
      <Description spell={spell} model={model} view={view} />
    </div>
  );
}

/** Moments of the demo that stand in for illustrations until those are drawn. */
export const frameTimes = (scene: SpellScene) => [
  scene.poster,
  Math.min(scene.length - 0.7, scene.poster + 1.5),
];

export function Still({ scene, spell, at }: { scene: SpellScene; spell: Spell; at: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const paint = () => {
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx)
        renderScene(ctx, canvas.width, scene, spell, sceneLead(scene) + at, { title: false });
    };
    paint();
    void document.fonts?.load('800 40px "Onest Variable"', spell.name).then(paint);
  }, [scene, spell, at]);
  return <canvas ref={ref} width={1280} height={720} />;
}
