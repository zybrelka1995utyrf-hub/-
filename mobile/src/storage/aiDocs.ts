import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import type { AiText } from './aiHistory';

/** Отдельные ИИ-тексты (портрет пары, разбор дома) — только на телефоне. */
const key = (k: string) => `sozvezdie.ai.doc.v1.${k}`;

export async function deleteAiDoc(k: string) {
  await AsyncStorage.removeItem(key(k)).catch(() => {});
}

export function useAiDoc(docKey: string | undefined) {
  const [loaded, setLoaded] = useState<{ k: string; doc: AiText | null } | null>(null);
  useEffect(() => {
    let alive = true;
    if (!docKey) return;
    AsyncStorage.getItem(key(docKey))
      .then((raw) => (raw ? (JSON.parse(raw) as AiText) : null))
      .catch(() => null)
      .then((doc) => {
        if (alive) setLoaded({ k: docKey, doc });
      });
    return () => {
      alive = false;
    };
  }, [docKey]);
  const ready = !!docKey && loaded?.k === docKey;
  const set = useCallback(
    (doc: AiText | null) => {
      if (!docKey) return;
      setLoaded({ k: docKey, doc });
      if (doc) AsyncStorage.setItem(key(docKey), JSON.stringify(doc)).catch(() => {});
      else AsyncStorage.removeItem(key(docKey)).catch(() => {});
    },
    [docKey],
  );
  return { ready, doc: ready ? loaded!.doc : null, set };
}
