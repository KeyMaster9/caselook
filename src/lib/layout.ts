// Includes room for a readable card, group padding and the space between groups.
export const CASE_GROUP_GAP = 20;
const MIN_COLUMN_SPACE = 208;

export function availableCaseColumns(width: number): number {
  // Phones keep their existing compact two-card layout, with one group per row.
  if (width < 540) return 2;
  return Math.max(2, Math.floor((width + CASE_GROUP_GAP) / MIN_COLUMN_SPACE));
}

export function caseGroupSpan(caseCount: number, availableColumns: number): number {
  // A single-case group still needs enough room for its heading and group action.
  return Math.min(availableColumns, Math.max(2, caseCount));
}

export function packCaseGroups<Group>(
  groups: readonly Group[],
  availableColumns: number,
  countCases: (group: Group) => number,
  rowKind: (group: Group) => string = () => 'all',
): Group[][] {
  const rows: Array<{ groups: Group[]; used: number; kind: string }> = [];
  for (const group of groups) {
    const count = countCases(group);
    if (count === 0) continue;
    const span = caseGroupSpan(count, availableColumns);
    const kind = rowKind(group);
    // Backfill an earlier row's spare columns before opening another row. The rendered DOM
    // follows these rows too, so keyboard navigation always matches the visual order.
    const row = rows.find(
      (candidate) => candidate.kind === kind && candidate.used + span <= availableColumns,
    );
    if (row) {
      row.groups.push(group);
      row.used += span;
    } else {
      rows.push({ groups: [group], used: span, kind });
    }
  }
  return rows.map((row) => row.groups);
}
