import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  collection, deleteDoc, doc, getDoc, onSnapshot, query, setDoc, updateDoc, where, writeBatch,
  type DocumentData, type Unsubscribe,
} from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ACCS, ANIMS, HAIRS, SHIRTS, SKINS, STYLES, type AvatarConfig } from '@/pixel/avatar';
import { fb, friendlyError, isFirebaseConfigured } from './firebase';
import { sendPush } from './notifications';
import { classify, DAY, hm } from './schedule';
import type { Beg, Feeding, House, Member, Slot } from './types';

/*
  estrutura no firestore:
   users/{uid}                    { houseId }
   invites/{code}                 { houseId }
   houses/{h}                     { name, inviteCode, createdAt, createdBy }
   houses/{h}/members/{uid}       { name, avatar, joinedAt, active, inviteCode, pushToken }
   houses/{h}/slots/{id}          { time, days, enabled }
   houses/{h}/feedings/{id}       { at, by, repeated, confessed, createdAt, slotId }
   houses/{h}/begs/{id}           { at, by }
  login é anônimo, o uid do celular é o id do morador
*/
const HISTORY_MS = 60 * DAY;
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const DEFAULT_TIMES = ['05:30', '10:00', '14:30', '19:00', '23:00'];
const HOUSE_NAME = 'Casa da Pinguinha e do Jacks';

const newCode = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
};
export const normalizeCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

// ---- converte os docs do firestore ----
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const oneOf = <T extends string>(v: unknown, list: readonly (readonly [T, string])[], d: T): T =>
  list.some(([k]) => k === v) ? (v as T) : d;
const color = (v: unknown, list: string[]) => (typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v) ? v : list[0]);

function toAvatar(v: unknown): AvatarConfig {
  const a = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return {
    skin: color(a.skin, SKINS), hair: color(a.hair, HAIRS), shirt: color(a.shirt, SHIRTS),
    style: oneOf(a.style, STYLES, 'curto'), acc: oneOf(a.acc, ACCS, 'nada'), anim: oneOf(a.anim, ANIMS, 'pular'),
  };
}
const toMember = (id: string, d: DocumentData): Member => ({
  id, name: str(d.name, 'Alguém').slice(0, 14), avatar: toAvatar(d.avatar), joinedAt: num(d.joinedAt), active: d.active === true,
  pushToken: typeof d.pushToken === 'string' ? d.pushToken : null,
});
const toSlot = (id: string, d: DocumentData): Slot => ({
  id, time: /^\d{2}:\d{2}$/.test(str(d.time)) ? str(d.time) : '12:00',
  days: Array.isArray(d.days) ? d.days.filter((x: unknown): x is number => typeof x === 'number' && x >= 0 && x <= 6) : ALL_DAYS,
  enabled: d.enabled !== false,
});
const toFeeding = (id: string, d: DocumentData): Feeding => ({
  id, at: num(d.at), by: str(d.by), repeated: d.repeated === true, confessed: d.confessed === true, createdAt: num(d.createdAt, num(d.at)),
  slotId: typeof d.slotId === 'string' ? d.slotId : null,
});
const toBeg = (id: string, d: DocumentData): Beg => ({ id, at: num(d.at), by: str(d.by) });

// ---- store ----
type Store = {
  ready: boolean;
  configured: boolean;
  lastError: { message: string; at: number } | null;
  house: House | null;
  me: Member | null;
  createHouse(name: string, avatar: AvatarConfig): Promise<void>;
  joinHouse(code: string, name: string, avatar: AvatarConfig): Promise<void>;
  serve(): Feeding | null;
  // "esqueci de registrar"
  confess(at: number): Feeding | null;
  removeFeeding(id: string): void;
  beg(): void;
  saveProfile(patch: { name?: string; avatar?: AvatarConfig }): void;
  setPushToken(token: string | null): void;
  addSlot(time: string): void;
  updateSlot(id: string, patch: Partial<Omit<Slot, 'id'>>): void;
  removeSlot(id: string): void;
  removeMember(id: string): void;
  leaveHouse(): void;
};

const Ctx = createContext<Store | null>(null);

