import Svg, { Circle, G, Line, Text as SvgText } from 'react-native-svg';
import { PATHS, SEPHIROT } from '@/engine/data/kabbalah';
import { C } from '@/theme';

export function TreeOfLife({
  nameSephirah,
  birthSephirah,
  pathIndex,
  width = 260,
}: {
  nameSephirah: number;
  birthSephirah: number;
  pathIndex: number;
  width?: number;
}) {
  const h = width * 1.45;
  const X = (x: number) => 26 + ((width - 52) * x) / 100;
  const Y = (y: number) => 24 + ((h - 48) * y) / 100;
  return (
    <Svg width={width} height={h} accessibilityLabel="Древо Сефирот">
      {PATHS.map((p, i) => {
        const a = SEPHIROT[p.from - 1];
        const b = SEPHIROT[p.to - 1];
        const active = i === pathIndex;
        return (
          <Line
            key={p.letter}
            x1={X(a.x)} y1={Y(a.y)} x2={X(b.x)} y2={Y(b.y)}
            stroke={active ? C.violet : C.border}
            strokeWidth={active ? 4 : 1.5}
          />
        );
      })}
      {SEPHIROT.map((s, i) => {
        const isName = i === nameSephirah;
        const isBirth = i === birthSephirah;
        const color = isName ? C.gold : isBirth ? C.violet : C.borderStrong;
        return (
          <G key={s.name}>
            <Circle cx={X(s.x)} cy={Y(s.y)} r={18} fill={isName || isBirth ? 'rgba(20,16,45,0.95)' : C.bg} stroke={color} strokeWidth={isName || isBirth ? 2.5 : 1.2} />
            <SvgText x={X(s.x)} y={Y(s.y) + 5} fill={isName ? C.goldLight : isBirth ? '#CDBEFF' : C.muted} fontSize={13} fontWeight="600" textAnchor="middle">
              {i + 1}
            </SvgText>
            <SvgText x={X(s.x)} y={Y(s.y) + 31} fill={C.muted} fontSize={10} textAnchor="middle">
              {s.name}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}
