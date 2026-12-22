import type { BirthData, ChineseElement, Quality, QualityVector, SystemKey, WesternElement } from './types';
import { computeAstrology, planet, signOf, type AstroResult } from './astro';
import { computeNumerology, cellLevel, type NumerologyResult } from './numerology';
import { computeMatrix, type MatrixResult } from './matrix';
import { computeBazi, computeChinese, computeKua, type BaziResult, type ChineseResult, type KuaResult } from './chinese';
import { computeKabbalah, type KabbalahResult } from './kabbalah';
import { computeHumanDesign, type HDResult } from './humandesign';
import { ELEMENT_NAMES, ELEMENT_TEXT, SIGNS, inSign } from './data/signs';
import { NUMBERS, PSYCHO_CELLS } from './data/numbers';
import { ARCANA } from './data/arcana';
import { ANIMALS, CH_ELEMENTS, KUA_INFO, STEMS, animalTitle } from './data/chinese';
import { SEPHIROT } from './data/kabbalah';
import { AUTHORITIES, CENTERS, LINES, TYPES } from './data/humandesign';
import { computeVedic, dashaAt, vp, type VedicResult } from './vedic';
import { computeTzolkin, kinName, type TzolkinResult } from './tzolkin';
import { computeNineStar, type NineStarResult } from './ninestar';
import { computeLoShu, type LoShuResult } from './loshu';
import { DASHA_TEXT, GRAHA_INFO, NAKSHATRAS, RASHIS } from './data/vedic';
import { SEALS, TONES } from './data/tzolkin';
import { STARS } from './data/ninestar';
import { LOSHU_LINES } from './data/loshu';

export const SYSTEM_NAMES: Record<SystemKey, string> = {
  astrology: 'Астрология',
  numerology: 'Нумерология',
  matrix: 'Матрица судьбы',
  chinese: 'Китайский гороскоп',
  bazi: 'Ба Цзы',
  fengshui: 'Фэн-шуй',
  kabbalah: 'Каббала',
  humandesign: 'Дизайн человека',
  vedic: 'Джйотиш',
  tzolkin: 'Цолькин',
  ninestar: 'Девять звёзд Ки',
  loshu: 'Квадрат Ло Шу',
};

export const QUALITIES: Record<Quality, { label: string; text: string; acc: string }> = {
  leadership: { label: 'Лидерство', text: 'воля, инициатива и способность вести за собой', acc: 'волю и умение вести за собой' },
  intellect: { label: 'Интеллект', text: 'ясный ум, любознательность и дар слова', acc: 'ясность ума и любознательность' },
  empathy: { label: 'Эмпатия', text: 'сопереживание, забота и чуткость к людям', acc: 'сопереживание и чуткость к людям' },
  intuition: { label: 'Интуиция', text: 'внутреннее знание, глубина и связь с тонким', acc: 'интуицию и доверие внутреннему знанию' },
  creativity: { label: 'Творчество', text: 'самовыражение, воображение и вдохновение', acc: 'творческое самовыражение' },
  practicality: { label: 'Практичность', text: 'надёжность, упорство и умение воплощать', acc: 'надёжность и умение воплощать задуманное' },
  freedom: { label: 'Свобода', text: 'жажда перемен, движения и нового опыта', acc: 'открытость переменам и новому опыту' },
  harmony: { label: 'Гармония', text: 'партнёрство, дипломатия и чувство красоты', acc: 'умение строить партнёрство и гармонию' },
};

/** Названия систем для середины предложения */
export const SYSTEM_NAMES_IN: Record<SystemKey, string> = {
  astrology: 'астрология', numerology: 'нумерология', matrix: 'матрица судьбы', chinese: 'китайский гороскоп',
  bazi: 'Ба Цзы', fengshui: 'фэн-шуй', kabbalah: 'Каббала', humandesign: 'дизайн человека',
  vedic: 'Джйотиш', tzolkin: 'Цолькин', ninestar: 'Девять звёзд Ки', loshu: 'квадрат Ло Шу',
};

export const QUALITY_ORDER: Quality[] = [
  'leadership', 'creativity', 'freedom', 'intellect', 'harmony', 'empathy', 'intuition', 'practicality',
];

export interface Source {
  system: SystemKey;
  label: string;
}

export interface QualityScore {
  key: Quality;
  label: string;
  score: number;
  raw: number;
  /** Сколько разных систем указывают на качество */
  systems: SystemKey[];
  sources: (Source & { weight: number })[];
}

export interface ThemeItem extends Source {
  text: string;
}

