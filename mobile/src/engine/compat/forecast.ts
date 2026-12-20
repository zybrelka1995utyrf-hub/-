import type { Reading } from '../synthesis';
import { SPHERES, type Sphere } from '../data/forecast';
import { dayForecast, type ForecastPlace, type YMD } from '../forecast/day';
import { addDays, cacheFor, daysInMonth } from '../forecast/period';

export interface PairDay {
  date: YMD;
  index: number;
  a: number;
  b: number;
  /** Совпадение биоритмов 0–100 */
  sync: number;
  spheres: Record<Sphere, number>;
  note: string;
}

export interface PairMonth {
  year: number;
  month: number;
  days: PairDay[];
  best: PairDay[];
  worst: PairDay[];
  bestBySphere: { sphere: Sphere; label: string; icon: string; days: PairDay[] }[];
  average: number;
}

const firstName = (r: Reading) => r.birth.firstName.trim().split(/\s+/)[0] || 'Друг';

/** Прогноз для пары на месяц: дни обоих, совпадение биоритмов, лучшие дни по сферам */
export function pairMonth(ra: Reading, rb: Reading, year: number, month: number, place: ForecastPlace): PairMonth {
  const n = daysInMonth(year, month);
  const first = { y: year, m: month, d: 1 };
  const cache = cacheFor(first, { y: year, m: month, d: n }, place);
  const na = firstName(ra);
  const nb = firstName(rb);
  const days: PairDay[] = Array.from({ length: n }, (_, i) => {
    const date = addDays(first, i);
    const fa = dayForecast(ra, date, place, cache);
    const fb = dayForecast(rb, date, place, cache);
    const prod = fa.bio.map((x, k) => x.value * fb.bio[k].value);
    const sync = Math.round(50 + 50 * (prod.reduce((s, x) => s + x, 0) / prod.length));
    const index = Math.round(0.4 * fa.overall + 0.4 * fb.overall + 0.2 * sync);
    const spheres = Object.fromEntries(SPHERES.map((s) => [s.key, Math.round((fa.spheres[s.key] + fb.spheres[s.key]) / 2)])) as Record<Sphere, number>;
    let note: string;
    if (fa.overall >= 62 && fb.overall >= 62) note = 'Удачный день для вас обоих: хорошо планировать общее и встречаться.';
    else if (fa.overall < 42 && fb.overall < 42) note = 'Непростой день для обоих: лучше без важных разговоров, больше отдыха.';
    else if (Math.abs(fa.overall - fb.overall) >= 22) note = `У ${fa.overall < fb.overall ? na : nb} день тяжелее — будьте бережнее и не требуйте многого.`;
    else if (sync >= 75) note = 'Ритмы совпадают: легко понимать друг друга без слов.';
    else if (sync <= 25) note = 'Ритмы расходятся: одному хочется действовать, другому — покоя. Договаривайтесь о темпе.';
    else note = 'Ровный день: многое зависит от ваших планов.';
    return { date, index, a: fa.overall, b: fb.overall, sync, spheres, note };
  });
  const sorted = [...days].sort((x, y) => y.index - x.index);
  const pick: Sphere[] = ['love', 'communication', 'work', 'money'];
  return {
    year,
    month,
    days,
    best: sorted.slice(0, 3),
    worst: sorted.slice(-3).reverse(),
    bestBySphere: pick.map((s) => {
      const meta = SPHERES.find((x) => x.key === s)!;
      return { sphere: s, label: meta.label, icon: meta.icon, days: [...days].sort((x, y) => y.spheres[s] - x.spheres[s]).slice(0, 3) };
    }),
    average: Math.round(days.reduce((s, d) => s + d.index, 0) / n),
  };
}
