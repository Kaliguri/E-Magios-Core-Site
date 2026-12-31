import { useMemo, useState, type CSSProperties } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { hintAttrs } from '@/features/db/linkifyEntities';
import { middleClick } from '@/features/db/openInNewTab';
import { doubleDice } from '@/features/spell-demo/dice';
import { FOES, fullDamage, odds, type Attack, type Odds } from '@/features/spell-odds/odds';
import { oddsRows, type OddsRow } from '@/features/spell-odds/profiles';
import {
  REACH,
  reach,
  USEFULNESS,
  usefulness,
  type Reach,
  type Usefulness,
} from '@/features/spell-odds/usefulness';
import { useCompendiumOverlay } from '@/shared/compendium/CompendiumOverlayContext';
import { Tabs } from '@/shared/ui';
import { ColumnPicker, useHiddenColumns } from './ColumnPicker';
import styles from './BalanceTable.module.css';

type Row = OddsRow & { cells: Odds[] };
type Tone = 'effect' | 'damage';

interface Column {
  key: string;
  /** Columns with one group are turned on and off together; the key by default. */
  group?: string;
  label: string;
  title: string;
  /** Undefined when the spell has no such number: these rows always stay last. */
  value: (row: Row) => number | string | undefined;
  text: (row: Row) => string;
  /** Shade of the cell and the value that gives the full shade. */
  tone?: Tone;
  full?: number;
  /** The first column of a group gets a dividing line. */
  first?: boolean;
}

const ALL = 'all';
const VIEWS = [
  { key: ALL, label: 'Все враги' },
  ...FOES.map((foe) => ({ key: foe.key, label: foe.name })),
];
const KINDS = { all: 'Все заклинания', damage: 'Только с уроном', effect: 'Только с эффектом' };
type Kind = keyof typeof KINDS;
const SHORT = ['Слаб.', 'Обыч.', 'Равн.', 'Сильн.'];

const percent = (value?: number) => (value === undefined ? '' : `${Math.round(value * 100)}%`);
const decimal = (value: number | undefined, digits: number) =>
  value === undefined ? '' : value.toFixed(digits).replace('.', ',');

function will(spell: Spell): number {
  return Number(/\d+/.exec(spell.resources ?? '')?.[0] ?? 0);
}

function cost(spell: Spell): string {
  const actions = spell.actions
    ? `${spell.actions} ${spell.actionType === 'Реакция' ? 'Р' : 'Д'}`
    : '0 Д';
  return will(spell) ? `${actions} + ${will(spell)} В` : actions;
}

function diceText({ dice, extra, mul, projectiles }: Attack): string {
  const formulas = mul === 2 ? dice.map(doubleDice) : dice;
  const blow = [...formulas, ...(extra ? [extra] : [])].join(' + ');
  return projectiles > 1 ? `${projectiles} × ${blow}` : blow;
}

const COMMON: Column[] = [
  {
    key: 'name',
    label: 'Заклинание',
    title: 'По названию',
    value: (row) => `${row.spell.name} ${row.label ?? ''}`,
    text: (row) => row.spell.name,
  },
  {
    key: 'cost',
    label: 'Цена',
    title: 'Д это Действия, Р это Реакции, В это Воля',
    value: (row) => (row.spell.actions ?? 0) + will(row.spell) / 10,
    text: (row) => cost(row.spell),
  },
  {
    key: 'dice',
    label: 'Кости',
    title: 'Кости урона, если всё попало. Порядок по среднему урону',
    value: (row) => fullDamage(row.attack) || undefined,
    text: (row) => diceText(row.attack),
  },
];

const LEVELS = Object.keys(USEFULNESS) as Usefulness[];
const PLACES = Object.keys(REACH) as Reach[];

const CONTEXT: Column[] = [
  {
    key: 'reach',
    label: 'Откуда',
    title: 'Где должен стоять Заклинатель. Вплотную опаснее, поэтому там урон выше',
    value: (row) => PLACES.indexOf(reach(row.spell)),
    text: (row) => REACH[reach(row.spell)],
    first: true,
  },
  {
    key: 'useful',
    label: 'Пригодится',
    title: 'Как часто в бою есть повод применить заклинание. Это оценка, а не расчёт',
    value: (row) => {
      const level = usefulness(row.spell.id)?.level;
      return level && LEVELS.length - LEVELS.indexOf(level);
    },
    text: (row) => {
      const level = usefulness(row.spell.id)?.level;
      return level ? USEFULNESS[level] : '';
    },
  },
];

