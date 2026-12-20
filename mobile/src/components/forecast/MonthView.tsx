import { Pressable, Text, View } from 'react-native';
import { Card, P, Row, SectionTitle } from '@/components/ui';
import { transitTitle, weekday, type ForecastPlace, type MonthForecast, type YMD } from '@/engine/forecast';
import { BIO_TEXT, PERSONAL_MONTH } from '@/engine/data/forecast';
import { C } from '@/theme';
import { BIO_COLORS, BioChart, Legend } from './charts';
import { fmtDay, fmtDayShort, heatColor, MONTHS, WEEKDAYS } from './common';

const QUARTERS = ['🌑 Новолуние', '🌓 Первая четверть', '🌕 Полнолуние', '🌗 Последняя четверть'];

export function MonthView({ m, today, place, width, onDay }: { m: MonthForecast; today: YMD; place: ForecastPlace; width: number; onDay: (d: YMD) => void }) {
  const lead = weekday({ y: m.year, m: m.month, d: 1 });
  const cells: (MonthForecast['days'][number] | null)[] = [...Array(lead).fill(null), ...m.days];
  while (cells.length % 7) cells.push(null);
  const lo = Math.min(...m.days.map((d) => d.overall));
  const hi = Math.max(...m.days.map((d) => d.overall));
  const isToday = (d: YMD) => d.y === today.y && d.m === today.m && d.d === today.d;
  const todayIdx = today.y === m.year && today.m === m.month ? today.d - 1 : undefined;
  const localDay = (t: Date) => {
    const local = new Date(t.getTime() + place.offsetAt({ y: m.year, m: m.month, d: 15 }) * 3600_000);
    return { y: local.getUTCFullYear(), m: local.getUTCMonth() + 1, d: local.getUTCDate(), hh: local.getUTCHours(), mm: local.getUTCMinutes() };
  };
  return (
    <>
      <Card strong style={{ gap: 10 }}>
        <SectionTitle title={`${MONTHS[m.month - 1][0].toUpperCase()}${MONTHS[m.month - 1].slice(1)} ${m.year}`} subtitle={`Средний индекс ${m.average}/100. Нажмите на число — откроется прогноз дня.`} icon="▦" />
        <View style={{ flexDirection: 'row' }}>
          {WEEKDAYS.map((w) => (
            <Text key={w} style={{ flex: 1, textAlign: 'center', color: C.muted, fontSize: 12 }}>
              {w}
            </Text>
          ))}
        </View>
        {Array.from({ length: cells.length / 7 }, (_, row) => (
          <View key={row} style={{ flexDirection: 'row', gap: 4 }}>
            {cells.slice(row * 7, row * 7 + 7).map((c, i) =>
              c ? (
                <Pressable
                  key={i}
                  onPress={() => onDay(c.date)}
                  accessibilityRole="button"
                  accessibilityLabel={`${fmtDay(c.date)}: ${c.overall}`}
                  style={{
                    flex: 1,
                    aspectRatio: 1,
                    borderRadius: 8,
                    backgroundColor: heatColor(c.overall, lo, hi),
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: isToday(c.date) ? 2 : 0,
                    borderColor: '#FFFFFF',
                  }}
                >
                  <Text style={{ color: '#0A0918', fontWeight: '700', fontSize: 14 }}>{c.date.d}</Text>
                  <Text style={{ color: '#0A0918', fontSize: 10 }}>{c.overall}</Text>
                </Pressable>
              ) : (
                <View key={i} style={{ flex: 1 }} />
              ),
            )}
          </View>
        ))}
        <Legend items={[{ color: '#6FC79A', label: `лучшие (до ${hi})` }, { color: C.gold, label: 'средние' }, { color: '#D9667F', label: `трудные (от ${lo})` }]} />
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Личный месяц ${m.personalMonth}`} icon="№" />
        <P small>{PERSONAL_MONTH[m.personalMonth]}</P>
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Лучшие и трудные дни" icon="☆" />
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {m.best.map((d) => (
            <Pressable key={d.date.d} onPress={() => onDay(d.date)} style={{ borderWidth: 1, borderColor: C.ok, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: C.ok, fontSize: 13 }}>
                {fmtDay(d.date)} · {d.overall}
              </Text>
            </Pressable>
          ))}
        </Row>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {m.worst.map((d) => (
            <Pressable key={d.date.d} onPress={() => onDay(d.date)} style={{ borderWidth: 1, borderColor: C.danger, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: C.danger, fontSize: 13 }}>
                {fmtDay(d.date)} · {d.overall}
              </Text>
            </Pressable>
          ))}
        </Row>
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Фазы Луны" icon="☽" />
        {m.quarters.map((q) => {
          const l = localDay(q.date);
          return (
            <Row key={q.date.getTime()} style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: C.text, fontSize: 14 }}>{QUARTERS[q.quarter]}</Text>
              <Text style={{ color: C.muted, fontSize: 14 }}>
                {fmtDay(l)}, {String(l.hh).padStart(2, '0')}:{String(l.mm).padStart(2, '0')}
              </Text>
            </Row>
          );
        })}
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionTitle title="Точные транзиты месяца" subtitle="Дни, когда аспект планеты к вашей карте становится точным" icon="☉" />
        {m.transits.length === 0 && <P small muted>В этом месяце точных транзитов к карте нет.</P>}
        {m.transits.map((t, i) => (
          <Pressable key={i} onPress={() => onDay(t.date)} style={{ flexDirection: 'row', gap: 10 }}>
            <Text style={{ color: C.gold, width: 52, fontSize: 13, fontWeight: '600' }}>{fmtDayShort(t.date)}</Text>
            <Text style={{ color: t.nature > 0 ? C.ok : t.nature < 0 ? C.danger : C.text, fontSize: 14, flex: 1, lineHeight: 20 }}>{transitTitle(t)}</Text>
          </Pressable>
        ))}
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionTitle title="Биоритмы месяца" subtitle="Выше линии — подъём, ниже — спад; пересечение линии — критический день" icon="∿" />
        <BioChart
          width={width}
          marker={todayIdx}
          series={(Object.keys(BIO_COLORS) as (keyof typeof BIO_COLORS)[]).map((k) => ({ key: k, values: m.days.map((d) => d.bio.find((b) => b.key === k)!.value) }))}
        />
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ color: C.faint, fontSize: 11 }}>1</Text>
          <Text style={{ color: C.faint, fontSize: 11 }}>{m.days.length}</Text>
        </Row>
        <Legend items={(Object.keys(BIO_COLORS) as (keyof typeof BIO_COLORS)[]).map((k) => ({ color: BIO_COLORS[k], label: BIO_TEXT[k].name }))} />
      </Card>
    </>
  );
}
