import type { CaseDiagramData } from '../training/types';
import useCubeColors from '../hooks/useCubeColors';
import { colorName } from '../lib/colors';
import F2lCaseCube from './F2lCaseCube';

interface CaseDiagramProps {
  diagram: CaseDiagramData;
  label?: string;
  className?: string;
}

export default function CaseDiagram({ diagram, label, className = '' }: CaseDiagramProps) {
  const orientation = useCubeColors();
  const grip = `${colorName(orientation.up)} on top, ${colorName(orientation.front)} in front`;
  if (diagram.kind === 'f2l') {
    return (
      <F2lCaseCube
        diagram={diagram}
        mapping={orientation.mapping}
        description={`${label ?? 'F2L pair'}; corner view with the front-right slot outlined; ${grip}`}
        topColour={orientation.up}
        className={className}
      />
    );
  }
  const description = `${label ?? 'Last-layer case, viewed from above; front at the bottom'}; ${grip}`;
  const rectangles: Array<{ x: number; y: number; width: number; height: number }> = [];
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      rectangles.push({ x: 31 + column * 27, y: 31 + row * 27, width: 23, height: 23 });
    }
  }
  for (let index = 0; index < 3; index += 1) {
    rectangles.push({ x: 31 + index * 27, y: 14, width: 23, height: 10 });
  }
  for (let index = 0; index < 3; index += 1) {
    rectangles.push({ x: 114, y: 31 + index * 27, width: 10, height: 23 });
  }
  for (let index = 0; index < 3; index += 1) {
    rectangles.push({ x: 31 + index * 27, y: 114, width: 23, height: 10 });
  }
  for (let index = 0; index < 3; index += 1) {
    rectangles.push({ x: 14, y: 31 + index * 27, width: 10, height: 23 });
  }
  return (
    <svg
      className={`case-diagram ${className}`}
      viewBox="0 0 138 144"
      role="img"
      aria-label={description}
      data-last-layer-color={orientation.up}
      data-diagram-kind={diagram.kind}
    >
      <title>{description}</title>
      {rectangles.map((rect, index) => (
        <rect
          key={index}
          {...rect}
          rx={2.7}
          className={`sticker sticker--${orientation.mapping[diagram.stickers[index]]}`}
        />
      ))}
      <path d="M64 135h10" className="diagram-front" />
    </svg>
  );
}