const foeGroup = (
  prefix: string,
  tone: Tone,
  full: number,
  pick: (cell: Odds) => number | undefined,
  text: (value?: number) => string,
): Column[] =>
  FOES.map((foe, index) => ({
    key: `${prefix}-${foe.key}`,
    group: prefix,
    label: SHORT[index]!,
    title: `${foe.name}: ${foe.hint}`,
    value: (row) => pick(row.cells[index]!),
    text: (row) => text(pick(row.cells[index]!)),
    tone,
    full,
    first: index === 0,
  }));

const average = (value?: number) => decimal(value, 2);
const GROUPS: Record<string, string> = {
  effect: 'Эффект сработал',
  weak: 'Эффект Провала',
  chance: 'Ранит',
  average: 'Повреждений в среднем',
};
const groupOf = (column: Column) => column.group ?? column.key;
const labelOf = (column: Column) =>
  GROUPS[groupOf(column)] ?? (column.group === 'split' ? 'Сколько Повреждений' : column.label);
const COMPARE: Column[] = [
  ...foeGroup('effect', 'effect', 1, (cell) => cell.effect, percent),
  ...foeGroup('weak', 'effect', 1, (cell) => cell.weak, percent),
  ...foeGroup('chance', 'damage', 1, (cell) => cell.damage?.chance, percent),
  ...foeGroup('average', 'damage', 3, (cell) => cell.damage?.average, average),
];

function detailColumns(foe: number): Column[] {
  const damage = (row: Row) => row.cells[foe]!.damage;
  const key = FOES[foe]!.key;
  const split = ['Ровно 1', 'Ровно 2', '3 и больше'].map<Column>((label, index) => ({
    key: `split-${index}`,
    group: 'split',
    label,
    title: `Шанс нанести Повреждений: ${label.toLocaleLowerCase('ru')}`,
    value: (row) => damage(row)?.split[index],
    text: (row) => percent(damage(row)?.split[index]),
    tone: 'damage',
    full: 1,
    first: index === 0,
  }));
  return [
    {
      key: `effect-${key}`,
      group: 'effect',
      label: 'Эффект',
      title: 'Шанс, что эффект сработает',
      value: (row) => row.cells[foe]!.effect,
      text: (row) => percent(row.cells[foe]!.effect),
      tone: 'effect',
      full: 1,
      first: true,
    },
    {
      key: `weak-${key}`,
      group: 'weak',
      label: 'Провал',
      title: 'Шанс, что сработает только слабый эффект Провала',
      value: (row) => row.cells[foe]!.weak,
      text: (row) => percent(row.cells[foe]!.weak),
      tone: 'effect',
      full: 1,
    },
    {
      key: 'raw',
      label: 'Урон',
      title: 'Средний урон до Стойкости, с промахами и критами',
      value: (row) => damage(row)?.raw,
      text: (row) => decimal(damage(row)?.raw, 1),
      tone: 'damage',
      full: 24,
      first: true,
    },
    {
      key: `chance-${key}`,
      group: 'chance',
      label: 'Ранит',
      title: 'Шанс нанести хотя бы 1 Повреждение',
      value: (row) => damage(row)?.chance,
      text: (row) => percent(damage(row)?.chance),
      tone: 'damage',
      full: 1,
    },
    {
      key: `average-${key}`,
      group: 'average',
      label: 'Повреждений',
      title: 'Сколько Повреждений в среднем',
      value: (row) => damage(row)?.average,
      text: (row) => average(damage(row)?.average),
      tone: 'damage',
      full: 3,
    },
    ...split,
  ];
}

function compare(a: Row, b: Row, column: Column, descending: boolean): number {
  const [left, right] = [column.value(a), column.value(b)];
  if (left === undefined || right === undefined) {
    return Number(left === undefined) - Number(right === undefined);
  }
  const order =
    typeof left === 'number' ? left - (right as number) : left.localeCompare(String(right), 'ru');
  return descending ? -order : order;
}

