import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Accordion, Button, Card, Chip, Disclaimer, Eyebrow, H1, P, Row, Screen, SectionTitle } from '@/components/ui';
import { Radar } from '@/components/charts/Radar';
import { Bars, StackBar } from '@/components/charts/Bars';
import { NatalWheel } from '@/components/charts/NatalWheel';
import { QualityList } from '@/components/QualityList';
import { SYSTEM_ICONS, SYSTEM_ORDER } from '@/components/systemsMeta';
import { useReading } from '@/hooks/useReading';
import { latestPalm, useAiHistory } from '@/storage/aiHistory';
import { buildPalmReading } from '@/engine/palm';
import { SYSTEM_NAMES } from '@/engine/synthesis';
import { planet, signOf } from '@/engine/astro';
import { ELEMENT_NAMES, SIGNS } from '@/engine/data/signs';
import { ANIMALS, CH_ELEMENTS, animalTitle } from '@/engine/data/chinese';
import { TYPES } from '@/engine/data/humandesign';
import { NAKSHATRAS } from '@/engine/data/vedic';
import type { ChineseElement, WesternElement } from '@/engine/types';
import { formatBirthLine } from '@/lib/format';
import { CH_ELEMENT_COLORS, C, ELEMENT_COLORS } from '@/theme';

const W_ORDER: WesternElement[] = ['fire', 'earth', 'air', 'water'];
const CH_ORDER: ChineseElement[] = ['wood', 'fire', 'earth', 'metal', 'water'];

