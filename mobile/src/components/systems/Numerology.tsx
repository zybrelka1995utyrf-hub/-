import { Text, View } from 'react-native';
import type { Reading } from '@/engine/synthesis';
import { NUMBERS, PERSONAL_YEAR, PSYCHO_CELLS, PSYCHO_LINES } from '@/engine/data/numbers';
import { cellLevel } from '@/engine/numerology';
import { Accordion, Card, P, SectionTitle } from '@/components/ui';
import { C } from '@/theme';

function NumberCard({ title, value, hint }: { title: string; value: number; hint: string }) {
  const n = NUMBERS[value];
  return (
    <Card style={{ flexDirection: 'row', gap: 14 }}>
      <Text style={{ fontWeight: '300', color: C.goldLight, fontSize: 44, lineHeight: 48, width: 54, textAlign: 'center' }}>{value}</Text>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: C.gold, fontSize: 12, fontWeight: '700' }}>{title.toUpperCase()}</Text>
        <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>
          {n.title} — {n.essence}
        </Text>
        <P small muted>{hint}</P>
        <P small>{n.character}</P>
      </View>
    </Card>
  );
}

export function NumerologyDetail({ r }: { r: Reading }) {
  const n = r.numerology;
  const pm = n.psychomatrix;
  const grid = [
    [1, 4, 7],
    [2, 5, 8],
    [3, 6, 9],
  ];
  return (
    <>
      <NumberCard title="Число судьбы" value={n.lifePath} hint="Главное число: сумма даты рождения, ваш жизненный путь" />
      <NumberCard title="Число имени (выражения)" value={n.expression} hint="Все буквы полного имени: ваши таланты и способ действовать" />
      <NumberCard title="Число души" value={n.soul} hint="Гласные имени: сокровенные желания" />
      <NumberCard title="Число личности" value={n.personality} hint="Согласные имени: каким вас видят" />
      <NumberCard title="Число дня рождения" value={n.birthday} hint="Особый дар, данный днём рождения" />
      <NumberCard title="Число зрелости" value={n.maturity} hint="Судьба + имя: к чему вы приходите после 40" />

      <Card style={{ gap: 6 }}>
        <SectionTitle title={`Личный год ${n.personalYearOf}: ${n.personalYear}`} icon="◷" />
        <P>{PERSONAL_YEAR[n.personalYear]}</P>
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Квадрат Пифагора" subtitle={`Рабочие числа: ${pm.working.join(', ')}`} icon="▦" />
        <View style={{ borderWidth: 1, borderColor: C.borderStrong, borderRadius: 12, overflow: 'hidden' }}>
          {[0, 1, 2].map((row) => (
            <View key={row} style={{ flexDirection: 'row' }}>
              {grid.map((col) => {
                const d = col[row];
                const cnt = pm.counts[d - 1];
                return (
                  <View key={d} style={{ flex: 1, aspectRatio: 1.25, borderWidth: 0.5, borderColor: C.border, alignItems: 'center', justifyContent: 'center', backgroundColor: cnt >= 3 ? C.goldSoft : 'transparent' }}>
                    <Text style={{ fontWeight: '300', color: cnt ? C.goldLight : C.faint, fontSize: 22 }}>{cnt ? String(d).repeat(cnt) : '—'}</Text>
                    <Text style={{ color: C.muted, fontSize: 10, textAlign: 'center' }}>{PSYCHO_CELLS[d - 1].title}</Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {PSYCHO_LINES.map((l) => {
            const v = l.cells.reduce((s, c) => s + pm.counts[c - 1], 0);
            return (
              <View key={l.title} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: v >= 5 ? C.goldSoft : 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: C.border }}>
                <Text style={{ color: v >= 5 ? C.goldLight : C.muted, fontSize: 12 }}>
                  {l.title}: {v}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>
      <Accordion title="Толкование клеток" icon="▤">
        {PSYCHO_CELLS.map((c, i) => (
          <View key={c.title} style={{ gap: 2 }}>
            <Text style={{ color: C.goldLight, fontWeight: '700' }}>
              {i + 1}. {c.title} ({pm.counts[i] ? String(i + 1).repeat(pm.counts[i]) : 'нет'})
            </Text>
            <P small>{c.levels[cellLevel(pm.counts[i])]}</P>
          </View>
        ))}
      </Accordion>
    </>
  );
}
