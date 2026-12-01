import type { AlgorithmCase } from '../../training/types.ts';

const definitions: Array<[number, string, string]> = [
  [1, 'Dot', "R U2 R2 F R F' U2 R' F R F'"],
  [2, 'Dot', "r U r' U2 r U2 R' U2 R U' r'"],
  [3, 'Dot', "r' R2 U R' U r U2 r' U M'"],
  [4, 'Dot', "M U' r U2 r' U' R U' R' M'"],
  [5, 'Square', "l' U2 L U L' U l"],
  [6, 'Square', "r U2 R' U' R U' r'"],
  [7, 'Small lightning', "r U R' U R U2 r'"],
  [8, 'Small lightning', "l' U' L U' L' U2 l"],
  [9, 'Fish', "R U R' U' R' F R2 U R' U' F'"],
  [10, 'Fish', "R U R' U R' F R F' R U2 R'"],
  [11, 'Small lightning', "r U R' U R' F R F' R U2 r'"],
  [12, 'Small lightning', "M' R' U' R U' R' U2 R U' R r'"],
  [13, 'Knight move', "F U R U' R2 F' R U R U' R'"],
  [14, 'Knight move', "R' F R U R' F' R F U' F'"],
  [15, 'Knight move', "l' U' l L' U' L U l' U l"],
  [16, 'Knight move', "r U r' R U R' U' r U' r'"],
  [17, 'Dot', "F R' F' R2 r' U R U' R' U' M'"],
  [18, 'Dot', "r U R' U R U2 r2 U' R U' R' U2 r"],
  [19, 'Dot', "r' R U R U R' U' M' R' F R F'"],
  [20, 'Dot', "r U R' U' M2 U R U' R' U' M'"],
  [21, 'Cross', "R U2 R' U' R U R' U' R U' R'"],
  [22, 'Cross', "R U2 R2 U' R2 U' R2 U2 R"],
  [23, 'Cross', "R2 D' R U2 R' D R U2 R"],
  [24, 'Cross', "r U R' U' r' F R F'"],
  [25, 'Cross', "F' r U R' U' r' F R"],
  [26, 'Cross', "R U2 R' U' R U' R'"],
  [27, 'Cross', "R U R' U R U2 R'"],
  [28, 'Corners oriented', "r U R' U' r' R U R U' R'"],
  [29, 'Awkward', "R U R' U' R U' R' F' U' F R U R'"],
  [30, 'Awkward', "F R' F R2 U' R' U' R U R' F2"],
  [31, 'P shape', "R' U' F U R U' R' F' R"],
  [32, 'P shape', "L U F' U' L' U L F L'"],
  [33, 'T shape', "R U R' U' R' F R F'"],
  [34, 'C shape', "R U R2 U' R' F R U R U' F'"],
  [35, 'Fish', "R U2 R2 F R F' R U2 R'"],
  [36, 'W shape', "L' U' L U' L' U L U L F' L' F"],
  [37, 'Fish', "F R' F' R U R U' R'"],
  [38, 'W shape', "R U R' U R U' R' U' R' F R F'"],
  [39, 'Big lightning', "L F' L' U' L U F U' L'"],
  [40, 'Big lightning', "R' F R U R' U' F' U R"],
  [41, 'Awkward', "R U R' U R U2 R' F R U R' U' F'"],
  [42, 'Awkward', "R' U' R U' R' U2 R F R U R' U' F'"],
  [43, 'P shape', "F' U' L' U L F"],
  [44, 'P shape', "F U R U' R' F'"],
  [45, 'T shape', "F R U R' U' F'"],
  [46, 'C shape', "R' U' R' F R F' U R"],
  [47, 'Small L', "R' U' R' F R F' R' F R F' U R"],
  [48, 'Small L', "F R U R' U' R U R' U' F'"],
  [49, 'Small L', "r U' r2 U r2 U r2 U' r"],
  [50, 'Small L', "r' U r2 U' r2 U' r2 U r'"],
  [51, 'I shape', "F U R U' R' U R U' R' F'"],
  [52, 'I shape', "R U R' U R U' B U' B' R'"],
  [53, 'Small L', "l' U2 L U L' U' L U L' U l"],
  [54, 'Small L', "r U2 R' U' R U R' U' R U' r'"],
  [55, 'I shape', "R' F R U R U' R2 F' R2 U' R' U R U R'"],
  [56, 'I shape', "r' U' r U' R' U R U' R' U R r' U r"],
  [57, 'Corners oriented', "R U R' U' M' U R U' r'"],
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
