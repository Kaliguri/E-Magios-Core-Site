import { useState } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { useDice } from '@/features/dice';
import { arcanaOf, healDifficulty, healWorks } from './heal';
import styles from './SpellCard.module.css';

const TOP_LEVEL = 20;

function Level({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className={styles.level} role="group" aria-label={label}>
      <span>{label}</span>
      <button
        type="button"
        className={styles.quiet}
        aria-label={`${label}: меньше`}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <b aria-live="polite">{value}</b>
      <button
        type="button"
        className={styles.quiet}
        aria-label={`${label}: больше`}
        disabled={value >= TOP_LEVEL}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}

/** Counts the difficulty of healing and throws the Arcana of the cast against it. */
export function HealRoll({ spell }: { spell: Spell }) {
  const dice = useDice();
  const character = dice.rollFromCharacter
    ? dice.characters.find((one) => one.id === dice.selectedCharacterId)
    : undefined;
  const [ownLevel, setOwnLevel] = useState(1);
  const [target, setTarget] = useState(1);
  const [result, setResult] = useState<string | null>(null);
  const caster = character?.level ?? ownLevel;
  const difficulty = healDifficulty(caster, target);

  const throwDice = () => {
    const entry = dice.roll({
      // A chosen character adds its own Arcana and bonuses.
      expression: character ? '1d12' : `1d12+${arcanaOf(caster)}`,
      rollType: 'arcana',
      label: `${spell.name}: Исцеление${difficulty === null ? '' : `, Сложность ${difficulty}`}`,
      spellId: spell.id,
    });
    if (!entry) return;
    const verdict = entry.isCrit
      ? 'Критический Успех'
      : healWorks(entry.total, false, difficulty)
        ? 'лечение удалось'
        : 'лечение не подействовало';
    setResult(`${entry.total}: ${verdict}`);
  };
  const change = (set: (value: number) => void) => (value: number) => {
    set(value);
    setResult(null);
  };

  return (
    <div className={styles.heal}>
      {character ? (
        <div className={styles.level}>
          <span>{character.name}, уровень</span>
          <b>{caster}</b>
        </div>
      ) : (
        <Level label="Ваш уровень" value={ownLevel} onChange={change(setOwnLevel)} />
      )}
      <Level label="Уровень цели" value={target} onChange={change(setTarget)} />
      <div className={styles.rolls} style={{ gridTemplateColumns: '1fr' }}>
        <button type="button" onClick={throwDice}>
          <span>{difficulty === null ? 'Лечит всегда, бросок на крит' : 'Бросить Аркану'}</span>
          <b>{difficulty === null ? 'Исцелить' : `Сложность ${difficulty}`}</b>
        </button>
      </div>
      {result && (
        <p className={styles.healResult} role="status">
          {result}
        </p>
      )}
    </div>
  );
}
