// Озвучка длинного текста по абзацам: воспроизведение, пауза, перемотка по абзацам, скорость.
// Пауза реализована как остановка с запоминанием абзаца: на Android у системного синтеза нет паузы.
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { speakable, splitForSpeech } from './speechText';

export interface TtsItem {
  key: string;
  text: string;
}

export type TtsStatus = 'idle' | 'playing' | 'paused';

export interface RuVoice {
  /** Идентификатор голоса, если удалось выбрать русский */
  id?: string;
  /** Русских голосов нет совсем */
  none: boolean;
  /** В браузере есть только онлайн-голоса: текст уходит на сервер браузера */
  onlineOnly: boolean;
}

/** Выбирает русский голос: на телефоне — лучшего качества, в браузере — встроенный в систему */
export async function pickRuVoice(): Promise<RuVoice> {
  try {
    const all = await Speech.getAvailableVoicesAsync();
    const ru = all.filter((v) => (v.language ?? '').toLowerCase().replace('_', '-').startsWith('ru'));
    if (!ru.length) return { none: true, onlineOnly: false };
    if (Platform.OS === 'web') {
      const web = ru as (Speech.Voice & { localService?: boolean; voiceURI?: string })[];
      const local = web.filter((v) => v.localService !== false);
      if (local.length) return { id: local[0].voiceURI ?? local[0].identifier, none: false, onlineOnly: false };
      return { id: web[0].voiceURI ?? web[0].identifier, none: false, onlineOnly: true };
    }
    const best = ru.find((v) => v.quality === Speech.VoiceQuality.Enhanced) ?? ru[0];
    return { id: best.identifier, none: false, onlineOnly: false };
  } catch {
    return { none: false, onlineOnly: false };
  }
}

export function useSpeaker(items: TtsItem[]) {
  const [status, setStatus] = useState<TtsStatus>('idle');
  const [index, setIndex] = useState(-1);
  const [rate, setRate] = useState(1);
  const [voice, setVoice] = useState<RuVoice | null>(null);
  // Токен текущего запуска: колбэки старых запусков после stop() игнорируются
  const token = useRef(0);
  const itemsRef = useRef(items);
  const rateRef = useRef(rate);
  const voiceRef = useRef<RuVoice | null>(null);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  useEffect(() => {
    let alive = true;
    const tok = token;
    pickRuVoice().then((v) => {
      if (!alive) return;
      voiceRef.current = v;
      setVoice(v);
    });
    return () => {
      alive = false;
      tok.current++;
      Speech.stop().catch(() => {});
    };
  }, []);

  const speakFrom = useCallback((start: number) => {
    const my = ++token.current;
    Speech.stop().catch(() => {});
    const list = itemsRef.current;
    const run = (i: number) => {
      if (my !== token.current) return;
      if (i >= list.length) {
        setStatus('idle');
        setIndex(-1);
        return;
      }
      setIndex(i);
      const chunks = splitForSpeech(speakable(list[i].text));
      const say = (c: number) => {
        if (my !== token.current) return;
        if (c >= chunks.length) return run(i + 1);
        Speech.speak(chunks[c], {
          language: 'ru-RU',
          voice: voiceRef.current?.id,
          rate: rateRef.current,
          onDone: () => say(c + 1),
          onError: () => {
            if (my !== token.current) return;
            token.current++;
            setStatus('idle');
          },
        });
      };
      say(0);
    };
    setStatus('playing');
    run(Math.max(0, start));
  }, []);

  const pause = useCallback(() => {
    token.current++;
    Speech.stop().catch(() => {});
    setStatus('paused');
  }, []);

  const stop = useCallback(() => {
    token.current++;
    Speech.stop().catch(() => {});
    setStatus('idle');
    setIndex(-1);
  }, []);

  const resume = useCallback(() => speakFrom(index < 0 ? 0 : index), [index, speakFrom]);
  const next = useCallback(() => speakFrom(Math.min(index + 1, itemsRef.current.length - 1)), [index, speakFrom]);
  const prev = useCallback(() => speakFrom(Math.max(index - 1, 0)), [index, speakFrom]);

  const changeRate = useCallback(
    (r: number) => {
      setRate(r);
      rateRef.current = r;
      if (status === 'playing') speakFrom(index);
    },
    [status, index, speakFrom],
  );

  return { status, index, rate, voice, play: speakFrom, pause, resume, stop, next, prev, setRate: changeRate };
}
