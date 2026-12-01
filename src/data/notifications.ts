import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { toMin } from './schedule';
import type { Slot } from './types';

// refeicoes = push pros outros quando alguém serve (vai pelo servidor do expo)
// lembretes = notificação local nos horários
export const CH_MEALS = 'refeicoes';
export const CH_REMINDERS = 'lembretes';
const REMINDERS_KEY = 'reminders-enabled';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

async function ensureChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CH_MEALS, {
    name: 'Refeições dos gatos',
    description: 'Quando alguém da casa serve a Pinguinha e o Jacks',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 120, 200],
    lightColor: '#FFCC4D',
  });
  await Notifications.setNotificationChannelAsync(CH_REMINDERS, {
    name: 'Lembretes de horário',
    description: 'Na hora de cada refeição do cronograma',
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: '#FFCC4D',
  });
}

export async function registerForPush(): Promise<string | null> {
  try {
    await ensureChannels();
    if (!Device.isDevice) return null;
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return null;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return data;
  } catch (e) {
    console.warn('[push] register failed', e);
    return null;
  }
}

// se der erro aqui só loga, não pode travar o registro
export async function sendPush(tokens: string[], title: string, body: string) {
  const to = [...new Set(tokens.filter((t) => /^Expo(nent)?PushToken\[.+\]$/.test(t)))];
  if (!to.length) return;
  try {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(to.map((t) => ({ to: t, title, body, sound: 'default', priority: 'high', channelId: CH_MEALS }))),
    });
    if (!res.ok) console.warn('[push] send failed', res.status, await res.text());
  } catch (e) {
    console.warn('[push] send failed', e);
  }
}

// ---- lembretes ----

export async function getRemindersEnabled() {
  try { return (await AsyncStorage.getItem(REMINDERS_KEY)) !== 'off'; } catch { return true; }
}
export async function setRemindersEnabled(on: boolean) {
  try { await AsyncStorage.setItem(REMINDERS_KEY, on ? 'on' : 'off'); } catch { /* fica o padrão */ }
}

// apaga tudo e agenda de novo
export async function syncReminders(slots: Slot[], enabled: boolean) {
  try {
    await ensureChannels();
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!enabled) return;
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    const content = {
      title: '⏰ Hora da ração!',
      body: 'Abra o Diário da Tigela e veja se alguém já serviu antes de encher a tigela.',
      sound: 'default',
    };
    for (const s of slots) {
      if (!s.enabled || !s.days.length) continue;
      const m = toMin(s.time);
      const hour = Math.floor(m / 60), minute = m % 60;
      if (s.days.length === 7) {
        await Notifications.scheduleNotificationAsync({
          content, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CH_REMINDERS },
        });
      } else {
        for (const d of s.days) {
          await Notifications.scheduleNotificationAsync({
            content,
            // no expo domingo = 1
            trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: d + 1, hour, minute, channelId: CH_REMINDERS },
          });
        }
      }
    }
  } catch (e) {
    console.warn('[push] reminders failed', e);
  }
}
