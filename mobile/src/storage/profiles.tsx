import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { BirthData } from '@/engine/types';
import { deleteAiHistory } from './aiHistory';

export type Relation = 'self' | 'partner' | 'family' | 'friend' | 'other';

export const RELATIONS: { key: Relation; label: string }[] = [
  { key: 'self', label: 'Я' },
  { key: 'partner', label: 'Партнёр' },
  { key: 'family', label: 'Семья' },
  { key: 'friend', label: 'Друг' },
  { key: 'other', label: 'Другое' },
];

export interface Profile {
  id: string;
  relation: Relation;
  birth: BirthData;
  /** true — смещение UTC вычислено автоматически по городу */
  tzAuto: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Вымышленный профиль для кнопки «Посмотреть на примере» */
export const SAMPLE_PROFILE: Omit<Profile, 'id' | 'createdAt' | 'updatedAt'> = {
  relation: 'other',
  tzAuto: true,
  birth: {
    lastName: 'Пример',
    firstName: 'Анна',
    middleName: '',
    gender: 'f',
    date: { y: 1992, m: 5, d: 14 },
    time: { h: 8, min: 30 },
    place: { name: 'Москва', lat: 55.7558, lon: 37.6173, tz: 'Europe/Moscow', utcOffset: 4 },
  },
};

const KEY = 'sozvezdie.profiles.v1';
const DISCLAIMER_KEY = 'sozvezdie.disclaimer.v1';

interface Ctx {
  ready: boolean;
  profiles: Profile[];
  save: (p: Omit<Profile, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<Profile>;
  remove: (id: string) => Promise<void>;
  get: (id: string) => Profile | undefined;
  disclaimerSeen: boolean;
  markDisclaimerSeen: () => void;
}

const ProfilesContext = createContext<Ctx | null>(null);

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function ProfilesProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [ready, setReady] = useState(false);
  const [disclaimerSeen, setDisclaimerSeen] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [raw, disc] = await Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(DISCLAIMER_KEY)]);
        if (raw) setProfiles(JSON.parse(raw));
        setDisclaimerSeen(disc === '1');
      } catch {
        // повреждённые данные — начинаем с чистого листа
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const persist = useCallback(async (next: Profile[]) => {
    setProfiles(next);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  }, []);

  const save: Ctx['save'] = useCallback(
    async (p) => {
      const now = new Date().toISOString();
      const existing = p.id ? profiles.find((x) => x.id === p.id) : undefined;
      const profile: Profile = existing
        ? { ...existing, ...p, id: existing.id, updatedAt: now }
        : { ...p, id: newId(), createdAt: now, updatedAt: now };
      let next = existing ? profiles.map((x) => (x.id === profile.id ? profile : x)) : [...profiles, profile];
      // «Я» всегда первым
      next = [...next.filter((x) => x.relation === 'self'), ...next.filter((x) => x.relation !== 'self')];
      await persist(next);
      return profile;
    },
    [profiles, persist],
  );

  const remove = useCallback(
    async (id: string) => {
      await persist(profiles.filter((x) => x.id !== id));
      await deleteAiHistory(id).catch(() => {});
    },
    [profiles, persist],
  );
  const get = useCallback((id: string) => profiles.find((x) => x.id === id), [profiles]);
  const markDisclaimerSeen = useCallback(() => {
    setDisclaimerSeen(true);
    AsyncStorage.setItem(DISCLAIMER_KEY, '1').catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ ready, profiles, save, remove, get, disclaimerSeen, markDisclaimerSeen }),
    [ready, profiles, save, remove, get, disclaimerSeen, markDisclaimerSeen],
  );
  return <ProfilesContext.Provider value={value}>{children}</ProfilesContext.Provider>;
}

export function useProfiles() {
  const ctx = useContext(ProfilesContext);
  if (!ctx) throw new Error('useProfiles вне ProfilesProvider');
  return ctx;
}
