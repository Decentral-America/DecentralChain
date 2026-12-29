import { fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { GlobalKeyboardShortcuts } from '@/components/GlobalKeyboardShortcuts';

vi.mock('@/contexts', () => ({ useAuth: () => ({ user: { address: 'a' } }) }));

const press = (key: string, modifier: 'ctrlKey' | 'metaKey') => {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    key,
    [modifier]: true,
  });
  fireEvent(window, event);
  return event.defaultPrevented;
};

const renderShortcuts = () =>
  render(
    <MemoryRouter>
      <GlobalKeyboardShortcuts />
    </MemoryRouter>,
  );

describe('GlobalKeyboardShortcuts', () => {
  it.each(['f', 'p', 's', 't', 'l', 'n', '/'])('leaves Ctrl/Cmd+%s to the browser', (key) => {
    renderShortcuts();
    expect(press(key, 'ctrlKey')).toBe(false);
    expect(press(key, 'metaKey')).toBe(false);
  });

  it('still handles its own Ctrl+K', () => {
    renderShortcuts();
    expect(press('k', 'ctrlKey')).toBe(true);
  });
});
