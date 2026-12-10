import { fileURLToPath } from 'node:url';
import { test as base } from '@playwright/test';
import { mockNetwork, type NetworkMock } from '../../../../e2e/shared/network';

const FIXTURES = fileURLToPath(new URL('./data/network.json', import.meta.url));

export const test = base.extend<{ network: NetworkMock }>({
  network: [
    async ({ context }, use, testInfo) => mockNetwork(context, FIXTURES, testInfo, use),
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
