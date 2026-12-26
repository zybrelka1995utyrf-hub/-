import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { Accordion, Button, Card, Disclaimer, Eyebrow, H2, P, Row, Screen, Segmented } from '@/components/ui';
import { Markdown } from '@/components/ai/Markdown';
import { AiBadge, DemoNote, fmtAt } from '@/components/ai/AiBadge';
import { PalmDiagram } from '@/components/ai/PalmDiagram';
import { PalmLines } from '@/components/ai/PalmLines';
import { useReading } from '@/hooks/useReading';
import { latestPalm, newId, useAiHistory, type PalmRecord } from '@/storage/aiHistory';
import { errorText, useAi } from '@/lib/ai/AiProvider';
import { AiError, streamAi } from '@/lib/ai/client';
import { buildAiContext } from '@/lib/ai/context';
import type { Photo } from '@/lib/ai/images';
import { PhotoButton } from '@/components/PhotoButton';
import { loadPixels } from '@/lib/palmPixels';
import { compareHands, detectPalm, toTrace, type PalmDetection, type PalmTrace } from '@/engine/palmVision';
import { PALM_QUESTIONS, buildPalmReading, isCompletePalm, palmMarkdown, parsePalmMarkup, type PalmAnswers, type PalmKey } from '@/engine/palm';
import { C, R } from '@/theme';

type Step = 'list' | 'hand' | 'photos' | 'survey' | 'view';
type Hand = 'left' | 'right';
type Slot = 'dominant' | 'other';
type Detect = { busy: true } | { busy: false; d: PalmDetection; trace?: PalmTrace; error?: string };

