import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { Chip, P, Row, Screen } from '@/components/ui';
import { Markdown } from '@/components/ai/Markdown';
import { AiBadge, DemoNote } from '@/components/ai/AiBadge';
import { useReading } from '@/hooks/useReading';
import { latestPalm, newId, useAiHistory, type ChatMsg } from '@/storage/aiHistory';
import { useSettings } from '@/storage/settings';
import { errorText, useAi } from '@/lib/ai/AiProvider';
import { streamAi } from '@/lib/ai/client';
import { buildAiContext, dayFacts } from '@/lib/ai/context';
import { demoChat } from '@/lib/ai/demo';
import { dayForecast } from '@/engine/forecast';
import { forecastPlaceFor, todayYMD } from '@/lib/forecastPlace';
import { C, R } from '@/theme';

const SUGGEST = ['Что у меня с любовью?', 'Где мне лучше работать?', 'В чём мой путь?', 'Какой сегодня день?', 'Мои сильные стороны'];

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, reading } = useReading(id);
  const { settings } = useSettings();
  const hist = useAiHistory(profile?.id);
  const { run } = useAi();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | undefined>();
  const [confirmClear, setConfirmClear] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const today = useMemo(() => {
    if (!profile || !reading) return null;
    try {
      return dayForecast(reading, todayYMD(), forecastPlaceFor(profile.birth, settings.forecastCity));
    } catch {
      return null;
    }
  }, [profile, reading, settings.forecastCity]);

  if (!profile || !reading) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Спросить' }} />
        <P>Профиль не найден.</P>
      </Screen>
    );
  }

  const msgs = hist.data.chat;

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setInput('');
    setError(null);
    setNote(undefined);
    const userMsg: ChatMsg = { id: newId(), role: 'user', text: q, at: new Date().toISOString() };
    hist.setChat((c) => [...c, userMsg]);
    const convo = [...msgs, userMsg].slice(-20).map((m) => ({ role: m.role, content: m.text }));
    setBusy(true);
    setLive('');
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const res = await run(
        (srv) =>
          streamAi(
            srv,
            '/v1/chat',
            { context: buildAiContext(reading, new Date(), latestPalm(hist.data)?.answers), messages: convo, ...(today ? { today: dayFacts(today) } : {}) },
            { onDelta: setLive, signal: ctrl.signal },
          ),
        () => ({ text: demoChat(reading, q, today), truncated: false }),
      );
      hist.setChat((c) => [...c, { id: newId(), role: 'assistant', text: res.value.text, demo: res.demo, at: new Date().toISOString() }]);
      setNote(res.note);
    } catch (e) {
      if (!ctrl.signal.aborted) setError(errorText(e));
    } finally {
      setBusy(false);
      setLive('');
      abort.current = null;
    }
  };

  return (
    <Screen scroll={false} padded={false}>
      <Stack.Screen
        options={{
          title: 'Спросить',
          headerRight: () =>
            msgs.length ? (
              <Pressable
                onPress={() => {
                  if (confirmClear) {
                    hist.clear('chat');
                    setConfirmClear(false);
                    setNote(undefined);
                  } else {
                    setConfirmClear(true);
                    setTimeout(() => setConfirmClear(false), 4000);
                  }
                }}
                hitSlop={10}
                accessibilityRole="button"
              >
                <Text style={{ color: confirmClear ? C.danger : C.gold, fontWeight: '600', paddingHorizontal: 8 }}>{confirmClear ? 'Точно очистить?' : 'Очистить'}</Text>
              </Pressable>
            ) : null,
        }}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[bubble, { alignSelf: 'flex-start', backgroundColor: C.card }]}>
            <Text style={{ color: C.text, fontSize: 15, lineHeight: 22 }}>
              {profile.birth.firstName}, спрашивайте о себе: характер, отношения, работа, путь, сегодняшний день. Я отвечаю по расчётам всех
              двенадцати систем.
            </Text>
          </View>
          {!msgs.length && (
            <Row gap={8} style={{ flexWrap: 'wrap' }}>
              {SUGGEST.map((s) => (
                <Chip key={s} label={s} tone="violet" onPress={() => send(s)} />
              ))}
            </Row>
          )}
          {msgs.map((m) =>
            m.role === 'user' ? (
              <View key={m.id} style={[bubble, { alignSelf: 'flex-end', backgroundColor: C.goldSoft, borderColor: C.borderStrong }]}>
                <Text style={{ color: C.goldLight, fontSize: 15, lineHeight: 22 }}>{m.text}</Text>
              </View>
            ) : (
              <View key={m.id} style={[bubble, { alignSelf: 'flex-start', backgroundColor: C.card, gap: 8 }]}>
                <AiBadge demo={!!m.demo} />
                <Markdown text={m.text} />
              </View>
            ),
          )}
          {busy && (
            <View style={[bubble, { alignSelf: 'flex-start', backgroundColor: C.card, gap: 8 }]}>
              {live ? <Markdown text={live} /> : <ActivityIndicator color={C.gold} style={{ alignSelf: 'flex-start' }} />}
            </View>
          )}
          <DemoNote text={note} />
          {error && <P small style={{ color: C.danger }}>{error}</P>}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: C.border, backgroundColor: C.bg2, alignItems: 'flex-end' }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ваш вопрос…"
            placeholderTextColor={C.faint}
            selectionColor={C.gold}
            multiline
            maxLength={1000}
            style={{ flex: 1, maxHeight: 120, color: C.text, fontSize: 16, borderWidth: 1, borderColor: C.border, borderRadius: R.input, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: 'rgba(10,9,24,0.6)' }}
            onSubmitEditing={() => send(input)}
            onKeyPress={(e) => {
              // В браузере: Enter — отправить, Shift+Enter — новая строка
              const ne = e.nativeEvent as { key: string; shiftKey?: boolean };
              if (Platform.OS === 'web' && ne.key === 'Enter' && !ne.shiftKey) {
                (e as unknown as { preventDefault: () => void }).preventDefault();
                send(input);
              }
            }}
            submitBehavior="submit"
            returnKeyType="send"
          />
          <Pressable
            onPress={() => (busy ? abort.current?.abort() : send(input))}
            disabled={!busy && !input.trim()}
            accessibilityRole="button"
            accessibilityLabel={busy ? 'Остановить' : 'Отправить'}
            style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: busy || input.trim() ? C.gold : C.goldSoft, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: C.bg, fontSize: 20, fontWeight: '700' }}>{busy ? '■' : '↑'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const bubble = { maxWidth: '88%', borderRadius: 16, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, paddingVertical: 10 } as const;
