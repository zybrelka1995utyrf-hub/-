import { Text, View } from 'react-native';
import type { Reading } from '@/engine/synthesis';
import { kinName, kinOf, moonGen, personalYearKin, sealGen, sealName, thirteenMoon, type Kin } from '@/engine/tzolkin';
import { CASTLES, COLORS, EARTH_FAMILIES, SEALS, TONES } from '@/engine/data/tzolkin';
import { Card, KeyValue, P, SectionTitle } from '@/components/ui';
import { C } from '@/theme';

export const KIN_COLORS = ['#E8785A', '#ECE6D6', '#6A8BEA', '#E8C95A'];
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

/** Точки и черты майя для тона 1–13 */
export function ToneDots({ tone, color }: { tone: number; color: string }) {
  const bars = Math.floor(tone / 5);
  const dots = tone % 5;
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      {dots > 0 && (
        <View style={{ flexDirection: 'row', gap: 3 }}>
          {Array.from({ length: dots }, (_, i) => (
            <View key={i} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: color }} />
          ))}
        </View>
      )}
      {Array.from({ length: bars }, (_, i) => (
        <View key={i} style={{ width: 26, height: 4, borderRadius: 2, backgroundColor: color }} />
      ))}
    </View>
  );
}

export function KinTile({ k, label, big, hideName }: { k: Kin; label?: string; big?: boolean; hideName?: boolean }) {
  const col = KIN_COLORS[k.color];
  return (
    <View style={{ alignItems: 'center', gap: 4, width: big ? 116 : 96 }}>
      {label && <Text style={{ color: C.muted, fontSize: 11 }}>{label}</Text>}
      <View
        style={{
          width: big ? 84 : 66,
          height: big ? 84 : 66,
          borderRadius: 12,
          borderWidth: 2,
          borderColor: col,
          backgroundColor: 'rgba(10,9,24,0.6)',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
        }}
      >
        <ToneDots tone={k.tone} color={col} />
        <Text style={{ color: col, fontSize: big ? 22 : 17, fontWeight: '600' }}>{k.kin}</Text>
      </View>
      {!hideName && (
        <Text style={{ color: C.text, fontSize: 11, textAlign: 'center', lineHeight: 14 }} numberOfLines={3}>
          {kinName(k)}
        </Text>
      )}
    </View>
  );
}

