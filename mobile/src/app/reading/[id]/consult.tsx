import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Chip, Disclaimer, Eyebrow, H1, P, Row, Segmented } from '@/components/ui';
import { StarField } from '@/components/StarField';
import { ShareButton } from '@/components/ShareButton';
import { useReading } from '@/hooks/useReading';
import { buildConsultation, chapterPlain, type ConsultChapter } from '@/engine/consult';
import { useSpeaker, type TtsItem } from '@/lib/tts';
import { latestPalm, useAiHistory } from '@/storage/aiHistory';
import { C, F } from '@/theme';

const RATES = [
  { key: '0.8', label: '0,8×' },
  { key: '1', label: '1×' },
  { key: '1.25', label: '1,25×' },
  { key: '1.5', label: '1,5×' },
] as const;
type RateKey = (typeof RATES)[number]['key'];

/** Ключи элементов озвучки: глава «c0», раздел «c0s1», абзац «c0s1p2» */
function flatten(chapters: ConsultChapter[]): TtsItem[] {
  const out: TtsItem[] = [];
  chapters.forEach((c, ci) => {
    out.push({ key: `c${ci}`, text: `${c.title}.` });
    c.sections.forEach((s, si) => {
      out.push({ key: `c${ci}s${si}`, text: `${s.title}.` });
      s.paras.forEach((p, pi) => out.push({ key: `c${ci}s${si}p${pi}`, text: p }));
    });
  });
  return out;
}