export type ThemeKey = 'character' | 'love' | 'career' | 'health' | 'path';

export interface Theme {
  key: ThemeKey;
  title: string;
  icon: string;
  summary: string;
  items: ThemeItem[];
}

export interface Insight {
  title: string;
  text: string;
  systems: SystemKey[];
}

export interface Synthesis {
  portrait: string;
  qualities: QualityScore[];
  elements: Record<WesternElement, number>;
  dominantElement: WesternElement;
  agreements: Insight[];
  tensions: Insight[];
  themes: Theme[];
  keyNumbers: { label: string; value: string; system: SystemKey }[];
}

export interface Reading {
  birth: BirthData;
  astro: AstroResult;
  numerology: NumerologyResult;
  matrix: MatrixResult;
  chinese: ChineseResult;
  bazi: BaziResult;
  kua: KuaResult;
  kabbalah: KabbalahResult;
  hd: HDResult;
  vedic: VedicResult;
  tzolkin: TzolkinResult;
  ninestar: NineStarResult;
  loshu: LoShuResult;
  synthesis: Synthesis;
  computedAt: string;
}

/** Условное соответствие стихий Востока и Запада для единой шкалы */
const CH_TO_WEST: Record<ChineseElement, Partial<Record<WesternElement, number>>> = {
  fire: { fire: 1 },
  earth: { earth: 1 },
  water: { water: 1 },
  wood: { air: 0.5, fire: 0.5 },
  metal: { air: 0.5, earth: 0.5 },
};

const WEST_Q: Record<WesternElement, QualityVector> = {
  fire: { leadership: 0.5, freedom: 0.5 },
  earth: { practicality: 1 },
  air: { intellect: 0.7, freedom: 0.3 },
  water: { empathy: 0.5, intuition: 0.5 },
};

const KUA_Q: Record<number, QualityVector> = {
  1: { intuition: 0.6, intellect: 0.4 }, 2: { empathy: 0.5, harmony: 0.5 }, 3: { leadership: 0.5, freedom: 0.5 },
  4: { harmony: 0.5, creativity: 0.5 }, 6: { leadership: 1 }, 7: { harmony: 0.5, creativity: 0.5 },
  8: { practicality: 0.6, intellect: 0.4 }, 9: { creativity: 0.5, leadership: 0.5 },
};

const AUTH_Q: Record<string, QualityVector> = {
  emotional: { empathy: 1 }, sacral: { practicality: 1 }, splenic: { intuition: 1 }, ego: { leadership: 1 },
  self: { harmony: 0.5, intuition: 0.5 }, mental: { intellect: 1 }, lunar: { intuition: 0.5, empathy: 0.5 },
};

const HDTYPE_Q: Record<string, QualityVector> = {
  manifestor: { leadership: 0.6, freedom: 0.6 }, generator: { practicality: 0.6, creativity: 0.5 },
  mg: { freedom: 0.6, practicality: 0.5 }, projector: { intellect: 0.5, harmony: 0.5, intuition: 0.3 },
  reflector: { intuition: 0.6, empathy: 0.6 },
};

const PSYCHO_Q: QualityVector[] = [
  { leadership: 1 }, { freedom: 0.5, creativity: 0.5 }, { intellect: 0.5, practicality: 0.5 }, { practicality: 1 },
  { intuition: 1 }, { practicality: 1 }, { creativity: 1 }, { empathy: 0.5, harmony: 0.5 }, { intellect: 1 },
];

