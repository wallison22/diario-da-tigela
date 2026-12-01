import type { Feeding, Slot } from './types';

export const DAY = 24 * 3600e3;
// se não tiver horário cadastrado, menos de 3h = repetida
export const FALLBACK_GAP_MS = 3 * 3600e3;

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
export const fromMin = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
export const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const hm = (t: number) => {
  const d = new Date(t);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};
export function ago(t: number, now = Date.now()) {
  const m = Math.max(0, Math.round((now - t) / 60000));
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return `há ${h}h${r ? String(r).padStart(2, '0') : ''}`;
}

export type Occurrence = { slot: Slot; start: number; end: number };

// horários de ontem até amanhã, cada um vale até começar o próximo
export function occurrences(slots: Slot[], now: number): Occurrence[] {
  const today = startOfDay(now);
  const starts: { slot: Slot; start: number }[] = [];
  for (const dayStart of [today - DAY, today, today + DAY, today + 2 * DAY]) {
    const wd = new Date(dayStart + 12 * 3600e3).getDay();
    for (const s of slots) {
      if (!s.enabled || !s.days.includes(wd)) continue;
      const d = new Date(dayStart);
      const min = toMin(s.time);
      d.setHours(Math.floor(min / 60), min % 60, 0, 0);
      starts.push({ slot: s, start: d.getTime() });
    }
  }
  starts.sort((a, b) => a.start - b.start);
  return starts.slice(0, -1).map((o, i) => ({ ...o, end: starts[i + 1].start }));
}

export function currentOccurrence(slots: Slot[], now: number): Occurrence | null {
  return occurrences(slots, now).find((o) => o.start <= now && now < o.end) ?? null;
}

export function nextOccurrence(slots: Slot[], now: number): Occurrence | null {
  return occurrences(slots, now).find((o) => o.start > now) ?? null;
}

export function servedIn(feedings: Feeding[], o: Occurrence): Feeding[] {
  return feedings.filter((f) => f.at >= o.start && f.at < o.end).sort((a, b) => b.at - a.at);
}

export type Verdict =
  | { kind: 'served'; by: Feeding; occ: Occurrence | null; next: Occurrence | null }
  | { kind: 'due'; occ: Occurrence; next: Occurrence | null }
  | { kind: 'free'; last: Feeding | null; next: Occurrence | null };

export function verdict(slots: Slot[], feedings: Feeding[], now: number): Verdict {
  const occ = currentOccurrence(slots, now);
  const next = nextOccurrence(slots, now);
  if (occ) {
    const served = servedIn(feedings, occ);
    // quem serviu primeiro é o que vale
    if (served.length) return { kind: 'served', by: served[served.length - 1], occ, next };
    return { kind: 'due', occ, next };
  }
  const last = [...feedings].sort((a, b) => b.at - a.at)[0] ?? null;
  if (last && now - last.at < FALLBACK_GAP_MS) return { kind: 'served', by: last, occ: null, next };
  return { kind: 'free', last, next };
}

export function classify(slots: Slot[], feedings: Feeding[], now: number) {
  const v = verdict(slots, feedings, now);
  const occ = currentOccurrence(slots, now);
  return { repeated: v.kind === 'served', slotId: occ?.slot.id ?? null, previous: v.kind === 'served' ? v.by : null };
}

export type SlotState = 'served' | 'now' | 'missed' | 'later';

export function todaySlots(slots: Slot[], feedings: Feeding[], now: number) {
  const t0 = startOfDay(now);
  return occurrences(slots, now)
    .filter((o) => o.start >= t0 && o.start < t0 + DAY)
    .map((o) => {
      const served = servedIn(feedings, o);
      const first = served[served.length - 1] ?? null;
      let state: SlotState;
      if (first) state = 'served';
      else if (o.start <= now && now < o.end) state = 'now';
      else if (o.end <= now) state = 'missed';
      else state = 'later';
      return { occ: o, state, first, repeats: Math.max(0, served.length - 1) };
    });
}
