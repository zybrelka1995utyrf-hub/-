import { Text, View } from 'react-native';
import type { Reading } from '@/engine/synthesis';
import { ARCANA } from '@/engine/data/arcana';
import { Card, P, SectionTitle } from '@/components/ui';
import { MatrixChart } from '@/components/charts/MatrixChart';
import { C } from '@/theme';

export function MatrixDetail({ r, chart }: { r: Reading; chart: number }) {
  const m = r.matrix;
  return (
    <>
      <Card style={{ alignItems: 'center', gap: 8 }}>
        <MatrixChart m={m} size={chart} />
        <P muted small style={{ textAlign: 'center' }}>
          Слева — личность (день), сверху — таланты (месяц), справа — материальное (год), снизу — кармический хвост, в центре — зона комфорта.
        </P>
      </Card>
      {m.points.map((p) => {
        const a = ARCANA[p.value];
        return (
          <Card key={p.key} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ width: 54, alignItems: 'center' }}>
              <Text style={{ fontWeight: '300', color: C.goldLight, fontSize: 36, lineHeight: 40 }}>{p.value}</Text>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ color: C.gold, fontSize: 12, fontWeight: '700' }}>{p.label.toUpperCase()}</Text>
              <Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>{a.name}</Text>
              <P small muted>{p.hint}</P>
              <P small>
                <Text style={{ color: C.ok }}>В плюсе: </Text>
                {a.plus}
              </P>
              <P small>
                <Text style={{ color: C.danger }}>В минусе: </Text>
                {a.minus}
              </P>
            </View>
          </Card>
        );
      })}
      <Card style={{ gap: 6 }}>
        <SectionTitle title="Линии предназначения" icon="↟" />
        <P small>Небо {m.sky} + Земля {m.earth} → личное {m.personal} ({ARCANA[m.personal].name})</P>
        <P small>Мужская линия {m.male} + женская {m.female} → социальное {m.social} ({ARCANA[m.social].name})</P>
        <P small>Личное + социальное → духовное {m.spiritual} ({ARCANA[m.spiritual].name})</P>
      </Card>
    </>
  );
}
