import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = readFileSync(fileURLToPath(new URL('../../src/routes.ts', import.meta.url)), 'utf8');

/** Every page route in src/routes.ts (resource routes excluded), read from the source file. */
export const pageRoutes: string[] = [
  '/',
  ...[...source.matchAll(/route\('([^']+)', 'pages\//g)].map((match) => `/${match[1]}`),
];
