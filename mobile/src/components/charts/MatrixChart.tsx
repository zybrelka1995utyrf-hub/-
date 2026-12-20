import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';
import type { MatrixResult } from '@/engine/matrix';
import { C } from '@/theme';

export function MatrixChart({ m, size = 300 }: { m: MatrixResult; size?: number }) {
  const c = size / 2;
  const r = size / 2 - 26;
  const d = r * Math.SQRT1_2;
  const P = {
    a: [c - r, c], b: [c, c - r], c: [c + r, c], d: [c, c + r],
    f: [c - d, c - d], g: [c + d, c - d], h: [c + d, c + d], i: [c - d, c + d],
    e: [c, c],
  } as const;
  const nodes: { k: keyof typeof P; v: number; big?: boolean; color: string }[] = [
    { k: 'a', v: m.a, big: true, color: '#B69CFF' },
    { k: 'b', v: m.b, big: true, color: '#B69CFF' },
    { k: 'c', v: m.c, big: true, color: '#E8785A' },
    { k: 'd', v: m.d, big: true, color: '#E8785A' },
    { k: 'f', v: m.f, color: C.muted },
    { k: 'g', v: m.g, color: C.muted },
    { k: 'h', v: m.h, color: C.muted },
    { k: 'i', v: m.i, color: C.muted },
    { k: 'e', v: m.e, big: true, color: C.gold },
  ];
  const pts = (ks: (keyof typeof P)[]) => ks.map((k) => P[k].join(',')).join(' ');
  return (
    <Svg width={size} height={size} accessibilityLabel="Матрица судьбы">
      <Polygon points={pts(['a', 'b', 'c', 'd'])} fill="none" stroke={C.borderStrong} />
      <Polygon points={pts(['f', 'g', 'h', 'i'])} fill="none" stroke={C.border} />
      <Line x1={P.a[0]} y1={P.a[1]} x2={P.c[0]} y2={P.c[1]} stroke={C.border} />
      <Line x1={P.b[0]} y1={P.b[1]} x2={P.d[0]} y2={P.d[1]} stroke={C.border} />
      <Line x1={P.f[0]} y1={P.f[1]} x2={P.h[0]} y2={P.h[1]} stroke={C.border} strokeDasharray="3 4" />
      <Line x1={P.g[0]} y1={P.g[1]} x2={P.i[0]} y2={P.i[1]} stroke={C.border} strokeDasharray="3 4" />
      {nodes.map((n) => {
        const [x, y] = P[n.k];
        const rad = n.big ? 20 : 15;
        return (
          <G key={n.k}>
            <Circle cx={x} cy={y} r={rad} fill={C.bg} stroke={n.color} strokeWidth={n.k === 'e' ? 2.5 : 1.6} />
            <SvgText x={x} y={y + (n.big ? 7 : 5)} fill={n.k === 'e' ? C.goldLight : C.text} fontSize={n.big ? 19 : 14} fontWeight="600" textAnchor="middle">
              {n.v}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}
