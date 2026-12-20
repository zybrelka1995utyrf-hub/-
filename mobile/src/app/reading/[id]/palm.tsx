import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Button, Card, Disclaimer, Eyebrow, H2, P, Row, Screen, Segmented } from '@/components/ui';
import { Markdown } from '@/components/ai/Markdown';
import { AiBadge, DemoNote, fmtAt } from '@/components/ai/AiBadge';
import { PalmDiagram } from '@/components/ai/PalmDiagram';
import { useReading } from '@/hooks/useReading';
import { newId, useAiHistory, type PalmRecord } from '@/storage/aiHistory';
import { DEMO_NOTES, errorText, useAi } from '@/lib/ai/AiProvider';
import { AiError, streamAi } from '@/lib/ai/client';
import { buildAiContext } from '@/lib/ai/context';
import { PALM_QUESTIONS, palmFromAnswers, type PalmAnswers } from '@/lib/ai/demo';
import { pickPhoto, type Photo } from '@/lib/ai/images';
import { C, R } from '@/theme';

type Step = 'list' | 'hand' | 'photos' | 'survey' | 'view';
type Hand = 'left' | 'right';

const TIPS = [
  'Дневной свет или яркая лампа сбоку, без вспышки',
  'Ладонь целиком — от запястья до кончиков пальцев',
  'Пальцы слегка разведены, рука расслаблена',
  'Камера прямо над ладонью, на расстоянии 25–30 см',
];

const handName = (h: Hand) => (h === 'left' ? 'левая' : 'правая');
const other = (h: Hand): Hand => (h === 'left' ? 'right' : 'left');

