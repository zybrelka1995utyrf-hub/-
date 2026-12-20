import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import type { AstroResult } from '@/engine/astro';
import { SIGNS } from '@/engine/data/signs';
import { PLANETS } from '@/engine/data/planets';
import { ELEMENT_COLORS, C } from '@/theme';
import { norm360 } from '@/engine/util';

const ASPECT_COLOR: Record<string, string> = {
  conjunction: C.gold,
  trine: '#7FCBA4',
  sextile: '#93C1E8',
  square: '#E2768F',
  opposition: '#E8785A',
};

export function NatalWheel({ astro, size = 320 }: { astro: AstroResult; size?: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const R1 = size / 2 - 2;
  const R2 = R1 - 30;
  const Rp = R2 - 22;
  const Ra = R2 - 46;
  const base = astro.asc ?? 0;
  const ang = (lon: number) => ((180 + lon - base) * Math.PI) / 180;
  const xy = (lon: number, r: number) => [cx + r * Math.cos(ang(lon)), cy - r * Math.sin(ang(lon))];

  const arc = (from: number, to: number, ro: number, ri: number) => {
    const [x1, y1] = xy(from, ro);
    const [x2, y2] = xy(to, ro);
    const [x3, y3] = xy(to, ri);
    const [x4, y4] = xy(from, ri);
    return `M${x1},${y1} A${ro},${ro} 0 0 0 ${x2},${y2} L${x3},${y3} A${ri},${ri} 0 0 1 ${x4},${y4} Z`;
  };

  // Раздвигаем близкие планеты, чтобы значки не налезали
  const placed = [...astro.planets].sort((a, b) => a.lon - b.lon).map((p) => ({ ...p, disp: p.lon }));
  for (let iter = 0; iter < 30; iter++) {
    for (let i = 0; i < placed.length; i++) {
      const a = placed[i];
      const b = placed[(i + 1) % placed.length];
      let d = norm360(b.disp - a.disp);
      if (d < 9) {
        const push = (9 - d) / 2;
        a.disp = norm360(a.disp - push);
        b.disp = norm360(b.disp + push);
      }
    }
  }
  const lonOf = (k: string) =>
    k === 'asc' ? astro.asc! : k === 'mc' ? astro.mc! : astro.planets.find((p) => p.key === k)!.lon;

  return (
    <Svg width={size} height={size} accessibilityLabel="Натальная карта">
      <Circle cx={cx} cy={cy} r={R1} fill="rgba(10,9,24,0.55)" stroke={C.borderStrong} />
      {SIGNS.map((s, i) => (
        <G key={s.name}>
          <Path d={arc(i * 30, i * 30 + 30, R1, R2)} fill={ELEMENT_COLORS[s.element]} fillOpacity={0.12} stroke={C.border} />
          {(() => {
            const [x, y] = xy(i * 30 + 15, (R1 + R2) / 2);
            return (
              <SvgText x={x} y={y + 6} fill={ELEMENT_COLORS[s.element]} fontSize={17} textAnchor="middle">
                {s.glyph}
              </SvgText>
            );
          })()}
        </G>
      ))}
      <Circle cx={cx} cy={cy} r={R2} fill="none" stroke={C.borderStrong} />
      <Circle cx={cx} cy={cy} r={Ra} fill="none" stroke={C.border} />
      {astro.cusps?.map((c, i) => {
        const [x1, y1] = xy(c, Ra);
        const [x2, y2] = xy(c, R2);
        const angle = i === 0 || i === 3 || i === 6 || i === 9;
        const [tx, ty] = xy(c + norm360(astro.cusps![(i + 1) % 12] - c) / 2, Ra + 9);
        return (
          <G key={i}>
            <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={angle ? C.gold : C.border} strokeWidth={angle ? 1.6 : 1} />
            <SvgText x={tx} y={ty + 3} fill={C.faint} fontSize={8} textAnchor="middle">
              {i + 1}
            </SvgText>
          </G>
        );
      })}
      {astro.aspects
        .filter((a) => a.type !== 'conjunction')
        .slice(0, 24)
        .map((a, i) => {
          const [x1, y1] = xy(lonOf(a.a), Ra);
          const [x2, y2] = xy(lonOf(a.b), Ra);
          return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ASPECT_COLOR[a.type]} strokeOpacity={0.55} strokeWidth={1} />;
        })}
      {placed.map((p) => {
        const [x, y] = xy(p.disp, Rp);
        const [mx, my] = xy(p.lon, R2);
        const [mx2, my2] = xy(p.lon, R2 - 5);
        return (
          <G key={p.key}>
            <Line x1={mx} y1={my} x2={mx2} y2={my2} stroke={C.goldLight} strokeWidth={1.5} />
            <SvgText x={x} y={y + 5} fill={p.key === 'sun' || p.key === 'moon' ? C.goldLight : C.text} fontSize={15} textAnchor="middle">
              {PLANETS[p.key].glyph + '\uFE0E'}
            </SvgText>
          </G>
        );
      })}
      {astro.asc != null && (
        <SvgText x={cx - R1 + 4} y={cy - 4} fill={C.gold} fontSize={9} fontWeight="700">
          ASC
        </SvgText>
      )}
      {astro.mc != null &&
        (() => {
          const [x, y] = xy(astro.mc!, R2 - 8);
          return (
            <SvgText x={x} y={y} fill={C.gold} fontSize={9} fontWeight="700" textAnchor="middle">
              MC
            </SvgText>
          );
        })()}
    </Svg>
  );
}
