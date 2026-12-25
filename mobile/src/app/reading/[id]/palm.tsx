import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { Accordion, Button, Card, Disclaimer, Eyebrow, H2, P, Row, Screen, Segmented } from '@/components/ui';
import { Markdown } from '@/components/ai/Markdown';
import { AiBadge, DemoNote, fmtAt } from '@/components/ai/AiBadge';
import { PalmDiagram } from '@/components/ai/PalmDiagram';
import { useReading } from '@/hooks/useReading';
import { latestPalm, newId, useAiHistory, type PalmRecord } from '@/storage/aiHistory';
import { DEMO_NOTES, errorText, useAi } from '@/lib/ai/AiProvider';
import { AiError, streamAi } from '@/lib/ai/client';
import { buildAiContext } from '@/lib/ai/context';
import type { Photo } from '@/lib/ai/images';
import { PhotoButton } from '@/components/PhotoButton';
import { PALM_QUESTIONS, buildPalmReading, isCompletePalm, palmMarkdown, parsePalmMarkup, type PalmAnswers, type PalmKey } from '@/engine/palm';
import { C, R } from '@/theme';

type Step = 'list' | 'hand' | 'photos' | 'survey' | 'view';
type Hand = 'left' | 'right';

const TIPS = [
  'Дневной свет или яркая лампа сбоку, без вспышки',
  'Ладонь целиком — от запястья до кончиков пальцев',
  'Пальцы слегка разведены, рука расслаблена',
  'Камера прямо над ладонью, на расстоянии 25–30 см',
  'Чтобы линии были виднее, слегка согните ладонь',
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
  /** Если уточняем разметку уже сохранённого разбора */
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [reshoot, setReshoot] = useState<string | null>(null);
  const [note, setNote] = useState<string | undefined>();
  const [viewId, setViewId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const viewing = hist.data.palms.find((p) => p.id === viewId);
  const inPortraitId = latestPalm(hist.data)?.id;
  const detailed = useMemo(
    () => (viewing && reading && isCompletePalm(viewing.answers) ? buildPalmReading(viewing.answers, reading, { dominant: viewing.dominant, method: viewing.method }) : null),
    [viewing, reading],
  );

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
    setEditingId(null);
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

  const took = (slot: 'dominant' | 'other', r: { photo?: Photo; error?: string }) => {
    setError(r.error ?? null);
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
            { onDelta: (t) => setLive(parsePalmMarkup(t).text), signal: ctrl.signal },
          ),
        () => null,
      );
      if (res.demo || !res.value) {
        // ИИ недоступен — размечаем линии сами, фото остаются перед глазами
        setNote(res.note);
        setStep('survey');
        return;
      }
      const raw = res.value.text.trim();
      if (/^НУЖНО ПЕРЕСНЯТЬ:/i.test(raw)) {
        setReshoot(raw.replace(/^НУЖНО ПЕРЕСНЯТЬ:\s*/i, ''));
        return;
      }
      const parsed = parsePalmMarkup(raw);
      setNote(undefined);
      save({ text: parsed.text, demo: false, method: 'photo', dominant, truncated: res.value.truncated, answers: parsed.answers });
    } catch (e) {
      if (!ctrl.signal.aborted) setError(errorText(e));
      if (e instanceof AiError && e.code === 'too_large') setPhotos({});
    } finally {
      setBusy(false);
      setLive('');
      abort.current = null;
    }
  };

  const finishSurvey = () => {
    if (!isCompletePalm(answers)) return;
    if (editingId) {
      const rec = hist.data.palms.find((p) => p.id === editingId);
      if (rec) {
        hist.updatePalm(editingId, {
          answers,
          ...(rec.method === 'survey' ? { text: palmMarkdown(buildPalmReading(answers, reading, { dominant: rec.dominant, method: 'survey' })) } : {}),
        });
      }
      setViewId(editingId);
      setStep('view');
      reset();
      return;
    }
    save({ text: palmMarkdown(buildPalmReading(answers, reading, { dominant, method: 'survey' })), demo: true, method: 'survey', dominant, answers });
  };

  const answered = PALM_QUESTIONS.filter((q) => answers[q.key]).length;
  const surveyDone = answered === PALM_QUESTIONS.length;
  const photoFor = (k: PalmKey) => (k === 'other' ? photos.other : photos.dominant);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Ладонь' }} />

      {step === 'list' && (
        <>
          <Card strong style={{ gap: 12 }}>
            <Eyebrow>Хиромантия</Eyebrow>
            <H2>Две ладони: данное и созданное</H2>
            <P small muted>
              Ведущая рука (которой вы пишете) показывает то, что вы создали и развили сами. Другая — то, что дано от рождения. Разбор описывает форму руки, все главные
              линии и холмы и связывает их с вашей картой. Итог входит в общий портрет и в подробную консультацию.
            </P>
            <P small muted>
              {configured
                ? 'Сфотографируйте обе ладони — ИИ разберёт линии и форму. Или разметьте линии сами по схемам, глядя на своё фото.'
                : 'Сфотографируйте ладони и разметьте линии по схемам: фото будет рядом с каждым вопросом. С подключённым ИИ-сервером линии можно разобрать прямо по фото.'}{' '}
              Фото не сохраняются ни на сервере, ни в телефоне: остаётся только текст разбора.
            </P>
            <Button
              title="Новый разбор"
              icon="✋"
              onPress={() => {
                reset();
                setNote(undefined);
                setStep('hand');
              }}
              disabled={!hist.ready}
            />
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
                <Pressable
                  key={p.id}
                  onPress={() => {
                    setViewId(p.id);
                    setStep('view');
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => ({ paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.border, opacity: pressed ? 0.7 : 1 })}
                >
                  <Row style={{ justifyContent: 'space-between' }}>
                    <View style={{ gap: 2, flex: 1 }}>
                      <Text style={{ color: C.text, fontWeight: '600' }}>
                        {p.method === 'photo' ? 'По фото' : 'По схемам'} · ведущая {handName(p.dominant)}
                      </Text>
                      <Text style={{ color: C.muted, fontSize: 12 }}>
                        {fmtAt(p.at)}
                        {p.id === inPortraitId ? ' · в общем портрете' : ''}
                      </Text>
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
          <Segmented
            options={[
              { key: 'right', label: 'Правая (правша)' },
              { key: 'left', label: 'Левая (левша)' },
            ]}
            value={dominant}
            onChange={setDominant}
          />
          <Button title="Дальше: фото ладоней" icon="◉" onPress={() => setStep('photos')} />
          <Button title="Без фото — сразу к схемам" variant="ghost" onPress={() => setStep('survey')} />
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
                  <Pressable onPress={() => setZoom(ph.uri)} accessibilityRole="imagebutton" accessibilityLabel="Открыть фото крупно">
                    <Image source={{ uri: ph.uri }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: R.input, backgroundColor: C.bg2 }} contentFit="cover" />
                  </Pressable>
                ) : (
                  <View style={{ alignItems: 'center', paddingVertical: 8 }}>
                    <PalmDiagram q="other" value="same" size={70} />
                  </View>
                )}
                <Row gap={8}>
                  <PhotoButton
                    source="camera"
                    title={ph ? 'Переснять' : 'Камера'}
                    icon="◉"
                    variant={ph ? 'ghost' : 'primary'}
                    style={{ flex: 1 }}
                    disabled={busy}
                    onResult={(r) => took(slot, r)}
                  />
                  <PhotoButton source="library" title="Галерея" variant="ghost" style={{ flex: 1 }} disabled={busy} onResult={(r) => took(slot, r)} />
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
            <>
              {configured && <Button title="Разбор ИИ по фото" icon="✦" disabled={!photos.dominant || !photos.other} onPress={analyze} />}
              <Button
                title={configured ? 'Разметить линии самому' : 'Дальше: разметить линии по схемам'}
                icon={configured ? undefined : '✦'}
                variant={configured ? 'ghost' : 'primary'}
                onPress={() => setStep('survey')}
              />
              {!configured && (
                <P small muted>
                  ИИ-сервер не подключён, поэтому приложение не распознаёт линии на фото само. На следующем шаге ваше фото будет рядом с каждой схемой — сравните и выберите
                  похожий вариант. Можно продолжить и без фото.
                </P>
              )}
            </>
          )}
          {error && <P small style={{ color: C.danger }}>{error}</P>}
          {!busy && <Button title="Назад" variant="ghost" onPress={() => setStep('hand')} />}
        </>
      )}

      {step === 'survey' && (
        <>
          <Card style={{ gap: 8 }}>
            <Eyebrow>{editingId ? 'Уточнение разметки' : `Разметка · ведущая рука (${handName(dominant)})`}</Eyebrow>
            <P small muted>
              Посмотрите на ладонь ведущей руки{photos.dominant ? ' или на её фото' : ''} и выберите самый похожий вариант в каждом вопросе. Схемы нарисованы для правой руки:
              у левой всё зеркально.
            </P>
            {!editingId && <DemoNote text={note ?? (configured ? undefined : DEMO_NOTES.not_configured)} />}
          </Card>
          {PALM_QUESTIONS.map((q, qi) => {
            const ph = photoFor(q.key);
            return (
              <Card key={q.key} style={{ gap: 10 }}>
                <Row style={{ alignItems: 'flex-start' }} gap={12}>
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={{ color: C.goldLight, fontSize: 17, fontWeight: '700' }}>
                      {qi + 1}. {q.title}
                    </Text>
                    <P small muted>{q.hint}</P>
                  </View>
                  {ph && (
                    <Pressable onPress={() => setZoom(ph.uri)} accessibilityRole="imagebutton" accessibilityLabel="Открыть фото ладони крупно">
                      <Image source={{ uri: ph.uri }} style={{ width: 84, height: 112, borderRadius: 10, backgroundColor: C.bg2 }} contentFit="cover" />
                      <Text style={{ color: C.muted, fontSize: 10, textAlign: 'center', marginTop: 2 }}>крупнее ⤢</Text>
                    </Pressable>
                  )}
                </Row>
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
                        style={{
                          width: '48%',
                          flexGrow: 1,
                          alignItems: 'center',
                          gap: 4,
                          padding: 10,
                          borderRadius: 14,
                          borderWidth: 1,
                          borderColor: active ? C.gold : C.border,
                          backgroundColor: active ? C.goldSoft : 'rgba(10,9,24,0.4)',
                        }}
                      >
                        <PalmDiagram q={q.key} value={o.value} active={active} size={92} />
                        <Text style={{ color: active ? C.goldLight : C.text, fontWeight: '600', fontSize: 13, textAlign: 'center' }}>{o.label}</Text>
                        <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center' }}>{o.desc}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Card>
            );
          })}
          <Button
            title={surveyDone ? (editingId ? 'Сохранить разметку' : 'Получить разбор') : `Ответьте на все вопросы (${answered}/${PALM_QUESTIONS.length})`}
            icon="✦"
            disabled={!surveyDone}
            onPress={finishSurvey}
          />
          <Button
            title="Назад"
            variant="ghost"
            onPress={() => {
              if (editingId) {
                setViewId(editingId);
                setStep('view');
                reset();
              } else setStep(photos.dominant || photos.other ? 'photos' : 'hand');
            }}
          />
        </>
      )}

      {step === 'view' && viewing && (
        <>
          <Card style={{ gap: 14 }}>
            <AiBadge demo={viewing.demo} at={viewing.at} />
            <Text style={{ color: C.muted, fontSize: 13 }}>
              {viewing.method === 'photo' ? 'Разбор ИИ по фото' : 'Разбор по схемам'} · ведущая рука — {handName(viewing.dominant)}
            </Text>
            {viewing.id === inPortraitId && (
              <Text style={{ color: C.ok, fontSize: 13 }}>✓ Этот разбор входит в общий портрет и в подробную консультацию.</Text>
            )}
            {viewing.method === 'survey' && detailed ? (
              detailed.sections.map((s) => (
                <View key={s.title} style={{ gap: 6 }}>
                  <Text style={{ color: C.goldLight, fontWeight: '700', fontSize: 17 }}>{s.title}</Text>
                  {s.paras.map((p, i) => (
                    <P key={i} style={{ lineHeight: 24 }}>
                      {p}
                    </P>
                  ))}
                </View>
              ))
            ) : (
              <Markdown text={viewing.text} />
            )}
            {viewing.truncated && <P small muted>Текст мог оборваться из-за лимита длины.</P>}
          </Card>

          {viewing.method === 'photo' && detailed && (
            <Accordion title="Подробно о каждой линии" subtitle="Что значит каждая линия в традиции и как она связана с картой" icon="✋">
              {detailed.sections.map((s) => (
                <View key={s.title} style={{ gap: 6 }}>
                  <Text style={{ color: C.goldLight, fontWeight: '700', fontSize: 16 }}>{s.title}</Text>
                  {s.paras.map((p, i) => (
                    <P key={i} small>
                      {p}
                    </P>
                  ))}
                </View>
              ))}
            </Accordion>
          )}

          {!isCompletePalm(viewing.answers) && (
            <Card style={{ gap: 6, borderColor: C.gold }}>
              <Text style={{ color: C.goldLight, fontWeight: '700' }}>Разметка линий не заполнена</Text>
              <P small>Отметьте линии по схемам — тогда разбор войдёт в общий портрет и консультацию, а здесь появится подробное описание каждой линии.</P>
            </Card>
          )}

          <Button
            title={isCompletePalm(viewing.answers) ? 'Уточнить разметку линий' : 'Разметить линии'}
            icon="✎"
            variant="ghost"
            onPress={() => {
              setAnswers(viewing.answers ?? {});
              setDominant(viewing.dominant);
              setPhotos({});
              setEditingId(viewing.id);
              setStep('survey');
            }}
          />
          <Button title="К списку разборов" variant="ghost" onPress={() => setStep('list')} />
          <Button
            title="Удалить разбор"
            variant="danger"
            onPress={() => {
              hist.removePalm(viewing.id);
              setStep('list');
            }}
          />
        </>
      )}

      <P small muted style={{ textAlign: 'center', color: C.faint }}>
        Хиромантия — традиция символов, а не медицина: по руке не определяют здоровье и продолжительность жизни.
      </P>
      <Disclaimer />

      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable onPress={() => setZoom(null)} style={{ flex: 1, backgroundColor: 'rgba(5,4,14,0.96)', justifyContent: 'center', padding: 12 }} accessibilityLabel="Закрыть фото">
          {zoom && <Image source={{ uri: zoom }} style={{ width: '100%', height: '88%' }} contentFit="contain" />}
          <Text style={{ color: C.goldLight, textAlign: 'center', marginTop: 10 }}>Нажмите, чтобы закрыть</Text>
        </Pressable>
      </Modal>
    </Screen>
  );
}
