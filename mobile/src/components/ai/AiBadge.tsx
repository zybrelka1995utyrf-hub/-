import { Text, View } from 'react-native';
import { C } from '@/theme';

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
export const fmtAt = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Метка источника: «ИИ» или «демо» */
export function AiBadge({ demo, at, label }: { demo: boolean; at?: string; label?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <View
        style={{
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: 999,
          backgroundColor: demo ? 'rgba(171,164,200,0.16)' : C.violetSoft,
          borderWidth: 1,
          borderColor: demo ? 'rgba(171,164,200,0.4)' : 'rgba(154,127,245,0.5)',
        }}
      >
        <Text style={{ color: demo ? C.muted : '#CDBEFF', fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>{label ?? (demo ? 'ДЕМО' : '✦ ИИ')}</Text>
      </View>
      {at ? <Text style={{ color: C.faint, fontSize: 12 }}>{fmtAt(at)}</Text> : null}
    </View>
  );
}

export function DemoNote({ text }: { text?: string }) {
  if (!text) return null;
  return <Text style={{ color: C.faint, fontSize: 12, lineHeight: 17 }}>{text}</Text>;
}
