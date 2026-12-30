import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { Spell } from '@/entities/compendium/types';
import { renderScene, sceneDuration, willCost } from './render';
import { SCENES } from './scenes';

const spells = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/spells.json'), 'utf8'),
) as Spell[];

/** Accepts any canvas call; numeric arguments must be finite and radii non-negative. */
function stubContext() {
  const problems: string[] = [];
  const store: Record<string, unknown> = { globalAlpha: 1 };
  const ctx = new Proxy(store, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      return (...args: unknown[]) => {
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) {
          problems.push(`${prop}(${args.join(', ')})`);
        }
        if (prop === 'arc' && (args[2] as number) < 0) problems.push(`arc radius ${args[2]}`);
        if (prop === 'measureText') return { width: 100 };
        if (prop.startsWith('create')) return { addColorStop: () => undefined };
        return undefined;
      };
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, problems };
}

// jsdom has no canvas; glow sprites tolerate a missing context.
vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

describe('spell scenes', () => {
  it.each(Object.entries(SCENES))('%s renders at any time', (id, scene) => {
    const spell = spells.find((s) => s.id === id);
    expect(spell, 'scene id must exist in the compendium').toBeDefined();

    const { ctx, problems } = stubContext();
    const duration = sceneDuration(scene);
    for (let time = 0; time <= duration; time += 0.1) {
      renderScene(ctx, 1600, scene, spell!, time);
    }
    expect(problems).toEqual([]);
    expect(duration).toBeGreaterThanOrEqual(3);
    expect(duration).toBeLessThanOrEqual(15);
  });

  it.each(Object.entries(SCENES))('%s has ordered steps inside the timeline', (_id, scene) => {
    const times = scene.steps.map((s) => s.at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times[0]).toBe(-scene.lead);
    expect(times[times.length - 1]).toBeLessThan(scene.length);
  });

  it('parses the Will cost', () => {
    expect(willCost('Воля (2)')).toBe(2);
    expect(willCost(undefined)).toBe(0);
  });
});
