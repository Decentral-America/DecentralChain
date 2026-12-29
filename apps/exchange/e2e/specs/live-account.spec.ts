/**
 * Exchange — signed-in flows against testnet with the funded e2e account (ECO-130).
 *
 * Tagged @live: only the nightly live-testnet job runs these. The repository is public, so
 * nothing here is recorded: no trace, video or screenshot, and the job uploads no report.
 */
import { cancelOrder, libs } from '@decentralchain/transactions';
import { expect, seed, test } from '../fixtures/auth.fixture';
import { visit } from '../fixtures/wallet';

const NODE = 'https://testnet-node.decentralchain.io';
const MATCHER = 'https://testnet-matcher.decentralchain.io/matcher';
const CHAIN_ID = '!';
/** Below this the account cannot pay for the runs ahead: top it up from the faucet. */
const MIN_BALANCE_DCC = 0.5;

test.use({ screenshot: 'off', trace: 'off', video: 'off' });
// One account: parallel tests would race each other's balance and orders.
test.describe.configure({ mode: 'serial', retries: 0 });

test.describe('funded testnet account', { tag: '@live' }, () => {
  test.beforeAll(async ({ request }) => {
    const address = libs.crypto.address(seed(), CHAIN_ID);
    const response = await request.get(`${NODE}/addresses/balance/${address}`);
    const { balance } = (await response.json()) as { balance: number };
    expect(
      balance / 1e8,
      `e2e account ${address} is low: top it up at testnet.decentralscan.com/faucet`,
    ).toBeGreaterThanOrEqual(MIN_BALANCE_DCC);
  });

  test('the balance renders', async ({ signedInPage: page }) => {
    await expect(page.getByRole('main').getByText('DCC', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('img', { name: 'Balance unavailable' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'No assets yet' })).toHaveCount(0);
  });

  test('a small send is confirmed by the node', async ({ signedInPage: page, request }) => {
    const recipient = libs.crypto.address(`${seed()} second`, CHAIN_ID);
    await visit(page, '/desktop/wallet/portfolio');
    const dialog = page.getByRole('dialog');
    // A click that lands before the page has hydrated opens nothing: click again until it does.
    await expect(async () => {
      await page.getByRole('main').getByRole('button', { exact: true, name: 'Send' }).click();
      await expect(dialog).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 60_000 });
    await dialog.getByRole('spinbutton', { name: 'Amount' }).fill('0.001');
    await dialog.getByRole('textbox', { name: 'To' }).fill(recipient);
    const broadcast = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/transactions/broadcast'),
    );
    const hold = dialog.getByRole('button', { name: /hold to send/i });
    await hold.hover();
    await page.mouse.down();
    const { id } = (await (await broadcast).json()) as { id: string };
    await page.mouse.up();
    console.log(`send tx id: ${id}`);

    await expect
      .poll(async () => (await request.get(`${NODE}/transactions/info/${id}`)).status(), {
        intervals: [5_000],
        timeout: 90_000,
      })
      .toBe(200);
    console.log(`send tx ${id} confirmed on the testnet node`);
  });

  test('a limit order is placed and cancelled', async ({ signedInPage: page, request }) => {
    await visit(page, '/desktop/dex');
    // The terminal opens on a default pair that the matcher lists.
    // Far below any real price, so the order rests on the book instead of filling.
    await page
      .getByLabel(/^Price \(/)
      .first()
      .fill('0.0001');
    await page
      .getByLabel(/^Amount \(/)
      .first()
      .fill('1');
    const placed = page.waitForResponse(
      (r) => r.request().method() === 'POST' && /\/matcher\/orderbook\/?$/.test(r.url()),
    );
    await page.getByRole('button', { name: /^Buy / }).click();
    const response = await placed;
    const order = response.request().postDataJSON() as {
      assetPair: { amountAsset: string | null; priceAsset: string | null };
    };
    const { message } = (await response.json()) as { message: { id: string } };
    expect(response.ok(), JSON.stringify(message)).toBe(true);
    const orderId = message.id;
    console.log(`order placed: ${orderId}`);

    const { amountAsset, priceAsset } = order.assetPair;
    const book = `${MATCHER}/orderbook/${amountAsset ?? 'DCC'}/${priceAsset ?? 'DCC'}`;
    const status = async () =>
      ((await (await request.get(`${book}/${orderId}`)).json()) as { status: string }).status;
    await expect.poll(status, { timeout: 30_000 }).toBe('Accepted');

    // The app cannot sign a cancel yet, so the test signs it with the SDK.
    const cancel = cancelOrder({ orderId }, seed());
    const cancelled = await request.post(`${book}/cancel`, {
      data: { orderId, sender: cancel.sender, signature: cancel.signature },
    });
    expect(cancelled.ok(), await cancelled.text()).toBe(true);
    await expect.poll(status, { timeout: 30_000 }).toBe('Cancelled');
  });

  // Swap is switched off outside mainnet: the AMM contracts are deployed there only.
  // Declared as skipped, so no fixture signs in for it.
  const swapTest = process.env.E2E_NETWORK === 'mainnet' ? test : test.skip;
  swapTest('a swap quote renders', async ({ signedInPage: page }) => {
    await visit(page, '/desktop/swap');
    await page.getByPlaceholder('0').first().fill('0.01');
    await expect(page.getByText('Minimum received')).toBeVisible();
  });
});
