import { TRANSACTION_TYPE } from '@decentralchain/types';
import { addStateUpdateField } from '../../src/tools/transactions/transactions';

const stateChanges = (overrides: Record<string, unknown> = {}) => ({
  burns: [],
  data: [],
  invokes: [],
  issues: [],
  leaseCancels: [],
  leases: [],
  reissues: [],
  sponsorFees: [],
  transfers: [],
  ...overrides,
});

const invoke = (amount: number, changes = stateChanges()) => ({
  call: { args: [], function: 'f' },
  dApp: 'dapp',
  payment: [{ amount, assetId: null }],
  stateChanges: changes,
});

it('gives the same stateUpdate on every read and leaves the response untouched', () => {
  // The dApp invokes itself twice, so its payments are merged.
  const payload = {
    dApp: 'dapp',
    payment: [{ amount: 1, assetId: null }],
    stateChanges: stateChanges({
      invokes: [invoke(2, stateChanges({ invokes: [invoke(4), invoke(8)] }))],
    }),
    type: 'invocation',
  };
  const original = structuredClone(payload);
  const tx = addStateUpdateField({
    payload,
    sender: 'sender',
    type: TRANSACTION_TYPE.ETHEREUM,
  } as any) as any;

  const first = structuredClone(tx.stateUpdate);
  const second = structuredClone(tx.stateUpdate);

  expect(second).toStrictEqual(first);
  expect(payload).toStrictEqual(original);
});
