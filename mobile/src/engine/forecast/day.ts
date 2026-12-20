import type { Reading } from '../synthesis';
import { planetLongitude, PLANET_KEYS, signOf, type PlanetKey } from '../astro';
import { SIGNS } from '../data/signs';
import { ASPECT_INFO } from '../data/planets';
import { BRANCHES, CONTROLS, GENERATES, STEMS } from '../data/chinese';
import {
  BAZI_RELATION, BIO_TEXT, LUNAR_DAYS, MOON_IN_SIGN, PERSONAL_DAY, PHASE_TEXT, SPHERES, type Sphere,
} from '../data/forecast';
import { angleDiff, digitSum, julianDayNumber, reduceDigit } from '../util';
import type { ChineseElement } from '../types';
import { LunarCache, moonPhase, type MoonPhaseInfo } from './lunar';
import { lahiri, moonNakshatraAt } from '../vedic';
import { kinOf, kinName, type Kin } from '../tzolkin';
import { NAKSHATRAS, TARAS } from '../data/vedic';
import { SEALS, TONES } from '../data/tzolkin';

export type ForecastSystem = 'transits' | 'moon' | 'biorhythms' | 'numerology' | 'bazi' | 'vedic' | 'tzolkin';

export const FORECAST_SYSTEM_NAMES: Record<ForecastSystem, string> = {
  transits: 'Транзиты',
  moon: 'Лунный календарь',
  biorhythms: 'Биоритмы',
  numerology: 'Нумерология',
  bazi: 'Ба Цзы',
  vedic: 'Джйотиш',
  tzolkin: 'Цолькин',
};

export interface YMD { y: number; m: number; d: number }

export interface ForecastPlace {
  name: string;
  lat: number;
  lon: number;
  /** Смещение UTC (часы) для заданной даты */
  offsetAt: (d: YMD) => number;
}

export interface Factor {
  system: ForecastSystem;
  title: string;
  text: string;
  effect: Partial<Record<Sphere, number>>;
}

export interface TransitAspect {
  transit: PlanetKey;
  natal: PlanetKey | 'asc' | 'mc';
  type: keyof typeof ASPECT_INFO;
  orb: number;
  nature: number;
}

export interface Biorhythm {
  key: keyof typeof BIO_TEXT;
  value: number;
  critical: boolean;
}

export interface DayForecast {
  date: YMD;
  moment: Date;
  overall: number;
  spheres: Record<Sphere, number>;
  label: string;
  summary: string;
  short: string;
  doList: string[];
  avoidList: string[];
  factors: Factor[];
  agreement: { positive: number; negative: number; total: number; text: string };
  moon: { phase: MoonPhaseInfo; lunarDay: number; sign: number };
  transits: TransitAspect[];
  retrogrades: PlanetKey[];
  bio: Biorhythm[];
  personalDay: number;
  dayPillar: { stem: number; branch: number; relation: string };
  kin: Kin;
  nakshatra: { index: number; tara: number; chandrashtama: boolean };
}

const ORB: Record<PlanetKey, number> = {
  sun: 3, moon: 5, mercury: 3, venus: 3, mars: 3, jupiter: 2, saturn: 2, uranus: 1.5, neptune: 1.5, pluto: 1.5, node: 1.5,
};
const WEIGHT: Record<PlanetKey, number> = {
  sun: 6, moon: 5, mercury: 5, venus: 7, mars: 7, jupiter: 9, saturn: 9, uranus: 6, neptune: 5, pluto: 6, node: 3,
};
const T_SPHERES: Record<PlanetKey, Sphere[]> = {
  sun: ['energy', 'work'], moon: ['energy', 'love'], mercury: ['communication', 'work'], venus: ['love', 'money'],
  mars: ['energy', 'work'], jupiter: ['money', 'work'], saturn: ['work'], uranus: ['energy'], neptune: ['love'],
  pluto: ['work', 'money'], node: ['communication'],
};
const N_SPHERES: Record<PlanetKey | 'asc' | 'mc', Sphere[]> = {
  sun: ['energy'], moon: ['love'], mercury: ['communication'], venus: ['love', 'money'], mars: ['energy'],
  jupiter: ['money'], saturn: ['work'], uranus: [], neptune: [], pluto: [], node: [], asc: ['energy'], mc: ['work'],
};

