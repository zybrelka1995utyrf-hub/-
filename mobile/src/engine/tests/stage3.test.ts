import { lahiri, computeVedic, navamsaOf, vimshottari } from '../vedic';
import { kinOf, kinName, oracleOf, makeKin, thirteenMoon, computeTzolkin } from '../tzolkin';
import { yearStar, monthStar, computeNineStar } from '../ninestar';
import { computeLoShu } from '../loshu';
import { computeAstrology } from '../astro';
import { computeBazi } from '../chinese';
import { DASHA_YEARS } from '../data/vedic';
import type { BirthData } from '../types';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };

// --- Джйотиш ---
const a0 = lahiri(new Date(Date.UTC(2000, 0, 1, 12)));
check('Лахири J2000 ≈ 23°51′', Math.abs(a0 - 23.857) < 0.01, a0.toFixed(4));
const a26 = lahiri(new Date(Date.UTC(2026, 0, 1)));
check('Лахири 2026 ≈ 24°13′', Math.abs(a26 - 24.22) < 0.02, a26.toFixed(4));
check('Навамша: 0° Тельца → Козерог', navamsaOf(30.1) === 9);
check('Навамша: 0° Близнецов → Весы', navamsaOf(60.1) === 6);
check('Навамша: 29° Рака → Рыбы', navamsaOf(119.9) === 11);
const ds = vimshottari(0.5, new Date(Date.UTC(2000, 0, 1)));
const total = ds.slice(0, 9).reduce((s, d) => s + (d.end.getTime() - d.start.getTime()), 0) / (365.25 * 86400000);
check('Вимшоттари: 9 даш = 120 лет', Math.abs(total - 120) < 1e-6, total.toFixed(3));
check('Первая даша от Ашвини — Кету', ds[0].lord === 'ketu');
check('Антардаши заполняют махадашу', Math.abs(ds[1].antar[8].end.getTime() - ds[1].end.getTime()) < 1000 && ds[1].antar[0].lord === ds[1].lord);
const days = (ds[0].end.getTime() - ds[0].start.getTime()) / 86400000 / 365.25;
check('Кету 7 лет', Math.abs(days - DASHA_YEARS.ketu) < 1e-6);

const b: BirthData = { lastName: 'Иванова', firstName: 'Анна', middleName: '', gender: 'f',
  date: { y: 1990, m: 6, d: 15 }, time: { h: 10, min: 30 }, place: { name: 'Москва', lat: 55.7558, lon: 37.6173, utcOffset: 4 } };
const astro = computeAstrology(b);
const v = computeVedic(b, astro);
const sunTrop = astro.planets[0].lon;
const sunSid = v.planets[0].lon;
check('Сидерическое Солнце = тропическое − аянамша', Math.abs(((sunTrop - sunSid + 360) % 360) - v.ayanamsa) < 1e-9);
check('Солнце 15.06.1990 сидерически в начале Близнецов', v.planets[0].sign === 2 && v.planets[0].deg < 1.5, v.planets[0].deg.toFixed(2));
check('Кету напротив Раху', Math.abs(((v.planets[8].lon - v.planets[7].lon + 360) % 360) - 180) < 1e-9);
const now = new Date();
check('Текущая даша найдена', v.dashas.some((d) => now >= d.start && now < d.end));
console.log('  лагна', v.lagnaSign, 'накшатра Луны', v.moonNakshatra, 'пада', v.moonPada, 'йоги', v.yogas.map((y) => y.key).join(','), 'мангал', JSON.stringify(v.mangalDosha));
const v2 = computeVedic({ ...b, time: null }, computeAstrology({ ...b, time: null }));
check('Без времени: нет лагны и домов', v2.lagna == null && v2.planets.every((p) => p.house == null));

