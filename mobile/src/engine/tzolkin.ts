import type { BirthData } from './types';
import { SEALS, TONES, COLORS, toneAdj } from './data/tzolkin';

const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
/** Номер дня без учёта 29 февраля (как в Дримспелл) */
const dayNo = (y: number, m: number, d: number) => y * 365 + CUM[m - 1] + (m === 2 && d === 29 ? 28 : d);
/** Эталон: 26 июля 2013 — кин 164 (Жёлтое Галактическое Семя) */
const REF = dayNo(2013, 7, 26);

const mod = (a: number, n: number) => ((a % n) + n) % n;

export interface Kin {
  kin: number;
  seal: number; // 1..20
  tone: number; // 1..13
  color: number; // 0..3
}

export function kinOf(y: number, m: number, d: number): Kin {
  const kin = mod(163 + dayNo(y, m, d) - REF, 260) + 1;
  return makeKin(kin);
}

export function makeKin(kin: number): Kin {
  const seal = ((kin - 1) % 20) + 1;
  return { kin, seal, tone: ((kin - 1) % 13) + 1, color: (seal - 1) % 4 };
}

/** Кин по печати и тону */
export function kinFrom(seal: number, tone: number): Kin {
  for (let k = 1; k <= 260; k++) if (((k - 1) % 20) + 1 === seal && ((k - 1) % 13) + 1 === tone) return makeKin(k);
  throw new Error('нет кина');
}

const wrap20 = (s: number) => mod(s - 1, 20) + 1;

export function kinName(k: Kin) {
  const s = SEALS[k.seal - 1];
  return `${COLORS[k.color][s.gender]} ${toneAdj(TONES[k.tone - 1].name, s.gender)} ${s.name}`;
}
export const sealName = (seal: number) => {
  const s = SEALS[seal - 1];
  return `${COLORS[(seal - 1) % 4][s.gender]} ${s.name}`;
};

export interface Oracle {
  guide: Kin;
  analog: Kin;
  antipode: Kin;
  occult: Kin;
}

export function oracleOf(k: Kin): Oracle {
  const shift = [0, 12, 4, 16, 8][(k.tone - 1) % 5];
  return {
    guide: kinFrom(wrap20(k.seal + shift), k.tone),
    analog: kinFrom(wrap20(19 - k.seal), k.tone),
    antipode: kinFrom(wrap20(k.seal + 10), k.tone),
    occult: kinFrom(21 - k.seal, 14 - k.tone),
  };
}

export interface ThirteenMoon {
  /** Год календаря начинается 26 июля этого года */
  startYear: number;
  dayOutOfTime: boolean;
  moon: number; // 1..13
  day: number; // 1..28
  yearKin: Kin;
}

export function thirteenMoon(y: number, m: number, d: number): ThirteenMoon {
  const startYear = m > 7 || (m === 7 && d >= 26) ? y : y - 1;
  const idx = dayNo(y, m, d) - dayNo(startYear, 7, 26);
  const yearKin = kinOf(startYear, 7, 26);
  if (idx >= 364) return { startYear, dayOutOfTime: true, moon: 13, day: 28, yearKin };
  return { startYear, dayOutOfTime: false, moon: Math.floor(idx / 28) + 1, day: (idx % 28) + 1, yearKin };
}

export interface TzolkinResult {
  kin: Kin;
  name: string;
  wavespell: number; // печать волны
  castle: number; // 0..4
  family: number; // 0..4
  oracle: Oracle;
  moon13: ThirteenMoon;
  leap: boolean;
}

export function computeTzolkin(b: BirthData): TzolkinResult {
  const { y, m, d } = b.date;
  const kin = kinOf(y, m, d);
  return {
    kin,
    name: kinName(kin),
    wavespell: ((Math.floor((kin.kin - 1) / 13) * 13) % 20) + 1,
    castle: Math.floor((kin.kin - 1) / 52),
    family: kin.seal % 5,
    oracle: oracleOf(kin),
    moon13: thirteenMoon(y, m, d),
    leap: m === 2 && d === 29,
  };
}

/** Личный кин года жизни: кин дня рождения в году, когда начался текущий год жизни */
export function personalYearKin(b: BirthData, at: { y: number; m: number; d: number }) {
  const { m, d } = b.date;
  const passed = at.m > m || (at.m === m && at.d >= d);
  const year = passed ? at.y : at.y - 1;
  return { from: year, kin: kinOf(year, m, d === 29 && m === 2 ? 28 : d) };
}

const SEAL_GEN = ['Дракона', 'Ветра', 'Ночи', 'Семени', 'Змея', 'Соединителя Миров', 'Руки', 'Звезды', 'Луны', 'Собаки', 'Обезьяны', 'Человека', 'Небесного Странника', 'Волшебника', 'Орла', 'Воина', 'Земли', 'Зеркала', 'Бури', 'Солнца'];
const COLOR_GEN = [
  { mn: 'Красного', f: 'Красной' },
  { mn: 'Белого', f: 'Белой' },
  { mn: 'Синего', f: 'Синей' },
  { mn: 'Жёлтого', f: 'Жёлтой' },
];
/** «Жёлтого Солнца», «Красной Луны» */
export function sealGen(seal: number) {
  const c = COLOR_GEN[(seal - 1) % 4];
  return `${SEALS[seal - 1].gender === 'f' ? c.f : c.mn} ${SEAL_GEN[seal - 1]}`;
}
/** «Магнитной луны», «Самосуществующей луны» */
export function moonGen(n: number) {
  const t = TONES[n - 1].name;
  return `${t.replace(/[щшчж]ий$/, (m) => m[0] + 'ей').replace(/ый$|ий$/, 'ой')} луны`;
}
