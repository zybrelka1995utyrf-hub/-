import { router, Stack } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, Disclaimer, Eyebrow, H1, H2, P, Row, Screen } from '@/components/ui';
import { RELATIONS, useProfiles, type Profile } from '@/storage/profiles';
import { planetLongitude, signOf } from '@/engine/astro';
import { SIGNS } from '@/engine/data/signs';
import { birthUtc } from '@/engine/util';
import { formatDateShort, fullName } from '@/lib/format';
import { C, F } from '@/theme';

const SYSTEMS_PREVIEW = ['Астрология', 'Нумерология', 'Матрица судьбы', 'Китайский гороскоп', 'Ба Цзы', 'Фэн-шуй', 'Каббала', 'Дизайн человека'];

const SOON = [
  { icon: '🂠', title: 'Таро, руны, И-Цзин', text: 'интерактивные расклады', stage: 'этап 2' },
  { icon: '◎', title: 'Доска Уиджа', text: 'спиритический сеанс', stage: 'этап 2' },
  { icon: '✧', title: 'ИИ-синтез и ладонь', text: 'глубокий разбор нейросетью', stage: 'этап 3' },
  { icon: '♡', title: 'Совместимость и прогнозы', text: 'пары, транзиты, фэн-шуй дома', stage: 'этап 4' },
];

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
  return (
    <Screen>
      <Stack.Screen
        options={{
          title: '',
          headerTransparent: true,
          headerStyle: { backgroundColor: 'transparent' },
          headerRight: () => (
            <Pressable onPress={() => router.push('/about')} hitSlop={10} accessibilityRole="button" accessibilityLabel="О приложении">
              <Text style={{ color: C.gold, fontSize: 20, paddingHorizontal: 8 }}>ⓘ</Text>
            </Pressable>
          ),
        }}
      />
      <View style={{ alignItems: 'center', paddingTop: 64, paddingBottom: 8, gap: 6 }}>
        <Text style={{ color: C.gold, fontSize: 30, letterSpacing: 8 }}>✦ ☽ ✦</Text>
        <H1 style={{ fontSize: 44, lineHeight: 48 }}>Созвездие</H1>
        <Text style={{ fontFamily: F.displayItalic, color: C.muted, fontSize: 19, textAlign: 'center' }}>
          восемь традиций — один портрет
        </Text>
      </View>

      {!disclaimerSeen && (
        <Card strong style={{ gap: 10 }}>
          <Eyebrow>Перед началом</Eyebrow>
          <P>
            «Созвездие» сводит воедино астрологию, нумерологию, матрицу судьбы, восточные системы, Каббалу и дизайн человека. Это инструмент
            самопознания и пища для размышлений, а не научный прогноз и не руководство к действию.
          </P>
          <Button title="Понятно" variant="ghost" onPress={markDisclaimerSeen} />
        </Card>
      )}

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
