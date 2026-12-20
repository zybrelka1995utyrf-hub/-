import { computeReading } from '../synthesis';
import { ashtakoota, computeCompat, factorSpheres, REL_SPHERES, type Relation } from '../compat';
import { pairMonth } from '../compat/forecast';
import type { BirthData } from '../types';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };

// --- Ашта-кута на эталонных сочетаниях ---
const NAK = 360 / 27;
const moon = (nak: number) => {
  const lon = nak * NAK + NAK / 2;
  return { sign: Math.floor(lon / 30), deg: lon % 30, nak };
};
const same = ashtakoota(moon(0), moon(0));
check('Одна накшатра (Ашвини × Ашвини) = 28 (Нади-доша)', same.total === 28, String(same.total));
check('  Нади = 0', same.scores.nadi === 0);
const am = ashtakoota(moon(0), moon(9));
// Варна 1, Вашья 0.5, Тара 3, Йони 2, Майтри 5, Гана 1, Бхакут 0 (5/9), Нади 8
check('Ашвини (жених) × Магха (невеста) = 20.5', am.total === 20.5, JSON.stringify(am.scores));
check('  Бхакут 5/9 = 0', am.scores.bhakoot === 0 && am.info.pairD === '5/9', am.info.pairD);
const rr = ashtakoota(moon(3), moon(12)); // Рохини (Телец) × Хаста (Дева)
check('Рохини × Хаста: Бхакут 5/9 = 0, Нади разные = 8', rr.scores.bhakoot === 0 && rr.scores.nadi === 8, JSON.stringify(rr.scores));
check('Рохини × Хаста: Йони Змея–Буйвол = 1', rr.scores.yoni === 1);
check('Рохини × Хаста: Гана Манушья–Дэва = 5', rr.scores.gana === 5);
// Симметрия по Майтри: Венера–Меркурий — друзья
check('Майтри Телец–Дева (Шукра–Будха, друзья) = 5', rr.scores.maitri === 5);

// --- Полный расчёт ---
const mk = (first: string, g: 'm' | 'f', y: number, m: number, d: number, h: number | null): BirthData => ({
  lastName: 'Тестова', firstName: first, middleName: '', gender: g, date: { y, m, d },
  time: h == null ? null : { h, min: 30 }, place: { name: 'Москва', lat: 55.75, lon: 37.62, utcOffset: 3 },
});
const A = computeReading(mk('Анна', 'f', 1990, 6, 15, 10));
const B = computeReading(mk('Борис', 'm', 1988, 11, 3, 7));
const C = computeReading(mk('Вера', 'f', 2015, 3, 21, null));

for (const rel of ['love', 'friend', 'work', 'family'] as Relation[]) {
  const c = computeCompat(rel === 'family' ? B : A, rel === 'family' ? C : B, rel);
  check(`${rel}: индекс 0–100`, c.index >= 0 && c.index <= 100, `${c.index} ${c.label}`);
  check(`${rel}: сферы своего типа`, c.spheres.length === REL_SPHERES[rel].length && c.spheres.every((s, i) => s.key === REL_SPHERES[rel][i].key));
  check(`${rel}: все 12 систем`, c.systems.length === 12, c.systems.map((s) => s.system).join(','));
  check(`${rel}: в каждой системе есть факторы`, c.systems.every((s) => s.factors.length > 0), c.systems.filter((s) => !s.factors.length).map((s) => s.system).join());
  const allowed = new Set(REL_SPHERES[rel].map((s) => s.key));
  check(`${rel}: факторы влияют только на свои сферы`, c.systems.every((s) => s.factors.every((f) => Object.keys(factorSpheres(f, rel)).every((k) => allowed.has(k as never)))));
  check(`${rel}: текст без «undefined»`, !JSON.stringify(c).includes('undefined') && !JSON.stringify(c).includes('NaN'));
  check(`${rel}: есть итог`, c.summary.length > 40, c.summary);
  if (rel === 'love') {
    check('love: Гуна Милан 0–36', !!c.guna && c.guna.total >= 0 && c.guna.total <= 36, String(c.guna?.total));
    check('love: 8 кут', c.guna!.kootas.length === 8);
    check('love: жених — мужчина (Борис)', c.guna!.groom === 1);
    check('love: в Джйотише показаны все куты', c.systems.find((s) => s.system === 'vedic')!.factors.filter((f) => f.title.includes(' из ')).length === 8);
    check('love: синастрия найдена', c.synastry.length > 0, String(c.synastry.length));
    check('love: сильные стороны и зоны роста', c.strengths.length > 0, `${c.strengths.length}/${c.challenges.length}`);
    console.log('   ', c.index, c.label, c.spheres.map((s) => `${s.label} ${s.score}`).join(', '));
  }
  if (rel === 'work') {
    check('work: «страсть» Венеры и Марса скрыта', !c.systems.find((s) => s.system === 'astrology')!.factors.some((f) => f.title.includes('Венера') && f.title.includes('Марс') && Object.keys(f.spheres).every((k) => k === 'passion')));
    check('work: в Джйотише только 4 общие куты', c.systems.find((s) => s.system === 'vedic')!.factors.filter((f) => f.title.includes(' из ')).length === 4);
  }
}

// Симметрия: индекс не зависит от порядка для дружбы
const ab = computeCompat(A, B, 'friend');
const ba = computeCompat(B, A, 'friend');
check('Дружба: A×B ≈ B×A', Math.abs(ab.index - ba.index) <= 3, `${ab.index} / ${ba.index}`);
// Однополая пара — роли по порядку и пометка
const D = computeReading(mk('Дина', 'f', 1992, 2, 10, 12));
const ad = computeCompat(A, D, 'love');
check('Однополая пара: пометка о ролях в Гуна Милан', !!ad.guna?.roleNote);
// Одинаковые имена различаются
const A2 = computeReading(mk('Анна', 'f', 1993, 8, 1, 9));
check('Одинаковые имена различаются', computeCompat(A, A2, 'friend').names[1] === 'Анна (2)');
// Человек сам с собой — высокая совместимость
const self = computeCompat(A, A, 'friend');
check('Сам с собой — индекс выше среднего', self.index >= 55, String(self.index));

// Прогноз для пары
const place = { name: 'Москва', lat: 55.75, lon: 37.62, offsetAt: () => 3 };
const t0 = Date.now();
const pm = pairMonth(A, B, 2027, 1, place);
check('Прогноз пары: 31 день', pm.days.length === 31);
check('Прогноз пары: индексы 0–100', pm.days.every((d) => d.index >= 0 && d.index <= 100));
check('Прогноз пары: лучшие дни по сферам', pm.bestBySphere.length === 4 && pm.bestBySphere.every((s) => s.days.length === 3));
check('Прогноз пары: совпадение биоритмов 0–100', pm.days.every((d) => d.sync >= 0 && d.sync <= 100));
console.log(`    прогноз пары за ${Date.now() - t0} мс, средний ${pm.average}`);

console.log(fails ? `\n${fails} failed` : '\nall passed');
if (fails) process.exit(1);
