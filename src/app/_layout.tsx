import { PressStart2P_400Regular } from '@expo-google-fonts/press-start-2p';
import { VT323_400Regular } from '@expo-google-fonts/vt323';
import { useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider, useToast } from '@/components/Screen';
import { TabBar } from '@/components/TabBar';
import { PText, TText } from '@/components/ui';
import { Welcome } from '@/components/Welcome';
import { getRemindersEnabled, registerForPush, syncReminders } from '@/data/notifications';
import { StoreProvider, useStore } from '@/data/store';
import { C } from '@/theme';

SplashScreen.preventAutoHideAsync();

function Centered({ title, text }: { title: string; text?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14, backgroundColor: C.bg }}>
      <PText style={{ color: C.kibble, fontSize: 12, textAlign: 'center' }}>{title}</PText>
      {text ? <TText style={{ color: C.muted, textAlign: 'center' }}>{text}</TText> : null}
    </View>
  );
}

// mostra erro de salvar (sem net etc) num toast
function ErrorToaster() {
  const { lastError } = useStore();
  const showToast = useToast();
  useEffect(() => { if (lastError) showToast(lastError.message); }, [lastError, showToast]);
  return null;
}

// registra o celular pro push e agenda os lembretes
function NotificationSync() {
  const { house, me, setPushToken } = useStore();
  const meId = me?.id, savedToken = me?.pushToken;
  useEffect(() => {
    if (!meId) return;
    let alive = true;
    registerForPush().then((t) => { if (alive && t && t !== savedToken) setPushToken(t); });
    return () => { alive = false; };
    // só uma vez por sessão
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meId]);
  const slotsKey = useMemo(() => JSON.stringify((house?.slots ?? []).map((s) => [s.time, s.days, s.enabled]).sort()), [house?.slots]);
  useEffect(() => {
    if (!house) return;
    const slots = house.slots;
    // espera o pedido de permissão antes de agendar
    const t = setTimeout(() => { getRemindersEnabled().then((on) => syncReminders(slots, on)); }, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slotsKey, !!house]);
  return null;
}

function Gate() {
  const { configured, ready, house, me } = useStore();
  useEffect(() => { if (ready || !configured) SplashScreen.hideAsync(); }, [ready, configured]);
  if (!configured) return <Centered title="FALTA CONFIGURAR O FIREBASE" text="Cole a configuração do Firebase em src/data/firebaseConfig.ts." />;
  if (!ready) return <Centered title="CARREGANDO A CASA..." />;
  if (!house || !me) return <Welcome />;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <NotificationSync />
      <View style={{ flex: 1 }}><Slot /></View>
      <TabBar />
    </View>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ PressStart2P_400Regular, VT323_400Regular });
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <StoreProvider>
          <ToastProvider>
            <ErrorToaster />
            <Gate />
          </ToastProvider>
        </StoreProvider>
      </View>
    </SafeAreaProvider>
  );
}
