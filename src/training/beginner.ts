/** This is a learning path, not a pack of algorithm cases or a scramble trainer. */
import { defaultCrossPreferences, parseCrossPreferences, type CrossPreferences } from './cross';
import {
  defaultCornerPreferences,
  parseCornerPreferences,
  type CornerPreferences,
} from './corners';
import {
  defaultMiddleEdgePreferences,
  parseMiddleEdgePreferences,
  type MiddleEdgePreferences,
} from './middleEdges';
import {
  defaultLastLayerPreferences,
  parseLastLayerPreferences,
  type LastLayerPreferences,
} from './lastLayer';
import { createCrossPlacement, parseCrossPlacement, type CrossPlacement } from './crossHelp';
export const beginnerSteps = [
  {
    id: 'first-cross',
    name: 'First-layer cross',
    shortName: 'Cross',
    summary: 'Build a cross around your first-layer centre, matching the side colours too.',
    start: 'A scrambled cube. Pick your first-layer colour and find its centre.',
    goal: 'Four first-layer edges form a cross. Each edge’s other sticker matches its side centre.',
    checkpoint: 'A cross on one face is not enough: check all four side matches before moving on.',
  },
  {
    id: 'first-corners',
    name: 'First-layer corners',
    shortName: 'First corners',
    summary: 'Put the four corners into the cross to finish the first layer.',
    start: 'The first-layer cross is solved, including its side matches.',
    goal: 'The whole first face is solved, and the first row on every side matches its centre.',
    checkpoint: 'A corner belongs between the three centres matching its three stickers.',
  },
  {
    id: 'middle-edges',
    name: 'Middle-layer edges',
    shortName: 'Middle edges',
    summary: 'Fill the four middle-layer edge slots while keeping the first layer solved.',
    start: 'The first layer is solved. Hold it on the bottom.',
    goal: 'The bottom two layers are solved on every side.',
    checkpoint: 'Middle-layer edges have neither the first-layer colour nor the last-layer colour.',
  },
  {
    id: 'last-cross',
    name: 'Last-layer cross',
    shortName: 'Last cross',
    summary: 'Turn the last-layer edges so their last-layer stickers face upwards.',
    start: 'The first two layers are solved and held on the bottom.',
    goal: 'A cross of the last-layer colour appears on top, with the first two layers still solved.',
    checkpoint:
      'Ignore the top corners and side matches for now. This step orients only the edges.',
  },
  {
    id: 'last-edges',
    name: 'Position last-layer edges',
    shortName: 'Position edges',
    summary: 'Move the top cross edges around until their side stickers match the centres.',
    start: 'The last-layer cross faces up, and the first two layers are solved.',
    goal: 'All four top edges match their side centres while the top cross remains intact.',
    checkpoint: 'Position means where a piece belongs; orientation means which way it faces.',
  },
  {
    id: 'last-corners',
    name: 'Position last-layer corners',
    shortName: 'Position corners',
    summary: 'Move each top corner into its correct location, even if it is still twisted.',
    start: 'The last-layer edges are solved and the first two layers are intact.',
    goal: 'Every top corner sits between its matching three centres. It does not need to face up yet.',
    checkpoint: 'Check all three corner colours, not just the sticker on top.',
  },
  {
    id: 'twist-corners',
    name: 'Twist last-layer corners',
    shortName: 'Twist corners',
    summary: 'Orient the correctly positioned corners to finish the cube.',
    start: 'All edges are solved and all corners are in their correct locations.',
    goal: 'Every face is solved, after any final top-layer alignment.',
    checkpoint:
      'This is the final orientation step. The detailed lesson will explain how to twist corners without losing your solved layers.',
  },
] as const;

export type BeginnerStepId = (typeof beginnerSteps)[number]['id'];
export interface BeginnerLearningState {
  active: boolean;
  stepId: BeginnerStepId;
  cross: CrossPreferences;
  corners: CornerPreferences;
  middleEdges: MiddleEdgePreferences;
  lastLayer: LastLayerPreferences;
  /** The learner own cross layout, so the lesson can be about their cube. */
  crossPlacement: CrossPlacement;
}

export function getBeginnerStep(id: string) {
  const step = beginnerSteps.find((entry) => entry.id === id);
  if (!step) throw new Error(`Unknown beginner learning step: ${id}`);
  return step;
}

export function createBeginnerState(): BeginnerLearningState {
  return {
    active: false,
    stepId: beginnerSteps[0].id,
    cross: defaultCrossPreferences(),
    corners: defaultCornerPreferences(),
    middleEdges: defaultMiddleEdgePreferences(),
    lastLayer: defaultLastLayerPreferences(),
    crossPlacement: createCrossPlacement(),
  };
}

export function parseBeginnerState(value: unknown): BeginnerLearningState {
  if (value === undefined) return createBeginnerState();
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error('The saved beginner learning path is invalid.');
  const saved = value as Record<string, unknown>;
  if (typeof saved.active !== 'boolean' || typeof saved.stepId !== 'string')
    throw new Error('The saved beginner learning path is invalid.');
  return {
    active: saved.active,
    stepId: getBeginnerStep(saved.stepId).id,
    cross: parseCrossPreferences(saved.cross),
    corners: parseCornerPreferences(saved.corners),
    middleEdges: parseMiddleEdgePreferences(saved.middleEdges),
    lastLayer: parseLastLayerPreferences(saved.lastLayer),
    crossPlacement: parseCrossPlacement(saved.crossPlacement),
  };
}
