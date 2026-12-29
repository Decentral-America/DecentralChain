import { beforeEach, describe, expect, it, vi } from 'vitest';

const { dispatchWorkflow } = vi.hoisted(() => ({ dispatchWorkflow: vi.fn() }));
vi.mock('../src/lib/github-actions-runner', () => ({
  cancelRun: vi.fn(),
  dispatchWorkflow,
  downloadArtifactFile: vi.fn(),
  pollRunStatus: vi.fn(),
  resolveDispatchedRun: vi.fn(),
}));
vi.mock('../src/lib/db', () => ({ getSql: vi.fn() }));
vi.mock('../src/lib/logger', () => ({ logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() } }));

import { signToken } from '../src/lib/auth';
import { action } from '../src/routes/api.e2e.stream';

async function start(user: string, specs: unknown): Promise<Response> {
  return action({
    context: {},
    params: {},
    request: new Request('https://admin.test/api/e2e/stream', {
      body: JSON.stringify({ intent: 'start', specs, suite: 'custom' }),
      headers: {
        'Content-Type': 'application/json',
        cookie: `admin_token=${await signToken(user)}`,
      },
      method: 'POST',
    }),
  } as never) as Promise<Response>;
}

beforeEach(() => {
  dispatchWorkflow.mockReset();
});

describe('POST /api/e2e/stream start: spec allowlist', () => {
  it.each([
    ['semicolon', 'src/transactions/transfer.spec.ts; id'],
    ['command substitution', '$(id)'],
    ['newline', 'src/transactions/transfer.spec.ts\nid'],
    ['path traversal', 'src/../../etc/passwd.spec.ts'],
    ['unknown spec', 'src/transactions/nope.spec.ts'],
    ['non-string', 1],
  ])('rejects %s with 400 and dispatches nothing', async (_name, spec) => {
    const response = await start(`u-${_name}`, [spec]);
    expect(response.status).toBe(400);
    expect(dispatchWorkflow).not.toHaveBeenCalled();
  });

  it('rejects specs that are not a list', async () => {
    expect((await start('u-string', 'src/transactions/transfer.spec.ts')).status).toBe(400);
    expect(dispatchWorkflow).not.toHaveBeenCalled();
  });

  it('rejects a custom run with no specs', async () => {
    expect((await start('u-empty', [])).status).toBe(400);
    expect((await start('u-missing', undefined)).status).toBe(400);
    expect(dispatchWorkflow).not.toHaveBeenCalled();
  });

  it('dispatches listed specs', async () => {
    const specs = ['src/transactions/transfer.spec.ts', 'src/network/peers.spec.ts'];
    expect((await start('u-ok', specs)).status).toBe(200);
    expect(dispatchWorkflow).toHaveBeenCalledWith(expect.anything(), expect.any(String), {
      specs: specs.join(' '),
      suite: 'custom',
    });
  });
});
