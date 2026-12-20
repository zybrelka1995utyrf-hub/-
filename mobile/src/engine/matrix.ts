import type { BirthData } from './types';
import { digitSum, reduce22 } from './util';

export interface MatrixPoint {
  key: string;
  label: string;
  value: number;
  hint: string;
}

export interface MatrixResult {
  a: number; b: number; c: number; d: number; e: number;
  f: number; g: number; h: number; i: number;
  points: MatrixPoint[];
  sky: number; earth: number; personal: number;
  male: number; female: number; social: number; spiritual: number;
}

/** Матрица судьбы (метод 22 арканов) */
export function computeMatrix(b: BirthData): MatrixResult {
  const { y, m, d: day } = b.date;
  const a = reduce22(day);
  const bb = reduce22(m);
  const c = reduce22(digitSum(y));
  const d = reduce22(a + bb + c);
  const e = reduce22(a + bb + c + d);
  const f = reduce22(a + bb);
  const g = reduce22(bb + c);
  const h = reduce22(c + d);
  const i = reduce22(d + a);
  const sky = reduce22(bb + d);
  const earth = reduce22(a + c);
  const personal = reduce22(sky + earth);
  const male = reduce22(f + h);
  const female = reduce22(g + i);
  const social = reduce22(male + female);
  const spiritual = reduce22(personal + social);
  const tail = reduce22(d + e);
  const talent = reduce22(bb + e);
  const money = reduce22(c + e);
  const points: MatrixPoint[] = [
    { key: 'a', label: 'Личность', value: a, hint: 'как вас видят и каким вы рождены' },
    { key: 'b', label: 'Таланты', value: bb, hint: 'дар «от неба», ваши природные способности' },
    { key: 'c', label: 'Материальное', value: c, hint: 'отношение к деньгам и делу' },
    { key: 'd', label: 'Кармический хвост', value: d, hint: 'задача из прошлого, которую важно проработать' },
    { key: 'e', label: 'Зона комфорта', value: e, hint: 'центр матрицы: где вы восстанавливаетесь' },
    { key: 'talent', label: 'Канал талантов', value: talent, hint: 'как дар раскрывается в жизни' },
    { key: 'money', label: 'Канал денег', value: money, hint: 'через что приходит достаток' },
    { key: 'tail', label: 'Урок души', value: tail, hint: 'внутренняя работа, которая освобождает' },
    { key: 'personal', label: 'Личное предназначение', value: personal, hint: 'задача до ~40 лет: раскрыть себя' },
    { key: 'social', label: 'Социальное предназначение', value: social, hint: 'задача 40–60 лет: роль в обществе' },
    { key: 'spiritual', label: 'Духовное предназначение', value: spiritual, hint: 'итоговая задача души' },
  ];
  return { a, b: bb, c, d, e, f, g, h, i, points, sky, earth, personal, male, female, social, spiritual };
}
