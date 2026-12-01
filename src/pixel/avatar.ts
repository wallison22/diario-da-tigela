import { grid, inEll, outline, set, shade, type Grid } from './engine';

export const SKINS = ['#F6D3B8', '#E9B48E', '#C98B5F', '#9A6440', '#6B4329'];
export const HAIRS = ['#1F1612', '#5A3720', '#B5772F', '#E3C26B', '#D9534F', '#7C5CFF'];
export const SHIRTS = ['#4FA3FF', '#FF6B8B', '#48C78E', '#FFCC4D', '#9B7BFF', '#EDEDED'];
export const STYLES = [
  ['curto', 'CURTO'], ['comprido', 'COMPRIDO'], ['cacheado', 'CACHEADO'],
  ['moicano', 'MOICANO'], ['bone', 'BONÉ'], ['careca', 'CARECA'],
] as const;
export const ACCS = [['nada', 'NADA'], ['oculos', 'ÓCULOS'], ['fone', 'FONE']] as const;
export const ANIMS = [['pular', 'PULAR'], ['acenar', 'ACENAR'], ['dancar', 'DANÇAR'], ['girar', 'GIRAR']] as const;

export type HairStyle = (typeof STYLES)[number][0];
export type Accessory = (typeof ACCS)[number][0];
export type AnimKind = (typeof ANIMS)[number][0];

export type AvatarConfig = {
  skin: string;
  hair: string;
  style: HairStyle;
  shirt: string;
  acc: Accessory;
  anim: AnimKind;
};

export const ANIM_MS = 1900;

export function randomAvatar(): AvatarConfig {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
  return {
    skin: pick(SKINS), hair: pick(HAIRS), style: pick(STYLES)[0], shirt: pick(SHIRTS),
    acc: 'nada', anim: pick(ANIMS)[0],
  };
}

