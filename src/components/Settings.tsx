import { useRef, useState, type ReactNode } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  Download,
  ExternalLink,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  WifiOff,
  Palette,
  SunMoon,
} from 'lucide-react';
import { algorithmSets, getAlgorithmSet } from '../training/catalog';
import { getCaseDiagram } from '../training/diagrams';
import { cubeColors, colorName, isCubeColor } from '../lib/colors';
import { isThemePreference } from '../lib/theme';
import useCubeColors from '../hooks/useCubeColors';
import CaseDiagram from './CaseDiagram';
import { getTrainer } from '../training/engines';
import {
  createDefaultData,
  getTotalSelected,
  parseData,
  type AppData,
  type Settings as PracticeSettings,
} from '../lib/state';
import type usePwa from '../hooks/usePwa';
import Modal from './Modal';

interface ToggleProps {
  title: string;
  description: string;
  checked: boolean;
  onChange(checked: boolean): void;
}

function Toggle({ title, description, checked, onChange }: ToggleProps) {
  return (
    <label className="setting-row">
      <div>
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
      <span className="switch">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="switch-track" />
      </span>
    </label>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="settings-section">
      <h2>
        {icon}
        {title}
      </h2>
      <div className="settings-panel">{children}</div>
    </section>
  );
}

interface SettingsProps {
  data: AppData;
  update(change: (previous: AppData) => AppData): void;
  pwa: ReturnType<typeof usePwa>;
  notify(message: string): void;
}

