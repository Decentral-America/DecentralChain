import broadcast from '../../src/tools/transactions/broadcast';
import wait from '../../src/tools/transactions/wait';

const NODE = 'https://mock.node';
const tx = { id: 'tx1' } as any;

// A plain object, not a `Response`: reading a real body does not advance with fake timers.
const reply = (data: unknown) =>
  ({ json: async () => data, ok: true, text: async () => JSON.stringify(data) }) as Response;

/** A node that reports `tx1` unconfirmed for `pending` status requests, then in a block. */
function mockNode(pending: number) {
  let polls = 0;
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    if (String(url).endsWith('/transactions/broadcast')) return reply(tx);
    if (String(url).endsWith('/blocks/height')) return reply({ height: 12 });
    polls += 1;
    return reply([
      polls > pending
        ? { height: 10, id: tx.id, status: 'in_blockchain' }
        : { id: tx.id, status: 'unconfirmed' },
    ]);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('waits for confirmations when no other option is given', async () => {
  mockNode(3);
  const result = broadcast(NODE, tx, { confirmations: 1 });
  const settled = expect(result).resolves.toStrictEqual(tx);

  await vi.advanceTimersByTimeAsync(1_000);
  await settled;
});

it('gives up after five minutes by default', async () => {
  mockNode(Number.POSITIVE_INFINITY);
  const settled = expect(broadcast(NODE, tx, { confirmations: 1 })).rejects.toThrow(
    'Transaction wait timed out after 300000 ms',
  );

  await vi.advanceTimersByTimeAsync(301_000);
  await settled;
});

it('returns a list in the order it was given, not the order of confirmation', async () => {
  const polls: Record<string, number> = { a: 2, b: 0 };
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options) => {
    if (String(url).endsWith('/blocks/height')) {
      return reply({ height: 12 });
    }
    const { ids } = JSON.parse(options?.body as string) as { ids: string[] };
    return reply(
      ids.map((id) => {
        const left = polls[id] ?? 0;
        polls[id] = left - 1;
        return left > 0
          ? { id, status: 'unconfirmed' }
          : { height: 10, id, status: 'in_blockchain' };
      }),
    );
  });

  const list = [{ id: 'a' }, { id: 'b' }] as any[];
  const settled = expect(wait(NODE, list, { confirmations: 1 })).resolves.toStrictEqual(list);

  await vi.advanceTimersByTimeAsync(1_000);
  await settled;
});