export default function PalmScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, reading } = useReading(id);
  const hist = useAiHistory(profile?.id);
  const { run, configured } = useAi();
  const [step, setStep] = useState<Step>('list');
  const [dominant, setDominant] = useState<Hand>('right');
  const [photos, setPhotos] = useState<{ dominant?: Photo; other?: Photo }>({});
  const [answers, setAnswers] = useState<Partial<PalmAnswers>>({});
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [reshoot, setReshoot] = useState<string | null>(null);
  const [note, setNote] = useState<string | undefined>();
  const [viewId, setViewId] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  if (!profile || !reading) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Ладонь' }} />
        <P>Профиль не найден.</P>
      </Screen>
    );
  }

  const reset = () => {
    setPhotos({});
    setAnswers({});
    setError(null);
    setReshoot(null);
    setLive('');
  };

  const save = (rec: Omit<PalmRecord, 'id' | 'at'>) => {
    const full: PalmRecord = { ...rec, id: newId(), at: new Date().toISOString() };
    hist.addPalm(full);
    setViewId(full.id);
    setStep('view');
    reset();
  };

  const take = async (slot: 'dominant' | 'other', source: 'camera' | 'library') => {
    setError(null);
    const r = await pickPhoto(source);
    if (r.error) setError(r.error);
    if (r.photo) setPhotos((p) => ({ ...p, [slot]: r.photo }));
  };

  const analyze = async () => {
    if (!photos.dominant || !photos.other) return;
    setBusy(true);
    setError(null);
    setReshoot(null);
    setLive('');
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const res = await run(
        (srv) =>
          streamAi(
            srv,
            '/v1/palm',
            {
              context: buildAiContext(reading),
              dominant,
              images: {
                dominant: { mediaType: photos.dominant!.mediaType, data: photos.dominant!.base64 },
                other: { mediaType: photos.other!.mediaType, data: photos.other!.base64 },
              },
            },
            { onDelta: setLive, signal: ctrl.signal },
          ),
        () => null,
      );
      if (res.demo || !res.value) {
        // Без ИИ фото не разобрать — переходим к анкете
        setNote(res.note);
        setPhotos({});
        setStep('survey');
        return;
      }
      const text = res.value.text.trim();
      if (/^НУЖНО ПЕРЕСНЯТЬ:/i.test(text)) {
        setReshoot(text.replace(/^НУЖНО ПЕРЕСНЯТЬ:\s*/i, ''));
        return;
      }
      setNote(undefined);
      save({ text, demo: false, method: 'photo', dominant, truncated: res.value.truncated });
    } catch (e) {
      if (!ctrl.signal.aborted) setError(errorText(e));
      if (e instanceof AiError && e.code === 'too_large') setPhotos({});
    } finally {
      setBusy(false);
      setLive('');
      abort.current = null;
    }
  };

  const surveyDone = PALM_QUESTIONS.every((q) => answers[q.key]);
  const viewing = hist.data.palms.find((p) => p.id === viewId);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Ладонь' }} />

      {step === 'list' && (
        <>
          <Card strong style={{ gap: 12 }}>
            <Eyebrow>Хиромантия</Eyebrow>
            <H2>Две ладони: данное и созданное</H2>
            <P small muted>
              Ведущая рука (которой вы пишете) показывает то, что вы создали и развили сами. Другая — то, что дано от рождения. Разбор
              сравнивает обе и связывает их с вашей картой.
            </P>
            <P small muted>
              {configured
                ? 'Сфотографируйте обе ладони — ИИ разберёт линии и форму. Фото не сохраняются: ни на сервере, ни в телефоне. Остаётся только текст разбора.'
                : 'ИИ-сервер не подключён, поэтому разбор пройдёт по анкете: вы отметите форму ладони и линии по схемам.'}
            </P>
            <Button title="Новый разбор" icon="✋" onPress={() => { reset(); setNote(undefined); setStep('hand'); }} disabled={!hist.ready} />
          </Card>

          {hist.data.palms.length > 0 && (
            <Card style={{ gap: 4 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Eyebrow>Прошлые разборы</Eyebrow>
                <Text onPress={() => hist.clear('palms')} style={{ color: C.danger, fontSize: 12, fontWeight: '600' }} accessibilityRole="button">
                  Очистить всё
                </Text>
              </Row>
              {hist.data.palms.map((p) => (
                <Pressable key={p.id} onPress={() => { setViewId(p.id); setStep('view'); }} accessibilityRole="button" style={({ pressed }) => ({ paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.border, opacity: pressed ? 0.7 : 1 })}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <View style={{ gap: 2 }}>
                      <Text style={{ color: C.text, fontWeight: '600' }}>{p.method === 'photo' ? 'По фото' : 'По анкете'} · ведущая {handName(p.dominant)}</Text>
                      <Text style={{ color: C.muted, fontSize: 12 }}>{fmtAt(p.at)}</Text>
                    </View>
                    <AiBadge demo={p.demo} />
                  </Row>
                </Pressable>
              ))}
            </Card>
          )}
        </>
      )}

      {step === 'hand' && (
        <Card style={{ gap: 14 }}>
          <Eyebrow>Шаг 1</Eyebrow>
          <H2>Какая рука у вас ведущая?</H2>
          <P small muted>Та, которой вы пишете. Если владеете обеими одинаково — выберите ту, которой чаще пользуетесь.</P>
          <Segmented options={[{ key: 'right', label: 'Правая (правша)' }, { key: 'left', label: 'Левая (левша)' }]} value={dominant} onChange={setDominant} />
          <Button title={configured ? 'Дальше: фото ладоней' : 'Дальше: анкета'} onPress={() => setStep(configured ? 'photos' : 'survey')} />
          {configured && <Button title="Без фото — пройти анкету" variant="ghost" onPress={() => setStep('survey')} />}
          <Button title="Отмена" variant="ghost" onPress={() => setStep('list')} />
        </Card>
      )}

      {step === 'photos' && (
        <>
          <Card style={{ gap: 8 }}>
            <Eyebrow>Как снимать</Eyebrow>
            {TIPS.map((t) => (
              <Text key={t} style={{ color: C.text, fontSize: 14, lineHeight: 20 }}>
                <Text style={{ color: C.gold }}>✦ </Text>
                {t}
              </Text>
            ))}
          </Card>
          {(['dominant', 'other'] as const).map((slot, i) => {
            const hand = slot === 'dominant' ? dominant : other(dominant);
            const ph = photos[slot];
            return (
              <Card key={slot} style={{ gap: 10 }}>
                <Eyebrow>Фото {i + 1} из 2</Eyebrow>
                <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>
                  {slot === 'dominant' ? 'Ведущая' : 'Другая'} рука — {handName(hand)}
                </Text>
                <Text style={{ color: C.muted, fontSize: 13 }}>{slot === 'dominant' ? 'Что вы создали и развили сами' : 'Что дано от рождения'}</Text>
                {ph ? (
                  <Image source={{ uri: ph.uri }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: R.input, backgroundColor: C.bg2 }} contentFit="cover" />
                ) : (
                  <View style={{ alignItems: 'center', paddingVertical: 8 }}>
                    <PalmDiagram q="shape" value="air" size={70} />
                  </View>
                )}
                <Row gap={8}>
                  <Button title={ph ? 'Переснять' : 'Камера'} icon="◉" variant={ph ? 'ghost' : 'primary'} style={{ flex: 1 }} onPress={() => take(slot, 'camera')} disabled={busy} />
                  <Button title="Галерея" variant="ghost" style={{ flex: 1 }} onPress={() => take(slot, 'library')} disabled={busy} />
                </Row>
              </Card>
            );
          })}
          {reshoot && (
            <Card style={{ gap: 6, borderColor: C.gold }}>
              <Text style={{ color: C.goldLight, fontWeight: '700' }}>Нужно переснять</Text>
              <P small>{reshoot}</P>
            </Card>
          )}
          {busy ? (
            <Card style={{ gap: 10 }}>
              <Row gap={10} style={{ alignItems: 'center' }}>
                <ActivityIndicator color={C.gold} />
                <Text style={{ color: C.goldLight, fontWeight: '600' }}>{live ? 'Пишу разбор…' : 'Рассматриваю линии…'}</Text>
              </Row>
              {live ? <Markdown text={live} /> : null}
              <Button title="Остановить" variant="ghost" onPress={() => abort.current?.abort()} />
            </Card>
          ) : (
            <Button title="Сделать разбор" icon="✦" disabled={!photos.dominant || !photos.other} onPress={analyze} />
          )}
          {error && <P small style={{ color: C.danger }}>{error}</P>}
          {!busy && <Button title="Назад" variant="ghost" onPress={() => setStep('hand')} />}
        </>
      )}

      {step === 'survey' && (
        <>
          <Card style={{ gap: 8 }}>
            <Eyebrow>Анкета · ведущая рука ({handName(dominant)})</Eyebrow>
            <P small muted>Посмотрите на ладонь ведущей руки и выберите самый похожий вариант в каждом вопросе. Схемы — для правой руки.</P>
            <DemoNote text={note ?? (configured ? undefined : DEMO_NOTES.not_configured)} />
          </Card>
          {PALM_QUESTIONS.map((q, qi) => (
            <Card key={q.key} style={{ gap: 10 }}>
              <Text style={{ color: C.goldLight, fontSize: 17, fontWeight: '700' }}>
                {qi + 1}. {q.title}
              </Text>
              <P small muted>{q.hint}</P>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {q.options.map((o) => {
                  const active = answers[q.key] === o.value;
                  return (
                    <Pressable
                      key={o.value}
                      onPress={() => setAnswers((a) => ({ ...a, [q.key]: o.value }))}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={o.label}
                      style={{ width: '48%', flexGrow: 1, alignItems: 'center', gap: 4, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: active ? C.gold : C.border, backgroundColor: active ? C.goldSoft : 'rgba(10,9,24,0.4)' }}
                    >
                      <PalmDiagram q={q.key} value={o.value} active={active} size={92} />
                      <Text style={{ color: active ? C.goldLight : C.text, fontWeight: '600', fontSize: 13, textAlign: 'center' }}>{o.label}</Text>
                      <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center' }}>{o.desc}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          ))}
          <Button
            title={surveyDone ? 'Получить разбор' : `Ответьте на все вопросы (${PALM_QUESTIONS.filter((q) => answers[q.key]).length}/5)`}
            icon="✦"
            disabled={!surveyDone}
            onPress={() => save({ text: palmFromAnswers(answers as PalmAnswers, reading), demo: true, method: 'survey', dominant })}
          />
          <Button title="Назад" variant="ghost" onPress={() => setStep('hand')} />
        </>
      )}

      {step === 'view' && viewing && (
        <Card style={{ gap: 14 }}>
          <AiBadge demo={viewing.demo} at={viewing.at} />
          <Text style={{ color: C.muted, fontSize: 13 }}>
            {viewing.method === 'photo' ? 'Разбор по фото' : 'Разбор по анкете'} · ведущая рука — {handName(viewing.dominant)}
          </Text>
          <Markdown text={viewing.text} />
          {viewing.truncated && <P small muted>Текст мог оборваться из-за лимита длины.</P>}
          <Button title="К списку разборов" variant="ghost" onPress={() => setStep('list')} />
          <Button
            title="Удалить разбор"
            variant="danger"
            onPress={() => {
              hist.removePalm(viewing.id);
              setStep('list');
            }}
          />
        </Card>
      )}
      <P small muted style={{ textAlign: 'center', color: C.faint }}>
        Хиромантия — традиция символов, а не медицина: по руке не определяют здоровье и продолжительность жизни.
      </P>
      <Disclaimer />
    </Screen>
  );
}
