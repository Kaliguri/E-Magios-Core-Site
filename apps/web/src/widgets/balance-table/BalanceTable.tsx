import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Spell } from '@/entities/compendium/types';
import { CompendiumRepository } from '@/shared/repositories/CompendiumRepository';
import { Spinner, Tabs } from '@/shared/ui';
import { EffectsTable } from './EffectsTable';
import { OddsTable } from './OddsTable';
import styles from './BalanceTable.module.css';

const MODES = [
  { key: 'odds', label: 'Баланс' },
  { key: 'effects', label: 'Эффекты и Провалы' },
] as const;

/** Everything needed to balance the rules in one place; for now it covers spells. */
export function BalanceTable() {
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') === 'effects' ? 'effects' : 'odds';
  const [spells, setSpells] = useState<Spell[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    CompendiumRepository.getSpells().then(
      (loaded) => alive && setSpells(loaded),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className={styles.page}>
      <Tabs
        items={MODES}
        active={mode}
        onChange={(next) => setParams({ tab: 'balance', mode: next }, { replace: true })}
      />
      {failed && <p role="alert">Заклинания не загрузились. Обнови страницу.</p>}
      {!spells && !failed && <Spinner label="Загружаем..." />}
      {spells &&
        (mode === 'odds' ? <OddsTable spells={spells} /> : <EffectsTable spells={spells} />)}
    </div>
  );
}
