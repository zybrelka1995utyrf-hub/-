import type { BirthData } from './types';
import { PATHS, TRANSLIT } from './data/kabbalah';
import { digitSum, reduce22 } from './util';
import { lifePathNumber } from './numerology';

const VALUE: Record<string, number> = Object.fromEntries(PATHS.map((p) => [p.letter, p.value]));

export interface KabbalahResult {
  hebrewName: string;
  gematria: number;
  /** Индекс сефиры имени 0..9 */
  nameSephirah: number;
  /** Индекс сефиры даты рождения 0..9 */
  birthSephirah: number;
  /** Путь (0..21) — аркан имени */
  pathIndex: number;
}

/** Сводит число к диапазону 1..10 */
const reduce10 = (n: number) => {
  let x = n;
  while (x > 10) x = digitSum(x);
  return x === 0 ? 10 : x;
};

export function transliterate(name: string) {
  return name
    .toLowerCase()
    .split('')
    .map((c) => TRANSLIT[c] ?? '')
    .join('');
}

export function computeKabbalah(b: BirthData): KabbalahResult {
  const hebrewName = transliterate(b.firstName);
  const fullHebrew = transliterate(`${b.firstName}${b.middleName}${b.lastName}`);
  const gematria = fullHebrew.split('').reduce((s, c) => s + (VALUE[c] ?? 0), 0);
  const nameSephirah = reduce10(gematria) - 1;
  const lp = lifePathNumber(b.date.y, b.date.m, b.date.d);
  const birthSephirah = reduce10(lp) - 1;
  const arc = reduce22(gematria) % 22; // 22 → 0 (Шут)
  const pathIndex = PATHS.findIndex((p) => p.arcanum === arc);
  return { hebrewName, gematria, nameSephirah, birthSephirah, pathIndex };
}
