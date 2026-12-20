import { computeReading } from '../synthesis';
import {
  analyzeSpace, annualInfo, baguaCells, cellSectors, flyingStarChart, fly, homeDates, mountainOf, periodOf, solarCalendar,
  NORTH_UP_GRID, FLY_ORDER, type Sector,
} from '../fengshui';
import { dayPillarOf } from '../forecast/day';
import type { BirthData } from '../types';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };
const chartStr = (c: Record<Sector, number>) => FLY_ORDER.map((s) => `${s}${c[s]}`).join(' ');

// Периоды
check('Период 2003 = 7', periodOf(2003) === 7);
check('Период 2004 = 8', periodOf(2004) === 8);
check('Период 2024 = 9', periodOf(2024) === 9);
check('Период 1990 = 7', periodOf(1990) === 7);
check('Период 1964 = 6', periodOf(1964) === 6);

// Горы
check('180° — У (Ю2)', mountainOf(180).name === 'У' && mountainOf(180).palace === 'Ю');
check('0° — Цзы (С2)', mountainOf(0).name === 'Цзы');
check('340° — Жэнь (С1)', mountainOf(340).name === 'Жэнь');
check('210° — Вэй (ЮЗ1)', mountainOf(210).name === 'Вэй');
check('45° — Гэнь (СВ2)', mountainOf(45).name === 'Гэнь');

// Базовый квадрат
check('Ло Шу: 5 в центре вперёд', chartStr(fly(5)) === 'Ц5 СЗ6 З7 СВ8 Ю9 С1 ЮЗ2 В3 ЮВ4', chartStr(fly(5)));

// Период 8, фасад Ю2 (У) — «двойная звезда у фасада»
const p8s = flyingStarChart(8, 180);
check('П8 Ю2: гора', chartStr(p8s.mountain) === 'Ц4 СЗ5 З6 СВ7 Ю8 С9 ЮЗ1 В2 ЮВ3', chartStr(p8s.mountain));
check('П8 Ю2: вода', chartStr(p8s.water) === 'Ц3 СЗ2 З1 СВ9 Ю8 С7 ЮЗ6 В5 ЮВ4', chartStr(p8s.water));
check('П8 Ю2: двойная у фасада', p8s.formations.some((f) => f.key === 'double-facing'));
// Период 8, фасад С2 — «двойная у тыла»
check('П8 С2: двойная у тыла', flyingStarChart(8, 0).formations.some((f) => f.key === 'double-sitting'));
// Период 8, тыл Вэй, фасад Чоу (30°) — Ван Шань Ван Шуй
const p8w = flyingStarChart(8, 30);
check('П8 СВ1 (фасад Чоу): Ван Шань Ван Шуй', p8w.formations.some((f) => f.key === 'wsws'), p8w.formations.map((f) => f.key).join());
// Период 8, тыл Кунь, фасад Гэнь (45°) — Шан Шань Ся Шуй
const p8k = flyingStarChart(8, 45);
check('П8 СВ2 (фасад Гэнь): «гора в воде»', p8k.formations.some((f) => f.key === 'reversed'), p8k.formations.map((f) => f.key).join());
// Период 9, фасад Ю2 — двойная у тыла
const p9s = flyingStarChart(9, 180);
check('П9 Ю2: гора (5 назад)', chartStr(p9s.mountain) === 'Ц5 СЗ4 З3 СВ2 Ю1 С9 ЮЗ8 В7 ЮВ6', chartStr(p9s.mountain));
check('П9 Ю2: двойная у тыла', p9s.formations.some((f) => f.key === 'double-sitting'));
// Предупреждение о границе
check('Граница секторов — предупреждение', flyingStarChart(9, 157.8).warnings.length > 0);
check('Середина горы — без предупреждения', flyingStarChart(9, 180).warnings.length === 0);

// Годовые звёзды
const y26 = annualInfo(2026);
check('2026: звезда года 1', y26.star === 1);
check('2026: Жёлтая Пятёрка на юге', y26.fiveYellow === 'Ю');
check('2026: Три Убийства — север', y26.threeKillings === 'С');
check('2026: Тай Суй — юг (Лошадь)', y26.taiSui === 'Ю' && y26.animal === 'Лошадь');
const y27 = annualInfo(2027);
check('2027: звезда года 9, Пятёрка на севере', y27.star === 9 && y27.fiveYellow === 'С');
check('2027: Три Убийства — запад (Коза)', y27.threeKillings === 'З');
check('Солнечный год: 20.01.2027 → 2026', solarCalendar({ y: 2027, m: 1, d: 20 }).solarYear === 2026);
check('Солнечный год: 10.02.2027 → 2027', solarCalendar({ y: 2027, m: 2, d: 10 }).solarYear === 2027);
check('Месяц Тигра с Ли Чунь', solarCalendar({ y: 2027, m: 2, d: 10 }).monthBranch === 2);

