import { MOCK_URL } from './test-env';

/**
 * Answer the broadcast, height and status routes for `ids`, and record what was asked, in order.
 * Each transaction is unconfirmed for `pending[id]` status requests (default 1), then in a block.
 * Every other route still goes to the mock in `test-env`.
 */
export function mockNode(ids: string[], pending: Record<string, number> = {}): string[] {
  const log: string[] = [];
  const left = new Map(ids.map((id) => [id, pending[id] ?? 1]));
  const fallback = globalThis.fetch;
  const reply = (data: unknown) => new Response(JSON.stringify(data));

  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options) => {
    const path = String(url).replace(MOCK_URL, '');

    if (path === '/transactions/broadcast') {
      const tx = JSON.parse(options?.body as string);
      log.push(`broadcast ${tx.id}`);
      return reply(tx);
    }
    if (path === '/blocks/height') {
      return reply({ height: 12 });
    }
    if (path === '/transactions/status') {
      const { ids: asked } = JSON.parse(options?.body as string) as { ids: string[] };
      return reply(
        asked.map((id) => {
          const remaining = left.get(id) ?? 0;
          left.set(id, remaining - 1);
          log.push(`${remaining > 0 ? 'unconfirmed' : 'confirmed'} ${id}`);
          return remaining > 0
            ? { id, status: 'unconfirmed' }
            : { height: 10, id, status: 'in_blockchain' };
        }),
      );
    }
    return fallback(url, options);
  });

  return log;
}
