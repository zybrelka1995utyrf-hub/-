import type { BirthData } from './types';
import { digitSum, reduceDigit, reduceMaster } from './util';

const RU: Record<string, number> = {};
'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'.split('').forEach((c, i) => (RU[c] = (i % 9) + 1));
const LAT: Record<string, number> = {};
'abcdefghijklmnopqrstuvwxyz'.split('').forEach((c, i) => (LAT[c] = (i % 9) + 1));
const VOWELS = new Set('аеёиоуыэюяaeiouy'.split(''));

export const letterValue = (c: string): number => RU[c] ?? LAT[c] ?? 0;

const letters = (s: string) =>
  s
    .toLowerCase()
    .split('')
    .filter((c) => letterValue(c) > 0);

export interface Psychomatrix {
  working: [number, number, number, number];
  /** Количество цифр 1..9 */
  counts: number[];
}

export interface NumerologyResult {
  lifePath: number;
  expression: number;
  soul: number;
  personality: number;
  birthday: number;
  maturity: number;
  personalYear: number;
  personalYearOf: number;
  psychomatrix: Psychomatrix;
}

export function lifePathNumber(y: number, m: number, d: number) {
  return reduceMaster(reduceMaster(d) + reduceMaster(m) + reduceMaster(digitSum(y)));
}

export function nameNumbers(fullName: string) {
  const ls = letters(fullName);
  const total = ls.reduce((s, c) => s + letterValue(c), 0);
  const vow = ls.filter((c) => VOWELS.has(c)).reduce((s, c) => s + letterValue(c), 0);
  const cons = total - vow;
  return {
    expression: reduceMaster(total),
    soul: reduceMaster(vow),
    personality: reduceMaster(cons),
    raw: total,
  };
}

/** Квадрат Пифагора (психоматрица) по методу Александрова */
export function psychomatrix(y: number, m: number, d: number): Psychomatrix {
  const dateDigits = `${String(d).padStart(2, '0')}${String(m).padStart(2, '0')}${y}`
    .split('')
    .map(Number);
  const w1 = dateDigits.reduce((s, x) => s + x, 0);
  const w2 = digitSum(w1);
  const firstDayDigit = Number(String(d)[0]);
  const w3 = Math.abs(w1 - 2 * firstDayDigit);
  const w4 = digitSum(w3);
  const all = [...dateDigits, ...`${w1}${w2}${w3}${w4}`.split('').map(Number)];
  const counts = Array.from({ length: 9 }, (_, i) => all.filter((x) => x === i + 1).length);
  return { working: [w1, w2, w3, w4], counts };
}

export function computeNumerology(b: BirthData, now = new Date()): NumerologyResult {
  const { y, m, d } = b.date;
  const lifePath = lifePathNumber(y, m, d);
  const full = `${b.lastName} ${b.firstName} ${b.middleName}`;
  const nn = nameNumbers(full);
  const year = now.getFullYear();
  return {
    lifePath,
    expression: nn.expression,
    soul: nn.soul,
    personality: nn.personality,
    birthday: reduceMaster(d),
    maturity: reduceMaster(reduceDigit(lifePath) + reduceDigit(nn.expression)),
    personalYear: reduceDigit(reduceDigit(d) + reduceDigit(m) + reduceDigit(digitSum(year))),
    personalYearOf: year,
    psychomatrix: psychomatrix(y, m, d),
  };
}

/** Уровень клетки психоматрицы: 0 — нет цифр, 1 — одна, 2 — две, 3 — три и больше */
export const cellLevel = (count: number) => Math.min(count, 3);
