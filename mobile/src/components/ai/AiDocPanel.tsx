import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button, Card, Eyebrow, H2, P, Row } from '@/components/ui';
import { Markdown } from '@/components/ai/Markdown';
import { AiBadge, DemoNote } from '@/components/ai/AiBadge';
import { ShareButton } from '@/components/ShareButton';
import { plainFromMarkdown } from '@/lib/shareText';
import { errorText, useAi } from '@/lib/ai/AiProvider';
import type { AiServer } from '@/lib/ai/client';
import { useAiDoc } from '@/storage/aiDocs';
import { C } from '@/theme';

/**
 * Один ИИ-текст, который хранится на телефоне (портрет пары, разбор дома).
 * Без сервера или без согласия — демо-текст, собранный на телефоне.
 */
export function AiDocPanel({
  docKey,
  eyebrow,
  title,
  intro,
  button,
  busyLabel,
  extra,
  request,
  demo,
}: {
  docKey: string;
  eyebrow: string;
  title: string;
  intro: string;
  button: string;
  busyLabel: string;
  /** Дополнительные настройки над кнопкой (например, «отправить фото плана») */
  extra?: ReactNode;
  request: (srv: AiServer, onDelta: (t: string) => void, signal: AbortSignal) => Promise<{ text: string; truncated: boolean }>;
  demo: () => string;
}) {
  const doc = useAiDoc(docKey);
  const { run, configured } = useAi();
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | undefined>();
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const generate = async () => {
    setBusy(true);
    setError(null);
    setLive('');
    setNote(undefined);
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const res = await run(
        (srv) => request(srv, setLive, ctrl.signal),
        () => ({ text: demo(), truncated: false }),
      );
      doc.set({ text: res.value.text, demo: res.demo, at: new Date().toISOString(), truncated: res.value.truncated });
      setNote(res.note);
    } catch (e) {
      if (!ctrl.signal.aborted) setError(errorText(e));
    } finally {
      setBusy(false);
      setLive('');
      abort.current = null;
    }
  };

  const d = doc.doc;
  return (
    <View style={{ gap: 14 }}>
      {!d && !busy && (
        <Card strong style={{ gap: 12 }}>
          <Eyebrow>{eyebrow}</Eyebrow>
          <H2>{title}</H2>
          <P small muted>
            {intro}
          </P>
          {extra}
          {!configured && <P small style={{ color: C.muted }}>ИИ-сервер не подключён — будет собран демо-текст из готовых фрагментов.</P>}
          <Button title={button} icon="✧" onPress={generate} disabled={!doc.ready} />
        </Card>
      )}

      {busy && (
        <Card style={{ gap: 12 }}>
          <Row gap={10} style={{ alignItems: 'center' }}>
            <ActivityIndicator color={C.gold} />
            <Text style={{ color: C.goldLight, fontWeight: '600' }}>{live ? busyLabel : 'Читаю расчёты…'}</Text>
          </Row>
          {live ? <Markdown text={live} /> : null}
          <Button title="Остановить" variant="ghost" onPress={() => abort.current?.abort()} />
        </Card>
      )}

      {error && (
        <Card style={{ gap: 8, borderColor: C.danger }}>
          <P small style={{ color: C.danger }}>
            {error}
          </P>
          <Button title="Попробовать снова" variant="ghost" onPress={generate} />
        </Card>
      )}

      {d && !busy && (
        <Card style={{ gap: 14 }}>
          <AiBadge demo={d.demo} at={d.at} />
          <Markdown text={d.text} />
          {d.truncated && <P small muted>Текст получился длиннее лимита и мог оборваться — попробуйте обновить.</P>}
          <DemoNote text={note} />
          {extra}
          <View style={{ gap: 8 }}>
            <ShareButton title={title} label="Поделиться текстом" make={() => plainFromMarkdown(d.text)} />
            <Button title="Обновить" variant="ghost" icon="↻" onPress={generate} />
            <Button title="Удалить текст" variant="danger" onPress={() => doc.set(null)} />
          </View>
        </Card>
      )}
    </View>
  );
}
