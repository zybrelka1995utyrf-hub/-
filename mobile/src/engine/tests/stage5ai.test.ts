import { computeReading } from '../synthesis';
import { computeCompat } from '../compat';
import { analyzeSpace, type RoomType } from '../fengshui';
import type { BirthData } from '../types';
import { pairPayload, demoPairPortrait } from '../../lib/ai/pairContext';
import { homePayload, demoHomeText } from '../../lib/ai/homeContext';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };

const now = new Date(2026, 11, 20, 12);
const a: BirthData = { lastName: 'Иванова', firstName: 'Анна', middleName: 'Сергеевна', gender: 'f',
  date: { y: 1990, m: 6, d: 15 }, time: { h: 10, min: 30 }, place: { name: 'Москва', lat: 55.7558, lon: 37.6173, tz: 'Europe/Moscow', utcOffset: 4 } };
const b: BirthData = { lastName: 'Петров', firstName: 'Борис Олегович', middleName: 'Олегович', gender: 'm',
  date: { y: 1987, m: 11, d: 3 }, time: null, place: { name: 'Казань', lat: 55.79, lon: 49.12, tz: 'Europe/Moscow', utcOffset: 3 } };
const ra = computeReading(a, now);
const rb = computeReading(b, now);

// Те же ограничения, что проверяет сервер
const serverOk = (sections: { title: string; facts: string[] }[]) =>
  sections.length > 0 && sections.length <= 30 && sections.every((s) => s.title.length <= 80 && s.facts.length <= 40 && s.facts.every((f) => f.length <= 600));
const noPii = (json: string) =>
  !/Иванов|Сергеевн|Петров|Олегович|Москв|Казан|1990|1987|55\.7|37\.61|49\.12/.test(json) && !/15 июня|3 ноября/.test(json);

for (const rel of ['love', 'friend', 'work', 'family'] as const) {
  const c = computeCompat(ra, rb, rel);
  const p = pairPayload(c, [a.firstName, b.firstName]);
  const json = JSON.stringify(p);
  check(`Пара (${rel}): имена — только первые`, p.context.names[0] === 'Анна' && p.context.names[1] === 'Борис', p.context.names.join());
  check(`Пара (${rel}): без фамилий, дат и мест`, noPii(json));
  check(`Пара (${rel}): лимиты сервера`, serverOk(p.context.sections) && p.context.relation.length <= 40, String(p.context.sections.length));
  check(`Пара (${rel}): размер < 60 КБ`, json.length < 60000, String(json.length));
  const demo = demoPairPortrait(c);
  check(`Пара (${rel}): демо-портрет`, demo.includes('## Суть союза') && demo.includes('Анна') && !/undefined|NaN/.test(demo));
}

const rooms: RoomType[][] = Array.from({ length: 9 }, () => []);
rooms[7] = ['entrance'];
rooms[0] = ['bedroom'];
rooms[2] = ['kitchen'];
const sp = analyzeSpace({ facingDeg: 175, facingSide: 'bottom', entranceSide: 'bottom', yearBuilt: 1985, yearMoved: 2021, useMoved: false, rooms }, [ra, rb], { y: 2026, m: 12, d: 20 });
const hp = homePayload(sp, 'Квартира', sp.bagua.map((z) => z.name));
const hjson = JSON.stringify(hp);
check('Дом: жильцы — первые имена', hp.context.residents.join() === 'Анна,Борис', hp.context.residents.join());
check('Дом: без фамилий, дат и мест', noPii(hjson));
check('Дом: лимиты сервера', serverOk(hp.context.sections), String(hp.context.sections.length));
check('Дом: 9 секторов и Ба Гуа', hp.context.sections.filter((s) => s.title.startsWith('Сектор')).length === 9 && hp.context.sections.some((s) => s.title.includes('западная школа')));
check('Дом: комнаты в данных', hjson.includes('Вход') && hjson.includes('Спальня'));
const hd = demoHomeText(sp);
check('Дом: демо-разбор', hd.includes('## Главное') && hd.includes('## Жильцы') && !/undefined|NaN/.test(hd));
const sp0 = analyzeSpace({ facingDeg: 10, facingSide: 'top', entranceSide: 'bottom', yearBuilt: null, yearMoved: null, useMoved: false, rooms }, [], { y: 2026, m: 12, d: 20 });
const hp0 = homePayload(sp0, 'Офис');
check('Дом без года и жильцов: валидный запрос', serverOk(hp0.context.sections) && hp0.context.residents.length === 0);
check('Дом без года: демо без ошибок', !/undefined|NaN/.test(demoHomeText(sp0)));

if (fails) {
  console.log(`\n${fails} failed`);
  process.exit(1);
}
console.log('\nall passed');
