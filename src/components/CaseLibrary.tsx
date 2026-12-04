import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  ArrowRight,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Filter,
  Minus,
  Plus,
  Search,
  Layers3,
  BookOpen,
} from 'lucide-react';
import type { AlgorithmSet } from '../training/types';
import { getCaseDiagram } from '../training/diagrams';
import {
  getPracticeIds,
  setCaseSelection,
  setCaseStatus,
  markCasesLearning,
  type PracticeData,
  type CaseStatus,
} from '../lib/state';
import CaseDiagram from './CaseDiagram';
import LearningProgress from './LearningProgress';
import useCaseGroupLayout from '../hooks/useCaseGroupLayout';
import { caseGroupSpan, packCaseGroups, CASE_GROUP_GAP } from '../lib/layout';
import { executionSummary } from '../lib/execution';
import { formatTime } from '../lib/timer';

interface CaseLibraryProps {
  set: AlgorithmSet;
  data: PracticeData;
  update(change: (previous: PracticeData) => PracticeData): void;
  onEdit(id: number): void;
  onPractice(): void;
  onDrill(id: number): void;
  onHistory?(id: number): void;
}

export default function CaseLibrary({
  set,
  data,
  update,
  onEdit,
  onPractice,
  onDrill,
  onHistory,
}: CaseLibraryProps) {
  const { cases, groups } = set;
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('all');
  const [filter, setFilter] = useState<'all' | 'selected' | 'unselected'>('all');
  const searchRef = useRef<HTMLInputElement>(null);
  const { containerRef, columns } = useCaseGroupLayout();
  const groupId = useId();
  const toggleRefs = useRef(new Map<string, HTMLButtonElement>());
  const restoreFocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (restoreFocus.current !== null) {
      toggleRefs.current.get(restoreFocus.current)?.focus({ preventScroll: true });
      restoreFocus.current = null;
    }
  }, [data.collapsedGroups, columns]);
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      const target = event.target;
      if (
        event.key !== '/' ||
        document.querySelector('dialog[open]') ||
        (target instanceof HTMLElement &&
          (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)))
      )
        return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  const selectedCount = getPracticeIds(data, set).length;
  const speed = useMemo(
    () =>
      Object.fromEntries(
        cases.map((definition) => [
          definition.id,
          executionSummary(data.execution[definition.id], data.cases[definition.id].algorithm),
        ]),
      ),
    [cases, data.execution, data.cases],
  );
  const selectedAtGoal = cases.filter(
    (definition) => data.cases[definition.id].selected && speed[definition.id].atGoal,
  ).length;
  const allAtGoal = cases.filter((definition) => speed[definition.id].atGoal).length;
  const filtered = useMemo(
    () =>
      cases.filter((definition) => {
        const selected = data.cases[definition.id].selected;
        const haystack = `${definition.label} ${definition.group} ${definition.name}`.toLowerCase();
        return (
          (filter === 'all' || (filter === 'selected' ? selected : !selected)) &&
          (group === 'all' || definition.group === group) &&
          haystack.includes(search.trim().toLowerCase())
        );
      }),
    [cases, data.cases, filter, group, search],
  );
  const shownSelectedCount = filtered.filter(
    (definition) => data.cases[definition.id].selected,
  ).length;
  const groupRows = packCaseGroups(
    groups.map((name) => ({
      name,
      members: filtered.filter((definition) => definition.group === name),
      collapsed: data.collapsedGroups.includes(name),
    })),
    columns,
    (group) => (group.collapsed ? Math.min(2, group.members.length) : group.members.length),
    (group) => (group.collapsed ? 'collapsed' : 'expanded'),
  );

  function select(ids: number[], selected: boolean) {
    update((previous) => setCaseSelection(previous, ids, selected));
  }

  function markStatus(id: number, status: CaseStatus) {
    update((previous) => setCaseStatus(previous, id, status));
  }

  function toggleGroup(name: string) {
    restoreFocus.current = name;
    update((previous) => ({
      ...previous,
      collapsedGroups: previous.collapsedGroups.includes(name)
        ? previous.collapsedGroups.filter((group) => group !== name)
        : [...previous.collapsedGroups, name],
    }));
  }

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="tiny-dot" /> YOUR CASE LIBRARY
          </div>
          <h1>
            Build your case set<span>.</span>
          </h1>
          <p>Choose your practice cases. Track what you’re learning separately.</p>
        </div>
        <button
          className="button button--primary"
          disabled={selectedCount === 0}
          onClick={onPractice}
        >
          Start practising <ArrowRight size={17} />
        </button>
      </section>
      <section className="library-summary" aria-label="Case set and learning progress">
        <div className="summary-title">
          <div className="summary-icon">
            <Layers3 size={21} />
          </div>
          <div>
            <strong>
              {selectedCount} <span>{set.name} cases in your practice set.</span>
            </strong>
            <p>
              Case set = what you practise. Progress = what you’ve learnt. A case can be both
              selected and complete.
            </p>
          </div>
        </div>
        <LearningProgress data={data} set={set} />
      </section>
      <details className="execution-overview">
        <summary>
          Execution goals{' '}
          <strong>
            {selectedAtGoal}/{selectedCount} selected cases at goal
          </strong>
        </summary>
        <p className="field-help">
          {allAtGoal}/{cases.length} {set.name} cases at goal overall. Each case needs 5 successful
          timings with a recent mean below its own target (default: sub-1 second).
        </p>
        <ul>
          {cases
            .filter((definition) => data.cases[definition.id].selected)
            .map((definition) => (
              <li key={definition.id}>
                <button
                  className="text-button"
                  aria-label={`View execution history for ${definition.label}`}
                  onClick={() => (onHistory ?? onEdit)(definition.id)}
                >
                  <strong>{definition.label}</strong>
                  <span>
                    {speed[definition.id].recentMean === null
                      ? `${Math.min(speed[definition.id].count, 5)}/5 baseline`
                      : `Mean of 5: ${formatTime(speed[definition.id].recentMean!)} s`}
                    {speed[definition.id].ao12 === null
                      ? ''
                      : ` · Ao12: ${formatTime(speed[definition.id].ao12!)} s`}
                    {speed[definition.id].atGoal ? ' · At goal' : ''}
                  </span>
                </button>
                <button
                  className="text-button"
                  aria-label={`Drill ${definition.label} execution`}
                  onClick={() => onDrill(definition.id)}
                >
                  Drill
                </button>
              </li>
            ))}
        </ul>
      </details>
      <div className="library-controls">
        <div className="search-field">
          <Search size={17} />
          <input
            ref={searchRef}
            type="search"
            placeholder="Find a case, shape or number…"
            aria-label="Search cases"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <kbd>/</kbd>
        </div>
        <label className="group-filter">
          <Filter size={15} />
          <span className="sr-only">Filter by shape</span>
          <select value={group} onChange={(event) => setGroup(event.target.value)}>
            <option value="all">All shapes</option>
            {groups.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="library-tabs" role="group" aria-label="Filter practice selection">
        {(['all', 'selected', 'unselected'] as const).map((value) => (
          <button
            key={value}
            className={`library-tab ${filter === value ? 'library-tab--active' : ''}`}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {value === 'all' ? 'All cases' : value === 'selected' ? 'In practice' : 'Not selected'}
            <span>
              {value === 'all'
                ? cases.length
                : value === 'selected'
                  ? selectedCount
                  : cases.length - selectedCount}
            </span>
          </button>
        ))}
      </div>
      <div className="library-list-heading selection-list-heading">
        <span>
          {filtered.length} {filtered.length === 1 ? 'case' : 'cases'} shown
        </span>
        <div className="selection-bulk-actions">
          <button
            className="text-button"
            disabled={filtered.length === shownSelectedCount}
            onClick={() =>
              select(
                filtered.map((definition) => definition.id),
                true,
              )
            }
          >
            <Plus size={13} />
            Add all shown
          </button>
          <button
            className="text-button"
            disabled={shownSelectedCount === 0}
            onClick={() =>
              select(
                filtered.map((definition) => definition.id),
                false,
              )
            }
          >
            <Minus size={13} />
            Remove all shown
          </button>
        </div>
      </div>
      <div className="group-disclosure-toolbar" role="group" aria-label="Group visibility">
        <span>Open a group to browse its cases.</span>
        <div>
          <button
            className="text-button"
            disabled={data.collapsedGroups.length === 0}
            onClick={() => update((previous) => ({ ...previous, collapsedGroups: [] }))}
          >
            Expand all
          </button>
          <button
            className="text-button"
            disabled={data.collapsedGroups.length === groups.length}
            onClick={() => update((previous) => ({ ...previous, collapsedGroups: [...groups] }))}
          >
            Collapse all
          </button>
        </div>
      </div>
      <div
        className="case-groups"
        ref={containerRef}
        data-columns={columns}
        style={
          { '--available-columns': columns, '--group-gap': `${CASE_GROUP_GAP}px` } as CSSProperties
        }
      >
        {groupRows.map((row) => (
          <div className="case-group-row" key={row.map((group) => group.name).join('|')}>
            {row.map(({ name, members, collapsed }) => {
              const selected = members.filter(
                (definition) => data.cases[definition.id].selected,
              ).length;
              const allSelected = selected === members.length;
              const entireGroup = cases.filter((definition) => definition.group === name);
              const learning = entireGroup.filter(
                (definition) => data.cases[definition.id].status === 'learning',
              ).length;
              const learnt = entireGroup.filter(
                (definition) => data.cases[definition.id].status === 'known',
              ).length;
              const untracked = entireGroup.length - learning - learnt;
              const contentId = `${groupId}-${groups.indexOf(name)}`;
              return (
                <section
                  className={`case-group ${collapsed ? 'case-group--collapsed' : ''}`}
                  key={name}
                  aria-label={`${name} cases`}
                  style={
                    {
                      '--group-span': caseGroupSpan(collapsed ? 2 : members.length, columns),
                      '--group-columns': Math.min(members.length, columns),
                    } as CSSProperties
                  }
                >
                  <header className="case-group-header">
                    <div className="case-group-title case-group-disclosure">
                      <h2>
                        <button
                          ref={(element) => {
                            if (element) toggleRefs.current.set(name, element);
                            else toggleRefs.current.delete(name);
                          }}
                          className="case-group-toggle"
                          aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${name} group`}
                          aria-expanded={!collapsed}
                          aria-controls={contentId}
                          onClick={() => toggleGroup(name)}
                        >
                          <CaseDiagram
                            diagram={getCaseDiagram(set, members[0].id)}
                            label={`${name} example`}
                          />
                          <span className="case-group-heading-text">
                            {name} <span className="group-case-count">{members.length}</span>
                          </span>
                          {collapsed ? <ChevronRight size={18} /> : <ChevronDown size={18} />}
                        </button>
                      </h2>
                      <p>
                        {selected} shown in case set <span>·</span> {learning} learning{' '}
                        <span>·</span> {learnt} learnt
                      </p>
                    </div>
                    <div className="case-group-actions">
                      <button
                        className="text-button"
                        aria-label={`${allSelected ? 'Remove' : 'Add'} shown ${name} cases ${allSelected ? 'from' : 'to'} case set`}
                        onClick={() =>
                          select(
                            members.map((definition) => definition.id),
                            !allSelected,
                          )
                        }
                      >
                        {allSelected ? <Minus size={14} /> : <Plus size={14} />}
                        {allSelected ? 'Remove group from case set' : 'Add group to case set'}
                      </button>
                      <button
                        className="text-button"
                        aria-label={`Mark all ${name} cases as learning`}
                        title="Marks the entire group as learning. Already learnt cases and practice selection are kept."
                        disabled={untracked === 0}
                        onClick={() =>
                          update((previous) =>
                            markCasesLearning(
                              previous,
                              entireGroup.map((definition) => definition.id),
                            ),
                          )
                        }
                      >
                        <BookOpen size={14} />
                        Mark group as learning
                      </button>
                    </div>
                  </header>
                  <div className="case-grid" id={contentId} hidden={collapsed}>
                    {members.map((definition) => {
                      const progress = data.cases[definition.id];
                      return (
                        <article
                          key={definition.id}
                          className={`library-case ${progress.selected ? 'library-case--selected' : ''}`}
                        >
                          <button
                            className="library-case-main"
                            onClick={() => onEdit(definition.id)}
                            aria-label={`Open ${definition.label}: ${definition.name}`}
                          >
                            <div className="library-case-heading">
                              <span className="case-card-number">
                                {set.name} {definition.code}
                              </span>
                              {progress.selected ? (
                                <Check
                                  size={14}
                                  className="selection-check"
                                  aria-label="In case set"
                                />
                              ) : progress.algorithm !== definition.algorithm ? (
                                <span className="custom-alg-dot" title="Custom algorithm" />
                              ) : null}
                            </div>
                            <CaseDiagram
                              diagram={getCaseDiagram(set, definition.id)}
                              label={`${definition.label}, ${definition.name}`}
                            />
                            <h3>{definition.name}</h3>
                            <span className="case-card-family">{definition.group}</span>
                            {speed[definition.id].count > 0 && (
                              <span className="case-execution-summary">
                                Mean {formatTime(speed[definition.id].mean!)} s · Best{' '}
                                {formatTime(speed[definition.id].best!)} s
                                <small>
                                  {speed[definition.id].atGoal
                                    ? 'At execution goal'
                                    : speed[definition.id].recentMean === null
                                      ? `${Math.min(speed[definition.id].count, 5)}/5 baseline`
                                      : `Mean of 5: ${formatTime(speed[definition.id].recentMean!)} s`}
                                </small>
                                {speed[definition.id].ao12 !== null && (
                                  <small>Ao12: {formatTime(speed[definition.id].ao12!)} s</small>
                                )}
                              </span>
                            )}
                          </button>
                          <div className="case-card-actions">
                            <span
                              className={`case-progress-label case-progress-label--${progress.status}`}
                            >
                              <span className={`status-dot status-dot--${progress.status}`} />
                              {progress.status === 'known'
                                ? 'Complete'
                                : progress.status === 'learning'
                                  ? 'In progress'
                                  : 'Not started'}
                            </span>
                            <button
                              className={`case-selection-button ${progress.selected ? 'case-selection-button--selected' : ''}`}
                              aria-label={`${progress.selected ? 'Remove' : 'Add'} ${definition.label} ${progress.selected ? 'from' : 'to'} case set`}
                              aria-pressed={progress.selected}
                              onClick={() => select([definition.id], !progress.selected)}
                            >
                              {progress.selected ? <Minus size={14} /> : <Plus size={14} />}
                              {progress.selected ? 'Remove from case set' : 'Add to case set'}
                            </button>
                            <button
                              className={`case-learning-button ${progress.status === 'known' ? 'case-learning-button--complete' : ''}`}
                              aria-label={`Mark ${definition.label} ${progress.status === 'known' ? 'as in progress' : 'as learnt'}`}
                              onClick={() =>
                                markStatus(
                                  definition.id,
                                  progress.status === 'known' ? 'learning' : 'known',
                                )
                              }
                            >
                              <CheckCheck size={14} />
                              {progress.status === 'known'
                                ? 'Mark as in progress'
                                : 'Mark as learnt'}
                            </button>
                            <button
                              className="text-button case-progress-reset"
                              aria-label={`${progress.status === 'new' ? 'Start learning' : 'Reset progress for'} ${definition.label}`}
                              onClick={() =>
                                markStatus(
                                  definition.id,
                                  progress.status === 'new' ? 'learning' : 'new',
                                )
                              }
                            >
                              {progress.status === 'new' ? 'Start learning' : 'Reset progress'}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        ))}
      </div>
      {filtered.length === 0 && (
        <div className="library-empty">
          <Search size={30} />
          <h2>No cases here just yet.</h2>
          <p>Try another search, or switch back to all cases.</p>
          <button
            className="button button--subtle"
            onClick={() => {
              setSearch('');
              setGroup('all');
              setFilter('all');
            }}
          >
            Show all cases
          </button>
        </div>
      )}
      <p className="library-footnote">
        Case-set buttons only change practice selection. Learning buttons only change progress.
        Complete cases can stay in your case set.
      </p>
    </>
  );
}