/** Грамматика: транзитный X — аспект с натальным Y */
const P_GENDER: Record<string, 'm' | 'f' | 'n'> = {
  sun: 'n', moon: 'f', mercury: 'm', venus: 'f', mars: 'm', jupiter: 'm', saturn: 'm', uranus: 'm', neptune: 'm', pluto: 'm', node: 'm', asc: 'm', mc: 'f',
};
const P_NOM: Record<string, string> = {
  sun: 'Солнце', moon: 'Луна', mercury: 'Меркурий', venus: 'Венера', mars: 'Марс', jupiter: 'Юпитер', saturn: 'Сатурн',
  uranus: 'Уран', neptune: 'Нептун', pluto: 'Плутон', node: 'Северный узел', asc: 'Асцендент', mc: 'Середина неба',
};
const P_INS: Record<string, string> = {
  sun: 'Солнцем', moon: 'Луной', mercury: 'Меркурием', venus: 'Венерой', mars: 'Марсом', jupiter: 'Юпитером', saturn: 'Сатурном',
  uranus: 'Ураном', neptune: 'Нептуном', pluto: 'Плутоном', node: 'Северным узлом', asc: 'Асцендентом', mc: 'Серединой неба',
};
const P_THEME: Record<string, string> = {
  sun: 'воля и самовыражение', moon: 'эмоции и самочувствие', mercury: 'мышление и общение', venus: 'любовь и ценности',
  mars: 'энергия и действие', jupiter: 'рост и удача', saturn: 'дисциплина и ответственность', uranus: 'перемены и свобода',
  neptune: 'мечты и интуиция', pluto: 'сила и трансформация', node: 'путь развития', asc: 'личность и самочувствие', mc: 'карьера и статус',
};
const ASPECT_NOM: Record<string, string> = {
  conjunction: 'соединение', sextile: 'секстиль', square: 'квадрат', trine: 'трин', opposition: 'оппозиция',
};

const transitAdj = (k: string) => ({ m: 'Транзитный', f: 'Транзитная', n: 'Транзитное' })[P_GENDER[k]];
const natalAdjIns = (k: string) => ({ m: 'натальным', f: 'натальной', n: 'натальным' })[P_GENDER[k]];

export const transitTitle = (t: TransitAspect) =>
  `${transitAdj(t.transit)} ${P_NOM[t.transit]} — ${ASPECT_NOM[t.type]} с ${natalAdjIns(t.natal)} ${P_INS[t.natal]}`;

export const transitText = (t: TransitAspect) => {
  const pair = `«${P_THEME[t.transit]}» и «${P_THEME[t.natal]}»`;
  if (t.nature > 0.3) return `Темы ${pair} поддерживают друг друга — всё складывается легче обычного, используйте момент.`;
  if (t.nature < -0.3) return `Темы ${pair} вступают в напряжение — возможны трения, действуйте осознанно и без спешки.`;
  return `Темы ${pair} сливаются и усиливаются — день заметно окрашен ими.`;
};

function aspectNature(tp: PlanetKey, type: TransitAspect['type']): number {
  const benefic = tp === 'venus' || tp === 'jupiter';
  const malefic = tp === 'mars' || tp === 'saturn' || tp === 'pluto';
  if (type === 'trine' || type === 'sextile') return malefic ? 0.7 : 1;
  if (type === 'square' || type === 'opposition') return benefic ? -0.4 : -1;
  // соединение
  if (benefic) return 1;
  if (tp === 'sun') return 0.5;
  if (malefic || tp === 'uranus') return -0.6;
  if (tp === 'neptune') return -0.3;
  return 0.3;
}

const ASP_ANGLES = [
  { type: 'conjunction', angle: 0 }, { type: 'sextile', angle: 60 }, { type: 'square', angle: 90 },
  { type: 'trine', angle: 120 }, { type: 'opposition', angle: 180 },
] as const;

