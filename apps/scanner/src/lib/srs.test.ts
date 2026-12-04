import { describe, expect, it } from 'vitest';
import srs from '../../docs/SRS.md?raw';

/** ECO-154 — the SRS must describe the shipped app and give every requirement a status. */
const requirementRows = srs
  .split('\n')
  .filter((line) => /^\| ([A-Z0-9]+-(?:[A-Z]{1,2}-)?\d{2}) \| P[0-2] \|/.test(line));

describe('SRS.md', () => {
  it('has no STALE banner', () => {
    expect(srs).not.toMatch(/STALE/);
  });

  it('gives every requirement ID a Met or Unmet status', () => {
    expect(requirementRows.length).toBeGreaterThan(150);
    const missing = requirementRows.filter((row) => !/\| \*\*(Met|Unmet)\*\*[^|]*\|$/.test(row));
    expect(missing).toEqual([]);
  });

  it('keeps the IDs that stay valid', () => {
    const ids = requirementRows.map((row) => row.split('|')[1]?.trim());
    expect(ids).toEqual(
      expect.arrayContaining([
        'COMPAT-02',
        'NAV-F-04',
        'HOME-UI-01',
        'I18N-F-04',
        'PERF-01',
        'PERF-04',
        'SEC-02',
      ]),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});
