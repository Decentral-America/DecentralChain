/** Money figures the Explore and My Pools tabs compute from pool state. */
import { ThemeProvider } from '@mui/material/styles';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DCC_ASSET } from '@/config/amm';
import { createAppTheme } from '@/theme/mui-theme';
import { ExplorePanel } from '../ExplorePanel';
import { MyPoolsPanel } from '../MyPoolsPanel';

const state = vi.hoisted(() => ({
  loading: false,
  lp: 0n as bigint,
  user: null as null | { address: string },
}));

const POOL = {
  feeBps: 30n,
  lpAssetId: '',
  lpSupply: 1000n,
  poolId: 'p1',
  reserve0: 200_000_000_000n,
  reserve1: 100_000_000n,
  token0: DCC_ASSET,
  token1: 'AssetBBBBBBB',
};

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: state.user }) }));
vi.mock('@/components/common/TokenIcon', () => ({ TokenIcon: () => null }));
vi.mock('@/hooks/useAmm', () => ({
  useAmmAssetMeta: () => ({ metaById: new Map() }),
  useAmmPools: () => ({ data: state.loading ? undefined : [POOL], isLoading: state.loading }),
  useLpPosition: () => ({ data: state.lp }),
}));
vi.mock('@/hooks/useAmmIndexer', () => ({
  usePoolStats: () => ({
    data: new Map([['p1', { txCount24h: 7, volume24h: '150000000000000' }]]),
  }),
  useRecentSwaps: () => ({ data: [] }),
}));

const mount = (node: React.ReactElement) =>
  render(<ThemeProvider theme={createAppTheme('dark')}>{node}</ThemeProvider>);

beforeEach(() => {
  state.lp = 0n;
  state.loading = false;
  state.user = { address: '3MtestAddress' };
});

describe('MyPoolsPanel', () => {
  it('asks a signed-out visitor to sign in', () => {
    state.user = null;
    mount(<MyPoolsPanel />);
    expect(screen.getByText('Sign in to see the positions you hold.')).toBeTruthy();
  });

  it('shows the share of a held position', () => {
    state.lp = 250n;
    mount(<MyPoolsPanel />);
    expect(screen.getByText('25.0000%')).toBeTruthy();
  });

  it('lists nothing for an empty position and spins while loading', () => {
    mount(<MyPoolsPanel />);
    expect(screen.queryByText(/% fee/)).toBeNull();
    state.loading = true;
    mount(<MyPoolsPanel />);
    expect(screen.getByRole('progressbar')).toBeTruthy();
  });
});

describe('ExplorePanel', () => {
  it('sums TVL and 24h volume from reserves and indexer stats', () => {
    mount(<ExplorePanel />);
    expect(screen.getAllByText('2.00K DCC').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1.50M DCC').length).toBeGreaterThan(0);
  });

  it('switches tabs and filters tokens by name', () => {
    mount(<ExplorePanel />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Search tokens' }), {
      target: { value: 'zzz' },
    });
    expect(screen.queryByText('AssetB…')).toBeNull();
    for (const tab of screen.getAllByRole('tab')) fireEvent.click(tab);
    expect(screen.getAllByRole('tab').length).toBe(3);
  });

  it('spins while pools load', () => {
    state.loading = true;
    mount(<ExplorePanel />);
    expect(screen.getByRole('progressbar')).toBeTruthy();
  });
});
