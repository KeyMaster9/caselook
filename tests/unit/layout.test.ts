import { describe, expect, it } from 'vitest';
import { availableCaseColumns, caseGroupSpan, packCaseGroups } from '../../src/lib/layout';

describe('responsive case-group layout', () => {
  it('calculates columns from the library container, not the whole screen', () => {
    expect(availableCaseColumns(284)).toBe(2);
    expect(availableCaseColumns(354)).toBe(2);
    expect(availableCaseColumns(720)).toBe(3);
    expect(availableCaseColumns(900)).toBe(4);
    expect(availableCaseColumns(1117)).toBe(5);
    expect(availableCaseColumns(1272)).toBe(6);
  });

  it('reserves small groups only the columns they need and wraps large groups', () => {
    expect(caseGroupSpan(2, 6)).toBe(2);
    expect(caseGroupSpan(4, 6)).toBe(4);
    expect(caseGroupSpan(8, 6)).toBe(6);
    expect(caseGroupSpan(1, 6)).toBe(2);
    expect(caseGroupSpan(4, 2)).toBe(2);
  });

  it('fills spare columns with later small groups without splitting a group', () => {
    const groups = [
      { name: 'a', count: 4 },
      { name: 'b', count: 2 },
      { name: 'large', count: 8 },
      { name: 'c', count: 2 },
    ];
    const rows = packCaseGroups(groups, 4, (group) => group.count);
    expect(rows.map((row) => row.map((group) => group.name))).toEqual([
      ['a'],
      ['b', 'c'],
      ['large'],
    ]);
    expect(rows.flat()).toHaveLength(groups.length);
    expect(new Set(rows.flat())).toEqual(new Set(groups));
    for (const row of rows)
      expect(
        row.reduce((used, group) => used + caseGroupSpan(group.count, 4), 0),
      ).toBeLessThanOrEqual(4);
  });

  it('reflows to single-group phone rows and ignores empty filtered groups', () => {
    const groups = [2, 0, 7, 2, 4];
    expect(packCaseGroups(groups, 2, (count) => count)).toEqual([[2], [7], [2], [4]]);
    expect(packCaseGroups([2, 2, 2], 6, (count) => count)).toEqual([[2, 2, 2]]);
  });

  it('keeps collapsed summaries out of tall expanded rows', () => {
    const groups = [
      { count: 2, collapsed: true },
      { count: 4, collapsed: false },
      { count: 2, collapsed: true },
      { count: 2, collapsed: false },
    ];
    const rows = packCaseGroups(
      groups,
      6,
      (group) => group.count,
      (group) => String(group.collapsed),
    );
    expect(rows).toHaveLength(2);
    for (const row of rows) expect(new Set(row.map((group) => group.collapsed)).size).toBe(1);
  });
});
