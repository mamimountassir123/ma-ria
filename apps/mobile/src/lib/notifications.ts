import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { buildNotification, evaluateRule, isQuietTime, type Lang } from '@bhar/core';
import { config } from './config';
import type { Backend } from './backend';
import { loadForecast } from './marine';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Registers the Expo push token for this device (Android/iOS). Web uses in-app notifications. */
export async function registerForPush(backend: Backend): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('safety', { name: 'Sécurité', importance: Notifications.AndroidImportance.HIGH });
    await Notifications.setNotificationChannelAsync('default', { name: 'Conditions', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const { status: existing } = await Notifications.getPermissionsAsync();
  let status = existing;
  if (existing !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return null;
  const projectId = config.easProjectId || (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
  if (!projectId) return null; // requires an EAS project id (see docs/DEPLOYMENT.md)
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await backend.registerPushToken(token, Platform.OS as 'ios' | 'android');
  return token;
}

/**
 * Demo / offline fallback: evaluates the user's rules on-device and creates in-app notifications
 * (and a local notification on mobile). In production the server job `alerts-dispatch` does this.
 */
export async function evaluateRulesLocally(backend: Backend, lang: Lang): Promise<number> {
  const rules = await backend.listAlertRules();
  let created = 0;
  for (const r of rules.filter((x) => x.enabled)) {
    try {
      const f = await loadForecast(r.lat, r.lon);
      if (isQuietTime(r, Date.now(), f.utcOffsetSeconds)) continue;
      for (const m of evaluateRule(f, r).slice(0, 2)) {
        const n = buildNotification(r, m, lang);
        const ok = await backend.addLocalNotification({ kind: `alert_${m.kind}`, title: n.title, body: n.body, data: n.data, dedup_key: m.dedupKey });
        if (ok) {
          created++;
          if (Platform.OS !== 'web') {
            await Notifications.scheduleNotificationAsync({ content: { title: n.title, body: n.body, data: n.data }, trigger: null }).catch(() => {});
          }
        }
      }
    } catch { /* no data → no alert */ }
  }
  return created;
}
