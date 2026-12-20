import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Button, Card, Chip, Disclaimer, Eyebrow, H2, KeyValue, P, Row, Screen, Segmented, Toggle } from '@/components/ui';
import { Bullet, fmtDay, WEEKDAYS_LONG } from '@/components/forecast/common';
import { PlanGrid } from '@/components/fengshui/PlanGrid';
import { AiDocPanel } from '@/components/ai/AiDocPanel';
import { ShareButton } from '@/components/ShareButton';
import { spaceShareText } from '@/lib/shareText';
import { useDeferredCompute } from '@/hooks/useDeferred';
import type { Reading } from '@/engine/synthesis';
import { readingFor } from '@/lib/readingCache';
import {
  analyzeSpace,
  homeDates,
  HOME_ACTIONS,
  OFFICERS,
  ROOM_TYPES,
  SECTOR_NAMES,
  solarCalendar,
  STAR_INFO,
  STATUS_NAMES,
  type HomeAction,
  type SectorAdvice,
  type SpaceAnalysis,
} from '@/engine/fengshui';
import { weekday } from '@/engine/forecast';
import { todayYMD } from '@/lib/forecastPlace';
import { streamAi } from '@/lib/ai/client';
import { demoHomeText, homePayload } from '@/lib/ai/homeContext';
import { readPlanBase64 } from '@/lib/planStore';
import { SPACE_KINDS, spaceDocKey, usePairs, type Space } from '@/storage/pairs';
import { useProfiles } from '@/storage/profiles';
import { C } from '@/theme';

type Tab = 'stars' | 'people' | 'bagua' | 'dates' | 'ai';
const TABS: { key: Tab; label: string }[] = [
  { key: 'stars', label: 'Звёзды' },
  { key: 'people', label: 'Жильцы' },
  { key: 'bagua', label: 'Ба Гуа' },
  { key: 'dates', label: 'Даты' },
  { key: 'ai', label: 'ИИ' },
];

const statusColor = (s: string) => (s === 'prosperous' ? C.ok : s === 'growing' ? C.goldLight : s === 'retreating' ? C.muted : C.danger);
const cellTintOnPlan = (score: number) => (score >= 0.5 ? 'rgba(28,72,56,0.86)' : score > -1 ? 'rgba(18,15,38,0.82)' : 'rgba(92,30,52,0.86)');
const cellTint = (score: number) => (score >= 2 ? 'rgba(127,203,164,0.28)' : score >= 0.5 ? 'rgba(127,203,164,0.14)' : score > -1 ? 'rgba(18,15,38,0.45)' : 'rgba(226,118,143,0.22)');
const roomIcons = (s: SectorAdvice) => s.rooms.map((r) => ROOM_TYPES.find((x) => x.key === r)!.icon).join(' ');

function StarCell({ s, hasChart, onPlan }: { s: SectorAdvice; hasChart: boolean; onPlan?: boolean }) {
  return (
    <View style={{ width: '100%', height: '100%', backgroundColor: onPlan ? cellTintOnPlan(s.score) : cellTint(s.score), alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 }}>
      <Row style={{ justifyContent: 'space-between', width: '100%', paddingHorizontal: 6 }}>
        <Text style={{ color: hasChart ? statusColor(s.mStatus) : C.faint, fontWeight: '800', fontSize: 15 }}>{hasChart ? s.mountain : ''}</Text>
        <Text style={{ color: C.goldLight, fontWeight: '800', fontSize: 11 }}>{s.sector}</Text>
        <Text style={{ color: hasChart ? statusColor(s.wStatus) : C.faint, fontWeight: '800', fontSize: 15 }}>{hasChart ? s.water : ''}</Text>
      </Row>
      <Text style={{ color: C.text, fontSize: 22, fontWeight: '800' }}>{hasChart ? s.base : ''}</Text>
      <Row style={{ justifyContent: 'space-between', width: '100%', paddingHorizontal: 6 }}>
        <Text style={{ color: C.faint, fontSize: 10 }} numberOfLines={1}>
          {roomIcons(s)}
        </Text>
        <Text style={{ color: C.violet, fontWeight: '800', fontSize: 13 }}>{s.annual}</Text>
      </Row>
    </View>
  );
}

