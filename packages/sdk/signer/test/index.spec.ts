import { libs, transfer } from '@decentralchain/transactions';
import { Signer } from '../src/Signer';
import { TestProvider } from './TestProvider';
import { MOCK_URL, NETWORK_BYTE } from './test-env';
import { mockNode } from './utils-mock-node';

const seed = libs.crypto.randomSeed();
const address = libs.crypto.address(seed, NETWORK_BYTE);
const publicKey = libs.crypto.publicKey(seed);

it('Login', async () => {
  const signer = new Signer({ NODE_URL: MOCK_URL });
  const provider = new TestProvider(seed);
  await signer.setProvider(provider as any);

  const user = await signer.login();
  expect(user.address).toBe(address);
  expect(user.publicKey).toBe(publicKey);
});

it('Get balances empty', async () => {
  const signer = new Signer({ NODE_URL: MOCK_URL });
  const provider = new TestProvider(seed);
  await signer.setProvider(provider as any);

  await signer.login();
  const balances = await signer.getBalance();
  expect(balances.length).toBe(1);
  expect(balances[0].assetId).toBe('DCC');
  expect(balances[0].amount).toBe('0');
});

describe('broadcast of an array', () => {
  const txs = () =>
    [1, 2].map((amount) =>
      transfer({ amount, chainId: NETWORK_BYTE, recipient: address }, seed),
    ) as any[];

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('with chain sends each transaction only after the previous one is in a block', async () => {
    const signer = new Signer({ NODE_URL: MOCK_URL });
    const [first, second] = txs();
    const log = mockNode([first.id, second.id]);

    const result = await signer.broadcast([first, second], { chain: true });

    expect(log).toEqual([
      `broadcast ${first.id}`,
      `unconfirmed ${first.id}`,
      `confirmed ${first.id}`,
      `broadcast ${second.id}`,
      `unconfirmed ${second.id}`,
      `confirmed ${second.id}`,
    ]);
    expect(result.map((tx: any) => tx.id)).toEqual([first.id, second.id]);
  });

  it('with confirmations resolves only after every transaction has them, in order', async () => {
    const signer = new Signer({ NODE_URL: MOCK_URL });
    const [first, second] = txs();
    // the second transaction is confirmed before the first one
    const log = mockNode([first.id, second.id], { [first.id]: 2 });

    const result = await signer.broadcast([first, second], { confirmations: 1 });

    expect(log.slice(0, 2)).toEqual([`broadcast ${first.id}`, `broadcast ${second.id}`]);
    expect(log.indexOf(`confirmed ${second.id}`)).toBeLessThan(
      log.indexOf(`confirmed ${first.id}`),
    );
    expect(result.map((tx: any) => tx.id)).toEqual([first.id, second.id]);
  });

  it('without options does not wait', async () => {
    const signer = new Signer({ NODE_URL: MOCK_URL });
    const [first, second] = txs();
    const log = mockNode([first.id, second.id]);

    await signer.broadcast([first, second]);

    expect(log).toEqual([`broadcast ${first.id}`, `broadcast ${second.id}`]);
  });
});
