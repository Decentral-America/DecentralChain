/**
 * ECO-21: the matcher's root answers with the public key only; settings live under /settings.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { matcherClient } from '../../client';
import { useMatcherSettings } from '../matcherService';

vi.mock('../../client', () => ({ apiClient: { get: vi.fn() }, matcherClient: { get: vi.fn() } }));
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
