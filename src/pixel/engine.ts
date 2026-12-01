// sprite = grade de cores, null = transparente
export type Grid = (string | null)[][];
export type Pt = [number, number];

export const OUT = '#0D0B16';

export const grid = (w: number, h: number): Grid =>
  Array.from({ length: h }, () => Array<string | null>(w).fill(null));

export const inEll = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => {
  const dx = (x + 0.5 - cx) / rx;
  const dy = (y + 0.5 - cy) / ry;
  return dx * dx + dy * dy <= 1;
};

export function inTri(x: number, y: number, a: Pt, b: Pt, c: Pt) {
  const s = (p1: Pt, p2: Pt, p3: Pt) => (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
  const p: Pt = [x + 0.5, y + 0.5];
  const d1 = s(p, a, b);
  const d2 = s(p, b, c);
  const d3 = s(p, c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

export function set(g: Grid, x: number, y: number, c: string | null) {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = c;
}

// contorno escuro de 1px
export function outline(g: Grid): Grid {
  const h = g.length;
  const w = g[0].length;
  const o = g.map((r) => r.slice());
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (g[y][x]) continue;
      if ((y > 0 && g[y - 1][x]) || (y < h - 1 && g[y + 1][x]) || (x > 0 && g[y][x - 1]) || (x < w - 1 && g[y][x + 1]))
        o[y][x] = OUT;
    }
  return o;
}

export function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// sequência de pixels da mesma cor = 1 rect (bem mais leve)
export type Run = { x: number; y: number; w: number; c: string };

export function toRuns(g: Grid, flip = false, lean = 0, leanBelow = 999): Run[] {
  const runs: Run[] = [];
  const w = g[0].length;
  for (let y = 0; y < g.length; y++) {
    const row = flip ? g[y].slice().reverse() : g[y];
    const dx = y < leanBelow ? lean : 0;
    let x = 0;
    while (x < w) {
      const c = row[x];
      if (!c) { x++; continue; }
      let e = x + 1;
      while (e < w && row[e] === c) e++;
      runs.push({ x: x + dx, y, w: e - x, c });
      x = e;
    }
  }
  return runs;
}
