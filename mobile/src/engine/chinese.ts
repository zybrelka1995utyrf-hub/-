import * as Astronomy from 'astronomy-engine';
import type { BirthData, ChineseElement } from './types';
import { BRANCHES, CONTROLS, GENERATES, KUA_TABLE, STEMS, type Direction } from './data/chinese';
import { birthUtc, digitSum, julianDayNumber, reduceDigit } from './util';
import { planetLongitude } from './astro';

const CHINA_MS = 8 * 3600_000;

const chinaDate = (t: Date) => {
  const c = new Date(t.getTime() + CHINA_MS);
  return { y: c.getUTCFullYear(), m: c.getUTCMonth() + 1, d: c.getUTCDate() };
};

const dayNum = (x: { y: number; m: number; d: number }) => Date.UTC(x.y, x.m - 1, x.d) / 86400_000;

/** Начала лунных месяцев (номер дня по пекинскому времени) в интервале */
function newMoonDays(from: Date, count: number): number[] {
  const res: number[] = [];
  let t = Astronomy.MakeTime(from);
  for (let i = 0; i < count; i++) {
    const nm = Astronomy.SearchMoonPhase(0, t, 40)!;
    res.push(dayNum(chinaDate(nm.date)));
    t = nm.AddDays(5);
  }
  return res;
}

/** Номер дня (пекинское время) зимнего солнцестояния года */
const solsticeDay = (year: number) =>
  dayNum(chinaDate(Astronomy.SearchSunLongitude(270, new Date(Date.UTC(year, 11, 10)), 20)!.date));

/**
 * Дата китайского Нового года. Месяц 11 содержит зимнее солнцестояние;
 * если между двумя месяцами 11 — 13 лунаций, первый месяц без главного терма (чжунци) — високосный.
 */
export function chineseNewYear(year: number): { y: number; m: number; d: number } {
  const s1 = solsticeDay(year - 1);
  const s2 = solsticeDay(year);
  const moons = newMoonDays(new Date(Date.UTC(year - 1, 10, 1)), 16);
  const m11a = moons.filter((x) => x <= s1).pop()!;
  const m11b = moons.filter((x) => x <= s2).pop()!;
  const ia = moons.indexOf(m11a);
  const ib = moons.indexOf(m11b);
  let offset = 2;
  if (ib - ia === 13) {
    // Дни главных термов (долгота Солнца кратна 30°) за этот период
    const terms: number[] = [];
    let t = Astronomy.MakeTime(new Date(Date.UTC(year - 1, 11, 1)));
    for (let k = 0; k < 13; k++) {
      const lon = (270 + 30 * k) % 360;
      const st = Astronomy.SearchSunLongitude(lon, t, 40)!;
      terms.push(dayNum(chinaDate(st.date)));
      t = st.AddDays(1);
    }
    for (let i = ia + 1; i < ib; i++) {
      const hasTerm = terms.some((d) => d >= moons[i] && d < moons[i + 1]);
      if (!hasTerm) {
        if (i - ia <= 2) offset = 3;
        break;
      }
    }
  }
  const ny = new Date(moons[ia + offset] * 86400_000);
  return { y: ny.getUTCFullYear(), m: ny.getUTCMonth() + 1, d: ny.getUTCDate() };
}

const cmpDate = (a: { y: number; m: number; d: number }, b: { y: number; m: number; d: number }) =>
  a.y !== b.y ? a.y - b.y : a.m !== b.m ? a.m - b.m : a.d - b.d;

const mod = (n: number, m: number) => ((n % m) + m) % m;

export interface Pillar {
  stem: number;
  branch: number;
}

export interface ChineseResult {
  /** Год по лунному календарю */
  lunarYear: number;
  animal: number;
  element: ChineseElement;
  yang: boolean;
  newYear: { y: number; m: number; d: number };
}

export interface BaziResult {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar | null;
  dayMaster: number;
  /** Баланс пяти стихий в процентах */
  elements: Record<ChineseElement, number>;
  strength: 'strong' | 'weak' | 'balanced';
  strengthScore: number;
  favorable: ChineseElement[];
  unfavorable: ChineseElement[];
  solarYear: number;
}

export interface KuaResult {
  kua: number;
  group: 'east' | 'west';
  directions: Direction[];
}

