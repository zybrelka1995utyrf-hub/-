import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button, Card, Disclaimer, Eyebrow, H2, P, Row, Screen } from '@/components/ui';
import { Markdown } from '@/components/ai/Markdown';
import { AiBadge, DemoNote } from '@/components/ai/AiBadge';
import { ShareButton } from '@/components/ShareButton';
import { plainFromMarkdown } from '@/lib/shareText';
import { useReading } from '@/hooks/useReading';
import { latestPalm, useAiHistory } from '@/storage/aiHistory';
import { errorText, useAi } from '@/lib/ai/AiProvider';
import { streamAi } from '@/lib/ai/client';
import { buildAiContext } from '@/lib/ai/context';
import { demoPortrait } from '@/lib/ai/demo';
import { C } from '@/theme';

export default function PortraitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, reading } = useReading(id);
  const hist = useAiHistory(profile?.id);
  const { run, configured } = useAi();
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | undefined>();
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  if (!profile || !reading) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Портрет ИИ' }} />
        <P>Профиль не найден.</P>
      </Screen>
    );
  }

  const generate = async () => {
    setBusy(true);
    setError(null);
    setLive('');
    setNote(undefined);
    const palm = latestPalm(hist.data)?.answers;
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const res = await run(
        (srv) => streamAi(srv, '/v1/portrait', { context: buildAiContext(reading, new Date(), palm) }, { onDelta: setLive, signal: ctrl.signal }),
        () => ({ text: demoPortrait(reading, palm), truncated: false }),
      );
      hist.setPortrait({ text: res.value.text, demo: res.demo, at: new Date().toISOString(), truncated: res.value.truncated });
      setNote(res.note);
    } catch (e) {
      if (!ctrl.signal.aborted) setError(errorText(e));
    } finally {
      setBusy(false);
      setLive('');
      abort.current = null;
    }
  };

  const p = hist.data.portrait;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Портрет ИИ' }} />

      {!p && !busy && (
        <Card strong style={{ gap: 12 }}>
          <Eyebrow>Глубокий портрет</Eyebrow>
          <H2>{profile.birth.firstName}: все двенадцать систем в одном тексте</H2>
          <P small muted>
            ИИ прочитает расчёты всех систем и напишет цельный портрет: характер, любовь, работа, путь — и где традиции сходятся, а где
            спорят. Это займёт около минуты.
          </P>
          {!configured && <P small style={{ color: C.muted }}>ИИ-сервер не подключён — будет собран демо-портрет из готовых текстов.</P>}
          <P small style={{ color: latestPalm(hist.data) ? C.ok : C.muted }}>
            {latestPalm(hist.data) ? '✓ Учтём и разбор ваших ладоней.' : 'Сделайте разбор ладони — он тоже войдёт в портрет.'}
          </P>
          <Button title="Создать портрет" icon="✧" onPress={generate} disabled={!hist.ready} />
        </Card>
      )}

      {busy && (
        <Card style={{ gap: 12 }}>
          <Row gap={10} style={{ alignItems: 'center' }}>
            <ActivityIndicator color={C.gold} />
            <Text style={{ color: C.goldLight, fontWeight: '600' }}>{live ? 'Пишу портрет…' : 'Читаю карту…'}</Text>
          </Row>
          {live ? <Markdown text={live} /> : null}
          <Button title="Остановить" variant="ghost" onPress={() => abort.current?.abort()} />
        </Card>
      )}

      {error && (
        <Card style={{ gap: 8, borderColor: C.danger }}>
          <P small style={{ color: C.danger }}>{error}</P>
          <Button title="Попробовать снова" variant="ghost" onPress={generate} />
        </Card>
      )}

      {p && !busy && (
        <Card style={{ gap: 14 }}>
          <AiBadge demo={p.demo} at={p.at} />
          <Markdown text={p.text} />
          {p.truncated && <P small muted>Текст получился длиннее лимита и мог оборваться — попробуйте обновить.</P>}
          <DemoNote text={note} />
          <View style={{ gap: 8 }}>
            <ShareButton title="Портрет" label="Поделиться портретом" make={() => plainFromMarkdown(p.text)} />
            <Button title="Обновить портрет" variant="ghost" icon="↻" onPress={generate} />
            <Button title="Удалить портрет" variant="danger" onPress={() => hist.setPortrait(null)} />
          </View>
        </Card>
      )}
      <Disclaimer />
    </Screen>
  );
}
