import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Eyebrow, Field, P, Row, Screen, Toggle } from '@/components/ui';
import { searchCities } from '@/data/cities';
import { useSettings } from '@/storage/settings';
import { useProfiles } from '@/storage/profiles';
import { notificationsSupported, rescheduleDaily } from '@/lib/notifications';
import { C } from '@/theme';

const pad = (n: number) => String(n).padStart(2, '0');
const maskTime = (s: string) => {
  const d = s.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
};
const PRESETS = [
  [7, 0],
  [8, 0],
  [9, 0],
  [10, 0],
] as const;

export default function SettingsScreen() {
  const { settings, update } = useSettings();
  const { profiles } = useProfiles();
  const self = profiles.find((p) => p.relation === 'self');
  const [query, setQuery] = useState('');
  const results = useMemo(() => (query.trim() ? searchCities(query) : []), [query]);
  const [time, setTime] = useState(`${pad(settings.notify.hour)}:${pad(settings.notify.minute)}`);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const applyNotify = async (patch: Partial<typeof settings.notify>) => {
    setBusy(true);
    const next = await update({ notify: { ...settings.notify, ...patch } });
    const res = await rescheduleDaily(self, next);
    setBusy(false);
    if (!res.ok) {
      setStatus({ ok: false, text: res.reason });
      if (next.notify.enabled) await update({ notify: { ...next.notify, enabled: false } });
    } else {
      setStatus(
        next.notify.enabled
          ? { ok: true, text: `Готово: ежедневно в ${pad(next.notify.hour)}:${pad(next.notify.minute)}. Запланировано дней: ${res.count}. Расписание обновляется при каждом открытии приложения.` }
          : { ok: true, text: 'Уведомления выключены.' },
      );
    }
  };

  const tm = /^(\d{2}):(\d{2})$/.exec(time);
  const timeValid = !!tm && +tm[1] < 24 && +tm[2] < 60;
  const timeChanged = timeValid && (+tm![1] !== settings.notify.hour || +tm![2] !== settings.notify.minute);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Настройки' }} />

      <Card style={{ gap: 12 }}>
        <Eyebrow>Город для прогнозов</Eyebrow>
        <P small muted>
          От места зависят лунный день (восход Луны) и время суток. Если вы живёте не там, где родились, укажите текущий город.
        </P>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>
              {settings.forecastCity ? settings.forecastCity.name : 'Место рождения профиля'}
            </Text>
            <Text style={{ color: C.muted, fontSize: 12 }}>
              {settings.forecastCity ? settings.forecastCity.region : 'у каждого профиля — свой город рождения'}
            </Text>
          </View>
          {settings.forecastCity && (
            <Pressable onPress={() => update({ forecastCity: null }).then((n) => rescheduleDaily(self, n))} hitSlop={8} accessibilityRole="button">
              <Text style={{ color: C.gold, fontWeight: '700' }}>Сбросить</Text>
            </Pressable>
          )}
        </Row>
        <Field label="Найти город" value={query} onChangeText={setQuery} placeholder="Например, Москва" autoCorrect={false} />
        {results.length > 0 && (
          <View style={{ borderRadius: 10, borderWidth: 1, borderColor: C.border, overflow: 'hidden' }}>
            {results.map((c, i) => (
              <Pressable
                key={`${c.name}-${c.region}`}
                onPress={async () => {
                  const n = await update({ forecastCity: c });
                  setQuery('');
                  rescheduleDaily(self, n);
                }}
                style={({ pressed }) => ({ padding: 12, backgroundColor: pressed ? C.goldSoft : 'rgba(10,9,24,0.6)', borderTopWidth: i ? 1 : 0, borderTopColor: C.border })}
              >
                <Text style={{ color: C.text, fontSize: 15 }}>{c.name}</Text>
                <Text style={{ color: C.muted, fontSize: 12 }}>{c.region}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </Card>

      <Card style={{ gap: 12 }}>
        <Eyebrow>Утреннее уведомление</Eyebrow>
        <P small muted>
          Каждый день в выбранное время — индекс дня и короткая подсказка для профиля «Я». Всё считается на телефоне, без интернета.
        </P>
        {!notificationsSupported ? (
          <P small style={{ color: C.danger }}>В браузерной версии уведомления недоступны — откройте приложение на телефоне.</P>
        ) : (
          <>
            <Toggle label="Присылать прогноз дня" value={settings.notify.enabled} onChange={(v) => !busy && applyNotify({ enabled: v })} />
            {!self && <P small style={{ color: C.danger }}>Сначала создайте профиль с отметкой «Я».</P>}
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              {PRESETS.map(([h, m]) => {
                const active = settings.notify.hour === h && settings.notify.minute === m;
                return (
                  <Pressable
                    key={h}
                    onPress={() => {
                      setTime(`${pad(h)}:${pad(m)}`);
                      applyNotify({ hour: h, minute: m });
                    }}
                    style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: active ? C.gold : C.border, backgroundColor: active ? C.goldSoft : 'transparent' }}
                  >
                    <Text style={{ color: active ? C.goldLight : C.text, fontWeight: '600' }}>
                      {pad(h)}:{pad(m)}
                    </Text>
                  </Pressable>
                );
              })}
            </Row>
            <Field
              label="Или своё время"
              value={time}
              onChangeText={(s) => setTime(maskTime(s))}
              keyboardType="number-pad"
              placeholder="ЧЧ:ММ"
              maxLength={5}
              error={time.length === 5 && !timeValid ? 'Формат ЧЧ:ММ (24 часа)' : null}
            />
            {timeChanged && <Button title="Сохранить время" variant="ghost" disabled={busy} onPress={() => applyNotify({ hour: +tm![1], minute: +tm![2] })} />}
            {status && <P small style={{ color: status.ok ? C.ok : C.danger }}>{status.text}</P>}
            <P small muted>
              Если приложение запущено через Expo Go, уведомления могут работать с ограничениями (особенно на Android). В собранной версии
              приложения они работают полностью. Тексты обновляются при каждом открытии приложения — на 14 дней вперёд.
            </P>
          </>
        )}
      </Card>
    </Screen>
  );
}