export function computeChinese(b: BirthData): ChineseResult {
  const { y, m, d } = b.date;
  const ny = chineseNewYear(y);
  const lunarYear = cmpDate({ y, m, d }, ny) < 0 ? y - 1 : y;
  const stem = mod(lunarYear - 4, 10);
  return {
    lunarYear,
    animal: mod(lunarYear - 4, 12),
    element: STEMS[stem].element,
    yang: STEMS[stem].yang,
    newYear: cmpDate({ y, m, d }, ny) < 0 ? chineseNewYear(y - 1) : ny,
  };
}

/** Солнечный год Ба Цзы начинается с Ли Чунь (Солнце на 315°) */
function solarYearOf(utc: Date, y: number): number {
  const lc = Astronomy.SearchSunLongitude(315, new Date(Date.UTC(y, 0, 20)), 30)!;
  return utc.getTime() < lc.date.getTime() ? y - 1 : y;
}

export function computeBazi(b: BirthData): BaziResult {
  const utc = birthUtc(b);
  const { y, m, d } = b.date;
  const solarYear = solarYearOf(utc, y);
  const yStem = mod(solarYear - 4, 10);
  const year: Pillar = { stem: yStem, branch: mod(solarYear - 4, 12) };

  const sunLon = planetLongitude('sun', utc);
  const mi = Math.floor(mod(sunLon - 315, 360) / 30); // 0 = месяц Инь (寅)
  const month: Pillar = { stem: mod(yStem * 2 + 2 + mi, 10), branch: mod(mi + 2, 12) };

  // Сутки по традиции начинаются в 23:00 (час Крысы)
  let jdn = julianDayNumber(y, m, d);
  if (b.time && b.time.h >= 23) jdn += 1;
  const idx = mod(jdn - 11, 60);
  const day: Pillar = { stem: idx % 10, branch: idx % 12 };

  let hour: Pillar | null = null;
  if (b.time) {
    const br = Math.floor((b.time.h + 1) / 2) % 12;
    hour = { stem: mod(day.stem * 2 + br, 10), branch: br };
  }

  const el: Record<ChineseElement, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  const pillars = [year, month, day, hour].filter(Boolean) as Pillar[];
  const HIDDEN_W = [1, 0.5, 0.3];
  for (const p of pillars) {
    el[STEMS[p.stem].element] += 1;
    BRANCHES[p.branch].hidden.forEach((s, i) => (el[STEMS[s].element] += HIDDEN_W[i]));
  }
  // Ветвь месяца — сезон — традиционно весит больше
  el[BRANCHES[month.branch].element] += 0.5;
  const total = Object.values(el).reduce((a, c) => a + c, 0);
  const elements = Object.fromEntries(
    Object.entries(el).map(([k, v]) => [k, (v / total) * 100]),
  ) as Record<ChineseElement, number>;

  const dm = STEMS[day.stem].element;
  const resource = (Object.keys(GENERATES) as ChineseElement[]).find((k) => GENERATES[k] === dm)!;
  const output = GENERATES[dm];
  const wealth = CONTROLS[dm];
  const power = (Object.keys(CONTROLS) as ChineseElement[]).find((k) => CONTROLS[k] === dm)!;
  const support = elements[dm] + elements[resource];
  const strength = support > 55 ? 'strong' : support < 40 ? 'weak' : 'balanced';
  const favorable =
    strength === 'weak' ? [resource, dm] : strength === 'strong' ? [output, wealth, power] : [output, resource];
  const unfavorable = strength === 'weak' ? [power, wealth] : strength === 'strong' ? [resource, dm] : [power];

  return {
    year, month, day, hour,
    dayMaster: day.stem,
    elements,
    strength,
    strengthScore: support,
    favorable,
    unfavorable,
    solarYear,
  };
}

export function computeKua(b: BirthData, solarYear: number): KuaResult {
  const r = reduceDigit(digitSum(solarYear));
  let kua = b.gender === 'm' ? mod(11 - r, 9) : mod(4 + r, 9);
  if (kua === 0) kua = 9;
  if (kua === 5) kua = b.gender === 'm' ? 2 : 8;
  return {
    kua,
    group: [1, 3, 4, 9].includes(kua) ? 'east' : 'west',
    directions: KUA_TABLE[kua],
  };
}
