import type { AlgorithmCase } from '../../training/types.ts';
import { pllChoices, withDefault } from './lastLayerChoices.ts';

// Adapted from SpacedCube's MIT-licensed cases-pll.js; see THIRD_PARTY_NOTICES.md.
const definitions: Array<[string, string, string]> = [
  ['Ua', 'Edges only', "R U' R U R U R U' R' U' R2"],
  ['Ub', 'Edges only', "R2 U R U R' U' R' U' R' U R'"],
  ['H', 'Edges only', 'M2 U M2 U2 M2 U M2'],
  ['Z', 'Edges only', "M' U M2 U M2 U M' U2 M2"],
  ['Aa', 'Corners only', "x L2 D2 L' U' L D2 L' U L' x'"],
  ['Ab', 'Corners only', "x' L2 D2 L U L' D2 L U' L x"],
  ['E', 'Corners only', "x' L' U L D' L' U' L D L' U' L D' L' U L D x"],
  ['T', 'Adjacent corner swap', "R U R' U' R' F R2 U' R' U' R U R' F'"],
  ['F', 'Adjacent corner swap', "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R"],
  ['Ja', 'Adjacent corner swap', "L' U' L F L' U' L U L F' L2 U L"],
  ['Jb', 'Adjacent corner swap', "R U R' F' R U R' U' R' F R2 U' R'"],
  ['Ra', 'Adjacent corner swap', "R U' R' U' R U R D R' U' R D' R' U2 R'"],
  ['Rb', 'Adjacent corner swap', "R2 F R U R U' R' F' R U2 R' U2 R"],
  ['Y', 'Diagonal corner swap', "F R U' R' U' R U R' F' R U R' U' R' F R F'"],
  ['V', 'Diagonal corner swap', "R' U R' U' y R' F' R2 U' R' U R' F R F"],
  ['Na', 'Diagonal corner swap', "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'"],
  ['Nb', 'Diagonal corner swap', "R' U R U' R' F' U' F R U R' F R' F' R U' R"],
  ['Ga', 'G perms', "R2 U R' U R' U' R U' R2 U' D R' U R D'"],
  ['Gb', 'G perms', "R' U' R U D' R2 U R' U R U' R U' R2 D"],
  ['Gc', 'G perms', "R2 U' R U' R U R' U R2 U D' R U' R' D"],
  ['Gd', 'G perms', "R U R' U' D R2 U' R U' R' U R' U R2 D'"],
];

// Persisted IDs must not depend on display order; keep these fixed when regrouping the library.
const stableIds: Record<string, number> = {
  Ua: 1,
  Ub: 2,
  H: 3,
  Z: 4,
  Aa: 5,
  Ab: 6,
  E: 7,
  T: 8,
  F: 9,
  Ja: 10,
  Jb: 11,
  Ra: 12,
  Rb: 13,
  Y: 14,
  V: 15,
  Na: 16,
  Nb: 17,
  Ga: 18,
  Gb: 19,
  Gc: 20,
  Gd: 21,
};

export const cases: AlgorithmCase[] = definitions.map(([code, group, algorithm]) => ({
  id: stableIds[code],
  code,
  label: `PLL ${code}`,
  name: `${code} perm`,
  group,
  algorithm,
  variants: withDefault(algorithm, pllChoices[code]),
}));
