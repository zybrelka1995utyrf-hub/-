import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { City } from '@/data/cities';

export interface Settings {
  /** Город для прогнозов (лунный день, время суток). null — место рождения профиля */
  forecastCity: City | null;
  notify: { enabled: boolean; hour: number; minute: number };
  /** ИИ-сервер: адрес, код доступа и согласие на отправку расчётов */
  ai: { url: string; code: string; consent: boolean };
}

const DEFAULTS: Settings = {
  forecastCity: null,
  notify: { enabled: false, hour: 8, minute: 0 },
  ai: { url: '', code: '', consent: false },
};
const KEY = 'sozvezdie.settings.v1';

interface Ctx {
  ready: boolean;
  settings: Settings;
  update: (patch: Partial<Settings>) => Promise<Settings>;
}

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        setSettings({ ...DEFAULTS, ...saved, ai: { ...DEFAULTS.ai, ...(saved.ai ?? {}) } });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  const update = useCallback(
    async (patch: Partial<Settings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      return next;
    },
    [settings],
  );
  const value = useMemo(() => ({ ready, settings, update }), [ready, settings, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings вне SettingsProvider');
  return ctx;
}
