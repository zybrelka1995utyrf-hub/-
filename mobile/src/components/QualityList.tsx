import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Synthesis } from '@/engine/synthesis';
import { QUALITIES, SYSTEM_NAMES } from '@/engine/synthesis';
import { C } from '@/theme';

/** Список качеств с раскрытием: какие системы и почему дали «голос» */
export function QualityList({ qualities }: { qualities: Synthesis['qualities'] }) {
  const [open, setOpen] = useState<string | null>(null);
  const sorted = [...qualities].sort((a, b) => b.score - a.score);
  return (
    <View style={{ gap: 2 }}>
      {sorted.map((q) => {
        const isOpen = open === q.key;
        return (
          <View key={q.key}>
            <Pressable
              onPress={() => setOpen(isOpen ? null : q.key)}
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10 }}
            >
              <Text style={{ color: C.text, fontSize: 14, fontWeight: '600', width: 104 }}>{q.label}</Text>
              <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.06)' }}>
                <View style={{ width: `${q.score}%`, height: '100%', borderRadius: 3, backgroundColor: C.gold }} />
              </View>
              <Text style={{ color: C.muted, fontSize: 12, width: 54, textAlign: 'right' }}>
                {q.systems.length} из 8
              </Text>
              <Text style={{ color: C.gold, fontSize: 12 }}>{isOpen ? '▴' : '▾'}</Text>
            </Pressable>
            {isOpen && (
              <View style={{ paddingLeft: 12, paddingBottom: 10, gap: 4, borderLeftWidth: 1, borderLeftColor: C.border, marginLeft: 4 }}>
                <Text style={{ color: C.muted, fontSize: 13, fontStyle: 'italic' }}>{QUALITIES[q.key].text}</Text>
                {q.sources.length === 0 ? (
                  <Text style={{ color: C.faint, fontSize: 13 }}>Ни одна система не выделяет это качество.</Text>
                ) : (
                  q.sources.slice(0, 6).map((s, i) => (
                    <Text key={i} style={{ color: C.text, fontSize: 13 }}>
                      <Text style={{ color: C.gold }}>• {SYSTEM_NAMES[s.system]}: </Text>
                      {s.label}
                    </Text>
                  ))
                )}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}
