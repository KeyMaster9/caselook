import { describe, expect, it } from 'vitest';
import { cubeColors, cubeOrientation, isCubeColor } from '../../src/lib/colors';
import { getAlgorithmSet } from '../../src/training/catalog';
import { getCaseDiagram } from '../../src/training/diagrams';

describe('last-layer colour schemes', () => {
  it('uses a physically valid top/front/right/bottom orientation for all six colours', () => {
    const expected = {
      blue: ['white', 'red', 'green'],
      green: ['white', 'orange', 'blue'],
      white: ['green', 'red', 'yellow'],
      yellow: ['green', 'orange', 'white'],
      red: ['white', 'green', 'orange'],
      orange: ['white', 'blue', 'red'],
    };
    for (const color of cubeColors) {
      const scheme = cubeOrientation(color);
      expect([scheme.front, scheme.right, scheme.down]).toEqual(expected[color]);
      expect(
        new Set([scheme.up, scheme.front, scheme.right, scheme.back, scheme.left, scheme.down])
          .size,
      ).toBe(6);
      expect(scheme.mapping.muted).toBe('muted');
      expect(scheme.mapping.yellow).toBe(color);
    }
  });

  it('preserves every PLL pattern while rotating all side colours, including white', () => {
    const set = getAlgorithmSet('333-cfop-pll');
    for (const color of cubeColors) {
      const scheme = cubeOrientation(color);
      for (const definition of set.cases) {
        const source = getCaseDiagram(set, definition.id).stickers;
        const mapped = source.map((sticker) => scheme.mapping[sticker]);
        expect(mapped.slice(0, 9)).toEqual(Array(9).fill(color));
        for (const side of [scheme.front, scheme.right, scheme.back, scheme.left]) {
          expect(mapped.slice(9).filter((sticker) => sticker === side)).toHaveLength(3);
        }
        expect(mapped).not.toContain(scheme.down);
      }
    }
  });

  it('accepts only the six cube colours', () => {
    for (const color of cubeColors) expect(isCubeColor(color)).toBe(true);
    expect(isCubeColor('purple')).toBe(false);
    expect(isCubeColor('muted')).toBe(false);
    expect(isCubeColor(null)).toBe(false);
  });
});
