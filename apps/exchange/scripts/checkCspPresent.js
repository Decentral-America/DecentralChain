/**
 * Fails when the exchange's source `_headers` file has no enforcing
 * Content-Security-Policy on `/*` (ECO-129). Needs no build, so CI runs it early.
 *
 * Usage: node scripts/checkCspPresent.js [path/to/_headers]   (default: public/_headers)
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { headersForPattern, parseHeadersFile } from './verifyHeaders.js';

const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Problems with the CSP in `text`; empty when `/*` sends an enforcing policy. */
export function checkCspPresent(text) {
  const csp = headersForPattern(parseHeadersFile(text), '/*').get('content-security-policy');
  return csp?.trim() ? [] : ['_headers has no Content-Security-Policy on /*'];
}

function main([file = path.join(APP_ROOT, 'public/_headers')]) {
  const problems = checkCspPresent(readFileSync(file, 'utf8'));
  for (const problem of problems) console.error(`::error file=${file}::${problem}`);
  if (problems.length > 0) return 1;
  // biome-ignore lint/suspicious/noConsole: this is a CLI; stdout is its output
  console.log(`${file}: Content-Security-Policy present`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
