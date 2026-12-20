import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Accordion, Button, Card, Chip, Disclaimer, Eyebrow, H2, KeyValue, P, Row, Screen, Segmented } from '@/components/ui';
import { Bullet, capitalize, fmtDay, MONTHS, ScoreRing, SphereBar, sameDay, scoreColor } from '@/components/forecast/common';
import { KootaBar, PairCalendar, PERSON_COLORS, SynastryWheel } from '@/components/compat/charts';
import { AiDocPanel } from '@/components/ai/AiDocPanel';
import { ShareButton } from '@/components/ShareButton';
import { pairShareText } from '@/lib/shareText';
import { SYSTEM_ICONS } from '@/components/systemsMeta';
import { useDeferredCompute } from '@/hooks/useDeferred';
import type { Reading } from '@/engine/synthesis';
import { readingFor } from '@/lib/readingCache';
import { computeCompat, RELATIONS, synTitle, type CompatResult, type Relation } from '@/engine/compat';
import { pairMonth, type PairDay } from '@/engine/compat/forecast';
import { CENTERS } from '@/engine/data/humandesign';
import { ARCANA } from '@/engine/data/arcana';
import type { YMD } from '@/engine/forecast';
import { forecastPlaceFor, todayYMD } from '@/lib/forecastPlace';
import { streamAi } from '@/lib/ai/client';
import { demoPairPortrait, pairPayload } from '@/lib/ai/pairContext';
import { pairDocKey, usePairs, type Pair } from '@/storage/pairs';
import { useProfiles, type Relation as ProfileRelation } from '@/storage/profiles';
import { useSettings } from '@/storage/settings';
import { confirmDelete } from '@/lib/confirm';
import { C } from '@/theme';

type Tab = 'overview' | 'systems' | 'charts' | 'forecast' | 'ai';
const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Обзор' },
  { key: 'systems', label: 'Системы' },
  { key: 'charts', label: 'Карты' },
  { key: 'forecast', label: 'Прогноз' },
  { key: 'ai', label: 'ИИ' },
];
const PROFILE_REL: Record<Relation, ProfileRelation> = { love: 'partner', friend: 'friend', work: 'other', family: 'family' };
const KIND_NAMES = {
  em: 'Электромагнит: каждый держит половину канала — сильное притяжение и трение',
  companion: 'Компаньон: канал есть у обоих — лёгкость и понимание',
  dominance: 'Доминирование: канал целиком у одного — второй учится у него',
  compromise: 'Компромисс: у одного весь канал, у другого половина — один уступает',
} as const;

const fmt = (n: number) => String(n).replace('.', ',');

function Overview({ c }: { c: CompatResult }) {
  return (
    <>
      <Card style={{ gap: 12 }}>
        <Eyebrow>Сферы союза</Eyebrow>
        {c.spheres.map((s) => (
          <View key={s.key} style={{ gap: 4 }}>
            <SphereBar icon={s.icon} label={s.label} value={s.score} labelWidth={112} />
            {(s.pro.length > 0 || s.con.length > 0) && (
              <Text style={{ color: C.faint, fontSize: 12, marginLeft: 28 }}>
                {s.pro.length ? `за: ${s.pro.slice(0, 4).map((k) => SYSTEM_ICONS[k]).join(' ')}` : ''}
                {s.pro.length && s.con.length ? '   ' : ''}
                {s.con.length ? `против: ${s.con.slice(0, 4).map((k) => SYSTEM_ICONS[k]).join(' ')}` : ''}
              </Text>
            )}
          </View>
        ))}
        <P muted small>Значки — системы, которые поддерживают сферу или указывают на трудности. Подробности — во вкладке «Системы».</P>
      </Card>

      {c.strengths.length > 0 && (
        <Card style={{ gap: 10 }}>
          <Eyebrow>Опоры пары</Eyebrow>
          {c.strengths.map((f, i) => (
            <View key={i} style={{ gap: 2 }}>
              <Text style={{ color: C.text, fontWeight: '700' }}>
                {SYSTEM_ICONS[f.system]} {f.title}
              </Text>
              <P small muted>
                {f.text}
              </P>
            </View>
          ))}
        </Card>
      )}

      {c.agreements.length > 0 && (
        <Card style={{ gap: 10 }}>
          <Eyebrow>Где системы согласны</Eyebrow>
          {c.agreements.map((a, i) => (
            <Bullet key={i} color={C.ok} sign="✓">{`${a.title}. ${a.text}`}</Bullet>
          ))}
        </Card>
      )}

      {c.tensions.length > 0 && (
        <Card style={{ gap: 10 }}>
          <Eyebrow>Где системы спорят</Eyebrow>
          {c.tensions.map((a, i) => (
            <Bullet key={i} color={C.violet} sign="⇄">{`${a.title}. ${a.text}`}</Bullet>
          ))}
        </Card>
      )}

      {(c.growth.length > 0 || c.challenges.length > 0) && (
        <Card style={{ gap: 10 }}>
          <Eyebrow>Зоны роста</Eyebrow>
          {c.growth.map((g) => (
            <View key={g.sphere} style={{ gap: 2 }}>
              <Text style={{ color: C.goldLight, fontWeight: '700' }}>{g.title}</Text>
              <P small>{g.text}</P>
            </View>
          ))}
          {c.challenges.slice(0, 3).map((f, i) => (
            <Bullet key={i} color={C.gold} sign="◇">{`${f.title} (${SYSTEM_ICONS[f.system]}): ${f.text}`}</Bullet>
          ))}
          <P muted small>Низкая оценка — не приговор: это сферы, где паре полезны договорённости и внимание друг к другу.</P>
        </Card>
      )}
    </>
  );
}