const methodName = (m: PalmRecord['method']) => (m === 'photo' ? 'Разбор ИИ по фото' : m === 'auto' ? 'Линии распознаны по фото' : 'Разбор по схемам');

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
  const [det, setDet] = useState<{ dominant?: Detect; other?: Detect }>({});
  /** Линии, найденные на фото, — переходят в разбор, если разметку подтверждают или правят */
  const [autoTrace, setAutoTrace] = useState<PalmTrace | null>(null);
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
    setDet({});
    setAutoTrace(null);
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

  const detect = async (slot: Slot, ph: Photo) => {
    setDet((d) => ({ ...d, [slot]: { busy: true } }));
    // Даём экрану показать «Ищу линии…», затем считаем
    await new Promise((res) => setTimeout(res, 30));
    try {
      const px = await loadPixels(ph.uri, ph.width, ph.height);
      const hand = slot === 'dominant' ? dominant : other(dominant);
      const d = detectPalm(px, { hand });
      setDet((s) => ({ ...s, [slot]: { busy: false, d, trace: d.ok ? toTrace(d, px.width, px.height) : undefined } }));
    } catch (e) {
      const d = detectPalm({ width: 1, height: 1, data: new Uint8Array(4) });
      setDet((s) => ({ ...s, [slot]: { busy: false, d, error: `Не удалось прочитать фото: ${e instanceof Error ? e.message : String(e)}` } }));
    }
  };

  const took = (slot: Slot, r: { photo?: Photo; error?: string }) => {
    setError(r.error ?? null);
    if (r.photo) {
      setPhotos((p) => ({ ...p, [slot]: r.photo }));
      void detect(slot, r.photo);
    }
  };

  const ready = (slot: Slot) => {
    const x = det[slot];
    return x && !x.busy && x.d.ok && x.trace ? { d: x.d, trace: x.trace } : null;
  };

  /** Разметка из распознанных линий; сравнение со второй рукой — если есть её фото */
  const autoAnswers = (): Partial<PalmAnswers> => {
    const dm = ready('dominant');
    if (!dm) return {};
    const ot = ready('other');
    const cmp = ot ? compareHands(dm.d, ot.d) : undefined;
    return { ...dm.d.answers, ...(cmp ? { other: cmp } : {}) };
  };

  const decode = () => {
    const dm = ready('dominant');
    if (!dm) return;
    const a = autoAnswers();
    if (!isCompletePalm(a)) {
      setAnswers(a);
      setAutoTrace(dm.trace);
      setStep('survey');
      return;
    }
    save({ text: palmMarkdown(buildPalmReading(a, reading, { dominant, method: 'auto' })), demo: true, method: 'auto', dominant, answers: a, trace: dm.trace });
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
          ...(rec.method !== 'photo' ? { text: palmMarkdown(buildPalmReading(answers, reading, { dominant: rec.dominant, method: rec.method })) } : {}),
        });
      }
      setViewId(editingId);
      setStep('view');
      reset();
      return;
    }
    const method = autoTrace ? 'auto' : 'survey';
    save({ text: palmMarkdown(buildPalmReading(answers, reading, { dominant, method })), demo: true, method, dominant, answers, ...(autoTrace ? { trace: autoTrace } : {}) });
  };

  const answered = PALM_QUESTIONS.filter((q) => answers[q.key]).length;
  // После распознавания необязательные вопросы (например, холмы) можно пропустить
  const surveyDone = autoTrace || editingId ? isCompletePalm(answers) : answered === PALM_QUESTIONS.length;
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
              Сфотографируйте ладонь: приложение само найдёт линии, прорисует их цветом прямо на фото и расшифрует каждую. Фото второй руки — по желанию, для
              сравнения. Если линия определилась неточно, разметку можно поправить по схемам.{configured ? ' Есть и подробный разбор ИИ по фото.' : ''} Распознавание идёт
              прямо в телефоне. Фото никуда не отправляется и не сохраняется: остаются только найденные линии и текст разбора.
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
                        {methodName(p.method)} · ведущая {handName(p.dominant)}
                      </Text>
                      <Text style={{ color: C.muted, fontSize: 12 }}>
                        {fmtAt(p.at)}
                        {p.id === inPortraitId ? ' · в общем портрете' : ''}
                      </Text>
                    </View>
                    <AiBadge demo={p.demo} label={p.method === 'auto' ? '✋ ФОТО' : undefined} />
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
                <Eyebrow>{i === 0 ? 'Фото 1 — главное' : 'Фото 2 — по желанию'}</Eyebrow>
                <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>
                  {slot === 'dominant' ? 'Ведущая' : 'Другая'} рука — {handName(hand)}
                </Text>
                <Text style={{ color: C.muted, fontSize: 13 }}>{slot === 'dominant' ? 'Что вы создали и развили сами' : 'Что дано от рождения'}</Text>
                {ph ? (
                  <PhotoResult
                    ph={ph}
                    x={det[slot]}
                    main={slot === 'dominant'}
                    onZoom={() => setZoom(ph.uri)}
                  />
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
              <Button
                title={det.dominant?.busy || det.other?.busy ? 'Ищу линии…' : 'Расшифровать ладонь'}
                icon="✋"
                disabled={!ready('dominant') || !!det.other?.busy}
                onPress={decode}
              />
              {ready('dominant') && (
                <Button
                  title="Проверить и поправить линии"
                  icon="✎"
                  variant="ghost"
                  onPress={() => {
                    setAnswers(autoAnswers());
                    setAutoTrace(ready('dominant')!.trace);
                    setStep('survey');
                  }}
                />
              )}
              {configured && <Button title="Подробный разбор ИИ по двум фото" icon="✦" variant="ghost" disabled={!photos.dominant || !photos.other} onPress={analyze} />}
              <Button
                title="Разметить линии самому по схемам"
                variant="ghost"
                onPress={() => {
                  setAnswers({});
                  setAutoTrace(null);
                  setStep('survey');
                }}
              />
              {!photos.dominant && <P small muted>Сфотографируйте ведущую ладонь — линии появятся на фото сами.</P>}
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
            {autoTrace ? (
              <Text style={{ color: C.ok, fontSize: 13 }}>✓ Ответы уже выбраны по распознанным линиям. Проверьте их и поправьте, если что-то не так.</Text>
            ) : (
              !editingId && note && <DemoNote text={note} />
            )}
          </Card>
          {autoTrace && (
            <Card>
              <PalmLines trace={autoTrace} uri={photos.dominant?.uri} answers={answers} />
            </Card>
          )}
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
                    {autoTrace && !answers[q.key] && (
                      <Text style={{ color: C.muted, fontSize: 12, fontStyle: 'italic' }}>
                        {q.key === 'mount' ? 'Холмы по фото не определить — отметьте сами, если хотите.' : 'Не определилось по фото — можно отметить или пропустить.'}
                      </Text>
                    )}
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
            <AiBadge demo={viewing.demo} at={viewing.at} label={viewing.method === 'auto' ? '✋ ПО ФОТО' : undefined} />
            <Text style={{ color: C.muted, fontSize: 13 }}>
              {methodName(viewing.method)} · ведущая рука — {handName(viewing.dominant)}
            </Text>
            {viewing.trace && (
              <View style={{ gap: 6 }}>
                <Eyebrow>Ваши линии</Eyebrow>
                <PalmLines trace={viewing.trace} answers={viewing.answers} />
              </View>
            )}
            {viewing.id === inPortraitId && (
              <Text style={{ color: C.ok, fontSize: 13 }}>✓ Этот разбор входит в общий портрет и в подробную консультацию.</Text>
            )}
            {viewing.method !== 'photo' && detailed ? (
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

/** Фото с результатом распознавания: линии поверх фото, ожидание или причина неудачи */
function PhotoResult({ ph, x, main, onZoom }: { ph: Photo; x?: Detect; main: boolean; onZoom: () => void }) {
  const ok = x && !x.busy && x.d.ok && x.trace ? { d: x.d, trace: x.trace } : null;
  return (
    <View style={{ gap: 8 }}>
      {ok ? (
        <PalmLines trace={ok.trace} uri={ph.uri} answers={main ? ok.d.answers : undefined} legend={main} />
      ) : (
        <Pressable onPress={onZoom} accessibilityRole="imagebutton" accessibilityLabel="Открыть фото крупно">
          <Image source={{ uri: ph.uri }} style={{ width: '100%', aspectRatio: (ph.width || 3) / (ph.height || 4), borderRadius: R.input, backgroundColor: C.bg2 }} contentFit="cover" />
        </Pressable>
      )}
      {x?.busy && (
        <Row gap={8} style={{ alignItems: 'center' }}>
          <ActivityIndicator color={C.gold} />
          <Text style={{ color: C.goldLight }}>Ищу ладонь и линии…</Text>
        </Row>
      )}
      {x && !x.busy && !ok && (
        <View style={{ gap: 4, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: C.gold }}>
          <Text style={{ color: C.goldLight, fontWeight: '700' }}>Линии не распознались</Text>
          <P small>{x.error ?? x.d.reason}</P>
          <P small muted>Переснимите по советам выше или отметьте линии сами по схемам.</P>
        </View>
      )}
      {ok && !main && <Text style={{ color: C.muted, fontSize: 13 }}>Линии найдены — сравню с ведущей рукой.</Text>}
      {ok && main && !ok.d.fingersFound && <Text style={{ color: C.muted, fontSize: 12 }}>Пальцы видны не целиком — форму руки лучше проверить в разметке.</Text>}
      {ok && main && (
        <Text onPress={onZoom} style={{ color: C.muted, fontSize: 12 }} accessibilityRole="button">
          Открыть фото без линий ⤢
        </Text>
      )}
    </View>
  );
}
