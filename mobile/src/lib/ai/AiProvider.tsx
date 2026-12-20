import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSettings } from '@/storage/settings';
import { ConsentModal } from '@/components/ai/ConsentModal';
import { AiError, type AiServer } from './client';

export interface RunResult<T> {
  value: T;
  demo: boolean;
  /** Почему ответ демо — показываем под текстом */
  note?: string;
}

interface Ctx {
  /** Сервер указан в настройках */
  configured: boolean;
  server: AiServer;
  run: <T>(real: (srv: AiServer) => Promise<T>, demo: () => T | Promise<T>) => Promise<RunResult<T>>;
}

const AiContext = createContext<Ctx | null>(null);

export const DEMO_NOTES = {
  not_configured: 'Демо-режим: ИИ-сервер не подключён. Подключить — Настройки → ИИ-сервер.',
  declined: 'Демо-режим: без согласия на отправку расчётов ответ собран на телефоне.',
  unreachable: 'Демо-режим: сервер сейчас недоступен, ответ собран на телефоне.',
  ai_unavailable: 'Демо-режим: на сервере не настроен ключ ИИ.',
  upstream: 'Демо-режим: сервис ИИ временно не отвечает.',
} as const;

export function AiProvider({ children }: { children: ReactNode }) {
  const { settings, update } = useSettings();
  const [asking, setAsking] = useState(false);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const askConsent = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        resolver.current = resolve;
        setAsking(true);
      }),
    [],
  );

  const answer = useCallback(
    async (ok: boolean) => {
      setAsking(false);
      if (ok) await update({ ai: { ...settingsRef.current.ai, consent: true } });
      resolver.current?.(ok);
      resolver.current = null;
    },
    [update],
  );

  const run = useCallback(
    async <T,>(real: (srv: AiServer) => Promise<T>, demo: () => T | Promise<T>): Promise<RunResult<T>> => {
      const ai = settingsRef.current.ai;
      const srv = { url: ai.url, code: ai.code };
      if (!ai.url.trim() || !ai.code.trim()) return { value: await demo(), demo: true, note: DEMO_NOTES.not_configured };
      if (!ai.consent) {
        const ok = await askConsent();
        if (!ok) return { value: await demo(), demo: true, note: DEMO_NOTES.declined };
      }
      try {
        return { value: await real(srv), demo: false };
      } catch (e) {
        if (e instanceof AiError && e.demoFallback) {
          const note = DEMO_NOTES[e.code as keyof typeof DEMO_NOTES] ?? DEMO_NOTES.unreachable;
          return { value: await demo(), demo: true, note: e.code === 'upstream' ? `${note} (${e.message})` : note };
        }
        throw e;
      }
    },
    [askConsent],
  );

  const value = useMemo<Ctx>(
    () => ({ configured: !!(settings.ai.url.trim() && settings.ai.code.trim()), server: { url: settings.ai.url, code: settings.ai.code }, run }),
    [settings.ai.url, settings.ai.code, run],
  );

  return (
    <AiContext.Provider value={value}>
      {children}
      <ConsentModal visible={asking} onAnswer={answer} />
    </AiContext.Provider>
  );
}

export function useAi() {
  const ctx = useContext(AiContext);
  if (!ctx) throw new Error('useAi вне AiProvider');
  return ctx;
}

/** Текст ошибки для пользователя */
export const errorText = (e: unknown) =>
  e instanceof AiError ? e.message : e instanceof Error ? `Ошибка: ${e.message}` : 'Неизвестная ошибка.';
