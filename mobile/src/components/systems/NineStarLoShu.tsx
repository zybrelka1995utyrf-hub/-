import { Text, View } from 'react-native';
import type { Reading } from '@/engine/synthesis';
import { STARS, TOWER_TEXT } from '@/engine/data/ninestar';
import { LOSHU_DIGITS, LOSHU_LAYOUT, LOSHU_LINES } from '@/engine/data/loshu';
import { NUMBERS } from '@/engine/data/numbers';
import { Card, P, Row, SectionTitle } from '@/components/ui';
import { C } from '@/theme';

const STAR_COLORS: Record<number, string> = { 1: '#ECE6D6', 2: '#8A8296', 3: '#5FB58A', 4: '#78BE74', 5: '#E8C95A', 6: '#ECE6D6', 7: '#E8785A', 8: '#ECE6D6', 9: '#B47BE8' };

export function NineStarDetail({ r }: { r: Reading }) {
  const n = r.ninestar;
  const items = [
    { k: 'Звезда года', v: n.year, sub: 'суть, глубинная природа' },
    { k: 'Звезда месяца', v: n.month, sub: 'характер, эмоции' },
    { k: 'Башня', v: n.tower, sub: 'поведение на людях' },
  ];
  return (
    <>
      <Card strong style={{ gap: 12 }}>
        <Row style={{ justifyContent: 'space-around', alignItems: 'flex-start' }}>
          {items.map((i) => (
            <View key={i.k} style={{ alignItems: 'center', gap: 4, flex: 1 }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: STAR_COLORS[i.v], alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: STAR_COLORS[i.v], fontSize: 28, fontWeight: '300' }}>{i.v}</Text>
              </View>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '700' }}>{i.k}</Text>
              <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center' }}>{i.sub}</Text>
            </View>
          ))}
        </Row>
        <Text style={{ color: C.goldLight, textAlign: 'center', fontSize: 18, fontWeight: '700' }}>
          {n.year}·{n.month}·{n.tower}
        </Text>
        <P small muted>Год считается с 4 февраля (Ли Чунь), месяц — по солнечным термам, как в Ба Цзы.</P>
      </Card>
      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Звезда года ${n.year}: ${STARS[n.year].name}`} subtitle={`${STARS[n.year].element} · триграмма ${STARS[n.year].trigram} · ${STARS[n.year].nature}`} icon="✲" />
        <P>{STARS[n.year].character}</P>
        <Text style={{ color: C.gold, fontWeight: '700', fontSize: 13 }}>ОТНОШЕНИЯ</Text>
        <P small>{STARS[n.year].love}</P>
        <P small muted>Подходящие сферы: {STARS[n.year].career}.</P>
      </Card>
      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Звезда месяца ${n.month}: ${STARS[n.month].name}`} subtitle="Эмоциональная природа и детские реакции" icon="☾" />
        <P>Эмоционально вы {STARS[n.month].monthText}.</P>
        <P small muted>{STARS[n.month].character}</P>
      </Card>
      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Башня ${n.tower}: ${STARS[n.tower].name}`} icon="⌂" />
        <P small muted>{TOWER_TEXT}</P>
        <P>{STARS[n.tower].character}</P>
      </Card>
    </>
  );
}

export function LoShuDetail({ r }: { r: Reading }) {
  const l = r.loshu;
  return (
    <>
      <Card strong style={{ gap: 12, alignItems: 'center' }}>
        <View style={{ borderWidth: 1, borderColor: C.borderStrong, borderRadius: 10, overflow: 'hidden' }}>
          {LOSHU_LAYOUT.map((row, i) => (
            <View key={i} style={{ flexDirection: 'row' }}>
              {row.map((d) => (
                <View
                  key={d}
                  style={{
                    width: 86,
                    height: 76,
                    borderWidth: 0.5,
                    borderColor: C.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: l.counts[d] + l.extra[d] ? 'rgba(217,182,93,0.08)' : 'transparent',
                  }}
                >
                  <Text style={{ fontSize: 22, letterSpacing: 2 }}>
                    <Text style={{ color: C.goldLight }}>{String(d).repeat(l.counts[d])}</Text>
                    <Text style={{ color: C.violet }}>{String(d).repeat(l.extra[d])}</Text>
                  </Text>
                  {l.counts[d] + l.extra[d] === 0 && <Text style={{ color: C.faint, fontSize: 12 }}>{d}</Text>}
                </View>
              ))}
            </View>
          ))}
        </View>
        <Row gap={14}>
          <Text style={{ color: C.goldLight, fontSize: 12 }}>● цифры даты</Text>
          <Text style={{ color: C.violet, fontSize: 12 }}>● водитель и проводник</Text>
        </Row>
      </Card>
      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Водитель ${l.driver} · Проводник ${l.conductor}`} icon="№" />
        <Text style={{ color: C.text, fontWeight: '700' }}>Водитель (число дня) — {NUMBERS[l.driver].title}</Text>
        <P small>Каким вы видите себя и как действуете: {NUMBERS[l.driver].essence}.</P>
        <Text style={{ color: C.text, fontWeight: '700' }}>Проводник (вся дата) — {NUMBERS[l.conductor].title}</Text>
        <P small>Куда ведёт жизнь и что приходит через опыт: {NUMBERS[l.conductor].essence}.</P>
      </Card>
      <Card style={{ gap: 10 }}>
        <SectionTitle title="Плоскости и стрелы" subtitle="Полные линии дают силу, пустые — зоны роста" icon="↗" />
        {l.full.length === 0 && l.empty.length === 0 && <P small muted>Ни одна линия не заполнена и не пуста полностью — качества распределены равномерно.</P>}
        {LOSHU_LINES.filter((x) => l.full.includes(x.key)).map((x) => (
          <View key={x.key} style={{ gap: 2, borderLeftWidth: 2, borderLeftColor: C.ok, paddingLeft: 12 }}>
            <Text style={{ color: C.text, fontWeight: '700' }}>
              {x.full.name} ({x.cells.join('-')})
            </Text>
            <P small>{x.full.text}</P>
          </View>
        ))}
        {LOSHU_LINES.filter((x) => l.empty.includes(x.key)).map((x) => (
          <View key={x.key} style={{ gap: 2, borderLeftWidth: 2, borderLeftColor: C.danger, paddingLeft: 12 }}>
            <Text style={{ color: C.text, fontWeight: '700' }}>
              {x.empty.name} ({x.cells.join('-')})
            </Text>
            <P small>{x.empty.text}</P>
          </View>
        ))}
      </Card>
      <Card style={{ gap: 10 }}>
        <SectionTitle title="Цифры" icon="▦" />
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
          const c = l.counts[d] + l.extra[d];
          const info = LOSHU_DIGITS[d];
          return (
            <View key={d} style={{ flexDirection: 'row', gap: 10 }}>
              <Text style={{ color: c ? C.goldLight : C.faint, width: 22, fontSize: 18, fontWeight: '600' }}>{d}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontWeight: '700', fontSize: 13 }}>{info.name}</Text>
                <Text style={{ color: c ? C.text : C.muted, fontSize: 13, lineHeight: 19 }}>
                  {c === 0 ? `Нет: ${info.absent}.` : c >= 3 ? `Много (${c}): ${info.many}.` : `Есть: ${info.present}.`}
                </Text>
              </View>
            </View>
          );
        })}
      </Card>
    </>
  );
}
