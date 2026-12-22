import { computeReading } from '../synthesis';
import { buildConsultation, chapterPlain } from '../consult';
import { SIGNS } from '../data/signs';
import { MOON_IN_SIGN, MERCURY_IN_SIGN, VENUS_IN_SIGN, MARS_IN_SIGN, JUPITER_IN_SIGN, SATURN_IN_SIGN, NODE_IN_SIGN, ASC_IN_SIGN, MC_IN_SIGN } from '../data/consult/planetSign';
import { HOUSE_DETAIL, PLANET_IN_HOUSE, SIGN_MANNER, SIGN_RULER } from '../data/consult/houses';
import { PAIR_THEME } from '../data/consult/aspects';
import { PLANET_KEYS } from '../astro';
import type { BirthData } from '../types';
import { speakable, splitForSpeech } from '../../lib/speechText';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };

// --- Полнота данных ---
const tables = { MOON_IN_SIGN, MERCURY_IN_SIGN, VENUS_IN_SIGN, MARS_IN_SIGN, JUPITER_IN_SIGN, SATURN_IN_SIGN, NODE_IN_SIGN, ASC_IN_SIGN, MC_IN_SIGN, HOUSE_DETAIL, SIGN_MANNER };
check('Данные: SIGN_RULER', SIGN_RULER.length === 12);
for (const [k, v] of Object.entries(tables)) check(`Данные: ${k} — 12 записей`, v.length === 12 && v.every((x) => typeof x === 'string' && x.length > 5));
for (const [k, v] of Object.entries(PLANET_IN_HOUSE)) check(`Данные: ${k} в домах`, v.length === 12 && v.every((x, i) => x.includes(['перв', 'втор', 'трет', 'четвёрт', 'пят', 'шест', 'седьм', 'восьм', 'девят', 'десят', 'одиннадцат', 'двенадцат'][i])));
// Узел: южный узел назван правильно (противоположный знак)
check('Данные: южный узел — противоположный знак', NODE_IN_SIGN.every((t, i) => t.includes(SIGNS[(i + 6) % 12].loc)));
// Асцендент и MC названы своим знаком
check('Данные: Асцендент по знакам', ASC_IN_SIGN.every((t, i) => t.includes(SIGNS[i].loc)));
check('Данные: MC по знакам', MC_IN_SIGN.every((t, i) => t.includes(SIGNS[i].loc)));
// Темы аспектов: все пары личных и социальных планет и углов
const pts = [...PLANET_KEYS.filter((k) => k !== 'node'), 'asc', 'mc'];
const missing: string[] = [];
for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
  if ((pts[i] === 'asc' || pts[i] === 'mc') && (pts[j] === 'asc' || pts[j] === 'mc')) continue;
  if (!PAIR_THEME[`${pts[i]}-${pts[j]}`]) missing.push(`${pts[i]}-${pts[j]}`);
}
check('Данные: темы всех пар аспектов', missing.length === 0, missing.join(','));

// --- Консультация ---
const anna: BirthData = { lastName: 'Пример', firstName: 'Анна', middleName: '', gender: 'f', date: { y: 1992, m: 5, d: 14 }, time: { h: 8, min: 30 },
  place: { name: 'Москва', lat: 55.7558, lon: 37.6173, tz: 'Europe/Moscow', utcOffset: 4 } };
const now = new Date(2026, 11, 22, 12);

function validate(label: string, b: BirthData, expectHouses: boolean) {
  const c = buildConsultation(computeReading(b, now));
  const all = c.chapters.map(chapterPlain).join('\n\n');
  check(`${label}: нет undefined/NaN/null`, !/undefined|NaN|null|\[object/.test(all));
  check(`${label}: нет пустых абзацев`, c.chapters.every((ch) => ch.sections.length > 0 && ch.sections.every((s) => s.paras.length > 0 && s.paras.every((p) => p.trim().length > 10))));
  check(`${label}: главы с домами`, c.chapters.some((ch) => ch.id === 'houses') === expectHouses);
  check(`${label}: римских цифр домов нет (для озвучки)`, !/\b(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII) дом/.test(all));
  check(`${label}: фамилия не звучит`, !all.includes(b.lastName));
  check(`${label}: двойных пробелов и «..» нет`, !/ {2}|\.\./.test(all));
  check(`${label}: объём`, c.words > (expectHouses ? 3500 : 2000), `${c.words} слов, ~${c.listenMinutes} мин`);
  const ids = c.chapters.map((x) => x.id);
  check(`${label}: id глав уникальны`, new Set(ids).size === ids.length);
  return c;
}

const c1 = validate('С временем', anna, true);
validate('Без времени', { ...anna, time: null }, false);
// Ещё несколько дат, включая мастер-числа и южное полушарие
validate('Мастер-число 11', { ...anna, date: { y: 1990, m: 2, d: 29 }, time: { h: 23, min: 50 } }, true);
validate('Сидней', { ...anna, date: { y: 1975, m: 11, d: 3 }, place: { name: 'Сидней', lat: -33.87, lon: 151.21, utcOffset: 11 } }, true);
validate('Север', { ...anna, date: { y: 2001, m: 1, d: 1 }, time: { h: 0, min: 5 }, place: { name: 'Мурманск', lat: 68.97, lon: 33.07, utcOffset: 3 } }, true);

// Расчёт числа пути показан и совпадает с итогом
const lp = c1.chapters.find((x) => x.id === 'numerology')!.sections[0];
const r1 = computeReading(anna, now);
check('Нумерология: расчёт пути', lp.paras[1].includes('14 → 1') && lp.paras[1].endsWith(`${r1.numerology.lifePath}.`) || lp.paras[1].includes(`→ ${r1.numerology.lifePath}`), lp.paras[1]);

// --- Подготовка к озвучке ---
check('Озвучка: градусы', speakable('Солнце ☉ в Тельце, 23°. Орб 2,1°. 1°, 11°, 22°.') === 'Солнце в Тельце, 23 градуса. Орб 2,1 градуса. 1 градус, 11 градусов, 22 градуса.', speakable('Солнце ☉ в Тельце, 23°. Орб 2,1°. 1°, 11°, 22°.'));
check('Озвучка: стрелки', speakable('день 14 → 5') === 'день 14, получаем 5');
const longText = 'Предложение номер один. '.repeat(200).trim();
const parts = splitForSpeech(longText, 300);
check('Озвучка: длинный абзац делится', parts.length > 10 && parts.every((x) => x.length <= 300) && parts.join(' ') === longText);
check('Озвучка: короткий не делится', splitForSpeech('Коротко.').length === 1);
const allText = c1.chapters.map(chapterPlain).join(' ');
check('Озвучка: в тексте консультации не остаётся глифов', !/[☉☽☿♀♂♃♄♅♆♇☊♈-♓]/.test(speakable(allText)));

if (process.argv.includes('--print')) console.log(c1.chapters.map(chapterPlain).join('\n\n=====\n\n'));
console.log(fails ? `${fails} failed` : 'all passed');
if (fails) process.exit(1);