function SectorDetails({ s, hasChart }: { s: SectorAdvice; hasChart: boolean }) {
  return (
    <Card strong style={{ gap: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <H2>{SECTOR_NAMES[s.sector]}</H2>
        <Text style={{ color: s.score >= 0.5 ? C.ok : s.score > -1 ? C.muted : C.danger, fontWeight: '700' }}>{s.title}</Text>
      </Row>
      {s.rooms.length > 0 && <P small muted>Здесь: {s.rooms.map((r) => ROOM_TYPES.find((x) => x.key === r)!.label.toLowerCase()).join(', ')}.</P>}
      {hasChart && (
        <>
          <KeyValue k="Звезда горы (здоровье, люди)" v={`${s.mountain} · ${STATUS_NAMES[s.mStatus]}`} />
          <KeyValue k="Звезда воды (деньги, дела)" v={`${s.water} · ${STATUS_NAMES[s.wStatus]}`} />
          <KeyValue k="Базовая звезда периода" v={String(s.base)} />
        </>
      )}
      <KeyValue k="Звезда года" v={`${s.annual} · ${STAR_INFO[s.annual].name}`} />
      <KeyValue k="Звезда месяца" v={`${s.monthly} · ${STAR_INFO[s.monthly].name}`} />
      {s.notes.map((n, i) => (
        <Bullet key={i}>{n}</Bullet>
      ))}
      {s.practical.length > 0 && (
        <>
          <Eyebrow style={{ marginTop: 6 }}>Практично</Eyebrow>
          {s.practical.map((n, i) => (
            <Bullet key={i} color={C.ok} sign="✓">{n}</Bullet>
          ))}
        </>
      )}
      {s.traditional.length > 0 && (
        <>
          <Eyebrow style={{ marginTop: 6 }}>По традиции (по желанию)</Eyebrow>
          {s.traditional.map((n, i) => (
            <Bullet key={i} color={C.violet} sign="◇">{n}</Bullet>
          ))}
        </>
      )}
      {s.persons.length > 0 && (
        <>
          <Eyebrow style={{ marginTop: 6 }}>Для жильцов</Eyebrow>
          {s.persons.map((p) => (
            <Bullet key={p.name} color={p.good ? C.ok : C.danger} sign={p.good ? '＋' : '−'}>{`${p.name}: ${p.type} — ${p.good ? 'благоприятное направление' : 'неблагоприятное направление'}`}</Bullet>
          ))}
        </>
      )}
    </Card>
  );
}

function StarsTab({ space, a, alt, setAlt, yearMode, setYearMode, width }: {
  space: Space;
  a: SpaceAnalysis;
  alt: boolean;
  setAlt: (v: boolean) => void;
  yearMode: 'now' | 'next';
  setYearMode: (v: 'now' | 'next') => void;
  width: number;
}) {
  const [sel, setSel] = useState<number | null>(null);
  const [overPlan, setOverPlan] = useState(false);
  const solar = solarCalendar(todayYMD()).solarYear;
  const hasChart = !!a.chart;
  const altAvailable = !!space.yearBuilt && !!space.yearMoved && (a.altChart || alt);
  return (
    <>
      <Card style={{ gap: 10 }}>
        <Segmented
          options={[
            { key: 'now', label: `${solar} год` },
            { key: 'next', label: `${solar + 1} год` },
          ]}
          value={yearMode}
          onChange={setYearMode}
        />
        {altAvailable ? (
          <Toggle label={`Показать карту по году ${space.useMoved ? 'постройки' : 'въезда/ремонта'}`} value={alt} onChange={setAlt} />
        ) : null}
        {space.plan ? <Toggle label="Поверх плана" value={overPlan} onChange={setOverPlan} /> : null}
        <PlanGrid
          plan={overPlan ? space.plan : null}
          grid={space.grid}
          width={width}
          facingSide={space.facingSide}
          entranceSide={space.entranceSide}
          selected={sel}
          onCell={setSel}
          cellLabel={(i) => `Сектор ${SECTOR_NAMES[a.sectors[i].sector]}: ${a.sectors[i].title}`}
          dim={0}
          renderCell={(i) => <StarCell s={a.sectors[i]} hasChart={hasChart} onPlan={overPlan && !!space.plan} />}
        />
        <P muted small>
          {hasChart ? 'В клетке: слева вверху — звезда горы, справа — звезда воды, в центре — базовая, фиолетовая — звезда года. ' : ''}
          Зелёный цвет — звезда процветает или растёт, красный — несвоевременная. Нажмите на сектор.
        </P>
      </Card>

      {sel != null && <SectorDetails s={a.sectors[sel]} hasChart={hasChart} />}

      <Card style={{ gap: 8 }}>
        <Eyebrow>Главное</Eyebrow>
        {a.summary.map((s, i) => (
          <Bullet key={i}>{s}</Bullet>
        ))}
        {a.chart?.warnings.map((w, i) => (
          <Bullet key={`w${i}`} color={C.danger} sign="!">{w}</Bullet>
        ))}
      </Card>

      {a.roomNotes.length > 0 && (
        <Card style={{ gap: 8 }}>
          <Eyebrow>Комнаты и звёзды</Eyebrow>
          {a.roomNotes.map((n, i) => (
            <Bullet key={i} color={n.startsWith('✓') ? C.ok : C.gold} sign={n.startsWith('✓') ? '✓' : '!'}>
              {n.replace(/^[✓!]\s*/, '')}
            </Bullet>
          ))}
        </Card>
      )}

      <Card style={{ gap: 6 }}>
        <Eyebrow>Месяц</Eyebrow>
        <P small>
          В центре месячной карты — звезда {a.monthly.star} ({STAR_INFO[a.monthly.star].name}). Месячные звёзды по секторам — в карточке сектора.
        </P>
      </Card>
    </>
  );
}

function PeopleTab({ a }: { a: SpaceAnalysis }) {
  const m = a.mansions;
  return (
    <>
      <Card style={{ gap: 8 }}>
        <Eyebrow>Восемь дворцов: дом</Eyebrow>
        <P small>
          Дом «{m.houseName}» (Гуа {m.houseGua}, {m.houseGroup === 'east' ? 'восточная' : 'западная'} группа).
        </P>
        {m.notes.map((n, i) => (
          <Bullet key={i}>{n}</Bullet>
        ))}
      </Card>
      {m.people.length === 0 && (
        <Card>
          <P small muted>Добавьте жильцов в настройках помещения — появятся личные направления для кровати и рабочего стола.</P>
        </Card>
      )}
      {m.people.map((p) => {
        const sorted = Object.entries(p.bySector).sort((x, y) => y[1].score - x[1].score);
        const best = sorted[0];
        const health = sorted.find(([, v]) => v.type.key === 'tianyi')!;
        return (
          <Card key={p.name} style={{ gap: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <H2>{p.name}</H2>
              <Text style={{ color: C.muted }}>Гуа {p.kua}</Text>
            </Row>
            <Bullet color={C.ok} sign="✎">{`Рабочий стол: сидеть лицом на ${best[0]} (${best[1].type.name} — ${best[1].type.text.split(' — ')[0]}).`}</Bullet>
            <Bullet color={C.ok} sign="☾">{`Кровать: изголовье в сторону ${health[0]} (Тянь И — здоровье) или ${best[0]}.`}</Bullet>
            {sorted.map(([d, v]) => (
              <Row key={d} gap={8}>
                <Text style={{ width: 30, color: C.goldLight, fontWeight: '800' }}>{d}</Text>
                <Text style={{ flex: 1, color: v.type.good ? C.text : C.muted }}>
                  {v.type.name} — {v.type.text}
                </Text>
              </Row>
            ))}
          </Card>
        );
      })}
      {m.people.length > 1 && (
        <Card style={{ gap: 6 }}>
          <Eyebrow>Компромисс для общих мест</Eyebrow>
          {m.shared.slice(0, 4).map((s) => (
            <KeyValue key={s.dir} k={`${s.dir}${s.allGood ? ' · хорошо для всех' : ''}`} v={`сумма ${s.score}`} accent={s.allGood} />
          ))}
          <P muted small>Для диванов, обеденного стола и общих рабочих мест выбирайте направления с наибольшей суммой.</P>
        </Card>
      )}
    </>
  );
}

function BaguaTab({ space, a, width }: { space: Space; a: SpaceAnalysis; width: number }) {
  return (
    <>
      <Card style={{ gap: 10 }}>
        <Eyebrow>Ба Гуа · западная школа</Eyebrow>
        <P small muted>
          Сетка Ба Гуа строится от входа: нижний ряд — сторона входа. Стороны света здесь не учитываются. Это более поздняя школа, она не связана с Летящими звёздами.
        </P>
        <PlanGrid
          plan={space.plan}
          grid={space.grid}
          width={width}
          entranceSide={space.entranceSide}
          renderCell={(i) => (
            <Text style={{ color: C.text, fontSize: 12, fontWeight: '700', textAlign: 'center' }} numberOfLines={3}>
              {a.bagua[i].name}
            </Text>
          )}
          dim={0.55}
        />
      </Card>
      {a.bagua.map((z, i) => (
        <Card key={i} style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: C.text, fontWeight: '800', fontSize: 15 }}>{z.name}</Text>
            <Text style={{ color: C.faint, fontSize: 12 }}>{z.element}</Text>
          </Row>
          <P small muted>
            {z.area}. Цвета: {z.colors}.
          </P>
          <P small>{z.tips}.</P>
          {a.sectors[i].rooms.length > 0 && <P small muted>Здесь у вас: {a.sectors[i].rooms.map((r) => ROOM_TYPES.find((x) => x.key === r)!.label.toLowerCase()).join(', ')}.</P>}
        </Card>
      ))}
    </>
  );
}

function DatesTab({ residents }: { residents: Reading[] }) {
  const [kind, setKind] = useState<HomeAction>('move');
  const [open, setOpen] = useState<string | null>(null);
  const today = todayYMD();
  const res = useDeferredCompute(`${kind}:${today.y}-${today.m}-${today.d}:${residents.map((r) => r.birth.firstName).join(',')}`, () => homeDates(kind, residents, today, 60));
  const days = res.value;
  const act = HOME_ACTIONS[kind];
  return (
    <>
      <Card style={{ gap: 10 }}>
        <Eyebrow>Даты для дома · Тун Шу</Eyebrow>
        <Row style={{ flexWrap: 'wrap' }} gap={8}>
          {(Object.keys(HOME_ACTIONS) as HomeAction[]).map((k) => (
            <Chip key={k} label={`${HOME_ACTIONS[k].icon} ${HOME_ACTIONS[k].label}`} active={kind === k} onPress={() => setKind(k)} />
          ))}
        </Row>
        <P small muted>
          Для: {act.text}. Ближайшие 60 дней по 12 «дежурным» дням китайского альманаха с учётом столкновений с картами жильцов{residents.length ? '' : ' (жильцы не указаны — учитывается только альманах)'}.
        </P>
      </Card>
      {!days ? (
        <Card style={{ alignItems: 'center', paddingVertical: 30 }}>
          <ActivityIndicator color={C.gold} />
        </Card>
      ) : (
        <>
          <Card style={{ gap: 8 }}>
            <Eyebrow>Лучшие дни</Eyebrow>
            {days.filter((d) => d.label === 'good').length === 0 && <P small muted>Явно удачных дней в ближайшие 60 дней нет — подойдут дни «можно».</P>}
            {days
              .filter((d) => d.label === 'good')
              .slice(0, 10)
              .map((d) => {
                const k = `${d.date.y}-${d.date.m}-${d.date.d}`;
                return (
                  <Pressable key={k} onPress={() => setOpen(open === k ? null : k)} accessibilityRole="button" style={{ gap: 4 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text style={{ color: C.text, fontWeight: '700' }}>
                        {fmtDay(d.date)}
                        {d.date.y !== today.y ? ` ${d.date.y}` : ''}, {WEEKDAYS_LONG[weekday(d.date)]}
                      </Text>
                      <Text style={{ color: C.ok, fontWeight: '700' }}>
                        {OFFICERS[d.officer].char} {OFFICERS[d.officer].name}
                      </Text>
                    </Row>
                    {open === k && d.notes.map((n, i) => <P key={i} small muted>{n}</P>)}
                  </Pressable>
                );
              })}
          </Card>
          <Card style={{ gap: 6 }}>
            <Eyebrow>Все дни</Eyebrow>
            <Row style={{ flexWrap: 'wrap' }} gap={6}>
              {days.map((d) => (
                <View
                  key={`${d.date.m}-${d.date.d}`}
                  accessibilityLabel={`${fmtDay(d.date)}: ${d.label === 'good' ? 'хороший день' : d.label === 'ok' ? 'можно' : 'лучше избегать'}`}
                  style={{ width: 40, paddingVertical: 4, borderRadius: 8, alignItems: 'center', backgroundColor: d.label === 'good' ? 'rgba(127,203,164,0.35)' : d.label === 'ok' ? 'rgba(255,255,255,0.06)' : 'rgba(226,118,143,0.25)' }}
                >
                  <Text style={{ color: C.text, fontSize: 13, fontWeight: '700' }}>{d.date.d}</Text>
                  <Text style={{ color: C.faint, fontSize: 9 }}>{d.date.d === 1 || d === days[0] ? fmtDay(d.date).split(' ')[1].slice(0, 3) : OFFICERS[d.officer].char}</Text>
                </View>
              ))}
            </Row>
            <P muted small>Зелёный — хороший день, красный — лучше избегать (столкновение с годом или днём рождения жильца, «разрушитель года» или неблагоприятный дежурный день).</P>
          </Card>
        </>
      )}
    </>
  );
}

export default function SpaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getSpace, ready } = usePairs();
  const { profiles } = useProfiles();
  const space = getSpace(id);
  const [tab, setTab] = useState<Tab>('stars');
  const [alt, setAlt] = useState(false);
  const [yearMode, setYearMode] = useState<'now' | 'next'>('now');
  const [sendPlan, setSendPlan] = useState(false);
  const { width } = useWindowDimensions();
  const inner = Math.max(260, Math.min(width, 720) - 64);

  const resProfiles = space ? space.residents.map((r) => profiles.find((p) => p.id === r)).filter((p) => !!p) : [];
  const key = space ? `${space.id}:${space.updatedAt}:${alt}:${yearMode}:${resProfiles.map((p) => `${p.id}@${p.updatedAt}`).join(',')}` : '';
  const res = useDeferredCompute(key, () => {
    if (!space || space.facingDeg == null) return null;
    const residents = resProfiles.map((p) => readingFor(p.birth));
    const today = todayYMD();
    const solar = solarCalendar(today).solarYear;
    const a = analyzeSpace({ ...space, facingDeg: space.facingDeg, useMoved: alt ? !space.useMoved : space.useMoved }, residents, today, yearMode === 'next' ? solar + 1 : solar);
    return { a, residents };
  });

  if (!space) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Помещение' }} />
        <P>{ready ? 'Помещение не найдено.' : 'Загрузка…'}</P>
      </Screen>
    );
  }
  const kind = SPACE_KINDS.find((k) => k.key === space.kind)!;
  const edit = () => router.push({ pathname: '/spaces/edit', params: { id: space.id } });

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: space.name,
          headerRight: () => (
            <Pressable onPress={edit} hitSlop={10} accessibilityRole="button" accessibilityLabel="Изменить помещение">
              <Text style={{ color: C.gold, fontSize: 16, fontWeight: '700', paddingHorizontal: 8 }}>Изменить</Text>
            </Pressable>
          ),
        }}
      />
      <Card strong style={{ gap: 6 }}>
        <Eyebrow>
          {kind.icon} {kind.label}
        </Eyebrow>
        <H2>{space.name}</H2>
        <P small muted>
          {space.facingDeg != null ? `Фасад ${space.facingDeg}°` : 'Азимут фасада не указан'}
          {space.yearBuilt ? ` · построен в ${space.yearBuilt}` : ''}
          {space.yearMoved ? ` · въезд/ремонт ${space.yearMoved}` : ''}
          {resProfiles.length ? ` · ${resProfiles.map((p) => p.birth.firstName).join(', ')}` : ''}
        </P>
      </Card>

      {space.facingDeg == null ? (
        <Card style={{ gap: 10 }}>
          <P>Чтобы рассчитать фэн-шуй, укажите азимут фасада — компасом телефона или вручную.</P>
          <Button title="Указать ориентацию" icon="🧭" onPress={edit} />
        </Card>
      ) : !res.value ? (
        <Card style={{ alignItems: 'center', paddingVertical: 40, gap: 10 }}>
          {res.error ? <P style={{ color: C.danger }}>Ошибка расчёта: {res.error}</P> : <><ActivityIndicator color={C.gold} /><Text style={{ color: C.muted }}>Рассчитываем звёзды…</Text></>}
        </Card>
      ) : (
        <>
          <Segmented options={TABS} value={tab} onChange={setTab} />
          {tab === 'stars' && <StarsTab space={space} a={res.value.a} alt={alt} setAlt={setAlt} yearMode={yearMode} setYearMode={setYearMode} width={inner} />}
          {tab === 'people' && <PeopleTab a={res.value.a} />}
          {tab === 'bagua' && <BaguaTab space={space} a={res.value.a} width={inner} />}
          {tab === 'dates' && <DatesTab residents={res.value.residents} />}
          {tab !== 'ai' && <ShareButton title={space.name} label="Поделиться разбором" make={() => spaceShareText(space.name, res.value!.a)} />}
          {tab === 'ai' && (
            <AiDocPanel
              docKey={spaceDocKey(space.id)}
              eyebrow="Разбор дома"
              title={`${space.name}: что говорят звёзды`}
              intro="ИИ прочитает расчёт Летящих звёзд, Восьми дворцов и вашу разметку комнат и предложит, с чего начать. На сервер уходят расчёты, разметка и имена жильцов — без адреса, дат рождения и названия помещения."
              button="Разобрать помещение"
              busyLabel="Пишу разбор…"
              extra={
                space.plan ? (
                  <View style={{ gap: 4 }}>
                    <Toggle label="Отправить и фото плана" value={sendPlan} onChange={setSendPlan} />
                    <P muted small>
                      {sendPlan ? 'Фото плана уйдёт на сервер только для этого разбора и там не сохраняется.' : 'Без фото ИИ опирается только на расчёт и вашу разметку.'}
                    </P>
                  </View>
                ) : undefined
              }
              request={async (srv, onDelta, signal) => {
                const body = homePayload(res.value!.a, kind.label, res.value!.a.bagua.map((z, i) => `${z.name}: ${res.value!.a.sectors[i].rooms.map((r) => ROOM_TYPES.find((x) => x.key === r)!.label).join(', ') || 'комнаты не отмечены'}`));
                if (sendPlan && space.plan) {
                  const data = await readPlanBase64(space.plan.uri);
                  return streamAi(srv, '/v1/home-plan', { ...body, image: { mediaType: 'image/jpeg', data } }, { onDelta, signal });
                }
                return streamAi(srv, '/v1/home', body, { onDelta, signal });
              }}
              demo={() => demoHomeText(res.value!.a)}
            />
          )}
        </>
      )}
      <Disclaimer />
    </Screen>
  );
}
