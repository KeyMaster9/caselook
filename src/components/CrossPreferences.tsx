import {
  adjacentCubeColors,
  colorName,
  cubeColors,
  cubeOrientation,
  type CubeColor,
} from '../lib/colors';
import type { CrossPreferences as Preferences } from '../training/cross';

export default function CrossPreferences({
  value,
  onChange,
  firstLayerOnBottom = false,
}: {
  value: Preferences;
  onChange(value: Preferences): void;
  firstLayerOnBottom?: boolean;
}) {
  const change = (patch: Partial<Preferences>) => onChange({ ...value, ...patch });
  return (
    <details className="cross-options">
      <summary>Lesson colours & speed</summary>
      <div className="cross-preferences">
        <label>
          First-layer colour · {firstLayerOnBottom ? 'underneath' : 'on top'}
          <select
            aria-label="First-layer colour"
            value={value.primary}
            onChange={(event) => {
              const primary = event.target.value as CubeColor;
              change({
                primary,
                front: adjacentCubeColors(primary).includes(value.front)
                  ? value.front
                  : cubeOrientation(primary).front,
              });
            }}
          >
            {cubeColors.map((colour) => (
              <option key={colour} value={colour}>
                {colorName(colour)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Front centre
          <select
            aria-label="First-layer front colour"
            value={value.front}
            onChange={(event) => change({ front: event.target.value as CubeColor })}
          >
            {adjacentCubeColors(value.primary).map((colour) => (
              <option key={colour} value={colour}>
                {colorName(colour)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Animation speed
          <select
            aria-label="Animation speed"
            value={value.speed}
            onChange={(event) => change({ speed: event.target.value as Preferences['speed'] })}
          >
            <option value="slow">Slow</option>
            <option value="normal">Normal</option>
          </select>
        </label>
      </div>
      <label className="cross-full-colours">
        <input
          type="checkbox"
          checked={value.fullColours}
          onChange={(event) => change({ fullColours: event.target.checked })}
        />{' '}
        Show all cube colours{' '}
        <span>
          {firstLayerOnBottom
            ? 'The first layer and middle edges always stay coloured.'
            : 'The four cross edges and their centres always stay coloured.'}
        </span>
      </label>
    </details>
  );
}
