import { grid, OUT, set, type Grid } from './engine';

const HEART = ['.X.X.', 'XXXXX', '.XXX.', '..X..'];

export function heartSprite(color = '#FF6B9A'): Grid {
  const g = grid(5, 4);
  HEART.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'X') g[y][x] = color; }));
  return g;
}

// tigela 18x13, fill = quanto de ração (0 a 1)
export function bowlSprite(fill: number): Grid {
  const g = grid(18, 13);
  const ox = 1, oy = 6;
  const R = '#E2574C', D = '#A93A33', Hl = '#F28A80';
  if (fill > 0) {
    const ks: [number, number][] = [[2, 0], [4, -1], [6, 0], [8, -1], [10, 0], [12, -1], [3, -2], [5, -2], [7, -3], [9, -2], [11, -2], [6, -4], [8, -4], [7, -5]];
    const n = Math.ceil(fill * ks.length);
    for (let i = 0; i < n; i++) {
      const [kx, ky] = ks[i];
      const c = i % 3 ? '#B5793C' : '#8E5A28';
      set(g, ox + kx, oy + ky, c); set(g, ox + kx + 1, oy + ky, c);
    }
  }
  for (let x = 0; x < 16; x++) set(g, ox + x, oy, OUT);
  for (let x = 1; x < 15; x++) set(g, ox + x, oy + 6, OUT);
  set(g, ox - 1, oy + 1, OUT); set(g, ox - 1, oy + 2, OUT); set(g, ox + 16, oy + 1, OUT); set(g, ox + 16, oy + 2, OUT);
  for (let j = 1; j <= 5; j++) {
    const inset = Math.floor(j / 2);
    const c = j === 1 ? Hl : j >= 4 ? D : R;
    for (let x = inset; x < 16 - inset; x++) set(g, ox + x, oy + j, c);
    set(g, ox + inset - 1, oy + j, OUT); set(g, ox + 16 - inset, oy + j, OUT);
  }
  set(g, ox + 6, oy + 3, '#F2EEFC'); set(g, ox + 8, oy + 3, '#F2EEFC'); set(g, ox + 7, oy + 4, '#F2EEFC');
  return g;
}
