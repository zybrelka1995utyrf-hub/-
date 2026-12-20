import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { C } from '@/theme';

export function Radar({ data, size = 300 }: { data: { label: string; score: number }[]; size?: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2 - 50;
  const n = data.length;
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const rings = [0.25, 0.5, 0.75, 1];
  const poly = data.map((d, i) => pt(i, (R * d.score) / 100).join(',')).join(' ');
  return (
    <Svg width={size} height={size} accessibilityLabel="Радар качеств">
      {rings.map((k) => (
        <Polygon
          key={k}
          points={data.map((_, i) => pt(i, R * k).join(',')).join(' ')}
          fill="none"
          stroke={C.border}
          strokeWidth={1}
        />
      ))}
      {data.map((_, i) => {
        const [x, y] = pt(i, R);
        return <Line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke={C.border} strokeWidth={1} />;
      })}
      <Polygon points={poly} fill="rgba(217,182,93,0.22)" stroke={C.gold} strokeWidth={2} />
      {data.map((d, i) => {
        const [x, y] = pt(i, (R * d.score) / 100);
        return <Circle key={i} cx={x} cy={y} r={3.5} fill={C.goldLight} />;
      })}
      {data.map((d, i) => {
        const [px, y] = pt(i, R + 16);
        const anchor = Math.abs(px - cx) < 8 ? 'middle' : px > cx ? 'start' : 'end';
        const w = d.label.length * 7.2; // приблизительная ширина подписи
        const x = anchor === 'start' ? Math.min(px, size - w - 2) : anchor === 'end' ? Math.max(px, w + 2) : px;
        const dx = 0;
        return (
          <G key={d.label}>
            <SvgText x={x + dx} y={y - 2} fill={C.text} fontSize={12.5} fontWeight="600" textAnchor={anchor}>
              {d.label}
            </SvgText>
            <SvgText x={x + dx} y={y + 13} fill={C.gold} fontSize={12} fontWeight="700" textAnchor={anchor}>
              {d.score}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}
