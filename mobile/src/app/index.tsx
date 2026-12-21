import { router, Stack } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, Disclaimer, Eyebrow, H1, H2, P, Row, Screen } from '@/components/ui';
import { RELATIONS, SAMPLE_PROFILE, useProfiles, type Profile } from '@/storage/profiles';
import { planetLongitude, signOf } from '@/engine/astro';
import { SIGNS } from '@/engine/data/signs';
import { birthUtc } from '@/engine/util';
import { formatDateShort, fullName } from '@/lib/format';
import { C, F } from '@/theme';
import { useSettings } from '@/storage/settings';
import { useDeferredCompute } from '@/hooks/useDeferred';
import { readingFor } from '@/lib/readingCache';
import { dayForecast } from '@/engine/forecast';
import { SPHERES } from '@/engine/data/forecast';
import { forecastPlaceFor, todayYMD } from '@/lib/forecastPlace';
import { ScoreRing, scoreColor } from '@/components/forecast/common';
import { computeCompat, RELATIONS as PAIR_RELATIONS } from '@/engine/compat';
import { SPACE_KINDS, usePairs, type Pair, type Space } from '@/storage/pairs';

const SYSTEMS_PREVIEW = ['Астрология', 'Джйотиш', 'Нумерология', 'Матрица судьбы', 'Китайский гороскоп', 'Ба Цзы', 'Фэн-шуй', 'Каббала', 'Дизайн человека', 'Цолькин', 'Девять звёзд Ки', 'Ло Шу'];

function PairCard({ pair }: { pair: Pair }) {
  const { resolve } = usePairs();
  const a = resolve(pair.a);
  const b = resolve(pair.b);
  const rel = PAIR_RELATIONS[pair.relation];
  const { value } = useDeferredCompute(`${pair.id}:${pair.updatedAt}:${JSON.stringify(a)}:${JSON.stringify(b)}`, () =>
    a && b ? computeCompat(readingFor(a), readingFor(b), pair.relation) : null,
  );
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/pairs/[id]', params: { id: pair.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Пара: ${a?.firstName} и ${b?.firstName}`}
      style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
    >
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: C.borderStrong, backgroundColor: C.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
          {value ? <Text style={{ color: scoreColor(value.index), fontSize: 18, fontWeight: '800' }}>{value.index}</Text> : <Text style={{ color: C.goldLight, fontSize: 22 }}>{rel.icon}</Text>}
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }} numberOfLines={1}>
            {a?.firstName} и {b?.firstName}
          </Text>
          <Text style={{ color: C.muted, fontSize: 13 }}>
            {rel.icon} {rel.label}
            {value ? ` · ${value.label}` : ''}
          </Text>
        </View>
        <Text style={{ color: C.gold, fontSize: 20 }}>›</Text>
      </Card>
    </Pressable>
  );
}

function SpaceCard({ space }: { space: Space }) {
  const kind = SPACE_KINDS.find((k) => k.key === space.kind)!;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/spaces/[id]', params: { id: space.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Помещение: ${space.name}`}
      style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
    >
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 52, height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.borderStrong, backgroundColor: C.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: C.goldLight, fontSize: 22 }}>{kind.icon}</Text>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }} numberOfLines={1}>
            {space.name}
          </Text>
          <Text style={{ color: C.muted, fontSize: 13 }} numberOfLines={1}>
            {kind.label}
            {space.facingDeg != null ? ` · фасад ${space.facingDeg}°` : ' · ориентация не указана'}
          </Text>
        </View>
        <Text style={{ color: C.gold, fontSize: 20 }}>›</Text>
      </Card>
    </Pressable>
  );
}

function Section({ title, add, addLabel, empty, emptyText, children }: { title: string; add: () => void; addLabel: string; empty: boolean; emptyText: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10, marginTop: 6 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Eyebrow>{title}</Eyebrow>
        <Pressable onPress={add} hitSlop={8} accessibilityRole="button" accessibilityLabel={addLabel}>
          <Text style={{ color: C.gold, fontWeight: '700' }}>＋ Добавить</Text>
        </Pressable>
      </Row>
      {empty ? (
        <Pressable onPress={add} accessibilityRole="button">
          <Card style={{ gap: 6 }}>
            <P small muted>
              {emptyText}
            </P>
            <Text style={{ color: C.gold, fontWeight: '700' }}>{addLabel} ›</Text>
          </Card>
        </Pressable>
      ) : (
        children
      )}
    </View>
  );
}

function TodayCard({ p }: { p: Profile }) {
  const { settings } = useSettings();
  const today = todayYMD();
  const key = `${p.id}:${p.updatedAt}:${settings.forecastCity?.name}:${today.y}-${today.m}-${today.d}`;
  const { value: f } = useDeferredCompute(key, () => dayForecast(readingFor(p.birth), today, forecastPlaceFor(p.birth, settings.forecastCity)));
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
  const { profiles, ready, disclaimerSeen, markDisclaimerSeen, save } = useProfiles();
  const self = profiles.find((p) => p.relation === 'self');
  const { pairs, spaces } = usePairs();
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
          <Button
            title="Посмотреть на примере"
            variant="ghost"
            onPress={async () => {
              const p = await save(SAMPLE_PROFILE);
              router.push({ pathname: '/reading/[id]', params: { id: p.id } });
            }}
            style={{ alignSelf: 'stretch' }}
          />
          <P muted style={{ textAlign: 'center', fontSize: 13 }}>
            Пример — вымышленный человек. Его профиль можно удалить в любой момент.
          </P>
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

      {ready && profiles.length > 0 && (
        <>
          <Section
            title="Пары"
            add={() => router.push('/pairs/new')}
            addLabel="Сравнить двух людей"
            empty={pairs.length === 0}
            emptyText="Совместимость двух людей по всем двенадцати системам: любовь, дружба, работа или родитель и ребёнок."
          >
            {pairs.map((p) => (
              <PairCard key={p.id} pair={p} />
            ))}
          </Section>
          <Section
            title="Фэн-шуй дома"
            add={() => router.push('/spaces/edit')}
            addLabel="Добавить помещение"
            empty={spaces.length === 0}
            emptyText="Летящие звёзды, Восемь дворцов и Ба Гуа для вашей квартиры, дома или офиса — по плану и компасу."
          >
            {spaces.map((s) => (
              <SpaceCard key={s.id} space={s} />
            ))}
          </Section>
        </>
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

      <Disclaimer />
    </Screen>
  );
}