// play = ms desde o começo da animação (-1 parado)
export function avatarSprite(a: AvatarConfig, t: number, play: number, punished = false): Grid {
  const g = grid(32, 32);
  let armL = false, armR = false, smile = false;
  if (play >= 0) {
    const ph = Math.floor(play / 140);
    smile = true;
    if (a.anim === 'acenar') armR = ph % 2 === 0;
    if (a.anim === 'dancar') { armL = ph % 2 === 0; armR = !armL; }
    if (a.anim === 'pular') { armL = armR = true; }
  }
  const S = a.skin, H = a.hair, T = a.shirt, Pn = '#2D3550', Sh = '#16131F';
  for (let x = 12; x <= 14; x++) for (let y = 27; y <= 29; y++) set(g, x, y, Pn);
  for (let x = 17; x <= 19; x++) for (let y = 27; y <= 29; y++) set(g, x, y, Pn);
  for (let x = 11; x <= 14; x++) set(g, x, 30, Sh);
  for (let x = 17; x <= 20; x++) set(g, x, 30, Sh);
  for (let y = 19; y <= 26; y++)
    for (let x = 10; x <= 21; x++) {
      if (y === 19 && (x === 10 || x === 21)) continue;
      set(g, x, y, y === 26 ? shade(T, 0.8) : T);
    }
  if (!armL) { for (let y = 20; y <= 25; y++) { set(g, 8, y, y <= 22 ? T : S); set(g, 9, y, y <= 22 ? T : S); } }
  else { for (let y = 13; y <= 20; y++) { set(g, 7, y, y >= 17 ? T : S); set(g, 8, y, y >= 17 ? T : S); } set(g, 9, 19, T); set(g, 9, 20, T); }
  if (!armR) { for (let y = 20; y <= 25; y++) { set(g, 22, y, y <= 22 ? T : S); set(g, 23, y, y <= 22 ? T : S); } }
  else { for (let y = 13; y <= 20; y++) { set(g, 23, y, y >= 17 ? T : S); set(g, 24, y, y >= 17 ? T : S); } set(g, 22, 19, T); set(g, 22, 20, T); }
  set(g, 15, 18, S); set(g, 16, 18, S);
  for (let y = 0; y < 19; y++) for (let x = 0; x < 32; x++) if (inEll(x, y, 16, 11, 6.6, 6.9)) set(g, x, y, S);
  for (let y = 0; y < 20; y++)
    for (let x = 0; x < 32; x++) {
      const dx = Math.abs(x + 0.5 - 16);
      const head = inEll(x, y, 16, 11, 6.6, 6.9);
      const top = inEll(x, y, 16, 8.6, 7.4, 5.2) && y <= 8;
      const sides = head && dx >= 5 && y <= 11;
      let hair = false;
      if (a.style === 'curto') hair = top || sides;
      if (a.style === 'comprido') hair = top || sides || (dx >= 5 && dx <= 7.8 && y >= 8 && y <= 19);
      if (a.style === 'cacheado') hair = (inEll(x, y, 16, 8, 9, 6.4) && !(y >= 9 && dx < 5)) || (y >= 10 && y <= 14 && dx >= 5.4 && dx <= 8.4);
      if (a.style === 'moicano') hair = (y >= 1 && y <= 6 && (x === 15 || x === 16)) || (top && y <= 5 && dx < 2.6);
      if (a.style === 'bone') hair = sides && y >= 8;
      if (hair) set(g, x, y, (x + y) % 5 === 0 ? shade(H, 1.25) : H);
    }
  if (a.style === 'bone') {
    const Cp = '#E5484D';
    for (let y = 1; y <= 8; y++) for (let x = 0; x < 32; x++) if (inEll(x, y, 16, 8, 7.4, 4.6)) set(g, x, y, y === 8 ? shade(Cp, 0.75) : Cp);
    for (let x = 17; x <= 26; x++) set(g, x, 8, shade(Cp, 0.6));
    set(g, 15, 3, '#F2EEFC'); set(g, 16, 3, '#F2EEFC');
  }
  const blink = play < 0 && t % 3800 < 150;
  const E = '#1D1A24';
  if (blink) { set(g, 13, 12, E); set(g, 18, 12, E); }
  else { set(g, 13, 11, E); set(g, 13, 12, E); set(g, 18, 11, E); set(g, 18, 12, E); }
  set(g, 11, 13, shade(S, 0.88)); set(g, 20, 13, shade(S, 0.88));
  set(g, 15, 14, '#9E4A47'); set(g, 16, 14, '#9E4A47');
  if (smile) { set(g, 14, 13, '#9E4A47'); set(g, 17, 13, '#9E4A47'); }
  if (a.acc === 'oculos') {
    for (let x = 12; x <= 14; x++) { set(g, x, 10, E); set(g, x, 13, E); }
    for (let x = 17; x <= 19; x++) { set(g, x, 10, E); set(g, x, 13, E); }
    [11, 15, 16, 20].forEach((x) => { set(g, x, 11, E); set(g, x, 12, E); });
  }
  if (a.acc === 'fone') {
    const Fm = '#3A3A4A', R = '#FF7AA8';
    for (let x = 10; x <= 21; x++) if (inEll(x, 3, 16, 8, 7.6, 5.8)) set(g, x, 3, Fm);
    for (let y = 10; y <= 13; y++) { set(g, 8, y, R); set(g, 9, y, R); set(g, 22, y, R); set(g, 23, y, R); }
    for (let y = 4; y <= 9; y++) { set(g, 9, y, Fm); set(g, 22, y, Fm); }
  }
  if (punished) {
    // cara de bravo
    set(g, 12, 9, E); set(g, 13, 10, E); set(g, 19, 9, E); set(g, 18, 10, E);
    set(g, 14, 13, S); set(g, 17, 13, S); set(g, 14, 15, '#9E4A47'); set(g, 17, 15, '#9E4A47');
    // chapéu de burro
    for (let y = 0; y <= 6; y++) {
      const hw = Math.round(1 + y * 0.85);
      for (let x = 16 - hw; x <= 15 + hw; x++) set(g, x, y, y === 4 ? '#FF6B7F' : '#F2EEFC');
    }
  }
  return outline(g);
}

export function avatarOffsets(a: AvatarConfig, play: number) {
  if (play < 0) return { dy: 0, flip: false, lean: 0 };
  const ph = play / 140;
  if (a.anim === 'pular') return { dy: -Math.round(Math.abs(Math.sin(play / 190)) * 5), flip: false, lean: 0 };
  if (a.anim === 'dancar') return { dy: Math.floor(ph) % 2 ? -1 : 0, flip: false, lean: Math.floor(ph / 2) % 2 ? 1 : -1 };
  if (a.anim === 'girar') return { dy: 0, flip: Math.floor(ph / 1.5) % 2 === 1, lean: 0 };
  return { dy: 0, flip: false, lean: 0 };
}
