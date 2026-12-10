/**
 * ECO-2125: candles use the matcher of the build's network config, with no mainnet fallback.
 */
import { describe, expect, it, vi } from 'vitest';
import { NetworkConfig } from '@/config/networkConfig';
import { candlesService } from '../candlesService';

vi.mock('data-service', () => ({ config: { getDataService: vi.fn() } }));

describe('candlesService', () => {
  it('asks the configured matcher for its public key', async () => {
    const fetchMock = vi.fn().mockReturnValue(new Promise(() => {}));
    vi.stubGlobal('fetch', fetchMock);

    candlesService.getBars(
      { _dccData: { amountAsset: { id: 'A' }, priceAsset: { id: 'B' } } },
      '60',
      { firstDataRequest: true, from: 1_700_000_000, to: 1_700_003_600 },
      vi.fn(),
      vi.fn(),
    );

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${NetworkConfig.getFullConfig().matcher}/`);
    vi.unstubAllGlobals();
  });
});
