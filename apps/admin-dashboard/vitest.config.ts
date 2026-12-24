import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vitest/config';
import baseConfig from '../../vitest.base.config';

export default mergeConfig(baseConfig, {
  // Route modules import '@/lib/...'; tests import routes directly.
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    coverage: {
      exclude: ['src/index.ts'],
      // lib/ and the server routes that carry auth and treasury logic.
      // entry.server.tsx is listed explicitly: vitest 4 counted it, vitest 5 honours this list.
      include: ['src/lib/**/*.ts', 'src/routes/**/*.ts', 'src/entry.server.tsx'],
      thresholds: {
        branches: 20,
        functions: 22,
        lines: 24,
        statements: 23,
      },
    },
  },
});
