import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import type { Reading } from '@/engine/synthesis';
import type { SynAspect } from '@/engine/compat';
import type { PairDay } from '@/engine/compat/forecast';
import type { YMD } from '@/engine/forecast';
import { SIGNS } from '@/engine/data/signs';
import { PLANETS } from '@/engine/data/planets';
import { norm360 } from '@/engine/util';
import { C, ELEMENT_COLORS } from '@/theme';
import { WEEKDAYS, heatColor, sameDay } from '@/components/forecast/common';
import { weekday } from '@/engine/forecast';

const ASPECT_COLOR: Record<string, string> = {
  conjunction: C.gold,
  trine: '#7FCBA4',
  sextile: '#93C1E8',
  square: '#E2768F',
  opposition: '#E8785A',
};
export const PERSON_COLORS = ['#F2DC9E', '#B9A6FF'] as const;
const POINTS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const;

/** Двойное колесо: внутри — планеты первого человека, снаружи — второго, линии — аспекты синастрии */
export function SynastryWheel({ a, b, aspects, size = 320 }: { a: Reading; b: Reading; aspects: SynAspect[]; size?: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const R1 = size / 2 - 2;
  const R2 = R1 - 26;
  const Rb = R2 - 18;
  const Ra = R2 - 52;
  const Rl = Ra - 16;
  const base = a.astro.asc ?? 0;
  const ang = (lon: number) => ((180 + lon - base) * Math.PI) / 180;
  const xy = (lon: number, r: number) => [cx + r * Math.cos(ang(lon)), cy - r * Math.sin(ang(lon))];
  const arc = (from: number, to: number, ro: number, ri: number) => {
    const [x1, y1] = xy(from, ro);
    const [x2, y2] = xy(to, ro);
    const [x3, y3] = xy(to, ri);
    const [x4, y4] = xy(from, ri);
    return `M${x1},${y1} A${ro},${ro} 0 0 0 ${x2},${y2} L${x3},${y3} A${ri},${ri} 0 0 1 ${x4},${y4} Z`;
  };
  const lonOf = (r: Reading, k: string) => (k === 'asc' ? r.astro.asc : r.astro.planets.find((p) => p.key === k)?.lon ?? null);
  const spread = (r: Reading) => {
    const items = POINTS.map((k) => ({ k, lon: lonOf(r, k)!, disp: lonOf(r, k)! })).sort((x, y) => x.lon - y.lon);
    for (let it = 0; it < 20; it++) {
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        const q = items[(i + 1) % items.length];
        const d = norm360(q.disp - p.disp);
        if (d < 9) {
          p.disp = norm360(p.disp - (9 - d) / 2);
          q.disp = norm360(q.disp + (9 - d) / 2);
        }
      }
    }
    return items;
  };
  const pa = spread(a);
  const pb = spread(b);
  return (
    <Svg width={size} height={size}>
      {SIGNS.map((s, i) => (
        <G key={s.name}>
          <Path d={arc(i * 30, i * 30 + 30, R1, R2)} fill={`${ELEMENT_COLORS[s.element]}22`} stroke={C.border} strokeWidth={1} />
          {(() => {
            const [x, y] = xy(i * 30 + 15, (R1 + R2) / 2);
            return (
              <SvgText x={x} y={y + 5} fontSize={14} fill={ELEMENT_COLORS[s.element]} textAnchor="middle">
                {s.glyph}
              </SvgText>
            );
          })()}
        </G>
      ))}
      <Circle cx={cx} cy={cy} r={Ra + 10} stroke={C.border} fill="none" />
      <Circle cx={cx} cy={cy} r={Rl} stroke={C.border} fill="rgba(10,9,24,0.5)" />
      {aspects
        .filter((s) => s.a !== 'asc' && s.b !== 'asc' && s.type !== 'conjunction')
        .map((s, i) => {
          const [x1, y1] = xy(lonOf(a, s.a)!, Rl);
          const [x2, y2] = xy(lonOf(b, s.b)!, Rl);
          return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ASPECT_COLOR[s.type]} strokeWidth={Math.max(0.7, 2 - s.orb / 4)} opacity={0.75} strokeDasharray={s.type === 'square' || s.type === 'opposition' ? '4 3' : undefined} />;
        })}
      {[
        { items: pb, r: Rb, color: PERSON_COLORS[1], src: b },
        { items: pa, r: Ra, color: PERSON_COLORS[0], src: a },
      ].map(({ items, r, color, src }, gi) =>
        items.map((p) => {
          const [x, y] = xy(p.disp, r);
          const [tx, ty] = xy(lonOf(src, p.k)!, gi === 0 ? R2 : Ra + 10);
          const [tx2, ty2] = xy(lonOf(src, p.k)!, gi === 0 ? R2 - 6 : Ra + 4);
          return (
            <G key={`${gi}-${p.k}`}>
              <Line x1={tx} y1={ty} x2={tx2} y2={ty2} stroke={color} strokeWidth={1.4} />
              <SvgText x={x} y={y + 5} fontSize={14} fill={color} textAnchor="middle">
                {PLANETS[p.k].glyph}
              </SvgText>
            </G>
          );
        }),
      )}
    </Svg>
  );
}

/** Календарь пары: цвет — общий индекс дня */
export function PairCalendar({ days, today, selected, onDay, width }: { days: PairDay[]; today: YMD; selected?: YMD | null; onDay: (d: PairDay) => void; width: number }) {
  const cell = Math.floor((width - 6 * 4) / 7);
  const offset = weekday(days[0].date);
  const min = Math.min(...days.map((d) => d.index));
  const max = Math.max(...days.map((d) => d.index));
  const cells: (PairDay | null)[] = [...Array(offset).fill(null), ...days];
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {WEEKDAYS.map((w) => (
          <Text key={w} style={{ width: cell, textAlign: 'center', color: C.faint, fontSize: 11 }}>
            {w}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {cells.map((d, i) =>
          d ? (
            <Pressable
              key={i}
              onPress={() => onDay(d)}
              accessibilityRole="button"
              accessibilityLabel={`${d.date.d} число: индекс пары ${d.index}`}
              style={{
                width: cell,
                height: cell,
                borderRadius: 10,
                backgroundColor: heatColor(d.index, min, max),
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: selected && sameDay(selected, d.date) ? 2 : sameDay(today, d.date) ? 1.5 : 0,
                borderColor: selected && sameDay(selected, d.date) ? C.text : C.goldLight,
              }}
            >
              <Text style={{ color: '#120F26', fontWeight: '700', fontSize: 14 }}>{d.date.d}</Text>
              <Text style={{ color: '#120F26', fontSize: 10, opacity: 0.75 }}>{d.index}</Text>
            </Pressable>
          ) : (
            <View key={i} style={{ width: cell, height: cell }} />
          ),
        )}
      </View>
    </View>
  );
}

/** Полоса баллов куты */
export function KootaBar({ name, score, max }: { name: string; score: number; max: number }) {
  const t = score / max;
  const color = t >= 0.75 ? C.ok : t >= 0.4 ? C.gold : C.danger;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text style={{ color: C.text, width: 104, fontSize: 14 }}>{name}</Text>
      <View style={{ flex: 1, flexDirection: 'row', gap: 3 }}>
        {Array.from({ length: max * 2 }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 8, borderRadius: 2, backgroundColor: i < score * 2 ? color : 'rgba(255,255,255,0.08)' }} />
        ))}
      </View>
      <Text style={{ color: C.text, width: 44, textAlign: 'right', fontSize: 13 }}>
        {String(score).replace('.', ',')}/{max}
      </Text>
    </View>
  );
}
