import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { describe, expect, it, vi } from 'vitest';
import { AmountField } from '@/components/premium/AmountField';
import { lightTheme } from '@/styles/themes';

describe('AmountField', () => {
  it('drops focus on mouse wheel so the browser cannot step the amount', () => {
    const onChange = vi.fn();
    render(
      <ThemeProvider theme={lightTheme}>
        <AmountField value="10" onChange={onChange} symbol="DCC" />
      </ThemeProvider>,
    );
    const input = screen.getByRole('spinbutton', { name: 'Amount' });
    input.focus();
    expect(input).toHaveFocus();
    fireEvent.wheel(input, { deltaY: 100 });
    expect(input).not.toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });
});
