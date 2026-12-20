import { Text, View } from 'react-native';
import Svg, { Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { C } from '@/theme';
import { scoreColor } from './common';

export const BIO_COLORS = { physical: '#E8785A', emotional: '#9A7FF5', intellectual: '#93C1E8' } as const;

/** Линии биоритмов за период: значения −1..1 */
export function BioChart({
  width,
  series,
  marker,
}: {
  width: number;
  series: { key: keyof typeof BIO_COLORS; values: number[] }[];
  marker?: number;
}) {
  const h = 120;
  const pad = 6;
  const n = series[0]?.values.length ?? 0;
  const x = (i: number) => pad + (i * (width - 2 * pad)) / Math.max(1, n - 1);
  const y = (v: number) => h / 2 - v * (h / 2 - pad);
  return (
    <Svg width={width} height={h}>
      <Line x1={0} x2={width} y1={h / 2} y2={h / 2} stroke="rgba(255,255,255,0.15)" strokeDasharray="4 4" />
      {marker != null && <Line x1={x(marker)} x2={x(marker)} y1={0} y2={h} stroke={C.gold} strokeWidth={1} opacity={0.6} />}
      {series.map((s) => (
        <Path
          key={s.key}
          d={s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}
          stroke={BIO_COLORS[s.key]}
          strokeWidth={2}
          fill="none"
        />
      ))}
    </Svg>
  );
}

/** Столбики индекса (год по месяцам) */
export function ScoreColumns({ width, items, active, onPress }: { width: number; items: { label: string; value: number }[]; active?: number; onPress?: (i: number) => void }) {
  const h = 140;
  const top = 18;
  const bottom = 18;
  const bw = width / items.length;
  const min = 20;
  const max = 80;
  const hv = (v: number) => ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * (h - top - bottom);
  return (
    <View>
      <Svg width={width} height={h}>
        <Line x1={0} x2={width} y1={h - bottom - hv(50)} y2={h - bottom - hv(50)} stroke="rgba(255,255,255,0.15)" strokeDasharray="4 4" />
        {items.map((it, i) => {
          const bh = Math.max(4, hv(it.value));
          return (
            <Rect
              key={i}
              x={i * bw + bw * 0.18}
              y={h - bottom - bh}
              width={bw * 0.64}
              height={bh}
              rx={3}
              fill={scoreColor(it.value)}
              opacity={active == null || active === i ? 1 : 0.55}
              onPress={onPress ? () => onPress(i) : undefined}
            />
          );
        })}
        {items.map((it, i) => (
          <SvgText key={`v${i}`} x={i * bw + bw / 2} y={h - bottom - Math.max(4, hv(it.value)) - 4} fill={C.text} fontSize={10} textAnchor="middle">
            {it.value}
          </SvgText>
        ))}
        {items.map((it, i) => (
          <SvgText key={`l${i}`} x={i * bw + bw / 2} y={h - 4} fill={active === i ? C.gold : C.muted} fontSize={10} textAnchor="middle">
            {it.label}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}

export function Legend({ items }: { items: { color: string; label: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {items.map((i) => (
        <View key={i.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: i.color }} />
          <Text style={{ color: C.muted, fontSize: 12 }}>{i.label}</Text>
        </View>
      ))}
    </View>
  );
}
