import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/api/client';
import { api } from '../api';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
const stubFetch = (...responses: Response[]) => {
  const fetchMock = vi.fn();
  for (const response of responses) fetchMock.mockResolvedValueOnce(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api', () => {
  it('builds the query string, skipping null and undefined params', async () => {
    const fetchMock = stubFetch(ok({ a: 1 }));
    await expect(
      api.get('https://testnet-node.decentralchain.io/x?z=1', {
        params: { a: 'b', n: null, u: undefined },
      }),
    ).resolves.toEqual({ a: 1 });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://testnet-node.decentralchain.io/x?z=1&a=b');
  });

  it.each([
    ['post', 'POST'],
    ['put', 'PUT'],
    ['patch', 'PATCH'],
  ] as const)('%s sends a JSON body', async (name, method) => {
    const fetchMock = stubFetch(ok({}));
    await api[name]('https://testnet-node.decentralchain.io/x', { v: 1 });
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ body: '{"v":1}', method });
  });

  it('sends DELETE without a body', async () => {
    const fetchMock = stubFetch(ok({}));
    await api.delete('https://testnet-node.decentralchain.io/x');
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'DELETE' });
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBeUndefined();
  });

  it('throws HttpError with the response data on a 4xx without retrying', async () => {
    const fetchMock = stubFetch(new Response('{"message":"nope"}', { status: 400 }));
    const error = (await api
      .get('https://testnet-node.decentralchain.io/x')
      .catch((e: unknown) => e)) as HttpError;
    expect(error).toBeInstanceOf(HttpError);
    expect(error.data).toEqual({ message: 'nope' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries a 503 and returns the later success', async () => {
    const fetchMock = stubFetch(new Response('{}', { status: 503 }), ok({ done: true }));
    const onRetry = vi.fn();
    await expect(
      api.get('https://testnet-node.decentralchain.io/x', {}, { baseDelay: 1, onRetry }),
    ).resolves.toEqual({ done: true });
    expect(onRetry).toHaveBeenCalledWith(expect.any(HttpError), 1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
