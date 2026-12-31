import { useMemo, useState, type ReactNode } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { hintAttrs } from '@/features/db/linkifyEntities';
import { middleClick } from '@/features/db/openInNewTab';
import { useCompendiumOverlay } from '@/shared/compendium/CompendiumOverlayContext';
import { DetailLinkContext, HtmlBlock, formatBonus } from '@/widgets/entity/links';
import { ColumnPicker, useHiddenColumns } from './ColumnPicker';
import { effectRows, type EffectRow } from './effectRows';
import styles from './BalanceTable.module.css';

const percent = (value?: number) =>
  value === undefined ? null : (
    <small title="Шанс против равного врага">{Math.round(value * 100)}%</small>
  );
const text = (html: string | null, name: string) =>
  html ? <HtmlBlock html={html} rollLabel={name} className={styles.rule} /> : <i>Ничего</i>;

const COLUMNS: {
  id: string;
  label: string;
  wide?: boolean;
  cell: (row: EffectRow) => ReactNode;
}[] = [
  {
    id: 'bonus',
    label: 'Бросок',
    cell: (row) => (
      <>
        {row.bonus !== null && formatBonus(row.bonus)}
        {row.when && <small>{row.when}</small>}
      </>
    ),
  },
  {
    id: 'effect',
    label: 'Обычный эффект',
    wide: true,
    cell: (row) => (
      <>
        {text(row.effect, row.spell.name)}
        {percent(row.chance)}
      </>
    ),
  },
  {
    id: 'fail',
    label: 'Провал',
    wide: true,
    cell: (row) => (
      <>
        {text(row.fail, row.spell.name)}
        {row.fail && percent(row.weakChance)}
      </>
    ),
  },
  {
    id: 'crit-fail',
    label: 'Критический Провал',
    wide: true,
    cell: (row) => text(row.critFail, row.spell.name),
  },
  {
    id: 'keep',
    label: 'Удержание',
    cell: (row) => (row.keep ? row.keep : <i>Не нужно</i>),
  },
];

/** Effects of the spells side by side: a success, a Failure and a Critical Failure. */
export function EffectsTable({ spells }: { spells: Spell[] }) {
  const { openEntity, resolveByName, ensureLoaded } = useCompendiumOverlay();
  const { shown, toggle } = useHiddenColumns('balance-effects-hidden');
  const [query, setQuery] = useState('');
  const [school, setSchool] = useState('');
  const [failure, setFailure] = useState('');
  const rows = useMemo(() => effectRows(spells), [spells]);
  const schools = [...new Set(rows.map((row) => row.school))];
  const columns = COLUMNS.filter((column) => shown(column.id));
  const needle = query.trim().toLocaleLowerCase('ru');
  const visible = rows.filter(
    (row) =>
      (!school || row.school === school) &&
      (!failure || (failure === 'yes') === Boolean(row.fail)) &&
      row.spell.name.toLocaleLowerCase('ru').includes(needle),
  );
  const links = useMemo(
    () => ({ onNavigateTo: openEntity, resolveEntityByName: resolveByName, ensureLoaded }),
    [openEntity, resolveByName, ensureLoaded],
  );

  return (
    <DetailLinkContext.Provider value={links}>
      <div className={styles.controls}>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Найти заклинание"
          aria-label="Найти заклинание"
        />
        <select value={school} onChange={(e) => setSchool(e.target.value)} aria-label="Школа">
          <option value="">Все школы</option>
          {schools.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select value={failure} onChange={(e) => setFailure(e.target.value)} aria-label="Провал">
          <option value="">Провал: любой</option>
          <option value="yes">Есть эффект на Провал</option>
          <option value="no">Нет эффекта на Провал</option>
        </select>
      </div>
      <ColumnPicker columns={COLUMNS} shown={shown} onToggle={toggle} />
      <div className={styles.scroll} tabIndex={0} role="region" aria-label="Таблица эффектов">
        <table className={styles.effects}>
          <thead>
            <tr>
              <th scope="col">Заклинание</th>
              {columns.map((column) => (
                <th key={column.id} scope="col">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => {
              const ref = { entityType: 'spells' as const, id: row.spell.id };
              return (
                <tr key={row.key}>
                  <th scope="row">
                    <button
                      type="button"
                      onClick={() => openEntity(ref)}
                      {...middleClick(() => ref)}
                      {...hintAttrs(ref.entityType, ref.id)}
                    >
                      {row.spell.name}
                    </button>
                    <small>{row.school}</small>
                  </th>
                  {columns.map((column) => (
                    <td key={column.id} className={column.wide ? styles.wide : undefined}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {visible.length === 0 && <p>Ничего не нашлось. Попробуй другую школу или название.</p>}
      </div>
      <p className={styles.foe}>
        Заклинаний: {visible.length}. Проценты посчитаны против равного врага и уже учитывают
        попадание. Удержание показывает бонус повторного броска в конце хода Заклинателя.
      </p>
    </DetailLinkContext.Provider>
  );
}
