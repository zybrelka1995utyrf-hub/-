// Найденные линии ладони: поверх фото или (если фото не сохранено) на схеме ладони.
import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import Svg, { Polyline, Rect } from 'react-native-svg';
import { LINE_COLORS, LINE_NAMES, type LineKey, type PalmTrace } from '@/engine/palmVision';
import { PALM_QUESTIONS, type PalmAnswers } from '@/engine/palm';
import { C, R } from '@/theme';

const H = 1000;

function optionLabel(k: LineKey, answers?: Partial<PalmAnswers>): string | undefined {
  const v = answers?.[k];
  return PALM_QUESTIONS.find((q) => q.key === k)?.options.find((o) => o.value === v)?.label;
}

/** Линии поверх фото (uri) или на схеме ладони без фото */
export function PalmLines({ trace, uri, answers, legend = true }: { trace: PalmTrace; uri?: string; answers?: Partial<PalmAnswers>; legend?: boolean }) {
  const W = H * trace.aspect;
  const p = trace.palm;
  // Без фото показываем только ладонь с полями
  const pad = 0.06;
  const vb = uri
    ? { x: 0, y: 0, w: W, h: H }
    : {
        x: Math.max(0, p.x0 - pad) * W,
        y: Math.max(0, p.y0 - pad * 1.6) * H,
        w: (Math.min(1, p.x1 + pad) - Math.max(0, p.x0 - pad)) * W,
        h: (Math.min(1, p.y1 + pad) - Math.max(0, p.y0 - pad * 1.6)) * H,
      };
  const stroke = Math.max(6, vb.w / 90);
  const found = new Set(trace.lines.map((l) => l.key));
  const missing = (['life', 'head', 'heart', 'fate'] as LineKey[]).filter((k) => !found.has(k));
  return (
    <View style={{ gap: 10 }}>
      <View style={{ width: '100%', aspectRatio: vb.w / vb.h, borderRadius: R.input, overflow: 'hidden', backgroundColor: C.bg2 }}>
        {uri && <Image source={{ uri }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} contentFit="fill" />}
        <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} preserveAspectRatio="none">
          {!uri && (
            <Rect
              x={p.x0 * W}
              y={p.y0 * H}
              width={(p.x1 - p.x0) * W}
              height={(p.y1 - p.y0) * H}
              rx={(p.x1 - p.x0) * W * 0.18}
              fill="rgba(217,182,93,0.08)"
              stroke={C.border}
              strokeWidth={stroke / 2}
            />
          )}
          {trace.lines.map((l) =>
            l.segments.map((s, i) => {
              const pts = s.map(([x, y]) => `${(x * W).toFixed(1)},${(y * H).toFixed(1)}`).join(' ');
              return [
                <Polyline key={`${l.key}${i}o`} points={pts} fill="none" stroke="rgba(10,9,24,0.55)" strokeWidth={stroke * 1.9} strokeLinecap="round" strokeLinejoin="round" />,
                <Polyline key={`${l.key}${i}`} points={pts} fill="none" stroke={LINE_COLORS[l.key]} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />,
              ];
            }),
          )}
        </Svg>
      </View>
      {legend && (
        <View style={{ gap: 6 }}>
          {trace.lines.map((l) => (
            <View key={l.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 18, height: 5, borderRadius: 3, backgroundColor: LINE_COLORS[l.key] }} />
              <Text style={{ color: C.text, fontSize: 14, fontWeight: '600' }}>{LINE_NAMES[l.key]}</Text>
              {optionLabel(l.key, answers) && <Text style={{ color: C.muted, fontSize: 13, flexShrink: 1 }}>— {optionLabel(l.key, answers)?.toLowerCase()}</Text>}
            </View>
          ))}
          {missing.length > 0 && (
            <Text style={{ color: C.muted, fontSize: 12 }}>
              Не видно на фото: {missing.map((k) => LINE_NAMES[k].replace('Линия ', '').toLowerCase()).join(', ')}
              {missing.includes('fate') ? ' (линии судьбы у многих нет — это тоже вариант)' : ''}.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}
