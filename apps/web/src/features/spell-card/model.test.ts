import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Spell } from '@/entities/compendium/types';
import { readSpell } from './model';

const spells = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/spells.json'), 'utf8'),
) as Spell[];
const read = (id: string) => readSpell(spells.find((s) => s.id === id)!);
const text = (html?: string | null) => (html ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');

describe('readSpell', () => {
  it('splits Fireball into its parts', () => {
    const m = read('огненный-шар');
    expect([m.actions, m.will, m.hit, m.apply]).toEqual([3, 1, 0, null]);
    expect(m.damage).toEqual({ dice: '4d6', crit: '8d6' });
    expect(m.image).toMatch(/^В ладони/);
    expect(m.rules[0].success).toMatch(/^Все существа/);
    expect(m.rules[0].failure).toMatch(/^Цели успевают/);
    expect(m.scaling).toMatch(/^За каждый/);
  });

  it('takes damage, not the number of targets, for Chain Lightning', () => {
    expect(read('цепь-молний').damage?.dice).toBe('2d6+2');
  });

  it('separates the device from the order', () => {
    const m = read('жнец-мк1-приказ-убить');
    expect([m.parent, m.title]).toEqual(['Жнец МК1', 'Приказ: Убить']);
  });

  it('loses no text of any spell', () => {
    for (const spell of spells) {
      const m = readSpell(spell);
      const kept = [m.image, ...m.body, ...m.rules.map((r) => r.html), m.crit, m.scaling]
        .map(text)
        .join('').length;
      const labels = (spell.description ?? '').split(/\n{2,}/).length * 45;
      expect(text(spell.description).length - kept, spell.id).toBeLessThanOrEqual(labels);
    }
  });
});
