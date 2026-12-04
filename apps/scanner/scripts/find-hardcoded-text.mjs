#!/usr/bin/env node
/**
 * ECO-153: fails when a TSX file under src/ renders hard-coded English instead of t().
 * Checks JSX text, string literals rendered as JSX children, user-visible JSX
 * attributes, UI-label object properties, and alert()/error-message setters.
 *
 * Usage: node apps/scanner/scripts/find-hardcoded-text.mjs [dir]
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'vite';

const root = process.argv[2] ?? fileURLToPath(new URL('../src', import.meta.url));

/** Names, units and protocol identifiers that read the same in every language. */
const NOT_TRANSLATABLE =
  /\b(DecentralChain|DecentralScan|Decentral|Scan|DCC|DEX|NFTs?|ID|IP|JSON|UTC|TPS|API|URL|CSV|RIDE|LPoS|OpenStreetMap|Testnet|Stagenet|Mainnet|English|Español|Ms|KB|MB|ms|tx)\b/g;
const TEXT_ATTRIBUTES = new Set([
  'alt',
  'aria-description',
  'aria-label',
  'description',
  'label',
  'placeholder',
  'subtitle',
  'title',
]);
const TEXT_PROPERTIES = new Set(['desc', 'description', 'label', 'subtitle', 'title']);
const TEXT_CALLS = /^(alert|confirm|prompt|set\w*(Error|Message))$/;

const hasWords = (text) =>
  /[A-Za-z]{2,}/.test(text.replace(/&\w+;/g, ' ').replace(NOT_TRANSLATABLE, ' '));

/** Yields the literal strings an expression can evaluate to (not call arguments). */
function* literals(node) {
  if (!node) return;
  if (node.type === 'Literal' && typeof node.value === 'string') yield [node, node.value];
  else if (node.type === 'ParenthesizedExpression' || node.type.startsWith('TS')) {
    yield* literals(node.expression);
  } else if (node.type === 'TemplateLiteral') {
    yield [node, node.quasis.map((quasi) => quasi.value.raw).join(' ')];
    for (const expression of node.expressions) yield* literals(expression);
  } else if (node.type === 'ConditionalExpression') {
    yield* literals(node.consequent);
    yield* literals(node.alternate);
  } else if (node.type === 'LogicalExpression') {
    if (node.operator !== '&&') yield* literals(node.left);
    yield* literals(node.right);
  } else if (node.type === 'BinaryExpression' && node.operator === '+') {
    yield* literals(node.left);
    yield* literals(node.right);
  }
}

function check(node, parent, report) {
  if (node.type === 'JSXText') report(node, node.value);
  else if (
    node.type === 'JSXExpressionContainer' &&
    (parent?.type === 'JSXElement' || parent?.type === 'JSXFragment')
  ) {
    for (const found of literals(node.expression)) report(...found);
  } else if (node.type === 'JSXAttribute' && TEXT_ATTRIBUTES.has(node.name.name)) {
    const value =
      node.value?.type === 'JSXExpressionContainer' ? node.value.expression : node.value;
    for (const found of literals(value)) report(...found);
  } else if (node.type === 'Property' && TEXT_PROPERTIES.has(node.key.name)) {
    for (const found of literals(node.value)) report(...found);
  } else if (
    (node.type === 'Property' && node.key.name === 'name') ||
    (node.type === 'JSXAttribute' && node.name.name === 'name')
  ) {
    // `name` doubles as an identifier, so only capitalised values (chart legends) count.
    const value =
      node.value?.type === 'JSXExpressionContainer' ? node.value.expression : node.value;
    for (const [found, text] of literals(value)) if (/^[A-Z]/.test(text)) report(found, text);
  } else if (node.type === 'CallExpression' && TEXT_CALLS.test(node.callee.name ?? '')) {
    for (const argument of node.arguments) for (const found of literals(argument)) report(...found);
  }
}

function walk(node, parent, report) {
  if (Array.isArray(node)) {
    for (const child of node) walk(child, parent, report);
    return;
  }
  if (!node || typeof node.type !== 'string') return;
  // Document <meta> tags are rendered on the server, which does not know the language.
  if (node.type === 'FunctionDeclaration' && node.id?.name === 'meta') return;
  check(node, parent, report);
  for (const value of Object.values(node)) {
    if (value && typeof value === 'object') walk(value, node, report);
  }
}

let count = 0;
for (const entry of readdirSync(root, { recursive: true })) {
  if (!entry.endsWith('.tsx') || entry.includes('.test.') || entry.endsWith('translations.tsx')) {
    continue;
  }
  const file = join(root, entry);
  const source = readFileSync(file, 'utf8');
  const { program, errors } = parseSync(file, source);
  if (errors.length > 0) throw new Error(`${file}: ${errors[0].message}`);
  walk(program, null, (node, text) => {
    // `data(...)` is a Cytoscape style mapping, not text.
    if (!hasWords(text) || text.startsWith('data(')) return;
    const line = source.slice(0, node.start).split('\n').length;
    count += 1;
    console.log(`${relative(process.cwd(), file)}:${line}: ${text.replace(/\s+/g, ' ').trim()}`);
  });
}
console.log(`${count} hard-coded string(s) found`);
process.exitCode = count > 0 ? 1 : 0;
