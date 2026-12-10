import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import babel from '@rolldown/plugin-babel';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };
import { networkConfigPlugin } from './scripts/networkConfigPlugin.js';
import {
  resolveBuildNetwork,
  withCspReportOnly,
  withNoindexHeader,
} from './scripts/verifyHeaders.js';

const { NODE_ENV, VITE_API_URL, VITE_NODE_URL, VITE_SOLANA_RPC_URL } = process.env;

/**
 * Injects VITE_APP_VERSION into i18n preload hints in index.html at build time.
 *
 * The i18next-http-backend appends `?v=APP_VERSION` to every locale fetch URL
 * (e.g. `/locales/en/translation.json?v=1.0.0`).  A preload hint without the
 * same query string is a URL mismatch — the browser downloads the file into the
 * preload cache but i18next never uses that cached response, wasting bandwidth.
 *
 * This plugin rewrites the static href so it exactly matches the runtime fetch URL.
 */
const i18nPreloadVersionPlugin: Plugin = {
  // Build-only: this optimization is irrelevant during dev (dev server ignores query strings
  // on static files). apply:'build' avoids running a string replacement on every dev request.
  apply: 'build',
  name: 'i18n-preload-version',
  transformIndexHtml(html) {
    return html.replace(
      'href="/locales/en/translation.json"',
      `href="/locales/en/translation.json?v=${pkg.version}"`,
    );
  },
};

// https://vite.dev/config/
/**
 * Fails any production build that is missing a required bridge value.
 *
 * This is a plugin rather than a script in the `build` npm script because CI
 * does not run that script — `.github/workflows/deploy-exchange.yml` invokes
 * `vite build --mode <mode>` directly. A guard that only runs via `pnpm build`
 * is a guard that never runs on the builds that reach users, which is the
 * whole failure it was written to prevent.
 *
 * The failure it prevents: Vite inlines `import.meta.env` at build time, so a
 * missing value silently becomes whatever default the source carries, and that
 * default ships. On the reference bridge implementation the fallback was
 * `http://127.0.0.1:8899`, compiled into the public bundle, and every deposit
 * failed for months because nothing anywhere reported a problem.
 */
const bridgeEnvGuard = (): Plugin => ({
  apply: 'build',
  configResolved(config) {
    const required = [
      {
        name: 'VITE_SOLANA_RPC_URL',
        why: 'Solana RPC endpoint. Domain-restrict the key in the Helius dashboard — the browser bundle publishes whatever is set here.',
      },
    ];

    const missing = required.filter(({ name }) => !config.env[name]);
    if (missing.length === 0) return;

    const detail = missing.map(({ name, why }) => `  ✗ ${name}\n    ${why}`).join('\n');
    throw new Error(
      `\n\nBridge configuration is incomplete for mode "${config.mode}".\n\n${detail}\n\n` +
        '  Set these in the environment or the matching .env file, then rebuild.\n' +
        '  Do not add a fallback value — a fallback is what ships when this is wrong.\n',
    );
  },
  name: 'bridge-env-guard',
});

/**
 * Keeps test networks out of search results.
 *
 * public/_headers is shared by every network's build, so the noindex header is
 * added to the `/*` rule of dist/_headers here, for non-mainnet builds only. robots.txt keeps
 * `Allow: /` so crawlers can fetch pages and see the header.
 */
const networkIndexingPlugin = (): Plugin => {
  let headersFile = '';
  let network = 'mainnet';
  let cspMode = 'enforce';
  let cspReportUri = '';
  return {
    apply: 'build',
    closeBundle() {
      let text = readFileSync(headersFile, 'utf8');
      // Report-Only rollout switch (ECO-129): the source file stays enforcing.
      if (cspMode === 'report-only') text = withCspReportOnly(text, cspReportUri);
      if (network !== 'mainnet') text = withNoindexHeader(text);
      writeFileSync(headersFile, text);
    },
    configResolved(config) {
      // Throws for a production build without VITE_NETWORK (no silent mainnet default).
      network = resolveBuildNetwork(config.env, config.isProduction);
      cspMode = config.env['VITE_CSP_MODE'] === 'report-only' ? 'report-only' : 'enforce';
      cspReportUri = config.env['VITE_CSP_REPORT_URI'] ?? '';
      headersFile = path.resolve(config.root, config.build.outDir, '_headers');
    },
    name: 'network-indexing',
  };
};