export default function ConsultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, reading } = useReading(id);
  const hist = useAiHistory(profile?.id);
  const palmRec = latestPalm(hist.data);
  const palm = palmRec ? { answers: palmRec.answers, dominant: palmRec.dominant, method: palmRec.method } : undefined;
  const palmKey = palmRec ? `${palmRec.id}:${JSON.stringify(palmRec.answers)}` : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const consult = useMemo(() => (reading ? buildConsultation(reading, palm) : null), [reading, palmKey]);
  const items = useMemo(() => (consult ? flatten(consult.chapters) : []), [consult]);
  const indexOf = useMemo(() => new Map(items.map((it, i) => [it.key, i])), [items]);
  const tts = useSpeaker(items);
  const [opened, setOpened] = useState<Set<number>>(() => new Set([0]));
  const scroll = useRef<ScrollViewInstance>(null);
  const chapterY = useRef<Record<number, number>>({});

  const currentKey = tts.index >= 0 ? items[tts.index]?.key : undefined;
  const currentChapter = currentKey ? Number(/^c(\d+)/.exec(currentKey)![1]) : -1;
  const active = tts.status !== 'idle';

  // Во время чтения экран переходит к читаемой главе
  useEffect(() => {
    if (tts.status !== 'playing' || currentChapter < 0) return;
    const y = chapterY.current[currentChapter];
    if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: true });
  }, [currentChapter, tts.status]);

  if (!profile || !reading || !consult) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: 16 }}>
        <Stack.Screen options={{ title: 'Консультация' }} />
        <P>Профиль не найден.</P>
      </View>
    );
  }

  const isOpen = (ci: number) => opened.has(ci) || ci === currentChapter;
  const toggle = (ci: number) =>
    setOpened((prev) => {
      const next = new Set(prev);
      if (next.has(ci)) next.delete(ci);
      else next.add(ci);
      return next;
    });
  const jump = (ci: number) => {
    setOpened((prev) => new Set(prev).add(ci));
    const y = chapterY.current[ci];
    if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: true });
  };
  const playFrom = (key: string) => tts.play(indexOf.get(key) ?? 0);
  const fullText = () => consult.chapters.map(chapterPlain).join('\n\n');
  const currentTitle = (() => {
    if (!currentKey) return '';
    const m = /^c(\d+)(?:s(\d+))?/.exec(currentKey)!;
    const ch = consult.chapters[Number(m[1])];
    return m[2] != null ? ch.sections[Number(m[2])].title : ch.title;
  })();

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Stack.Screen options={{ title: 'Подробная консультация' }} />
      <StarField />
      <SafeAreaView style={{ flex: 1 }} edges={['bottom', 'left', 'right']}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ padding: 16, paddingBottom: active ? 140 : 48, gap: 14, width: '100%', maxWidth: 720, alignSelf: 'center' }}
        >
          <Card strong style={{ gap: 12 }}>
            <Eyebrow>Консультация</Eyebrow>
            <H1 style={{ fontSize: 30 }}>{profile.birth.firstName}: разбор от и до</H1>
            <P muted small>
              {consult.chapters.length} глав · около {consult.words.toLocaleString('ru-RU')} слов · чтение вслух ≈ {consult.listenMinutes} мин
            </P>
            <P small>
              Как на приёме у астролога и нумеролога: каждая планета в знаке и доме, двенадцать сфер жизни и что от чего зависит, связи между планетами, числа с расчётами и
              итог. Можно читать или слушать.
            </P>
            {tts.status === 'idle' ? (
              <Button title="Слушать с начала" icon="▶" onPress={() => tts.play(0)} />
            ) : (
              <Row style={{ flexWrap: 'wrap' }}>
                {tts.status === 'playing' ? (
                  <Button title="Пауза" icon={"⏸\uFE0E"} onPress={tts.pause} style={{ flex: 1 }} />
                ) : (
                  <Button title="Продолжить" icon="▶" onPress={tts.resume} style={{ flex: 1 }} />
                )}
                <Button title="Стоп" icon="■" variant="ghost" onPress={tts.stop} style={{ flex: 1 }} />
              </Row>
            )}
            <View style={{ gap: 6 }}>
              <P muted small>Скорость речи</P>
              <Segmented<RateKey> options={[...RATES]} value={String(tts.rate) as RateKey} onChange={(k) => tts.setRate(Number(k))} />
            </View>
            {tts.voice?.none && (
              <P small style={{ color: C.danger }}>
                {Platform.OS === 'web'
                  ? 'В этом браузере нет русского голоса. Откройте страницу в Chrome, Edge или Safari либо добавьте русский голос в настройках системы. Пока можно читать текст.'
                  : 'На устройстве не найден русский голос. Включите его в настройках телефона: «Синтез речи» (Android) или «Устный контент» (iPhone). Пока можно читать текст.'}
              </P>
            )}
            {tts.voice?.onlineOnly && (
              <P muted small>
                В этом браузере есть только онлайн-голоса: при озвучке текст передаётся сервису голосов браузера. В приложении на телефоне озвучка работает на самом
                устройстве.
              </P>
            )}
            {Platform.OS === 'web' && !tts.voice?.onlineOnly && !tts.voice?.none && (
              <P muted small>Голос и его качество зависят от браузера и системы.</P>
            )}
          </Card>

          <Card style={{ gap: 10 }}>
            <Eyebrow>Оглавление</Eyebrow>
            <Row style={{ flexWrap: 'wrap' }} gap={6}>
              {consult.chapters.map((c, ci) => (
                <Chip key={c.id} label={`${c.icon} ${c.title}`} active={ci === currentChapter} onPress={() => jump(ci)} />
              ))}
            </Row>
          </Card>

          {consult.chapters.map((c, ci) => (
            <View key={c.id} onLayout={(e) => (chapterY.current[ci] = e.nativeEvent.layout.y)}>
              <Card style={{ padding: 0 }}>
                <Pressable
                  onPress={() => toggle(ci)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen(ci) }}
                  style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 }}
                >
                  <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: C.gold, fontSize: 18 }}>{c.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.text, fontFamily: F.display, fontSize: 22 }}>
                      {ci + 1}. {c.title}
                    </Text>
                    <P muted small>{c.about}</P>
                  </View>
                  <Text style={{ color: C.gold, fontSize: 18, transform: [{ rotate: isOpen(ci) ? '180deg' : '0deg' }] }}>⌄</Text>
                </Pressable>
                {isOpen(ci) && (
                  <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 16 }}>
                    <Button title="Слушать эту главу" icon="▶" variant="ghost" onPress={() => playFrom(`c${ci}`)} />
                    {c.sections.map((s, si) => {
                      const sk = `c${ci}s${si}`;
                      return (
                        <View key={sk} style={{ gap: 8 }}>
                          <Row style={{ alignItems: 'flex-start' }}>
                            <Text style={{ color: currentKey === sk ? C.gold : C.goldLight, fontWeight: '700', fontSize: 16, flex: 1, lineHeight: 22 }}>{s.title}</Text>
                            <Pressable
                              onPress={() => playFrom(sk)}
                              hitSlop={10}
                              accessibilityRole="button"
                              accessibilityLabel={`Слушать раздел: ${s.title}`}
                            >
                              <Text style={{ color: C.gold, fontSize: 16 }}>▶</Text>
                            </Pressable>
                          </Row>
                          {s.paras.map((p, pi) => {
                            const pk = `${sk}p${pi}`;
                            const now = currentKey === pk;
                            return (
                              <Text
                                key={pk}
                                style={{
                                  color: C.text,
                                  fontSize: 16,
                                  lineHeight: 25,
                                  backgroundColor: now ? C.goldSoft : 'transparent',
                                  borderRadius: 8,
                                  paddingHorizontal: now ? 6 : 0,
                                }}
                              >
                                {p}
                              </Text>
                            );
                          })}
                        </View>
                      );
                    })}
                  </View>
                )}
              </Card>
            </View>
          ))}

          <ShareButton title={`Консультация: ${profile.birth.firstName}`} label="Поделиться консультацией" make={fullText} />
          <Disclaimer />
        </ScrollView>

        {active && (
          <View
            style={{
              position: 'absolute',
              left: 12,
              right: 12,
              bottom: 12,
              maxWidth: 696,
              alignSelf: 'center',
              backgroundColor: '#221C4A',
              borderColor: C.borderStrong,
              borderWidth: 1,
              borderRadius: 18,
              padding: 12,
              gap: 8,
            }}
          >
            <Row>
              <Text numberOfLines={1} style={{ color: C.goldLight, fontWeight: '700', flex: 1 }}>
                {tts.status === 'paused' ? 'Пауза · ' : '♪ '}
                {currentTitle}
              </Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{Math.round(((tts.index + 1) / items.length) * 100)}%</Text>
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              {(
                [
                  { icon: '⏮\uFE0E', label: 'Предыдущий абзац', on: tts.prev },
                  tts.status === 'playing' ? { icon: '⏸\uFE0E', label: 'Пауза', on: tts.pause } : { icon: '▶\uFE0E', label: 'Продолжить', on: tts.resume },
                  { icon: '⏭\uFE0E', label: 'Следующий абзац', on: tts.next },
                  { icon: '⏹\uFE0E', label: 'Остановить', on: tts.stop },
                ] as const
              ).map((b) => (
                <Pressable
                  key={b.label}
                  onPress={b.on}
                  accessibilityRole="button"
                  accessibilityLabel={b.label}
                  style={({ pressed }) => ({
                    flex: 1,
                    height: 44,
                    marginHorizontal: 4,
                    borderRadius: 12,
                    backgroundColor: pressed ? C.goldSoft : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  })}
                >
                  <Text style={{ color: C.gold, fontSize: 22 }}>{b.icon}</Text>
                </Pressable>
              ))}
            </Row>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
