import { useMemo } from 'react';
import type { Reading } from '@/engine/synthesis';
import { readingFor } from '@/lib/readingCache';
import { useProfiles, type Profile } from '@/storage/profiles';

export function useReading(id: string | undefined): { profile?: Profile; reading?: Reading; error?: string } {
  const { get } = useProfiles();
  const profile = id ? get(id) : undefined;
  return useMemo(() => {
    if (!profile) return {};
    try {
      return { profile, reading: readingFor(profile.birth) };
    } catch (e) {
      return { profile, error: e instanceof Error ? e.message : String(e) };
    }
    // пересчёт только при изменении профиля
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, profile?.updatedAt]);
}
