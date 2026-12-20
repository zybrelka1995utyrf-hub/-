import { router, Stack } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, Disclaimer, Eyebrow, H1, H2, P, Row, Screen } from '@/components/ui';
import { RELATIONS, useProfiles, type Profile } from '@/storage/profiles';
import { planetLongitude, signOf } from '@/engine/astro';
import { SIGNS } from '@/engine/data/signs';
import { birthUtc } from '@/engine/util';
import { formatDateShort, fullName } from '@/lib/format';
import { C, F } from '@/theme';
import { useSettings } from '@/storage/settings';
import { useDeferredCompute } from '@/hooks/useDeferred';
import { computeReading } from '@/engine/synthesis';
import { dayForecast } from '@/engine/forecast';
import { SPHERES } from '@/engine/data/forecast';
import { forecastPlaceFor, todayYMD } from '@/lib/forecastPlace';
import { ScoreRing, scoreColor } from '@/components/forecast/common';

const SYSTEMS_PREVIEW = ['Астрология', 'Джйотиш', 'Нумерология', 'Матрица судьбы', 'Китайский гороскоп', 'Ба Цзы', 'Фэн-шуй', 'Каббала', 'Дизайн человека', 'Цолькин', 'Девять звёзд Ки', 'Ло Шу'];

const SOON = [
  { icon: '♡', title: 'Совместимость и фэн-шуй дома', text: 'пары и планировка жилья', stage: 'этап 5' },
];

function TodayCard({ p }: { p: Profile }) {
  const { settings } = useSettings();
  const today = todayYMD();
  const key = `${p.id}:${p.updatedAt}:${settings.forecastCity?.name}:${today.y}-${today.m}-${today.d}`;
  const { value: f } = useDeferredCompute(key, () => dayForecast(computeReading(p.birth), today, forecastPlaceFor(p.birth, settings.forecastCity)));
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/reading/[id]/forecast', params: { id: p.id } })}
      accessibilityRole="button"
      accessibilityLabel="Открыть прогноз на сегодня"
      style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
    >
      <Card strong style={{ gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Eyebrow style={{ flex: 1 }}>Ваш день · {formatToday()}</Eyebrow>
          <Text style={{ color: C.gold, fontWeight: '700', fontSize: 13 }} numberOfLines={1}>Прогноз →</Text>
        </Row>
        {f ? (
          <Row gap={16} style={{ alignItems: 'center' }}>
            <ScoreRing value={f.overall} size={86} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: C.goldLight, fontSize: 19, fontWeight: '700' }}>{f.label}</Text>
              <Text style={{ color: C.text, fontSize: 14, lineHeight: 20 }}>{f.short}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>
                ☽ {f.moon.phase.name} · Луна в знаке {SIGNS[f.moon.sign].name}
              </Text>
            </View>
          </Row>
        ) : (
          <View style={{ height: 86, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={C.gold} />
          </View>
        )}
        {f && (
          <Row gap={6} style={{ justifyContent: 'space-between' }}>
            {SPHERES.map((s) => (
              <View key={s.key} style={{ alignItems: 'center', flex: 1 }}>
                <Text style={{ color: scoreColor(f.spheres[s.key]), fontSize: 16, fontWeight: '600' }}>{f.spheres[s.key]}</Text>
                <Text style={{ color: C.muted, fontSize: 11 }}>{s.label}</Text>
              </View>
            ))}
          </Row>
        )}
      </Card>
    </Pressable>
  );
}

const formatToday = () => new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' });

function ProfileCard({ p }: { p: Profile }) {
  const sun = SIGNS[signOf(planetLongitude('sun', birthUtc(p.birth)))];
  const rel = RELATIONS.find((r) => r.key === p.relation)!.label;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/reading/[id]', params: { id: p.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Открыть разбор: ${fullName(p.birth)}`}
      style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
    >
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: C.borderStrong, backgroundColor: C.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: C.goldLight, fontSize: 24 }}>{sun.glyph}</Text>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Row gap={8}>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: '700', flexShrink: 1 }} numberOfLines={1}>
              {p.birth.firstName} {p.birth.lastName}
            </Text>
            <Chip label={rel} tone={p.relation === 'self' ? 'gold' : 'violet'} style={{ paddingVertical: 2, paddingHorizontal: 8 }} />
          </Row>
          <Text style={{ color: C.muted, fontSize: 13 }}>
            {formatDateShort(p.birth)} · {sun.name} · {p.birth.place.name}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push({ pathname: '/profile', params: { id: p.id } })}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Редактировать профиль"
          style={{ padding: 6 }}
        >
          <Text style={{ color: C.gold, fontSize: 18 }}>✎</Text>
        </Pressable>
      </Card>
    </Pressable>
  );
}

