import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { DIRECTIONS, KUA_DIRECTION_TYPES, type Direction } from '@/engine/data/chinese';
import { C } from '@/theme';

/** Компас: север сверху, восемь секторов по 45° */
export function KuaCompass({ kua, directions, size = 280 }: { kua: number; directions: Direction[]; size?: number }) {
  const c = size / 2;
  const R = size / 2 - 4;
  const r = R * 0.38;
  const typeOf = (d: Direction) => directions.indexOf(d);
  const polar = (deg: number, rad: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [c + rad * Math.cos(a), c + rad * Math.sin(a)];
  };
  return (
    <Svg width={size} height={size} accessibilityLabel="Компас Гуа">
      {DIRECTIONS.map((d, i) => {
        const t = typeOf(d);
        const good = KUA_DIRECTION_TYPES[t].good;
        const from = i * 45 - 22.5;
        const to = i * 45 + 22.5;
        const [x1, y1] = polar(from, R);
        const [x2, y2] = polar(to, R);
        const [x3, y3] = polar(to, r);
        const [x4, y4] = polar(from, r);
        const fill = good ? `rgba(127,203,164,${0.5 - t * 0.06})` : `rgba(226,118,143,${0.1 + (t - 4) * 0.06})`;
        const [tx, ty] = polar(i * 45, (R + r) / 2);
        return (
          <G key={d}>
            <Path d={`M${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2} L${x3},${y3} A${r},${r} 0 0 0 ${x4},${y4} Z`} fill={fill} stroke={C.bg} strokeWidth={2} />
            <SvgText x={tx} y={ty - 4} fill={C.text} fontSize={15} fontWeight="700" textAnchor="middle">
              {d}
            </SvgText>
            <SvgText x={tx} y={ty + 12} fill={good ? '#BFEBD3' : '#F3B7C5'} fontSize={9.5} textAnchor="middle">
              {KUA_DIRECTION_TYPES[t].name}
            </SvgText>
          </G>
        );
      })}
      <Circle cx={c} cy={c} r={r - 4} fill={C.bg} stroke={C.borderStrong} />
      <SvgText x={c} y={c + 4} fill={C.muted} fontSize={11} textAnchor="middle">Гуа</SvgText>
      <SvgText x={c} y={c - 10} fill={C.goldLight} fontSize={30} fontWeight="600" textAnchor="middle">
        {kua}
      </SvgText>
    </Svg>
  );
}
