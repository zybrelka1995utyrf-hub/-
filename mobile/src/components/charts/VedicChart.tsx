import Svg, { Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { C } from '@/theme';

/** Центры домов северо-индийской карты (доли стороны) и направление укладки подписей */
const HOUSES: { x: number; y: number; nx: number; ny: number; dir: 'grid' | 'row' | 'col' }[] = [
  { x: 0.5, y: 0.25, nx: 0.5, ny: 0.43, dir: 'grid' },
  { x: 0.25, y: 0.085, nx: 0.25, ny: 0.205, dir: 'row' },
  { x: 0.075, y: 0.25, nx: 0.2, ny: 0.25, dir: 'col' },
  { x: 0.25, y: 0.5, nx: 0.43, ny: 0.5, dir: 'grid' },
  { x: 0.075, y: 0.75, nx: 0.2, ny: 0.75, dir: 'col' },
  { x: 0.25, y: 0.915, nx: 0.25, ny: 0.795, dir: 'row' },
  { x: 0.5, y: 0.75, nx: 0.5, ny: 0.57, dir: 'grid' },
  { x: 0.75, y: 0.915, nx: 0.75, ny: 0.795, dir: 'row' },
  { x: 0.925, y: 0.75, nx: 0.8, ny: 0.75, dir: 'col' },
  { x: 0.75, y: 0.5, nx: 0.57, ny: 0.5, dir: 'grid' },
  { x: 0.925, y: 0.25, nx: 0.8, ny: 0.25, dir: 'col' },
  { x: 0.75, y: 0.085, nx: 0.75, ny: 0.205, dir: 'row' },
];

export interface ChartItem {
  label: string;
  color?: string;
}

/**
 * Северо-индийская карта: дома зафиксированы, 1-й дом сверху.
 * firstSign — знак (0..11) первого дома; items[i] — подписи в доме i+1.
 */
export function VedicChart({ size, firstSign, items, title }: { size: number; firstSign: number; items: ChartItem[][]; title?: string }) {
  const S = size;
  const fs = Math.max(10, S * 0.036);
  return (
    <Svg width={S} height={S}>
      <Rect x={1} y={1} width={S - 2} height={S - 2} fill="rgba(20,16,44,0.6)" stroke={C.borderStrong} strokeWidth={1.5} />
      <Line x1={0} y1={0} x2={S} y2={S} stroke={C.borderStrong} strokeWidth={1} />
      <Line x1={S} y1={0} x2={0} y2={S} stroke={C.borderStrong} strokeWidth={1} />
      <Polygon points={`${S / 2},1 ${S - 1},${S / 2} ${S / 2},${S - 1} 1,${S / 2}`} fill="none" stroke={C.borderStrong} strokeWidth={1} />
      <Polygon points={`${S / 2},${S * 0.02} ${S * 0.73},${S / 4} ${S / 2},${S * 0.48} ${S * 0.27},${S / 4}`} fill={C.goldSoft} />
      {HOUSES.map((h, i) => {
        const its = items[i] ?? [];
        const lh = fs * 1.15;
        const perRow = h.dir === 'col' ? 1 : h.dir === 'row' && its.length > 2 ? 3 : 2;
        const rows = Math.ceil(its.length / perRow);
        const cw = h.dir === 'row' && its.length > 2 ? fs * 2.1 : fs * 2.6;
        return [
          <SvgText key={`n${i}`} x={h.nx * S} y={h.ny * S + fs * 0.35} fill={C.faint} fontSize={fs * 0.85} textAnchor="middle">
            {((firstSign + i) % 12) + 1}
          </SvgText>,
          ...its.map((it, k) => {
            const row = Math.floor(k / perRow);
            const inRow = Math.min(perRow, its.length - row * perRow);
            const col = k % perRow;
            const x = h.x * S + (col - (inRow - 1) / 2) * cw;
            const y = h.y * S + (row - (rows - 1) / 2) * lh + fs * 0.35;
            return (
              <SvgText key={`p${i}-${k}`} x={x} y={y} fill={it.color ?? C.text} fontSize={fs} fontWeight="700" textAnchor="middle">
                {it.label}
              </SvgText>
            );
          }),
        ];
      })}
      {title && (
        <SvgText x={S / 2} y={S / 2 + fs * 0.35} fill={C.gold} fontSize={fs * 0.9} textAnchor="middle" opacity={0.8}>
          {title}
        </SvgText>
      )}
    </Svg>
  );
}
