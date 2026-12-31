import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { entityHref, middleClick } from './openInNewTab';

const ref = { entityType: 'spells' as const, id: 'щит-арканы' };

afterEach(() => vi.restoreAllMocks());

describe('middle click', () => {
  it('opens the entity in a new tab', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    render(<button {...middleClick(() => ref)}>Щит</button>);
    fireEvent(screen.getByText('Щит'), new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    expect(open).toHaveBeenCalledWith(entityHref(ref), '_blank', 'noopener');
  });

  it('leaves the right button and foreign clicks alone', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    render(
      <>
        <button {...middleClick(() => ref)}>Щит</button>
        <button {...middleClick(() => null)}>Текст</button>
      </>,
    );
    fireEvent(screen.getByText('Щит'), new MouseEvent('auxclick', { bubbles: true, button: 2 }));
    fireEvent(screen.getByText('Текст'), new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    expect(open).not.toHaveBeenCalled();
  });
});