/** Транзитные аспекты к натальной карте в момент t */
export function transitAspects(r: Reading, t: Date, keys: PlanetKey[] = PLANET_KEYS.filter((k) => k !== 'node'), orbScale = 1): TransitAspect[] {
  const natal: { k: PlanetKey | 'asc' | 'mc'; lon: number }[] = r.astro.planets.map((p) => ({ k: p.key, lon: p.lon }));
  if (r.astro.asc != null) natal.push({ k: 'asc', lon: r.astro.asc });
  if (r.astro.mc != null) natal.push({ k: 'mc', lon: r.astro.mc });
  const res: TransitAspect[] = [];
  for (const tp of keys) {
    const lon = planetLongitude(tp, t);
    for (const n of natal) {
      const d = angleDiff(lon, n.lon);
      for (const a of ASP_ANGLES) {
        const orb = Math.abs(d - a.angle);
        if (orb <= ORB[tp] * orbScale) {
          res.push({ transit: tp, natal: n.k, type: a.type, orb, nature: aspectNature(tp, a.type) });
          break;
        }
      }
    }
  }
  return res.sort((a, b) => a.orb / ORB[a.transit] - b.orb / ORB[b.transit]);
}

export function isRetrograde(k: PlanetKey, t: Date): boolean {
  const a = planetLongitude(k, new Date(t.getTime() - 43_200_000));
  const b = planetLongitude(k, new Date(t.getTime() + 43_200_000));
  let s = b - a;
  if (s > 180) s -= 360;
  if (s < -180) s += 360;
  return s < 0;
}

export function biorhythms(r: Reading, t: Date): Biorhythm[] {
  const { y, m, d } = r.birth.date;
  const days = (t.getTime() - Date.UTC(y, m - 1, d, 12)) / 86400_000;
  return (Object.keys(BIO_TEXT) as (keyof typeof BIO_TEXT)[]).map((key) => {
    const P = BIO_TEXT[key].period;
    const ph = ((days % P) + P) % P;
    const half = P / 2;
    const critical = Math.min(ph % half, half - (ph % half)) < 0.5;
    return { key, value: Math.sin((2 * Math.PI * days) / P), critical };
  });
}

export const personalYearNum = (r: Reading, year: number) =>
  reduceDigit(reduceDigit(r.birth.date.d) + reduceDigit(r.birth.date.m) + reduceDigit(digitSum(year)));
export const personalMonthNum = (r: Reading, year: number, month: number) => reduceDigit(personalYearNum(r, year) + month);
export const personalDayNum = (r: Reading, date: YMD) => reduceDigit(personalMonthNum(r, date.y, date.m) + reduceDigit(date.d));

export function elementRelation(dm: ChineseElement, other: ChineseElement): keyof typeof BAZI_RELATION {
  if (other === dm) return 'companion';
  if (GENERATES[other] === dm) return 'resource';
  if (GENERATES[dm] === other) return 'output';
  if (CONTROLS[dm] === other) return 'wealth';
  return 'power';
}

export const dayPillarOf = (date: YMD) => {
  const idx = (((julianDayNumber(date.y, date.m, date.d) - 11) % 60) + 60) % 60;
  return { stem: idx % 10, branch: idx % 12 };
};

const SPHERE_DO: Record<Sphere, string> = {
  love: 'уделить время близким, свидания и тёплые разговоры',
  work: 'важные рабочие задачи и переговоры',
  money: 'финансовые решения и покупки',
  energy: 'спорт, активность и смелые шаги',
  communication: 'встречи, звонки и выступления',
};
const SPHERE_AVOID: Record<Sphere, string> = {
  love: 'выяснение отношений',
  work: 'ответственные рабочие решения без проверки',
  money: 'крупные траты и рискованные вложения',
  energy: 'перегрузки — оставьте время на отдых',
  communication: 'споры и резкие слова',
};

export const dayLabel = (v: number) =>
  v >= 68 ? 'Благоприятный день' : v >= 56 ? 'Хороший день' : v >= 45 ? 'Ровный день' : v >= 34 ? 'Непростой день' : 'Трудный день';

/** Момент «середина дня» для даты в месте прогноза */
export const middayUtc = (date: YMD, place: ForecastPlace) =>
  new Date(Date.UTC(date.y, date.m - 1, date.d, 12) - place.offsetAt(date) * 3600_000);

