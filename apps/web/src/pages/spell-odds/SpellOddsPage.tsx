import { useEffect, useMemo, useState } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { middleClick } from '@/features/db/openInNewTab';
import { FOES, odds, type Odds } from '@/features/spell-odds/odds';
import { oddsRows, type OddsRow } from '@/features/spell-odds/profiles';
import { useCompendiumOverlay } from '@/shared/compendium/CompendiumOverlayContext';
import { CompendiumRepository } from '@/shared/repositories/CompendiumRepository';
import { Spinner } from '@/shared/ui';
import styles from './SpellOddsPage.module.css';

const SORTS = {
  average: 'Сколько Повреждений',
  chance: 'Шанс ранить',
  effect: 'Шанс эффекта',
  name: 'По названию',
} as const;
type Sort = keyof typeof SORTS;

const KINDS = { all: 'Все', damage: 'С уроном', effect: 'С эффектом' } as const;
type Kind = keyof typeof KINDS;

const percent = (value: number) => `${Math.round(value * 100)}%`;
const decimal = (value: number, digits = 2) => value.toFixed(digits).replace('.', ',');

const weight = (cell: Odds | undefined, sort: Sort): number => {
  if (sort === 'effect') return cell?.effect ?? -1;
  return (sort === 'chance' ? cell?.damage?.chance : cell?.damage?.average) ?? -1;
};

function cost(spell: Spell): string {
  const actions = spell.actions
    ? `${spell.actionType === 'Реакция' ? 'Реакция' : 'Действие'} ${spell.actions}`
    : 'Без Действия';
  const will = /\d+/.exec(spell.resources ?? '')?.[0];
  return will ? `${actions}, Воля ${will}` : actions;
}

function Cell({ value }: { value: Odds }) {
  const { effect, damage } = value;
  return (
    <>
      {effect !== undefined && (
        <p className={styles.effect}>
          Эффект <b>{percent(effect)}</b>
        </p>
      )}
      {damage && (
        <>
          <p>
            Ранит <b>{percent(damage.chance)}</b>, в среднем <b>{decimal(damage.average)}</b>
          </p>
          <div className={styles.bar} aria-hidden="true">
            {damage.split.map((share, index) => (
              <i key={index} style={{ width: `${share * 100}%` }} />
            ))}
          </div>
          <p className={styles.split}>
            {damage.split.map((share, index) => (
              <span key={index}>
                {index + 1}
                {index === 2 && '+'}: {percent(share)}
              </span>
            ))}
          </p>
        </>
      )}
    </>
  );
}