type Lists = { members: Member[]; slots: Slot[]; feedings: Feeding[]; begs: Beg[] };
const EMPTY: Lists = { members: [], slots: [], feedings: [], begs: [] };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null>(null);
  const [authDone, setAuthDone] = useState(!isFirebaseConfigured);
  // undefined = carregando, null = sem casa
  const [houseId, setHouseId] = useState<string | null | undefined>(isFirebaseConfigured ? undefined : null);
  const [meta, setMeta] = useState<{ name: string; inviteCode: string } | null>(null);
  const [lists, setLists] = useState<Lists>(EMPTY);
  const [loaded, setLoaded] = useState({ meta: false, members: false, slots: false });
  const [lastError, setLastError] = useState<Store['lastError']>(null);

  const report = useCallback((e: unknown) => {
    console.warn('[store]', e);
    setLastError({ message: friendlyError(e), at: Date.now() });
  }, []);

  // login anônimo
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const { auth } = fb();
    return onAuthStateChanged(auth, (u) => {
      if (u) { setUid(u.uid); setAuthDone(true); return; }
      signInAnonymously(auth).catch((e) => { report(e); setAuthDone(true); setHouseId(null); });
    });
  }, [report]);

  // em qual casa esse celular tá
  useEffect(() => {
    if (!uid) return;
    const { db } = fb();
    // ignora escrita pendente, senão escuta a casa antes do servidor ter o membro e dá permission-denied
    return onSnapshot(doc(db, 'users', uid), { includeMetadataChanges: true },
      (s) => { if (!s.metadata.hasPendingWrites) setHouseId(str(s.data()?.houseId) || null); },
      (e) => { report(e); setHouseId(null); });
  }, [uid, report]);

  // dados da casa em tempo real
  useEffect(() => {
    setMeta(null);
    setLists(EMPTY);
    setLoaded({ meta: false, members: false, slots: false });
    if (!houseId) return;
    const { db } = fb();
    const base = `houses/${houseId}`;
    const since = Date.now() - HISTORY_MS;
    const done = (k: keyof typeof loaded) => setLoaded((l) => (l[k] ? l : { ...l, [k]: true }));
    let stopped = false;
    const subs: Unsubscribe[] = [];
    const timers: ReturnType<typeof setTimeout>[] = [];
    // listener do firestore morre no primeiro erro, então tenta de novo com espera crescente
    const listen = (start: (onError: (e: unknown) => void) => Unsubscribe, k?: keyof typeof loaded, attempt = 0) => {
      if (stopped) return;
      subs.push(start((e) => {
        console.warn('[listen]', attempt, e);
        if (k) done(k);
        if (attempt < 6) timers.push(setTimeout(() => listen(start, k, attempt + 1), Math.min(30000, 1000 * 2 ** attempt)));
      }));
    };
    listen((err) => onSnapshot(doc(db, base), (s) => {
      const d = s.data();
      setMeta(d ? { name: str(d.name, HOUSE_NAME), inviteCode: str(d.inviteCode) } : null);
      done('meta');
    }, err), 'meta');
    listen((err) => onSnapshot(collection(db, base, 'members'), (s) => {
      setLists((l) => ({ ...l, members: s.docs.map((d) => toMember(d.id, d.data())) }));
      done('members');
    }, err), 'members');
    listen((err) => onSnapshot(collection(db, base, 'slots'), (s) => {
      setLists((l) => ({ ...l, slots: s.docs.map((d) => toSlot(d.id, d.data())) }));
      done('slots');
    }, err), 'slots');
    listen((err) => onSnapshot(query(collection(db, base, 'feedings'), where('at', '>=', since)), (s) => {
      setLists((l) => ({ ...l, feedings: s.docs.map((d) => toFeeding(d.id, d.data())).sort((a, b) => b.at - a.at) }));
    }, err));
    listen((err) => onSnapshot(query(collection(db, base, 'begs'), where('at', '>=', since)), (s) => {
      setLists((l) => ({ ...l, begs: s.docs.map((d) => toBeg(d.id, d.data())) }));
    }, err));
    return () => { stopped = true; timers.forEach(clearTimeout); subs.forEach((u) => u()); };
  }, [houseId]);

  const latest = useRef({ uid, houseId, lists });
  latest.current = { uid, houseId, lists };

  const api = useMemo<Store>(() => {
    const meRaw = lists.members.find((m) => m.id === uid) ?? null;
    const me = meRaw?.active ? meRaw : null;
    const house: House | null = houseId && meta && me
      ? { id: houseId, name: meta.name, inviteCode: meta.inviteCode, ...lists }
      : null;
    const ready = authDone && houseId !== undefined && (!houseId || (loaded.meta && loaded.members && loaded.slots));

    const ctx = () => {
      const { uid: u, houseId: h } = latest.current;
      if (!u || !h) throw new Error('Você ainda não está em uma casa.');
      return { u, h, db: fb().db };
    };
    const run = (fn: () => Promise<unknown>) => { try { fn().catch(report); } catch (e) { report(e); } };
    // manda push pra todo mundo menos eu
    const notifyOthers = (u: string, title: (name: string) => string, body: (name: string) => string) => {
      const members = latest.current.lists.members;
      const name = members.find((m) => m.id === u)?.name ?? 'Alguém';
      const tokens = members.filter((m) => m.active && m.id !== u && m.pushToken).map((m) => m.pushToken as string);
      sendPush(tokens, title(name), body(name));
    };
    const addFeeding = (at: number, confessed: boolean): Feeding | null => {
      try {
        const { u, h, db } = ctx();
        const { slots, feedings } = latest.current.lists;
        const c = classify(slots, feedings, at);
        const ref = doc(collection(db, 'houses', h, 'feedings'));
        const createdAt = Date.now();
        const f: Feeding = { id: ref.id, at, by: u, repeated: c.repeated, confessed, createdAt, slotId: c.slotId };
        setDoc(ref, { at, by: u, repeated: f.repeated, confessed, createdAt, slotId: f.slotId }).catch(report);
        const time = hm(at);
        if (f.repeated) {
          notifyOthers(u, () => '⚠️ Refeição repetida!',
            (n) => confessed
              ? `${n} confessou que serviu às ${time}, mas alguém já tinha servido. A Pinguinha engordou.`
              : `${n} serviu de novo às ${time}, mas alguém já tinha servido. A Pinguinha engordou.`);
        } else if (confessed) {
          notifyOthers(u, () => '🍽️ Os gatos já comeram', (n) => `${n} esqueceu de registrar, mas serviu às ${time}. Não sirva de novo!`);
        } else {
          notifyOthers(u, () => '🍽️ Os gatos já comeram', (n) => `${n} serviu a Pinguinha e o Jacks às ${time}. Não sirva de novo!`);
        }
        return f;
      } catch (e) { report(e); return null; }
    };

    return {
      ready,
      configured: isFirebaseConfigured,
      lastError,
      house,
      me,

      async createHouse(name, avatar) {
        const u = latest.current.uid;
        if (!u) throw new Error('Conectando... tente de novo em instantes.');
        const { db } = fb();
        let code = '';
        for (let i = 0; i < 5 && !code; i++) {
          const c = newCode();
          if (!(await getDoc(doc(db, 'invites', c))).exists()) code = c;
        }
        if (!code) throw new Error('Não consegui gerar um código. Tente de novo.');
        const houseRef = doc(collection(db, 'houses'));
        const b = writeBatch(db);
        b.set(houseRef, { name: HOUSE_NAME, inviteCode: code, createdAt: Date.now(), createdBy: u });
        b.set(doc(db, 'invites', code), { houseId: houseRef.id });
        b.set(doc(houseRef, 'members', u), { name: name.trim().slice(0, 14), avatar, joinedAt: Date.now(), active: true, inviteCode: code });
        for (const time of DEFAULT_TIMES) b.set(doc(collection(houseRef, 'slots')), { time, days: ALL_DAYS, enabled: true });
        b.set(doc(db, 'users', u), { houseId: houseRef.id });
        await b.commit();
      },

      async joinHouse(rawCode, name, avatar) {
        const u = latest.current.uid;
        if (!u) throw new Error('Conectando... tente de novo em instantes.');
        const code = normalizeCode(rawCode);
        if (code.length !== 6) throw new Error('O código tem 6 letras e números.');
        const { db } = fb();
        const inv = await getDoc(doc(db, 'invites', code));
        const h = str(inv.data()?.houseId);
        if (!inv.exists() || !h) throw new Error('Código não encontrado. Confira com quem te convidou.');
        const b = writeBatch(db);
        b.set(doc(db, 'houses', h, 'members', u), { name: name.trim().slice(0, 14), avatar, joinedAt: Date.now(), active: true, inviteCode: code });
        b.set(doc(db, 'users', u), { houseId: h });
        await b.commit();
      },

      serve() { return addFeeding(Date.now(), false); },
      confess(at) { return addFeeding(Math.min(at, Date.now()), true); },
      removeFeeding(id) { run(() => { const { h, db } = ctx(); return deleteDoc(doc(db, 'houses', h, 'feedings', id)); }); },
      beg() {
        run(() => {
          const { u, h, db } = ctx();
          notifyOthers(u, () => '😾 A Pinguinha está pedindo ração', (n) => `${n} avisou: ela pediu, mas já comeu. Não caia nessa!`);
          return setDoc(doc(collection(db, 'houses', h, 'begs')), { at: Date.now(), by: u });
        });
      },
      saveProfile(patch) {
        run(() => {
          const { u, h, db } = ctx();
          const data: Record<string, unknown> = {};
          if (patch.name !== undefined) data.name = patch.name.trim().slice(0, 14);
          if (patch.avatar) data.avatar = patch.avatar;
          return updateDoc(doc(db, 'houses', h, 'members', u), data);
        });
      },
      setPushToken(token) {
        run(() => { const { u, h, db } = ctx(); return updateDoc(doc(db, 'houses', h, 'members', u), { pushToken: token }); });
      },
      addSlot(time) {
        run(() => { const { h, db } = ctx(); return setDoc(doc(collection(db, 'houses', h, 'slots')), { time, days: ALL_DAYS, enabled: true }); });
      },
      updateSlot(id, patch) { run(() => { const { h, db } = ctx(); return updateDoc(doc(db, 'houses', h, 'slots', id), patch); }); },
      removeSlot(id) { run(() => { const { h, db } = ctx(); return deleteDoc(doc(db, 'houses', h, 'slots', id)); }); },
      removeMember(id) { run(() => { const { h, db } = ctx(); return updateDoc(doc(db, 'houses', h, 'members', id), { active: false }); }); },
      leaveHouse() {
        run(() => {
          const { u, h, db } = ctx();
          const b = writeBatch(db);
          b.update(doc(db, 'houses', h, 'members', u), { active: false });
          b.set(doc(db, 'users', u), { houseId: null });
          return b.commit();
        });
      },
    };
  }, [uid, houseId, meta, lists, loaded, authDone, lastError, report]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
