import { Text, View } from 'react-native';
import type { Reading } from '@/engine/synthesis';
import { DIRECTION_NAMES, KUA_DIRECTION_TYPES, KUA_INFO, CH_ELEMENTS } from '@/engine/data/chinese';
import { PATHS, SEPHIROT } from '@/engine/data/kabbalah';
import { ARCANA } from '@/engine/data/arcana';
import { AUTHORITIES, CENTERS, DEFINITIONS, LINES, LINE_TEXT, TYPES, type CenterKey } from '@/engine/data/humandesign';
import { PLANETS } from '@/engine/data/planets';
import { Card, KeyValue, P, SectionTitle } from '@/components/ui';
import { KuaCompass } from '@/components/charts/KuaCompass';
import { TreeOfLife } from '@/components/charts/TreeOfLife';
import { Bodygraph } from '@/components/charts/Bodygraph';
import { C } from '@/theme';

export function FengShuiDetail({ r, chart }: { r: Reading; chart: number }) {
  const k = r.kua;
  const info = KUA_INFO[k.kua];
  return (
    <>
      <Card style={{ alignItems: 'center', gap: 8 }}>
        <KuaCompass kua={k.kua} directions={k.directions} size={chart} />
      </Card>
      <Card style={{ gap: 6 }}>
        <SectionTitle title={`Гуа ${k.kua} — ${info.trigram} ${info.name}`} subtitle={`${k.group === 'east' ? 'Восточная' : 'Западная'} группа · стихия ${CH_ELEMENTS[info.element].name}`} icon="☯" />
        <P>{info.text}</P>
        <P small muted>
          {k.group === 'east'
            ? 'Восточной группе благоприятны север, юг, восток и юго-восток; западные направления лучше не использовать для важного.'
            : 'Западной группе благоприятны запад, северо-запад, юго-запад и северо-восток; восточные направления лучше не использовать для важного.'}
        </P>
      </Card>
      <Card style={{ gap: 10 }}>
        <SectionTitle title="Ваши направления" icon="🧭" />
        {KUA_DIRECTION_TYPES.map((t, i) => (
          <View key={t.key} style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: t.good ? 'rgba(127,203,164,0.2)' : 'rgba(226,118,143,0.15)' }}>
              <Text style={{ color: t.good ? C.ok : C.danger, fontWeight: '800' }}>{k.directions[i]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontWeight: '700' }}>
                {t.name} · {DIRECTION_NAMES[k.directions[i]]}
              </Text>
              <P small muted>{t.text}</P>
            </View>
          </View>
        ))}
      </Card>
      <Card style={{ gap: 6, opacity: 0.8 }}>
        <SectionTitle title="Разбор жилья" icon="⌂" />
        <P small muted>Анализ квартиры по направлению входной двери, номеру и году постройки появится на этапе 4.</P>
      </Card>
    </>
  );
}

export function KabbalahDetail({ r, chart }: { r: Reading; chart: number }) {
  const k = r.kabbalah;
  const ns = SEPHIROT[k.nameSephirah];
  const bs = SEPHIROT[k.birthSephirah];
  const path = PATHS[k.pathIndex];
  const arc = ARCANA[path.arcanum === 0 ? 22 : path.arcanum];
  return (
    <>
      <Card strong style={{ alignItems: 'center', gap: 6 }}>
        <Text style={{ color: C.muted, fontSize: 12 }}>Имя в условной транслитерации</Text>
        <Text style={{ fontSize: 40, color: C.goldLight }}>{k.hebrewName || '—'}</Text>
        <Text style={{ color: C.text }}>
          Гематрия полного имени: <Text style={{ color: C.gold, fontWeight: '300', fontSize: 20 }}>{k.gematria}</Text>
        </Text>
      </Card>
      <Card style={{ alignItems: 'center', gap: 6 }}>
        <TreeOfLife nameSephirah={k.nameSephirah} birthSephirah={k.birthSephirah} pathIndex={k.pathIndex} width={Math.min(chart, 300)} />
        <P small muted style={{ textAlign: 'center' }}>Золотом — сефира имени, фиолетовым — сефира рождения и путь имени.</P>
      </Card>
      <Card style={{ gap: 6 }}>
        <SectionTitle title={`Сефира имени: ${ns.name} ${ns.hebrew}`} subtitle={ns.meaning} icon="✡" />
        <P>{ns.text}</P>
      </Card>
      <Card style={{ gap: 6 }}>
        <SectionTitle title={`Сефира рождения: ${bs.name} ${bs.hebrew}`} subtitle={bs.meaning} icon="✧" />
        <P>{bs.text}</P>
      </Card>
      <Card style={{ gap: 6 }}>
        <SectionTitle title={`Путь ${path.letter} ${path.name}`} subtitle={`Соединяет ${SEPHIROT[path.from - 1].name} и ${SEPHIROT[path.to - 1].name} · аркан ${arc.name}`} icon="↯" />
        <P>Путь вашего имени связан с энергией аркана «{arc.name}»: {arc.plus}. Тень пути — {arc.minus}.</P>
      </Card>
      <P muted small>Гематрия считается по условной транслитерации кириллицы в иврит; разные школы транслитерируют имена по-разному.</P>
    </>
  );
}

