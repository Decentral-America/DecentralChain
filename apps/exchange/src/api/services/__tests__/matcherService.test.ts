/**
 * ECO-21: the matcher's root answers with the public key only; settings live under /settings.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { matcherClient } from '../../client';
import { type CreateOrderData, useMatcherSettings, usePlaceOrder } from '../matcherService';

vi.mock('../../client', () => ({
  apiClient: { get: vi.fn() },
  matcherClient: { get: vi.fn(), post: vi.fn() },
}));
vi.mock('data-service', () => ({}));

describe('useMatcherSettings', () => {
  it('reads the settings endpoint', async () => {
    vi.mocked(matcherClient.get).mockResolvedValue({
      data: { networkByte: 33 },
      headers: new Headers(),
      status: 200,
      statusText: 'OK',
    });
    const client = new QueryClient();

    const { result } = renderHook(() => useMatcherSettings(), {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client }, children),
    });

    await waitFor(() => expect(result.current.data).toEqual({ networkByte: 33 }));
    expect(matcherClient.get).toHaveBeenCalledWith('/settings');
  });
});

describe('usePlaceOrder', () => {
  // The order builder returns amount and price as strings; the matcher answers
  // "invalid fields: /amount, /price" unless they arrive as JSON numbers.
  it('sends amount and price as JSON numbers without losing digits', async () => {
    vi.mocked(matcherClient.post).mockResolvedValue({
      data: { success: true },
      headers: new Headers(),
      status: 200,
      statusText: 'OK',
    });
    const client = new QueryClient();

    const { result } = renderHook(() => usePlaceOrder(), {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client }, children),
    });
    await result.current.mutateAsync({
      amount: '9007199254740993',
      matcherFee: 300000,
      orderType: 'buy',
      price: '10000',
    } as CreateOrderData);

    const body = vi.mocked(matcherClient.post).mock.calls[0]?.[1] as string;
    expect(body).toContain('"amount":9007199254740993,');
    expect(body).toContain('"price":10000}');
    expect(JSON.parse(body)).toMatchObject({ matcherFee: 300000, orderType: 'buy' });
  });

  // The digits go into the body as they are, so anything else must be refused.
  it('refuses an amount that is not an integer coin value', async () => {
    vi.mocked(matcherClient.post).mockClear();
    const client = new QueryClient();

    const { result } = renderHook(() => usePlaceOrder(), {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client }, children),
    });

    await expect(
      result.current.mutateAsync({ amount: '1.5', price: '10000' } as CreateOrderData),
    ).rejects.toThrow('Not an integer coin value: 1.5');
    expect(matcherClient.post).not.toHaveBeenCalled();
  });
});
