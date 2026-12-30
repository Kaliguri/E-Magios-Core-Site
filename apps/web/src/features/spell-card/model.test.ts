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
    expect(m.facts.find((f) => f.label === 'Дистанция')?.value).toEqual(['Средняя']);
    expect(m.damage).toEqual({ dice: '4d6', crit: '8d6' });
    expect(m.blocks.map((b) => b.title)).toEqual([
      null,
      null,
      'Попадание',
      'Критический успех',
      'Повышение уровня',
    ]);
    expect(m.blocks.map((b) => b.kind)).toEqual(['story', 'text', 'check', 'boost', 'boost']);
    expect(m.blocks[2].failureMatters).toBe(false);
    expect(m.blocks[2].success).toMatch(/^Все существа/);
    expect(m.blocks[2].failure).toMatch(/^Цели успевают/);
    expect(m.blocks[2].ref).toContain('бонус-к-попаданию');
  });

  it('takes damage, not the number of targets, for Chain Lightning', () => {
    expect(read('цепь-молний').damage?.dice).toBe('2d6+2');
  });

  it('separates the device from the order', () => {
    const m = read('жнец-мк1-приказ-убить');
    expect([m.parent, m.title]).toEqual(['Жнец МК1', 'Приказ: Убить']);
  });

  it('keeps the order of the description', () => {
    const titles = read('водяная-клетка').blocks.map((b) => b.title);
    expect(titles.slice(2)).toEqual([
      'Попадание',
      'Наложение',
      null,
      null,
      'Критический успех',
      'Повышение уровня',
    ]);
  });

  it('loses no text of any spell', () => {
    for (const spell of spells) {
      const m = readSpell(spell);
      const kept = m.blocks.map((b) => text(b.html)).join('').length;
      const labels = (spell.description ?? '').split(/\n{2,}/).length * 45;
      expect(text(spell.description).length - kept, spell.id).toBeLessThanOrEqual(labels);
    }
  });
});