export default function Home() {
  const { profiles, ready, disclaimerSeen, markDisclaimerSeen } = useProfiles();
  const self = profiles.find((p) => p.relation === 'self');
  return (
    <Screen>
      <Stack.Screen
        options={{
          title: '',
          headerTransparent: true,
          headerStyle: { backgroundColor: 'transparent' },
          headerRight: () => (
            <Row gap={4}>
              <Pressable onPress={() => router.push('/settings')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Настройки">
                <Text style={{ color: C.gold, fontSize: 20, paddingHorizontal: 8 }}>⚙</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/about')} hitSlop={10} accessibilityRole="button" accessibilityLabel="О приложении">
                <Text style={{ color: C.gold, fontSize: 20, paddingHorizontal: 8 }}>ⓘ</Text>
              </Pressable>
            </Row>
          ),
        }}
      />
      <View style={{ alignItems: 'center', paddingTop: 64, paddingBottom: 8, gap: 6 }}>
        <Text style={{ color: C.gold, fontSize: 30, letterSpacing: 8 }}>✦ ☽ ✦</Text>
        <H1 style={{ fontSize: 44, lineHeight: 48 }}>Созвездие</H1>
        <Text style={{ fontFamily: F.displayItalic, color: C.muted, fontSize: 19, textAlign: 'center' }}>
          двенадцать традиций — один портрет
        </Text>
      </View>

      {!disclaimerSeen && (
        <Card strong style={{ gap: 10 }}>
          <Eyebrow>Перед началом</Eyebrow>
          <P>
            «Созвездие» сводит воедино западную и ведическую астрологию, нумерологию, матрицу судьбы, восточные системы, календарь майя, Каббалу и дизайн человека. Это инструмент
            самопознания и пища для размышлений, а не научный прогноз и не руководство к действию.
          </P>
          <Button title="Понятно" variant="ghost" onPress={markDisclaimerSeen} />
        </Card>
      )}

      {self && <TodayCard p={self} />}

      {ready && profiles.length === 0 ? (
        <Card strong style={{ gap: 14, alignItems: 'center', paddingVertical: 28 }}>
          <H2 style={{ textAlign: 'center' }}>Начнём с вашей карты</H2>
          <P muted style={{ textAlign: 'center' }}>
            Укажите имя, дату, время и место рождения. Расчёт выполняется на телефоне, данные никуда не отправляются.
          </P>
          <Row style={{ flexWrap: 'wrap', justifyContent: 'center' }} gap={6}>
            {SYSTEMS_PREVIEW.map((s) => (
              <Chip key={s} label={s} />
            ))}
          </Row>
          <Button title="Создать профиль" icon="＋" onPress={() => router.push('/profile')} style={{ alignSelf: 'stretch' }} />
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Eyebrow>Профили</Eyebrow>
            <Pressable onPress={() => router.push('/profile')} hitSlop={8} accessibilityRole="button">
              <Text style={{ color: C.gold, fontWeight: '700' }}>＋ Добавить</Text>
            </Pressable>
          </Row>
          {profiles.map((p) => (
            <ProfileCard key={p.id} p={p} />
          ))}
        </View>
      )}

      <Pressable onPress={() => router.push('/ouija')} accessibilityRole="button" accessibilityLabel="Доска Уиджа" style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, marginTop: 6 })}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderColor: 'rgba(154,127,245,0.45)' }}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.violetSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#CDBEFF', fontSize: 24 }}>☾</Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>Доска Уиджа</Text>
            <Text style={{ color: C.muted, fontSize: 13 }}>Атмосферная игра: задайте вопрос — планшетка ответит по буквам</Text>
          </View>
          <Text style={{ color: C.gold, fontSize: 20 }}>›</Text>
        </Card>
      </Pressable>

      <Eyebrow style={{ marginTop: 10 }}>Скоро в приложении</Eyebrow>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {SOON.map((s) => (
          <Card key={s.title} style={{ width: '48%', flexGrow: 1, gap: 4, opacity: 0.75 }}>
            <Text style={{ color: C.gold, fontSize: 22 }}>{s.icon}</Text>
            <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{s.title}</Text>
            <Text style={{ color: C.muted, fontSize: 12 }}>{s.text}</Text>
            <Text style={{ color: C.violet, fontSize: 11, fontWeight: '700', marginTop: 4 }}>{s.stage.toUpperCase()}</Text>
          </Card>
        ))}
      </View>
      <Disclaimer />
    </Screen>
  );
}
