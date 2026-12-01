import { memo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';
import { toRuns, type Grid } from '@/pixel/engine';

type LayerProps = { grid: Grid; x?: number; y?: number; flip?: boolean; lean?: number; leanBelow?: number };

// desenha dentro de um <Svg> que já existe
export function SpriteLayer({ grid, x = 0, y = 0, flip, lean = 0, leanBelow = 999 }: LayerProps) {
  const runs = toRuns(grid, flip, lean, leanBelow);
  return (
    <G transform={`translate(${Math.round(x)} ${Math.round(y)})`}>
      {runs.map((r, i) => (
        <Rect key={i} x={r.x} y={r.y} width={r.w} height={1.04} fill={r.c} />
      ))}
    </G>
  );
}

type Props = LayerProps & { scale: number; style?: StyleProp<ViewStyle> };

export const PixelSprite = memo(function PixelSprite({ grid, scale, style, ...rest }: Props) {
  const h = grid.length;
  const w = grid[0].length;
  return (
    <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={style}>
      <SpriteLayer grid={grid} {...rest} />
    </Svg>
  );
});
