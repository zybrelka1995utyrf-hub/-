import type { BirthData } from './types';

export const RAD = Math.PI / 180;
export const DEG = 180 / Math.PI;

export const norm360 = (x: number) => ((x % 360) + 360) % 360;
export const sinD = (x: number) => Math.sin(x * RAD);
export const cosD = (x: number) => Math.cos(x * RAD);
export const tanD = (x: number) => Math.tan(x * RAD);
export const atan2D = (y: number, x: number) => Math.atan2(y, x) * DEG;
export const asinD = (x: number) => Math.asin(x) * DEG;

/** Кратчайшее угловое расстояние 0..180 */
export const angleDiff = (a: number, b: number) => {
  const d = Math.abs(norm360(a) - norm360(b)) % 360;
  return d > 180 ? 360 - d : d;
};

export const digitSum = (n: number): number =>
  String(Math.abs(Math.trunc(n)))
    .split('')
    .reduce((s, c) => s + Number(c), 0);

/** Сводит число к одной цифре, сохраняя мастер-числа 11, 22, 33 */
export const reduceMaster = (n: number): number => {
  let x = Math.abs(n);
  while (x > 9 && x !== 11 && x !== 22 && x !== 33) x = digitSum(x);
  return x;
};

/** Сводит число к одной цифре без мастер-чисел */
export const reduceDigit = (n: number): number => {
  let x = Math.abs(n);
  while (x > 9) x = digitSum(x);
  return x;
};

/** Сводит число к диапазону 1..22 (арканы) */
export const reduce22 = (n: number): number => {
  let x = Math.abs(n);
  while (x > 22) x = digitSum(x);
  return x === 0 ? 22 : x;
};

/** Юлианский номер дня для григорианской даты */
export const julianDayNumber = (y: number, m: number, d: number): number => {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return (
    d +
    Math.floor((153 * mm + 2) / 5) +
    365 * yy +
    Math.floor(yy / 4) -
    Math.floor(yy / 100) +
    Math.floor(yy / 400) -
    32045
  );
};

/** Момент рождения в UTC. Если время неизвестно — берётся полдень. */
export const birthUtc = (b: BirthData): Date => {
  const { y, m, d } = b.date;
  const t = b.time ?? { h: 12, min: 0 };
  const ms = Date.UTC(y, m - 1, d, t.h, t.min) - b.place.utcOffset * 3600_000;
  return new Date(ms);
};

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const formatDeg = (lonInSign: number) => {
  const d = Math.floor(lonInSign);
  const m = Math.floor((lonInSign - d) * 60);
  return `${d}°${pad2(m)}′`;
};

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
