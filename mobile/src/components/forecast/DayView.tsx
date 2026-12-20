import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Card, Eyebrow, P, Row, SectionTitle } from '@/components/ui';
import { FORECAST_SYSTEM_NAMES, type DayForecast, type ForecastSystem } from '@/engine/forecast';
import { BIO_TEXT, SPHERES } from '@/engine/data/forecast';
import { SIGNS } from '@/engine/data/signs';
import { PLANETS } from '@/engine/data/planets';
import { kinName } from '@/engine/tzolkin';
import { C } from '@/theme';
import { BIO_COLORS } from './charts';
import { Bullet, ScoreRing, SphereBar } from './common';

const SYSTEM_ORDER: ForecastSystem[] = ['transits', 'moon', 'vedic', 'tzolkin', 'biorhythms', 'numerology', 'bazi'];
const SYSTEM_ICON: Record<ForecastSystem, string> = { transits: '☉', moon: '☽', biorhythms: '∿', numerology: '№', bazi: '☯', vedic: 'ॐ', tzolkin: '◈' };

function effectTone(f: { effect: Record<string, number | undefined> }) {
  const s = Object.values(f.effect).reduce<number>((a, b) => a + (b ?? 0), 0);
  return s > 1 ? C.ok : s < -1 ? C.danger : C.faint;
}

export function DayView({ f, aiSlot }: { f: DayForecast; aiSlot?: ReactNode }) {
  return (
    <>
      <Card strong style={{ gap: 14 }}>
        <Row gap={16} style={{ alignItems: 'center' }}>
          <ScoreRing value={f.overall} size={112} label="из 100" />
          <View style={{ flex: 1, gap: 4 }}>
            <Eyebrow>Индекс дня</Eyebrow>
            <Text style={{ color: C.goldLight, fontSize: 22, fontWeight: '700' }}>{f.label}</Text>
            <Text style={{ color: C.muted, fontSize: 13 }}>
              {f.moon.lunarDay}-й лунный день · {f.moon.phase.name.toLowerCase()} · Луна в знаке {SIGNS[f.moon.sign].name}
            </Text>
            <Text style={{ color: C.muted, fontSize: 13 }}>
              Кин {f.kin.kin} · {kinName(f.kin)}
            </Text>
          </View>
        </Row>
        <View style={{ gap: 10 }}>
          {SPHERES.map((s) => (
            <SphereBar key={s.key} icon={s.icon} label={s.label} value={f.spheres[s.key]} />
          ))}
        </View>
        <P>{f.summary}</P>
      </Card>

      {aiSlot}

      <Card style={{ gap: 10 }}>
        <SectionTitle title="Что делать" icon="✓" />
        {f.doList.map((t) => (
          <Bullet key={t} color={C.ok} sign="+">
            {t}
          </Bullet>
        ))}
        <View style={{ height: 4 }} />
        <SectionTitle title="Чего избегать" icon="✕" />
        {f.avoidList.map((t) => (
          <Bullet key={t} color={C.danger} sign="−">
            {t}
          </Bullet>
        ))}
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Согласие систем" icon="⚖" />
        <Row gap={6} style={{ height: 10 }}>
          {Array.from({ length: f.agreement.total }, (_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 10,
                borderRadius: 5,
                backgroundColor: i < f.agreement.positive ? C.ok : i >= f.agreement.total - f.agreement.negative ? C.danger : C.faint,
              }}
            />
          ))}
        </Row>
        <Text style={{ color: C.muted, fontSize: 12 }}>
          За день: {f.agreement.positive} · против: {f.agreement.negative} · нейтрально: {f.agreement.total - f.agreement.positive - f.agreement.negative}
        </Text>
        <P small>{f.agreement.text}</P>
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionTitle title="Биоритмы" icon="∿" />
        {f.bio.map((b) => (
          <View key={b.key} style={{ gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: C.text, fontSize: 14 }}>{BIO_TEXT[b.key].name}</Text>
              <Text style={{ color: b.critical ? C.danger : C.muted, fontSize: 13, fontWeight: '600' }}>
                {b.critical ? 'критический день' : `${b.value > 0 ? '+' : ''}${Math.round(b.value * 100)}%`}
              </Text>
            </Row>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.07)', flexDirection: 'row' }}>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                {b.value < 0 && <View style={{ width: `${-b.value * 100}%`, height: 8, borderRadius: 4, backgroundColor: BIO_COLORS[b.key], opacity: 0.55 }} />}
              </View>
              <View style={{ width: 2, backgroundColor: C.faint }} />
              <View style={{ flex: 1 }}>
                {b.value > 0 && <View style={{ width: `${b.value * 100}%`, height: 8, borderRadius: 4, backgroundColor: BIO_COLORS[b.key] }} />}
              </View>
            </View>
          </View>
        ))}
      </Card>

      {f.retrogrades.length > 0 && (
        <Card style={{ gap: 6 }}>
          <SectionTitle title="Ретроградные планеты" icon="℞" />
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {f.retrogrades.map((k) => (
              <Text key={k} style={{ color: C.text, fontSize: 14 }}>
                {PLANETS[k].glyph} {PLANETS[k].name}
              </Text>
            ))}
          </Row>
        </Card>
      )}

      <Eyebrow style={{ marginTop: 6 }}>Из чего сложился прогноз</Eyebrow>
      {SYSTEM_ORDER.map((sys) => {
        const list = f.factors.filter((x) => x.system === sys);
        if (!list.length) return null;
        return (
          <Card key={sys} style={{ gap: 10 }}>
            <SectionTitle title={FORECAST_SYSTEM_NAMES[sys]} icon={SYSTEM_ICON[sys]} />
            {list.map((x, i) => (
              <View key={i} style={{ gap: 3, borderLeftWidth: 2, borderLeftColor: effectTone(x), paddingLeft: 12 }}>
                <Text style={{ color: C.text, fontWeight: '700', fontSize: 14 }}>{x.title}</Text>
                <P small>{x.text}</P>
              </View>
            ))}
          </Card>
        );
      })}
    </>
  );
}
