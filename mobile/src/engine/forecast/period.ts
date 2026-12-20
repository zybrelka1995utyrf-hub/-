import * as Astronomy from 'astronomy-engine';
import type { Reading } from '../synthesis';
import { computeHouses, houseOf, planetLongitude, signOf, type PlanetKey } from '../astro';
import { BRANCHES, STEMS } from '../data/chinese';
import { ARCANA } from '../data/arcana';
import { SPHERES, type Sphere } from '../data/forecast';
import { birthUtc, digitSum, norm360, reduce22 } from '../util';
import { LunarCache, moonQuarters } from './lunar';
import { dashaAt, type DashaPeriod, type MahaDasha } from '../vedic';
import { personalYearKin, type Kin } from '../tzolkin';
import {
  dayForecast, elementRelation, isRetrograde, middayUtc, personalMonthNum, personalYearNum, transitAspects,
  type DayForecast, type ForecastPlace, type TransitAspect, type YMD,
} from './day';

export const addDays = (d: YMD, n: number): YMD => {
  const t = new Date(Date.UTC(d.y, d.m - 1, d.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};
export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** День недели: 0 — понедельник */
export const weekday = (d: YMD) => (new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDay() + 6) % 7;

export function cacheFor(from: YMD, to: YMD, place: ForecastPlace) {
  return new LunarCache(middayUtc(from, place), new Date(middayUtc(to, place).getTime() + 86400_000), place.lat, place.lon);
}

// ---------------- Неделя ----------------

export interface WeekForecast {
  days: DayForecast[];
  best: DayForecast;
  worst: DayForecast;
  sphereBest: { sphere: Sphere; day: DayForecast }[];
  average: number;
}

export function weekForecast(r: Reading, start: YMD, place: ForecastPlace): WeekForecast {
  const end = addDays(start, 6);
  const cache = cacheFor(start, end, place);
  const days = Array.from({ length: 7 }, (_, i) => dayForecast(r, addDays(start, i), place, cache));
  const sorted = [...days].sort((a, b) => b.overall - a.overall);
  return {
    days,
    best: sorted[0],
    worst: sorted[sorted.length - 1],
    sphereBest: SPHERES.map((s) => ({ sphere: s.key, day: days.reduce((a, b) => (b.spheres[s.key] > a.spheres[s.key] ? b : a)) })),
    average: Math.round(days.reduce((a, b) => a + b.overall, 0) / 7),
  };
}

// ---------------- Точные транзиты за период ----------------

export interface ExactTransit extends TransitAspect {
  date: YMD;
}

/** Ищет даты точных аспектов (минимум орбиса < 1°) медленнее Луны за период */
export function exactTransits(r: Reading, from: YMD, days: number, place: ForecastPlace, keys: PlanetKey[], step = 1): ExactTransit[] {
  const seen = new Map<string, ExactTransit>();
  let prev = new Map<string, number>();
  let prevPrev = new Map<string, number>();
  let prevItem = new Map<string, TransitAspect>();
  for (let i = 0; i <= days; i += step) {
    const date = addDays(from, i);
    const list = transitAspects(r, middayUtc(date, place), keys, 1.2);
    const cur = new Map<string, number>();
    const curItem = new Map<string, TransitAspect>();
    for (const a of list) {
      const key = `${a.transit}|${a.natal}|${a.type}`;
      cur.set(key, a.orb);
      curItem.set(key, a);
    }
    // локальный минимум на предыдущем шаге
    for (const [key, o] of prev) {
      const before = prevPrev.get(key) ?? Infinity;
      const after = cur.get(key) ?? Infinity;
      if (o <= before && o <= after && o < 1 && !seen.has(`${key}|${i}`)) {
        const it = prevItem.get(key)!;
        seen.set(`${key}|${i}`, { ...it, date: addDays(from, i - step) });
      }
    }
    prevPrev = prev;
    prev = cur;
    prevItem = curItem;
  }
  return [...seen.values()].sort((a, b) => Date.UTC(a.date.y, a.date.m - 1, a.date.d) - Date.UTC(b.date.y, b.date.m - 1, b.date.d));
}

// ---------------- Месяц ----------------

export interface MonthForecast {
  year: number;
  month: number;
  days: DayForecast[];
  personalMonth: number;
  quarters: { date: Date; quarter: number }[];
  transits: ExactTransit[];
  best: DayForecast[];
  worst: DayForecast[];
  average: number;
}

export function monthForecast(r: Reading, year: number, month: number, place: ForecastPlace): MonthForecast {
  const n = daysInMonth(year, month);
  const first = { y: year, m: month, d: 1 };
  const last = { y: year, m: month, d: n };
  const cache = cacheFor(first, last, place);
  const days = Array.from({ length: n }, (_, i) => dayForecast(r, addDays(first, i), place, cache));
  const sorted = [...days].sort((a, b) => b.overall - a.overall);
  const from = new Date(Date.UTC(year, month - 1, 1) - place.offsetAt(first) * 3600_000);
  const to = new Date(Date.UTC(year, month, 1) - place.offsetAt(last) * 3600_000);
  return {
    year,
    month,
    days,
    personalMonth: personalMonthNum(r, year, month),
    quarters: moonQuarters(from, to),
    transits: exactTransits(r, addDays(first, -1), n + 1, place, ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'])
      .filter((x) => x.date.m === month && x.date.y === year),
    best: sorted.slice(0, 3),
    worst: sorted.slice(-3).reverse(),
    average: Math.round(days.reduce((a, b) => a + b.overall, 0) / n),
  };
}

// ---------------- Год ----------------

export interface LuckPillar {
  stem: number;
  branch: number;
  ageFrom: number;
  ageTo: number;
}

/** Десятилетние такты удачи Ба Цзы */
export function luckPillars(r: Reading): { forward: boolean; startAge: number; pillars: LuckPillar[] } {
  const yang = STEMS[r.bazi.year.stem].yang;
  const forward = (yang && r.birth.gender === 'm') || (!yang && r.birth.gender === 'f');
  const birth = birthUtc(r.birth);
  const L = planetLongitude('sun', birth);
  const prevLon = norm360(Math.floor((L - 15) / 30) * 30 + 15);
  const nextLon = norm360(prevLon + 30);
  const term = forward
    ? Astronomy.SearchSunLongitude(nextLon, birth, 40)!.date
    : Astronomy.SearchSunLongitude(prevLon, new Date(birth.getTime() - 40 * 86400_000), 41)!.date;
  const days = Math.abs(term.getTime() - birth.getTime()) / 86400_000;
  const startAge = Math.round((days / 3) * 10) / 10;
  let idx = 0;
  for (let n = 0; n < 60; n++) if (n % 10 === r.bazi.month.stem && n % 12 === r.bazi.month.branch) idx = n;
  const pillars: LuckPillar[] = Array.from({ length: 8 }, (_, k) => {
    const n = (((idx + (forward ? k + 1 : -(k + 1))) % 60) + 60) % 60;
    return { stem: n % 10, branch: n % 12, ageFrom: startAge + 10 * k, ageTo: startAge + 10 * (k + 1) };
  });
  return { forward, startAge, pillars };
}

export interface SlowPlanetYear {
  planet: 'jupiter' | 'saturn';
  start: { sign: number; house: number | null };
  end: { sign: number; house: number | null };
  retroStart: boolean;
}

export interface YearForecast {
  year: number;
  personalYear: number;
  yearArcana: number;
  yearPillar: { stem: number; branch: number; relation: string; clashYear: boolean; clashDay: boolean };
  luck: { current: LuckPillar | null; next: LuckPillar | null; startAge: number; forward: boolean };
  slow: SlowPlanetYear[];
  transits: ExactTransit[];
  mercuryRetro: { from: YMD; to: YMD }[];
  solarReturn: { date: Date; ascSign: number | null; sunHouse: number | null; moonSign: number };
  months: { month: number; score: number; personalMonth: number }[];
  /** Даши Вимшоттари, действующие в этом году */
  dashas: { maha: MahaDasha; antar: DashaPeriod[] }[];
  /** Личные кины года жизни: до дня рождения и после */
  kins: { from: YMD; kin: Kin }[];
}

export function yearForecast(r: Reading, year: number, place: ForecastPlace): YearForecast {
  const jan1 = { y: year, m: 1, d: 1 };
  const dec31 = { y: year, m: 12, d: 31 };
  const cusps = r.astro.cusps;
  const pos = (k: PlanetKey, d: YMD) => {
    const lon = planetLongitude(k, middayUtc(d, place));
    return { sign: signOf(lon), house: cusps ? houseOf(lon, cusps) : null };
  };
  const slow: SlowPlanetYear[] = (['jupiter', 'saturn'] as const).map((k) => ({
    planet: k,
    start: pos(k, jan1),
    end: pos(k, dec31),
    retroStart: isRetrograde(k, middayUtc(jan1, place)),
  }));

  // Ретроградный Меркурий
  const mercuryRetro: { from: YMD; to: YMD }[] = [];
  let cur: YMD | null = null;
  for (let i = 0; i <= 365; i++) {
    const d = { ...jan1, d: 1 + i } as YMD;
    const date = new Date(Date.UTC(year, 0, 1 + i));
    if (date.getUTCFullYear() !== year) break;
    const ymd = { y: year, m: date.getUTCMonth() + 1, d: date.getUTCDate() };
    void d;
    const retro = isRetrograde('mercury', middayUtc(ymd, place));
    if (retro && !cur) cur = ymd;
    if (!retro && cur) {
      mercuryRetro.push({ from: cur, to: addDays(ymd, -1) });
      cur = null;
    }
  }
  if (cur) mercuryRetro.push({ from: cur, to: dec31 });

  // Соляр: возвращение Солнца на натальную долготу
  const natalSun = r.astro.planets[0].lon;
  const approx = new Date(Date.UTC(year, r.birth.date.m - 1, r.birth.date.d) - 5 * 86400_000);
  const sr = Astronomy.SearchSunLongitude(natalSun, approx, 12)!.date;
  let ascSign: number | null = null;
  let sunHouse: number | null = null;
  if (r.astro.timeKnown) {
    const h = computeHouses(sr, place.lat, place.lon);
    ascSign = signOf(h.asc);
    sunHouse = houseOf(natalSun, h.cusps);
  }

  // Ба Цзы: столп года и такты удачи
  const ys = (((year - 4) % 10) + 10) % 10;
  const yb = (((year - 4) % 12) + 12) % 12;
  const dm = STEMS[r.bazi.dayMaster].element;
  const lp = luckPillars(r);
  const age = year + 0.5 - (r.birth.date.y + (r.birth.date.m - 1) / 12);
  const ci = lp.pillars.findIndex((p) => age >= p.ageFrom && age < p.ageTo);

  // Индекс по месяцам: выборка дней
  const cache = cacheFor(jan1, dec31, place);
  const months = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1;
    const sample = [2, 8, 14, 20, 26].map((d) => dayForecast(r, { y: year, m, d }, place, cache).overall);
    return { month: m, score: Math.round(sample.reduce((a, b) => a + b, 0) / sample.length), personalMonth: personalMonthNum(r, year, m) };
  });

  return {
    year,
    personalYear: personalYearNum(r, year),
    yearArcana: reduce22(r.birth.date.d + r.birth.date.m + digitSum(year)),
    yearPillar: {
      stem: ys,
      branch: yb,
      relation: elementRelation(dm, STEMS[ys].element),
      clashYear: Math.abs(yb - r.bazi.year.branch) === 6,
      clashDay: Math.abs(yb - r.bazi.day.branch) === 6,
    },
    luck: { current: ci >= 0 ? lp.pillars[ci] : null, next: ci >= 0 ? lp.pillars[ci + 1] ?? null : lp.pillars[0], startAge: lp.startAge, forward: lp.forward },
    slow,
    transits: exactTransits(r, jan1, 365, place, ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'], 2).filter((x) => x.date.y === year),
    mercuryRetro,
    solarReturn: { date: sr, ascSign, sunHouse, moonSign: signOf(planetLongitude('moon', sr)) },
    months,
    dashas: dashasInYear(r, year),
    kins: [personalYearKin(r.birth, jan1), personalYearKin(r.birth, { y: year, m: r.birth.date.m, d: r.birth.date.d })]
      .filter((k, i, a) => i === 0 || k.from !== a[0].from)
      .map((k) => ({ from: { y: k.from, m: r.birth.date.m, d: r.birth.date.d }, kin: k.kin })),
  };
}

function dashasInYear(r: Reading, year: number) {
  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1));
  return r.vedic.dashas
    .filter((m) => m.end > from && m.start < to)
    .map((m) => ({ maha: m, antar: m.antar.filter((a) => a.end > from && a.start < to) }));
}
export { dashaAt };

export const ARCANA_NAME = (n: number) => ARCANA[n].name;
export const pillarName = (stem: number, branch: number) => `${STEMS[stem].char}${BRANCHES[branch].char} ${STEMS[stem].name} ${BRANCHES[branch].name}`;
