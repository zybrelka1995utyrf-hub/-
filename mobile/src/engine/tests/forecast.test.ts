import { computeReading } from '../synthesis';
import { dayForecast, monthForecast, weekForecast, yearForecast, luckPillars, LunarCache, moonPhase, type ForecastPlace } from '../forecast';
import type { BirthData } from '../types';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };
const b: BirthData = { lastName: 'Иванова', firstName: 'Анна', middleName: 'Сергеевна', gender: 'f', date: { y: 1990, m: 6, d: 15 }, time: { h: 10, min: 30 }, place: { name: 'Москва', lat: 55.7558, lon: 37.6173, utcOffset: 4 } };
const r = computeReading(b, new Date(Date.UTC(2026, 11, 20)));
const place: ForecastPlace = { name: 'Москва', lat: 55.7558, lon: 37.6173, offsetAt: () => 3 };

// Лунный день: 2026-12-09 — новолуние (≈ 00:52 UTC). Через сутки — 2-й лунный день
const t = new Date(Date.UTC(2026, 11, 9, 0, 0));
const ph = moonPhase(new Date(Date.UTC(2026, 11, 9, 1)));
check('Фаза 9.12.2026 ≈ новолуние', ph.index === 0, `${ph.angle.toFixed(1)}° ${ph.name}`);
const lc = new LunarCache(new Date(Date.UTC(2026, 11, 1)), new Date(Date.UTC(2026, 11, 31)), 55.75, 37.62);
const ld1 = lc.lunarDay(new Date(Date.UTC(2026, 11, 9, 2)));
const ld5 = lc.lunarDay(new Date(Date.UTC(2026, 11, 13, 18)));
check('Сразу после новолуния — 1-й лунный день', ld1 === 1, String(ld1));
check('Через ~4.7 сут — 5-й или 6-й лунный день', ld5 === 5 || ld5 === 6, String(ld5));
void t;

let t0 = Date.now();
const d = dayForecast(r, { y: 2026, m: 12, d: 20 }, place);
console.log(`  день: ${Date.now() - t0} мс; ${d.short}`);
console.log('  сферы', JSON.stringify(d.spheres), d.agreement.text);
d.factors.forEach((f) => console.log('   -', f.system, '|', f.title, '|', f.text.slice(0, 110)));
check('Индекс дня в 5..95', d.overall >= 5 && d.overall <= 95);
check('Без undefined/NaN', !/undefined|NaN/.test(JSON.stringify(d)));

t0 = Date.now();
const w = weekForecast(r, { y: 2026, m: 12, d: 14 }, place);
console.log(`  неделя: ${Date.now() - t0} мс; лучший ${w.best.date.d}, худший ${w.worst.date.d}`, w.days.map((x) => x.overall).join(' '));
t0 = Date.now();
const m = monthForecast(r, 2026, 12, place);
console.log(`  месяц: ${Date.now() - t0} мс; ср ${m.average}; личный месяц ${m.personalMonth}; четверти ${m.quarters.map((q) => q.quarter + '@' + q.date.toISOString().slice(5, 10)).join(' ')}`);
m.transits.slice(0, 6).forEach((x) => console.log('   *', x.date.d, x.transit, x.type, x.natal, x.orb.toFixed(2)));
const lds = m.days.map((x) => x.moon.lunarDay);
check('Лунные дни месяца растут и сбрасываются один раз', lds.filter((v, i) => i && v < lds[i - 1]).length === 1, lds.join(','));
check('Новолуние 9.12 и полнолуние 24.12 в списке', m.quarters.some((q) => q.quarter === 0 && q.date.getUTCDate() === 9) && m.quarters.some((q) => q.quarter === 2 && q.date.getUTCDate() === 24));
t0 = Date.now();
const y = yearForecast(r, 2027, place);
console.log(`  год: ${Date.now() - t0} мс; ЛГ ${y.personalYear}; аркан ${y.yearArcana}; соляр ${y.solarReturn.date.toISOString()} ASC ${y.solarReturn.ascSign}; Меркурий R ${y.mercuryRetro.map((p) => `${p.from.m}/${p.from.d}-${p.to.m}/${p.to.d}`).join(', ')}`);
console.log('  месяцы', y.months.map((x) => x.score).join(' '), '| транзиты', y.transits.length);
check('Соляр в июне', y.solarReturn.date.getUTCMonth() === 5);
check('Ретроградный Меркурий 3–4 раза', y.mercuryRetro.length >= 3 && y.mercuryRetro.length <= 4);
const lp = luckPillars(r);
console.log('  такты: старт', lp.startAge, lp.forward ? 'вперёд' : 'назад', lp.pillars.map((p) => p.stem + '/' + p.branch).join(' '));
check('Возраст начала такта 0..10', lp.startAge >= 0 && lp.startAge <= 10.5);
if (fails) { console.log(`${fails} FAILED`); process.exit(1); } else console.log('all passed');