// Сетка плана
check('Фасад на юг снизу → север сверху', cellSectors(180, 'bottom').join() === NORTH_UP_GRID.join(), cellSectors(180, 'bottom').join());
check('Фасад на восток справа → север сверху', cellSectors(90, 'right').join() === NORTH_UP_GRID.join());
const rot = cellSectors(200, 'bottom');
check('Поворот 20°: 8 разных направлений', new Set(rot.filter((x) => x !== 'Ц')).size === 8, rot.join());
check('Ба Гуа: вход снизу — «Карьера» внизу по центру', baguaCells('bottom')[7].name === 'Карьера');
check('Ба Гуа: вход сверху — «Карьера» вверху', baguaCells('top')[1].name === 'Карьера' && baguaCells('top')[0].name.startsWith('Помощники'));
check('Ба Гуа: вход слева — «Знания» слева вверху', baguaCells('left')[0].name === 'Знания' && baguaCells('left')[2].name === 'Богатство');

// Тун Шу
let ok = true;
for (let d = 6; d <= 28; d++) {
  const date = { y: 2024, m: 2, d };
  if (dayPillarOf(date).branch === 2) ok = ok && homeDates('move', [], date, 1)[0].officer === 0;
}
check('Тун Шу: день Тигра в месяце Тигра — «Установление»', ok);

// Полный анализ
const mk = (first: string, g: 'm' | 'f', y: number, m: number, d: number): BirthData => ({
  lastName: 'Тест', firstName: first, middleName: '', gender: g, date: { y, m, d }, time: { h: 12, min: 0 },
  place: { name: 'Москва', lat: 55.75, lon: 37.62, utcOffset: 3 },
});
const A = computeReading(mk('Анна', 'f', 1990, 6, 15));
const B = computeReading(mk('Борис', 'm', 1988, 11, 3));
const rooms = Array.from({ length: 9 }, () => [] as never[]) as unknown as Parameters<typeof analyzeSpace>[0]['rooms'];
rooms[7] = ['entrance'];
rooms[0] = ['bedroom'];
rooms[2] = ['kitchen'];
rooms[6] = ['bath'];
const sp = analyzeSpace({ facingDeg: 175, facingSide: 'bottom', entranceSide: 'bottom', yearBuilt: 1985, yearMoved: 2021, useMoved: false, rooms }, [A, B], { y: 2026, m: 12, d: 20 });
check('Анализ: карта по году постройки (период 7)', sp.chart?.period === 7 && sp.chartBasis === 'built');
check('Анализ: альтернативная карта по въезду (период 8)', sp.altChart?.period === 8);
check('Анализ: 9 секторов', sp.sectors.length === 9);
check('Анализ: у секторов есть пояснения', sp.sectors.filter((s) => s.notes.length > 0).length >= 6);
check('Анализ: два жильца в Восьми дворцах', sp.mansions.people.length === 2 && sp.mansions.shared.length === 8);
check('Анализ: заметки о комнатах', sp.roomNotes.length > 0, String(sp.roomNotes.length));
check('Анализ: без undefined/NaN', !JSON.stringify(sp).includes('undefined') && !JSON.stringify(sp).includes('NaN'));
const sp2 = analyzeSpace({ facingDeg: 175, facingSide: 'bottom', entranceSide: 'bottom', yearBuilt: 1985, yearMoved: 2021, useMoved: true, rooms }, [A], { y: 2026, m: 12, d: 20 });
check('Анализ: переключение на год въезда', sp2.chart?.period === 8 && sp2.altChart?.period === 7);
const sp3 = analyzeSpace({ facingDeg: 175, facingSide: 'bottom', entranceSide: 'bottom', yearBuilt: null, yearMoved: null, useMoved: false, rooms }, [], { y: 2026, m: 12, d: 20 });
check('Анализ без года: без карты, но с годовыми звёздами', sp3.chart === null && sp3.summary.length >= 2);

const dates = homeDates('move', [A, B], { y: 2027, m: 1, d: 1 }, 60);
check('Даты: 60 дней', dates.length === 60);
check('Даты: есть хорошие и плохие', dates.some((d) => d.label === 'good') && dates.some((d) => d.label === 'avoid'));
check('Даты: учтены столкновения с жильцами', dates.some((d) => d.notes.some((n) => n.includes('столкновения'))));
console.log('   ', sp.summary.join('\n    '));

console.log(fails ? `\n${fails} failed` : '\nall passed');
if (fails) process.exit(1);