function Systems({ c }: { c: CompatResult }) {
  return (
    <>
      {c.systems.map((s) => (
        <Accordion key={s.system} icon={SYSTEM_ICONS[s.system]} title={`${s.name} · ${s.score}`} subtitle={s.summary}>
          {s.factors.length === 0 && <P muted small>Заметных факторов для этого типа отношений нет.</P>}
          {s.factors.map((f, i) => (
            <View key={i} style={{ gap: 2 }}>
              <Row gap={8}>
                <Text style={{ color: f.value > 0 ? C.ok : f.value < 0 ? C.danger : C.muted, fontWeight: '800', width: 18 }}>
                  {f.value > 0 ? '+' : f.value < 0 ? '−' : '·'}
                </Text>
                <Text style={{ color: C.text, fontWeight: '700', flex: 1 }}>{f.title}</Text>
              </Row>
              <P small muted style={{ marginLeft: 26 }}>
                {f.text}
              </P>
            </View>
          ))}
        </Accordion>
      ))}
    </>
  );
}

function Charts({ c, ra, rb, width }: { c: CompatResult; ra: Reading; rb: Reading; width: number }) {
  const g = c.guna;
  return (
    <>
      <Card style={{ gap: 12, alignItems: 'center' }}>
        <Eyebrow>Синастрия</Eyebrow>
        <SynastryWheel a={ra} b={rb} aspects={c.synastry} size={Math.min(width, 360)} />
        <Row gap={16}>
          <Text style={{ color: PERSON_COLORS[0], fontWeight: '700' }}>● {c.names[0]} — внутри</Text>
          <Text style={{ color: PERSON_COLORS[1], fontWeight: '700' }}>● {c.names[1]} — снаружи</Text>
        </Row>
        {(!ra.birth.time || !rb.birth.time) && (
          <P muted small>Время рождения известно не у обоих: Асцендент и точная Луна в синастрии не учитываются или приблизительны.</P>
        )}
      </Card>
      <Card style={{ gap: 8 }}>
        <Eyebrow>Главные аспекты</Eyebrow>
        {c.synastry.length === 0 && <P muted small>Тесных аспектов между картами нет.</P>}
        {c.synastry.slice(0, 12).map((s, i) => (
          <Row key={i} style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: C.text, flex: 1 }}>{synTitle(s)}</Text>
            <Text style={{ color: C.faint, fontSize: 12 }}>орб {fmt(Math.round(s.orb * 10) / 10)}°</Text>
          </Row>
        ))}
        <P muted small>Первая планета — {c.names[0]}, вторая — {c.names[1]}.</P>
      </Card>

      {g && (
        <Card style={{ gap: 10 }}>
          <Eyebrow>Гуна Милан (Джйотиш)</Eyebrow>
          <Row style={{ justifyContent: 'space-between' }}>
            <H2>
              {fmt(g.total)} из {c.relation === 'love' ? 36 : g.kootas.reduce((s, k) => s + k.max, 0)}
            </H2>
          </Row>
          <P small>{g.verdict}</P>
          {g.kootas.map((k) => (
            <View key={k.key} style={{ gap: 2 }}>
              <KootaBar name={k.name} score={k.score} max={k.max} />
              <Text style={{ color: C.faint, fontSize: 12 }}>{k.detail}</Text>
            </View>
          ))}
          {c.relation === 'love' && <P small>{g.mangal}</P>}
          {g.roleNote && <P muted small>{g.roleNote}</P>}
          {c.relation !== 'love' && <P muted small>Для этого типа отношений учитываются только куты, говорящие о дружбе, темпераменте и взаимной поддержке.</P>}
        </Card>
      )}

      <Card style={{ gap: 8 }}>
        <Eyebrow>Композит Дизайна человека</Eyebrow>
        <P small>
          Вместе определены центры: {c.composite.defined.length ? c.composite.defined.map((k) => CENTERS[k].name).join(', ') : 'нет'}.
        </P>
        {c.composite.channels.slice(0, 10).map((ch, i) => (
          <View key={i} style={{ gap: 2 }}>
            <Text style={{ color: C.text, fontWeight: '700' }}>
              {ch.gates[0]}–{ch.gates[1]} · {ch.name}
            </Text>
            <Text style={{ color: C.faint, fontSize: 12 }}>{KIND_NAMES[ch.kind]}</Text>
          </View>
        ))}
      </Card>

      <Card style={{ gap: 8 }}>
        <Eyebrow>Матрица и число пары</Eyebrow>
        <KeyValue k="Число пары (нумерология)" v={String(c.pairNumber)} accent />
        {c.pairMatrix.map((p) => (
          <KeyValue key={p.label} k={p.label} v={`${p.arcanum} · ${ARCANA[p.arcanum]?.name ?? ''}`} />
        ))}
      </Card>
    </>
  );
}

