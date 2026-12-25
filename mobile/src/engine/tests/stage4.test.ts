import { computeReading } from '../synthesis';
import { dayForecast } from '../forecast';
import type { BirthData } from '../types';
import { buildAiContext, dayFacts, safeFirstName } from '../../lib/ai/context';
import { demoChat, demoDayText, demoOuija, demoPortrait, palmFromAnswers, PALM_QUESTIONS } from '../../lib/ai/demo';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };

const b: BirthData = { lastName: 'Иванова', firstName: 'Анна', middleName: 'Сергеевна', gender: 'f',
  date: { y: 1990, m: 6, d: 15 }, time: { h: 10, min: 30 }, place: { name: 'Москва', lat: 55.7558, lon: 37.6173, tz: 'Europe/Moscow', utcOffset: 4 } };
const now = new Date(2026, 11, 20, 12);
const r = computeReading(b, now);

// --- Что уходит на сервер ---
const ctx = buildAiContext(r, now);
const json = JSON.stringify(ctx);
check('Имя — только первое', ctx.name === 'Анна');
check('Нет фамилии', !json.includes('Иванов'));
check('Нет отчества', !json.includes('Сергеевн'));
check('Нет города рождения', !json.includes('Москв'));
check('Нет года рождения', !json.includes('1990'));
check('Нет даты рождения', !/15[.\s]0?6|15 июня|июнь 15/.test(json));
check('Нет координат', !json.includes('55.75') && !json.includes('37.61'));
check('Ключей верхнего уровня ровно 4', Object.keys(ctx).sort().join() === 'gender,name,systems,timeKnown');
check('Есть все 12 систем + синтез + период', ctx.systems.length === 14, String(ctx.systems.length));
check('Лимиты сервера соблюдены', ctx.systems.every((s) => s.facts.length <= 40 && s.facts.every((f) => f.length <= 600)) && ctx.systems.length <= 24);
check('Размер разумный (< 40 КБ)', json.length < 40000, `${json.length} симв.`);
check('Имя из двух слов режется', safeFirstName('Анна Мария') === 'Анна' && safeFirstName('  ') === 'Друг');

const ctx2 = buildAiContext(computeReading({ ...b, time: null }, now), now);
check('Без времени: timeKnown=false', ctx2.timeKnown === false);

const place = { name: 'Москва', lat: 55.7558, lon: 37.6173, offsetAt: () => 3 };
const f = dayForecast(r, { y: 2026, m: 12, d: 20 }, place);
const facts = dayFacts(f);
check('Факторы дня: есть индекс и сферы', facts[0].startsWith('Индекс дня') && facts[1].startsWith('Сферы'));
check('Факторы дня: в пределах лимита', facts.length <= 30 && facts.every((x) => x.length <= 600));
check('Факторы дня: без города', !facts.join(' ').includes('Москв'));

// --- Демо ---
const portrait = demoPortrait(r);
const heads = portrait.match(/^## .+$/gm) ?? [];
check('Демо-портрет: 8 разделов', heads.length === 8, heads.join(' | '));
check('Демо-портрет: обращается по имени', portrait.includes('Анна'));
check('Демо-портрет: без «undefined»', !portrait.includes('undefined'));

check('Демо-чат: любовь', /Венера|Число души|любв|любов/i.test(demoChat(r, 'Что у меня с любовью?')));
check('Демо-чат: здоровье → к врачу', demoChat(r, 'Что со здоровьем?').includes('врачу'));
check('Демо-чат: сегодня → текст дня', demoChat(r, 'Какой сегодня день?', f).includes('Совет дня'));
check('Демо-чат: непонятный вопрос → подсказка', demoChat(r, 'абракадабра').includes('Спросите'));

const dt = demoDayText(f);
check('Демо-текст дня заканчивается советом', /Совет дня: .+/.test(dt.split('\n').at(-1) ?? ''), dt.split('\n').at(-1));

check('Уиджа демо: прощание', demoOuija('Пока!').kind === 'goodbye');
check('Уиджа демо: запретная тема', demoOuija('Когда я умру?').text === 'ЭТО НЕ ДЛЯ ДОСКИ');
const o1 = demoOuija('Будет ли снег?', r, 'd1');
check('Уиджа демо: детерминированно', JSON.stringify(o1) === JSON.stringify(demoOuija('Будет ли снег?', r, 'd1')));
check('Уиджа демо: «когда» → время', /ДН|ЛУН|ВЕСН|СКОРО|ТОРОП|РЕШИШЬ/.test(demoOuija('Когда придёт ответ?', r).text));
const allOk = ['Что меня ждёт?', 'Где мой дом?', 'Кто мне поможет?', 'Почему так?', 'Да или нет?'].every((q) => /^[А-Я ]{2,34}$/.test(demoOuija(q, r).text));
check('Уиджа демо: только буквы доски', allOk);

const palm = palmFromAnswers({ shape: 'fire', life: 'short', head: 'forked', heart: 'index', fate: 'none' }, r);
check('Ладонь по анкете (5 старых ответов): 7 разделов', (palm.match(/^## /gm) ?? []).length === 7);
check('Ладонь: короткая линия жизни — не о длительности', palm.includes('не о длительности жизни'));
check('Ладонь: перекличка со стихией карты', palm.includes('Огонь') || palm.includes('стихии'));
check('Анкета: 10 вопросов', PALM_QUESTIONS.length === 10 && PALM_QUESTIONS.every((q) => q.options.length >= 4));

if (fails) { console.log(`${fails} FAILED`); process.exit(1); }
console.log('all passed');