function shade(column: Column, row: Row): CSSProperties | undefined {
  const value = column.value(row);
  if (!column.tone || !column.full || typeof value !== 'number') return undefined;
  const strength = Math.round(Math.min(1, value / column.full) * 55);
  const color = column.tone === 'effect' ? '#4a8fd6' : '#d98a12';
  return { background: `color-mix(in srgb, ${color} ${strength}%, transparent)` };
}

/** Sortable table: how often every spell works and how much it hurts, by enemy. */
export function OddsTable({ spells }: { spells: Spell[] }) {
  const { openEntity } = useCompendiumOverlay();
  const { shown, toggle } = useHiddenColumns('balance-odds-hidden', ['weak']);
  const [view, setView] = useState(ALL);
  const [sort, setSort] = useState({ key: 'average-equal', descending: true });
  const [query, setQuery] = useState('');
  const [school, setSchool] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const [turn, setTurn] = useState(false);
  const [sparks, setSparks] = useState(true);
  const [place, setPlace] = useState<Reach | ''>('');
  const [saveBonus, setSaveBonus] = useState(0);

  const rows = useMemo(() => oddsRows(spells), [spells]);
  const schools = useMemo(
    () => [...new Set(rows.flatMap((row) => row.spell.school ?? []))].sort(),
    [rows],
  );
  const table = useMemo<Row[]>(
    () =>
      rows.map((row) => ({
        ...row,
        cells: FOES.map((foe) =>
          odds(row.attack, { ...foe, save: foe.save + saveBonus }, { turn, sparks }),
        ),
      })),
    [rows, saveBonus, turn, sparks],
  );

  const foe = FOES.findIndex((item) => item.key === view);
  const all = [...COMMON, ...(foe < 0 ? COMPARE : [...CONTEXT, ...detailColumns(foe)])];
  // The name always stays: without it the rows mean nothing.
  const columns = all.filter((column) => column.key === 'name' || shown(groupOf(column)));
  const choices = [
    ...new Map(
      all
        .slice(1)
        .map((column) => [groupOf(column), { id: groupOf(column), label: labelOf(column) }]),
    ).values(),
  ];
  const sorted = columns.find((column) => column.key === sort.key) ?? columns[0]!;
  const needle = query.trim().toLocaleLowerCase('ru');
  const visible = table
    .filter(
      (row) =>
        (!school || [row.spell.school].flat().includes(school)) &&
        (!place || reach(row.spell) === place) &&
        (kind === 'all' || row.cells[0]![kind] !== undefined) &&
        String(COMMON[0]!.value(row)).toLocaleLowerCase('ru').includes(needle),
    )
    .sort((a, b) => compare(a, b, sorted, sort.descending) || compare(a, b, COMMON[0]!, false));

  const changeView = (next: string) => {
    setView(next);
    // Keep sorting by the same number, but for the enemy now on screen.
    const metric = /^(effect|weak|chance|average)-/.exec(sort.key)?.[1];
    const kept = next === ALL ? COMMON : [...COMMON, ...CONTEXT];
    if (!kept.some((column) => column.key === sort.key)) {
      setSort({ key: `${metric ?? 'average'}-${next === ALL ? 'equal' : next}`, descending: true });
    }
  };
  const sortBy = (key: string) =>
    setSort({ key, descending: sort.key === key ? !sort.descending : key !== 'name' });

  const header = (column: Column, rowSpan?: number) => {
    const active = column.key === sorted.key;
    return (
      <th
        key={column.key}
        scope="col"
        rowSpan={rowSpan}
        className={column.first ? styles.first : undefined}
        aria-sort={active ? (sort.descending ? 'descending' : 'ascending') : undefined}
      >
        <button type="button" title={column.title} onClick={() => sortBy(column.key)}>
          {column.label}
          <span aria-hidden="true">{active ? (sort.descending ? '↓' : '↑') : ''}</span>
        </button>
      </th>
    );
  };

  return (
    <>
      <Tabs items={VIEWS} active={view} onChange={changeView} variant="pills" />

      <div className={styles.controls}>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Найти заклинание"
          aria-label="Найти заклинание"
        />
        <select
          value={school}
          onChange={(event) => setSchool(event.target.value)}
          aria-label="Школа"
        >
          <option value="">Все школы</option>
          {schools.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value as Kind)}
          aria-label="Что показывать"
        >
          {Object.entries(KINDS).map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
        <select
          value={place}
          onChange={(event) => setPlace(event.target.value as Reach | '')}
          aria-label="Откуда"
        >
          <option value="">С любого расстояния</option>
          {Object.entries(REACH).map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
        <select
          value={saveBonus}
          onChange={(event) => setSaveBonus(Number(event.target.value))}
          aria-label="Спасбросок врагов"
        >
          <option value={0}>Спасбросок по правилам</option>
          <option value={1}>Спасбросок +1</option>
          <option value={2}>Спасбросок +2</option>
          <option value={3}>Спасбросок +3</option>
        </select>
        <label>
          <input type="checkbox" checked={turn} onChange={(e) => setTurn(e.target.checked)} />
          За весь ход
        </label>
        <label>
          <input type="checkbox" checked={sparks} onChange={(e) => setSparks(e.target.checked)} />
          Огненные Искры
        </label>
      </div>

      <ColumnPicker columns={choices} shown={shown} onToggle={toggle} />

      {foe >= 0 && (
        <p className={styles.foe}>
          {FOES[foe]!.name} ({FOES[foe]!.hint}): Здоровье {FOES[foe]!.health}, Уклонение{' '}
          {FOES[foe]!.evasion}, Спасбросок {FOES[foe]!.save + saveBonus}, Стойкость{' '}
          {FOES[foe]!.toughness.join('/')}
        </p>
      )}
      <div className={styles.scroll} tabIndex={0} role="region" aria-label="Таблица шансов">
        <table className={foe < 0 ? styles.compare : styles.detail}>
          <thead>
            {foe < 0 ? (
              <>
                <tr>
                  {columns
                    .filter((column) => !GROUPS[groupOf(column)])
                    .map((column) => header(column, 2))}
                  {Object.keys(GROUPS)
                    .filter(shown)
                    .map((group) => (
                      <th
                        key={group}
                        colSpan={FOES.length}
                        scope="colgroup"
                        className={styles.first}
                      >
                        {GROUPS[group]}
                      </th>
                    ))}
                </tr>
                <tr>
                  {columns
                    .filter((column) => GROUPS[groupOf(column)])
                    .map((column) => header(column))}
                </tr>
              </>
            ) : (
              <tr>{columns.map((column) => header(column))}</tr>
            )}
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
                    {row.label && <small>{row.label}</small>}
                  </th>
                  {columns.slice(1).map((column) => (
                    <td
                      key={column.key}
                      className={column.first ? styles.first : undefined}
                      style={shade(column, row)}
                    >
                      {column.text(row)}
                      {column.key === 'useful' && (
                        <small className={styles.when}>{usefulness(row.spell.id)?.when}</small>
                      )}
                      {column.key === 'cost' && turn && row.attack.repeats > 1 && (
                        <small>× {row.attack.repeats}</small>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {visible.length === 0 && <p>Ничего не нашлось. Попробуй другую школу или название.</p>}
      </div>

      <details className={styles.notes}>
        <summary>Как это посчитано</summary>
        <ul>
          <li>Всё 1-го уровня. Числа берутся из описаний заклинаний и меняются вместе с ними.</li>
          <li>Цена: Д это Действия, Р это Реакции, В это Воля.</li>
          <li>
            Враги: Слабый это Сброд, Равный это Элита со статами игрока, Сильный это Элита на
            уровень выше.
          </li>
          <li>
            «Пригодится» и «Откуда» это оценка, а не расчёт: сильным и ещё универсальным заклинанием
            пользуются чаще.
          </li>
          <li>Бросок: d12 + Аркана 2 + число из описания. 12 или запас в 10 это крит.</li>
          <li>На критическом попадании цель сама проваливает Спасбросок.</li>
          <li>Шанс эффекта уже учитывает попадание, если заклинание сначала должно попасть.</li>
          <li>У заклинаний по области числа указаны для каждой цели отдельно.</li>
          <li>За ход Быстрые заклинания складываются в Серию Атак, остальные ранят отдельно.</li>
          <li>В стену цель влетает один раз: стоящего вплотную удар о неё не ранит.</li>
          <li>Эффект Провала срабатывает, если не хватило от 1 до 4 и на кости не выпала 1.</li>
          <li>Спасбросок: Слабый 7, Обычный и Равный 9, Сильный 11.</li>
        </ul>
      </details>
    </>
  );
}
