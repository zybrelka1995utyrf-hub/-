import { chineseNewYear, computeBazi, computeKua, computeChinese } from '../chinese';
import { STEMS, BRANCHES } from '../data/chinese';
import type { BirthData } from '../types';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };

const known: [number, string][] = [[1985, '1985-02-20'], [1990, '1990-01-27'], [2000, '2000-02-05'], [2020, '2020-01-25'], [2023, '2023-01-22'], [2024, '2024-02-10'], [2025, '2025-01-29'], [1966, '1966-01-21'], [2006, '2006-01-29'], [2033, '2033-01-31'], [2034, '2034-02-19'], [1958, '1958-02-18'], [2012, '2012-01-23'], [2021, '2021-02-12']];
for (const [y, s] of known) {
  const n = chineseNewYear(y);
  const got = `${n.y}-${String(n.m).padStart(2, '0')}-${String(n.d).padStart(2, '0')}`;
  check(`Новый год ${y}`, got === s, got);
}

const mk = (y: number, m: number, d: number, h: number | null, g: 'm' | 'f' = 'm', off = 3): BirthData => ({
  lastName: '', firstName: '', middleName: '', gender: g, date: { y, m, d },
  time: h == null ? null : { h, min: 0 }, place: { name: 'Москва', lat: 55.75, lon: 37.62, utcOffset: off },
});
const p = (x: { stem: number; branch: number }) => STEMS[x.stem].char + BRANCHES[x.branch].char;

const b1 = computeBazi(mk(2000, 1, 1, 12));
check('День 2000-01-01 = 戊午', p(b1.day) === '戊午', p(b1.day));
check('Год 2000-01-01 = 己卯 (до Ли Чунь)', p(b1.year) === '己卯', p(b1.year));
check('Месяц 2000-01-01 = 丙子', p(b1.month) === '丙子', p(b1.month));
const b2 = computeBazi(mk(1990, 6, 15, 10, 'm', 4));
check('Год 1990 = 庚午', p(b2.year) === '庚午', p(b2.year));
check('Месяц 1990-06-15 = 壬午', p(b2.month) === '壬午', p(b2.month));
check('Час 10:00 = ветвь 巳', BRANCHES[b2.hour!.branch].char === '巳', p(b2.hour!));
const c = computeChinese(mk(1990, 1, 20, 12));
check('20.01.1990 — год Змеи (до Нового года)', c.animal === 5, String(c.animal));
check('Гуа: мужчина 1985 = 6', computeKua(mk(1985, 6, 1, 12), 1985).kua === 6);
check('Гуа: женщина 1985 = 9', computeKua(mk(1985, 6, 1, 12, 'f'), 1985).kua === 9);
check('Гуа: мужчина 2001 = 8', computeKua(mk(2001, 6, 1, 12), 2001).kua === 8);
check('Гуа: женщина 2001 = 7', computeKua(mk(2001, 6, 1, 12, 'f'), 2001).kua === 7);
if (fails) { console.log(`${fails} FAILED`); process.exit(1); } else console.log('all passed');