export default function Settings({ data, update, pwa, notify }: SettingsProps) {
  const orientation = useCubeColors();
  const fileRef = useRef<HTMLInputElement>(null);
  const [installHelp, setInstallHelp] = useState(false);
  const [reset, setReset] = useState(false);
  const [imported, setImported] = useState<AppData | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importError, setImportError] = useState('');

  function setting<Key extends keyof PracticeSettings>(key: Key, value: PracticeSettings[Key]) {
    update((previous) => ({ ...previous, settings: { ...previous.settings, [key]: value } }));
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `caselook-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Your backup is ready to download.');
  }

  async function importData(file: File) {
    setImportError('');
    setImportBusy(true);
    try {
      if (file.size > 8 * 1024 * 1024) {
        throw new Error('That file is too large. Choose a Caselook JSON backup under 8 MB.');
      }
      const next = parseData(await file.text());
      for (const set of algorithmSets) {
        for (const definition of set.cases) {
          const saved = next.sets[set.id].cases[definition.id];
          saved.algorithm = await getTrainer(set).validateAlgorithm(definition, saved.algorithm);
        }
        const accuracy = next.sets[set.id].accuracy;
        for (const session of [
          ...accuracy.history,
          ...(accuracy.session ? [accuracy.session] : []),
        ]) {
          for (const id of session.caseIds) {
            session.algorithms[id] = await getTrainer(set).validateAlgorithm(
              set.cases.find((definition) => definition.id === id)!,
              session.algorithms[id],
            );
          }
        }
        for (const definition of set.cases) {
          const checked = new Map<string, string>();
          for (const time of next.sets[set.id].execution[definition.id].times) {
            if (!checked.has(time.algorithm))
              checked.set(
                time.algorithm,
                await getTrainer(set).validateAlgorithm(definition, time.algorithm),
              );
            time.algorithm = checked.get(time.algorithm)!;
          }
        }
      }
      setImported(next);
    } catch (failure) {
      setImportError(failure instanceof Error ? failure.message : 'That backup could not be read.');
    } finally {
      setImportBusy(false);
      if (fileRef.current) {
        fileRef.current.value = '';
      }
    }
  }

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="tiny-dot" /> KEEP IT YOURS
          </div>
          <h1>
            Your kind of practice<span>.</span>
          </h1>
          <p>A few thoughtful settings. Nothing you don’t need.</p>
        </div>
      </section>
      <div className="settings-layout">
        <div className="settings-main">
          <Section title="Appearance" icon={<SunMoon size={19} />}>
            <div className="setting-row setting-row--stack">
              <div>
                <strong>App theme</strong>
                <p>
                  Neutral greys in light or dark mode. This is separate from your cube’s last-layer
                  colour.
                </p>
              </div>
              <select
                aria-label="App theme"
                value={data.settings.theme}
                onChange={(event) => {
                  if (isThemePreference(event.target.value)) setting('theme', event.target.value);
                }}
              >
                <option value="system">Use device setting</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
          </Section>
          <Section title="Cube colours" icon={<Palette size={19} />}>
            <div className="setting-row setting-row--stack">
              <div>
                <strong>Last-layer colour</strong>
                <p>
                  Match the face you recognise on your cube. Blue is the default for green-cross
                  solving.
                </p>
              </div>
              <fieldset className="cube-color-options">
                <legend className="sr-only">Last-layer colour</legend>
                {cubeColors.map((color) => (
                  <label className="cube-color-choice" key={color}>
                    <input
                      type="radio"
                      name="last-layer-color"
                      value={color}
                      checked={data.settings.lastLayerColor === color}
                      onChange={(event) => {
                        if (isCubeColor(event.target.value))
                          setting('lastLayerColor', event.target.value);
                      }}
                    />
                    <span>
                      <i style={{ background: `var(--cube-${color})` }} />
                      {colorName(color)}
                      {data.settings.lastLayerColor === color && (
                        <Check size={14} aria-hidden="true" />
                      )}
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="cube-color-preview">
                <CaseDiagram
                  diagram={getCaseDiagram(getAlgorithmSet('333-cfop-oll'), 33)}
                  label="Last-layer colour preview"
                />
                <div>
                  <strong>
                    {colorName(orientation.up)} on top · {colorName(orientation.front)} in front
                  </strong>
                  <p>
                    {colorName(orientation.down)} cross on the bottom. PLL side colours rotate with
                    the chosen scheme—not just the top stickers.
                  </p>
                </div>
              </div>
            </div>
          </Section>
          <Section title="Practice" icon={<SlidersHorizontal size={19} />}>
            <Toggle
              title="Hide case name until reveal"
              description="Keep the case number and name hidden until you show the algorithm. The cube diagram has its own independent Show cube control."
              checked={data.settings.hideCaseUntilReveal}
              onChange={(value) => setting('hideCaseUntilReveal', value)}
            />
            <Toggle
              title="Practice timer"
              description="Optional: hold the timer or Space until ready, then release to start. Tap or press Space to stop. Press N for the next case."
              checked={data.settings.timerEnabled}
              onChange={(value) => setting('timerEnabled', value)}
            />
            <Toggle
              title="Randomise the U-layer angle"
              description="Recognise cases from different angles, not just the picture you memorised."
              checked={data.settings.randomAuf}
              onChange={(value) => setting('randomAuf', value)}
            />
            <Toggle
              title="Show cube automatically"
              description="Start each case with its cube diagram visible. You can hide or show it on the practice screen without revealing the algorithm."
              checked={data.settings.showCubeByDefault}
              onChange={(value) => setting('showCubeByDefault', value)}
            />
            <div className="setting-row setting-row--stack">
              <div>
                <strong>Scramble style</strong>
                <p>Both options run entirely on your device.</p>
              </div>
              <select
                aria-label="Scramble style"
                value={data.settings.scrambleStyle}
                onChange={(event) => {
                  if (event.target.value === 'quick' || event.target.value === 'random-state') {
                    setting('scrambleStyle', event.target.value);
                  }
                }}
              >
                <option value="random-state">Random-state · varied setups</option>
                <option value="quick">Quick setup · inverse algorithm</option>
              </select>
              <p className="field-help">
                Random-state produces face-turn scrambles. OLL varies the last-layer permutation;
                PLL keeps the selected permutation and varies its U-layer alignment. Quick setups
                use the inverse of your preferred algorithm. The first solve may take a moment.
              </p>
            </div>
          </Section>
          <Section title="Your phone. Your app." icon={<Smartphone size={19} />}>
            <div className="setting-row">
              <div>
                <strong>{pwa.installed ? 'Caselook is installed' : 'Install Caselook'}</strong>
                <p>Open it from your home screen, without the browser furniture.</p>
              </div>
              <button
                className="button button--small button--subtle"
                onClick={() => {
                  if (pwa.canInstall) {
                    void pwa.install();
                  } else {
                    setInstallHelp(true);
                  }
                }}
              >
                <Download size={15} />
                {pwa.installed ? 'Install help' : 'Install app'}
              </button>
            </div>
            <div className="setting-row">
              <div>
                <strong>
                  {pwa.offlineReady ? 'Ready for offline practice' : 'Offline practice'}
                </strong>
                <p>
                  {import.meta.env.DEV
                    ? 'Offline caching is enabled in the production build, not this development server.'
                    : pwa.registrationError
                      ? 'Offline setup could not complete. Use HTTPS and reload while online.'
                      : 'The app, fonts and scrambler are saved locally after the first online visit.'}
                </p>
              </div>
              <WifiOff size={19} className="muted" />
            </div>
            {pwa.needRefresh && (
              <div className="setting-row">
                <div>
                  <strong>A new version is ready</strong>
                  <p>Reload when you’re ready. Your saved cases stay on this device.</p>
                </div>
                <button
                  className="button button--small button--subtle"
                  onClick={() => void pwa.updateServiceWorker(true)}
                >
                  <RefreshCw size={15} />
                  Update
                </button>
              </div>
            )}
          </Section>
          <Section title="Progress & backups" icon={<HardDrive size={19} />}>
            <div className="setting-row setting-row--stack">
              <div>
                <strong>Take your practice set with you</strong>
                <p>
                  Your statuses, preferred algorithms, beginner learning place and settings live in
                  this browser. Export them before changing devices or clearing browser data.
                </p>
              </div>
              <div className="button-row">
                <button className="button button--subtle" onClick={exportData}>
                  <ArrowDownToLine size={16} />
                  Export backup
                </button>
                <button
                  className="button button--subtle"
                  disabled={importBusy}
                  onClick={() => fileRef.current?.click()}
                >
                  <ArrowUpFromLine size={16} />
                  {importBusy ? 'Checking backup…' : 'Import backup'}
                </button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="sr-only"
                aria-label="Import a Caselook backup"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void importData(file);
                  }
                }}
              />
              {importError && (
                <p className="form-error" role="alert">
                  {importError}
                </p>
              )}
            </div>
            <div className="setting-row">
              <div>
                <strong>Start fresh</strong>
                <p>Reset every set’s statuses and algorithms, and the shared practice settings.</p>
              </div>
              <button className="text-button text-button--danger" onClick={() => setReset(true)}>
                <Trash2 size={15} />
                Reset
              </button>
            </div>
          </Section>
        </div>
        <aside className="settings-aside">
          <div className="privacy-note">
            <ShieldCheck size={25} />
            <h3>Just you and your cube.</h3>
            <p>
              No accounts. No tracking. No backend. Your progress stays on this device, and your
              scrambles are generated here too.
            </p>
            <span className="privacy-rule" />
            <p>Made for repetition, not a leaderboard.</p>
          </div>
          <div className="about-note">
            <span className="eyebrow">CASELOOK · V0.2</span>
            <p>
              Standard OLL numbers and PLL names. Case data adapted from the MIT-licensed SpacedCube
              project; cube maths by cubing.js.
            </p>
            <a href="https://github.com/neoflex/SpacedCube" target="_blank" rel="noreferrer">
              Data source <ExternalLink size={12} />
            </a>
          </div>
        </aside>
      </div>
      {installHelp && (
        <Modal title="A little more app-like." onClose={() => setInstallHelp(false)}>
          <div className="install-illustration">
            <Smartphone size={46} strokeWidth={1.2} />
            <Check size={23} />
          </div>
          <p className="modal-copy">
            <strong>iPhone or iPad:</strong> open Caselook in Safari, tap Share, then “Add to Home
            Screen”.
          </p>
          <p className="modal-copy">
            <strong>Android:</strong> open it in Chrome, tap the menu, then “Install app” or “Add to
            Home screen”.
          </p>
          <p className="modal-copy">
            <strong>Desktop:</strong> use the install icon in your browser’s address bar, if
            available.
          </p>
          <p className="field-help">
            Installation requires HTTPS (or localhost). A GitHub Pages deployment works. Let the
            first online visit finish so the app can save its offline files.
          </p>
          <footer className="modal-footer">
            <button className="button button--primary" onClick={() => setInstallHelp(false)}>
              Got it
            </button>
          </footer>
        </Modal>
      )}
      {reset && (
        <Modal title="Start fresh?" onClose={() => setReset(false)}>
          <p className="modal-copy">
            This replaces saved algorithms and statuses in all sets, plus your settings. Export a
            backup first if you want to keep them.
          </p>
          <footer className="modal-footer">
            <button className="button button--subtle" onClick={() => setReset(false)}>
              Keep my progress
            </button>
            <button
              className="button button--danger"
              onClick={() => {
                update(() => createDefaultData());
                setReset(false);
                notify('Reset to the starting set.');
              }}
            >
              Reset everything
            </button>
          </footer>
        </Modal>
      )}
      {imported && (
        <Modal title="Restore this practice set?" onClose={() => setImported(null)}>
          <p className="modal-copy">
            This backup has{' '}
            <strong>{getTotalSelected(imported)} cases selected for practice</strong> across all
            sets. Restoring it replaces progress on this device.
          </p>
          <footer className="modal-footer">
            <button className="button button--subtle" onClick={() => setImported(null)}>
              Cancel
            </button>
            <button
              className="button button--primary"
              onClick={() => {
                update(() => imported);
                setImported(null);
                notify('Your practice set has been restored.');
              }}
            >
              Restore backup
            </button>
          </footer>
        </Modal>
      )}
    </>
  );
}