function shiftMonth(y: number, m: number, dir: number) {
  const m0 = m - 1 + dir;
  return { y: y + Math.floor(m0 / 12), m: (((m0 % 12) + 12) % 12) + 1 };
}

function Forecast({ pair, ra, rb, names, width }: { pair: Pair; ra: Reading; rb: Reading; names: [string, string]; width: number }) {
  const { settings } = useSettings();
  const today = todayYMD();
  const [ym, setYm] = useState({ y: today.y, m: today.m });
  const [sel, setSel] = useState<YMD | null>(null);
  const place = useMemo(
    () => forecastPlaceFor(ra.birth, settings.forecastCity),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pair.updatedAt, settings.forecastCity?.name],
  );
  const res = useDeferredCompute(`${pair.id}:${pair.updatedAt}:${place.name}:${ym.y}-${ym.m}`, () => pairMonth(ra, rb, ym.y, ym.m, place));
  const pm = res.value;
  const day: PairDay | undefined = pm && sel ? pm.days.find((d) => sameDay(d.date, sel)) : undefined;
  const isCurrent = ym.y === today.y && ym.m === today.m;

  return (
    <>
      <Card style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8 }}>
        <Pressable onPress={() => { setYm(shiftMonth(ym.y, ym.m, -1)); setSel(null); }} hitSlop={10} style={{ padding: 8 }} accessibilityRole="button" accessibilityLabel="Предыдущий месяц">
          <Text style={{ color: C.gold, fontSize: 26, lineHeight: 28 }}>‹</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>
            {capitalize(MONTHS[ym.m - 1])} {ym.y}
          </Text>
          {!isCurrent && (
            <Pressable onPress={() => { setYm({ y: today.y, m: today.m }); setSel(null); }} hitSlop={8} accessibilityRole="button">
              <Text style={{ color: C.gold, fontSize: 12, fontWeight: '700' }}>к текущему месяцу</Text>
            </Pressable>
          )}
        </View>
        <Pressable onPress={() => { setYm(shiftMonth(ym.y, ym.m, 1)); setSel(null); }} hitSlop={10} style={{ padding: 8 }} accessibilityRole="button" accessibilityLabel="Следующий месяц">
          <Text style={{ color: C.gold, fontSize: 26, lineHeight: 28 }}>›</Text>
        </Pressable>
      </Card>

      {!pm ? (
        <Card style={{ alignItems: 'center', paddingVertical: 40, gap: 10 }}>
          {res.error ? <P style={{ color: C.danger }}>Ошибка расчёта: {res.error}</P> : <><ActivityIndicator color={C.gold} /><Text style={{ color: C.muted }}>Считаем транзиты для двоих…</Text></>}
        </Card>
      ) : (
        <>
          <Card style={{ gap: 10 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Eyebrow>Календарь пары</Eyebrow>
              <Text style={{ color: C.muted, fontSize: 12 }}>в среднем {pm.average}</Text>
            </Row>
            <PairCalendar days={pm.days} today={today} selected={sel} onDay={(d) => setSel(d.date)} width={width} />
            <P muted small>Цвет — общий индекс дня: транзиты к обеим картам и совпадение биоритмов. Нажмите на день.</P>
          </Card>

          {day && (
            <Card strong style={{ gap: 10 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <H2>{fmtDay(day.date)}</H2>
                <Text style={{ color: scoreColor(day.index), fontSize: 22, fontWeight: '800' }}>{day.index}</Text>
              </Row>
              <P small>{day.note}</P>
              <KeyValue k={`${names[0]}: оценка дня`} v={String(day.a)} />
              <KeyValue k={`${names[1]}: оценка дня`} v={String(day.b)} />
              <KeyValue k="Совпадение биоритмов" v={`${day.sync}%`} />
              <Button
                title={`Подробный день: ${names[0]}`}
                variant="ghost"
                onPress={() => pair.a.kind === 'profile' && router.push({ pathname: '/reading/[id]/forecast', params: { id: pair.a.id, mode: 'day', date: `${day.date.y}-${String(day.date.m).padStart(2, '0')}-${String(day.date.d).padStart(2, '0')}` } })}
                disabled={pair.a.kind !== 'profile'}
              />
            </Card>
          )}

          <Card style={{ gap: 8 }}>
            <Eyebrow>Лучшие дни месяца</Eyebrow>
            {pm.best.map((d) => (
              <Pressable key={d.date.d} onPress={() => setSel(d.date)} accessibilityRole="button">
                <Bullet color={C.ok} sign="★">{`${fmtDay(d.date)} — ${d.index}. ${d.note}`}</Bullet>
              </Pressable>
            ))}
            <Eyebrow style={{ marginTop: 6 }}>Непростые дни</Eyebrow>
            {pm.worst.map((d) => (
              <Pressable key={d.date.d} onPress={() => setSel(d.date)} accessibilityRole="button">
                <Bullet color={C.danger} sign="◇">{`${fmtDay(d.date)} — ${d.index}.${d.note.startsWith('Ровный') ? ' Самый тихий день месяца для вас двоих: без важных разговоров на бегу.' : ` ${d.note}`}`}</Bullet>
              </Pressable>
            ))}
          </Card>

          <Card style={{ gap: 8 }}>
            <Eyebrow>Лучшие дни по сферам</Eyebrow>
            {pm.bestBySphere.map((s) => (
              <KeyValue key={s.sphere} k={`${s.icon} ${s.label}`} v={s.days.map((d) => d.date.d).join(', ')} />
            ))}
          </Card>
        </>
      )}
    </>
  );
}

export default function PairScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getPair, resolve, savePair, removePair, ready } = usePairs();
  const { save: saveProfile } = useProfiles();
  const pair = getPair(id);
  const [tab, setTab] = useState<Tab>('overview');
  const [editRel, setEditRel] = useState(false);
  const { width } = useWindowDimensions();
  const inner = Math.max(240, Math.min(width, 720) - 64);

  const ba = pair ? resolve(pair.a) : undefined;
  const bb = pair ? resolve(pair.b) : undefined;
  const key = pair && ba && bb ? `${pair.id}:${pair.updatedAt}:${JSON.stringify(ba)}:${JSON.stringify(bb)}` : '';
  const res = useDeferredCompute(key, () => {
    if (!pair || !ba || !bb) return null;
    const ra = readingFor(ba);
    const rb = readingFor(bb);
    return { ra, rb, c: computeCompat(ra, rb, pair.relation) };
  });

  if (!pair) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Пара' }} />
        <P>{ready ? 'Пара не найдена — возможно, один из профилей удалён.' : 'Загрузка…'}</P>
      </Screen>
    );
  }

  const r = res.value;
  const rel = RELATIONS[pair.relation];
  const del = () =>
    confirmDelete('Удалить пару?', 'Профили людей останутся, удалится только эта пара и её ИИ-портрет.', async () => {
      await removePair(pair.id);
      router.back();
    });
  const saveInline = async (which: 'a' | 'b') => {
    const ref = pair[which];
    if (ref.kind !== 'inline') return;
    const p = await saveProfile({ relation: PROFILE_REL[pair.relation], tzAuto: true, birth: ref.birth });
    await savePair({ ...pair, [which]: { kind: 'profile', id: p.id } });
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: r ? `${r.c.names[0]} и ${r.c.names[1]}` : 'Пара' }} />

      {!r ? (
        <Card style={{ alignItems: 'center', paddingVertical: 40, gap: 10 }}>
          {res.error ? <P style={{ color: C.danger }}>Ошибка расчёта: {res.error}</P> : <><ActivityIndicator color={C.gold} /><Text style={{ color: C.muted }}>Сравниваем двенадцать систем…</Text></>}
        </Card>
      ) : (
        <>
          <Card strong style={{ alignItems: 'center', gap: 10 }}>
            <Eyebrow>
              {rel.icon} {rel.label}
            </Eyebrow>
            <Row gap={10}>
              <Text style={{ color: PERSON_COLORS[0], fontSize: 20, fontWeight: '800' }}>{r.c.names[0]}</Text>
              <Text style={{ color: C.faint, fontSize: 18 }}>и</Text>
              <Text style={{ color: PERSON_COLORS[1], fontSize: 20, fontWeight: '800' }}>{r.c.names[1]}</Text>
            </Row>
            <ScoreRing value={r.c.index} size={132} label="индекс" />
            <H2 style={{ textAlign: 'center' }}>{r.c.label}</H2>
            <P small style={{ textAlign: 'center' }}>
              {r.c.summary}
            </P>
          </Card>

          <Segmented options={TABS} value={tab} onChange={setTab} />

          {tab === 'overview' && <Overview c={r.c} />}
          {tab === 'systems' && <Systems c={r.c} />}
          {tab === 'charts' && <Charts c={r.c} ra={r.ra} rb={r.rb} width={inner} />}
          {tab === 'forecast' && <Forecast pair={pair} ra={r.ra} rb={r.rb} names={r.c.names} width={inner} />}
          {tab === 'ai' && (
            <AiDocPanel
              docKey={pairDocKey(pair.id)}
              eyebrow="Портрет пары"
              title={`${r.c.names[0]} и ${r.c.names[1]}: союз глазами двенадцати систем`}
              intro="ИИ прочитает расчёт совместимости и напишет цельный портрет союза: сильные стороны, споры систем и мягкие советы. На сервер уходят только имена и результаты расчётов — без фамилий, дат и мест рождения."
              button="Создать портрет пары"
              busyLabel="Пишу портрет пары…"
              request={(srv, onDelta, signal) => streamAi(srv, '/v1/pair', pairPayload(r.c, [ba!.firstName, bb!.firstName]), { onDelta, signal })}
              demo={() => demoPairPortrait(r.c)}
            />
          )}

          <Card style={{ gap: 10 }}>
            <Eyebrow>Действия</Eyebrow>
            <ShareButton title="Совместимость" label="Поделиться итогом" make={() => pairShareText(r.c)} />
            <Button title="Поменять местами" variant="ghost" icon="⇄" onPress={() => savePair({ ...pair, a: pair.b, b: pair.a })} />
            {pair.relation === 'love' || pair.relation === 'family' ? (
              <P muted small>
                {pair.relation === 'family' ? 'Первый — родитель, второй — ребёнок.' : 'Порядок важен для Гуна Милан, если пол одинаковый.'}
              </P>
            ) : null}
            {editRel ? (
              <Row style={{ flexWrap: 'wrap' }} gap={8}>
                {(Object.keys(RELATIONS) as Relation[]).map((k) => (
                  <Chip
                    key={k}
                    label={`${RELATIONS[k].icon} ${RELATIONS[k].label}`}
                    active={pair.relation === k}
                    onPress={async () => {
                      await savePair({ ...pair, relation: k });
                      setEditRel(false);
                    }}
                  />
                ))}
              </Row>
            ) : (
              <Button title="Сменить тип отношений" variant="ghost" icon="✎" onPress={() => setEditRel(true)} />
            )}
            {(['a', 'b'] as const).map((w, i) =>
              pair[w].kind === 'inline' ? (
                <Button key={w} title={`Сохранить «${r.c.names[i]}» как профиль`} variant="ghost" icon="＋" onPress={() => saveInline(w)} />
              ) : null,
            )}
            <Button title="Удалить пару" variant="danger" onPress={del} />
          </Card>
        </>
      )}
      <Disclaimer />
    </Screen>
  );
}
