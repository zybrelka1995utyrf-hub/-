import type { BirthData } from './types';
import { digitSum } from './util';
import { LOSHU_LINES } from './data/loshu';

const reduce = (n: number) => {
  while (n > 9) n = digitSum(n);
  return n;
};

export interface LoShuResult {
  /** Сколько раз встречается цифра в дате (индекс 1..9) */
  counts: number[];
  /** С добавлением Водителя и Проводника */
  extra: number[];
  driver: number;
  conductor: number;
  full: string[];
  empty: string[];
  missing: number[];
}

export function computeLoShu(b: BirthData): LoShuResult {
  const { y, m, d } = b.date;
  const digits = `${String(d).padStart(2, '0')}${String(m).padStart(2, '0')}${y}`.split('').map(Number).filter((x) => x > 0);
  const counts = Array(10).fill(0);
  digits.forEach((x) => counts[x]++);
  const driver = reduce(d);
  const conductor = reduce(digits.reduce((a, c) => a + c, 0));
  const extra = Array(10).fill(0);
  extra[driver]++;
  extra[conductor]++;
  const has = (x: number) => counts[x] + extra[x] > 0;
  const full = LOSHU_LINES.filter((l) => l.cells.every(has)).map((l) => l.key);
  const empty = LOSHU_LINES.filter((l) => l.cells.every((x) => !has(x))).map((l) => l.key);
  const missing = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => !has(x));
  return { counts, extra, driver, conductor, full, empty, missing };
}
