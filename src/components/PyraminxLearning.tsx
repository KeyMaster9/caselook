import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause, RotateCcw } from 'lucide-react';
import type { KPattern } from 'cubing/kpuzzle';
import {
  getPyraminxModel,
  pyraminxExample,
  pyraminxFrame,
  pyraminxGrip,
  type PyraminxModel,
} from '../lib/pyraminx';
import {
  pyraminxCases,
  pyraminxColours,
  pyraminxGroups,
  pyraminxSteps,
  pyraminxVCases,
  type PyraminxState,
} from '../training/pyraminx';

const starter = pyraminxCases.filter((item) => item.group === 'beginner');

export default function PyraminxLearning({
  state,
  library,
  paused,
  onChange,
  onLibrary,
}: {
  state: PyraminxState;
  library: boolean;
  paused: boolean;
  onChange(change: (previous: PyraminxState) => PyraminxState): void;
  onLibrary(open: boolean): void;
}) {
  const [model, setModel] = useState<PyraminxModel>();
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [right, setRight] = useState(true);
  const [repeat, setRepeat] = useState(0);
  const [notation, setNotation] = useState(false);
  const isV = state.step === 'v';
  const items = state.step === 'five' ? starter : pyraminxCases;
  const item = isV
    ? pyraminxVCases[right ? 0 : 1]
    : (items.find((item) => item.id === state.caseId) ?? items[0]);
  const reference = useMemo(
    () => model && pyraminxGrip(model, state.colour),
    [model, state.colour],
  );
  const example = useMemo(
    () => reference && pyraminxExample(reference, item.algorithm),
    [reference, item.algorithm],
  );

  useEffect(() => {
    let live = true;
    void getPyraminxModel().then(
      (loaded) => {
        if (live) setModel(loaded);
      },
      () => {
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  function pick(caseId: string) {
    onChange((saved) => ({ ...saved, caseId, step: saved.step === 'v' ? 'full' : saved.step }));
    if (library) onLibrary(false);
  }

  return (
    <section className="pyram-learning" aria-labelledby="pyram-heading">
      <header className="fto-title">
        <div>
          <span className="eyebrow">PYRAMINX · LAST FOUR EDGES</span>
          <h1 id="pyram-heading">
            {library
              ? 'Pyraminx case library'
              : pyraminxSteps.find((step) => step.id === state.step)?.name}
          </h1>
        </div>
        <button
          className="button button--small button--subtle"
          aria-expanded={notation}
          onClick={() => setNotation(!notation)}
        >
          Notation
        </button>
      </header>
      {notation && (
        <p className="pyram-note">
          <b>U</b> is the top vertex, <b>L</b> and <b>R</b> the front-left and front-right. Turn the
          whole layer around that vertex 120° clockwise when looking straight at the tip. A prime
          means anticlockwise. Lowercase would turn just the little tip.
        </p>
      )}
      <div className="pyram-toolbar">
        <label>
          Section{' '}
          <select
            aria-label="Section"
            value={state.step}
            onChange={(event) => {
              const step = pyraminxSteps.find((step) => step.id === event.target.value)!.id;
              onChange((saved) => ({ ...saved, step }));
              if (step === 'v' && library) onLibrary(false);
            }}
          >
            {pyraminxSteps.map((step) => (
              <option key={step.id} value={step.id}>
                {step.id === 'five' ? 'Beginner · 5 cases' : step.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          V colour{' '}
          <select
            aria-label="V colour"
            value={state.colour}
            onChange={(event) => {
              const colour = pyraminxColours.find((colour) => colour === event.target.value)!;
              onChange((saved) => ({ ...saved, colour }));
            }}
          >
            {pyraminxColours.map((colour) => (
              <option key={colour} value={colour}>
                {colour[0].toUpperCase() + colour.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {isV ? (
        <ol className="pyram-v-guide">
          <li>
            Match the small tips to the pieces below them. Turn each big bottom vertex until its{' '}
            <b>{state.colour}</b> centre sticker points down.
          </li>
          <li>
            Find a {state.colour} edge. Its other colour tells you which bottom slot it belongs in.
            Regrip so that slot faces you, then bring the {state.colour} sticker to the front with
            U.
          </li>
          <li>
            Insert from the side shown below. If an edge is trapped in a wrong bottom slot, hold
            that slot at the front and use an insertion to bring it upstairs first.
          </li>
          <li>
            Place two edges for a <b>V</b>. Place the third only if you’re using the five beginner
            finishes. Line up the top centre before recognising your finish.
          </li>
        </ol>
      ) : (
        <p className="pyram-note">
          {state.step === 'five'
            ? 'Finish all three bottom edges first. The five cases solve only the top edges.'
            : 'Hold the V on the bottom and the open edge slot at the front. Match the diagram before revealing the moves.'}{' '}
          The small swatch shows the underside of the front-bottom edge.
        </p>
      )}
      {!model || !reference || !example ? (
        failed ? (
          <p role="alert">
            Could not load the Pyraminx.{' '}
            <button
              className="text-button"
              onClick={() => {
                setFailed(false);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </button>
          </p>
        ) : (
          <p role="status">Loading the Pyraminx…</p>
        )
      ) : library ? (
        <div className="pyram-library">
          {Object.entries(pyraminxGroups).map(([group, title]) => {
            const groupItems = items.filter((item) => item.group === group);
            if (!groupItems.length) return null;
            return (
              <section key={group}>
                <h2>{title}</h2>
                <ul className="fto-shape-grid">
                  {groupItems.map((entry) => (
                    <li key={entry.id}>
                      <button
                        type="button"
                        className="button button--subtle fto-shape"
                        onClick={() => pick(entry.id)}
                      >
                        <PyraminxDiagram
                          model={model}
                          pattern={pyraminxExample(reference, entry.algorithm).pattern}
                        />
                        <span>
                          {entry.name}
                          {state.known.includes(entry.id) ? ' · learnt' : ''}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <>
          {isV ? (
            <div className="fto-options" role="group" aria-label="V insertion examples">
              <button
                className="button button--subtle"
                aria-pressed={right}
                onClick={() => setRight(true)}
              >
                Insert from the right
              </button>
              <button
                className="button button--subtle"
                aria-pressed={!right}
                onClick={() => setRight(false)}
              >
                Insert from the left
              </button>
            </div>
          ) : (
            <div className="pyram-toolbar">
              <label>
                Case{' '}
                <select
                  aria-label="Case"
                  value={item.id}
                  onChange={(event) => pick(event.target.value)}
                >
                  {items.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              </label>
              <button className="button button--subtle" onClick={() => onLibrary(true)}>
                Browse diagrams
              </button>
            </div>
          )}
          <PyraminxPlayer
            key={`${state.step}/${state.colour}/${item.id}/${repeat}`}
            model={model}
            reference={reference}
            example={example}
            paused={paused}
            tip={item.tip}
            teaching={isV}
          />
          {!isV && (
            <div className="pyram-drill">
              <label className="editor-selection">
                <input
                  type="checkbox"
                  checked={state.known.includes(item.id)}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    onChange((saved) => ({
                      ...saved,
                      known: checked
                        ? [...saved.known, item.id]
                        : saved.known.filter((id) => id !== item.id),
                    }));
                  }}
                />{' '}
                Mark as learnt
              </label>
              <button className="button button--subtle" onClick={() => setRepeat((n) => n + 1)}>
                Again
              </button>
              <button
                className="button button--primary"
                onClick={() => {
                  const next = items[Math.floor(Math.random() * items.length)].id;
                  if (next === item.id) setRepeat((n) => n + 1);
                  else pick(next);
                }}
              >
                Random case
              </button>
            </div>
          )}
        </>
      )}
      <p className="pyram-credit">
        Algorithms:{' '}
        <a href="https://cubology.app/pyraminx/l4e/l4e/" target="_blank" rel="noreferrer">
          Cubology
        </a>{' '}
        and{' '}
        <a href="https://speedcubedb.com/a/Pyraminx/L4E" target="_blank" rel="noreferrer">
          SpeedCubeDB
        </a>
        . Diagrams and setups run on your device.
      </p>
    </section>
  );
}

function PyraminxPlayer({
  model,
  reference,
  example,
  paused,
  tip,
  teaching,
}: {
  model: PyraminxModel;
  reference: KPattern;
  example: ReturnType<typeof pyraminxExample>;
  paused: boolean;
  tip?: string;
  teaching: boolean;
}) {
  const [mode, setMode] = useState<'recognise' | 'solve' | 'setup'>(
    teaching ? 'solve' : 'recognise',
  );
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [bottom, setBottom] = useState(false);
  const moves = mode === 'setup' ? example.setup : example.moves;
  const step = Math.min(moves.length, Math.floor(position));
  const finished = step === moves.length;
  const pattern = useMemo(
    () => (mode === 'setup' ? reference : example.pattern).applyAlg(moves.slice(0, step).join(' ')),
    [mode, reference, example, moves, step],
  );
  useEffect(() => {
    if (paused || finished) setPlaying(false);
  }, [paused, finished]);
  useEffect(() => {
    if (!playing || paused || finished) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last: number | undefined;
    let elapsed = 0;
    let id: number;
    const tick = (now: number) => {
      const delta = Math.min(now - (last ?? now), 50);
      last = now;
      elapsed += delta;
      if (!reduced || elapsed >= 650) {
        setPosition((pos) =>
          Math.min(moves.length, reduced ? Math.floor(pos) + 1 : pos + delta / 650),
        );
        elapsed = 0;
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, paused, finished, moves.length]);

  function seek(value: number) {
    setPlaying(false);
    setPosition(value);
  }
  function switchMode(value: typeof mode) {
    seek(0);
    setMode(value);
  }

  return (
    <div className="pyram-player" data-testid="pyram-player" data-step={step}>
      <div className="fto-view-switch" role="group" aria-label="Pyraminx view">
        <button
          className="button button--small button--subtle"
          aria-pressed={!bottom}
          onClick={() => setBottom(false)}
        >
          Top view
        </button>
        <button
          className="button button--small button--subtle"
          aria-pressed={bottom}
          onClick={() => setBottom(true)}
        >
          Bottom view
        </button>
      </div>
      <PyraminxDiagram
        model={model}
        pattern={pattern}
        move={moves[step]}
        progress={position - step}
        bottom={bottom}
        labelled
      />
      {mode !== 'recognise' && (
        <>
          <div className="fto-playback" role="group" aria-label="Playback">
            <button className="icon-button" aria-label="Reset animation" onClick={() => seek(0)}>
              <RotateCcw size={16} />
            </button>
            <button
              className="icon-button"
              aria-label="Previous move"
              disabled={!position}
              onClick={() => seek(Math.max(0, Math.ceil(position) - 1))}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              className="button button--primary button--small"
              disabled={paused}
              onClick={() => {
                if (finished) setPosition(0);
                setPlaying(!playing);
              }}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? 'Pause' : finished ? 'Replay' : 'Play'}
            </button>
            <button
              className="icon-button"
              aria-label="Next move"
              disabled={finished}
              onClick={() => seek(step + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div
            className="pyram-moves"
            aria-label={mode === 'setup' ? 'Setup moves' : 'Solution moves'}
          >
            {moves.map((move, i) => (
              <button
                key={i}
                className="fto-move"
                aria-current={step === i ? 'step' : undefined}
                aria-label={`Before move ${i + 1}: ${move}`}
                onClick={() => seek(i)}
              >
                {move}
              </button>
            ))}
          </div>
          {finished && (
            <p role="status">
              {mode === 'setup'
                ? 'Case ready. Try it on your Pyraminx.'
                : teaching
                  ? 'Edge inserted. Check its colour on both sides.'
                  : 'Solved. Check the top centre and all three sides.'}
            </p>
          )}
        </>
      )}
      <div className="fto-options">
        <button
          className="button button--small button--subtle"
          onClick={() => switchMode(mode === 'solve' && !teaching ? 'recognise' : 'solve')}
        >
          {mode === 'solve' ? (teaching ? 'Reset insertion' : 'Hide solution') : 'Show solution'}
        </button>
        <button
          className="button button--small button--subtle"
          onClick={() =>
            switchMode(mode === 'setup' ? (teaching ? 'solve' : 'recognise') : 'setup')
          }
        >
          {mode === 'setup' ? 'Back to case' : 'Setup from solved'}
        </button>
      </div>
      {mode === 'setup' && (
        <p className="pyram-note">
          Start fully solved, with the selected V colour down and the side colours matching the
          diagram.
        </p>
      )}
      {tip && mode === 'solve' && <p className="pyram-note">{tip}</p>}
    </div>
  );
}

function PyraminxDiagram({
  model,
  pattern,
  move,
  progress = 0,
  bottom = false,
  labelled = false,
}: {
  model: PyraminxModel;
  pattern: KPattern;
  move?: string;
  progress?: number;
  bottom?: boolean;
  labelled?: boolean;
}) {
  const frame = pyraminxFrame(model, pattern, move, progress);
  const sign = bottom ? -1 : 1;
  const patches = frame
    .filter((sticker) => sign * sticker.normal[1] > 0.001)
    .sort((a, b) => sign * (a.depth - b.depth));
  const underside = frame.find(
    ({ slot }) => slot.face === 1 && slot.orbit === 'EDGES' && slot.ord === 2,
  )?.source.color;
  return (
    <svg
      className="pyram-diagram"
      viewBox="-8 -8 246 232"
      role={labelled ? 'img' : undefined}
      aria-hidden={!labelled || undefined}
      aria-label={labelled ? `${bottom ? 'Bottom' : 'Top'} view of the Pyraminx` : undefined}
    >
      {patches.map(({ slot, source, points }) => (
        <polygon
          className="fto-sticker"
          key={`${slot.orbit}-${slot.ord}-${slot.ori}`}
          fill={source.color}
          points={points.map(([x, , z]) => `${115 + sign * x * 66},${129 + z * 66}`).join(' ')}
        />
      ))}
      {!bottom && !progress && (
        <rect
          className="fto-sticker"
          x="98"
          y="199"
          width="34"
          height="11"
          rx="3"
          fill={underside}
        />
      )}
    </svg>
  );
}
