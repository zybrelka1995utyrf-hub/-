import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, Eyebrow, P, Row, Screen, Toggle } from '@/components/ui';
import { BirthForm } from '@/components/BirthForm';
import { RELATIONS as PAIR_RELATIONS, type Relation as PairRelation } from '@/engine/compat/data';
import { useProfiles, type Relation as ProfileRelation } from '@/storage/profiles';
import { usePairs, type PersonRef } from '@/storage/pairs';
import type { BirthData } from '@/engine/types';
import { C } from '@/theme';

const ROLE_LABELS: Record<PairRelation, [string, string]> = {
  love: ['Первый человек', 'Второй человек'],
  friend: ['Первый друг', 'Второй друг'],
  work: ['Первый партнёр', 'Второй партнёр'],
  family: ['Родитель', 'Ребёнок'],
};
const PROFILE_REL: Record<PairRelation, ProfileRelation> = { love: 'partner', friend: 'friend', work: 'other', family: 'family' };

type Slot = { kind: 'profile'; id: string } | { kind: 'inline'; birth: BirthData; saveAsProfile: boolean } | null;

function PersonPicker({
  title,
  value,
  exclude,
  onChange,
  relation,
}: {
  title: string;
  value: Slot;
  exclude?: string;
  onChange: (s: Slot) => void;
  relation: PairRelation;
}) {
  const { profiles } = useProfiles();
  const [adding, setAdding] = useState(false);
  const [save, setSave] = useState(true);
  if (adding) {
    return (
      <View style={{ gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Eyebrow>{title}: новый человек</Eyebrow>
          <Pressable onPress={() => setAdding(false)} hitSlop={8} accessibilityRole="button">
            <Text style={{ color: C.gold, fontWeight: '700' }}>Отмена</Text>
          </Pressable>
        </Row>
        <BirthForm
          compact
          genderHint="Пол нужен для Гуна Милан и числа Гуа."
          submitLabel="Готово"
          submitIcon="✓"
          onSubmit={(birth) => {
            onChange({ kind: 'inline', birth, saveAsProfile: save });
            setAdding(false);
          }}
          footer={
            <Card style={{ gap: 6 }}>
              <Toggle label="Сохранить как профиль" value={save} onChange={setSave} />
              <P muted small>
                {save ? `Человек появится в списке профилей (как «${relation === 'love' ? 'Партнёр' : relation === 'family' ? 'Семья' : relation === 'friend' ? 'Друг' : 'Другое'}»).` : 'Данные сохранятся только внутри этой пары.'}
              </P>
            </Card>
          }
        />
      </View>
    );
  }
  return (
    <Card style={{ gap: 10 }}>
      <Eyebrow>{title}</Eyebrow>
      <Row style={{ flexWrap: 'wrap' }} gap={8}>
        {profiles
          .filter((p) => p.id !== exclude)
          .map((p) => (
            <Chip key={p.id} label={p.birth.firstName} active={value?.kind === 'profile' && value.id === p.id} onPress={() => onChange({ kind: 'profile', id: p.id })} />
          ))}
        {value?.kind === 'inline' && <Chip label={`${value.birth.firstName} (новый)`} active tone="violet" />}
        <Chip label="＋ Новый человек" tone="violet" onPress={() => setAdding(true)} />
      </Row>
      {profiles.length === 0 && <P muted small>Профилей пока нет — введите данные нового человека.</P>}
    </Card>
  );
}

export default function NewPair() {
  const params = useLocalSearchParams<{ a?: string; relation?: PairRelation }>();
  const { profiles, save: saveProfile } = useProfiles();
  const { savePair } = usePairs();
  const self = profiles.find((p) => p.relation === 'self');
  const [relation, setRelation] = useState<PairRelation>(params.relation ?? 'love');
  const [a, setA] = useState<Slot>(params.a ? { kind: 'profile', id: params.a } : self ? { kind: 'profile', id: self.id } : null);
  const [b, setB] = useState<Slot>(null);
  const [saving, setSaving] = useState(false);
  const roles = ROLE_LABELS[relation];

  const toRef = async (s: Exclude<Slot, null>): Promise<PersonRef> => {
    if (s.kind === 'profile') return s;
    if (s.saveAsProfile) {
      const p = await saveProfile({ relation: PROFILE_REL[relation], tzAuto: true, birth: s.birth });
      return { kind: 'profile', id: p.id };
    }
    return { kind: 'inline', birth: s.birth };
  };

  const create = async () => {
    if (!a || !b) return;
    setSaving(true);
    const pair = await savePair({ relation, a: await toRef(a), b: await toRef(b) });
    setSaving(false);
    router.replace({ pathname: '/pairs/[id]', params: { id: pair.id } });
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Новая пара' }} />
      <Card style={{ gap: 10 }}>
        <Eyebrow>Тип отношений</Eyebrow>
        {(Object.keys(PAIR_RELATIONS) as PairRelation[]).map((k) => {
          const r = PAIR_RELATIONS[k];
          const active = relation === k;
          return (
            <Pressable
              key={k}
              onPress={() => setRelation(k)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: active ? C.gold : C.border, backgroundColor: active ? C.goldSoft : 'transparent' }}
            >
              <Text style={{ color: C.gold, fontSize: 20, width: 24, textAlign: 'center' }}>{r.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{r.label}</Text>
                <Text style={{ color: C.muted, fontSize: 12 }}>{r.text}</Text>
              </View>
            </Pressable>
          );
        })}
      </Card>

      <PersonPicker title={roles[0]} value={a} exclude={b?.kind === 'profile' ? b.id : undefined} onChange={setA} relation={relation} />
      <PersonPicker title={roles[1]} value={b} exclude={a?.kind === 'profile' ? a.id : undefined} onChange={setB} relation={relation} />

      <Button title="Рассчитать совместимость" icon="♡" onPress={create} disabled={!a || !b || saving} />
      {(!a || !b) && <P muted small style={{ textAlign: 'center' }}>Выберите двух людей — из профилей или введите данные нового.</P>}
      <P muted small style={{ textAlign: 'center' }}>
        Совместимость считается на телефоне по всем двенадцати системам. Пары хранятся только на этом устройстве.
      </P>
    </Screen>
  );
}
