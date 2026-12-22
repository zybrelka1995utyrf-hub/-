import { Text, View } from 'react-native';
import type { Reading } from '@/engine/synthesis';
import { signOf } from '@/engine/astro';
import { ELEMENT_NAMES, MODALITY_NAMES, MODALITY_TEXT, SIGNS, inSign } from '@/engine/data/signs';
import { ANGLE_NAMES, ASPECT_INFO, HOUSES, PLANETS } from '@/engine/data/planets';
import { formatDeg } from '@/engine/util';
import { Accordion, Card, P, SectionTitle } from '@/components/ui';
import { NatalWheel } from '@/components/charts/NatalWheel';
import { Bars } from '@/components/charts/Bars';
import { C, ELEMENT_COLORS } from '@/theme';

const nameOf = (k: string) => (k === 'asc' || k === 'mc' ? ANGLE_NAMES[k] : PLANETS[k as keyof typeof PLANETS].name);
const glyphOf = (k: string) => (k === 'asc' ? 'ASC' : k === 'mc' ? 'MC' : PLANETS[k as keyof typeof PLANETS].glyph);

export function AstrologyDetail({ r, chart }: { r: Reading; chart: number }) {
  const a = r.astro;
  return (
    <>
      <Card style={{ alignItems: 'center', gap: 8 }}>
        <NatalWheel astro={a} size={chart} />
        {!a.timeKnown && <P muted small style={{ textAlign: 'center' }}>Время рождения неизвестно: карта построена на полдень, без домов и асцендента.</P>}
      </Card>

      <Card>
        <SectionTitle title="Положения планет" icon="☉" />
        {a.planets.map((p) => (
          <View key={p.key} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: C.border, gap: 8 }}>
            <Text style={{ color: C.goldLight, fontSize: 18, width: 26, textAlign: 'center' }}>{PLANETS[p.key].glyph + '\uFE0E'}</Text>
            <Text style={{ color: C.text, fontSize: 14, flex: 1 }}>{PLANETS[p.key].name}</Text>
            <Text style={{ color: ELEMENT_COLORS[SIGNS[p.sign].element], fontSize: 14 }}>{SIGNS[p.sign].glyph}</Text>
            <Text style={{ color: C.text, fontSize: 14, width: 92 }}>{SIGNS[p.sign].name}</Text>
            <Text style={{ color: C.muted, fontSize: 13, width: 52, textAlign: 'right' }}>{formatDeg(p.degInSign)}</Text>
            <Text style={{ color: C.muted, fontSize: 13, width: 34, textAlign: 'right' }}>{p.house ? HOUSES[p.house - 1].name : ''}</Text>
            <Text style={{ color: C.danger, fontSize: 12, width: 14 }}>{p.retro ? 'R' : ''}</Text>
          </View>
        ))}
        {a.asc != null && a.mc != null && (
          <View style={{ marginTop: 8, gap: 2 }}>
            <Text style={{ color: C.text }}>Асцендент: {SIGNS[signOf(a.asc)].name} {formatDeg(a.asc % 30)}</Text>
            <Text style={{ color: C.text }}>Середина неба: {SIGNS[signOf(a.mc)].name} {formatDeg(a.mc % 30)}</Text>
          </View>
        )}
        <P muted small style={{ marginTop: 8 }}>R — ретроградное движение. Римские цифры — дома.</P>
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Стихии и кресты" icon="🜂" />
        <Bars items={(['fire', 'earth', 'air', 'water'] as const).map((e) => ({ label: ELEMENT_NAMES[e], value: a.elements[e], color: ELEMENT_COLORS[e] }))} />
        {(() => {
          const top = (Object.keys(a.modalities) as (keyof typeof a.modalities)[]).reduce((x, y) => (a.modalities[y] > a.modalities[x] ? y : x));
          return (
            <P small>
              Преобладает {MODALITY_NAMES[top].toLowerCase()} крест ({Math.round(a.modalities[top])}%): {MODALITY_TEXT[top]}.
            </P>
          );
        })()}
      </Card>

      <Accordion title="Планеты в знаках и домах" subtitle="Толкование каждой планеты" icon="✦" initiallyOpen>
        {a.planets.map((p) => (
          <View key={p.key} style={{ gap: 2 }}>
            <Text style={{ color: C.goldLight, fontWeight: '700' }}>
              {PLANETS[p.key].name} {inSign(SIGNS[p.sign])}
              {p.house ? `, ${HOUSES[p.house - 1].name} дом` : ''}
            </Text>
            <P small>
              {PLANETS[p.key].name} окрашивает {PLANETS[p.key].acc} качествами знака: {SIGNS[p.sign].keywords}.
              {p.house ? ` Тема «${PLANETS[p.key].theme}» разворачивается в сфере: ${HOUSES[p.house - 1].sphere}.` : ''}
              {p.retro ? ' Ретроградность обращает энергию планеты внутрь: она проявляется через переосмысление.' : ''}
            </P>
          </View>
        ))}
      </Accordion>

      <Accordion title={`Аспекты (${a.aspects.length})`} subtitle="Связи между планетами" icon="△">
        {a.aspects.length === 0 && <P muted small>Мажорных аспектов не найдено.</P>}
        {a.aspects.map((x, i) => (
          <View key={i} style={{ gap: 2 }}>
            <Text style={{ color: C.text, fontWeight: '700' }}>
              {glyphOf(x.a)} {nameOf(x.a)} {ASPECT_INFO[x.type].glyph} {nameOf(x.b)} {glyphOf(x.b)}
              <Text style={{ color: C.muted, fontWeight: '400' }}>  {ASPECT_INFO[x.type].name}, орб {x.orb.toFixed(1)}°</Text>
            </Text>
            <P small muted>{ASPECT_INFO[x.type].text}.</P>
          </View>
        ))}
      </Accordion>

      {a.cusps && (
        <Accordion title="Дома гороскопа" subtitle={a.houseSystem === 'placidus' ? 'Система Плацидуса' : 'Система Порфирия'} icon="⌂">
          {a.cusps.map((c, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
              <Text style={{ color: C.gold, width: 34, fontWeight: '700' }}>{HOUSES[i].name}</Text>
              <Text style={{ color: C.text, width: 110 }}>
                {SIGNS[signOf(c)].name} {formatDeg(c % 30)}
              </Text>
              <Text style={{ color: C.muted, flex: 1, fontSize: 13 }}>{HOUSES[i].sphere}</Text>
            </View>
          ))}
        </Accordion>
      )}
    </>
  );
}
