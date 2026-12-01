import { DAY, startOfDay } from './schedule';
import type { Feeding } from './types';

// 24h de chapéu de burro (confessando cai pela metade)
export const CASTIGO_MS = 24 * 3600e3;
const weight = (f: Feeding) => (f.confessed ? 0.5 : 1);

export function punishedUntil(memberId: string, feedings: Feeding[], now: number): number | null {
  let until = 0;
  for (const f of feedings) {
    if (f.by !== memberId || !f.repeated) continue;
    until = Math.max(until, f.at + CASTIGO_MS * weight(f));
  }
  return until > now ? until : null;
}

export type WeightLevel = 'EM FORMA' | 'NORMAL' | 'GORDINHA' | 'ROLINHA';

// peso da pinguinha: repetida nos últimos 7 dias engorda, dia limpo emagrece
export function pinguinhaWeight(feedings: Feeding[], now: number) {
  const weekAgo = now - 7 * DAY;
  const repeats = feedings.filter((f) => f.repeated && f.at >= weekAgo);
  const load = repeats.reduce((s, f) => s + weight(f), 0);

  // dias seguidos sem repetida (hoje conta até alguém vacilar)
  const lastRepeat = feedings.filter((f) => f.repeated).reduce((m, f) => Math.max(m, f.at), 0);
  const firstDay = feedings.length ? startOfDay(Math.min(...feedings.map((f) => f.at))) : startOfDay(now) + DAY;
  const from = lastRepeat ? startOfDay(lastRepeat) + DAY : firstDay;
  const cleanDays = Math.max(0, Math.min(30, Math.round((startOfDay(now) - from) / DAY) + 1));

  const fat = Math.max(-1, Math.min(1, load * 0.3 - cleanDays * 0.12));
  const level: WeightLevel = fat > 0.6 ? 'ROLINHA' : fat > 0.2 ? 'GORDINHA' : fat > -0.25 ? 'NORMAL' : 'EM FORMA';
  const culprit = [...repeats].sort((a, b) => b.at - a.at)[0] ?? null;
  return { fat, level, cleanDays, repeatsThisWeek: repeats.length, culpritId: culprit?.by ?? null };
}