export function HumanDesignDetail({ r, chart }: { r: Reading; chart: number }) {
  const h = r.hd;
  const t = TYPES[h.type];
  const order: CenterKey[] = ['head', 'ajna', 'throat', 'g', 'heart', 'spleen', 'sacral', 'solar', 'root'];
  const bodyName = (b: string) => (b === 'earth' ? 'Земля' : b === 'snode' ? 'Южный узел' : PLANETS[b as keyof typeof PLANETS].name);
  return (
    <>
      <Card style={{ alignItems: 'center', gap: 6 }}>
        <Bodygraph hd={h} width={Math.min(chart, 320)} />
      </Card>
      <Card strong style={{ gap: 4 }}>
        <SectionTitle title={t.name} icon="◬" />
        <P>{t.text}</P>
        <KeyValue k="Стратегия" v={t.strategy} accent />
        <KeyValue k="Авторитет" v={AUTHORITIES[h.authority].name} accent />
        <KeyValue k="Профиль" v={`${h.profile.join('/')} — ${LINES[h.profile[0]]} / ${LINES[h.profile[1]]}`} />
        <KeyValue k="Определённость" v={DEFINITIONS[h.definition]} />
        <KeyValue k="Подпись / не-я" v={`${t.signature} / ${t.notSelf}`} />
        <KeyValue k="Ворота креста" v={h.cross.join(' · ')} />
      </Card>
      <Card style={{ gap: 6 }}>
        <SectionTitle title="Как принимать решения" icon="⚖" />
        <P>{AUTHORITIES[h.authority].text}</P>
        <P small muted>
          Профиль {h.profile.join('/')}: вы {LINE_TEXT[h.profile[0]]}, и при этом {LINE_TEXT[h.profile[1]]}.
        </P>
      </Card>
      <Card style={{ gap: 8 }}>
        <SectionTitle title="Центры" icon="◉" />
        {order.map((c) => {
          const def = h.defined.includes(c);
          return (
            <View key={c} style={{ gap: 2 }}>
              <Text style={{ color: def ? C.goldLight : C.muted, fontWeight: '700' }}>
                {def ? '●' : '○'} {CENTERS[c].name} — {def ? 'определён' : 'открыт'}
              </Text>
              <P small>{def ? CENTERS[c].defined : CENTERS[c].open}</P>
            </View>
          );
        })}
      </Card>
      <Card style={{ gap: 6 }}>
        <SectionTitle title={`Каналы (${h.channels.length})`} icon="═" />
        {h.channels.length === 0 ? <P muted small>Определённых каналов нет.</P> : h.channels.map((c) => <P key={c.name} small>{c.gates.join('–')} · канал {c.name}</P>)}
      </Card>
      <Card style={{ gap: 4 }}>
        <SectionTitle title="Активации" subtitle="Личность (сознательное) и Дизайн (бессознательное, ~88 дней до рождения)" icon="☷" />
        <View style={{ flexDirection: 'row', paddingBottom: 4 }}>
          <Text style={{ flex: 1, color: C.muted, fontSize: 12 }}>Тело</Text>
          <Text style={{ width: 70, color: C.gold, fontSize: 12, textAlign: 'right' }}>Личность</Text>
          <Text style={{ width: 70, color: C.violet, fontSize: 12, textAlign: 'right' }}>Дизайн</Text>
        </View>
        {h.personality.map((p, i) => (
          <View key={p.body} style={{ flexDirection: 'row', paddingVertical: 3, borderTopWidth: 1, borderTopColor: C.border }}>
            <Text style={{ flex: 1, color: C.text, fontSize: 13 }}>{bodyName(p.body)}</Text>
            <Text style={{ width: 70, color: C.goldLight, fontSize: 13, textAlign: 'right' }}>{p.gate}.{p.line}</Text>
            <Text style={{ width: 70, color: '#CDBEFF', fontSize: 13, textAlign: 'right' }}>{h.design[i].gate}.{h.design[i].line}</Text>
          </View>
        ))}
      </Card>
    </>
  );
}
