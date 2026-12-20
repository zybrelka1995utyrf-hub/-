import { computeReading } from '../synthesis';
import type { BirthData } from '../types';
const cases: BirthData[] = [
  { lastName: 'Иванова', firstName: 'Анна', middleName: 'Сергеевна', gender: 'f', date: { y: 1990, m: 6, d: 15 }, time: { h: 10, min: 30 }, place: { name: 'Москва', lat: 55.7558, lon: 37.6173, utcOffset: 4 } },
  { lastName: 'Петров', firstName: 'Илья', middleName: 'Андреевич', gender: 'm', date: { y: 2003, m: 12, d: 2 }, time: null, place: { name: 'Новосибирск', lat: 55.03, lon: 82.92, utcOffset: 7 } },
  { lastName: 'Smith', firstName: 'John', middleName: '', gender: 'm', date: { y: 1969, m: 7, d: 20 }, time: { h: 23, min: 40 }, place: { name: 'Мурманск', lat: 68.97, lon: 33.08, utcOffset: 3 } },
];
for (const c of cases) {
  const t0 = Date.now();
  const r = computeReading(c, new Date(Date.UTC(2026, 11, 20)));
  const ms = Date.now() - t0;
  const s = r.synthesis;
  console.log('='.repeat(60), `\n${c.firstName} (${ms} ms) houses=${r.astro.houseSystem}`);
  console.log(s.portrait);
  console.log('Качества:', s.qualities.map((q) => `${q.label} ${q.score} [${q.systems.length}]`).join(', '));
  console.log('Стихии:', Object.entries(s.elements).map(([k, v]) => `${k} ${v.toFixed(0)}%`).join(' '));
  s.agreements.forEach((a) => console.log(' +', a.title, '—', a.text));
  s.tensions.forEach((a) => console.log(' ±', a.title, '—', a.text));
  s.themes.forEach((t) => console.log(` [${t.title}] ${t.summary} (${t.items.length})`));
  const bad = JSON.stringify(s).match(/undefined|NaN/);
  if (bad) { console.log('FAIL: найдено', bad[0]); process.exit(1); }
}
console.log('all passed');
