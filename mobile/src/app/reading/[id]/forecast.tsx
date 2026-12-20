import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Card, Disclaimer, P, Row, Screen, Segmented } from '@/components/ui';
import { DayView } from '@/components/forecast/DayView';
import { DayAiText } from '@/components/ai/DayAiText';
import { WeekView } from '@/components/forecast/WeekView';
import { MonthView } from '@/components/forecast/MonthView';
import { YearView } from '@/components/forecast/YearView';
import { capitalize, fmtDay, MONTHS, parseYmd, sameDay, WEEKDAYS_LONG, ymdKey } from '@/components/forecast/common';
import { useReading } from '@/hooks/useReading';
import { useDeferredCompute } from '@/hooks/useDeferred';
import { addDays, dayForecast, daysInMonth, monthForecast, weekday, weekForecast, yearForecast, type YMD } from '@/engine/forecast';
import { forecastPlaceFor, todayYMD } from '@/lib/forecastPlace';
import { useSettings } from '@/storage/settings';
import { C } from '@/theme';

type Mode = 'day' | 'week' | 'month' | 'year';
const MODES: { key: Mode; label: string }[] = [
  { key: 'day', label: 'День' },
  { key: 'week', label: 'Неделя' },
  { key: 'month', label: 'Месяц' },
  { key: 'year', label: 'Год' },
];

function shift(mode: Mode, d: YMD, dir: 1 | -1): YMD {
  if (mode === 'day') return addDays(d, dir);
  if (mode === 'week') return addDays(d, 7 * dir);
  if (mode === 'month') {
    const m0 = d.m - 1 + dir;
    const y = d.y + Math.floor(m0 / 12);
    const m = ((m0 % 12) + 12) % 12 + 1;
    return { y, m, d: Math.min(d.d, daysInMonth(y, m)) };
  }
  const y = d.y + dir;
  return { y, m: d.m, d: Math.min(d.d, daysInMonth(y, d.m)) };
}

function periodTitle(mode: Mode, d: YMD, today: YMD) {
  if (mode === 'day') {
    const rel = sameDay(d, today) ? 'Сегодня, ' : sameDay(d, addDays(today, 1)) ? 'Завтра, ' : sameDay(d, addDays(today, -1)) ? 'Вчера, ' : '';
    return `${rel}${fmtDay(d)}${d.y !== today.y ? ` ${d.y}` : ''}`;
  }
  if (mode === 'week') {
    const s = addDays(d, -weekday(d));
    const e = addDays(s, 6);
    return `${s.d}${s.m !== e.m ? ` ${fmtDay(s).split(' ')[1]}` : ''} — ${fmtDay(e)}`;
  }
  if (mode === 'month') return `${capitalize(MONTHS[d.m - 1])} ${d.y}`;
  return `${d.y} год`;
}

