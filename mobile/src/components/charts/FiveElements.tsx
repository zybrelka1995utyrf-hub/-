import Svg, { Circle, G, Line, Text as SvgText } from 'react-native-svg';
import type { ChineseElement } from '@/engine/types';
import { CH_ELEMENTS } from '@/engine/data/chinese';
import { CH_ELEMENT_COLORS, C } from '@/theme';

const ORDER: ChineseElement[] = ['fire', 'earth', 'metal', 'water', 'wood'];

/** Пентаграмма У-син: по кругу — цикл порождения, звезда — цикл контроля */
export function FiveElements({ values, dayMaster, size = 280 }: { values: Record<ChineseElement, number>; dayMaster: ChineseElement; size?: number }) {
  const c = size / 2;
  const R = size / 2 - 42;
  const pos = ORDER.map((_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / 5;
    return [c + R * Math.cos(a), c + R * Math.sin(a)];
  });
  return (
    <Svg width={size} height={size} accessibilityLabel="Пять стихий">
      {ORDER.map((_, i) => {
        const [x1, y1] = pos[i];
        const [x2, y2] = pos[(i + 1) % 5];
        const [x3, y3] = pos[(i + 2) % 5];
        return (
          <G key={i}>
            <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.borderStrong} strokeWidth={1.5} />
            <Line x1={x1} y1={y1} x2={x3} y2={y3} stroke={C.border} strokeDasharray="3 4" />
          </G>
        );
      })}
      {ORDER.map((e, i) => {
        const [x, y] = pos[i];
        const v = values[e];
        const rad = 14 + v * 0.55;
        return (
          <G key={e}>
            <Circle cx={x} cy={y} r={rad} fill={CH_ELEMENT_COLORS[e]} fillOpacity={0.28} stroke={CH_ELEMENT_COLORS[e]} strokeWidth={e === dayMaster ? 3 : 1.5} />
            <SvgText x={x} y={y + 1} fill={C.text} fontSize={12} fontWeight="700" textAnchor="middle">
              {CH_ELEMENTS[e].name}
            </SvgText>
            <SvgText x={x} y={y + 15} fill={CH_ELEMENT_COLORS[e]} fontSize={12} fontWeight="600" textAnchor="middle">
              {Math.round(v)}%
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}
