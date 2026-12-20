import { Text, View } from 'react-native';
import { Card, KeyValue, P, Row, SectionTitle } from '@/components/ui';
import { ARCANA_NAME, pillarName, transitTitle, type YearForecast } from '@/engine/forecast';
import { ARCANA } from '@/engine/data/arcana';
import { BAZI_RELATION } from '@/engine/data/forecast';
import { PERSONAL_YEAR } from '@/engine/data/numbers';
import { HOUSES, PLANETS } from '@/engine/data/planets';
import { SIGNS } from '@/engine/data/signs';
import { C } from '@/theme';
import { DASHA_TEXT, GRAHA_INFO } from '@/engine/data/vedic';
import { SEALS, TONES } from '@/engine/data/tzolkin';
import { kinName } from '@/engine/tzolkin';
import { KinTile } from '@/components/systems/Tzolkin';
import { ScoreColumns } from './charts';
import { fmtDay, fmtDayShort, MONTHS_GEN, MONTHS_SHORT } from './common';

const fmtAnt = (t: Date, year: number) => {
  const d = { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  return d.y === year ? fmtDayShort(d) : `${fmtDayShort(d)} ${d.y}`;
};
const fmtAge = (a: number) => (Math.round(a * 10) / 10).toString().replace('.', ',');

export function YearView({ y, width, onMonth }: { y: YearForecast; width: number; onMonth: (m: number) => void }) {
  const rel = BAZI_RELATION[y.yearPillar.relation];
  const sr = y.solarReturn;
  return (
    <>
      <Card strong style={{ gap: 10 }}>
        <SectionTitle title={`${y.year} год по месяцам`} subtitle="Средний индекс месяца. Нажмите на столбик, чтобы открыть месяц." icon="▦" />
        <ScoreColumns width={width} items={y.months.map((m) => ({ label: MONTHS_SHORT[m.month - 1], value: m.score }))} onPress={(i) => onMonth(i + 1)} />
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Личный год ${y.personalYear}`} subtitle="Нумерология" icon="№" />
        <P small>{PERSONAL_YEAR[y.personalYear]}</P>
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Аркан года: ${y.yearArcana} — ${ARCANA_NAME(y.yearArcana)}`} subtitle="Матрица судьбы" icon="✶" />
        <P small>
          <Text style={{ color: C.ok, fontWeight: '700' }}>В плюсе: </Text>
          {ARCANA[y.yearArcana].plus}.
        </P>
        <P small>
          <Text style={{ color: C.danger, fontWeight: '700' }}>В минусе: </Text>
          {ARCANA[y.yearArcana].minus}.
        </P>
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Ба Цзы: столп года" icon="☯" />
        <KeyValue k="Столп года" v={pillarName(y.yearPillar.stem, y.yearPillar.branch)} accent />
        <P small>
          <Text style={{ fontWeight: '700' }}>{rel.name}: </Text>
          {rel.text.replace('стихия дня', 'стихия года')}.
        </P>
        {y.yearPillar.clashYear && <P small style={{ color: C.danger }}>Ветвь года сталкивается с ветвью вашего года рождения — год перемен, возможны переезды и смена окружения.</P>}
        {y.yearPillar.clashDay && <P small style={{ color: C.danger }}>Ветвь года сталкивается с ветвью вашего дня — больше внимания отношениям и здоровью.</P>}
        <View style={{ height: 4 }} />
        <Text style={{ color: C.gold, fontWeight: '700', fontSize: 13 }}>ТАКТЫ УДАЧИ (10 ЛЕТ)</Text>
        {y.luck.current ? (
          <KeyValue k={`Сейчас (${fmtAge(y.luck.current.ageFrom)}–${fmtAge(y.luck.current.ageTo)} лет)`} v={pillarName(y.luck.current.stem, y.luck.current.branch)} />
        ) : (
          <P small muted>Первый такт начнётся в возрасте {fmtAge(y.luck.startAge)} лет.</P>
        )}
        {y.luck.next && <KeyValue k={`Следующий (с ${fmtAge(y.luck.next.ageFrom)} лет)`} v={pillarName(y.luck.next.stem, y.luck.next.branch)} />}
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Джйотиш: периоды года" subtitle="Вимшоттари даши, действующие в этом году" icon="ॐ" />
        {y.dashas.map((d) => (
          <View key={d.maha.start.getTime()} style={{ gap: 4 }}>
            <Text style={{ color: C.goldLight, fontWeight: '700' }}>
              Махадаша {GRAHA_INFO[d.maha.lord].name} ({GRAHA_INFO[d.maha.lord].west}) до {MONTHS_GEN[d.maha.end.getUTCMonth()]} {d.maha.end.getUTCFullYear()}
            </Text>
            <P small>{DASHA_TEXT[d.maha.lord]}</P>
            {d.antar.map((a) => (
              <Row key={a.start.getTime()} style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: C.text, fontSize: 13 }}>
                  {GRAHA_INFO[a.lord].glyph} {GRAHA_INFO[a.lord].west}: {GRAHA_INFO[a.lord].theme.split(',').slice(0, 2).join(',')}
                </Text>
                <Text style={{ color: C.muted, fontSize: 13 }}>
                  {fmtAnt(a.start, y.year)} — {fmtAnt(a.end, y.year)}
                </Text>
              </Row>
            ))}
          </View>
        ))}
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionTitle title="Цолькин: личный кин года" subtitle="Год жизни считается от дня рождения до следующего" icon="◈" />
        {y.kins.map((k) => (
          <Row key={k.from.y} gap={12} style={{ alignItems: 'center' }}>
            <KinTile k={k.kin} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: C.muted, fontSize: 12 }}>
                с {fmtDay(k.from)} {k.from.y}
              </Text>
              <Text style={{ color: C.text, fontWeight: '700' }}>{kinName(k.kin)}</Text>
              <P small>
                Тема — {SEALS[k.kin.seal - 1].power.toLowerCase()}; тон «{TONES[k.kin.tone - 1].name.toLowerCase()}»: {TONES[k.kin.tone - 1].power.toLowerCase()}.
              </P>
            </View>
          </Row>
        ))}
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Юпитер и Сатурн" subtitle="Юпитер — рост и удача, Сатурн — ответственность и уроки" icon="♃" />
        {y.slow.map((s) => {
          const where = (p: { sign: number; house: number | null }) => `${SIGNS[p.sign].name}${p.house ? `, ${p.house}-й дом` : ''}`;
          const changes = s.start.sign !== s.end.sign || s.start.house !== s.end.house;
          return (
            <View key={s.planet} style={{ gap: 3 }}>
              <Text style={{ color: C.text, fontWeight: '700' }}>
                {PLANETS[s.planet].glyph} {PLANETS[s.planet].name}: {where(s.start)}
                {changes ? ` → ${where(s.end)}` : ''}
              </Text>
              {s.end.house && <P small muted>Сфера года: {HOUSES[s.end.house - 1].sphere}.</P>}
            </View>
          );
        })}
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Ключевые транзиты года" subtitle="Точные аспекты медленных планет к вашей карте" icon="☉" />
        {y.transits.length === 0 && <P small muted>Точных транзитов медленных планет в этом году нет.</P>}
        {y.transits.map((t, i) => (
          <Row key={i} gap={10} style={{ alignItems: 'flex-start' }}>
            <Text style={{ color: C.gold, width: 56, fontSize: 13, fontWeight: '600' }}>{fmtDayShort(t.date)}</Text>
            <Text style={{ color: t.nature > 0 ? C.ok : t.nature < 0 ? C.danger : C.text, fontSize: 14, flex: 1, lineHeight: 20 }}>{transitTitle(t)}</Text>
          </Row>
        ))}
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Ретроградный Меркурий" subtitle="Время перепроверять документы, договоры и технику" icon="☿" />
        {y.mercuryRetro.map((p, i) => (
          <Text key={i} style={{ color: C.text, fontSize: 14 }}>
            {fmtDay(p.from)} — {fmtDay(p.to)}
          </Text>
        ))}
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Соляр" subtitle="Карта на момент возвращения Солнца в натальную точку — тема вашего личного года" icon="☀" />
        <KeyValue k="Дата" v={sr.date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} />
        {sr.ascSign != null && <KeyValue k="Асцендент соляра" v={SIGNS[sr.ascSign].name} />}
        {sr.sunHouse != null && <KeyValue k="Солнце в доме" v={`${sr.sunHouse}-й — ${HOUSES[sr.sunHouse - 1].sphere}`} />}
        <KeyValue k="Луна соляра" v={SIGNS[sr.moonSign].name} />
        {sr.ascSign == null && <P small muted>Без времени рождения асцендент и дома соляра не рассчитываются.</P>}
      </Card>
    </>
  );
}