export function TzolkinDetail({ r }: { r: Reading }) {
  const t = r.tzolkin;
  const seal = SEALS[t.kin.seal - 1];
  const tone = TONES[t.kin.tone - 1];
  const now = new Date();
  const today = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  const todayKin = kinOf(today.y, today.m, today.d);
  const m13 = thirteenMoon(today.y, today.m, today.d);
  const py = personalYearKin(r.birth, today);
  const o = t.oracle;
  return (
    <>
      <Card strong style={{ gap: 12, alignItems: 'center' }}>
        <KinTile k={t.kin} big hideName />
        <Text style={{ color: C.goldLight, fontSize: 20, fontWeight: '700', textAlign: 'center' }}>
          Кин {t.kin.kin}: {t.name}
        </Text>
        <Text style={{ color: C.muted, fontSize: 13, textAlign: 'center' }}>
          Тон {t.kin.tone} · печать {t.kin.seal} · {tone.power.toLowerCase()} и {seal.power.toLowerCase()}
        </Text>
        {t.leap && <P small muted>Вы родились 29 февраля: в Дримспелл этот день «вне счёта» (0.0 Хунаб Ку), поэтому берётся кин 28 февраля.</P>}
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Печать: ${sealName(t.kin.seal)}`} subtitle={`Сила — ${seal.power.toLowerCase()} · действие — ${seal.action} · суть — ${seal.essence.toLowerCase()}`} icon="◈" />
        <P>{seal.text}</P>
        <P small muted>Тень печати: {seal.shadow}.</P>
        <P small muted>{COLORS[t.kin.color].text}</P>
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title={`Тон ${t.kin.tone}: ${tone.name}`} subtitle={`${tone.power} · ${tone.action} · ${tone.essence}`} icon="◉" />
        <P>{tone.text}</P>
        <P small muted>Вопрос тона: «{tone.question}»</P>
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Оракул судьбы" subtitle="Пять кинов, которые всегда работают вместе с вашим" icon="✚" />
        <View style={{ alignItems: 'center', gap: 6 }}>
          <KinTile k={o.guide} label="Ведущий" />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <KinTile k={o.antipode} label="Антипод" />
            <KinTile k={t.kin} label="Вы" />
            <KinTile k={o.analog} label="Аналог" />
          </View>
          <KinTile k={o.occult} label="Скрытая сила" />
        </View>
        {[
          ['Ведущий', o.guide, 'высшее руководство и ориентир: к его качествам стоит стремиться'],
          ['Аналог', o.analog, 'союзник и поддержка: такие люди и дни помогают вам'],
          ['Антипод', o.antipode, 'вызов и сопротивление, которые делают вас сильнее'],
          ['Скрытая сила', o.occult, 'неожиданный ресурс, который проявляется в трудную минуту'],
        ].map(([n, k, text]) => {
          const kk = k as Kin;
          return (
            <View key={n as string} style={{ gap: 2, borderLeftWidth: 2, borderLeftColor: KIN_COLORS[kk.color], paddingLeft: 12 }}>
              <Text style={{ color: C.text, fontWeight: '700' }}>
                {n as string}: {kinName(kk)}
              </Text>
              <P small>
                {text as string}. {SEALS[kk.seal - 1].text}
              </P>
            </View>
          );
        })}
      </Card>

      <Card style={{ gap: 2 }}>
        <SectionTitle title="Место в Цолькине" icon="▦" />
        <KeyValue k="Волна" v={`Волна ${sealGen(t.wavespell)}`} />
        <KeyValue k="Замок" v={CASTLES[t.castle].name} />
        <KeyValue k="Земная семья" v={`${EARTH_FAMILIES[t.family].name} — ${EARTH_FAMILIES[t.family].role}`} />
        <P small muted>{CASTLES[t.castle].text.charAt(0).toUpperCase() + CASTLES[t.castle].text.slice(1)}.</P>
      </Card>

      <Card style={{ gap: 2 }}>
        <SectionTitle title="Календарь 13 лун" subtitle="13 лун по 28 дней, год начинается 26 июля; 25 июля — «день вне времени»" icon="☾" />
        <KeyValue
          k="Вы родились"
          v={t.moon13.dayOutOfTime ? 'в день вне времени' : `${t.moon13.day}-й день ${moonGen(t.moon13.moon)}`}
        />
        <KeyValue k="Год рождения" v={`год ${sealGen(t.moon13.yearKin.seal)} (${kinName(t.moon13.yearKin)})`} />
        <KeyValue k="Сегодня" v={m13.dayOutOfTime ? 'день вне времени' : `${m13.day}-й день ${moonGen(m13.moon)}`} />
        <KeyValue k="Текущий год" v={kinName(m13.yearKin)} />
        <KeyValue k="Кин сегодняшнего дня" v={`${todayKin.kin} · ${kinName(todayKin)}`} accent />
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Личный кин года" subtitle={`Год жизни с ${r.birth.date.d} ${MONTHS[r.birth.date.m - 1]} ${py.from}`} icon="✶" />
        <View style={{ alignItems: 'center' }}>
          <KinTile k={py.kin} />
        </View>
        <P small>
          Тема года — {SEALS[py.kin.seal - 1].power.toLowerCase()} ({SEALS[py.kin.seal - 1].action}), тон «{TONES[py.kin.tone - 1].name.toLowerCase()}»: {TONES[py.kin.tone - 1].text.charAt(0).toLowerCase()}
          {TONES[py.kin.tone - 1].text.slice(1)}
        </P>
      </Card>
    </>
  );
}
