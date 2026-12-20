import { computeReading } from '../synthesis';
import { computeCompat } from '../compat';
import { analyzeSpace, type RoomType } from '../fengshui';
import type { BirthData } from '../types';
import { parseBackup, summarize } from '../../lib/backupFormat';
import { pairShareText, plainFromMarkdown, spaceShareText } from '../../lib/shareText';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };
const throws = (f: () => unknown, re: RegExp) => { try { f(); return false; } catch (e) { return re.test((e as Error).message); } };

// --- Резервная копия ---
const good = {
  app: 'sozvezdie', version: 1, createdAt: '2026-12-20T10:00:00Z',
  items: { 'sozvezdie.profiles.v1': '[{"id":"a"},{"id":"b"}]', 'sozvezdie.pairs.v1': '[{"id":"p"}]', 'sozvezdie.spaces.v1': '[]' },
  plans: { s1: 'AAAA' },
};
const b = parseBackup(JSON.stringify(good));
const s = summarize(b);
check('Копия: сводка', s.profiles === 2 && s.pairs === 1 && s.spaces === 0 && s.plans === 1);
check('Копия: не JSON', throws(() => parseBackup('привет'), /не JSON/));
check('Копия: чужой файл', throws(() => parseBackup('{"app":"other","version":1,"items":{}}'), /не резервная копия/));
check('Копия: новая версия', throws(() => parseBackup(JSON.stringify({ ...good, version: 2 })), /более новой версии/));
check('Копия: чужие ключи', throws(() => parseBackup(JSON.stringify({ ...good, items: { 'evil.key': 'x' } })), /повреждена/));
check('Копия: без планов', Object.keys(parseBackup(JSON.stringify({ ...good, plans: undefined })).plans).length === 0);
check('Копия: битые данные в сводке', summarize({ ...b, items: { 'sozvezdie.profiles.v1': '{oops' } }).profiles === 0);

// --- «Поделиться» ---
const now = new Date(2026, 11, 20, 12);
const pa: BirthData = { lastName: 'Иванова', firstName: 'Анна', middleName: 'Сергеевна', gender: 'f',
  date: { y: 1990, m: 6, d: 15 }, time: { h: 10, min: 30 }, place: { name: 'Москва', lat: 55.7558, lon: 37.6173, tz: 'Europe/Moscow', utcOffset: 4 } };
const pb: BirthData = { ...pa, lastName: 'Петров', firstName: 'Борис', middleName: 'Олегович', gender: 'm', date: { y: 1987, m: 11, d: 3 }, place: { ...pa.place, name: 'Казань' } };
const ra = computeReading(pa, now);
const rb = computeReading(pb, now);
const t = pairShareText(computeCompat(ra, rb, 'love'));
check('Пара: имена и индекс', t.startsWith('Анна и Борис') && /Индекс \d+\/100/.test(t));
check('Пара: без фамилий, дат, мест', !/Иванов|Петров|Москв|Казан|1990|1987/.test(t));
check('Пара: без undefined', !/undefined|NaN/.test(t));
const rooms: RoomType[][] = Array.from({ length: 9 }, () => []);
rooms[7] = ['entrance'];
const sp = analyzeSpace({ facingDeg: 175, facingSide: 'bottom', entranceSide: 'bottom', yearBuilt: 1985, yearMoved: null, useMoved: false, rooms }, [ra], { y: 2026, m: 12, d: 20 });
const st = spaceShareText('Дом', sp);
check('Дом: заголовок и сектора', st.startsWith('Фэн-шуй: Дом') && st.includes('Сильные сектора'));
check('Дом: без undefined', !/undefined|NaN/.test(st));
const md = plainFromMarkdown('## Суть\nВы **сильная**, *тихая*.\n\n- раз\n- два\n\n\n\nКонец');
check('Markdown → текст', md === 'СУТЬ\nВы сильная, тихая.\n\n• раз\n• два\n\nКонец', JSON.stringify(md));

if (fails) {
  console.log(`\n${fails} failed`);
  process.exit(1);
}
console.log('\nall passed');