/** Chances of every spell to hurt or control weak, common, equal and strong enemies. */
export function SpellOddsPage() {
  const { openEntity } = useCompendiumOverlay();
  const [spells, setSpells] = useState<Spell[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [school, setSchool] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const [sort, setSort] = useState<Sort>('average');
  const [foeKey, setFoeKey] = useState('equal');
  const [turn, setTurn] = useState(false);
  const [sparks, setSparks] = useState(true);
  const [saveBonus, setSaveBonus] = useState(0);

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

  const rows = useMemo(() => oddsRows(spells ?? []), [spells]);
  const schools = useMemo(
    () => [...new Set(rows.flatMap((row) => row.spell.school ?? []))].sort(),
    [rows],
  );
  const foes = useMemo(
    () => FOES.map((foe) => ({ ...foe, save: foe.save + saveBonus })),
    [saveBonus],
  );
  const table = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        cells: foes.map((foe) => odds(row.attack, foe, { turn, sparks })),
      })),
    [rows, foes, turn, sparks],
  );

  const column = foes.findIndex((foe) => foe.key === foeKey);
  const needle = query.trim().toLocaleLowerCase('ru');
  const title = (row: OddsRow) => `${row.spell.name} ${row.label ?? ''}`;
  const visible = table
    .filter(
      (row) =>
        (!school || [row.spell.school].flat().includes(school)) &&
        (kind === 'all' || row.cells[0]?.[kind] !== undefined) &&
        title(row).toLocaleLowerCase('ru').includes(needle),
    )
    .sort(
      (a, b) =>
        (sort === 'name' ? 0 : weight(b.cells[column], sort) - weight(a.cells[column], sort)) ||
        title(a).localeCompare(title(b), 'ru'),
    );

  return (
    <div className={styles.page}>
      <h1>Шансы заклинаний</h1>
      <p className={styles.lead}>
        Насколько часто заклинание 1-го уровня срабатывает и сколько Повреждений наносит. Всё
        считается по текущим описаниям, поэтому правка в заклинании сразу меняет таблицу.
      </p>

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
        <label>
          Сначала
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            {Object.entries(SORTS).map(([key, text]) => (
              <option key={key} value={key}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <label>
          Спасбросок врагов
          <select value={saveBonus} onChange={(event) => setSaveBonus(Number(event.target.value))}>
            <option value={0}>как в правилах</option>
            <option value={1}>на 1 выше</option>
            <option value={2}>на 2 выше</option>
            <option value={3}>на 3 выше</option>
          </select>
        </label>
        <label>
          <input type="checkbox" checked={turn} onChange={(e) => setTurn(e.target.checked)} />
          За весь ход (3 Действия)
        </label>
        <label>
          <input type="checkbox" checked={sparks} onChange={(e) => setSparks(e.target.checked)} />С
          Огненными Искрами
        </label>
      </div>

      {failed && <p role="alert">Заклинания не загрузились. Обнови страницу.</p>}
      {!spells && !failed && <Spinner label="Загружаем..." />}
      {spells && (
        <>
          <p className={styles.legend} aria-live="polite">
            Строк: {visible.length}. Полоса и числа под ней: шанс нанести ровно 1, ровно 2, 3 и
            больше Повреждений.
          </p>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Заклинание</th>
                {foes.map((foe) => (
                  <th
                    key={foe.key}
                    scope="col"
                    aria-sort={foe.key === foeKey && sort !== 'name' ? 'descending' : undefined}
                  >
                    <button
                      type="button"
                      aria-pressed={foe.key === foeKey}
                      title="Сортировать по этому противнику"
                      onClick={() => setFoeKey(foe.key)}
                    >
                      {foe.name}
                    </button>
                    <small>
                      {foe.hint}. Здоровье {foe.health}
                      <br />
                      Уклонение {foe.evasion}, Спасбросок {foe.save}
                      <br />
                      Стойкость {foe.toughness.join('/')}
                    </small>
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
                      >
                        {row.spell.name}
                      </button>
                      {row.label && <span className={styles.variant}>{row.label}</span>}
                      <small>
                        {cost(row.spell)}
                        {turn && row.attack.repeats > 1 && `, ${row.attack.repeats} раза за ход`}
                        <br />
                        {[row.spell.school].flat().join(', ')}
                      </small>
                    </th>
                    {row.cells.map((value, index) => (
                      <td key={foes[index]!.key} data-foe={foes[index]!.name}>
                        <Cell value={value} />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length === 0 && <p>Ничего не нашлось. Попробуй другую школу или название.</p>}
        </>
      )}

      <h2>Как это посчитано</h2>
      <ul className={styles.notes}>
        <li>
          Бросок: d12 + Аркана 2 + число из описания. 12 или запас в 10 это Критический Успех.
        </li>
        <li>На критическом попадании цель сама проваливает Спасбросок.</li>
        <li>Шанс эффекта уже учитывает попадание, если заклинание сначала должно попасть.</li>
        <li>У заклинаний по области показан шанс для каждой цели отдельно.</li>
        <li>
          За ход Быстрые заклинания складываются в Серию Атак, остальные ранят по отдельности.
        </li>
        <li>
          Спасбросок Слабого и Обычного в правилах не записан: Слабому взято 2, Обычному 4, по их
          Уклонению.
        </li>
      </ul>
    </div>
  );
}
