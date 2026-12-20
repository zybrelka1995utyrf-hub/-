import { useEffect, useState } from 'react';

/**
 * Выполняет тяжёлый расчёт после отрисовки, чтобы экран не «замирал».
 * Пока результат для текущего ключа не готов, возвращает null.
 */
export function useDeferredCompute<T>(key: string, fn: () => T): { value: T | null; error?: string } {
  const [state, setState] = useState<{ key: string; value: T | null; error?: string }>({ key: '', value: null });
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      try {
        const value = fn();
        if (alive) setState({ key, value });
      } catch (e) {
        if (alive) setState({ key, value: null, error: e instanceof Error ? e.message : String(e) });
      }
    }, 16);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // пересчёт только при смене ключа
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? { value: state.value, error: state.error } : { value: null };
}
