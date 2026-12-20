import type { BirthData } from './types';
import type { BaziResult } from './chinese';
import { digitSum } from './util';

const wrap9 = (n: number) => ((((n - 1) % 9) + 9) % 9) + 1;
const reduce = (n: number) => {
  while (n > 9) n = digitSum(n);
  return n;
};

/** Звезда года по солнечному году (с Ли Чунь) */
export const yearStar = (solarYear: number) => wrap9(11 - reduce(digitSum(solarYear)));

/** Звезда месяца: месяц 0 — Тигр (с ~4 февраля) */
export function monthStar(ys: number, monthIdx: number) {
  const start = [1, 4, 7].includes(ys) ? 8 : [2, 5, 8].includes(ys) ? 2 : 5;
  return wrap9(start - monthIdx);
}

export interface NineStarResult {
  year: number;
  month: number;
  tower: number;
}

export function computeNineStar(_b: BirthData, bazi: BaziResult): NineStarResult {
  const y = yearStar(bazi.solarYear);
  const mi = (bazi.month.branch - 2 + 12) % 12;
  const m = monthStar(y, mi);
  return { year: y, month: m, tower: wrap9(m + y - 5) };
}
