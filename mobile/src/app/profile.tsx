import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Chip, Eyebrow, P, Row, Screen } from '@/components/ui';
import { BirthForm } from '@/components/BirthForm';
import { confirmDelete } from '@/lib/confirm';
import { usePairs } from '@/storage/pairs';
import { RELATIONS, useProfiles, type Relation } from '@/storage/profiles';

export default function ProfileEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { get, save, remove, profiles } = useProfiles();
  const { forgetProfile } = usePairs();
  const existing = id ? get(id) : undefined;
  const [relation, setRelation] = useState<Relation>(existing?.relation ?? (profiles.some((p) => p.relation === 'self') ? 'friend' : 'self'));
  const [saving, setSaving] = useState(false);

  return (
    <Screen>
      <Stack.Screen options={{ title: existing ? 'Профиль' : 'Новый профиль' }} />
      <BirthForm
        initial={existing?.birth}
        head={
          <>
            <Eyebrow>Кто это</Eyebrow>
            <Row style={{ flexWrap: 'wrap' }} gap={8}>
              {RELATIONS.map((r) => (
                <Chip key={r.key} label={r.label} active={relation === r.key} onPress={() => setRelation(r.key)} />
              ))}
            </Row>
          </>
        }
        submitLabel={existing ? 'Сохранить и пересчитать' : 'Рассчитать разбор'}
        saving={saving}
        onSubmit={async (birth, tzAuto) => {
          setSaving(true);
          const saved = await save({ id: existing?.id, relation, tzAuto, birth });
          setSaving(false);
          if (existing) router.back();
          else router.replace({ pathname: '/reading/[id]', params: { id: saved.id } });
        }}
        footer={
          <>
            {existing && (
              <Button
                title="Удалить профиль"
                variant="danger"
                onPress={() =>
                  confirmDelete('Удалить профиль?', `${existing.birth.firstName} будет удалён с этого устройства вместе с парами, где он участвует.`, async () => {
                    await remove(existing.id);
                    await forgetProfile(existing.id);
                    router.dismissAll();
                  })
                }
              />
            )}
            <P muted small style={{ textAlign: 'center' }}>Данные хранятся только на этом устройстве.</P>
          </>
        }
      />
    </Screen>
  );
}
