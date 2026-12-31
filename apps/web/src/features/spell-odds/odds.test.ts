import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Spell } from '@/entities/compendium/types';
import { check, FOES, odds, roll } from './odds';
import { oddsRows, VARIANTS } from './profiles';
import { reach, usefulness } from './usefulness';

const spells = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/spells.json'), 'utf8'),
) as Spell[];
const rows = oddsRows(spells);
const equal = FOES.find((foe) => foe.key === 'equal')!;
const row = (id: string, label?: string) =>
  rows.find((item) => item.spell.id === id && (!label || item.label === label))!;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe('dice and checks', () => {
  it('hits an equal foe on 4+ and imposes effects on 7+', () => {
    const hit = check(0, 6);
    expect(hit.crit + hit.hit).toBeCloseTo(9 / 12);
    const effect = check(0, 9);
    expect(effect.crit + effect.hit).toBeCloseTo(6 / 12);
  });

  it('crits on 12 or ten above the target', () => {
    expect(check(0, 6).crit).toBeCloseTo(1 / 12);
    expect(check(2, 4).crit).toBeCloseTo(3 / 12);
  });

  it('tells a Failure from a Critical Failure, and a natural 1 is always critical', () => {
    // Equal foe: 2-6 miss by 1-5, so a 2 is already critical.
    expect(check(0, 9).fail).toBeCloseTo(4 / 12);
    expect(check(2, 9).fail).toBeCloseTo(3 / 12);
    const sure = check(9, 9);
    expect([sure.crit + sure.hit, sure.fail]).toEqual([expect.closeTo(11 / 12), expect.closeTo(0)]);
  });

  it('doubles both the dice and the number', () => {
    const doubled = roll('1d6+2', 2);
    expect(doubled[5]).toBe(0);
    expect(doubled[6]).toBeCloseTo(1 / 36);
    expect(sum(doubled)).toBeCloseTo(1);
  });
});

describe('spell odds', () => {
  it('counts a plain attack', () => {
    const { damage } = odds(row('выстрел-арканы').attack, equal);
    // A normal hit needs a six; a crit rolls 2d6+4 against 8.
    expect(damage!.chance).toBeCloseTo((8 / 12) * (1 / 6) + (1 / 12) * (33 / 36));
  });

  it('sums a series of Quick spells before comparing with Toughness', () => {
    const turn = odds(row('выстрел-арканы').attack, equal, { turn: true });
    expect(turn.damage!.average).toBeCloseTo(1.28, 1);
  });

  it('needs both rolls for control, and a critical hit fails the Save', () => {
    const { effect, weak } = odds(row('цепи-арканы').attack, equal);
    expect(weak).toBeCloseTo((8 / 12) * (3 / 12));
    expect(effect).toBeCloseTo(1 / 12 + (8 / 12) * (8 / 12));
  });

  it('deals wall damage only when the target is pushed', () => {
    const free = odds(row('воздушный-кулак', 'без стены').attack, equal).damage!;
    const wall = odds(row('воздушный-кулак', 'у стены').attack, equal).damage!;
    expect(wall.raw - free.raw).toBeCloseTo(
      (8 / 12) * ((8 / 12) * 7 + (3 / 12) * 3.5) + (1 / 12) * 14,
    );
  });

  it('lets a series throw the target into the wall only once', () => {
    const turn = odds(row('воздушный-кулак', 'у стены').attack, equal, { turn: true }).damage!;
    expect(turn.average).toBeGreaterThan(1.1);
    expect(turn.average).toBeLessThan(1.7);
  });

  it.each(rows.map((item) => [item.key, item] as const))('%s is well formed', (_key, item) => {
    for (const foe of FOES) {
      for (const turn of [false, true]) {
        const { effect, damage } = odds(item.attack, foe, { turn, sparks: true });
        expect(effect !== undefined || damage !== undefined).toBe(true);
        if (effect !== undefined) expect(effect).toBeGreaterThan(0);
        if (damage) expect(sum(damage.split)).toBeCloseTo(damage.chance);
      }
    }
  });

  it('only names variants of existing spells and dice', () => {
    for (const [id, variants] of Object.entries(VARIANTS)) {
      expect(rows.filter((item) => item.spell.id === id)).toHaveLength(variants.length);
      variants.forEach((variant, index) => {
        const { attack } = rows.find((item) => item.key === `${id}:${index}`)!;
        const listed = variant.dice?.length ?? attack.dice.length;
        expect(attack.dice).toHaveLength(listed);
        expect(!!attack.extra).toBe(!!variant.extra);
      });
    }
  });

  it('tells how useful every spell is and where the caster stands', () => {
    expect(rows.filter((item) => !usefulness(item.spell.id)).map((item) => item.key)).toEqual([]);
    expect(reach(row('сверхлегкий-клинок-м1-серия-разрезов').spell)).toBe('melee');
    expect(reach(row('жнец-мк1-приказ-убить').spell)).toBe('helper');
    expect(reach(row('огненный-шар').spell)).toBe('far');
  });

  it('covers every spell that rolls against a target', () => {
    const missing = spells
      .filter((spell) => /Бросок на (Попадание|Наложение)[^(:]*\(/i.test(spell.description ?? ''))
      .filter((spell) => !rows.some((item) => item.spell.id === spell.id))
      .map((spell) => spell.id);
    expect(missing).toEqual(['двойственный-яд', 'лечебные-галлюцинации']);
  });
});
