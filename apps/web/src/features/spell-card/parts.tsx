import { useEffect, useRef, type ReactNode } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { useDice, type RollType } from '@/features/dice';
import { renderScene, sceneLead } from '@/features/spell-demo/render';
import type { SpellScene } from '@/features/spell-demo/types';
import { ActionSign, ReactionSign, WillSign, actionWords } from '@/shared/glyphs/Glyphs';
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
      {reaction ? <ReactionSign /> : actions > 0 && <ActionSign count={actions} />}
      {will > 0 && <WillSign count={will} />}
    </span>
  );
}

function FactValue({ value = [], link, sign }: Fact) {
  const text = [value].flat();
  return (
    <>
      {sign?.kind === 'action' && <ActionSign count={sign.count} />}
      {sign?.kind === 'will' && <WillSign count={sign.count} />}
      {sign?.kind === 'reaction' && <ReactionSign />}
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

function BlockTitle({ block }: { block: Block }) {
  const { onNavigateTo } = useDetailLinks();
  const ref = extractDbLinkRef(block.ref);
  return (
    <h3>
      {ref && onNavigateTo ? (
        <button type="button" className={linkStyles.inlineLink} onClick={() => onNavigateTo(ref)}>
          {block.title}
        </button>
      ) : (
        block.title
      )}
      {block.bonus !== null && <span>{formatBonus(block.bonus)}</span>}
    </h3>
  );
}

/** Description in its own order: paragraphs, then checks with both outcomes. */
export function Description({ spell, model }: Part) {
  return (
    <>
      {model.blocks.map((block, j) => (
        <div key={j} className={styles.block}>
          {block.title && <BlockTitle block={block} />}
          {block.success ? (
            <dl className={styles.outcomes}>
              <dt>Успех</dt>
              <dd>
                <HtmlBlock html={block.success} rollLabel={spell.name} className={styles.html} />
              </dd>
              <dt>Провал</dt>
              <dd>
                <HtmlBlock
                  html={block.failure ?? ''}
                  rollLabel={spell.name}
                  className={styles.html}
                />
              </dd>
            </dl>
          ) : (
            <HtmlBlock html={block.html} rollLabel={spell.name} className={styles.html} />
          )}
        </div>
      ))}
    </>
  );
}

const BRIEF = ['Триггер', 'Дистанция', 'Цель', 'Длительность'];

/** A part of a combo or a device, printed in full inside the card of the whole. */
export function PartDescription({ spell, model }: Part) {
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
      <Description spell={spell} model={model} />
    </div>
  );
}

/** Moments of the demo that stand in for illustrations until those are drawn. */
export const frameTimes = (scene: SpellScene) => [
  scene.poster,
  Math.min(scene.length - 0.7, scene.poster + 1.5),
  scene.poster * 0.55,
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
