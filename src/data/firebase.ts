import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { firebaseConfig } from './firebaseConfig';

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let cached: { auth: Auth; db: Firestore } | null = null;

export function fb() {
  if (cached) return cached;
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  let auth: Auth;
  try {
    // pra não perder o login anônimo quando fecha o app
    auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    auth = getAuth(app); // fast refresh
  }
  cached = { auth, db: getFirestore(app) };
  return cached;
}

export function friendlyError(e: unknown): string {
  const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : '';
  if (code.includes('permission-denied')) return 'Sem permissão. Você ainda faz parte desta casa?';
  if (code.includes('unavailable') || code.includes('network')) return 'Sem internet. Tente de novo quando conectar.';
  if (code.includes('operation-not-allowed')) return 'Login anônimo desativado no Firebase. Ative em Authentication → Método de login.';
  if (e instanceof Error && !code) return e.message;
  return 'Algo deu errado. Tente de novo.';
}
