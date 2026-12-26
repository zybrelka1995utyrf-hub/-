import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PalmAnswers, PalmMethod } from '@/engine/palm';
import type { PalmTrace } from '@/engine/palmVision';
import { useCallback, useEffect, useRef, useState } from 'react';

/** История ИИ хранится только на телефоне, отдельно для каждого профиля. */

export interface AiText {
  text: string;
  demo: boolean;
  at: string;
  truncated?: boolean;
}

export interface PalmRecord extends AiText {
  id: string;
  /** photo — разбор ИИ по фото; auto — линии распознало приложение; survey — разметка по схемам */
  method: PalmMethod;
  dominant: 'left' | 'right';
  /** Найденные на фото линии (без самого фото) — чтобы показать схему ваших линий */
  trace?: PalmTrace;
  /** Разметка линий: по анкете или из ответа ИИ. По ней ладонь входит в общий портрет. */
  answers?: Partial<PalmAnswers>;
}

export interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  demo?: boolean;
  at: string;
}

export interface AiHistory {
  portrait: AiText | null;
  palms: PalmRecord[];
  chat: ChatMsg[];
  /** Тексты дня: ключ YYYY-MM-DD, храним последние 14 */
  days: Record<string, AiText>;
}

const EMPTY: AiHistory = { portrait: null, palms: [], chat: [], days: {} };
const key = (profileId: string) => `sozvezdie.ai.v1.${profileId}`;

export async function loadAiHistory(profileId: string): Promise<AiHistory> {
  try {
    const raw = await AsyncStorage.getItem(key(profileId));
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export async function deleteAiHistory(profileId: string) {
  await AsyncStorage.removeItem(key(profileId));
}

/** Экраны одного профиля видят изменения друг друга сразу (разбор ладони → общий портрет) */
const listeners = new Map<string, Set<(h: AiHistory) => void>>();
function emit(profileId: string, h: AiHistory, except: (h: AiHistory) => void) {
  for (const fn of listeners.get(profileId) ?? []) if (fn !== except) fn(h);
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Хук истории профиля. Обновления сохраняются сразу. */
export function useAiHistory(profileId: string | undefined) {
  const [loaded, setLoaded] = useState<{ id: string; data: AiHistory } | null>(null);
  const ref = useRef<AiHistory>(EMPTY);
  /** Чей профиль сейчас в ref — чтобы не записать историю одного профиля другому */
  const refId = useRef<string | null>(null);
  const selfRef = useRef<(h: AiHistory) => void>(() => {});

  useEffect(() => {
    let alive = true;
    if (!profileId) return;
    loadAiHistory(profileId).then((h) => {
      // Если другой экран уже прислал свежие данные — старое чтение не нужно
      if (!alive || refId.current === profileId) return;
      ref.current = h;
      refId.current = profileId;
      setLoaded({ id: profileId, data: h });
    });
    const onChange = (h: AiHistory) => {
      if (!alive) return;
      ref.current = h;
      refId.current = profileId;
      setLoaded({ id: profileId, data: h });
    };
    selfRef.current = onChange;
    const set = listeners.get(profileId) ?? new Set();
    set.add(onChange);
    listeners.set(profileId, set);
    return () => {
      alive = false;
      set.delete(onChange);
    };
  }, [profileId]);

  const ready = !!profileId && loaded?.id === profileId;
  const data = ready ? loaded!.data : EMPTY;

  const update = useCallback(
    (fn: (h: AiHistory) => AiHistory) => {
      if (!profileId || refId.current !== profileId) return;
      const next = fn(ref.current);
      ref.current = next;
      setLoaded({ id: profileId, data: next });
      emit(profileId, next, selfRef.current);
      AsyncStorage.setItem(key(profileId), JSON.stringify(next)).catch(() => {});
    },
    [profileId],
  );

  const setPortrait = useCallback((p: AiText | null) => update((h) => ({ ...h, portrait: p })), [update]);
  const addPalm = useCallback((p: PalmRecord) => update((h) => ({ ...h, palms: [p, ...h.palms].slice(0, 20) })), [update]);
  const updatePalm = useCallback(
    (id: string, patch: Partial<PalmRecord>) => update((h) => ({ ...h, palms: h.palms.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
    [update],
  );
  const removePalm = useCallback((id: string) => update((h) => ({ ...h, palms: h.palms.filter((x) => x.id !== id) })), [update]);
  const setChat = useCallback((fn: (c: ChatMsg[]) => ChatMsg[]) => update((h) => ({ ...h, chat: fn(h.chat).slice(-200) })), [update]);
  const setDay = useCallback(
    (ymd: string, t: AiText) =>
      update((h) => {
        const days = { ...h.days, [ymd]: t };
        const keys = Object.keys(days).sort().slice(0, -14);
        for (const k of keys) delete days[k];
        return { ...h, days };
      }),
    [update],
  );
  const clear = useCallback(
    (part: 'portrait' | 'palms' | 'chat' | 'days') => update((h) => ({ ...h, [part]: EMPTY[part] })),
    [update],
  );

  return { data, ready, setPortrait, addPalm, updatePalm, removePalm, setChat, setDay, clear };
}

/** Последний разбор ладони с разметкой основных линий — он входит в общий портрет */
export function latestPalm(h: AiHistory): (PalmRecord & { answers: PalmAnswers }) | undefined {
  return h.palms.find((p) => p.answers && ['shape', 'life', 'head', 'heart', 'fate'].every((k) => p.answers![k as keyof PalmAnswers])) as
    | (PalmRecord & { answers: PalmAnswers })
    | undefined;
}
