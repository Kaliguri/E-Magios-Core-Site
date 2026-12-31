import { useState } from 'react';
import styles from './BalanceTable.module.css';

export interface ColumnChoice {
  id: string;
  label: string;
}

/** Hidden columns of one table, remembered between visits. */
export function useHiddenColumns(storageKey: string, byDefault: string[] = []) {
  const [hidden, setHidden] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      return Array.isArray(saved) ? saved.map(String) : byDefault;
    } catch {
      return byDefault;
    }
  });
  const toggle = (id: string) => {
    const next = hidden.includes(id) ? hidden.filter((other) => other !== id) : [...hidden, id];
    setHidden(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Remembering the choice is optional.
    }
  };
  return { shown: (id: string) => !hidden.includes(id), toggle };
}

/** Checkboxes that turn the columns of a table on and off. */
export function ColumnPicker({
  columns,
  shown,
  onToggle,
}: {
  columns: ColumnChoice[];
  shown: (id: string) => boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <fieldset className={styles.picker}>
      <legend>Столбцы</legend>
      {columns.map(({ id, label }) => (
        <label key={id}>
          <input type="checkbox" checked={shown(id)} onChange={() => onToggle(id)} />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
