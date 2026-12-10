/**
 * Tests for LanguageSwitcher: open, choose, close on Escape and outside click.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import LanguageSwitcher from './LanguageSwitcher';

const setup = () => {
  const onChange = vi.fn();
  render(createElement(LanguageSwitcher, { language: 'en', onChange }));
  return { onChange, trigger: screen.getByRole('button', { name: 'Change language' }) };
};

describe('LanguageSwitcher', () => {
  it('is closed by default', () => {
    const { trigger } = setup();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('button', { name: /Español/ })).toBeNull();
  });

  it('opens and marks the current language', async () => {
    const { trigger } = setup();
    await userEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: /English/ }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('reports the chosen language and closes', async () => {
    const { onChange, trigger } = setup();
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('button', { name: /Español/ }));
    expect(onChange).toHaveBeenCalledWith('es');
    expect(screen.queryByRole('button', { name: /Español/ })).toBeNull();
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    const { trigger } = setup();
    await userEvent.click(trigger);
    await userEvent.tab();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('button', { name: /Español/ })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes on a click outside', async () => {
    const { trigger } = setup();
    await userEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('button', { name: /Español/ })).toBeNull();
  });
});
