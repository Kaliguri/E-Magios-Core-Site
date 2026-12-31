import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { hintedEntity } from './EntityHint';

const link = (html: string) => {
  const box = document.createElement('div');
  box.innerHTML = html;
  return hintedEntity(box.firstElementChild!);
};
const data = (name: string): { name: string; brief?: string; description?: string }[] =>
  JSON.parse(readFileSync(resolve(__dirname, `../../../../../data/${name}.json`), 'utf8'));

describe('entity hints', () => {
  it('finds the entry behind every kind of link', () => {
    expect(link(`<a onclick="showEffectPage('слепота')">x</a>`)).toEqual({
      entityType: 'effects',
      id: 'слепота',
    });
    expect(link('<a data-entity-name="Воля" data-entity-type="combat">x</a>')).toEqual({
      entityType: 'combat',
      id: 'Воля',
    });
    expect(link('<a data-route="/db?school=Огонь">x</a>')).toEqual({
      entityType: 'schools',
      id: 'Огонь',
    });
    expect(link('<a data-route="/phb/combat" data-anchor="fortitude">x</a>')?.id).toBe('стойкость');
    expect(link('<a href="https://example.com">x</a>')).toBeNull();
  });

  it('has a short line for every effect, action type and spell', () => {
    for (const name of ['effects', 'action_types', 'spells']) {
      const missing = data(name).filter((item) => !item.brief && item.name !== undefined);
      expect(missing.map((item) => item.name)).toEqual([]);
    }
  });
});