/**
 * Dev-server `/matcher` proxy, pointed at the matcher of the mode being served.
 * Vite does not put `.env.<mode>` values in `process.env` for this file.
 */
const matcherProxyPlugin: Plugin = {
  apply: 'serve',
  config(_config, { mode }) {
    const url = loadEnv(mode, import.meta.dirname)['VITE_MATCHER_URL'];
    const target = new URL(url || 'https://mainnet-matcher.decentralchain.io').origin;
    return { server: { proxy: { '/matcher': { changeOrigin: true, target } } } };
  },
  name: 'dev-matcher-proxy',
};

export default defineConfig({
  build: {
    chunkSizeWarningLimit: 1000,
    outDir: 'dist',
    rolldownOptions: {
      output: {
        // Rolldown's canonical chunk splitting API (replaces deprecated manualChunks function form).
        // Each group is matched by regex; higher priority wins when patterns overlap.
        codeSplitting: {
          groups: [
            { name: 'vendor', priority: 80, test: /node_modules\/(react|react-dom)\// },
            { name: 'router', priority: 70, test: /node_modules\/react-router/ },
            // React Query: isolate @tanstack/* so it's not bundled inside index.js.
            // query-core is ~250 kB minified; splitting it enables independent caching.
            { name: 'tanstack-query', priority: 65, test: /node_modules\/@tanstack\// },
            { name: 'ui', priority: 60, test: /node_modules\/styled-components/ },
            // Only the emotion runtime and MUI's styling engine are grouped. Every
            // MUI component that renders needs these, so they are genuinely shared
            // and belong in one cacheable chunk.
            //
            // @mui/material itself is deliberately NOT grouped, for the same reason
            // @mui/icons-material never was. Grouping it collapsed all 39 MUI
            // components used anywhere in the app into a single 396 kB chunk that
            // the entry graph pulled onto the critical path — so a landing-page
            // visitor downloaded Dialog, Drawer, Select, Slider, Accordion and the
            // rest to render a marketing page that uses ten components. Letting
            // Rolldown place them naturally means each route pays only for what it
            // renders, and the shared ones still get hoisted into shared chunks.
            //
            // Costs ~1.6% more total JS across the whole app (those bytes are lazy
            // and cached) to take 80 kB gzip off first paint (which every visitor
            // pays). Chunk count goes 110 -> 162, which is fine over HTTP/2.
            {
              name: 'emotion',
              priority: 50,
              test: /node_modules\/(@emotion|@mui\/(styled-engine|system))\//,
            },
            // Sentry must be in its own chunk, not co-located with feature routes (e.g. Leasing).
            // Without this, Vite may defer Sentry until a lazy route loads, delaying error capture.
            { name: 'sentry', priority: 40, test: /node_modules\/@sentry\// },
            // TradingView charting library is massive — isolate it for lazy-loaded DEX route
            {
              name: 'tradingview',
              priority: 30,
              test: /node_modules\/(charting_library|tradingview)/,
            },
            // ALL @decentralchain SDK packages + crypto primitives
            // Covers signature-adapter, data-entities, node-api etc. that the
            // data-service layer pulls in — keeps them out of both index and lazy chunks.
            {
              name: 'dcc-sdk',
              priority: 25,
              test: /node_modules\/@decentralchain\//,
            },
            // Crypto primitives — @noble/* + @scure/* + @bufbuild/*
            {
              name: 'crypto-primitives',
              priority: 22,
              test: /node_modules\/(@noble\/|@scure\/|@bufbuild\/)/,
            },
            // Utility libs shared across data-service + features
            // ramda (3.3 MB src), bignumber.js, date-fns — isolate so they're
            // not duplicated across lazy chunks.
            {
              name: 'utils',
              priority: 18,
              test: /node_modules\/(ramda|bignumber\.js|date-fns)\//,
            },
            // i18n — loaded at app init but doesn't need to block initial render
            { name: 'i18n', priority: 10, test: /node_modules\/(i18next|react-i18next)\// },
          ],
        },
      },
    },
    // Generate hidden source maps for Sentry error symbolication.
    // 'hidden' maps are not referenced from bundled JS (not served to users),
    // but can be uploaded to Sentry during CI for production stack traces.
    sourcemap: NODE_ENV === 'production' ? 'hidden' : true,
    /*
     * Kept in lockstep with the `browserslist` field in package.json.
     *
     * These are the same versions Vite 8's `baseline-widely-available` default
     * resolves to, so pinning them changes no output today — it pins the
     * support contract. Without this the floor is whatever the installed Vite
     * happens to consider baseline, and a Vite upgrade would move the set of
     * browsers this app is transpiled for without anyone deciding to.
     *
     * Nothing below this line is transpiled away, which is the point: the app
     * was optimised hard for first-load size and a lower target would reinstate
     * downlevelling and helper code it does not need. Note that Safari 16.4-17
     * are inside this window and implement only -webkit-backdrop-filter, which
     * is why the prefixed form and the widened @supports test still earn their
     * place.
     */
    target: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'],
  },
  define: {
    // Sentry tree-shaking flags (docs: https://docs.sentry.io/platforms/javascript/guides/react/configuration/tree-shaking/)
    // Raw booleans: Vite auto-converts via JSON.stringify → JS expressions 'false'/'true' in output.
    // '__SENTRY_DEBUG__: false'       — eliminates all Sentry debug logging code (~1.5 kB)
    // Replay rrweb flags safe: replayIntegration is not used in this app.
    // '__SENTRY_TRACING__' intentionally NOT set — tracesSampleRate: 0.1 is active.
    __RRWEB_EXCLUDE_IFRAME__: true,
    __RRWEB_EXCLUDE_SHADOW_DOM__: true,
    __SENTRY_DEBUG__: false,
    __SENTRY_EXCLUDE_REPLAY_WORKER__: true,
    /**
     * `@solana/web3.js` and `@coral-xyz/anchor` reach for Node globals in the
     * browser. `global` is the one that breaks at import time; `Buffer` breaks
     * later and quietly — `findProgramAddressSync` reports "Unable to find a
     * viable program address nonce", which reads like a bad seed rather than a
     * missing global. `resolve.alias` below maps `buffer` to the polyfill so
     * the import in `main.tsx` resolves.
     */
    global: 'globalThis',
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(pkg.version),
  },
  optimizeDeps: {
    exclude: ['data-service'],
    include: [
      '@mui/material',
      '@mui/material/styles',
      // '@mui/icons-material' intentionally omitted — pre-bundling the entire icons package
      // prevents Rolldown from tree-shaking it in lazy chunks (3,000+ icons → 3.3 MB).
      '@emotion/react',
      '@emotion/styled',
    ],
  },
  plugins: [
    matcherProxyPlugin,
    bridgeEnvGuard(),
    networkConfigPlugin(),
    react(),
    // React Compiler auto-memoizes components and hook results at build time.
    // This app has 263 useCallback and 78 useMemo calls but no React.memo, so
    // almost none of that hand-memoization prevented a child re-render — the
    // compiler is what makes those stable identities actually pay off.
    // Requires React >= 19 (this app is on 19.2), so no react-compiler-runtime
    // shim is needed. plugin-react v6 transforms with oxc, so the compiler runs
    // as a separate Babel pass rather than through a `babel` option.
    babel({ presets: [reactCompilerPreset()] }),
    i18nPreloadVersionPlugin,
    networkIndexingPlugin(),
    // sentryVitePlugin must be last — source maps must be finalized before upload.
    // Disabled when SENTRY_AUTH_TOKEN is absent (local dev / forks without the secret).
    sentryVitePlugin({
      // biome-ignore lint/complexity/useLiteralKeys: TS noPropertyAccessFromIndexSignature requires bracket notation for process.env
      authToken: process.env['SENTRY_AUTH_TOKEN'],
      // biome-ignore lint/complexity/useLiteralKeys: TS noPropertyAccessFromIndexSignature requires bracket notation for process.env
      disable: !process.env['SENTRY_AUTH_TOKEN'],
      org: 'decentral-america',
      project: 'dcc-exchange',
      sourcemaps: {
        filesToDeleteAfterUpload: ['./dist/**/*.map'],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      // Solana's libraries assume Node's Buffer. See `define.global` above.
      buffer: 'buffer',
      'data-service': path.resolve(import.meta.dirname, './src/lib/data-service'),
    },
    preserveSymlinks: false,
  },
  server: {
    headers: {
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://s3.tradingview.com https://*.tradingview.com",
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline' https://s3.tradingview.com https://*.tradingview.com",
        "img-src 'self' data: https:",
        "connect-src 'self' http://localhost:* https://mainnet-node.decentralchain.io https://testnet-node.decentralchain.io https://stagenet-node.decentralchain.io https://mainnet-matcher.decentralchain.io https://testnet-matcher.decentralchain.io https://stagenet-matcher.decentralchain.io https://matcher.decentralchain.io https://data-service.decentralchain.io https://testnet-data-service.decentralchain.io https://stagenet-data-service.decentralchain.io https://api-production-c9a68.up.railway.app https://amm-indexer-production.up.railway.app https://api.mainnet-beta.solana.com https://*.helius-rpc.com https://s3.tradingview.com https://*.tradingview.com https://cdn.jsdelivr.net wss://mainnet-node.decentralchain.io wss://testnet-node.decentralchain.io wss://stagenet-node.decentralchain.io wss://mainnet-ws.decentralchain.io wss://testnet-ws.decentralchain.io wss://stagenet-ws.decentralchain.io wss://api.mainnet-beta.solana.com wss://*.helius-rpc.com ws://localhost:* wss://localhost:*",
        "font-src 'self' data:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-src 'self' https://s3.tradingview.com https://*.tradingview.com https://www.tradingview-widget.com https://s.tradingview.com",
      ].join('; '),
    },
    host: true,
    port: 3333,
    proxy: {
      '/api': {
        changeOrigin: true,
        rewrite: (reqPath) => reqPath.replace(/^\/api/, ''),
        target: VITE_API_URL || 'https://mainnet-node.decentralchain.io',
      },
      '/bridge-api': {
        changeOrigin: true,
        rewrite: (reqPath) => reqPath.replace(/^\/bridge-api/, ''),
        target: 'https://api-production-c9a68.up.railway.app',
      },
      // testnet-node.decentralchain.io sends no Access-Control-Allow-Origin on
      // any endpoint (confirmed via curl — infra-side gap, not fixable here).
      // Most node reads go through data-service instead, which does set CORS
      // headers; this proxy exists only for the one direct-to-node call (NTP
      // clock-drift check in data-service/config.ts) so dev doesn't show a
      // CORS console error for it.
      '/node-proxy': {
        changeOrigin: true,
        rewrite: (reqPath) => reqPath.replace(/^\/node-proxy/, ''),
        target: VITE_NODE_URL || 'https://mainnet-node.decentralchain.io',
      },
      // The bridge API allowlists its three deployed front ends, so a browser
      // on localhost has its response withheld by CORS (confirmed via curl:
      // the API omits Access-Control-Allow-Origin for unlisted origins).
      // Same reasoning as /node-proxy below. Production calls the API
      // directly — see API_CLIENT_BASE — so working local dev is NOT evidence
      // that ALLOWED_ORIGINS is correct.
      // Solana's public RPC answers server requests but returns 403 "Access
      // forbidden" to anything with a browser origin — deliberate, to keep
      // dapps off the shared endpoint. Confirmed via curl: the same
      // getAccountInfo call succeeds from a terminal and fails from a page.
      // Forwarding through the dev server makes it a server request again.
      //
      // Production does not use this: a domain-restricted Helius key serves
      // browsers directly. This exists so local development does not require
      // everyone to hold a key.
      '/solana-rpc': {
        changeOrigin: true,
        /**
         * `changeOrigin` only rewrites Host. The browser's `Origin` and
         * `Referer` headers are forwarded untouched, and those are exactly
         * what the endpoint inspects — so without stripping them the proxied
         * request is still identified as coming from a page and still 403s.
         * Verified: proxying alone was not enough; removing these two headers
         * is what makes it work.
         */
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.removeHeader('origin');
            proxyReq.removeHeader('referer');
          });
        },
        rewrite: (reqPath) => reqPath.replace(/^\/solana-rpc/, ''),
        target: VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
      },
      '/trading-view': {
        changeOrigin: true,
        target: 'https://charts.decentral.exchange',
      },
    },
  },
});
