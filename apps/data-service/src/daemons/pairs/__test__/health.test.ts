import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { healthFilePath, touchHealthFile } from '../health';

describe('pairs daemon health marker', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { force: true, recursive: true });
  });

  it('defaults to /tmp/pairs-daemon.ok and honours PAIRS_HEALTH_FILE', () => {
    expect(healthFilePath({})).toBe('/tmp/pairs-daemon.ok');
    expect(healthFilePath({ PAIRS_HEALTH_FILE: '/x/y' })).toBe('/x/y');
  });

  it('writes an ISO timestamp', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pairs-health-'));
    dirs.push(dir);
    const file = join(dir, 'ok');
    touchHealthFile(file);
    expect(readFileSync(file, 'utf8')).toMatch(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z\n$/);
  });

  it('does not throw when the file cannot be written', () => {
    expect(() => touchHealthFile('/nonexistent-dir/definitely/ok')).not.toThrow();
  });
});
