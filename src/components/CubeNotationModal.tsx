import { colorName, cubeOrientation } from '../lib/colors';
import type { CrossPreferences } from '../training/cross';
import Modal from './Modal';

export default function CubeNotationModal({
  preferences,
  onClose,
}: {
  preferences: CrossPreferences;
  onClose(): void;
}) {
  const scheme = cubeOrientation(preferences.primary, preferences.front);
  return (
    <Modal
      title="Cube notation"
      onClose={onClose}
      className="modal--notation"
      footer={
        <button className="button button--primary" onClick={onClose}>
          Back to lesson
        </button>
      }
    >
      <section className="cross-notation-guide" aria-label="Cube notation guide">
        <p>
          Hold {colorName(scheme.up)} on top and {colorName(scheme.front)} in front. The letters
          name faces in this grip, not colours. Keep the same grip during the sequence.
        </p>
        <h3>The six faces</h3>
        <dl>
          <div>
            <dt>U / D</dt>
            <dd>Up (top) / down (bottom).</dd>
          </div>
          <div>
            <dt>F / B</dt>
            <dd>Front / back.</dd>
          </div>
          <div>
            <dt>R / L</dt>
            <dd>Right / left. With this grip, the right centre is {scheme.right}.</dd>
          </div>
        </dl>
        <h3>Which way to turn</h3>
        <dl>
          <div>
            <dt>F</dt>
            <dd>Turn the front face clockwise a quarter turn (90°).</dd>
          </div>
          <div>
            <dt>F′ or F'</dt>
            <dd>The prime mark means anticlockwise: a quarter turn the other way.</dd>
          </div>
          <div>
            <dt>F2</dt>
            <dd>The 2 means a half-turn (180°). Either direction gives the same result.</dd>
          </div>
        </dl>
        <p>
          Clockwise is always judged <strong>looking straight at the face being turned</strong>. For
          D, imagine looking at the bottom of the cube; for B, imagine looking at the back. Do not
          rotate the whole cube to make the move.
        </p>
        <p>
          Read left to right. <code>R U R' U'</code> means right clockwise, top clockwise, right
          anticlockwise, then top anticlockwise. Use the lesson’s next/previous move buttons to see
          one turn at a time.
        </p>
      </section>
    </Modal>
  );
}
