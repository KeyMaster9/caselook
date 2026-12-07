import { describe, expect, it } from 'vitest';
import { algorithmSets, DEFAULT_SET_ID, getAlgorithmSet } from '../../src/training/catalog';
import {
  chooseCase,
  createDefaultData,
  getCounts,
  getPracticeData,
  getPracticeIds,
  parseData,
  setCaseSelection,
  setCaseStatus,
  markCasesLearning,
  type SetProgress,
} from '../../src/lib/state';

const oll = getAlgorithmSet(DEFAULT_SET_ID);
const pll = getAlgorithmSet('333-cfop-pll');
function oldProgress(data: SetProgress) {
  return {
    ...data,
    cases: Object.fromEntries(
      Object.entries(data.cases).map(([id, { selected: _selected, ...progress }]) => [
        id,
        progress,
      ]),
    ),
  };
}

describe('catalog and explicit practice selection', () => {
  it('marks a group as learning without downgrading learnt cases or changing case selection', () => {
    const original = getPracticeData(createDefaultData());
    original.cases[5].status = 'known';
    const next = markCasesLearning(original, [5, 6]);
    expect(next.cases[5]).toEqual(original.cases[5]);
    expect(next.cases[6]).toEqual({ ...original.cases[6], status: 'learning' });
    expect(next.cases[7]).toEqual(original.cases[7]);
    expect(getPracticeIds(next, oll)).toEqual(getPracticeIds(original, oll));
    expect(original.cases[6].status).toBe('new');
  });

  it('roundtrips per-set collapsed groups and migrates older saves to expanded groups', () => {
    const data = createDefaultData();
    data.sets[oll.id].collapsedGroups = ['Square', 'Dot'];
    expect(parseData(JSON.stringify(data))).toEqual(data);
    expect(data.sets[pll.id].collapsedGroups).toEqual([]);
    const { collapsedGroups: _collapsed, ...legacyProgress } = data.sets[oll.id];
    const migrated = parseData(
      JSON.stringify({ ...data, sets: { ...data.sets, [oll.id]: legacyProgress } }),
    );
    expect(migrated.sets[oll.id].collapsedGroups).toEqual([]);
    const corrupt = {
      ...data,
      sets: { ...data.sets, [oll.id]: { ...data.sets[oll.id], collapsedGroups: true } },
    };
    expect(() => parseData(JSON.stringify(corrupt))).toThrow('group layout');
  });
  it('defaults to untimed practice and preserves only explicit legacy reference-mode diagrams', () => {
    const data = createDefaultData();
    expect(data.settings.timerEnabled).toBe(false);
    expect(data.settings.showCubeByDefault).toBe(false);
    const { showCubeByDefault: _default, ...settings } = data.settings;
    const reference = parseData(
      JSON.stringify({
        ...data,
        settings: { ...settings, showDiagram: true, hideCaseUntilReveal: false },
      }),
    );
    expect(reference.settings.showCubeByDefault).toBe(true);
    const recognition = parseData(
      JSON.stringify({
        ...data,
        settings: { ...settings, showDiagram: true, hideCaseUntilReveal: true },
      }),
    );
    expect(recognition.settings.showCubeByDefault).toBe(false);
  });
  it('updates learning progress independently of case-set membership and algorithms', () => {
    const original = getPracticeData(createDefaultData());
    const learning = setCaseStatus(original, 5, 'learning');
    const learnt = setCaseStatus(learning, 5, 'known');
    expect(learnt.cases[5]).toEqual({ ...original.cases[5], status: 'known' });
    expect(learnt.cases[5].selected).toBe(false);
    const selected = setCaseSelection(learnt, [5], true);
    expect(selected.cases[5].status).toBe('known');
    expect(setCaseStatus(selected, 5, 'learning').cases[5].selected).toBe(true);
    expect(setCaseStatus(selected, 5, 'new').cases[5].selected).toBe(true);
    expect(original.cases[5].status).toBe('new');
  });
  it('includes F2L without changing the original nine-case starting selection', () => {
    expect(algorithmSets.map((set) => set.id)).toEqual([
      '333-cfop-f2l',
      '333-cfop-oll',
      '333-cfop-pll',
    ]);
    const data = createDefaultData();
    expect(getPracticeIds(data.sets[oll.id], oll)).toEqual([21, 22, 23, 24, 25, 26, 27, 33, 45]);
    expect(getPracticeIds(data.sets[pll.id], pll)).toEqual([]);
  });

  it('selects any case, regardless of learning status, and keeps learned cases selected', () => {
    let data = getPracticeData(createDefaultData());
    data = setCaseSelection(
      data,
      oll.cases.map((item) => item.id),
      false,
    );
    data = setCaseSelection(data, [5], true);
    expect(data.cases[5].status).toBe('new');
    expect(getPracticeIds(data, oll)).toEqual([5]);
    data.cases[5].status = 'learning';
    expect(chooseCase(data, oll)).toBe(5);
    data.cases[5].status = 'known';
    expect(getPracticeIds(data, oll)).toEqual([5]);
    expect(chooseCase(data, oll)).toBe(5);
    data = setCaseSelection(data, [5], false);
    expect(data.cases[5].status).toBe('known');
    expect(chooseCase(data, oll)).toBeNull();
  });

  it('bulk selection changes only the supplied IDs without modifying algorithms or status', () => {
    const data = getPracticeData(createDefaultData());
    const next = setCaseSelection(data, [5, 6], true);
    expect(next.cases[5]).toEqual({ ...data.cases[5], selected: true });
    expect(next.cases[6]).toEqual({ ...data.cases[6], selected: true });
    expect(next.cases[7]).toEqual(data.cases[7]);
    expect(data.cases[5].selected).toBe(false);
    expect(getCounts(next, oll)).toEqual(getCounts(data, oll));
  });

  it('draws independently with equal chances for every selected case, learned or not', () => {
    let data = getPracticeData(createDefaultData());
    data = setCaseSelection(
      data,
      oll.cases.map((item) => item.id),
      false,
    );
    data = setCaseSelection(data, [5, 21], true);
    data.cases[5].status = 'learning';
    expect(data.cases[21].status).toBe('known');
    expect([0.1, 0.4, 0.6, 0.9].map((random) => chooseCase(data, oll, () => random))).toEqual([
      5, 5, 21, 21,
    ]);
    expect(chooseCase(data, oll, () => 0)).toBe(5);
    expect(chooseCase(data, oll, () => 0)).toBe(5);
  });

  it('roundtrips independent OLL/PLL selections, status, algorithms and settings', () => {
    const data = createDefaultData();
    data.activeSetId = pll.id;
    data.sets[pll.id] = setCaseSelection(data.sets[pll.id], [1], true);
    data.sets[pll.id].cases[1].status = 'known';
    data.sets[oll.id].cases[45].algorithm = "F (R U R' U') F'";
    data.settings.timerEnabled = false;
    expect(data.sets[oll.id].cases[1].selected).toBe(false);
    expect(parseData(JSON.stringify(data))).toEqual(data);
  });

  it('migrates v1 status filters into explicit selection without losing progress or mutating the save', () => {
    const defaults = createDefaultData();
    const legacy = {
      version: 1,
      ...oldProgress(defaults.sets[oll.id]),
      settings: {
        ...defaults.settings,
        includeLearning: true,
        includeKnown: false,
        prioritiseLearning: true,
      },
    };
    legacy.cases[5].status = 'learning';
    legacy.cases[45].algorithm = "F (R U R' U') F'";
    legacy.welcomeDismissed = true;
    const text = JSON.stringify(legacy);
    const migrated = parseData(text);
    expect(getPracticeIds(migrated.sets[oll.id], oll)).toEqual([5]);
    expect(migrated.sets[oll.id].cases[45]).toEqual({ ...legacy.cases[45], selected: false });
    expect(migrated.sets[oll.id].welcomeDismissed).toBe(true);
    expect(migrated.settings).toEqual(defaults.settings);
    expect(migrated.sets[pll.id]).toEqual(defaults.sets[pll.id]);
    expect(JSON.stringify(legacy)).toBe(text);
  });

  it('migrates old multi-set selections and respects explicit selection over legacy filters', () => {
    const data = createDefaultData();
    const legacy = {
      ...data,
      settings: { ...data.settings, includeLearning: false, includeKnown: true },
      sets: { [oll.id]: oldProgress(data.sets[oll.id]), [pll.id]: oldProgress(data.sets[pll.id]) },
    };
    legacy.sets[pll.id].cases[1].status = 'known';
    legacy.sets[pll.id].cases[2].status = 'learning';
    const migrated = parseData(JSON.stringify(legacy));
    expect(getPracticeIds(migrated.sets[pll.id], pll)).toEqual([1]);
    migrated.sets[pll.id].cases[2].selected = true;
    const explicit = parseData(
      JSON.stringify({
        ...migrated,
        settings: { ...migrated.settings, includeLearning: false, includeKnown: false },
      }),
    );
    expect(getPracticeIds(explicit.sets[pll.id], pll)).toEqual([1, 2]);
  });

  it('supports older optional preferences and initialises missing packs', () => {
    const data = createDefaultData();
    const {
      timerEnabled: _timer,
      hideCaseUntilReveal: _recognition,
      lastLayerColor: _color,
      ...settings
    } = data.settings;
    const migrated = parseData(
      JSON.stringify({ version: 1, ...oldProgress(data.sets[oll.id]), settings }),
    );
    expect(migrated.settings.timerEnabled).toBe(false);
    expect(migrated.settings.hideCaseUntilReveal).toBe(true);
    expect(migrated.settings.lastLayerColor).toBe('blue');
    expect(
      parseData(JSON.stringify({ ...data, sets: { [oll.id]: data.sets[oll.id] } })).sets[pll.id],
    ).toEqual(data.sets[pll.id]);
  });

  it('rejects corrupt backups, invalid selection values and unknown paths', () => {
    const data = createDefaultData();
    expect(() => parseData('{}')).toThrow();
    expect(() => parseData(JSON.stringify({ ...data, version: 99 }))).toThrow();
    expect(() => parseData(JSON.stringify({ ...data, activeSetId: 'fto' }))).toThrow();
    const invalid = JSON.parse(JSON.stringify(data));
    invalid.sets[oll.id].cases[5].selected = 'yes';
    expect(() => parseData(JSON.stringify(invalid))).toThrow('selection');
    expect(() =>
      parseData(
        JSON.stringify({ ...data, settings: { ...data.settings, lastLayerColor: 'purple' } }),
      ),
    ).toThrow('colour');
  });

  it('persists a chosen last-layer colour without changing selections, algorithms or progress', () => {
    const data = createDefaultData();
    data.settings.lastLayerColor = 'white';
    expect(parseData(JSON.stringify(data))).toEqual(data);
    const legacy = { ...data, settings: { ...data.settings } };
    delete (legacy.settings as Partial<typeof data.settings>).lastLayerColor;
    const migrated = parseData(JSON.stringify(legacy));
    expect(migrated.settings.lastLayerColor).toBe('blue');
    expect(migrated.sets).toEqual(data.sets);
  });

  it('stores app theme independently from cube colour and migrates old saves to device mode', () => {
    const data = createDefaultData();
    expect(data.settings.theme).toBe('system');
    data.settings.theme = 'light';
    data.settings.lastLayerColor = 'blue';
    expect(parseData(JSON.stringify(data))).toEqual(data);
    const { theme: _theme, ...oldSettings } = data.settings;
    const migrated = parseData(JSON.stringify({ ...data, settings: oldSettings }));
    expect(migrated.settings.theme).toBe('system');
    expect(migrated.settings.lastLayerColor).toBe('blue');
    expect(migrated.sets).toEqual(data.sets);
    expect(() =>
      parseData(JSON.stringify({ ...data, settings: { ...data.settings, theme: 'blue' } })),
    ).toThrow('theme');
  });
});
