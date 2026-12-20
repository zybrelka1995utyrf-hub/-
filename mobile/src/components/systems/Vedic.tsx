import { Text, View } from 'react-native';
import type { Reading } from '@/engine/synthesis';
import { dashaAt, vp } from '@/engine/vedic';
import { DASHA_TEXT, DASHA_ORDER, DIGNITY_NAMES, GRAHA_INFO, MANGAL_DOSHA, NAKSHATRAS, RASHIS, VEDIC_HOUSES, YOGAS, type Graha } from '@/engine/data/vedic';
import { Accordion, Card, KeyValue, P, Row, SectionTitle } from '@/components/ui';
import { VedicChart, type ChartItem } from '@/components/charts/VedicChart';
import { C } from '@/theme';

const fmtDeg = (d: number) => `${Math.floor(d)}°${String(Math.floor((d % 1) * 60)).padStart(2, '0')}′`;
const fmtDate = (t: Date) => t.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
const dignColor = (d: string | null) => (d === 'exalted' || d === 'own' ? C.ok : d === 'debilitated' ? C.danger : C.text);

export function VedicDetail({ r, chart }: { r: Reading; chart: number }) {
  const v = r.vedic;
  const moon = vp(v, 'moon');
  const nak = NAKSHATRAS[v.moonNakshatra];
  const now = new Date();
  const cur = dashaAt(v.dashas, now);
  const houses = (signOf: (g: Graha) => number, first: number) => {
    const items: ChartItem[][] = Array.from({ length: 12 }, () => []);
    if (v.lagna != null) items[0].push({ label: 'Лг', color: C.gold });
    v.planets.forEach((p) => {
      const h = (signOf(p.key) - first + 12) % 12;
      items[h].push({ label: GRAHA_INFO[p.key].short + (p.retro && p.key !== 'rahu' && p.key !== 'ketu' ? '℞' : ''), color: dignColor(p.dignity) });
    });
    return items;
  };

  return (
    <>
      <Card style={{ gap: 10 }}>
        <SectionTitle
          title="Карта раши (D1)"
          subtitle={`Сидерический зодиак, аянамша Лахири ${fmtDeg(v.ayanamsa)}. Дома — целыми знаками, лагна (асцендент) сверху; цифры — номера знаков.`}
          icon="ॐ"
        />
        {v.lagnaSign != null ? (
          <View style={{ alignItems: 'center' }}>
            <VedicChart size={chart} firstSign={v.lagnaSign} items={houses((g) => vp(v, g).sign, v.lagnaSign)} />
          </View>
        ) : (
          <P small style={{ color: C.danger }}>
            Время рождения не указано: лагна, дома, навамша и йоги по домам не рассчитываются. Знаки планет и даши — по положению в полдень, знак и накшатра Луны могут быть неточными.
          </P>
        )}
        <Row gap={12} style={{ flexWrap: 'wrap' }}>
          <Text style={{ color: C.ok, fontSize: 12 }}>● экзальтация / свой знак</Text>
          <Text style={{ color: C.danger, fontSize: 12 }}>● падение</Text>
          <Text style={{ color: C.muted, fontSize: 12 }}>℞ ретроградность</Text>
        </Row>
        {v.lagnaSign != null && (
          <KeyValue k="Лагна" v={`${RASHIS[v.lagnaSign].name} (${RASHIS[v.lagnaSign].west}) ${fmtDeg(v.lagna! % 30)}`} accent />
        )}
      </Card>

      <Card style={{ gap: 4 }}>
        <SectionTitle title="Грахи" icon="☉" />
        {v.planets.map((p) => (
          <View key={p.key} style={{ flexDirection: 'row', paddingVertical: 7, borderTopWidth: 1, borderTopColor: C.border, gap: 8 }}>
            <Text style={{ color: C.gold, width: 22, fontSize: 16 }}>{GRAHA_INFO[p.key].glyph}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontWeight: '700', fontSize: 14 }}>
                {GRAHA_INFO[p.key].name} <Text style={{ color: C.muted, fontWeight: '400' }}>({GRAHA_INFO[p.key].west})</Text>
                {p.retro && p.key !== 'rahu' && p.key !== 'ketu' ? ' ℞' : ''}
              </Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>
                {NAKSHATRAS[p.nakshatra].name}, пада {p.pada}
                {p.house ? ` · ${p.house}-й дом` : ''}
                {p.vargottama ? ' · варготтама' : ''}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: dignColor(p.dignity), fontSize: 14, fontWeight: '600' }}>
                {RASHIS[p.sign].name} {fmtDeg(p.deg)}
              </Text>
              {p.dignity && <Text style={{ color: dignColor(p.dignity), fontSize: 11 }}>{DIGNITY_NAMES[p.dignity]}</Text>}
            </View>
          </View>
        ))}
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Накшатра Луны: ${nak.name}, пада ${v.moonPada}`} subtitle={`Управитель — ${GRAHA_INFO[DASHA_ORDER[v.moonNakshatra % 9]].name} (${GRAHA_INFO[DASHA_ORDER[v.moonNakshatra % 9]].west})`} icon="☽" />
        <P>{nak.text}</P>
        <KeyValue k="Божество" v={nak.deity} />
        <KeyValue k="Символ" v={nak.symbol} />
        <KeyValue k="Луна" v={`${RASHIS[moon.sign].name} (${RASHIS[moon.sign].west})`} />
        {v.lagnaNakshatra != null && (
          <>
            <View style={{ height: 4 }} />
            <Text style={{ color: C.gold, fontWeight: '700', fontSize: 13 }}>НАКШАТРА ЛАГНЫ: {NAKSHATRAS[v.lagnaNakshatra].name.toUpperCase()}</Text>
            <P small>{NAKSHATRAS[v.lagnaNakshatra].text}</P>
          </>
        )}
      </Card>

      {v.navamsaLagna != null && (
        <Card style={{ gap: 10 }}>
          <SectionTitle title="Навамша (D9)" subtitle="Карта брака, зрелости и внутренней сути. Планета в одном знаке в D1 и D9 — варготтама, она особенно сильна." icon="✧" />
          <View style={{ alignItems: 'center' }}>
            <VedicChart size={chart} firstSign={v.navamsaLagna} items={houses((g) => vp(v, g).navamsa, v.navamsaLagna)} />
          </View>
          <KeyValue k="Лагна навамши" v={`${RASHIS[v.navamsaLagna].name} (${RASHIS[v.navamsaLagna].west})`} accent />
          <KeyValue k="Венера в D9" v={RASHIS[vp(v, 'venus').navamsa].name} />
          <KeyValue k="7-й дом D9" v={`${RASHIS[(v.navamsaLagna + 6) % 12].name}, управитель ${GRAHA_INFO[RASHIS[(v.navamsaLagna + 6) % 12].lord].west}`} />
          {v.planets.some((p) => p.vargottama) && (
            <P small>Варготтама: {v.planets.filter((p) => p.vargottama).map((p) => GRAHA_INFO[p.key].west).join(', ')} — эти планеты дают устойчивый, «честный» результат.</P>
          )}
        </Card>
      )}

      <Card style={{ gap: 10 }}>
        <SectionTitle title="Вимшоттари даши" subtitle="120-летний цикл планетных периодов, отсчитанный от накшатры Луны" icon="⏳" />
        {cur && (
          <View style={{ gap: 4, borderLeftWidth: 2, borderLeftColor: C.gold, paddingLeft: 12 }}>
            <Text style={{ color: C.goldLight, fontWeight: '700', fontSize: 15 }}>
              Сейчас: {GRAHA_INFO[cur.maha.lord].name} / {GRAHA_INFO[cur.antar.lord].name}
            </Text>
            <Text style={{ color: C.muted, fontSize: 12 }}>
              Махадаша {GRAHA_INFO[cur.maha.lord].west}: {fmtDate(cur.maha.start)} — {fmtDate(cur.maha.end)}. Антардаша {GRAHA_INFO[cur.antar.lord].west}: до {fmtDate(cur.antar.end)}.
            </Text>
            <P small>{DASHA_TEXT[cur.maha.lord]}</P>
            {cur.antar.lord !== cur.maha.lord && (
              <P small muted>
                Подпериод {GRAHA_INFO[cur.antar.lord].west} окрашивает его темами: {GRAHA_INFO[cur.antar.lord].theme}.
              </P>
            )}
          </View>
        )}
      </Card>
      {v.dashas
        .filter((d) => d.end.getFullYear() >= r.birth.date.y && d.start.getFullYear() <= r.birth.date.y + 100)
        .map((d) => {
          const active = cur?.maha === d;
          return (
            <Accordion
              key={d.start.getTime()}
              icon={GRAHA_INFO[d.lord].glyph}
              title={`${GRAHA_INFO[d.lord].name} (${GRAHA_INFO[d.lord].west})${active ? ' · сейчас' : ''}`}
              subtitle={`${fmtDate(d.start < new Date(Date.UTC(r.birth.date.y, r.birth.date.m - 1, r.birth.date.d)) ? new Date(Date.UTC(r.birth.date.y, r.birth.date.m - 1, r.birth.date.d)) : d.start)} — ${fmtDate(d.end)}`}
              initiallyOpen={active}
            >
              <P small>{DASHA_TEXT[d.lord]}</P>
              {d.antar.map((a) => {
                const on = cur?.antar === a;
                return (
                  <Row key={a.start.getTime()} style={{ justifyContent: 'space-between' }}>
                    <Text style={{ color: on ? C.goldLight : C.text, fontSize: 13, fontWeight: on ? '700' : '400' }}>
                      {GRAHA_INFO[a.lord].west}
                    </Text>
                    <Text style={{ color: on ? C.goldLight : C.muted, fontSize: 13 }}>
                      {fmtDate(a.start)} — {fmtDate(a.end)}
                    </Text>
                  </Row>
                );
              })}
            </Accordion>
          );
        })}

      <Card style={{ gap: 10 }}>
        <SectionTitle title="Йоги" subtitle="Особые сочетания планет" icon="✦" />
        {v.yogas.length === 0 && <P small muted>Классических йог из нашего списка в карте нет.</P>}
        {v.yogas.map((y) => (
          <View key={y.key} style={{ gap: 3, borderLeftWidth: 2, borderLeftColor: y.key === 'kemadruma' && !y.cancelled ? C.danger : C.ok, paddingLeft: 12 }}>
            <Text style={{ color: C.text, fontWeight: '700' }}>{YOGAS[y.key].name}</Text>
            <Text style={{ color: C.muted, fontSize: 12 }}>{y.detail}</Text>
            <P small>{YOGAS[y.key].text}</P>
            {y.cancelled && <P small style={{ color: C.ok }}>{y.cancelled}</P>}
          </View>
        ))}
      </Card>

      <Card style={{ gap: 6 }}>
        <SectionTitle title={MANGAL_DOSHA.name} icon="♂" />
        {v.mangalDosha.present ? (
          <>
            <P small>
              Марс в {v.mangalDosha.house}-м доме от {v.mangalDosha.from === 'lagna' ? 'лагны' : 'Луны'} ({VEDIC_HOUSES[v.mangalDosha.house - 1]}).{' '}
              {MANGAL_DOSHA.text}
            </P>
            {v.mangalDosha.cancelled ? <P small style={{ color: C.ok }}>{v.mangalDosha.cancelled}</P> : <P small style={{ color: C.danger }}>Условий отмены не найдено.</P>}
          </>
        ) : (
          <P small>Доши нет: Марс в {v.mangalDosha.house}-м доме от {v.mangalDosha.from === 'lagna' ? 'лагны' : 'Луны'}.</P>
        )}
      </Card>
    </>
  );
}
