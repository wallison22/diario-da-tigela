import { grid, inEll, inTri, outline, OUT, set, type Grid } from './engine';

type Part = 'body' | 'paw' | 'ear' | 'earIn' | 'head' | 'tail';

export type CatDef = {
  key: 'pinguinha' | 'jacks';
  name: string;
  chubby: boolean;
  eye: string;
  nose: string;
  color(part: Part, x: number, y: number): string;
  face(g: Grid): void;
};

// pinguinha: rajada, peito e patas brancas, gordinha
export const PINGUINHA: CatDef = {
  key: 'pinguinha',
  name: 'Pinguinha',
  chubby: true,
  eye: '#C9D257',
  nose: '#E59A9C',
  color(part, x, y) {
    const B = '#86684A', D = '#3B2C20', L = '#B39169', W = '#F3F1EC', P = '#E9A0A0';
    const dx = Math.abs(x + 0.5 - 16);
    if (part === 'earIn') return P;
    if (part === 'ear') return B;
    if (part === 'paw') return W;
    if (part === 'tail') return y % 3 === 0 ? D : B;
    if (part === 'head') {
      if (y >= 15 && dx < 3.5) return W;
      if (y >= 13 && dx < 3) return L;
      if ((y >= 5 && y <= 9 && (x === 13 || x === 18)) || (y >= 4 && y <= 7 && (x === 15 || x === 16)) ||
        (y === 13 && (x === 9 || x === 10 || x === 21 || x === 22))) return D;
      return B;
    }
    if (inEll(x, y, 16, 20.5, 3.6, 4.2)) return W;
    if (dx > 3 && (y + Math.floor(dx / 2)) % 3 === 0) return D;
    return B;
  },
  face() {},
};

// jacks: frajola com a manchinha preta no focinho
export const JACKS: CatDef = {
  key: 'jacks',
  name: 'Jacks',
  chubby: false,
  eye: '#E3A82B',
  nose: '#2A2128',
  color(part, x, y) {
    const K = '#25222E', W = '#F3F3F7', P = '#F2A3B4';
    const dx = Math.abs(x + 0.5 - 16);
    if (part === 'earIn') return P;
    if (part === 'ear' || part === 'tail') return K;
    if (part === 'paw') return W;
    if (part === 'head') return (y >= 8 && dx < (y - 7) * 0.6) || (y >= 13 && dx < 5) ? W : K;
    return inEll(x, y, 16, 24.5, 6.4, 7) ? W : K;
  },
  face(g) {
    set(g, 15, 13, '#F2A3B4'); set(g, 16, 13, '#F2A3B4');
    set(g, 17, 15, '#25222E'); set(g, 18, 15, '#25222E'); set(g, 17, 16, '#25222E');
  },
};

export const CATS = [PINGUINHA, JACKS];

export function catSprite(c: CatDef, t: number, o: { happy?: boolean; fat?: number } = {}): Grid {
  const g = grid(32, 32);
  const breathe = Math.sin(t / 520) > 0 ? 0.35 : 0;
  const blink = t % 3400 < 150;
  const sway = Math.sin(t / 420) * 2.2;
  for (let i = 0; i <= 14; i++) {
    const s = i / 14;
    const x = Math.round(23 + s * 5 + sway * s * s);
    const y = Math.round(29 - s * 13);
    set(g, x, y, c.color('tail', x, y));
    set(g, x + 1, y, c.color('tail', x + 1, y));
  }
  // só a pinguinha muda de tamanho
  const rx = c.chubby ? 10.6 + 2 * Math.max(-1, Math.min(1, o.fat ?? 0)) : 8.4;
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      let part: Part | null = null;
      if (inEll(x, y, 16, 24, rx, 7.4 + breathe)) part = 'body';
      if (inEll(x, y, 12.5, 30.2, 2.6, 1.7) || inEll(x, y, 19.5, 30.2, 2.6, 1.7)) part = 'paw';
      if (inTri(x, y, [8.4, 10], [9.8, 1.4], [14.6, 6]) || inTri(x, y, [23.6, 10], [22.2, 1.4], [17.4, 6])) part = 'ear';
      if (inTri(x, y, [10.2, 8], [10.6, 3.6], [13.2, 6.4]) || inTri(x, y, [21.8, 8], [21.4, 3.6], [18.8, 6.4])) part = 'earIn';
      if (inEll(x, y, 16, 12.2, 8, 6.6)) part = 'head';
      if (part) g[y][x] = c.color(part, x, y);
    }
  c.face(g);
  if (blink || o.happy) {
    [12, 13, 18, 19].forEach((x) => set(g, x, 12, OUT));
  } else {
    set(g, 12, 11, c.eye); set(g, 12, 12, c.eye); set(g, 13, 11, OUT); set(g, 13, 12, OUT);
    set(g, 18, 11, OUT); set(g, 18, 12, OUT); set(g, 19, 11, c.eye); set(g, 19, 12, c.eye);
  }
  set(g, 15, 14, c.nose); set(g, 16, 14, c.nose);
  const og = outline(g);
  // bigodes
  const whiskers: [number, number][] = [[5, 14], [6, 14], [7, 14], [7, 16], [8, 16], [24, 14], [25, 14], [26, 14], [23, 16], [24, 16]];
  whiskers.forEach(([x, y]) => { og[y][x] = '#D9D6E8'; });
  return og;
}
