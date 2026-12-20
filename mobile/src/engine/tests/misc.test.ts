import { computeHumanDesign, gateOf } from '../humandesign';
import { computeKabbalah, transliterate } from '../kabbalah';
import { computeNumerology, lifePathNumber, nameNumbers, psychomatrix } from '../numerology';
import { computeMatrix } from '../matrix';
import { planetLongitude } from '../astro';
import type { BirthData } from '../types';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };

check('Ворота 25 на 0° Овна', gateOf(0).gate === 25);
check('Ворота 41 на 302°', gateOf(302.1).gate === 41 && gateOf(302.1).line === 1);
check('Ворота 60 перед 302°', gateOf(301.9).gate === 60 && gateOf(301.9).line === 6);
check('Ворота 1 около 15° Скорпиона… ворота 1 на ~223°', gateOf(223.5).gate === 1, String(gateOf(223.5).gate));
check('Число судьбы 15.06.1990 = 4', lifePathNumber(1990, 6, 15) === 4, String(lifePathNumber(1990, 6, 15)));
check('Число судьбы 29.11.1975 = 8', lifePathNumber(1975, 11, 29) === 8, String(lifePathNumber(1975, 11, 29)));
const pm = psychomatrix(1990, 6, 15);
check('Психоматрица 15.06.1990: рабочие 31,4,29,11', pm.working.join(',') === '31,4,29,11', pm.working.join(','));
check('Имя: «Анна» = 1+6+6+1 = 14 → 5', nameNumbers('Анна').expression === 5);

const b: BirthData = { lastName: 'Иванова', firstName: 'Анна', middleName: 'Сергеевна', gender: 'f',
  date: { y: 1990, m: 6, d: 15 }, time: { h: 10, min: 30 }, place: { name: 'Москва', lat: 55.7558, lon: 37.6173, utcOffset: 4 } };
const hd = computeHumanDesign(b);
const sunB = planetLongitude('sun', new Date(Date.UTC(1990, 5, 15, 6, 30)));
const sunD = planetLongitude('sun', hd.designDate);
const diff = ((sunB - sunD) + 360) % 360;
check('Дизайн: Солнце на 88° раньше', Math.abs(diff - 88) < 1e-3, diff.toFixed(5));
const days = (Date.UTC(1990, 5, 15, 6, 30) - hd.designDate.getTime()) / 86400000;
check('Дизайн ~ 88–92 дня до рождения', days > 86 && days < 93, days.toFixed(1));
console.log('  HD:', hd.type, hd.authority, hd.profile.join('/'), 'centers', hd.defined.join(','), 'channels', hd.channels.map(c => c.gates.join('-')).join(' '));
const k = computeKabbalah(b);
console.log('  Kabbalah:', transliterate('Анна'), k.gematria, k.nameSephirah, k.pathIndex);
check('Каббала: сефира в 0..9', k.nameSephirah >= 0 && k.nameSephirah <= 9 && k.pathIndex >= 0);
const m = computeMatrix(b);
console.log('  Matrix:', m.points.map((p) => `${p.label}=${p.value}`).join(', '));
check('Матрица: A=15, B=6, C=19', m.a === 15 && m.b === 6 && m.c === 19);
const n = computeNumerology(b, new Date(Date.UTC(2026, 11, 20)));
console.log('  Numerology:', JSON.stringify({ ...n, psychomatrix: undefined }));
if (fails) { console.log(`${fails} FAILED`); process.exit(1); } else console.log('all passed');
