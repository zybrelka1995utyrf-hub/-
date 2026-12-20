import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { YMD } from '@/engine/forecast';
import { C } from '@/theme';

export const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
export const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
export const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
export const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const WEEKDAYS_LONG = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];

export const ymdKey = (d: YMD) => `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
export const parseYmd = (s?: string): YMD | null => {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
};
export const sameDay = (a: YMD, b: YMD) => a.y === b.y && a.m === b.m && a.d === b.d;
export const fmtDay = (d: YMD) => `${d.d} ${MONTHS_GEN[d.m - 1]}`;
export const fmtDayShort = (d: YMD) => `${d.d} ${MONTHS_SHORT[d.m - 1]}`;
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Цвет оценки 0–100 */
export function scoreColor(v: number) {
  if (v >= 68) return C.ok;
  if (v >= 56) return '#B9D17A';
  if (v >= 45) return C.gold;
  if (v >= 34) return '#E8A16A';
  return C.danger;
}

/** Кольцо индекса дня */
export function ScoreRing({ value, size = 120, label }: { value: number; size?: number; label?: string }) {
  const sw = size * 0.08;
  const r = (size - sw) / 2;
  const len = 2 * Math.PI * r;
  const color = scoreColor(value);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`Индекс ${value} из 100`}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={sw} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={sw}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(len * value) / 100} ${len}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ color: C.text, fontSize: size * 0.3, fontWeight: '300' }}>{value}</Text>
      {label && <Text style={{ color: C.muted, fontSize: Math.max(10, size * 0.09), marginTop: -2 }}>{label}</Text>}
    </View>
  );
}

/** Горизонтальная шкала сферы */
export function SphereBar({ icon, label, value, labelWidth = 74 }: { icon: string; label: string; value: number; labelWidth?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text style={{ color: C.gold, width: 18, textAlign: 'center' }}>{icon}</Text>
      <Text style={{ color: C.text, width: labelWidth, fontSize: 14 }}>{label}</Text>
      <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
        <View style={{ width: `${value}%`, height: '100%', borderRadius: 4, backgroundColor: scoreColor(value) }} />
      </View>
      <Text style={{ color: C.text, width: 28, textAlign: 'right', fontWeight: '600', fontSize: 14 }}>{value}</Text>
    </View>
  );
}

export function Bullet({ children, color = C.gold, sign = '•' }: { children: string; color?: string; sign?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Text style={{ color, fontSize: 15, lineHeight: 22, width: 14 }}>{sign}</Text>
      <Text style={{ color: C.text, fontSize: 14, lineHeight: 22, flex: 1 }}>{children}</Text>
    </View>
  );
}

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((x, i) => Math.round(x + (B[i] - x) * t)).join(',')})`;
};
/** Цвет тепловой карты: относительно худшего и лучшего дня периода */
export function heatColor(v: number, min: number, max: number) {
  const t = max > min ? (v - min) / (max - min) : 0.5;
  return t < 0.5 ? mix('#D9667F', '#D9B65D', t * 2) : mix('#D9B65D', '#6FC79A', (t - 0.5) * 2);
}
