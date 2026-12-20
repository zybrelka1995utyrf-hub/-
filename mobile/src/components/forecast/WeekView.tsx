import { Pressable, Text, View } from 'react-native';
import { Card, P, SectionTitle } from '@/components/ui';
import { weekday, type WeekForecast, type YMD } from '@/engine/forecast';
import { SPHERES } from '@/engine/data/forecast';
import { C } from '@/theme';
import { Bullet, fmtDay, scoreColor, WEEKDAYS, WEEKDAYS_LONG } from './common';

export function WeekView({ w, today, onDay }: { w: WeekForecast; today: YMD; onDay: (d: YMD) => void }) {
  const isToday = (d: YMD) => d.y === today.y && d.m === today.m && d.d === today.d;
  return (
    <>
      <Card strong style={{ gap: 12 }}>
        <SectionTitle title="Неделя" subtitle={`Средний индекс ${w.average}/100. Нажмите на день, чтобы открыть подробности.`} icon="▦" />
        <View style={{ flexDirection: 'row', gap: 6, height: 170, alignItems: 'flex-end' }}>
          {w.days.map((d) => {
            const h = Math.max(10, ((d.overall - 15) / 70) * 120);
            return (
              <Pressable
                key={d.date.d}
                onPress={() => onDay(d.date)}
                style={{ flex: 1, alignItems: 'center', gap: 4 }}
                accessibilityRole="button"
                accessibilityLabel={`${WEEKDAYS_LONG[weekday(d.date)]}, ${fmtDay(d.date)}: ${d.overall}`}
              >
                <Text style={{ color: C.text, fontSize: 12, fontWeight: '600' }}>{d.overall}</Text>
                <View style={{ width: '70%', height: h, borderRadius: 6, backgroundColor: scoreColor(d.overall) }} />
                <Text style={{ color: isToday(d.date) ? C.gold : C.muted, fontSize: 12, fontWeight: isToday(d.date) ? '700' : '400' }}>{WEEKDAYS[weekday(d.date)]}</Text>
                <Text style={{ color: isToday(d.date) ? C.gold : C.faint, fontSize: 11 }}>{d.date.d}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionTitle title="Лучший и трудный дни" icon="☆" />
        <Pressable onPress={() => onDay(w.best.date)} style={{ gap: 3, borderLeftWidth: 2, borderLeftColor: C.ok, paddingLeft: 12 }}>
          <Text style={{ color: C.text, fontWeight: '700' }}>
            Лучший: {WEEKDAYS_LONG[weekday(w.best.date)]}, {fmtDay(w.best.date)} — {w.best.overall}
          </Text>
          <P small>{w.best.short}</P>
        </Pressable>
        <Pressable onPress={() => onDay(w.worst.date)} style={{ gap: 3, borderLeftWidth: 2, borderLeftColor: C.danger, paddingLeft: 12 }}>
          <Text style={{ color: C.text, fontWeight: '700' }}>
            Трудный: {WEEKDAYS_LONG[weekday(w.worst.date)]}, {fmtDay(w.worst.date)} — {w.worst.overall}
          </Text>
          <P small>{w.worst.short}</P>
        </Pressable>
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Когда что удаётся лучше" icon="◈" />
        {w.sphereBest.map((s) => {
          const meta = SPHERES.find((x) => x.key === s.sphere)!;
          return (
            <Bullet key={s.sphere} sign={meta.icon}>
              {`${meta.label}: ${WEEKDAYS_LONG[weekday(s.day.date)]}, ${fmtDay(s.day.date)} (${s.day.spheres[s.sphere]})`}
            </Bullet>
          );
        })}
      </Card>

      <Card style={{ gap: 0, paddingVertical: 6 }}>
        {w.days.map((d, i) => (
          <Pressable key={i} onPress={() => onDay(d.date)} style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.border }}>
            <View style={{ width: 44, alignItems: 'center' }}>
              <Text style={{ color: scoreColor(d.overall), fontSize: 20, fontWeight: '600' }}>{d.overall}</Text>
              <Text style={{ color: C.muted, fontSize: 11 }}>{WEEKDAYS[weekday(d.date)]}, {d.date.d}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: C.text, fontWeight: '700', fontSize: 14 }}>{d.label}</Text>
              <Text style={{ color: C.muted, fontSize: 13, lineHeight: 19 }}>{d.short}</Text>
            </View>
          </Pressable>
        ))}
      </Card>
    </>
  );
}
