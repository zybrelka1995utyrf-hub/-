import Svg, { G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import type { HDResult } from '@/engine/humandesign';
import { CENTER_GATES, CHANNELS, type CenterKey } from '@/engine/data/humandesign';
import { C } from '@/theme';

const POS: Record<CenterKey, [number, number]> = {
  head: [150, 38], ajna: [150, 100], throat: [150, 168], g: [150, 246], heart: [210, 268],
  spleen: [50, 318], sacral: [150, 336], solar: [250, 318], root: [150, 408],
};

const CENTER_COLOR: Record<CenterKey, string> = {
  head: '#F2DC9E', ajna: '#7FCBA4', throat: '#C49A5C', g: '#F2DC9E', heart: '#E2768F',
  spleen: '#C49A5C', sacral: '#E8785A', solar: '#C49A5C', root: '#C49A5C',
};

const gateCenter = (g: number) =>
  (Object.keys(CENTER_GATES) as CenterKey[]).find((c) => CENTER_GATES[c].includes(g))!;

function Shape({ k, defined }: { k: CenterKey; defined: boolean }) {
  const [x, y] = POS[k];
  const fill = defined ? CENTER_COLOR[k] : 'rgba(10,9,24,0.9)';
  const stroke = defined ? CENTER_COLOR[k] : C.borderStrong;
  const s = 24;
  if (k === 'head') return <Polygon points={`${x},${y - s} ${x - s},${y + s * 0.7} ${x + s},${y + s * 0.7}`} fill={fill} stroke={stroke} strokeWidth={1.5} />;
  if (k === 'ajna') return <Polygon points={`${x - s},${y - s * 0.7} ${x + s},${y - s * 0.7} ${x},${y + s}`} fill={fill} stroke={stroke} strokeWidth={1.5} />;
  if (k === 'g') return <Polygon points={`${x},${y - s} ${x + s},${y} ${x},${y + s} ${x - s},${y}`} fill={fill} stroke={stroke} strokeWidth={1.5} />;
  if (k === 'heart') return <Polygon points={`${x},${y - 14} ${x + 16},${y + 12} ${x - 16},${y + 12}`} fill={fill} stroke={stroke} strokeWidth={1.5} />;
  if (k === 'spleen') return <Polygon points={`${x - s},${y - s} ${x + s},${y} ${x - s},${y + s}`} fill={fill} stroke={stroke} strokeWidth={1.5} />;
  if (k === 'solar') return <Polygon points={`${x + s},${y - s} ${x - s},${y} ${x + s},${y + s}`} fill={fill} stroke={stroke} strokeWidth={1.5} />;
  return <Rect x={x - s} y={y - s * 0.85} width={s * 2} height={s * 1.7} rx={4} fill={fill} stroke={stroke} strokeWidth={1.5} />;
}

export function Bodygraph({ hd, width = 300 }: { hd: HDResult; width?: number }) {
  const scale = width / 300;
  const active = new Set(hd.channels.map((c) => c.gates.join('-')));
  // Группируем каналы по паре центров, чтобы развести параллельные линии
  const groups: Record<string, typeof CHANNELS> = {};
  CHANNELS.forEach((ch) => {
    const a = gateCenter(ch.gates[0]);
    const b = gateCenter(ch.gates[1]);
    const key = [a, b].sort().join('|');
    (groups[key] ??= []).push(ch);
  });
  return (
    <Svg width={width} height={450 * scale} viewBox="0 0 300 450" accessibilityLabel="Бодиграф">
      {Object.entries(groups).map(([key, list]) => {
        const [a, b] = key.split('|') as [CenterKey, CenterKey];
        const [x1, y1] = POS[a];
        const [x2, y2] = POS[b];
        const len = Math.hypot(x2 - x1, y2 - y1);
        const nx = -(y2 - y1) / len;
        const ny = (x2 - x1) / len;
        return list.map((ch, i) => {
          const off = (i - (list.length - 1) / 2) * 7;
          const on = active.has(ch.gates.join('-'));
          return (
            <Line
              key={ch.gates.join('-')}
              x1={x1 + nx * off} y1={y1 + ny * off} x2={x2 + nx * off} y2={y2 + ny * off}
              stroke={on ? C.gold : 'rgba(255,255,255,0.08)'}
              strokeWidth={on ? 4 : 3}
              strokeLinecap="round"
            />
          );
        });
      })}
      {(Object.keys(POS) as CenterKey[]).map((k) => (
        <G key={k}>
          <Shape k={k} defined={hd.defined.includes(k)} />
        </G>
      ))}
      <SvgText x={150} y={444} fill={C.faint} fontSize={10} textAnchor="middle">
        закрашены определённые центры, золотом — активные каналы
      </SvgText>
    </Svg>
  );
}
