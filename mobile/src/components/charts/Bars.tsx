import { Text, View } from 'react-native';
import { C } from '@/theme';

export function Bars({ items }: { items: { label: string; value: number; color: string; note?: string }[] }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <View style={{ gap: 10 }}>
      {items.map((i) => (
        <View key={i.label} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: C.text, fontSize: 14, fontWeight: '600' }}>{i.label}</Text>
            <Text style={{ color: i.color, fontSize: 14, fontWeight: '700' }}>{Math.round(i.value)}%</Text>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
            <View style={{ width: `${(i.value / max) * 100}%`, height: '100%', backgroundColor: i.color, borderRadius: 4 }} />
          </View>
          {i.note ? <Text style={{ color: C.faint, fontSize: 12 }}>{i.note}</Text> : null}
        </View>
      ))}
    </View>
  );
}

/** Компактная полоса из сегментов (для сравнения Запада и Востока) */
export function StackBar({ items, label }: { items: { key: string; value: number; color: string; label: string }[]; label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: C.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.06)' }}>
        {items.map((i) => (
          <View key={i.key} style={{ width: `${i.value}%`, backgroundColor: i.color }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {items.map((i) => (
          <View key={i.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i.color }} />
            <Text style={{ color: C.muted, fontSize: 12 }}>
              {i.label} {Math.round(i.value)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
