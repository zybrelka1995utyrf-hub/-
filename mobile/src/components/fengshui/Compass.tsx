import { useEffect, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import * as Location from 'expo-location';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { Button, P, Row } from '@/components/ui';
import { mountainOf, SECTOR_NAMES } from '@/engine/fengshui';
import { C } from '@/theme';

export interface CompassReading {
  deg: number;
  /** true — истинный север (с учётом склонения), false — магнитный */
  isTrue: boolean;
}

/** Живой компас: пользователь стоит у фасада лицом наружу, телефон лежит ровно, верх смотрит наружу */
export function CompassMeter({ onPick }: { onPick: (r: CompassReading) => void }) {
  const [on, setOn] = useState(false);
  const [h, setH] = useState<Location.LocationHeadingObject | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const sub = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => () => sub.current?.remove(), []);

  if (Platform.OS === 'web') {
    return <P muted small>В браузере компас недоступен — введите градусы вручную (их можно посмотреть в приложении «Компас» на телефоне).</P>;
  }

  const start = async () => {
    setErr(null);
    try {
      // Разрешение на геолокацию нужно только для истинного севера; без него компас покажет магнитный
      await Location.requestForegroundPermissionsAsync().catch(() => null);
      sub.current?.remove();
      sub.current = await Location.watchHeadingAsync(setH, (e) => setErr(String(e)));
      setOn(true);
    } catch (e) {
      setErr(`Компас недоступен: ${e instanceof Error ? e.message : String(e)}. Введите градусы вручную.`);
    }
  };
  const stop = () => {
    sub.current?.remove();
    sub.current = null;
    setOn(false);
  };

  const isTrue = !!h && h.trueHeading >= 0;
  const deg = h ? Math.round(isTrue ? h.trueHeading : h.magHeading) % 360 : null;
  const m = deg != null ? mountainOf(deg) : null;

  return (
    <View style={{ gap: 10 }}>
      {!on ? (
        <Button title="Измерить компасом телефона" icon="🧭" variant="ghost" onPress={start} />
      ) : (
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Svg width={150} height={150} viewBox="-75 -75 150 150">
            <Circle r={70} stroke={C.border} strokeWidth={2} fill="none" />
            {[0, 90, 180, 270].map((a) => {
              const r = ((a - (deg ?? 0)) * Math.PI) / 180;
              return (
                <SvgText key={a} x={58 * Math.sin(r)} y={-58 * Math.cos(r) + 5} fill={a === 0 ? C.danger : C.muted} fontSize={14} fontWeight="700" textAnchor="middle">
                  {['С', 'В', 'Ю', 'З'][a / 90]}
                </SvgText>
              );
            })}
            <Polygon points="0,-46 8,0 -8,0" fill={C.gold} />
            <Line x1={0} y1={0} x2={0} y2={30} stroke={C.faint} strokeWidth={3} />
          </Svg>
          <Text style={{ color: C.text, fontSize: 30, fontWeight: '800' }}>{deg != null ? `${deg}°` : '…'}</Text>
          {m && deg != null && (
            <Text style={{ color: C.muted }}>
              {SECTOR_NAMES[m.palace]} · гора {m.name} {m.char}
            </Text>
          )}
          {h && h.accuracy < 2 && <P small style={{ color: C.danger, textAlign: 'center' }}>Компас неточен: отойдите от металла и техники, проведите телефоном «восьмёрку».</P>}
          {h && !isTrue && (
            <P muted small style={{ textAlign: 'center' }}>
              Без доступа к геолокации телефон показывает магнитный север. Разница с истинным (склонение) в России обычно 5–15°: если результат у границы сектора, уточните градусы вручную.
            </P>
          )}
          <Row gap={8}>
            <Button title={deg != null ? `Зафиксировать ${deg}°` : 'Ждём компас…'} icon="✓" disabled={deg == null} onPress={() => { if (deg != null) onPick({ deg, isTrue }); stop(); }} />
            <Button title="Отмена" variant="ghost" onPress={stop} />
          </Row>
        </View>
      )}
      {err && <P small style={{ color: C.danger }}>{err}</P>}
    </View>
  );
}
