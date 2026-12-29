import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

const post = vi.hoisted(() => vi.fn());
vi.mock('@/api/client', () => ({ apiClient: { post } }));
vi.mock('@/api/services/matcherService', () => ({
  useMatcherSettings: () => ({
    data: { matcherPublicKey: '4oyMB8tn4aQqHFnqYdaXcDqhGbW6Ry4kV1wn6HH2n9nU' },
    isError: false,
  }),
}));

import { usePairStats } from '../usePairStats';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

const PAIRS = [
  { amountAsset: 'QUIET', priceAsset: 'DCC' },
  { amountAsset: 'BUSY', priceAsset: 'DCC' },
];

describe('usePairStats', () => {
  it('keeps each market’s stats on its own row when another has no trades', async () => {
    post.mockResolvedValueOnce({
      data: {
        data: [{ data: null }, { data: { firstPrice: 2, lastPrice: 3, txsCount: 4, volume: 10 } }],
      },
    });
    const { result } = renderHook(() => usePairStats(PAIRS, true), { wrapper });
    expect(result.current.status).toBe('loading');

    await waitFor(() => expect(result.current.status).toBe('ready'));
    const stats = result.current.status === 'ready' ? result.current.traded : new Map();
    expect(stats.has('QUIET/DCC')).toBe(false);
    expect(stats.get('BUSY/DCC')).toEqual({ change24h: 50, lastPrice: 3, volume24h: 10 });
    expect(post).toHaveBeenCalledWith('/v0/pairs', {
      matcher: expect.stringMatching(/^3/),
      pairs: ['QUIET/DCC', 'BUSY/DCC'],
    });
  });

  it('reports a failed request as an error, not as markets with no trades', async () => {
    post.mockRejectedValueOnce(new Error('data-service down'));
    const { result } = renderHook(() => usePairStats(PAIRS, true), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('asks for nothing while the palette is closed', () => {
    post.mockClear();
    renderHook(() => usePairStats(PAIRS, false), { wrapper });
    expect(post).not.toHaveBeenCalled();
  });
});
