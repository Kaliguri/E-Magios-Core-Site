import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDetailModal } from './useDetailModal';

const spell = (id: string) => ({ entityType: 'spells' as const, id });

describe('useDetailModal', () => {
  beforeEach(() => sessionStorage.clear());

  it('keeps the current entity when it is opened twice in one tick', () => {
    const { result } = renderHook(() => useDetailModal());
    act(() => {
      result.current.open(spell('a'));
      result.current.open(spell('a'));
    });
    expect(result.current.current).toEqual(spell('a'));
    expect(result.current.canGoBack).toBe(false);
  });

  it('walks back and forward, and drops the forward tail on a new open', () => {
    const { result } = renderHook(() => useDetailModal());
    act(() => result.current.open(spell('a')));
    act(() => result.current.open(spell('b')));
    act(() => result.current.goBack());
    expect(result.current.current).toEqual(spell('a'));
    act(() => result.current.open(spell('c')));
    expect(result.current.current).toEqual(spell('c'));
    expect(result.current.canGoForward).toBe(false);
  });
});
