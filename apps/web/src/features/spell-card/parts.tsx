import { useEffect, useRef } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { useDice, type RollType } from '@/features/dice';
import { renderScene, sceneLead } from '@/features/spell-demo/render';
import type { SpellScene } from '@/features/spell-demo/types';
import { HtmlBlock, LinkedValue, formatBonus } from '@/widgets/entity/links';
import type { Rule, SpellModel } from './model';
import styles from './SpellCard.module.css';

/** Price of the spell in the same signs as in the demo. */
export function Cost({ model }: { model: SpellModel }) {
  const { actions, will, reaction } = model;
  if (!actions && !will) return null;
  const unit = reaction ? 'реакция' : actions === 1 ? 'действие' : 'действия';
  const text = [actions && `${actions} ${unit}`, will && `${will} Воля`].filter(Boolean).join(', ');
  return (
    <div className={styles.cost}>
      <span aria-hidden="true" className={styles.pips}>
        {Array.from({ length: actions }, (_, j) => (
          <i key={j} className={reaction ? styles.reaction : styles.action} />
        ))}
        {Array.from({ length: will }, (_, j) => (
          <i key={`w${j}`} className={styles.will} />
        ))}
      </span>
      {text}
    </div>
  );
}

export function Heading({ model }: { model: SpellModel }) {
  return (
    <header className={styles.heading}>
      {model.parent && <p className={styles.parent}>{model.parent}</p>}
      <h1>{model.title}</h1>
      <div className={styles.meta}>
        {model.schools.length > 0 && (
          <span className={styles.school}>
            <LinkedValue value={model.schools} entityType="schools" />
          </span>
        )}
        {model.types.length > 0 && (
          <span className={styles.types}>
            <LinkedValue value={model.types} entityType="action-types" />
          </span>
        )}
      </div>
    </header>
  );
}

export function Facts({ model }: { model: SpellModel }) {
  return (
    <dl className={styles.facts}>
      {model.facts.map(({ label, value, link }) => (
        <div key={label} className={label === 'Урон' ? styles.main : undefined}>
          <dt>{label}</dt>
          <dd>
            {link ? <LinkedValue value={value} entityType={link} /> : [value].flat().join(', ')}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Quick rolls; every button names the dice it throws. */
export function Rolls({ spell, model }: { spell: Spell; model: SpellModel }) {
  const dice = useDice();
  const check = (label: string, type: RollType, bonus: number | null) => (
    <button
      type="button"
      onClick={() =>
        dice.roll({
          expression: bonus ? `1d12${formatBonus(bonus)}` : '1d12',
          rollType: type,
          label: `${spell.name}: ${label}`,
          spellId: spell.id,
        })
      }
    >
      {label} <b>{bonus === null ? 'd12' : `d12 ${formatBonus(bonus)}`}</b>
    </button>
  );
  const damage = (label: string, expression: string, className: string) => (
    <button
      type="button"
      className={className}
      onClick={() =>
        dice.roll({
          expression,
          label: `${spell.name}: ${label}`,
          spellId: spell.id,
          applyCharacterBonus: false,
        })
      }
    >
      {label} <b>{expression}</b>
    </button>
  );
  return (
    <div className={styles.rolls} role="group" aria-label="Броски">
      {check('Аркана', 'arcana', null)}
      {model.hit !== null && check('Попадание', 'hit', model.hit)}
      {model.apply !== null && check('Наложение', 'apply', model.apply)}
      {model.damage && damage('Урон', model.damage.dice, styles.damage)}
      {model.damage &&
        model.damage.crit !== model.damage.dice &&
        damage('Крит', model.damage.crit, styles.critRoll)}
    </div>
  );
}

function RuleBlock({ rule, name }: { rule: Rule; name: string }) {
  return (
    <section className={styles.rule}>
      <h3>
        {rule.title}
        {rule.bonus !== null && <span>{formatBonus(rule.bonus)}</span>}
      </h3>
      {rule.success ? (
        <div className={styles.outcomes}>
          <div className={styles.success}>
            <h4>Успех</h4>
            <HtmlBlock html={rule.success} rollLabel={name} className={styles.html} />
          </div>
          <div className={styles.failure}>
            <h4>Провал</h4>
            <HtmlBlock html={rule.failure ?? ''} rollLabel={name} className={styles.html} />
          </div>
        </div>
      ) : (
        <HtmlBlock html={rule.html} rollLabel={name} className={styles.html} />
      )}
    </section>
  );
}

export function Story({ spell, model }: { spell: Spell; model: SpellModel }) {
  return (
    <div className={styles.story}>
      {model.image && (
        <HtmlBlock html={model.image} className={[styles.html, styles.image].join(' ')} />
      )}
      {model.body.length > 0 && (
        <HtmlBlock html={model.body.join('\n\n')} rollLabel={spell.name} className={styles.html} />
      )}
    </div>
  );
}

export function Rules({ spell, model }: { spell: Spell; model: SpellModel }) {
  return (
    <div className={styles.rules}>
      {model.rules.map((rule, j) => (
        <RuleBlock key={j} rule={rule} name={spell.name} />
      ))}
      {model.crit && (
        <section className={[styles.rule, styles.crit].join(' ')}>
          <h3>Критический успех</h3>
          <HtmlBlock html={model.crit} rollLabel={spell.name} className={styles.html} />
        </section>
      )}
      {model.scaling && (
        <section className={styles.rule}>
          <h3>С ростом уровня</h3>
          <HtmlBlock html={model.scaling} rollLabel={spell.name} className={styles.html} />
        </section>
      )}
    </div>
  );
}

const frameTimes = (scene: SpellScene) => [
  -0.45,
  scene.poster * 0.55,
  scene.poster,
  Math.min(scene.length - 0.7, scene.poster + 1.5),
];

function Still({
  scene,
  spell,
  at,
  onPick,
}: {
  scene: SpellScene;
  spell: Spell;
  at: number;
  onPick: () => void;
}) {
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
  return (
    <button type="button" onClick={onPick} aria-label="Показать этот момент в видео">
      <canvas ref={ref} width={640} height={360} />
    </button>
  );
}

/** Key moments of the demo; a click moves the player there. */
export function Frames({
  scene,
  spell,
  onPick,
}: {
  scene: SpellScene;
  spell: Spell;
  onPick: (at: number) => void;
}) {
  return (
    <div className={styles.frames}>
      {frameTimes(scene).map((at) => (
        <Still key={at} scene={scene} spell={spell} at={at} onPick={() => onPick(at)} />
      ))}
    </div>
  );
}