export default function ReadingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, reading, error } = useReading(id);
  const hist = useAiHistory(profile?.id);
  const palmRec = latestPalm(hist.data);
  const palmSummary = palmRec && reading ? buildPalmReading(palmRec.answers, reading, { dominant: palmRec.dominant }).summary : null;
  const { width } = useWindowDimensions();
  const chart = Math.max(260, Math.min(width - 64, 360));

  if (!profile) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Разбор' }} />
        <P>Профиль не найден.</P>
      </Screen>
    );
  }
  if (!reading) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Разбор' }} />
        <P style={{ color: C.danger }}>Не удалось выполнить расчёт: {error}</P>
      </Screen>
    );
  }

  const { astro, synthesis: s, chinese, hd, numerology } = reading;
  const b = profile.birth;
  const sun = SIGNS[planet(astro, 'sun').sign];
  const moon = SIGNS[planet(astro, 'moon').sign];
  const asc = astro.asc != null ? SIGNS[signOf(astro.asc)] : null;
  const go = (system: string) => router.push({ pathname: '/reading/[id]/[system]', params: { id: profile.id, system } });

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: b.firstName,
          headerRight: () => (
            <Pressable onPress={() => router.push({ pathname: '/profile', params: { id: profile.id } })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Редактировать профиль">
              <Text style={{ color: C.gold, fontSize: 18, paddingHorizontal: 8 }}>✎</Text>
            </Pressable>
          ),
        }}
      />

      {/* Шапка */}
      <Card strong style={{ gap: 12 }}>
        <Eyebrow>Единый разбор</Eyebrow>
        <H1>
          {b.firstName} {b.lastName}
        </H1>
        <P muted small>{formatBirthLine(b)}</P>
        <Row style={{ flexWrap: 'wrap' }} gap={8}>
          <Chip label={`☉ ${sun.name}`} />
          <Chip label={`☽ ${moon.name}${astro.timeKnown ? '' : '?'}`} />
          {asc && <Chip label={`ASC ${asc.name}`} />}
          <Chip label={`${ANIMALS[chinese.animal].emoji} ${animalTitle(chinese.animal, chinese.element)}`} tone="violet" />
          <Chip label={`№ ${numerology.lifePath}`} tone="violet" />
          <Chip label={TYPES[hd.type].name} tone="violet" />
          <Chip label={`ॐ ${NAKSHATRAS[reading.vedic.moonNakshatra].name}`} />
          <Chip label={`◈ Кин ${reading.tzolkin.kin.kin}`} tone="violet" />
          <Chip label={`✲ ${reading.ninestar.year}·${reading.ninestar.month}·${reading.ninestar.tower}`} tone="violet" />
        </Row>
      </Card>

      {/* Подробная консультация */}
      <Button title="Подробная консультация: читать или слушать" icon="❖" onPress={() => router.push({ pathname: '/reading/[id]/consult', params: { id: profile.id } })} />

      {/* Прогноз */}
      <Button title="Прогноз: день, неделя, месяц, год" icon="☽" variant="ghost" onPress={() => router.push({ pathname: '/reading/[id]/forecast', params: { id: profile.id } })} />

      <Button title="Совместимость с другим человеком" icon="♡" variant="ghost" onPress={() => router.push({ pathname: '/pairs/new', params: { a: profile.id } })} />

      {/* ИИ */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(
          [
            { icon: '✧', title: 'Портрет ИИ', sub: 'все 12 систем', path: '/reading/[id]/portrait' },
            { icon: '❝', title: 'Спросить', sub: 'чат о карте', path: '/reading/[id]/chat' },
            { icon: '✋', title: 'Ладонь', sub: 'разбор рук', path: '/reading/[id]/palm' },
          ] as const
        ).map((t) => (
          <Pressable key={t.path} onPress={() => router.push({ pathname: t.path, params: { id: profile.id } })} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={t.title}>
            {({ pressed }) => (
              <Card style={{ alignItems: 'center', gap: 4, paddingVertical: 14, paddingHorizontal: 6, opacity: pressed ? 0.8 : 1, borderColor: 'rgba(154,127,245,0.45)' }}>
                <Text style={{ color: '#CDBEFF', fontSize: 24 }}>{t.icon}</Text>
                <Text style={{ color: C.text, fontWeight: '700', fontSize: 14, textAlign: 'center' }}>{t.title}</Text>
                <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center' }}>{t.sub}</Text>
              </Card>
            )}
          </Pressable>
        ))}
      </View>

      {/* Портрет */}
      <Card style={{ gap: 10 }}>
        <SectionTitle title="Общий портрет" icon="✦" />
        <P style={{ fontSize: 16, lineHeight: 25 }}>{s.portrait}</P>
        {palmSummary ? (
          <Pressable onPress={() => router.push({ pathname: '/reading/[id]/palm', params: { id: profile.id } })} accessibilityRole="button" style={{ gap: 4 }}>
            <Text style={{ color: C.goldLight, fontWeight: '700' }}>✋ Ладони</Text>
            <P style={{ fontSize: 16, lineHeight: 25 }}>{palmSummary}</P>
          </Pressable>
        ) : (
          <Text
            onPress={() => router.push({ pathname: '/reading/[id]/palm', params: { id: profile.id } })}
            accessibilityRole="button"
            style={{ color: C.gold, fontSize: 13 }}
          >
            ✋ Сфотографируйте ладони и отметьте линии — разбор войдёт в портрет →
          </Text>
        )}
      </Card>

      {/* Ключевые числа */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 8 }}>
        {s.keyNumbers.map((k) => (
          <Pressable key={k.label} onPress={() => go(k.system)} accessibilityRole="button" accessibilityLabel={`${k.label}: ${k.value}`}>
            <Card style={{ alignItems: 'center', minWidth: 104, paddingVertical: 12 }}>
              <Text style={{ fontWeight: '300', color: C.goldLight, fontSize: 32, lineHeight: 36 }}>{k.value}</Text>
              <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center' }}>{k.label}</Text>
            </Card>
          </Pressable>
        ))}
      </ScrollView>

      {/* Радар */}
      <Card style={{ gap: 6 }}>
        <SectionTitle title="Радар качеств" subtitle="Сколько «голосов» каждое качество получило от всех систем. Нажмите на строку, чтобы увидеть источники." icon="◈" />
        <View style={{ alignItems: 'center' }}>
          <Radar data={s.qualities.map((q) => ({ label: q.label, score: q.score }))} size={chart} />
        </View>
        <QualityList qualities={s.qualities} />
      </Card>

      {/* Совпадения и расхождения */}
      <Card style={{ gap: 12 }}>
        <SectionTitle title="Где системы согласны" icon="✓" />
        {s.agreements.map((a) => (
          <View key={a.title} style={{ gap: 4, borderLeftWidth: 2, borderLeftColor: C.ok, paddingLeft: 12 }}>
            <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{a.title}</Text>
            <P small>{a.text}</P>
          </View>
        ))}
      </Card>
      <Card style={{ gap: 12 }}>
        <SectionTitle title="Где системы расходятся" subtitle="Противоречия — не ошибка, а грани характера, которые просят баланса" icon="⇄" />
        {s.tensions.map((a) => (
          <View key={a.title} style={{ gap: 4, borderLeftWidth: 2, borderLeftColor: C.violet, paddingLeft: 12 }}>
            <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{a.title}</Text>
            <P small>{a.text}</P>
          </View>
        ))}
      </Card>

      {/* Стихии */}
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Баланс стихий" subtitle={`Единая шкала Запада и Востока. Ведущая стихия — ${ELEMENT_NAMES[s.dominantElement]}.`} icon="🜂" />
        <Bars items={W_ORDER.map((e) => ({ label: ELEMENT_NAMES[e], value: s.elements[e], color: ELEMENT_COLORS[e] }))} />
        <StackBar label="Натальная карта (4 стихии)" items={W_ORDER.map((e) => ({ key: e, label: ELEMENT_NAMES[e], value: astro.elements[e], color: ELEMENT_COLORS[e] }))} />
        <StackBar label="Ба Цзы (5 стихий)" items={CH_ORDER.map((e) => ({ key: e, label: CH_ELEMENTS[e].name, value: reading.bazi.elements[e], color: CH_ELEMENT_COLORS[e] }))} />
        <P muted small>Соответствие условно: Дерево делится между Воздухом и Огнём, Металл — между Воздухом и Землёй.</P>
      </Card>

      {/* Натальная карта */}
      <Pressable onPress={() => go('astrology')} accessibilityRole="button">
        <Card style={{ gap: 8 }}>
          <SectionTitle title="Натальная карта" subtitle={astro.timeKnown ? `Дома: ${astro.houseSystem === 'placidus' ? 'Плацидус' : 'Порфирий (полярные широты)'}` : 'Без времени рождения — без домов и асцендента'} icon="☉" />
          <View style={{ alignItems: 'center' }}>
            <NatalWheel astro={astro} size={chart} />
          </View>
          <Text style={{ color: C.gold, textAlign: 'center', fontWeight: '600' }}>Подробнее →</Text>
        </Card>
      </Pressable>

      {/* Темы */}
      <Eyebrow style={{ marginTop: 6 }}>Сферы жизни</Eyebrow>
      {s.themes.map((t, i) => (
        <Accordion key={t.key} title={t.title} subtitle={t.summary} icon={t.icon} initiallyOpen={i === 0}>
          {t.items.map((it, j) => (
            <View key={j} style={{ gap: 3 }}>
              <Row gap={6}>
                <Text style={{ color: C.gold, fontSize: 12 }}>{SYSTEM_ICONS[it.system]}</Text>
                <Text style={{ color: C.gold, fontSize: 12, fontWeight: '700' }}>{SYSTEM_NAMES[it.system].toUpperCase()}</Text>
              </Row>
              <Text style={{ color: C.text, fontWeight: '700', fontSize: 14 }}>{it.label}</Text>
              <P small>{it.text}</P>
            </View>
          ))}
        </Accordion>
      ))}

      {/* Системы */}
      <Eyebrow style={{ marginTop: 6 }}>Подробно по системам</Eyebrow>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {SYSTEM_ORDER.map((k) => (
          <Pressable key={k} onPress={() => go(k)} style={{ width: '48%', flexGrow: 1 }} accessibilityRole="button">
            <Card style={{ gap: 6, minHeight: 86 }}>
              <Text style={{ color: C.gold, fontSize: 22 }}>{SYSTEM_ICONS[k]}</Text>
              <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{SYSTEM_NAMES[k]}</Text>
            </Card>
          </Pressable>
        ))}
      </View>
      <Disclaimer />
    </Screen>
  );
}
