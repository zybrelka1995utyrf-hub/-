import Svg, { G, Path, Rect } from 'react-native-svg';
import type { PalmAnswers } from '@/lib/ai/demo';
import { C } from '@/theme';

const W = 120;
const H = 170;

/** Схема ладони (правая рука, вид на ладонь). Подсвечивает вариант ответа анкеты. */
export function PalmDiagram({ q, value, size = 84, active }: { q: keyof PalmAnswers; value: string; size?: number; active?: boolean }) {
  const long = q === 'shape' && (value === 'fire' || value === 'water');
  const longFingers = q === 'shape' && (value === 'air' || value === 'water');
  const palmH = long ? 92 : 72;
  const fl = q === 'shape' ? (longFingers ? 50 : 32) : 42;
  const x0 = 26;
  const x1 = 96;
  const bottom = H - 6;
  const top = bottom - palmH;
  const stroke = active ? C.goldLight : C.muted;
  const line = active ? C.gold : '#CDBEFF';
  const fingers = [
    { x: x0 + 1, w: 15, l: fl * 0.9 },
    { x: x0 + 18, w: 15, l: fl },
    { x: x0 + 35, w: 15, l: fl * 0.93 },
    { x: x0 + 52, w: 14, l: fl * 0.72 },
  ];

  const lines: { d: string; dash?: string; op?: number }[] = [];
  const L = (d: string, dash?: string, op?: number) => lines.push({ d, dash, op });
  const lifeStart = `M ${x0 + 16} ${top + 14}`;
  if (q === 'life') {
    if (value === 'long') L(`${lifeStart} Q ${x0 + 2} ${top + 50} ${x0 + 22} ${bottom - 4}`);
    if (value === 'short') L(`${lifeStart} Q ${x0 + 6} ${top + 30} ${x0 + 9} ${top + 44}`);
    if (value === 'broken') {
      L(`${lifeStart} Q ${x0 + 6} ${top + 26} ${x0 + 7} ${top + 38}`);
      L(`M ${x0 + 9} ${top + 48} Q ${x0 + 10} ${top + 66} ${x0 + 22} ${bottom - 4}`);
    }
    if (value === 'double') {
      L(`${lifeStart} Q ${x0 + 2} ${top + 50} ${x0 + 22} ${bottom - 4}`);
      L(`M ${x0 + 13} ${top + 24} Q ${x0 - 2} ${top + 52} ${x0 + 15} ${bottom - 8}`, undefined, 0.7);
    }
  }
  if (q === 'head') {
    const s = `M ${x0 + 16} ${top + 16}`;
    if (value === 'straight') L(`${s} L ${x1 - 6} ${top + 24}`);
    if (value === 'curved') L(`${s} Q ${x0 + 45} ${top + 22} ${x1 - 14} ${top + 52}`);
    if (value === 'short') L(`${s} L ${x0 + 42} ${top + 20}`);
    if (value === 'forked') {
      L(`${s} L ${x1 - 22} ${top + 24}`);
      L(`M ${x1 - 22} ${top + 24} L ${x1 - 6} ${top + 20}`);
      L(`M ${x1 - 22} ${top + 24} L ${x1 - 8} ${top + 34}`);
    }
  }
  if (q === 'heart') {
    const s = `M ${x1 - 2} ${top + 10}`;
    if (value === 'index') L(`${s} Q ${x0 + 40} ${top + 12} ${x0 + 10} ${top + 1}`);
    if (value === 'middle') L(`${s} Q ${x0 + 50} ${top + 12} ${x0 + 28} ${top + 4}`);
    if (value === 'straight') L(`${s} L ${x0 + 6} ${top + 12}`);
    if (value === 'short') L(`${s} L ${x0 + 52} ${top + 10}`);
  }
  if (q === 'fate') {
    const fx = x0 + 37;
    if (value === 'clear') L(`M ${fx} ${bottom - 4} L ${fx + 1} ${top + 4}`);
    if (value === 'faint') L(`M ${fx} ${bottom - 4} L ${fx + 1} ${top + 4}`, '3 4', 0.55);
    if (value === 'broken') {
      L(`M ${fx} ${bottom - 4} L ${fx} ${top + 50}`);
      L(`M ${fx + 4} ${top + 42} L ${fx + 5} ${top + 4}`);
    }
    if (value === 'none') L(`M ${fx} ${bottom - 4} L ${fx + 1} ${top + 4}`, '1 6', 0.25);
  }

  return (
    <Svg width={size} height={(size * H) / W} viewBox={`0 0 ${W} ${H}`}>
      <G fill="rgba(217,182,93,0.07)" stroke={stroke} strokeWidth={1.6}>
        {fingers.map((f, i) => (
          <Rect key={i} x={f.x} y={top - f.l + 6} width={f.w} height={f.l + 2} rx={7} />
        ))}
        <Rect x={x0 - 13} y={top + 14} width={15} height={42} rx={7.5} transform={`rotate(-28 ${x0} ${top + 52})`} />
        <Rect x={x0} y={top} width={x1 - x0} height={palmH} rx={16} />
      </G>
      {lines.map((l, i) => (
        <Path key={i} d={l.d} stroke={line} strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray={l.dash} opacity={l.op ?? 1} />
      ))}
    </Svg>
  );
}
