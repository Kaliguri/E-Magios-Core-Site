import { useEffect, useState, useCallback } from 'react';
import type { EntityRef } from './useCompendiumIndex';

const DB_MODAL_HISTORY_KEY = 'react_db_modal_history';

interface UseDetailModalResult {
  isOpen: boolean;
  current: EntityRef | null;
  canGoBack: boolean;
  canGoForward: boolean;
  open: (ref: EntityRef) => void;
  close: () => void;
  goBack: () => void;
  goForward: () => void;
}

interface ModalState {
  history: EntityRef[];
  index: number;
  isOpen: boolean;
}

const EMPTY: ModalState = { history: [], index: -1, isOpen: false };

function readSaved(): ModalState {
  try {
    const raw = sessionStorage.getItem(DB_MODAL_HISTORY_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<ModalState>) : null;
    if (!parsed || !Array.isArray(parsed.history) || !parsed.history.length) return EMPTY;
    const last = parsed.history.length - 1;
    const index = typeof parsed.index === 'number' ? parsed.index : last;
    return {
      history: parsed.history,
      index: Math.max(0, Math.min(last, index)),
      isOpen: Boolean(parsed.isOpen),
    };
  } catch {
    return EMPTY;
  }
}

export function useDetailModal(): UseDetailModalResult {
  // History and index live in one state: updated separately they could drift
  // apart when the same entity was opened twice in one tick.
  const [state, setState] = useState<ModalState>(readSaved);
  const { history, index, isOpen } = state;

  useEffect(() => {
    try {
      sessionStorage.setItem(DB_MODAL_HISTORY_KEY, JSON.stringify(state));
    } catch {
      // Session persistence is a convenience; modal state can stay in memory.
    }
  }, [state]);

  const open = useCallback((ref: EntityRef) => {
    setState((prev) => {
      const latest = prev.history[prev.index];
      if (latest?.entityType === ref.entityType && latest.id === ref.id) {
        return { ...prev, isOpen: true };
      }
      const next = [...prev.history.slice(0, prev.index + 1), ref];
      return { history: next, index: next.length - 1, isOpen: true };
    });
  }, []);

  const close = useCallback(() => {
    setState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const goBack = useCallback(() => {
    setState((prev) => ({ ...prev, index: Math.max(0, prev.index - 1) }));
  }, []);

  const goForward = useCallback(() => {
    setState((prev) => ({ ...prev, index: Math.min(prev.history.length - 1, prev.index + 1) }));
  }, []);

  return {
    isOpen,
    current: history[index] ?? null,
    canGoBack: index > 0,
    canGoForward: index < history.length - 1,
    open,
    close,
    goBack,
    goForward,
  };
}
