import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { computeReading } from '@/engine/synthesis';
import { dayForecast, addDays, LunarCache, middayUtc } from '@/engine/forecast';
import type { Profile } from '@/storage/profiles';
import type { Settings } from '@/storage/settings';
import { forecastPlaceFor, todayYMD } from './forecastPlace';

const DAYS_AHEAD = 14;

export const notificationsSupported = Platform.OS !== 'web';

export function initNotificationHandler() {
  if (!notificationsSupported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export type ScheduleResult = { ok: true; count: number } | { ok: false; reason: string };

/**
 * Планирует локальные уведомления на ближайшие 14 дней: у каждого дня свой текст.
 * Вызывается при включении, изменении времени и при каждом запуске приложения.
 */
export async function rescheduleDaily(self: Profile | undefined, settings: Settings): Promise<ScheduleResult> {
  if (!notificationsSupported) return { ok: false, reason: 'Уведомления недоступны в браузерной версии.' };
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!settings.notify.enabled) return { ok: true, count: 0 };
    if (!self) return { ok: false, reason: 'Создайте профиль «Я», чтобы получать прогноз.' };
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return { ok: false, reason: 'Разрешите уведомления для приложения в настройках телефона.' };
    if (Platform.OS === 'android') {
      // eslint-disable-next-line import/namespace -- реэкспорт, ESLint его не видит
      await Notifications.setNotificationChannelAsync('daily', { name: 'Прогноз дня', importance: Notifications.AndroidImportance.DEFAULT });
    }
    const reading = computeReading(self.birth);
    const place = forecastPlaceFor(self.birth, settings.forecastCity);
    const start = todayYMD();
    const end = addDays(start, DAYS_AHEAD);
    const cache = new LunarCache(middayUtc(start, place), middayUtc(end, place), place.lat, place.lon);
    const now = Date.now();
    let count = 0;
    for (let i = 0; i <= DAYS_AHEAD; i++) {
      const d = addDays(start, i);
      const when = new Date(d.y, d.m - 1, d.d, settings.notify.hour, settings.notify.minute);
      if (when.getTime() <= now + 60_000) continue;
      const f = dayForecast(reading, d, place, cache);
      await Notifications.scheduleNotificationAsync({
        content: { title: `Ваш день: ${f.overall}/100 — ${f.label.toLowerCase()}`, body: f.short, data: { profileId: self.id } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'daily' },
      });
      count++;
    }
    return { ok: true, count };
  } catch (e) {
    return { ok: false, reason: `Не удалось запланировать уведомления: ${e instanceof Error ? e.message : String(e)}` };
  }
}
