import { createContext, useContext } from 'react';
import { cubeOrientation, type CubeColor } from '../lib/colors';

export const CubeColorContext = createContext<CubeColor>('blue');

export default function useCubeColors() {
  return cubeOrientation(useContext(CubeColorContext));
}
