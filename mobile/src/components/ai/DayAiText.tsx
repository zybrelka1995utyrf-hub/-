import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button, Card, P, Row } from '@/components/ui';
import { Markdown } from './Markdown';
import { AiBadge, DemoNote } from './AiBadge';
import type { DayForecast } from '@/engine/forecast';
import type { Reading } from '@/engine/synthesis';
import { useAiHistory } from '@/storage/aiHistory';
import { errorText, useAi } from '@/lib/ai/AiProvider';
import { callAi } from '@/lib/ai/client';
import { buildAiContext, dayFacts, dayLabel } from '@/lib/ai/context';
import { demoDayText } from '@/lib/ai/demo';
import { C } from '@/theme';

const ymd = (f: DayForecast) => `${f.date.y}-${String(f.date.m).padStart(2, '0')}-${String(f.date.d).padStart(2, '0')}`;

/** Кнопка «Текст дня от ИИ»: запрос только по нажатию, ответ сохраняется на телефоне */
export function DayAiText({ f, reading, profileId }: { f: DayForecast; reading: Reading; profileId: string }) {
  const hist = useAiHistory(profileId);
  const { run } = useAi();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | undefined>();
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const key = ymd(f);
  const saved = hist.data.days[key];

  const generate = async () => {
    setBusy(true);
    setError(null);
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const res = await run(
        (srv) => callAi(srv, '/v1/day', { context: buildAiContext(reading), date: dayLabel(f), facts: dayFacts(f) }, { signal: ctrl.signal }),
        () => ({ text: demoDayText(f) }),
      );
      hist.setDay(key, { text: res.value.text, demo: res.demo, at: new Date().toISOString() });
      setNote(res.note);
    } catch (e) {
      if (!ctrl.signal.aborted) setError(errorText(e));
    } finally {
      setBusy(false);
      abort.current = null;
    }
  };

  if (busy) {
    return (
      <Card style={{ gap: 10, borderColor: 'rgba(154,127,245,0.45)' }}>
        <Row gap={10} style={{ alignItems: 'center' }}>
          <ActivityIndicator color={C.violet} />
          <Text style={{ color: '#CDBEFF', fontWeight: '600' }}>Пересказываю день…</Text>
        </Row>
      </Card>
    );
  }
  if (saved) {
    return (
      <Card style={{ gap: 10, borderColor: 'rgba(154,127,245,0.45)' }}>
        <AiBadge demo={saved.demo} at={saved.at} />
        <Markdown text={saved.text} />
        <DemoNote text={note} />
        <View style={{ alignItems: 'flex-start' }}>
          <Text onPress={generate} style={{ color: C.gold, fontWeight: '600', fontSize: 13 }} accessibilityRole="button">
            ↻ Пересказать заново
          </Text>
        </View>
      </Card>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <Button title="Текст дня от ИИ" icon="✦" variant="ghost" onPress={generate} disabled={!hist.ready} />
      {error && <P small style={{ color: C.danger }}>{error}</P>}
    </View>
  );
}
