import { computeReading, type Reading } from '@/engine/synthesis';
import type { BirthData } from '@/engine/types';

/**
 * Один и тот же человек встречается на главной, в парах и в помещениях.
 * Разбор зависит от даты рождения и от текущего дня (периоды, даши), поэтому ключ — данные + сегодняшняя дата.
 */
const cache = new Map<string, Reading>();
const LIMIT = 40;

export function readingFor(birth: BirthData, now = new Date()): Reading {
  const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}|${JSON.stringify(birth)}`;
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const r = computeReading(birth, now);
  cache.set(key, r);
  if (cache.size > LIMIT) cache.delete(cache.keys().next().value!);
  return r;
}