export default function ForecastScreen() {
  const params = useLocalSearchParams<{ id: string; mode?: string; date?: string }>();
  const { profile, reading } = useReading(params.id);
  const { settings } = useSettings();
  const today = todayYMD();
  const [mode, setMode] = useState<Mode>((MODES.find((m) => m.key === params.mode)?.key as Mode) ?? 'day');
  const [date, setDate] = useState<YMD>(parseYmd(params.date) ?? today);
  const { width } = useWindowDimensions();
  const inner = Math.max(240, Math.min(width, 720) - 64);

  const place = useMemo(
    () => (profile ? forecastPlaceFor(profile.birth, settings.forecastCity) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profile?.id, profile?.updatedAt, settings.forecastCity?.name],
  );

  const weekStart = addDays(date, -weekday(date));
  const key =
    `${profile?.id}:${profile?.updatedAt}:${place?.name}:${mode}:` +
    (mode === 'day' ? ymdKey(date) : mode === 'week' ? ymdKey(weekStart) : mode === 'month' ? `${date.y}-${date.m}` : `${date.y}`);

  const result = useDeferredCompute(key, () => {
    if (!reading || !place) return null;
    if (mode === 'day') return { mode, data: dayForecast(reading, date, place) } as const;
    if (mode === 'week') return { mode, data: weekForecast(reading, weekStart, place) } as const;
    if (mode === 'month') return { mode, data: monthForecast(reading, date.y, date.m, place) } as const;
    return { mode, data: yearForecast(reading, date.y, place) } as const;
  });

  if (!profile || !reading || !place) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Прогноз' }} />
        <P>Профиль не найден.</P>
      </Screen>
    );
  }

  const openDay = (d: YMD) => {
    setDate(d);
    setMode('day');
  };
  const r = result.value;
  const isCurrent =
    mode === 'day' ? sameDay(date, today) : mode === 'week' ? sameDay(weekStart, addDays(today, -weekday(today))) : mode === 'month' ? date.y === today.y && date.m === today.m : date.y === today.y;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: `Прогноз · ${profile.birth.firstName}`,
          headerRight: () => (
            <Pressable onPress={() => router.push('/settings')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Настройки прогноза">
              <Text style={{ color: C.gold, fontSize: 20, paddingHorizontal: 8 }}>⚙</Text>
            </Pressable>
          ),
        }}
      />
      <Segmented options={MODES} value={mode} onChange={setMode} />

      <Card style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8 }}>
        <Pressable onPress={() => setDate(shift(mode, date, -1))} hitSlop={10} style={{ padding: 8 }} accessibilityRole="button" accessibilityLabel="Назад">
          <Text style={{ color: C.gold, fontSize: 26, lineHeight: 28 }}>‹</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{periodTitle(mode, date, today)}</Text>
          {mode === 'day' && <Text style={{ color: C.muted, fontSize: 12 }}>{WEEKDAYS_LONG[weekday(date)]}</Text>}
          {!isCurrent && (
            <Pressable onPress={() => setDate(today)} hitSlop={8} accessibilityRole="button">
              <Text style={{ color: C.gold, fontSize: 12, fontWeight: '700' }}>к сегодняшнему дню</Text>
            </Pressable>
          )}
        </View>
        <Pressable onPress={() => setDate(shift(mode, date, 1))} hitSlop={10} style={{ padding: 8 }} accessibilityRole="button" accessibilityLabel="Вперёд">
          <Text style={{ color: C.gold, fontSize: 26, lineHeight: 28 }}>›</Text>
        </Pressable>
      </Card>

      {!r ? (
        <Card style={{ alignItems: 'center', paddingVertical: 40, gap: 10 }}>
          {result.error ? (
            <P style={{ color: C.danger }}>Ошибка расчёта: {result.error}</P>
          ) : (
            <>
              <ActivityIndicator color={C.gold} />
              <Text style={{ color: C.muted }}>{mode === 'year' ? 'Считаем транзиты года…' : 'Считаем…'}</Text>
            </>
          )}
        </Card>
      ) : r.mode === 'day' ? (
        <DayView f={r.data} aiSlot={<DayAiText key={`${r.data.date.y}-${r.data.date.m}-${r.data.date.d}`} f={r.data} reading={reading} profileId={profile.id} />} />
      ) : r.mode === 'week' ? (
        <WeekView w={r.data} today={today} onDay={openDay} />
      ) : r.mode === 'month' ? (
        <MonthView m={r.data} today={today} place={place} width={inner} onDay={openDay} />
      ) : (
        <YearView
          y={r.data}
          width={inner}
          onMonth={(m) => {
            setDate({ y: date.y, m, d: 1 });
            setMode('month');
          }}
        />
      )}

      <Row style={{ justifyContent: 'center' }}>
        <Text style={{ color: C.faint, fontSize: 12, textAlign: 'center' }}>
          Место для расчёта: {place.name}
          {settings.forecastCity ? '' : ' (место рождения)'} · изменить в настройках
        </Text>
      </Row>
      <Disclaimer />
    </Screen>
  );
}
