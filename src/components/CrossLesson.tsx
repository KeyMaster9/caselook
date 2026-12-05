import { useState } from 'react';
import { ArrowRight, BookOpen, Box, Copy, Grid2X2, LifeBuoy, Map } from 'lucide-react';
import type { CrossPreferences } from '../training/cross';
import {
  crossTechniqueForCase,
  getCrossTechnique,
  topEdgeRemoval,
  type CrossTechniqueId,
} from '../training/crossTechniques';
import CrossTechniqueSelector from './CrossTechniqueSelector';
import CrossHelper from './CrossHelper';
import type { CrossPlacement } from '../training/crossHelp';
import CubeLessonPlayer from './CubeLessonPlayer';
import CubeNotationModal from './CubeNotationModal';
import Modal from './Modal';

export default function CrossLesson({
  preferences,
  onChange,
  paused = false,
  onNext,
  onOverview,
}: {
  preferences: CrossPreferences;
  onChange(value: CrossPreferences): void;
  paused?: boolean;
  onNext(): void;
  onOverview(): void;
}) {
  const technique = crossTechniqueForCase(preferences.caseId);
  const example = technique.example;
  const [dialog, setDialog] = useState<'notation' | 'cases' | 'physical' | 'helper' | null>(null);
  const [revision, setRevision] = useState(0);
  const [showPreparation, setShowPreparation] = useState(false);
  const [showTopRemoval, setShowTopRemoval] = useState(false);
  const [copyState, setCopyState] = useState('Copy moves');
  // Kept out here so closing the helper and opening it again does not lose the layout.
  const [helperPlacement, setHelperPlacement] = useState<CrossPlacement>({});
  function choose(id: CrossTechniqueId) {
    onChange({ ...preferences, caseId: getCrossTechnique(id).example.id });
    setRevision((value) => value + 1);
    setDialog(null);
  }
  return (
    <section
      className="cross-lesson cross-lesson--single-screen"
      aria-label="Animated cross lesson"
    >
      <header className="cross-lesson-header">
        <h1>First-layer cross</h1>
        <button
          className="button button--subtle"
          aria-label="Choose technique"
          aria-haspopup="dialog"
          onClick={() => setDialog('cases')}
        >
          <Grid2X2 size={15} /> Lessons
        </button>
        <button
          className="button button--subtle"
          aria-label="Help with my piece"
          aria-haspopup="dialog"
          onClick={() => setDialog('helper')}
        >
          <LifeBuoy size={15} /> I&rsquo;m stuck
        </button>
        <button
          className="icon-button"
          aria-label="Cube notation"
          title="Cube notation"
          aria-haspopup="dialog"
          onClick={() => setDialog('notation')}
        >
          <BookOpen size={18} />
        </button>
      </header>
      <CubeLessonPlayer
        key={`${example.id}/${revision}`}
        example={example}
        preferences={preferences}
        teaching={technique}
        suspended={paused || dialog !== null}
      />
      <footer className="cross-lesson-footer">
        <button
          className="text-button"
          onClick={() => {
            setShowPreparation(false);
            setShowTopRemoval(false);
            setCopyState('Copy moves');
            setDialog('physical');
          }}
        >
          <Box size={14} /> Try on cube
        </button>
        <button className="text-button" aria-label="View all seven steps" onClick={onOverview}>
          <Map size={14} /> Steps
        </button>
        <button className="text-button" aria-label="Next step" onClick={onNext}>
          Next lesson <ArrowRight size={14} />
        </button>
      </footer>
      {dialog === 'cases' && (
        <CrossTechniqueSelector
          preferences={preferences}
          onSelect={choose}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'helper' && (
        <CrossHelper
          preferences={preferences}
          placement={helperPlacement}
          onPlacement={setHelperPlacement}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'notation' && (
        <CubeNotationModal preferences={preferences} onClose={() => setDialog(null)} />
      )}
      {dialog === 'physical' && (
        <Modal
          title="Try this case on your cube"
          className="modal--notation"
          onClose={() => setDialog(null)}
          footer={
            <button className="button button--primary" onClick={() => setDialog(null)}>
              Back to lesson
            </button>
          }
        >
          <div className="cross-real-cube-guide">
            <h3>{technique.name}</h3>
            <p>
              <strong>{technique.recognition}</strong> {technique.idea}
            </p>
            <p>
              Start solved, with <strong>{preferences.primary} on top</strong> and{' '}
              <strong>{preferences.front} in front</strong>. Apply these moves once to create this
              exact example:
            </p>
            <div className="cross-setup-notation">
              <code>{example.exampleSetupMoves.join(' ') || 'No moves needed'}</code>
              <button
                className="text-button"
                disabled={!example.moves.length}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(example.exampleSetupMoves.join(' '));
                    setCopyState('Copied');
                  } catch {
                    setCopyState('Select the moves to copy');
                  }
                }}
              >
                <Copy size={14} /> {copyState}
              </button>
            </div>
            <p>
              These moves only <strong>prepare the practice example</strong>. They are not the “Set
              up” stage used to solve an edge.
            </p>
            <button
              className="button button--subtle"
              disabled={!example.moves.length}
              onClick={() => setShowPreparation((value) => !value)}
            >
              {showPreparation ? 'Hide preparation animation' : 'Animate example preparation'}
            </button>
            {showPreparation && (
              <CubeLessonPlayer example={example} preferences={preferences} prepareExample />
            )}
            <h3>Now solve the edge</h3>
            <ol>
              <li>
                <strong>{technique.setupLabel.replace(/^\d+\.\s*/, '')}:</strong>{' '}
                {example.alignmentMoves.length ? (
                  <code>{example.alignmentMoves.join(' ')}</code>
                ) : (
                  'This case is already aligned.'
                )}
              </li>
              <li>
                <strong>{technique.insertLabel.replace(/^\d+\.\s*/, '')}:</strong> place it between
                its matching centres and finish any turns that restore the other cross edges.{' '}
                <code>{example.insertionMoves.join(' ') || 'Already solved'}</code>
              </li>
            </ol>
            <h3>How to line it up</h3>
            <p>
              {technique.id === 'matching'
                ? "Use D, D' or D2 to move the edge underneath the front centre until its side colour matches that centre. Leave the solved top layer alone. Then use F2."
                : technique.id === 'adjacent'
                  ? "Keep the target edge’s side-colour centre in front. Turn only the bottom layer until the edge is at bottom-right with its cross-colour sticker facing right. Then use the full insertion R F' R'."
                  : "Choose a grip that puts the trapped edge at front-right. Keep that grip for R' D' R to take it down and restore the side. Once it is free, turn the whole cube around the vertical axis if needed so its side-colour centre is in front, keeping the cross on top. If its cross-colour sticker faces down, reuse Matching insertion; if it faces sideways, reuse Adjacent insertion. This example leads to the matching insertion."}
            </p>
            {technique.id === 'free' && (
              <>
                <h3>Already on top?</h3>
                <p>
                  Leave a correctly matched edge alone. If it is flipped or in the wrong top slot,
                  turn its side face halfway to take it down, then reuse a matching or adjacent
                  insertion. You do not need another insertion algorithm.
                </p>
                <button
                  className="button button--subtle"
                  onClick={() => setShowTopRemoval((value) => !value)}
                >
                  {showTopRemoval ? 'Hide top-edge example' : 'Watch a flipped top edge'}
                </button>
                {showTopRemoval && (
                  <CubeLessonPlayer
                    example={topEdgeRemoval.example}
                    teaching={topEdgeRemoval}
                    preferences={preferences}
                    testId="cross-top-removal-playback"
                  />
                )}
              </>
            )}
            <p>
              Keep the same grip during a sequence. For the next cross edge, turn the whole cube
              between sequences to put its matching side centre in front. Both stickers must match
              their centres.
            </p>
          </div>
        </Modal>
      )}
    </section>
  );
}
