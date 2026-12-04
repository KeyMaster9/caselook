import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Box,
  Download,
  Focus,
  Grid2X2,
  Settings2,
  ShieldCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { findCase, getAlgorithmSet, puzzles } from './training/catalog';
import { getCaseDiagram } from './training/diagrams';
import useAppData from './hooks/useAppData';
import usePwa from './hooks/usePwa';
import useTheme from './hooks/useTheme';
import { getPracticeIds, getPracticeData, type PracticeData } from './lib/state';
import AlgorithmEditor from './components/AlgorithmEditor';
import CaseLibrary from './components/CaseLibrary';
import PracticeModes from './components/PracticeModes';
import Settings from './components/Settings';
import TrainingPath from './components/TrainingPath';
import { CubeColorContext } from './hooks/useCubeColors';
import Modal from './components/Modal';

type Page = 'practice' | 'cases' | 'settings';

function readPage(): Page {
  const hash = window.location.hash.slice(1);
  return hash === 'cases' || hash === 'settings' ? hash : 'practice';
}

const navigation = [
  { id: 'practice', label: 'Practice', icon: Focus },
  { id: 'cases', label: 'Case library', icon: Grid2X2 },
  { id: 'settings', label: 'Settings', icon: Settings2 },
] as const;

export default function App() {
  const { data, update, storageError } = useAppData();
  useTheme(data.settings.theme);
  const pwa = usePwa();
  const [page, setPage] = useState<Page>(readPage);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [focusExecution, setFocusExecution] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const set = getAlgorithmSet(data.activeSetId);
  const practiceData = getPracticeData(data);
  const selectedCount = getPracticeIds(practiceData, set).length;
  const puzzle = puzzles.find((entry) => entry.id === set.puzzleId)!;
  const method = puzzle.methods.find((entry) => entry.id === set.methodId)!;
  const updatePractice = useCallback(
    (change: (previous: PracticeData) => PracticeData) => {
      update((previous) => {
        const { settings, ...progress } = change(getPracticeData(previous, set.id));
        return {
          ...previous,
          settings,
          sets: {
            ...previous.sets,
            [set.id]: progress,
          },
        };
      });
    },
    [update, set.id],
  );
  const notify = useCallback((message: string) => setToast(message), []);

  useEffect(() => {
    const change = () => {
      setPage(readPage());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);

  useEffect(() => {
    const connected = () => setOnline(true);
    const disconnected = () => setOnline(false);
    window.addEventListener('online', connected);
    window.addEventListener('offline', disconnected);
    return () => {
      window.removeEventListener('online', connected);
      window.removeEventListener('offline', disconnected);
    };
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timeout = window.setTimeout(() => setToast(''), 4000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function navigate(next: Page) {
    window.location.hash = next;
    setPage(next);
  }
  function drillCase(id: number) {
    setEditingId(null);
    updatePractice((previous) => ({
      ...previous,
      practiceMode: 'free',
      drillCaseId: id,
      settings: { ...previous.settings, timerEnabled: true },
    }));
    navigate('practice');
  }
  function openEditor(id: number, history = false) {
    setFocusExecution(history);
    setEditingId(id);
  }

  return (
    <CubeColorContext.Provider value={data.settings.lastLayerColor}>
      <div className="app-shell">
        <a
          href="#main-content"
          className="skip-link solve-focus-fade"
          onClick={(event) => {
            event.preventDefault();
            document.getElementById('main-content')?.focus();
          }}
        >
          Skip to content
        </a>
        <aside className="sidebar solve-focus-fade">
          <a href="#practice" className="brand" aria-label="Caselook home">
            <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" />
            <span>
              caselook<span className="brand-period">.</span>
            </span>
          </a>
          <div className="sidebar-section-label">A LITTLE EVERY DAY</div>
          <nav aria-label="Main navigation">
            {navigation.map(({ id, label, icon: Icon }) => (
              <a
                key={id}
                href={`#${id}`}
                className={`nav-link ${page === id ? 'nav-link--active' : ''}`}
                aria-current={page === id ? 'page' : undefined}
              >
                <Icon size={19} strokeWidth={1.7} />
                {label}
                {id === 'cases' && <span className="nav-count">{set.cases.length}</span>}
              </a>
            ))}
          </nav>
          <div className="sidebar-progress">
            <div className="sidebar-progress-heading">
              <span>Your {set.name} practice set</span>
              <strong>
                {selectedCount}
                <span>/{set.cases.length}</span>
              </strong>
            </div>
            <div className="progress-track">
              <span
                className="progress-known"
                style={{ width: `${(selectedCount / set.cases.length) * 100}%` }}
              />
            </div>
            <p>
              <span className="status-dot status-dot--known" />
              {selectedCount} selected for practice
            </p>
          </div>
          <div className="sidebar-bottom">
            <div className="sidebar-mantra">
              <span className="mantra-mark">↳</span>
              <p>
                Less remembering.
                <br />
                <strong>More knowing.</strong>
              </p>
            </div>
            <div className="sidebar-local">
              <ShieldCheck size={14} />
              <span>Saved on this device</span>
              <span className="tiny-dot" />
            </div>
          </div>
        </aside>
        <div className="workspace">
          <header className="topbar solve-focus-fade">
            <button
              className="puzzle-switcher"
              aria-label="Configure puzzle and practice"
              aria-haspopup="dialog"
              aria-expanded={setupOpen}
              onClick={() => setSetupOpen(true)}
            >
              <span className="puzzle-switcher-icon">
                <Box size={25} strokeWidth={1.5} />
              </span>
              <span>
                <strong>{puzzle.name}</strong>
                <small>
                  {method.name} · {set.name}
                </small>
              </span>
              <ChevronDown size={15} />
            </button>
            <div className="topbar-right">
              <span className={`connection-state ${!online ? 'connection-state--offline' : ''}`}>
                {online ? <Wifi size={14} /> : <WifiOff size={14} />}
                <span>{online ? 'All on your device' : 'You’re offline'}</span>
              </span>
              {pwa.canInstall && (
                <button
                  className="button button--small button--subtle install-top"
                  onClick={() => void pwa.install()}
                >
                  <Download size={14} />
                  Install
                </button>
              )}
              <button
                className="icon-button mobile-settings"
                aria-label="Open settings"
                onClick={() => navigate('settings')}
              >
                <Settings2 size={19} />
              </button>
            </div>
          </header>
          <main id="main-content" className={`main-content main-content--${page}`} tabIndex={-1}>
            {storageError && (
              <div className="warning-banner solve-focus-fade" role="alert">
                {storageError}
              </div>
            )}
            {pwa.needRefresh && page !== 'settings' && (
              <div className="update-banner solve-focus-fade">
                <span>A fresh version is ready whenever you are.</span>
                <button className="text-button" onClick={() => void pwa.updateServiceWorker(true)}>
                  Update app <ArrowRight size={14} />
                </button>
              </div>
            )}
            {page !== 'practice' && (
              <button className="back-link text-button" onClick={() => navigate('practice')}>
                <ArrowLeft size={14} />
                Back to practice
              </button>
            )}
            {page === 'practice' && (
              <PracticeModes
                key={set.id}
                set={set}
                data={practiceData}
                update={updatePractice}
                onCases={() => navigate('cases')}
                onEdit={(id) => openEditor(id)}
                onHistory={(id) => openEditor(id, true)}
                notify={notify}
              />
            )}
            {page === 'cases' && (
              <CaseLibrary
                key={set.id}
                set={set}
                data={practiceData}
                update={updatePractice}
                onEdit={(id) => openEditor(id)}
                onHistory={(id) => openEditor(id, true)}
                onPractice={() => navigate('practice')}
                onDrill={drillCase}
              />
            )}
            {page === 'settings' && (
              <Settings data={data} update={update} pwa={pwa} notify={notify} />
            )}
            <footer className="page-footer solve-focus-fade">
              <span>One case at a time.</span>
              <span>
                <BookOpen size={12} />
                {puzzle.name} · {method.name} · {set.name} · {set.cases.length} cases
              </span>
            </footer>
          </main>
        </div>
        <nav className="mobile-nav solve-focus-fade" aria-label="Mobile navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={`#${id}`}
              className={
                page === id ? 'mobile-nav-link mobile-nav-link--active' : 'mobile-nav-link'
              }
              aria-current={page === id ? 'page' : undefined}
            >
              <Icon size={20} strokeWidth={1.7} />
              <span>{label === 'Case library' ? 'Cases' : label}</span>
            </a>
          ))}
        </nav>
        {setupOpen && (
          <Modal
            title="Practice setup"
            onClose={() => setSetupOpen(false)}
            wide
            className="modal--setup"
            footer={
              <button className="button button--primary" onClick={() => setSetupOpen(false)}>
                Done
              </button>
            }
          >
            <TrainingPath
              set={set}
              onChange={(id) => {
                setEditingId(null);
                update((previous) => ({ ...previous, activeSetId: id }));
              }}
            />
            <p className="modal-copy">
              {selectedCount} {set.name} cases in your practice set. Pick a puzzle, method and step
              here, then choose the cases you want to drill.
            </p>
            <label className="editor-selection">
              <input
                type="checkbox"
                checked={data.settings.timerEnabled}
                onChange={(event) =>
                  update((previous) => ({
                    ...previous,
                    settings: { ...previous.settings, timerEnabled: event.target.checked },
                  }))
                }
              />
              <span>Practice timer · hold to start</span>
            </label>
            <div className="setup-sheet-actions">
              <button
                className="button button--subtle"
                onClick={() => {
                  setSetupOpen(false);
                  navigate('cases');
                }}
              >
                <Grid2X2 size={16} />
                Choose cases
              </button>
              <button
                className="text-button"
                onClick={() => {
                  setSetupOpen(false);
                  navigate('settings');
                }}
              >
                More settings
              </button>
            </div>
          </Modal>
        )}
        {editingId !== null && (
          <AlgorithmEditor
            key={`${set.id}/${editingId}`}
            set={set}
            definition={findCase(set, editingId)}
            progress={practiceData.cases[editingId]}
            diagram={getCaseDiagram(set, editingId)}
            onSave={(progress) =>
              updatePractice((previous) => ({
                ...previous,
                cases: { ...previous.cases, [editingId]: progress },
              }))
            }
            onClose={() => setEditingId(null)}
            execution={practiceData.execution[editingId]}
            onExecutionChange={(change) =>
              updatePractice((previous) => ({
                ...previous,
                execution: {
                  ...previous.execution,
                  [editingId]: change(previous.execution[editingId]),
                },
              }))
            }
            onDrill={() => drillCase(editingId)}
            focusExecution={focusExecution}
          />
        )}
        {toast && (
          <div className="toast solve-focus-fade" role="status">
            <Check size={16} />
            <span>{toast}</span>
            <button
              className="icon-button"
              onClick={() => setToast('')}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </CubeColorContext.Provider>
  );
}