export function dayForecast(r: Reading, date: YMD, place: ForecastPlace, cache?: LunarCache): DayForecast {
  const t = middayUtc(date, place);
  const lc = cache ?? new LunarCache(t, t, place.lat, place.lon);
  const factors: Factor[] = [];
  const add = (f: Factor) => factors.push(f);

  // --- Транзиты
  const transits = transitAspects(r, t);
  for (const a of transits.slice(0, 8)) {
    const close = 1 - (0.6 * a.orb) / ORB[a.transit];
    const val = a.nature * WEIGHT[a.transit] * close;
    const effect: Partial<Record<Sphere, number>> = {};
    for (const s of new Set([...T_SPHERES[a.transit], ...N_SPHERES[a.natal]])) effect[s] = (effect[s] ?? 0) + val * 0.8;
    add({ system: 'transits', title: transitTitle(a), text: transitText(a), effect });
  }
  const retrogrades = (['mercury', 'venus', 'mars', 'jupiter', 'saturn'] as PlanetKey[]).filter((k) => isRetrograde(k, t));
  if (retrogrades.includes('mercury'))
    add({ system: 'transits', title: 'Ретроградный Меркурий', text: 'Перепроверяйте договорённости, документы и сообщения; хорошо возвращаться к старым делам.', effect: { communication: -5, work: -2 } });
  if (retrogrades.includes('venus'))
    add({ system: 'transits', title: 'Ретроградная Венера', text: 'Время пересмотреть отношения и траты, а не начинать новое в любви и покупках.', effect: { love: -3, money: -3 } });
  if (retrogrades.includes('mars'))
    add({ system: 'transits', title: 'Ретроградный Марс', text: 'Энергия обращена внутрь: доделывайте начатое, не форсируйте.', effect: { energy: -4 } });

  // --- Луна
  const phase = moonPhase(t);
  const lunarDay = lc.lunarDay(t);
  const ld = LUNAR_DAYS[lunarDay - 1];
  const moonSign = signOf(planetLongitude('moon', t));
  const phaseEnergy = [-3, 2, 2, 3, 1, -1, -1, -2][phase.index];
  add({
    system: 'moon',
    title: `${lunarDay}-й лунный день — «${ld.symbol}»`,
    text: `${ld.text} Хорошо — ${ld.good}. Нежелательно — ${ld.avoid}.`,
    effect: { energy: ld.tone * 5, work: ld.tone * 4, love: ld.tone * 2, money: ld.tone * 2, communication: ld.tone * 2 },
  });
  add({
    system: 'moon',
    title: `${phase.name} (${Math.round(phase.illumination * 100)}%)`,
    text: `${PHASE_TEXT[phase.index].charAt(0).toUpperCase()}${PHASE_TEXT[phase.index].slice(1)}.`,
    effect: { energy: phaseEnergy, communication: phase.index === 4 ? -2 : 0 },
  });
  const sunEl = SIGNS[r.astro.planets[0].sign].element;
  const moonEl = SIGNS[moonSign].element;
  const friendly = moonEl === sunEl ? 3 : (['fire', 'air'].includes(moonEl) && ['fire', 'air'].includes(sunEl)) || (['earth', 'water'].includes(moonEl) && ['earth', 'water'].includes(sunEl)) ? 2 : -1;
  add({ system: 'moon', title: `Луна в знаке ${SIGNS[moonSign].name}`, text: MOON_IN_SIGN[moonSign], effect: { energy: friendly, love: friendly / 2 } });

  // --- Биоритмы
  const bio = biorhythms(r, t);
  const bv = Object.fromEntries(bio.map((b) => [b.key, b])) as Record<Biorhythm['key'], Biorhythm>;
  const bioText = bio
    .map((b) => `${BIO_TEXT[b.key].name} ${b.value >= 0 ? '+' : '−'}${Math.round(Math.abs(b.value) * 100)}%${b.critical ? ' (критический день)' : ''}: ${b.value >= 0 ? BIO_TEXT[b.key].high : BIO_TEXT[b.key].low}.`)
    .join(' ');
  const crit = (b: Biorhythm) => (b.critical ? -3 : 0);
  add({
    system: 'biorhythms',
    title: 'Биоритмы',
    text: bioText,
    effect: {
      energy: bv.physical.value * 8 + crit(bv.physical),
      love: bv.emotional.value * 5 + crit(bv.emotional),
      communication: bv.emotional.value * 3 + bv.intellectual.value * 3,
      work: bv.intellectual.value * 5 + crit(bv.intellectual),
    },
  });

  // --- Нумерология
  const pd = personalDayNum(r, date);
  const pdi = PERSONAL_DAY[pd];
  const pdEffect: Partial<Record<Sphere, number>> = {};
  pdi.spheres.forEach((s) => (pdEffect[s] = 5));
  if (pd === 7) pdEffect.energy = -2;
  add({ system: 'numerology', title: `Личный день ${pd}`, text: pdi.text, effect: pdEffect });

  // --- Ба Цзы
  const dp = dayPillarOf(date);
  const dm = STEMS[r.bazi.dayMaster].element;
  const dayEl = STEMS[dp.stem].element;
  const rel = elementRelation(dm, dayEl);
  const ri = BAZI_RELATION[rel];
  const bEffect = { ...ri.spheres };
  let btext = `День ${STEMS[dp.stem].char}${BRANCHES[dp.branch].char} (${STEMS[dp.stem].name} ${BRANCHES[dp.branch].name}): ${ri.text}.`;
  if (r.bazi.favorable.includes(dayEl)) {
    btext += ' Стихия дня для вас благоприятна.';
    (Object.keys(bEffect) as Sphere[]).forEach((k) => (bEffect[k] = (bEffect[k] ?? 0) + 2));
    bEffect.money = (bEffect.money ?? 0) + 2;
  } else if (r.bazi.unfavorable.includes(dayEl)) {
    btext += ' Стихия дня для вас неблагоприятна — меньше риска.';
    bEffect.money = (bEffect.money ?? 0) - 3;
    bEffect.work = (bEffect.work ?? 0) - 2;
  }
  if (Math.abs(dp.branch - r.bazi.day.branch) === 6) {
    btext += ' Ветвь дня сталкивается с ветвью вашего дня рождения — возможны перемены планов и напряжение в отношениях.';
    bEffect.love = (bEffect.love ?? 0) - 5;
    bEffect.energy = (bEffect.energy ?? 0) - 2;
  }
  add({ system: 'bazi', title: `Столп дня: ${ri.name}`, text: btext, effect: bEffect });

  // --- Джйотиш: Тара-бала и Чандраштама
  const dayNak = moonNakshatraAt(t);
  const tara = ((dayNak - r.vedic.moonNakshatra + 27) % 27) % 9;
  const ti = TARAS[tara];
  const te = ti.effect * 2;
  add({
    system: 'vedic',
    title: `Луна в накшатре ${NAKSHATRAS[dayNak].name}: тара ${ti.name}`,
    text: `От вашей накшатры (${NAKSHATRAS[r.vedic.moonNakshatra].name}) это ${tara + 1}-я тара — ${ti.text}.`,
    effect: { energy: te, work: te, money: te, love: te / 2, communication: te / 2 },
  });
  const moonSidSign = Math.floor(((((planetLongitude('moon', t) - lahiri(t)) % 360) + 360) % 360) / 30);
  const natalMoonSign = r.vedic.planets.find((p) => p.key === 'moon')!.sign;
  const chandrashtama = (moonSidSign - natalMoonSign + 12) % 12 === 7;
  if (chandrashtama)
    add({ system: 'vedic', title: 'Чандраштама', text: 'Луна проходит 8-й знак от натальной Луны: эмоциональная уязвимость, не лучший день для важных начинаний и споров.', effect: { energy: -4, love: -3, communication: -3 } });

  // --- Цолькин
  const kin = kinOf(date.y, date.m, date.d);
  const my = r.tzolkin.kin;
  const o = r.tzolkin.oracle;
  const ds = SEALS[kin.seal - 1];
  let kRel = '';
  const kEffect: Partial<Record<Sphere, number>> = {};
  if (kin.kin === my.kin) {
    kRel = 'Это ваш галактический день рождения — кин дня совпадает с вашим. День силы и обновления намерений.';
    Object.assign(kEffect, { energy: 5, work: 3, love: 3, money: 2, communication: 3 });
  } else if (kin.seal === o.guide.seal && o.guide.seal !== my.seal) {
    kRel = 'Печать дня — ваш ведущий кин: день подсказок и верных ориентиров.';
    Object.assign(kEffect, { work: 4, energy: 3, communication: 2 });
  } else if (kin.seal === o.analog.seal) {
    kRel = 'Печать дня — ваш аналог: поддержка партнёров и друзей, легко договориться.';
    Object.assign(kEffect, { love: 4, communication: 4 });
  } else if (kin.seal === o.occult.seal) {
    kRel = 'Печать дня — ваша скрытая сила: неожиданная помощь и интуитивные решения.';
    Object.assign(kEffect, { energy: 3, money: 2, love: 2 });
  } else if (kin.seal === o.antipode.seal) {
    kRel = 'Печать дня — ваш антипод: вызов и сопротивление, которые учат гибкости.';
    Object.assign(kEffect, { communication: -4, energy: -2, work: -1 });
  } else if (kin.seal === my.seal) {
    kRel = 'Печать дня совпадает с вашей: вы в своей стихии.';
    Object.assign(kEffect, { energy: 3, work: 2 });
  } else if (kin.tone === my.tone) {
    kRel = 'Тон дня совпадает с вашим — ритм дня вам созвучен.';
    Object.assign(kEffect, { energy: 2 });
  } else {
    kRel = 'С вашим кином день прямо не связан — просто следуйте энергии дня.';
  }
  add({
    system: 'tzolkin',
    title: `Кин дня ${kin.kin}: ${kinName(kin)}`,
    text: `Энергия дня — ${ds.power.toLowerCase()}, действие — «${ds.action}», тон: ${TONES[kin.tone - 1].power.toLowerCase()}. ${kRel}`,
    effect: kEffect,
  });

  // --- Итог
  const spheres = { love: 50, work: 50, money: 50, energy: 50, communication: 50 } as Record<Sphere, number>;
  for (const f of factors) (Object.keys(f.effect) as Sphere[]).forEach((s) => (spheres[s] += f.effect[s] ?? 0));
  (Object.keys(spheres) as Sphere[]).forEach((s) => (spheres[s] = Math.round(Math.max(5, Math.min(95, spheres[s])))));
  const overall = Math.round(Object.values(spheres).reduce((a, b) => a + b, 0) / 5);

  const bySystem: Partial<Record<ForecastSystem, number>> = {};
  for (const f of factors) bySystem[f.system] = (bySystem[f.system] ?? 0) + Object.values(f.effect).reduce((a, b) => a + (b ?? 0), 0);
  const sys = Object.keys(bySystem) as ForecastSystem[];
  const positive = sys.filter((s) => (bySystem[s] ?? 0) > 2).length;
  const negative = sys.filter((s) => (bySystem[s] ?? 0) < -2).length;
  const agreementText =
    positive >= 4 ? `${positive} из ${sys.length} систем видят день благоприятным — редкое согласие.`
      : negative >= 4 ? `${negative} из ${sys.length} систем предупреждают о сложностях — день лучше прожить спокойно.`
        : positive > negative ? `Перевес на стороне поддержки: ${positive} системы «за», ${negative} — «против».`
          : negative > positive ? `Перевес на стороне осторожности: ${negative} системы «против», ${positive} — «за».`
            : 'Системы расходятся во мнениях — день во многом зависит от вашего настроя.';

  const ranked = SPHERES.map((s) => s.key).sort((a, b) => spheres[b] - spheres[a]);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const label = dayLabel(overall);
  const sl = (k: Sphere) => SPHERES.find((s) => s.key === k)!.label.toLowerCase();
  const summary = `${label}. Сильнее всего поддержана сфера «${sl(best)}» (${spheres[best]}), осторожнее со сферой «${sl(worst)}» (${spheres[worst]}). ${ld.text}`;

  const doList = [`Лучше всего сегодня: ${SPHERE_DO[best]}`, `По лунному календарю хорошо: ${ld.good}`, pdi.text.replace(/^Личный день \d — /, 'По нумерологии: ')];
  const avoidList = [`Нежелательно: ${SPHERE_AVOID[worst]}`, `По лунному календарю нежелательно: ${ld.avoid}`];
  if (retrogrades.includes('mercury')) avoidList.push('Подписание важного без перепроверки (ретроградный Меркурий)');
  bio.filter((b) => b.critical).forEach((b) => avoidList.push(`Перенапряжение: критический день ${BIO_TEXT[b.key].gen} биоритма`));

  return {
    date,
    moment: t,
    overall,
    spheres,
    label,
    summary,
    short: `Сильнее всего — ${sl(best)}. ${lunarDay}-й лунный день: ${ld.good}.`,
    doList,
    avoidList,
    factors,
    agreement: { positive, negative, total: sys.length, text: agreementText },
    moon: { phase, lunarDay, sign: moonSign },
    transits,
    retrogrades,
    bio,
    personalDay: pd,
    dayPillar: { ...dp, relation: rel },
    kin,
    nakshatra: { index: dayNak, tara, chandrashtama },
  };
}
