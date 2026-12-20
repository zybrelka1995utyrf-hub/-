import { Text, View } from 'react-native';
import type { Reading } from '@/engine/synthesis';
import { ANIMALS, BRANCHES, CH_ELEMENTS, STEMS, animalTitle } from '@/engine/data/chinese';
import { Card, Chip, KeyValue, P, Row, SectionTitle } from '@/components/ui';
import { FiveElements } from '@/components/charts/FiveElements';
import { CH_ELEMENT_COLORS, C, F } from '@/theme';
import { pad2 } from '@/engine/util';

export function ChineseDetail({ r }: { r: Reading }) {
  const ch = r.chinese;
  const an = ANIMALS[ch.animal];
  const el = CH_ELEMENTS[ch.element];
  return (
    <>
      <Card strong style={{ alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 64 }}>{an.emoji}</Text>
        <Text style={{ fontFamily: F.displayBold, color: C.goldLight, fontSize: 30 }}>
          {animalTitle(ch.animal, ch.element)}
        </Text>
        <Text style={{ color: C.muted }}>
          {ch.yang ? 'Ян' : 'Инь'} · цвет года — {el.color} · {ch.lunarYear} год
        </Text>
        <Text style={{ color: C.faint, fontSize: 12 }}>
          Лунный год начался {pad2(ch.newYear.d)}.{pad2(ch.newYear.m)}.{ch.newYear.y}
        </Text>
      </Card>
      <Card style={{ gap: 8 }}>
        <SectionTitle title="Характер" icon="龍" />
        <P>{an.character}</P>
        <P small muted>Стихия года добавляет: {el.character}.</P>
      </Card>
      <Card style={{ gap: 8 }}>
        <SectionTitle title="Любовь и дело" icon="♡" />
        <P>{an.love}</P>
        <P>{an.career}</P>
        <Text style={{ color: C.gold, fontWeight: '700', marginTop: 4 }}>Лучшая совместимость</Text>
        <Row style={{ flexWrap: 'wrap' }}>
          {an.best.map((i) => (
            <Chip key={i} label={`${ANIMALS[i].emoji} ${ANIMALS[i].name}`} />
          ))}
        </Row>
      </Card>
    </>
  );
}

export function BaziDetail({ r, chart }: { r: Reading; chart: number }) {
  const bz = r.bazi;
  const cols = [
    { title: 'Час', p: bz.hour },
    { title: 'День', p: bz.day },
    { title: 'Месяц', p: bz.month },
    { title: 'Год', p: bz.year },
  ];
  const dm = STEMS[bz.dayMaster];
  return (
    <>
      <Card style={{ gap: 10 }}>
        <SectionTitle title="Четыре столпа судьбы" subtitle="Небесные стволы сверху, земные ветви снизу" icon="柱" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {cols.map((c) => (
            <View key={c.title} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <Text style={{ color: C.muted, fontSize: 12, fontWeight: '700' }}>{c.title}</Text>
              {c.p ? (
                <>
                  {[{ s: STEMS[c.p.stem], sub: STEMS[c.p.stem].name }, { s: BRANCHES[c.p.branch], sub: ANIMALS[BRANCHES[c.p.branch].animal].name }].map((x, i) => (
                    <View
                      key={i}
                      style={{
                        width: '100%', aspectRatio: 0.9, borderRadius: 12, borderWidth: c.title === 'День' && i === 0 ? 2 : 1,
                        borderColor: c.title === 'День' && i === 0 ? C.gold : C.border, alignItems: 'center', justifyContent: 'center',
                        backgroundColor: `${CH_ELEMENT_COLORS[x.s.element]}22`,
                      }}
                    >
                      <Text style={{ fontSize: 30, color: CH_ELEMENT_COLORS[x.s.element] }}>{x.s.char}</Text>
                      <Text style={{ color: C.text, fontSize: 11 }}>{x.sub}</Text>
                      <Text style={{ color: C.faint, fontSize: 10 }}>{CH_ELEMENTS[x.s.element].name}</Text>
                    </View>
                  ))}
                </>
              ) : (
                <View style={{ width: '100%', aspectRatio: 0.45, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: C.faint, fontSize: 11, textAlign: 'center' }}>нет{'\n'}времени</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </Card>
      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Владыка дня: ${dm.char} ${dm.name}`} subtitle={`${dm.yang ? 'Ян' : 'Инь'}-${CH_ELEMENTS[dm.element].name}`} icon="☀" />
        <P>{CH_ELEMENTS[dm.element].dayMaster}</P>
        <KeyValue k="Сила владыки дня" v={bz.strength === 'strong' ? 'сильный' : bz.strength === 'weak' ? 'слабый' : 'сбалансированный'} accent />
        <KeyValue k="Благоприятные стихии" v={bz.favorable.map((e) => CH_ELEMENTS[e].name).join(', ')} />
        <KeyValue k="Неблагоприятные стихии" v={bz.unfavorable.map((e) => CH_ELEMENTS[e].name).join(', ')} />
        <P small muted>Благоприятные стихии можно добавлять в жизнь через цвета, занятия, направления и окружение.</P>
      </Card>
      <Card style={{ alignItems: 'center', gap: 6 }}>
        <SectionTitle title="Баланс пяти стихий" icon="☯" />
        <FiveElements values={bz.elements} dayMaster={dm.element} size={chart} />
        <P small muted style={{ textAlign: 'center' }}>Сплошные линии — цикл порождения, пунктир — цикл контроля. Скрытые стволы ветвей учтены.</P>
      </Card>
    </>
  );
}
