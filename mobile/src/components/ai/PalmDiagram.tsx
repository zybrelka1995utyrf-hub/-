import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';
import type { PalmKey } from '@/engine/palm';
import { C } from '@/theme';

const W = 120;
const H = 170;

/** Схема ладони (правая рука, вид на ладонь). Подсвечивает вариант ответа анкеты. */
export function PalmDiagram({ q, value, size = 84, active }: { q: PalmKey; value: string; size?: number; active?: boolean }) {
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

  // Новые вопросы: основные линии бледно — для ориентира
  const lifeD = `${lifeStart} Q ${x0 + 2} ${top + 50} ${x0 + 22} ${bottom - 4}`;
  const headD = `M ${x0 + 16} ${top + 16} L ${x1 - 6} ${top + 24}`;
  const heartD = `M ${x1 - 2} ${top + 10} Q ${x0 + 40} ${top + 12} ${x0 + 10} ${top + 1}`;
  const faint = 0.28;
  const mounts: { cx: number; cy: number; rx: number; ry: number; op: number }[] = [];
  if (q === 'start') {
    const dash = value === 'unsure' ? '3 4' : undefined;
    const op = value === 'unsure' ? 0.45 : 1;
    L(lifeD, dash, op);
    if (value === 'joined') L(`${lifeStart} Q ${x0 + 12} ${top + 22} ${x0 + 24} ${top + 22} L ${x1 - 6} ${top + 28}`, dash, op);
    if (value === 'touch') L(`${lifeStart} L ${x1 - 6} ${top + 24}`, dash, op);
    if (value === 'separate') L(`M ${x0 + 21} ${top + 6} L ${x1 - 6} ${top + 18}`, dash, op);
    if (value === 'unsure') L(`M ${x0 + 18} ${top + 12} L ${x1 - 6} ${top + 22}`, dash, op);
    L(heartD, undefined, faint);
  }
  if (q === 'sun' || q === 'mercury' || q === 'mount') {
    L(lifeD, undefined, faint);
    L(headD, undefined, faint);
    L(heartD, undefined, faint);
  }
  if (q === 'sun') {
    const sx = x0 + 43;
    if (value === 'clear') L(`M ${sx} ${top + 62} L ${sx} ${top + 3}`);
    if (value === 'faint') L(`M ${sx} ${top + 22} L ${sx} ${top + 3}`);
    if (value === 'several') {
      L(`M ${sx - 4} ${top + 20} L ${sx - 4} ${top + 5}`);
      L(`M ${sx} ${top + 24} L ${sx} ${top + 3}`);
      L(`M ${sx + 4} ${top + 18} L ${sx + 4} ${top + 6}`);
    }
    if (value === 'none') L(`M ${sx} ${top + 62} L ${sx} ${top + 3}`, '1 6', 0.25);
  }
  if (q === 'mercury') {
    const m = `M ${x0 + 24} ${bottom - 8} L ${x0 + 60} ${top + 5}`;
    if (value === 'clear') L(m);
    if (value === 'broken') {
      L(`M ${x0 + 24} ${bottom - 8} L ${x0 + 34} ${bottom - 30}`);
      L(`M ${x0 + 37} ${bottom - 37} L ${x0 + 47} ${top + 32}`);
      L(`M ${x0 + 50} ${top + 25} L ${x0 + 60} ${top + 5}`);
    }
    if (value === 'faint') L(m, '3 4', 0.55);
    if (value === 'none') L(m, '1 6', 0.25);
  }
  if (q === 'mount') {
    const pos: Record<string, { cx: number; cy: number; rx: number; ry: number }> = {
      jupiter: { cx: x0 + 9, cy: top + 9, rx: 8, ry: 7 },
      saturn: { cx: x0 + 25, cy: top + 8, rx: 8, ry: 7 },
      apollo: { cx: x0 + 42, cy: top + 8, rx: 8, ry: 7 },
      mercury: { cx: x0 + 59, cy: top + 9, rx: 8, ry: 7 },
      venus: { cx: x0 + 13, cy: bottom - 22, rx: 11, ry: 17 },
      moon: { cx: x1 - 13, cy: bottom - 20, rx: 10, ry: 15 },
      mars: { cx: x1 - 10, cy: top + 38, rx: 8, ry: 9 },
    };
    if (value === 'even') for (const k of Object.keys(pos)) mounts.push({ ...pos[k], op: 0.3 });
    else if (pos[value]) mounts.push({ ...pos[value], op: 0.55 });
  }
  if (q === 'other') {
    if (value === 'same') {
      L(lifeD);
      L(headD);
      L(heartD);
    }
    if (value === 'weaker') {
      L(lifeD, '4 4', 0.6);
      L(headD, '4 4', 0.6);
      L(heartD, '4 4', 0.6);
    }
    if (value === 'stronger') {
      L(lifeD);
      L(headD);
      L(heartD);
      L(`M ${x0 + 37} ${bottom - 4} L ${x0 + 38} ${top + 4}`);
      L(`M ${x0 + 43} ${top + 30} L ${x0 + 43} ${top + 3}`, undefined, 0.8);
      L(`M ${x0 + 24} ${bottom - 8} L ${x0 + 60} ${top + 5}`, undefined, 0.7);
    }
    if (value === 'different') {
      L(`${lifeStart} Q ${x0 + 6} ${top + 30} ${x0 + 9} ${top + 44}`);
      L(`M ${x0 + 16} ${top + 16} Q ${x0 + 45} ${top + 22} ${x1 - 14} ${top + 52}`);
      L(`M ${x1 - 2} ${top + 10} Q ${x0 + 50} ${top + 12} ${x0 + 28} ${top + 4}`);
    }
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
      {mounts.map((m, i) => (
        <Ellipse key={`m${i}`} cx={m.cx} cy={m.cy} rx={m.rx} ry={m.ry} fill={line} opacity={m.op} />
      ))}
      {lines.map((l, i) => (
        <Path key={i} d={l.d} stroke={line} strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray={l.dash} opacity={l.op ?? 1} />
      ))}
    </Svg>
  );
}
