import type { AlgorithmCase } from '../../training/types.ts';
import { ollChoices, withDefault } from './lastLayerChoices.ts';

const definitions: Array<[number, string, string]> = [
  [1, 'Dot', "R U2 (R2 F R F') U2 (R' F R F')"],
  [2, 'Dot', "f (U R U' R') S' (U R U' R') F'"],
  [3, 'Dot', "(R' F2 R2 U2 R') F (R U2 R2 F2 R)"],
  [4, 'Dot', "(R' F2 R2 U2 R') F' (R U2 R2 F2 R)"],
  [5, 'Square', "r' U2' R (U R' U r)"],
  [6, 'Square', "r U2 R' (U' R U' r')"],
  [7, 'Small lightning', "(r U R' U) R U2 r'"],
  [8, 'Small lightning', "R' F' (r U' r') F2 R"],
  [9, 'Fish', "(R U R' U') R' F R2 (U R' U' F')"],
  [10, 'Fish', "R U R' U (R' F R F') R U2 R'"],
  [11, 'Small lightning', "r' (R2 U R' U R U2 R') U M'"],
  [12, 'Small lightning', "r (R2' U' R U' R' U2 R) U' M"],
  [13, 'L shape', "F (U R U' R2) F' R (U R U' R')"],
  [14, 'L shape', "R' F (R U R' F') R (F U' F')"],
  [15, 'L shape', "R' F' R (L' U' L U) R' F R"],
  [16, 'L shape', "r U r' (R U R' U') r U' r'"],
  [17, 'Dot', "(F R' F' R) U S' (R U' R') S"],
  [18, 'Dot', "(r U R' U R U2) (r2 U' R U' R' U2 r)"],
  [19, 'Dot', "S' (R U R') S U' (R' F R F')"],
  [20, 'Dot', "S R' U' R U R U R U' R' S'"],
  [21, 'Cross', "R U2 R' U' R U R' U' R U' R'"],
  [22, 'Cross', "R U2 R2 U' R2 U' R2 U2 R"],
  [23, 'Cross', "R2 D' R U2 R' D R U2 R"],
  [24, 'Cross', "r U R' U' r' F R F'"],
  [25, 'Cross', "F' r U R' U' r' F R"],
  [26, 'Cross', "R U2 R' U' R U' R'"],
  [27, 'Cross', "R U R' U R U2 R'"],
  [28, 'Corners oriented', "(r U R' U') r' R (U R U' R')"],
  [29, 'Awkward', "r2 D' (r U r') D r2 U' (r' U' r)"],
  [30, 'Awkward', "F U (R U2 R' U')2 F'"],
  [31, 'P shape', "R' U' F (U R U' R') F' R"],
  [32, 'P shape', "S (R U R' U') (R' F R f')"],
  [33, 'T shape', "R U R' U' R' F R F'"],
  [34, 'C shape', "f R f' U' r' U' R U M'"],
  [35, 'Fish', "R U2 (R2 F R F') R U2 R'"],
  [36, 'W shape', "(L' U' L U') L' U L U (r U' r' F)"],
  [37, 'Fish', "(F R' F' R) (U R U' R')"],
  [38, 'W shape', "(R U R' U) R U' R' U' (R' F R F')"],
  [39, 'Big lightning', "f' (r U r' U') (r' F r S)"],
  [40, 'Big lightning', "(f R' F' R) (U R U' R') S'"],
  [41, 'Awkward', "(R U R' U R U2 R') (F R U R' U' F')"],
  [42, 'Awkward', "R' U' F2 u' (R U R') D R2 B"],
  [43, 'P shape', "R' (U' F' U F) R"],
  [44, 'P shape', "F (U R U' R') F'"],
  [45, 'T shape', "F R U R' U' F'"],
  [46, 'C shape', "R' U' (R' F R F') U R"],
  [47, 'Hook shape', "(F R' F' R) U2 (R U' R' U) R U2 R'"],
  [48, 'Hook shape', "F (R U R' U')2 F'"],
  [49, 'Hook shape', "r U' (r2' U) (r2 U) r2' U' r"],
  [50, 'Hook shape', "r' U (r2 U') (r2 U') r2 U r'"],
  [51, 'Line shape', "F (U R U' R')2 F'"],
  [52, 'Line shape', "R' (F' U' F U') R U R' U R"],
  [53, 'Hook shape', "r' U' R U' (R' U R U') R' U2 r"],
  [54, 'Hook shape', "r U R' U (R U' R' U) R U2 r'"],
  [55, 'Line shape', "R' F R U R U' (R2 F' R2) U' R' U (R U R')"],
  [56, 'Line shape', "r U r' (U R U' R')2 r U' r'"],
  [57, 'Corners oriented', "(R U R' U') M' (U R U' r')"],
];

const nicknames: Record<number, string> = {
  21: 'H',
  22: 'Pi',
  23: 'Headlights',
  24: 'Chameleon',
  25: 'Bowtie',
  26: 'Anti-Sune',
  27: 'Sune',
};

export const cases: AlgorithmCase[] = definitions.map(([id, group, algorithm]) => ({
  id,
  code: String(id).padStart(2, '0'),
  label: `OLL ${id}`,
  group,
  algorithm,
  variants: withDefault(algorithm, ollChoices[id]),
  name: nicknames[id] ?? group,
}));

export const groups = [...new Set(cases.map((item) => item.group))].sort();
export const starterKnownIds = [21, 22, 23, 24, 25, 26, 27, 33, 45];

export function findCase(id: number): AlgorithmCase {
  const definition = cases.find((item) => item.id === id);
  if (!definition) {
    throw new Error(`Unknown OLL case: ${id}`);
  }
  return definition;
}
