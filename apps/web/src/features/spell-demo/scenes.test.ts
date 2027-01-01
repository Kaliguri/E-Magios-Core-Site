import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { Spell } from '@/entities/compendium/types';
import { critDoubles, doubleDice, extractDice, fillDice } from './dice';
import { renderScene, sceneDuration, willCost } from './render';
import { SCENES } from './scenes';

const spells = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/spells.json'), 'utf8'),
) as Spell[];

/** Accepts any canvas call; numbers must be finite, radii non-negative, dice resolved. */
function stubContext() {
  const problems = new Set<string>();
  const store: Record<string, unknown> = { globalAlpha: 1 };
  const ctx = new Proxy(store, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      return (...args: unknown[]) => {
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) problems.add(prop);
        if (prop === 'arc' && (args[2] as number) < 0) problems.add('negative radius');
        if (prop === 'fillText' && /\?$|[{}]/.test(String(args[0]).replace('что я?..', ''))) {
          if (!String(args[0]).endsWith('друзья?') && args[0] !== 'Друг?') {
            problems.add(`unresolved dice: ${args[0]}`);
          }
        }
        if (prop === 'measureText') return { width: 100 };
        if (prop.startsWith('create')) return { addColorStop: () => undefined };
        return undefined;
      };
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, problems };
}

// jsdom has no canvas and no Path2D; the stage then paints every tile itself.
vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
vi.stubGlobal('Path2D', class {});

/** New spells whose texts are still settling; remove a name once its scene is drawn. */
const AWAITING_SCENE = [
  'туман',
  'ливень',
  'водяная-сфера',
  'водяное-зачарование',
  'водяной-поток',
  'водяной-толчок',
  'водяной-облик',
  'водяной-оберег',
  'отлив',
  'прилив',
  'мягкая-остановка',
  'притягивание',
  'на-крыльях-ветра',
  'усиленный-порыв',
  'стойка-неуловимости',
  'водяной-элементаль-призвать-элементаля',
  'водяной-элементаль-приказ-ударить',
  'водяной-элементаль-приказ-водяной-шаг',
  'водяной-элементаль-приказ-защитная-форма',
  'водяной-элементаль-приказ-боевая-форма',
  'водяной-элементаль-приказ-поглотить',
];

const byId = (id?: string) => spells.find((s) => s.id === id);

describe('spell scenes', () => {
  it.each(Object.entries(SCENES))('%s renders at any time', (id, scene) => {
    const spell = byId(id);
    expect(spell, 'scene id must exist in the compendium').toBeDefined();

    const { ctx, problems } = stubContext();
    const duration = sceneDuration(scene);
    for (let time = 0; time <= duration; time += 0.1) {
      const borrowed = byId(scene.borrows);
      renderScene(ctx, 1600, scene, spell!, time, { borrowed });
      if (scene.crit) {
        renderScene(ctx, 1600, scene, spell!, time, { borrowed, crit: true, labels: 'group' });
      }
    }
    expect([...problems]).toEqual([]);
    expect(duration).toBeGreaterThanOrEqual(3);
    expect(duration).toBeLessThanOrEqual(15);
    expect(scene.board).toBeGreaterThanOrEqual(8);
    expect(scene.board).toBeLessThanOrEqual(64);
  });

  it('covers every spell except the headings of composite ones', () => {
    const missing = spells.filter((s) => !SCENES[s.id]).map((s) => s.id);
    const lonely = missing.filter((id) => !spells.some((s) => s.id.startsWith(`${id}-`)));
    const parts = missing.filter((id) => byId(id)?.isSubSpell);
    expect([...new Set([...lonely, ...parts])].sort()).toEqual([...AWAITING_SCENE].sort());
    expect(missing).toHaveLength(13 + AWAITING_SCENE.length);
  });

  it.each(Object.entries(SCENES))(
    '%s shows a critical success only if the rules have it',
    (id, scene) => {
      const described = /Критический Успех/i.test(byId(id)?.description ?? '');
      expect({ crit: !!scene.crit, single: !!scene.single }).toEqual({
        crit: described,
        single: !described,
      });
    },
  );

  it('takes damage dice from the spell description', () => {
    const text = 'Наносит 5d6 урона и 1d4+1 потом.\n\nКритический Успех: 9d9.';
    const dice = { own: extractDice(text), borrowed: ['1d6+1'] };
    expect(fillDice('{1} + {2} / {b1}', dice)).toBe('5d6 + 1d4+1 / 1d6+1');
  });

  it('doubles dice and the bonus on a critical success', () => {
    expect(doubleDice('4d6')).toBe('8d6');
    expect(doubleDice('2d6+2')).toBe('4d6+4');
    expect(critDoubles(byId('огненный-шар')?.description)).toBe(true);
    expect(critDoubles(byId('щит-арканы')?.description)).toBe(false);
  });

  it('parses the Will cost', () => {
    expect(willCost('Воля (2)')).toBe(2);
    expect(willCost('Опционально — Воля (1)')).toBe(0);
    expect(willCost(undefined)).toBe(0);
  });
});
