import type { CaseDiagramData, StickerColor } from '../training/types';

// Project the top, front, and right 3×3 grids onto the same front-right corner.
// A colour instead of an index denotes a guaranteed solved sticker. The target slot
// always reads its actual stickers, so it remains grey when the pair is on top.
const faces: { name: string; matrix: number[]; indices: (number | StickerColor)[] }[] = [
  {
    name: 'U',
    matrix: [5 / 6, 5 / 12, -5 / 6, 5 / 12, 70, 8],
    indices: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  },
  {
    name: 'F',
    matrix: [5 / 6, 5 / 12, 0, 1, 10, 38],
    indices: [15, 16, 17, 'green', 23, 26, 'green', 'green', 25],
  },
  {
    name: 'R',
    matrix: [5 / 6, -5 / 12, 0, 1, 70, 68],
    indices: [14, 13, 12, 28, 22, 'orange', 27, 'orange', 'orange'],
  },
];

export default function F2lCaseCube({
  diagram,
  mapping,
  description,
  topColour,
  className,
}: {
  diagram: CaseDiagramData;
  mapping: Record<StickerColor, StickerColor>;
  description: string;
  topColour: StickerColor;
  className: string;
}) {
  return (
    <svg
      className={`case-diagram case-diagram--f2l ${className}`}
      viewBox="0 0 140 148"
      role="img"
      aria-label={description}
      data-last-layer-color={topColour}
      data-diagram-kind="f2l"
      data-view="corner"
    >
      <title>{description}</title>
      <path className="diagram-f2l-body" d="M70 8 130 38V110L70 140 10 110V38Z" />
      {faces.map(({ name, matrix, indices }) => (
        <g key={name} data-face={name} transform={`matrix(${matrix.join(' ')})`}>
          {indices.map((index, position) => (
            <rect
              key={position}
              x={(position % 3) * 24 + 1.7}
              y={Math.floor(position / 3) * 24 + 1.7}
              width={20.6}
              height={20.6}
              rx={2}
              className={`sticker sticker--${mapping[typeof index === 'number' ? diagram.stickers[index] : index]}`}
              data-solved-piece={typeof index === 'string' ? 'true' : undefined}
            />
          ))}
        </g>
      ))}
      <path
        className="diagram-f2l-slot"
        d="M50.7 82.6 70 92.2 89.3 82.6V129.6L70 139.2 50.7 129.6Z"
      />
    </svg>
  );
}