// --- Цолькин (Дримспелл) ---
check('26.07.2013 — кин 164', kinOf(2013, 7, 26).kin === 164, kinName(kinOf(2013, 7, 26)));
check('21.12.2012 — кин 207', kinOf(2012, 12, 21).kin === 207, kinName(kinOf(2012, 12, 21)));
check('26.07.2014 — кин 9', kinOf(2014, 7, 26).kin === 9);
check('26.07.2019 — кин 14 (Белый Магнитный Волшебник)', kinOf(2019, 7, 26).kin === 14, kinName(kinOf(2019, 7, 26)));
check('29.02 = 28.02', kinOf(2016, 2, 29).kin === kinOf(2016, 2, 28).kin);
check('1.03.2016 = 28.02.2016 + 1', kinOf(2016, 3, 1).kin === kinOf(2016, 2, 28).kin + 1);
check('24.01.1939 — кин 11 (Синяя Спектральная Обезьяна)', kinOf(1939, 1, 24).kin === 11, kinName(kinOf(1939, 1, 24)));
check('Имя кина 164: «Жёлтое Галактическое Семя»', kinName(makeKin(164)) === 'Жёлтое Галактическое Семя', kinName(makeKin(164)));
check('Имя кина 18: «Белое Обертонное Зеркало»', kinName(makeKin(18)) === 'Белое Обертонное Зеркало', kinName(makeKin(18)));
check('Имя кина 4: «Жёлтое Самосуществующее Семя»', kinName(makeKin(4)) === 'Жёлтое Самосуществующее Семя', kinName(makeKin(4)));
check('Имя кина 3: «Синяя Электрическая Ночь»', kinName(makeKin(3)) === 'Синяя Электрическая Ночь', kinName(makeKin(3)));
const o1 = oracleOf(makeKin(1));
check('Оракул кина 1: ведущий 1, аналог 131, антипод 131?', o1.guide.kin === 1 && o1.analog.seal === 18 && o1.antipode.seal === 11 && o1.occult.kin === 260,
  `${o1.guide.kin} ${o1.analog.kin} ${o1.antipode.kin} ${o1.occult.kin}`);
const o2 = oracleOf(makeKin(2));
check('Ведущий кина 2 — Белый Волшебник', o2.guide.seal === 14 && o2.guide.tone === 2);
check('Скрытая сила: печати в сумме 21, тоны 14', [makeKin(77), makeKin(200)].every((k) => { const o = oracleOf(k); return o.occult.seal + k.seal === 21 && o.occult.tone + k.tone === 14; }));
const m13 = thirteenMoon(2026, 7, 25);
check('25 июля — день вне времени', m13.dayOutOfTime);
const m13b = thirteenMoon(2026, 8, 23);
check('23 августа — 1 день 2-й луны', m13b.moon === 2 && m13b.day === 1, `${m13b.moon}/${m13b.day}`);
const tz = computeTzolkin(b);
console.log('  15.06.1990:', tz.kin.kin, tz.name, 'волна', tz.wavespell, 'замок', tz.castle, 'семья', tz.family);

// --- Девять звёзд Ки ---
check('1990 — звезда 1', yearStar(1990) === 1);
check('2000 — звезда 9', yearStar(2000) === 9);
check('2026 — звезда 1', yearStar(2026) === 1);
check('2024 — звезда 3', yearStar(2024) === 3);
check('Февраль года 1 — 8', monthStar(1, 0) === 8);
check('Февраль года 5 — 2', monthStar(5, 0) === 2);
check('Февраль года 9 — 5', monthStar(9, 0) === 5);
const ns = computeNineStar(b, computeBazi(b));
check('15.06.1990: 1-4-9', `${ns.year}-${ns.month}-${ns.tower}` === '1-4-9', `${ns.year}-${ns.month}-${ns.tower}`);
const ns2 = computeNineStar({ ...b, date: { y: 1990, m: 1, d: 20 } }, computeBazi({ ...b, date: { y: 1990, m: 1, d: 20 } }));
check('20.01.1990 — ещё год 1989 (звезда 2)', ns2.year === 2, String(ns2.year));

// --- Ло Шу ---
const ls = computeLoShu(b);
check('Ло Шу 15.06.1990: цифры 1×2, 5, 6, 9×2', ls.counts[1] === 2 && ls.counts[5] === 1 && ls.counts[6] === 1 && ls.counts[9] === 2);
check('Водитель 6, проводник 4', ls.driver === 6 && ls.conductor === 4, `${ls.driver} ${ls.conductor}`);
console.log('  полные', ls.full.join(','), 'пустые', ls.empty.join(','), 'нет цифр', ls.missing.join(','));

if (fails) { console.log(`${fails} FAILED`); process.exit(1); }
console.log('all passed');