const ELEMENT_CAREER: Record<ChineseElement, string> = {
  wood: 'образование, издательство, дизайн, экология, развитие людей',
  fire: 'медиа, реклама, сцена, IT-продукты, всё яркое и публичное',
  earth: 'недвижимость, строительство, сельское хозяйство, консалтинг, управление',
  metal: 'финансы, право, техника, инженерия, точные производства',
  water: 'торговля, логистика, путешествия, коммуникации, исследования',
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const listRu = (xs: string[]) =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} и ${xs[xs.length - 1]}`;
const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
};

export function computeReading(b: BirthData, now = new Date()): Reading {
  const astro = computeAstrology(b);
  const numerology = computeNumerology(b, now);
  const matrix = computeMatrix(b);
  const chinese = computeChinese(b);
  const bazi = computeBazi(b);
  const kua = computeKua(b, bazi.solarYear);
  const kabbalah = computeKabbalah(b);
  const hd = computeHumanDesign(b);
  const vedic = computeVedic(b, astro);
  const tzolkin = computeTzolkin(b);
  const ninestar = computeNineStar(b, bazi);
  const loshu = computeLoShu(b);
  const parts = { birth: b, astro, numerology, matrix, chinese, bazi, kua, kabbalah, hd, vedic, tzolkin, ninestar, loshu };
  return { ...parts, synthesis: synthesize(parts, now), computedAt: now.toISOString() };
}

type Parts = Omit<Reading, 'synthesis' | 'computedAt'>;

export function synthesize(r: Parts, now = new Date()): Synthesis {
  const { birth, astro, numerology: num, matrix, chinese, bazi, kua, kabbalah, hd, vedic, tzolkin, ninestar, loshu } = r;
  const nak = NAKSHATRAS[vedic.moonNakshatra];
  const seal = SEALS[tzolkin.kin.seal - 1];
  const tone = TONES[tzolkin.kin.tone - 1];
  const star = STARS[ninestar.year];
  const mstar = STARS[ninestar.month];
  const dasha = dashaAt(vedic.dashas, now);
  const sun = planet(astro, 'sun');
  const moon = planet(astro, 'moon');
  const venus = planet(astro, 'venus');
  const node = planet(astro, 'node');
  const sunSign = SIGNS[sun.sign];
  const moonSign = SIGNS[moon.sign];
  const ascSign = astro.asc != null ? SIGNS[signOf(astro.asc)] : null;
  const mcSign = astro.mc != null ? SIGNS[signOf(astro.mc)] : null;
  const dmEl = STEMS[bazi.dayMaster].element;
  const animal = ANIMALS[chinese.animal];

  // ---------- Качества ----------
  const contrib: { system: SystemKey; label: string; q: QualityVector; w: number }[] = [
    { system: 'astrology', label: `Солнце ${inSign(sunSign)}`, q: sunSign.q, w: 3 },
    { system: 'astrology', label: `Луна ${inSign(moonSign)}`, q: moonSign.q, w: astro.timeKnown ? 2 : 1.5 },
    { system: 'numerology', label: `Число судьбы ${num.lifePath}`, q: NUMBERS[num.lifePath].q, w: 3 },
    { system: 'numerology', label: `Число имени ${num.expression}`, q: NUMBERS[num.expression].q, w: 2 },
    { system: 'numerology', label: `Число души ${num.soul}`, q: NUMBERS[num.soul].q, w: 1.5 },
    { system: 'matrix', label: `Аркан личности: ${ARCANA[matrix.a].name}`, q: ARCANA[matrix.a].q, w: 2 },
    { system: 'matrix', label: `Зона комфорта: ${ARCANA[matrix.e].name}`, q: ARCANA[matrix.e].q, w: 1.5 },
    { system: 'matrix', label: `Таланты: ${ARCANA[matrix.b].name}`, q: ARCANA[matrix.b].q, w: 1 },
    { system: 'chinese', label: `Год ${animal.gen}`, q: animal.q, w: 1.5 },
    { system: 'chinese', label: `Стихия года: ${CH_ELEMENTS[chinese.element].name}`, q: CH_ELEMENTS[chinese.element].q, w: 0.5 },
    { system: 'bazi', label: `Владыка дня: ${STEMS[bazi.dayMaster].name} (${CH_ELEMENTS[dmEl].name})`, q: CH_ELEMENTS[dmEl].q, w: 2 },
    { system: 'fengshui', label: `Гуа ${kua.kua}: ${KUA_INFO[kua.kua].name}`, q: KUA_Q[kua.kua], w: 0.75 },
    { system: 'kabbalah', label: `Сефира имени: ${SEPHIROT[kabbalah.nameSephirah].name}`, q: SEPHIROT[kabbalah.nameSephirah].q, w: 1.5 },
    { system: 'kabbalah', label: `Сефира рождения: ${SEPHIROT[kabbalah.birthSephirah].name}`, q: SEPHIROT[kabbalah.birthSephirah].q, w: 1 },
    { system: 'humandesign', label: `Тип: ${TYPES[hd.type].name}`, q: HDTYPE_Q[hd.type], w: 2 },
    { system: 'humandesign', label: `Авторитет: ${AUTHORITIES[hd.authority].name}`, q: AUTH_Q[hd.authority], w: 1 },
    { system: 'vedic', label: `Накшатра Луны: ${nak.name}`, q: nak.q, w: astro.timeKnown ? 1.5 : 1 },
    { system: 'tzolkin', label: `Печать: ${seal.name}`, q: seal.q, w: 1.5 },
    { system: 'tzolkin', label: `Тон: ${tone.name}`, q: tone.q, w: 0.5 },
    { system: 'ninestar', label: `Звезда года: ${ninestar.year} ${star.name}`, q: star.q, w: 1 },
    { system: 'ninestar', label: `Звезда месяца: ${ninestar.month} ${mstar.name}`, q: mstar.q, w: 0.75 },
    { system: 'loshu', label: `Водитель ${loshu.driver}`, q: NUMBERS[loshu.driver].q, w: 0.75 },
  ];
  if (vedic.lagnaSign != null) contrib.push({ system: 'vedic', label: `Лагна: ${RASHIS[vedic.lagnaSign].name}`, q: SIGNS[vedic.lagnaSign].q, w: 1 });
  loshu.full.forEach((k) => {
    const l = LOSHU_LINES.find((x) => x.key === k)!;
    contrib.push({ system: 'loshu', label: l.full.name, q: l.full.q, w: 0.5 });
  });
  if (ascSign) contrib.push({ system: 'astrology', label: `Асцендент ${inSign(ascSign)}`, q: ascSign.q, w: 2 });
  (Object.keys(astro.elements) as WesternElement[]).forEach((e) => {
    const excess = (astro.elements[e] - 25) / 25;
    if (excess > 0.2) contrib.push({ system: 'astrology', label: `Акцент стихии ${ELEMENT_NAMES[e]}`, q: WEST_Q[e], w: excess });
  });
  num.psychomatrix.counts.forEach((c, i) => {
    if (c >= 3) contrib.push({ system: 'numerology', label: `Квадрат Пифагора: ${PSYCHO_CELLS[i].title.toLowerCase()}`, q: PSYCHO_Q[i], w: 0.6 });
  });
  const domBazi = (Object.keys(bazi.elements) as ChineseElement[]).reduce((a, c) => (bazi.elements[c] > bazi.elements[a] ? c : a));
  if (domBazi !== dmEl) contrib.push({ system: 'bazi', label: `Преобладает ${CH_ELEMENTS[domBazi].name}`, q: CH_ELEMENTS[domBazi].q, w: 1 });

  const raw: Record<Quality, number> = { leadership: 0, intellect: 0, empathy: 0, intuition: 0, creativity: 0, practicality: 0, freedom: 0, harmony: 0 };
  const srcs: Record<Quality, (Source & { weight: number })[]> = {
    leadership: [], intellect: [], empathy: [], intuition: [], creativity: [], practicality: [], freedom: [], harmony: [],
  };
  for (const c of contrib) {
    (Object.keys(c.q) as Quality[]).forEach((k) => {
      const v = (c.q[k] ?? 0) * c.w;
      raw[k] += v;
      srcs[k].push({ system: c.system, label: c.label, weight: v });
    });
  }
  const maxRaw = Math.max(...Object.values(raw), 1);
  const qualities: QualityScore[] = QUALITY_ORDER.map((k) => {
    const sources = srcs[k].sort((a, b2) => b2.weight - a.weight);
    const sysW: Partial<Record<SystemKey, number>> = {};
    sources.forEach((s) => (sysW[s.system] = (sysW[s.system] ?? 0) + s.weight));
    return {
      key: k,
      label: QUALITIES[k].label,
      raw: raw[k],
      score: Math.round(15 + (85 * raw[k]) / maxRaw),
      systems: (Object.keys(sysW) as SystemKey[]).filter((s) => (sysW[s] ?? 0) >= 0.5),
      sources,
    };
  });
  const ranked = [...qualities].sort((a, b2) => b2.raw - a.raw);

  // ---------- Единый баланс стихий ----------
  const unified: Record<WesternElement, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  (Object.keys(astro.elements) as WesternElement[]).forEach((e) => (unified[e] += astro.elements[e] * 0.5));
  (Object.keys(bazi.elements) as ChineseElement[]).forEach((ce) => {
    const map = CH_TO_WEST[ce];
    (Object.keys(map) as WesternElement[]).forEach((we) => (unified[we] += bazi.elements[ce] * (map[we] ?? 0) * 0.5));
  });
  const dominantElement = (Object.keys(unified) as WesternElement[]).reduce((a, c) => (unified[c] > unified[a] ? c : a));
  const baziWest = (() => {
    const m = CH_TO_WEST[domBazi];
    return (Object.keys(m) as WesternElement[]).reduce((a, c) => ((m[c] ?? 0) > (m[a] ?? 0) ? c : a));
  })();

  // ---------- Совпадения ----------
  const agreements: Insight[] = [];
  for (const q of ranked.slice(0, 4)) {
    if (q.systems.length >= 3 && q.score >= 55 && agreements.length < 3) {
      const bySys = q.systems.map((s) => {
        const top = q.sources.find((x) => x.system === s)!;
        return `${SYSTEM_NAMES_IN[s]} (${top.label})`;
      });
      agreements.push({
        title: `${q.label}: согласие ${q.systems.length} ${plural(q.systems.length, 'системы', 'систем', 'систем')}`,
        text: `${cap(QUALITIES[q.key].text)} — на это одновременно указывают ${listRu(bySys)}. Это одна из самых устойчивых ваших черт.`,
        systems: q.systems,
      });
    }
  }
  if (astro.dominantElement === baziWest) {
    agreements.push({
      title: `Стихия ${ELEMENT_NAMES[astro.dominantElement]} — и на Западе, и на Востоке`,
      text: `И натальная карта, и четыре столпа Ба Цзы выделяют одну стихию: ${ELEMENT_TEXT[astro.dominantElement]}. Опирайтесь на неё — это ваш природный ресурс.`,
      systems: ['astrology', 'bazi'],
    });
  }
  if (agreements.length === 0) {
    const q = ranked[0];
    agreements.push({
      title: `Ведущее качество — ${q.label.toLowerCase()}`,
      text: `${cap(QUALITIES[q.key].text)}: это качество набирает больше всего голосов среди систем (${listRu(q.systems.map((s) => SYSTEM_NAMES_IN[s]))}).`,
      systems: q.systems,
    });
  }

  // ---------- Противоречия ----------
  const tensions: Insight[] = [];
  const score = (k: Quality) => qualities.find((x) => x.key === k)!;
  const PAIRS: [Quality, Quality, string][] = [
    ['freedom', 'practicality', 'Жажда свободы спорит с потребностью в стабильности. Лучше всего вам подходит «свобода внутри структуры»: гибкий график, проекты с понятной целью.'],
    ['leadership', 'harmony', 'Желание вести за собой соседствует со стремлением к миру и согласию. Ваш стиль — мягкое лидерство: решать, сохраняя отношения.'],
    ['intellect', 'empathy', 'Голова и сердце говорят на разных языках. Ваша сила раскрывается, когда вы позволяете чувствам проверять выводы ума, и наоборот.'],
    ['intuition', 'practicality', 'Тонкая интуиция встречается с приземлённым прагматизмом. Доверяйте предчувствию в выборе направления, а практичности — в шагах.'],
    ['freedom', 'harmony', 'Потребность в независимости сталкивается с желанием близости. Важно договариваться с близкими о личном пространстве.'],
  ];
  for (const [a, c, text] of PAIRS) {
    const qa = score(a);
    const qc = score(c);
    if (qa.score >= 62 && qc.score >= 62) {
      tensions.push({
        title: `${qa.label} ↔ ${qc.label}`,
        text: `${text} На ${qa.label.toLowerCase()} указывают ${listRu(qa.systems.slice(0, 2).map((s) => SYSTEM_NAMES_IN[s]))}, на ${qc.label.toLowerCase()} — ${listRu(qc.systems.slice(0, 2).map((s) => SYSTEM_NAMES_IN[s]))}.`,
        systems: [...new Set([...qa.systems.slice(0, 2), ...qc.systems.slice(0, 2)])],
      });
    }
  }
  if (astro.dominantElement !== baziWest) {
    tensions.push({
      title: `${ELEMENT_NAMES[astro.dominantElement]} (Запад) ↔ ${CH_ELEMENTS[domBazi].name} (Восток)`,
      text: `Натальная карта подчёркивает стихию ${ELEMENT_NAMES[astro.dominantElement]} — ${ELEMENT_TEXT[astro.dominantElement]}, а Ба Цзы — ${CH_ELEMENTS[domBazi].name}: ${CH_ELEMENTS[domBazi].character}. Это две стороны вашей натуры: одна проявляется вовне, другая питает изнутри.`,
      systems: ['astrology', 'bazi'],
    });
  }
  if (hd.type === 'projector' && score('leadership').score >= 70) {
    tensions.push({
      title: 'Лидер, который ждёт приглашения',
      text: 'Многие системы видят в вас лидера, а дизайн человека называет вас Проектором. Вы ведёте лучше всего, когда вас позвали и признали, — а не когда пробиваетесь силой.',
      systems: ['humandesign', ...score('leadership').systems.filter((s) => s !== 'humandesign').slice(0, 2)],
    });
  }
  if ((hd.type === 'manifestor' || hd.type === 'mg') && score('harmony').score >= 75 && score('leadership').score < 55) {
    tensions.push({
      title: 'Тихий инициатор',
      text: 'Дизайн человека даёт вам энергию начинать, а остальные системы — мягкость и стремление к согласию. Начинайте смело, но информируйте близких заранее.',
      systems: ['humandesign', ...score('harmony').systems.slice(0, 2)],
    });
  }
  tensions.splice(3);
  if (tensions.length === 0) {
    const low = ranked[ranked.length - 1];
    tensions.push({
      title: `Зона роста — ${low.label.toLowerCase()}`,
      text: `Системы почти не спорят друг с другом — портрет цельный. Меньше всего голосов у качества «${low.label.toLowerCase()}» (${QUALITIES[low.key].text}): развивая его, вы станете ещё гармоничнее.`,
      systems: low.systems,
    });
  }

  // ---------- Темы ----------
  const [q1, q2, q3] = ranked;
  const themes: Theme[] = [
    {
      key: 'character', title: 'Характер', icon: '✦',
      summary: `Ядро вашей личности — ${q1.label.toLowerCase()} и ${q2.label.toLowerCase()}: ${QUALITIES[q1.key].text}, ${QUALITIES[q2.key].text}.`,
      items: [
        { system: 'astrology', label: `Солнце ${inSign(sunSign)}`, text: sunSign.character },
        ...(ascSign ? [{ system: 'astrology' as const, label: `Асцендент ${inSign(ascSign)}`, text: `Так вас видят при первой встрече: ${ascSign.keywords}.` }] : []),
        { system: 'astrology', label: `Луна ${inSign(moonSign)}`, text: `Ваш внутренний мир и эмоции: ${moonSign.keywords}.${astro.timeKnown ? '' : ' (Без времени рождения знак Луны может быть неточным.)'}` },
        { system: 'numerology', label: `Число судьбы ${num.lifePath} — ${NUMBERS[num.lifePath].title}`, text: NUMBERS[num.lifePath].character },
        { system: 'matrix', label: `Личность: ${matrix.a} — ${ARCANA[matrix.a].name}`, text: `В плюсе: ${ARCANA[matrix.a].plus}. В минусе: ${ARCANA[matrix.a].minus}.` },
        { system: 'chinese', label: animalTitle(chinese.animal, chinese.element), text: animal.character },
        { system: 'bazi', label: `Владыка дня ${STEMS[bazi.dayMaster].char} ${STEMS[bazi.dayMaster].name}`, text: CH_ELEMENTS[dmEl].dayMaster },
        { system: 'humandesign', label: TYPES[hd.type].name, text: TYPES[hd.type].text },
        { system: 'vedic', label: `Накшатра Луны: ${nak.name}`, text: nak.text },
        { system: 'tzolkin', label: tzolkin.name, text: `${seal.text} ${tone.text}` },
        { system: 'ninestar', label: `Звезда ${ninestar.year} — ${star.name}`, text: star.character },
      ],
    },
    {
      key: 'love', title: 'Любовь и отношения', icon: '♡',
      summary:
        score('freedom').score > score('harmony').score + 10
          ? 'В отношениях вам важно сохранять свободу и личное пространство: близость рождается из доверия, а не из контроля.'
          : score('harmony').score >= 65 || score('empathy').score >= 65
            ? 'Партнёрство — одна из главных тем вашей жизни: вы умеете любить глубоко и заботливо, важно не терять в отношениях себя.'
            : 'В любви вы цените искренность и уважение; отношения складываются лучше, когда в них есть общее дело и общие цели.',
      items: [
        { system: 'astrology', label: `Венера ${inSign(SIGNS[venus.sign])}`, text: SIGNS[venus.sign].love },
        ...(astro.cusps ? [{ system: 'astrology' as const, label: `VII дом ${inSign(SIGNS[signOf(astro.cusps[6])])}`, text: `В партнёре вас притягивают качества: ${SIGNS[signOf(astro.cusps[6])].keywords}.` }] : []),
        { system: 'numerology', label: `Число души ${num.soul}`, text: NUMBERS[num.soul].love },
        { system: 'chinese', label: animal.name, text: `${animal.love} Лучшая совместимость: ${animal.best.map((i) => ANIMALS[i].name).join(', ')}.` },
        { system: 'vedic', label: `Венера в знаке ${RASHIS[vp(vedic, 'venus').sign].name}${vedic.timeKnown ? `, навамша ${RASHIS[vp(vedic, 'venus').navamsa].name}` : ''}`, text: vedic.mangalDosha.present && !vedic.mangalDosha.cancelled ? 'В карте есть Мангал-доша: страстный и требовательный характер в отношениях, важно выбирать партнёра с похожим темпераментом.' : 'Карта отношений по Джйотиш без серьёзных дош: гармония строится через взаимное уважение.' },
        { system: 'ninestar', label: `Звезда ${ninestar.year}`, text: star.love },
        { system: 'humandesign', label: `Авторитет: ${AUTHORITIES[hd.authority].name}`, text: `В решениях об отношениях: ${AUTHORITIES[hd.authority].text.charAt(0).toLowerCase()}${AUTHORITIES[hd.authority].text.slice(1)}` },
        { system: 'fengshui', label: 'Направление любви', text: `Направление Янь Нянь для вас — ${kua.directions[2]}: благоприятно для спальни и совместного отдыха.` },
      ],
    },
    {
      key: 'career', title: 'Работа и призвание', icon: '◆',
      summary: `Лучше всего вы раскрываетесь там, где ценятся ${q1.label.toLowerCase()} и ${q3.label.toLowerCase()}: работа должна давать простор для ваших сильных сторон, а не только стабильный доход.`,
      items: [
        mcSign
          ? { system: 'astrology', label: `Середина неба ${inSign(mcSign)}`, text: mcSign.career }
          : { system: 'astrology', label: `Солнце ${inSign(sunSign)}`, text: sunSign.career },
        { system: 'numerology', label: `Число имени ${num.expression} — ${NUMBERS[num.expression].title}`, text: NUMBERS[num.expression].career },
        { system: 'matrix', label: `Канал денег: ${ARCANA[matrix.points.find((p) => p.key === 'money')!.value].name}`, text: `Достаток приходит через: ${ARCANA[matrix.points.find((p) => p.key === 'money')!.value].plus}.` },
        { system: 'chinese', label: animal.name, text: animal.career },
        { system: 'bazi', label: `Благоприятные стихии: ${bazi.favorable.map((e) => CH_ELEMENTS[e].name).join(', ')}`, text: `Сферы, усиливающие вас: ${ELEMENT_CAREER[bazi.favorable[0]]}.` },
        { system: 'humandesign', label: `${TYPES[hd.type].name}: ${TYPES[hd.type].strategy.toLowerCase()}`, text: TYPES[hd.type].career },
        { system: 'fengshui', label: `Направление успеха — ${kua.directions[0]}`, text: 'Садитесь лицом в направлении Шэн Ци за рабочим столом и на переговорах.' },
        { system: 'ninestar', label: `Звезда ${ninestar.year} — ${star.name}`, text: `Подходящие сферы: ${star.career}.` },
        ...(dasha ? [{ system: 'vedic' as const, label: `Сейчас: махадаша ${GRAHA_INFO[dasha.maha.lord].west}`, text: DASHA_TEXT[dasha.maha.lord] }] : []),
      ],
    },
    {
      key: 'health', title: 'Здоровье и ресурс', icon: '❋',
      summary: 'Традиции говорят о ресурсе и чувствительных зонах символически. Это повод прислушаться к себе, а не медицинская рекомендация.',
      items: [
        { system: 'astrology', label: `Солнце ${inSign(sunSign)}`, text: `Знаку традиционно соответствуют ${sunSign.body}. Ресурс восполняет стихия ${ELEMENT_NAMES[sunSign.element]}: ${ELEMENT_TEXT[sunSign.element]}.` },
        { system: 'bazi', label: `Стихия ${CH_ELEMENTS[dmEl].name}`, text: `В китайской традиции вашу стихию связывают с органами: ${CH_ELEMENTS[dmEl].organ}. ${bazi.strength === 'weak' ? 'Владыка дня слабый — важны отдых и восполнение сил.' : bazi.strength === 'strong' ? 'Владыка дня сильный — энергии много, ей нужен выход в движении.' : 'Стихии в балансе.'}` },
        { system: 'numerology', label: 'Квадрат Пифагора: здоровье', text: PSYCHO_CELLS[3].levels[cellLevel(num.psychomatrix.counts[3])] + ' ' + PSYCHO_CELLS[1].levels[cellLevel(num.psychomatrix.counts[1])] },
        { system: 'humandesign', label: hd.defined.includes('sacral') ? 'Определённый Сакрал' : 'Открытый Сакрал', text: hd.defined.includes('sacral') ? CENTERS.sacral.defined : CENTERS.sacral.open },
        { system: 'fengshui', label: `Направление здоровья — ${kua.directions[1]}`, text: 'Направление Тянь И благоприятно для изголовья кровати и места восстановления.' },
      ],
    },
    {
      key: 'path', title: 'Путь и предназначение', icon: '☊',
      summary: `Ваш путь — развивать ${QUALITIES[ranked[ranked.length - 1].key].acc}, опираясь на сильные стороны: ${q1.label.toLowerCase()} и ${q2.label.toLowerCase()}.`,
      items: [
        { system: 'astrology', label: `Северный узел ${inSign(SIGNS[node.sign])}`, text: SIGNS[node.sign].path },
        { system: 'numerology', label: `Число судьбы ${num.lifePath}`, text: NUMBERS[num.lifePath].path },
        { system: 'matrix', label: `Предназначение: ${ARCANA[matrix.personal].name} → ${ARCANA[matrix.social].name} → ${ARCANA[matrix.spiritual].name}`, text: `Личное (до ~40 лет): ${ARCANA[matrix.personal].plus}. Социальное: ${ARCANA[matrix.social].plus}. Духовное: ${ARCANA[matrix.spiritual].plus}.` },
        { system: 'kabbalah', label: `Сефира ${SEPHIROT[kabbalah.nameSephirah].name} — ${SEPHIROT[kabbalah.nameSephirah].meaning}`, text: SEPHIROT[kabbalah.nameSephirah].text },
        { system: 'tzolkin', label: `Ведущий кин: ${kinName(tzolkin.oracle.guide)}`, text: `Ваш проводник — ${SEALS[tzolkin.oracle.guide.seal - 1].power.toLowerCase()}: ${SEALS[tzolkin.oracle.guide.seal - 1].text.charAt(0).toLowerCase()}${SEALS[tzolkin.oracle.guide.seal - 1].text.slice(1)}` },
        { system: 'loshu', label: `Водитель ${loshu.driver}, проводник ${loshu.conductor}`, text: `Водитель — то, какими вы видите себя: ${NUMBERS[loshu.driver].title.toLowerCase()}. Проводник — к чему ведёт жизнь: ${NUMBERS[loshu.conductor].title.toLowerCase()}.` },
        { system: 'humandesign', label: `Профиль ${hd.profile.join('/')} — ${LINES[hd.profile[0]]} / ${LINES[hd.profile[1]]}`, text: `Стратегия: ${TYPES[hd.type].strategy.toLowerCase()}. Признак верного пути — ${TYPES[hd.type].signature}, сигнал сбиться с него — ${TYPES[hd.type].notSelf}.` },
      ],
    },
  ];

  // ---------- Портрет ----------
  const portrait =
    `${birth.firstName || 'Ваш'}${birth.firstName ? ', ваш' : ''} общий портрет собран из двенадцати систем. ` +
    `Сильнее всего в нём звучат ${q1.label.toLowerCase()}, ${q2.label.toLowerCase()} и ${q3.label.toLowerCase()}. ` +
    `Ведущая стихия — ${ELEMENT_NAMES[dominantElement]}: ${ELEMENT_TEXT[dominantElement]}. ` +
    `Солнце ${inSign(sunSign)}, число судьбы ${num.lifePath} («${NUMBERS[num.lifePath].title}»), год ${animal.gen}, ` +
    `аркан личности ${ARCANA[matrix.a].name}, кин «${tzolkin.name}», накшатра ${nak.name} и тип «${TYPES[hd.type].name}» складываются в образ человека, ` +
    `для которого главное — ${QUALITIES[q1.key].text}.`;

  const keyNumbers: Synthesis['keyNumbers'] = [
    { label: 'Число судьбы', value: String(num.lifePath), system: 'numerology' },
    { label: 'Число имени', value: String(num.expression), system: 'numerology' },
    { label: 'Число души', value: String(num.soul), system: 'numerology' },
    { label: `Личный год ${num.personalYearOf}`, value: String(num.personalYear), system: 'numerology' },
    { label: 'Аркан личности', value: String(matrix.a), system: 'matrix' },
    { label: 'Число Гуа', value: String(kua.kua), system: 'fengshui' },
    { label: 'Профиль', value: hd.profile.join('/'), system: 'humandesign' },
    { label: 'Гематрия', value: String(kabbalah.gematria), system: 'kabbalah' },
    { label: 'Кин', value: String(tzolkin.kin.kin), system: 'tzolkin' },
    { label: 'Девять звёзд Ки', value: `${ninestar.year}·${ninestar.month}·${ninestar.tower}`, system: 'ninestar' },
    { label: 'Водитель / проводник', value: `${loshu.driver}/${loshu.conductor}`, system: 'loshu' },
  ];

  return { portrait, qualities, elements: unified, dominantElement, agreements, tensions, themes, keyNumbers };
}
