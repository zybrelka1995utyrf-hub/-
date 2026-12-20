import type { Reading } from '../synthesis';
import { SYSTEM_NAMES } from '../synthesis';
import type { ChineseElement, SystemKey } from '../types';
import { ASPECTS, planet, type PlanetKey } from '../astro';
import { vp } from '../vedic';
import { angleDiff, digitSum, reduce22 } from '../util';
import { SIGNS } from '../data/signs';
import { NUMBERS } from '../data/numbers';
import { ARCANA } from '../data/arcana';
import { ANIMALS, BRANCHES, CH_ELEMENTS, CONTROLS, GENERATES, KUA_INFO, STEMS } from '../data/chinese';
import { NAKSHATRAS, RASHIS } from '../data/vedic';
import { STARS } from '../data/ninestar';
import { SEPHIROT, PATHS } from '../data/kabbalah';
import { CENTER_GATES, CHANNELS, CENTERS, TYPES, type CenterKey } from '../data/humandesign';
import { SEALS } from '../data/tzolkin';
import { oracleOf, sealName } from '../tzolkin';
import {
  ASPECT_LOC, FRIENDSHIP, GANA_NAMES, GANA_TABLE, GROWTH_ADVICE, HARMS, INDEX_LABELS, KOOTAS, NADI_NAMES, NAK_GANA,
  NAK_NADI, NAK_YONI, P_INS, P_NOM, PUNISH_GROUPS, REL_SPHERES, RELATIONS, SELF_PUNISH, SIGN_LORD, SIX_HARMONY,
  SPHERE_REMAP, STAR_ELEMENT, STEM_COMBOS, SYN, SYSTEM_WEIGHT, TRIAD_NAMES, TRIADS, VARNA, VARNA_NAMES, VASHYA_NAMES,
  VASHYA_TABLE, YONI_ANIMALS, YONI_TABLE, vashyaOf, type KootaKey, type PairSphere, type Relation,
} from './data';

import { CAL } from './calib';

export * from './data';

export interface PairFactor {
  system: SystemKey;
  title: string;
  text: string;
  /** −2 … +2: знак — гармония или напряжение, модуль — сила */
  value: number;
  /** Вклад в сферы (вес; отрицательный вес меняет знак вклада) */
  spheres: Partial<Record<PairSphere, number>>;
}

export interface SystemCompat {
  system: SystemKey;
  name: string;
  score: number;
  summary: string;
  factors: PairFactor[];
}

export interface SynAspect {
  a: PlanetKey | 'asc';
  b: PlanetKey | 'asc';
  type: (typeof ASPECTS)[number]['key'];
  orb: number;
}

export interface Koota {
  key: KootaKey;
  name: string;
  max: number;
  score: number;
  about: string;
  detail: string;
}

export interface GunaResult {
  total: number;
  kootas: Koota[];
  verdict: string;
  /** Кто в расчёте занимает роль «жениха» (индекс 0 или 1) */
  groom: 0 | 1;
  roleNote: string | null;
  mangal: string;
}

export interface SphereScore {
  key: PairSphere;
  label: string;
  icon: string;
  score: number;
  pro: SystemKey[];
  con: SystemKey[];
}

export interface PairInsight {
  title: string;
  text: string;
  systems: SystemKey[];
}

export interface CompatResult {
  relation: Relation;
  names: [string, string];
  index: number;
  label: string;
  summary: string;
  spheres: SphereScore[];
  systems: SystemCompat[];
  agreements: PairInsight[];
  tensions: PairInsight[];
  growth: { sphere: PairSphere; title: string; text: string }[];
  strengths: PairFactor[];
  challenges: PairFactor[];
  synastry: SynAspect[];
  guna: GunaResult | null;
  pairNumber: number;
  pairMatrix: { label: string; arcanum: number }[];
  /** Сырые суммы до калибровки (для настройки шкалы) */
  stats: { sphereRaw: Record<string, number>; sysRaw: Record<string, number>; zIndex: number };
  composite: { channels: { gates: [number, number]; name: string; kind: 'em' | 'companion' | 'dominance' | 'compromise' }[]; defined: CenterKey[] };
}

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** Калиброванная оценка: «средняя» пара ≈ 60, редкие крайности ближе к 20 и 95 */
const calScore = (raw: number, cal: [number, number] | undefined) => {
  const [m, sd] = cal ?? [0, 3];
  return Math.round(clamp(60 + 32 * Math.tanh((0.85 * (raw - m)) / (sd || 1)), 5, 97));
};
const zOf = (raw: number, cal: [number, number] | undefined) => {
  const [m, sd] = cal ?? [0, 3];
  return (raw - m) / (sd || 1);
};
/** z-оценка Гуна Милан относительно среднего ≈ 19,5 из 36 */
const gunaZ = (total: number) => (total - 19.5) / 5.5;
const firstName = (r: Reading) => (r.birth.firstName.trim().split(/\s+/)[0] || 'Друг');

const elementRel = (a: ChineseElement, b: ChineseElement): 'same' | 'aGen' | 'bGen' | 'aCtl' | 'bCtl' => {
  if (a === b) return 'same';
  if (GENERATES[a] === b) return 'aGen';
  if (GENERATES[b] === a) return 'bGen';
  if (CONTROLS[a] === b) return 'aCtl';
  return 'bCtl';
};
const hasPair = (list: [number, number][], x: number, y: number) => list.some(([p, q]) => (p === x && q === y) || (p === y && q === x));
const reduce9 = (n: number) => {
  let x = n;
  while (x > 9) x = digitSum(x);
  return x;
};

// ---------------- Астрология ----------------

const SYN_POINTS: (PlanetKey | 'asc')[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'asc'];
const SIGN_DIST_TEXT: Record<number, [number, string]> = {
  0: [1, 'один знак: вы узнаёте в другом себя — много общего, но и общие слабости'],
  1: [-0.4, 'соседние знаки: разные темпераменты, которым нужно время, чтобы притереться'],
  2: [1, 'знаки в секстиле: дружеское, лёгкое взаимодействие и общие интересы'],
  3: [-0.8, 'знаки в квадрате: разные подходы к жизни, отсюда трения и рост'],
  4: [1.5, 'знаки одной стихии: естественное понимание и похожий взгляд на мир'],
  5: [-0.4, 'знаки в квинконсе: вам нужно учиться языку друг друга'],
  6: [0.4, 'противоположные знаки: притяжение противоположностей и взаимное дополнение'],
};

function synastry(a: Reading, b: Reading): SynAspect[] {
  const pos = (r: Reading, k: PlanetKey | 'asc') => (k === 'asc' ? r.astro.asc : planet(r.astro, k).lon);
  const res: SynAspect[] = [];
  for (const pa of SYN_POINTS) {
    const la = pos(a, pa);
    if (la == null) continue;
    for (const pb of SYN_POINTS) {
      const lb = pos(b, pb);
      if (lb == null) continue;
      if (pa === 'asc' && pb === 'asc') continue;
      const d = angleDiff(la, lb);
      const lum = ['sun', 'moon'].includes(pa) || ['sun', 'moon'].includes(pb);
      for (const asp of ASPECTS) {
        const orbMax = asp.orb * (lum ? 0.85 : 0.65);
        const orb = Math.abs(d - asp.angle);
        if (orb <= orbMax) res.push({ a: pa, b: pb, type: asp.key, orb: Math.round(orb * 10) / 10 });
      }
    }
  }
  return res.sort((x, y) => x.orb - y.orb);
}

function astroFactors(a: Reading, b: Reading, na: string, nb: string, syn: SynAspect[]): PairFactor[] {
  const f: PairFactor[] = [];
  for (const s of syn) {
    const key = [s.a, s.b].sort().join('-');
    const info = SYN[key];
    if (!info) continue;
    const harm = s.type === 'trine' || s.type === 'sextile' || (s.type === 'conjunction' && info.conj !== 'tens');
    const strength = 1 - (s.orb / 8) * 0.5;
    const isVM = key === 'mars-venus';
    let value = (harm ? 1 : -1) * strength * (s.type === 'conjunction' || s.type === 'opposition' ? 1.3 : 1);
    let spheres = info.spheres;
    if (isVM && !harm) {
      // Напряжённые аспекты Венеры и Марса — тоже притяжение, но с трениями
      spheres = { passion: -1.2, daily: 0.5, communication: 0.3 };
      value = -0.6 * strength;
    }
    const title = `${P_NOM[s.a]} (${na}) ${ASPECT_LOC[s.type]} ${P_INS[s.b]} (${nb})`;
    f.push({ system: 'astrology', title, text: harm ? info.harm : info.tens, value: Math.round(value * 100) / 100, spheres });
  }
  // Знаки Солнца
  const sa = planet(a.astro, 'sun').sign;
  const sb = planet(b.astro, 'sun').sign;
  const dist = Math.min((sa - sb + 12) % 12, (sb - sa + 12) % 12);
  const [v, t] = SIGN_DIST_TEXT[dist];
  f.push({
    system: 'astrology',
    title: `Знаки Солнца: ${SIGNS[sa].name} и ${SIGNS[sb].name}`,
    text: `${t[0].toUpperCase()}${t.slice(1)}.`,
    value: v,
    spheres: { goals: 0.5, communication: 0.5, fun: 0.5 },
  });
  // Ведущие стихии
  const ea = a.astro.dominantElement;
  const eb = b.astro.dominantElement;
  const good = (x: string, y: string) => x === y || [x, y].sort().join() === 'air,fire' || [x, y].sort().join() === 'earth,water';
  const ELN: Record<string, string> = { fire: 'Огонь', earth: 'Земля', air: 'Воздух', water: 'Вода' };
  f.push({
    system: 'astrology',
    title: `Стихии карт: ${ELN[ea]} и ${ELN[eb]}`,
    text: good(ea, eb)
      ? ea === eb
        ? 'Одна ведущая стихия: похожий темперамент и способ восстанавливать силы.'
        : 'Стихии питают друг друга: огонь и воздух разжигают, земля и вода создают плодородную почву.'
      : 'Разные стихии: одному нужен простор, другому опора. Разница становится ресурсом, если её уважать.',
    value: good(ea, eb) ? 0.8 : -0.5,
    spheres: { daily: 0.6, fun: 0.4, communication: 0.3 },
  });
  return f;
}

export interface MoonPos { sign: number; deg: number; nak: number }

/** Ашта-кута: баллы восьми кут для Луны «жениха» (g) и «невесты» (b) */
export function ashtakoota(gm: MoonPos, bm: MoonPos) {
  const varna = VARNA[gm.sign] >= VARNA[bm.sign] ? 1 : 0;
  const vg = vashyaOf(gm.sign, gm.deg);
  const vb = vashyaOf(bm.sign, bm.deg);
  const vashya = VASHYA_TABLE[vg][vb];
  const taraOk = (from: number, to: number) => ![3, 5, 7].includes((((to - from + 27) % 27) + 1) % 9);
  const t1 = taraOk(bm.nak, gm.nak);
  const t2 = taraOk(gm.nak, bm.nak);
  const tara = t1 && t2 ? 3 : t1 || t2 ? 1.5 : 0;
  const [yg] = NAK_YONI[gm.nak];
  const [yb] = NAK_YONI[bm.nak];
  const yoni = YONI_TABLE[yg][yb];
  const lg = SIGN_LORD[gm.sign];
  const lb = SIGN_LORD[bm.sign];
  const fr = FRIENDSHIP[lg][lb] + FRIENDSHIP[lb][lg];
  const maitri = lg === lb ? 5 : fr === 2 ? 5 : fr === 1 ? 4 : fr === 0 ? (FRIENDSHIP[lg][lb] === 0 ? 3 : 1) : fr === -1 ? 0.5 : 0;
  const gana = GANA_TABLE[NAK_GANA[gm.nak]][NAK_GANA[bm.nak]];
  const dist = ((gm.sign - bm.sign + 12) % 12) + 1;
  const pairD = [dist, 14 - dist].map((x) => ((x - 1) % 12) + 1).sort((x, y) => x - y).join('/');
  const bhakoot = ['2/12', '5/9', '6/8'].includes(pairD) ? 0 : 7;
  const nadi = NAK_NADI[gm.nak] === NAK_NADI[bm.nak] ? 0 : 8;
  const scores: Record<KootaKey, number> = { varna, vashya, tara, yoni, maitri, gana, bhakoot, nadi };
  return { scores, total: Object.values(scores).reduce((x, y) => x + y, 0), info: { vg, vb, t1, t2, yg, yb, lg, lb, pairD } };
}

// ---------------- Джйотиш: Гуна Милан ----------------

function guna(a: Reading, b: Reading, na: string, nb: string): GunaResult {
  // «Жених» — мужчина пары; в однополой паре — первый выбранный человек
  const groom: 0 | 1 = a.birth.gender === 'm' || b.birth.gender !== 'm' ? 0 : 1;
  const roleNote = a.birth.gender === b.birth.gender
    ? 'Метод создан для пары «мужчина — женщина»: в этой паре роли распределены по порядку выбора, поэтому несимметричные куты (Варна, Вашья, Гана) читайте как ориентир.'
    : null;
  const G = groom === 0 ? a : b;
  const B = groom === 0 ? b : a;
  const gN = groom === 0 ? na : nb;
  const bN = groom === 0 ? nb : na;
  const gm = vp(G.vedic, 'moon');
  const bm = vp(B.vedic, 'moon');
  const gNak = G.vedic.moonNakshatra;
  const bNak = B.vedic.moonNakshatra;

  const k = ashtakoota({ sign: gm.sign, deg: gm.deg, nak: gNak }, { sign: bm.sign, deg: bm.deg, nak: bNak });
  const { vg, vb, t1, t2, yg, yb, lg, lb, pairD } = k.info;

  const R = (i: number) => RASHIS[i].name;
  const N = (i: number) => NAKSHATRAS[i].name;
  const details: Record<KootaKey, string> = {
    varna: `${gN}: ${VARNA_NAMES[VARNA[gm.sign]]}, ${bN}: ${VARNA_NAMES[VARNA[bm.sign]]}.`,
    vashya: `${gN}: ${VASHYA_NAMES[vg]}, ${bN}: ${VASHYA_NAMES[vb]}.`,
    tara: t1 && t2 ? 'Накшатры благоприятны друг для друга в обе стороны.' : t1 || t2 ? 'Накшатры благоприятны только в одну сторону.' : 'Накшатры неблагоприятны друг для друга в обе стороны.',
    yoni: `${gN}: ${YONI_ANIMALS[yg]} (${N(gNak)}), ${bN}: ${YONI_ANIMALS[yb]} (${N(bNak)}).`,
    maitri: `Управители знаков Луны: ${R(gm.sign)} — ${lordName(lg)}, ${R(bm.sign)} — ${lordName(lb)}.`,
    gana: `${gN}: ${GANA_NAMES[NAK_GANA[gNak]]}, ${bN}: ${GANA_NAMES[NAK_GANA[bNak]]}.`,
    bhakoot: `Луны в знаках ${R(gm.sign)} и ${R(bm.sign)}: положение ${pairD.replace('/', ' к ')}.`,
    nadi: NAK_NADI[gNak] === NAK_NADI[bNak] ? `Одинаковая нади (${NADI_NAMES[NAK_NADI[gNak]]}) — по традиции это главный повод для осторожности; в классических текстах есть исключения, например одна накшатра с разными падами.` : `Нади разные (${NADI_NAMES[NAK_NADI[gNak]]} и ${NADI_NAMES[NAK_NADI[bNak]]}) — хороший знак.`,
  };
  const scores = k.scores;
  const kootas: Koota[] = KOOTAS.map((k) => ({ key: k.key, name: k.name, max: k.max, about: k.about, score: scores[k.key], detail: details[k.key] }));
  const total = kootas.reduce((s, k) => s + k.score, 0);
  const verdict = total >= 33
    ? 'Превосходное совпадение по традиции: союз считается очень гармоничным.'
    : total >= 25
      ? 'Хорошее совпадение: традиция считает такой союз благоприятным.'
      : total >= 18
        ? 'Средний результат: выше традиционного порога в 18 баллов, союз считается допустимым.'
        : 'Ниже традиционного порога в 18 баллов. Это не запрет: астрологи смотрят и на другие факторы карты, а в жизни многое решают договорённости.';
  const ga = G.vedic.mangalDosha;
  const ba = B.vedic.mangalDosha;
  const md = (x: typeof ga) => x.present && !x.cancelled;
  const mangal = md(ga) && md(ba)
    ? 'Мангал-доша есть у обоих — по традиции она взаимно уравновешивается.'
    : md(ga) || md(ba)
      ? `Мангал-доша есть только у одного (${md(ga) ? gN : bN}): традиция советует больше терпения в спорах и уважения к темпераменту.`
      : 'Мангал-доши нет ни у одного — дополнительных предостережений нет.';
  return { total, kootas, verdict, groom, roleNote, mangal };
}

const LORD_NAMES: Record<string, string> = { sun: 'Сурья', moon: 'Чандра', mars: 'Мангала', mercury: 'Будха', jupiter: 'Гуру', venus: 'Шукра', saturn: 'Шани' };
const lordName = (g: string) => LORD_NAMES[g];

function vedicFactors(a: Reading, b: Reading, rel: Relation, g: GunaResult): PairFactor[] {
  const keep: KootaKey[] = rel === 'love' ? KOOTAS.map((k) => k.key) : ['tara', 'maitri', 'gana', 'bhakoot'];
  const f: PairFactor[] = g.kootas.filter((k) => keep.includes(k.key)).map((k) => {
    const ratio = k.score / k.max;
    const info = KOOTAS.find((x) => x.key === k.key)!;
    return {
      system: 'vedic',
      title: `${k.name}: ${fmtNum(k.score)} из ${k.max}`,
      text: `${cap(k.about)}. ${k.detail}`,
      value: Math.round((ratio - 0.5) * 3 * 100) / 100,
      spheres: { ...info.spheres },
    };
  });
  if (rel === 'love') {
    const both = g.mangal.startsWith('Мангал-доша есть у обоих');
    const one = g.mangal.includes('только у одного');
    f.push({ system: 'vedic', title: 'Мангал-доша', text: g.mangal, value: both ? 0.5 : one ? -0.8 : 0.3, spheres: { daily: 0.6, passion: 0.3 } });
  }
  // Луны в накшатрах — описание
  const ma = NAKSHATRAS[a.vedic.moonNakshatra].name;
  const mb = NAKSHATRAS[b.vedic.moonNakshatra].name;
  if (ma === mb) {
    f.push({ system: 'vedic', title: `Общая накшатра Луны: ${ma}`, text: 'Луны в одной накшатре: очень похожие эмоциональные потребности и внутренние ритмы.', value: 0.6, spheres: { feelings: 0.6, trust: 0.4 } });
  }
  return f;
}

// ---------------- Нумерология ----------------

const TRIAD_OF = (n: number) => ([1, 5, 7].includes(n) ? 0 : [2, 4, 8].includes(n) ? 1 : 2);
const TRIAD_TITLE = ['ум и независимость', 'дело и надёжность', 'творчество и чувства'];
function numRel(x: number, y: number): [number, string] {
  const a = reduce9(x);
  const b = reduce9(y);
  if (a === b) return [0.8, 'одинаковые числа: вы понимаете мотивы друг друга, но и ошибки у вас похожие'];
  const ta = TRIAD_OF(a);
  const tb = TRIAD_OF(b);
  if (ta === tb) return [1.2, `числа из одной группы (${TRIAD_TITLE[ta]}): естественное взаимопонимание`];
  if ((ta === 0 && tb === 1) || (ta === 1 && tb === 0)) return [-1, 'числа из разных групп: свобода одного спорит с потребностью другого в порядке'];
  return [-0.2, 'числа из разных групп: подходы разные, но совместимые — нужна гибкость с обеих сторон'];
}

function numerologyFactors(a: Reading, b: Reading, na: string, nb: string): { factors: PairFactor[]; pairNumber: number } {
  const A = a.numerology;
  const B = b.numerology;
  const f: PairFactor[] = [];
  const add = (title: string, x: number, y: number, spheres: Partial<Record<PairSphere, number>>, what: string) => {
    const [v, t] = numRel(x, y);
    f.push({ system: 'numerology', title: `${title}: ${x} (${na}) и ${y} (${nb})`, text: `${cap(what)} — ${t}.`, value: v, spheres });
  };
  add('Числа судьбы', A.lifePath, B.lifePath, { goals: 1, daily: 0.5, roles: 0.5 }, 'жизненные пути');
  add('Числа души', A.soul, B.soul, { feelings: 1, support: 0.5, trust: 0.3 }, 'внутренние желания');
  add('Числа выражения', A.expression, B.expression, { communication: 1, roles: 0.5 }, 'способы проявлять себя');
  const pairNumber = reduce9(reduce9(A.lifePath) + reduce9(B.lifePath));
  const info = NUMBERS[pairNumber];
  f.push({
    system: 'numerology',
    title: `Число пары: ${pairNumber} — ${info.title}`,
    text: `Сумма чисел судьбы описывает характер союза: ${info.essence.charAt(0).toLowerCase()}${info.essence.slice(1)}`,
    value: 0,
    spheres: {},
  });
  return { factors: f, pairNumber };
}

// ---------------- Матрица судьбы ----------------

function matrixFactors(a: Reading, b: Reading): { factors: PairFactor[]; points: { label: string; arcanum: number }[] } {
  const A = a.matrix;
  const B = b.matrix;
  const points = [
    { label: 'Центр пары — суть союза', arcanum: reduce22(A.e + B.e) },
    { label: 'Как пару видят другие', arcanum: reduce22(A.a + B.a) },
    { label: 'Ресурс пары', arcanum: reduce22(A.b + B.b) },
    { label: 'Задача пары', arcanum: reduce22(A.c + B.c) },
  ];
  const f: PairFactor[] = points.map((p) => {
    const ar = ARCANA[p.arcanum];
    return {
      system: 'matrix',
      title: `${p.label}: ${p.arcanum} — ${ar.name}`,
      text: `В плюсе: ${ar.plus}. В минусе: ${ar.minus}.`,
      value: 0,
      spheres: {},
    };
  });
  if (A.e === B.e) {
    f.push({ system: 'matrix', title: 'Общая зона комфорта', text: `У вас одинаковый центр матрицы (${A.e} — ${ARCANA[A.e].name}): вам комфортно в одних и тех же ситуациях.`, value: 1, spheres: { daily: 0.6, feelings: 0.4 } });
  }
  if (A.a === B.a) {
    f.push({ system: 'matrix', title: 'Одинаковый аркан личности', text: `Вы похоже проявляете себя (${A.a} — ${ARCANA[A.a].name}): легко узнаёте друг друга.`, value: 0.6, spheres: { communication: 0.5, fun: 0.3 } });
  }
  return { factors: f, points };
}

// ---------------- Китайский гороскоп ----------------

function branchRel(x: number, y: number): { value: number; title: string; text: string } | null {
  if (x === y) {
    if (SELF_PUNISH.includes(x)) return { value: -0.3, title: 'Один знак (самонаказание)', text: 'Один знак с «самонаказанием»: вы хорошо понимаете друг друга, но склонны усиливать общие слабости.' };
    return { value: 1, title: 'Один знак', text: 'Один знак: похожие ценности и ритм жизни.' };
  }
  const tri = TRIADS.findIndex((t) => t.includes(x) && t.includes(y));
  if (tri >= 0) return { value: 2, title: `Союз трёх гармоний — ${TRIAD_NAMES[tri].split(':')[0]}`, text: `Знаки одной тройки (${TRIAD_NAMES[tri].split(': ')[1]}): одно из лучших сочетаний, вы естественные союзники.` };
  if (hasPair(SIX_HARMONY, x, y)) return { value: 1.8, title: 'Шесть гармоний («тайные друзья»)', text: 'Знаки-«тайные друзья»: глубокая поддержка и взаимное дополнение.' };
  if ((x - y + 12) % 12 === 6) return { value: -2, title: 'Противостояние', text: 'Противоположные знаки: сильное притяжение, но и прямое столкновение характеров. Нужно много уважения к различиям.' };
  if (hasPair(HARMS, x, y)) return { value: -1, title: 'Вред', text: 'Сочетание «вреда»: мелкие обиды и недопонимания копятся незаметно. Помогает регулярно обсуждать мелочи.' };
  if (PUNISH_GROUPS.some((g) => g.includes(x) && g.includes(y))) return { value: -0.8, title: 'Наказание', text: 'Сочетание «наказания»: вы испытываете друг друга на прочность. Нужны ясные правила и уважение границ.' };
  return { value: 0.3, title: 'Нейтральное сочетание', text: 'Нейтральное сочетание: без особой поддержки и без конфликта, многое зависит от вас.' };
}

function chineseFactors(a: Reading, b: Reading, na: string, nb: string, rel: Relation): PairFactor[] {
  const f: PairFactor[] = [];
  const ya = a.chinese.animal;
  const yb = b.chinese.animal;
  const r = branchRel(ya, yb);
  if (r) {
    f.push({
      system: 'chinese',
      title: `${ANIMALS[ya].name} и ${ANIMALS[yb].name}: ${r.title.toLowerCase()}`,
      text: r.text,
      value: r.value,
      spheres: { feelings: 0.6, daily: 0.7, trust: 0.6, fun: 0.4 },
    });
  }
  if (rel === 'love') {
    const da = a.bazi.day.branch;
    const db = b.bazi.day.branch;
    const d = branchRel(da, db);
    if (d && d.value !== 0.3) {
      f.push({
        system: 'chinese',
        title: `Дворцы супругов: ${BRANCHES[da].char} и ${BRANCHES[db].char} — ${d.title.toLowerCase()}`,
        text: `Ветви дня рождения — «дворцы супругов» — описывают близкую жизнь: ${d.text.charAt(0).toLowerCase()}${d.text.slice(1)}`,
        value: d.value,
        spheres: { passion: 0.6, feelings: 0.5, daily: 0.5 },
      });
    }
  }
  const ea = a.chinese.element;
  const eb = b.chinese.element;
  const er = elementRel(ea, eb);
  const EN = (e: ChineseElement) => CH_ELEMENTS[e].name;
  const T: Record<typeof er, [number, string]> = {
    same: [0.6, `Стихия года одна — ${EN(ea)}: похожая энергия.`],
    aGen: [1, `${EN(ea)} (${na}) порождает ${EN(eb)} (${nb}): ${na} естественно поддерживает ${nb}.`],
    bGen: [1, `${EN(eb)} (${nb}) порождает ${EN(ea)} (${na}): ${nb} естественно поддерживает ${na}.`],
    aCtl: [-0.7, `${EN(ea)} (${na}) контролирует ${EN(eb)} (${nb}): ${na} невольно давит, ${nb} стоит беречь свободу.`],
    bCtl: [-0.7, `${EN(eb)} (${nb}) контролирует ${EN(ea)} (${na}): ${nb} невольно давит, ${na} стоит беречь свободу.`],
  };
  f.push({ system: 'chinese', title: `Стихии года: ${EN(ea)} и ${EN(eb)}`, text: T[er][1], value: T[er][0], spheres: { support: 0.6, roles: 0.5 } });
  return f;
}

// ---------------- Ба Цзы ----------------

function baziFactors(a: Reading, b: Reading, na: string, nb: string): PairFactor[] {
  const f: PairFactor[] = [];
  const sa = a.bazi.dayMaster;
  const sb = b.bazi.dayMaster;
  const ea = STEMS[sa].element;
  const eb = STEMS[sb].element;
  const EN = (e: ChineseElement) => CH_ELEMENTS[e].name;
  if (hasPair(STEM_COMBOS, sa, sb)) {
    f.push({
      system: 'bazi',
      title: `Союз стволов дня: ${STEMS[sa].char} ${STEMS[sa].name} + ${STEMS[sb].char} ${STEMS[sb].name}`,
      text: 'Владыки дня образуют «союз небесных стволов» — один из самых сильных знаков притяжения и взаимного тяготения в Ба Цзы.',
      value: 2,
      spheres: { passion: 0.8, feelings: 0.8, trust: 0.5 },
    });
  }
  const er = elementRel(ea, eb);
  const T: Record<typeof er, [number, string, Partial<Record<PairSphere, number>>]> = {
    same: [0.5, `Владыки дня одной стихии (${EN(ea)}): вы как зеркала — понимаете друг друга, но можете соперничать.`, { communication: 0.6, roles: -0.4, fun: 0.4 }],
    aGen: [1.2, `${EN(ea)} (${na}) питает ${EN(eb)} (${nb}): ${na} даёт ${nb} силы и заботу.`, { support: 1, feelings: 0.4, growth: 0.4 }],
    bGen: [1.2, `${EN(eb)} (${nb}) питает ${EN(ea)} (${na}): ${nb} даёт ${na} силы и заботу.`, { support: 1, feelings: 0.4, growth: 0.4 }],
    aCtl: [-0.8, `${EN(ea)} (${na}) управляет ${EN(eb)} (${nb}): ${na} задаёт рамки, ${nb} может чувствовать давление. В деле это бывает полезно, в близости — требует такта.`, { roles: 0.8, daily: 0.5 }],
    bCtl: [-0.8, `${EN(eb)} (${nb}) управляет ${EN(ea)} (${na}): ${nb} задаёт рамки, ${na} может чувствовать давление. В деле это бывает полезно, в близости — требует такта.`, { roles: 0.8, daily: 0.5 }],
  };
  f.push({ system: 'bazi', title: `Владыки дня: ${EN(ea)} и ${EN(eb)}`, text: T[er][1], value: T[er][0], spheres: T[er][2] });
  // Кто кого «подпитывает» стихиями
  const strongest = (r: Reading) => (Object.entries(r.bazi.elements) as [ChineseElement, number][]).sort((x, y) => y[1] - x[1])[0][0];
  const supply = (from: Reading, to: Reading, nFrom: string, nTo: string) => {
    const el = strongest(from);
    if (to.bazi.favorable.includes(el)) {
      f.push({ system: 'bazi', title: `${nFrom} приносит ${nTo} нужную стихию`, text: `В карте ${nFrom} сильнее всего ${EN(el)} — именно эта стихия благоприятна для ${nTo}. Рядом с ${nFrom} у ${nTo} прибавляется сил.`, value: 1, spheres: { support: 0.8, money: 0.4, growth: 0.4 } });
    } else if (to.bazi.unfavorable.includes(el)) {
      f.push({ system: 'bazi', title: `${nFrom} усиливает лишнюю для ${nTo} стихию`, text: `В карте ${nFrom} сильнее всего ${EN(el)} — для ${nTo} эта стихия в избытке. Важно, чтобы у ${nTo} было время восстанавливаться самостоятельно.`, value: -0.6, spheres: { support: 0.6, daily: 0.4 } });
    }
  };
  supply(a, b, na, nb);
  supply(b, a, nb, na);
  return f;
}

// ---------------- Гуа (фэн-шуй) ----------------

function kuaFactors(a: Reading, b: Reading, na: string, nb: string): PairFactor[] {
  const ka = a.kua;
  const kb = b.kua;
  const same = ka.group === kb.group;
  const GN = { east: 'восточная', west: 'западная' } as const;
  return [{
    system: 'fengshui',
    title: `Числа Гуа: ${ka.kua} и ${kb.kua} (${same ? `обе — ${GN[ka.group]} группа` : 'разные группы'})`,
    text: same
      ? `${na} и ${nb} комфортно в одних и тех же направлениях: легко выбрать общую спальню и расстановку. ${KUA_INFO[ka.kua].name} и ${KUA_INFO[kb.kua].name}.`
      : `Благоприятные направления у вас разные. Это решается расстановкой: общие зоны — по нейтральным направлениям, личные места — по своим (раздел «Фэн-шуй дома» подскажет как).`,
    value: same ? 1 : -0.6,
    spheres: { daily: 1 },
  }];
}

// ---------------- Девять звёзд Ки ----------------

function ninestarFactors(a: Reading, b: Reading, na: string, nb: string): PairFactor[] {
  const f: PairFactor[] = [];
  const rel = (x: number, y: number, what: string, spheres: Partial<Record<PairSphere, number>>) => {
    const ex = STAR_ELEMENT[x] as ChineseElement;
    const ey = STAR_ELEMENT[y] as ChineseElement;
    const r = elementRel(ex, ey);
    const v = r === 'same' ? 0.6 : r === 'aGen' || r === 'bGen' ? 1 : -0.7;
    const t = r === 'same'
      ? 'одна стихия: похожая природа'
      : r === 'aGen' ? `${STARS[x].element} (${na}) питает ${STARS[y].element} (${nb})`
        : r === 'bGen' ? `${STARS[y].element} (${nb}) питает ${STARS[x].element} (${na})`
          : r === 'aCtl' ? `${STARS[x].element} (${na}) сдерживает ${STARS[y].element} (${nb})` : `${STARS[y].element} (${nb}) сдерживает ${STARS[x].element} (${na})`;
    f.push({ system: 'ninestar', title: `${what}: ${x} ${STARS[x].name} и ${y} ${STARS[y].name}`, text: `${cap(t)}.`, value: v, spheres });
  };
  rel(a.ninestar.year, b.ninestar.year, 'Звёзды года (суть)', { goals: 0.6, roles: 0.5, support: 0.3 });
  rel(a.ninestar.month, b.ninestar.month, 'Звёзды месяца (чувства)', { feelings: 0.6, communication: 0.5 });
  return f;
}

// ---------------- Ло Шу ----------------

function loshuFactors(a: Reading, b: Reading, na: string, nb: string): PairFactor[] {
  const f: PairFactor[] = [];
  const ma = a.loshu.missing;
  const mb = b.loshu.missing;
  const fillA = ma.filter((x) => !mb.includes(x));
  const fillB = mb.filter((x) => !ma.includes(x));
  const shared = ma.filter((x) => mb.includes(x));
  if (fillA.length + fillB.length > 0) {
    f.push({
      system: 'loshu',
      title: 'Вы дополняете друг друга',
      text: [
        fillA.length ? `${nb} приносит в пару цифры, которых нет у ${na}: ${fillA.join(', ')}.` : '',
        fillB.length ? `${na} приносит цифры, которых нет у ${nb}: ${fillB.join(', ')}.` : '',
      ].filter(Boolean).join(' '),
      value: Math.min(1.5, 0.4 * (fillA.length + fillB.length)),
      spheres: { growth: 0.8, support: 0.6 },
    });
  }
  if (shared.length) {
    f.push({
      system: 'loshu',
      title: `Общие пустые клетки: ${shared.join(', ')}`,
      text: 'Одинаковые «слепые зоны»: этих качеств не хватает обоим, поэтому их стоит развивать сознательно или искать поддержку вне пары.',
      value: -Math.min(1.2, 0.4 * shared.length),
      spheres: { growth: 0.6, daily: 0.3 },
    });
  }
  if (a.loshu.driver === b.loshu.driver) {
    f.push({ system: 'loshu', title: `Одинаковый Водитель: ${a.loshu.driver}`, text: 'Одинаковое число Водителя: похожий характер и способ действовать.', value: 0.5, spheres: { communication: 0.5 } });
  }
  return f;
}

// ---------------- Дизайн человека ----------------

function hdFactors(a: Reading, b: Reading, na: string, nb: string): { factors: PairFactor[]; composite: CompatResult['composite'] } {
  const ga = new Set(a.hd.gates);
  const gb = new Set(b.hd.gates);
  const channels: CompatResult['composite']['channels'] = [];
  for (const c of CHANNELS) {
    const [x, y] = c.gates;
    const aFull = ga.has(x) && ga.has(y);
    const bFull = gb.has(x) && gb.has(y);
    const aAny = ga.has(x) || ga.has(y);
    const bAny = gb.has(x) || gb.has(y);
    if (aFull && bFull) channels.push({ ...c, kind: 'companion' });
    else if (aFull) channels.push({ ...c, kind: bAny ? 'compromise' : 'dominance' });
    else if (bFull) channels.push({ ...c, kind: aAny ? 'compromise' : 'dominance' });
    else if ((ga.has(x) && gb.has(y)) || (ga.has(y) && gb.has(x))) channels.push({ ...c, kind: 'em' });
  }
  const em = channels.filter((c) => c.kind === 'em');
  const comp = channels.filter((c) => c.kind === 'companion');
  const compro = channels.filter((c) => c.kind === 'compromise');
  const defined = new Set<CenterKey>([...a.hd.defined, ...b.hd.defined]);
  const centerOf = (g: number) => (Object.keys(CENTER_GATES) as CenterKey[]).find((k) => CENTER_GATES[k].includes(g));
  for (const c of em) {
    const ca = centerOf(c.gates[0]);
    const cb = centerOf(c.gates[1]);
    if (ca) defined.add(ca);
    if (cb) defined.add(cb);
  }
  const f: PairFactor[] = [];
  if (em.length) {
    f.push({
      system: 'humandesign',
      title: `Электромагнитные каналы: ${em.length}`,
      text: `Каналы, которые замыкаются только вместе: ${em.map((c) => `${c.gates.join('–')} «${c.name}»`).join(', ')}. Это зоны искры и притяжения — рядом друг с другом вы чувствуете то, чего нет поодиночке.`,
      value: Math.min(2, 0.7 * em.length),
      spheres: { passion: 1, feelings: 0.5, fun: 0.5 },
    });
  }
  if (comp.length) {
    f.push({
      system: 'humandesign',
      title: `Каналы-компаньоны: ${comp.length}`,
      text: `Одинаковые каналы у обоих: ${comp.map((c) => `«${c.name}»`).join(', ')}. Здесь вы понимаете друг друга с полуслова — основа дружбы.`,
      value: Math.min(1.5, 0.6 * comp.length),
      spheres: { communication: 0.6, fun: 0.6, trust: 0.4 },
    });
  }
  if (compro.length) {
    f.push({
      system: 'humandesign',
      title: `Каналы компромисса: ${compro.length}`,
      text: `В каналах ${compro.map((c) => `«${c.name}»`).join(', ')} у одного канал целиком, у другого — одни ворота: здесь кому-то приходится подстраиваться. Полезно замечать эти темы и договариваться.`,
      value: -Math.min(1.5, 0.5 * compro.length),
      spheres: { roles: 0.6, daily: 0.6 },
    });
  }
  const ta = TYPES[a.hd.type];
  const tb = TYPES[b.hd.type];
  f.push({
    system: 'humandesign',
    title: `Типы: ${ta.name} и ${tb.name}`,
    text: `${na}: стратегия — ${ta.strategy.charAt(0).toLowerCase()}${ta.strategy.slice(1)}. ${nb}: стратегия — ${tb.strategy.charAt(0).toLowerCase()}${tb.strategy.slice(1)}. ${typeAdvice(a.hd.type, b.hd.type, na, nb)}`,
    value: typeValue(a.hd.type, b.hd.type),
    spheres: { roles: 0.6, communication: 0.5 },
  });
  const open = (Object.keys(CENTERS) as CenterKey[]).filter((c) => !defined.has(c));
  f.push({
    system: 'humandesign',
    title: `Общая карта пары: ${defined.size} из 9 центров определены`,
    text: open.length === 0
      ? 'Вместе вы определяете все девять центров: пара самодостаточна, но легко «закрывается» от мира — важно выходить к людям.'
      : `Открытыми в паре остаются: ${open.map((c) => CENTERS[c].name).join(', ')}. Здесь вы вместе впитываете влияние окружающих — полезно замечать, где это чужое.`,
    value: 0,
    spheres: {},
  });
  return { factors: f, composite: { channels, defined: [...defined] } };
}

function typeValue(x: string, y: string) {
  const k = [x, y].sort().join('-');
  const good = ['generator-projector', 'mg-projector', 'generator-generator', 'generator-mg', 'mg-mg', 'manifestor-projector'];
  const hard = ['manifestor-manifestor'];
  return good.includes(k) ? 0.8 : hard.includes(k) ? -0.5 : 0.3;
}
function typeAdvice(x: string, y: string, na: string, nb: string) {
  const s = new Set([x, y]);
  if (s.has('projector') && (s.has('generator') || s.has('mg'))) return `Классическая пара: ${x === 'projector' ? na : nb} видит, как направить энергию другого, если его об этом просят.`;
  if (s.has('manifestor') && s.size === 1) return 'Два инициатора: главное — информировать друг друга о решениях заранее.';
  if (s.has('manifestor')) return `${x === 'manifestor' ? na : nb} стоит заранее сообщать о своих решениях — это снимает сопротивление.`;
  if (s.has('reflector')) return `${x === 'reflector' ? na : nb} нужно время и спокойная среда, чтобы принимать решения, — не торопите.`;
  if (s.size === 1 && s.has('projector')) return 'Два проектора: важно признавать таланты друг друга и не тратить силы зря.';
  return 'Вы оба — генерирующие типы: энергии хватает, важно, чтобы занятия приносили удовлетворение обоим.';
}

// ---------------- Цолькин ----------------

function tzolkinFactors(a: Reading, b: Reading, na: string, nb: string): PairFactor[] {
  const f: PairFactor[] = [];
  const ka = a.tzolkin.kin;
  const kb = b.tzolkin.kin;
  const oa = oracleOf(ka);
  const ob = oracleOf(kb);
  const S = (s: number) => sealName(s);
  if (ka.seal === kb.seal) f.push({ system: 'tzolkin', title: `Одна печать: ${S(ka.seal)}`, text: 'Одна солнечная печать: общая суть и похожие задачи.', value: 1, spheres: { communication: 0.5, goals: 0.5 } });
  if (oa.analog.seal === kb.seal) f.push({ system: 'tzolkin', title: 'Аналоги (партнёры поддержки)', text: `${S(ka.seal)} и ${S(kb.seal)} — аналоги: вы естественно поддерживаете и усиливаете друг друга.`, value: 2, spheres: { support: 1, fun: 0.6, trust: 0.4 } });
  if (oa.antipode.seal === kb.seal) f.push({ system: 'tzolkin', title: 'Антиподы (партнёры вызова)', text: `${S(ka.seal)} и ${S(kb.seal)} — антиподы: вы показываете друг другу противоположный взгляд. Трения есть, но именно они дают рост.`, value: -0.8, spheres: { growth: -0.6, communication: 0.6, daily: 0.3 } });
  if (oa.occult.seal === kb.seal) f.push({ system: 'tzolkin', title: 'Оккультные партнёры (скрытая сила)', text: `${S(ka.seal)} и ${S(kb.seal)} — оккультные партнёры: неожиданная, тайная поддержка и глубинное понимание.`, value: 1.5, spheres: { trust: 0.8, feelings: 0.6 } });
  if (oa.guide.seal === kb.seal && ka.seal !== kb.seal) f.push({ system: 'tzolkin', title: `${nb} — ведущий для ${na}`, text: `Печать ${nb} совпадает с ведущим знаком оракула ${na}: ${nb} нередко указывает ${na} направление.`, value: 1.3, spheres: { growth: 1, support: 0.5 } });
  if (ob.guide.seal === ka.seal && ka.seal !== kb.seal) f.push({ system: 'tzolkin', title: `${na} — ведущий для ${nb}`, text: `Печать ${na} совпадает с ведущим знаком оракула ${nb}: ${na} нередко указывает ${nb} направление.`, value: 1.3, spheres: { growth: 1, support: 0.5 } });
  if (ka.tone === kb.tone) f.push({ system: 'tzolkin', title: `Один тон: ${ka.tone}`, text: 'Одинаковый галактический тон: похожий способ действовать.', value: 0.5, spheres: { roles: 0.5 } });
  if (ka.color === kb.color && ka.seal !== kb.seal) f.push({ system: 'tzolkin', title: 'Один цвет', text: 'Печати одного цвета: похожий ритм и общий «клан».', value: 0.4, spheres: { fun: 0.4 } });
  if (!f.length) {
    f.push({ system: 'tzolkin', title: `${S(ka.seal)} и ${S(kb.seal)}`, text: `Печати не связаны напрямую через оракул: вы приходите из разных «миров» — ${SEALS[ka.seal - 1].essence.toLowerCase()} и ${SEALS[kb.seal - 1].essence.toLowerCase()} — и можете многому научиться друг у друга.`, value: 0, spheres: {} });
  }
  return f;
}

// ---------------- Каббала ----------------

function kabbalahFactors(a: Reading, b: Reading): PairFactor[] {
  const sa = a.kabbalah.nameSephirah;
  const sb = b.kabbalah.nameSephirah;
  const f: PairFactor[] = [];
  if (sa === sb) {
    f.push({ system: 'kabbalah', title: `Одна сефира имени: ${SEPHIROT[sa].name}`, text: `Ваши имена звучат в одной сефире — ${SEPHIROT[sa].meaning}: общий язык ценностей.`, value: 1, spheres: { communication: 0.6, trust: 0.4 } });
  } else {
    const path = PATHS.find((p) => (p.from === sa && p.to === sb) || (p.from === sb && p.to === sa));
    f.push(path
      ? { system: 'kabbalah', title: `${SEPHIROT[sa].name} — ${SEPHIROT[sb].name}: прямой путь «${path.name}»`, text: `Сефиры ваших имён соединены прямым путём на Древе жизни (буква ${path.name}): между вами есть короткая дорога понимания.`, value: 1, spheres: { communication: 0.6, support: 0.4 } }
      : { system: 'kabbalah', title: `${SEPHIROT[sa].name} и ${SEPHIROT[sb].name}`, text: `Сефиры имён не соединены напрямую: ${SEPHIROT[sa].meaning.toLowerCase()} и ${SEPHIROT[sb].meaning.toLowerCase()} — разные качества, которые дополняют друг друга через диалог.`, value: 0, spheres: { growth: 0.3 } });
  }
  const g = reduce22(a.kabbalah.gematria + b.kabbalah.gematria);
  f.push({ system: 'kabbalah', title: `Гематрия пары: аркан ${g} — ${ARCANA[g].name}`, text: `Сумма гематрий имён: ${ARCANA[g].plus}.`, value: 0, spheres: {} });
  return f;
}

// ---------------- Сводка ----------------

const fmtNum = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', ','));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const listRu = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} и ${xs[xs.length - 1]}`);

/** Вклад фактора в сферы конкретного типа отношений */
export function factorSpheres(f: PairFactor, rel: Relation): Partial<Record<PairSphere, number>> {
  const allowed = new Set(REL_SPHERES[rel].map((s) => s.key));
  const out: Partial<Record<PairSphere, number>> = {};
  for (const [k, w] of Object.entries(f.spheres) as [PairSphere, number][]) {
    if (allowed.has(k)) out[k] = (out[k] ?? 0) + w;
    else {
      const re = SPHERE_REMAP[rel][k];
      if (re) for (const [k2, w2] of Object.entries(re) as [PairSphere, number][]) if (allowed.has(k2)) out[k2] = (out[k2] ?? 0) + w * w2;
    }
  }
  return out;
}

export function computeCompat(a: Reading, b: Reading, relation: Relation): CompatResult {
  const na = firstName(a);
  const nb0 = firstName(b);
  const nb = nb0 === na ? `${nb0} (2)` : nb0;
  const syn = synastry(a, b);
  const g = guna(a, b, na, nb);
  const num = numerologyFactors(a, b, na, nb);
  const mat = matrixFactors(a, b);
  const hd = hdFactors(a, b, na, nb);
  const bySystem: [SystemKey, PairFactor[]][] = [
    ['astrology', astroFactors(a, b, na, nb, syn)],
    ['vedic', vedicFactors(a, b, relation, g)],
    ['numerology', num.factors],
    ['chinese', chineseFactors(a, b, na, nb, relation)],
    ['bazi', baziFactors(a, b, na, nb)],
    ['humandesign', hd.factors],
    ['tzolkin', tzolkinFactors(a, b, na, nb)],
    ['ninestar', ninestarFactors(a, b, na, nb)],
    ['loshu', loshuFactors(a, b, na, nb)],
    ['matrix', mat.factors],
    ['fengshui', kuaFactors(a, b, na, nb)],
    ['kabbalah', kabbalahFactors(a, b)],
  ];
  const weights = SYSTEM_WEIGHT[relation];
  const relSpheres = REL_SPHERES[relation];

  // Факторы, не относящиеся к сферам этого типа отношений, скрываем (кроме описательных)
  const visible = (f: PairFactor) => Object.keys(f.spheres).length === 0 || Object.values(factorSpheres(f, relation)).some((w) => Math.abs(w) > 0.05);

  const raw: Record<string, number> = {};
  const sysRaw: Record<string, number> = {};
  const votes: Record<string, Record<string, number>> = {};
  const systems: SystemCompat[] = bySystem.map(([sys, list]) => {
    const factors = list.filter(visible);
    let sraw = 0;
    for (const f of factors) {
      sraw += f.value;
      for (const [k, w] of Object.entries(factorSpheres(f, relation))) {
        const c = f.value * w * weights[sys];
        raw[k] = (raw[k] ?? 0) + c;
        votes[k] ??= {};
        votes[k][sys] = (votes[k][sys] ?? 0) + f.value * w;
      }
    }
    const score = sys === 'vedic' && relation === 'love' ? Math.round((g.total / 36) * 100) : calScore(sraw, CAL.system[relation][sys]);
    sysRaw[sys] = sraw;
    return { system: sys, name: SYSTEM_NAMES[sys], score, factors, summary: systemSummary(sys, score, factors, g, relation) };
  });

  const spheres: SphereScore[] = relSpheres.map((s) => {
    const v = votes[s.key] ?? {};
    return {
      key: s.key,
      label: s.label,
      icon: s.icon,
      score: calScore(raw[s.key] ?? 0, CAL.sphere[relation][s.key]),
      pro: (Object.keys(v) as SystemKey[]).filter((k) => v[k] > 0.25).sort((x, y) => v[y] - v[x]),
      con: (Object.keys(v) as SystemKey[]).filter((k) => v[k] < -0.25).sort((x, y) => v[x] - v[y]),
    };
  });

  // Общий индекс: среднее сфер (с поправкой на Гуна Милан для любви)
  let zIndex = spheres.reduce((s, x) => s + zOf(raw[x.key] ?? 0, CAL.sphere[relation][x.key]), 0) / spheres.length;
  if (relation === 'love') zIndex = zIndex * 0.85 + gunaZ(g.total) * 0.15;
  const index = calScore(zIndex, CAL.index[relation]);
  const lab = INDEX_LABELS.find((l) => index >= l.min)!;

  const SN = (k: SystemKey) => SYSTEM_NAMES[k];
  const agreements: PairInsight[] = spheres
    .filter((s) => s.pro.length >= 3 && s.score >= 58)
    .map((s) => ({
      title: `${s.label}: согласие ${s.pro.length} ${plural(s.pro.length, 'системы', 'систем', 'систем')}`,
      text: `Сильную сторону подтверждают ${listRu(s.pro.slice(0, 5).map(SN))}.`,
      systems: s.pro,
    }));
  const tensions: PairInsight[] = spheres
    .filter((s) => s.pro.length >= 2 && s.con.length >= 2)
    .map((s) => ({
      title: `${s.label}: системы расходятся`,
      text: `За — ${listRu(s.pro.slice(0, 4).map(SN))}, против — ${listRu(s.con.slice(0, 4).map(SN))}. Эта сфера может проявляться по-разному в разные периоды: многое зависит от ваших договорённостей.`,
      systems: [...s.pro, ...s.con],
    }));
  const sorted = [...spheres].sort((x, y) => x.score - y.score);
  const growth = sorted
    .filter((s) => s.score < 62)
    .slice(0, 2)
    .map((s) => ({ sphere: s.key, title: s.label, text: GROWTH_ADVICE[relation][s.key] ?? '' }));
  const top = [...spheres].sort((x, y) => y.score - x.score);
  const allF = systems.flatMap((s) => s.factors.map((f) => ({ f, w: f.value * weights[s.system] })));
  const strengths = allF.filter((x) => x.f.value > 0).sort((x, y) => y.w - x.w).slice(0, 5).map((x) => x.f);
  const challenges = allF.filter((x) => x.f.value < 0).sort((x, y) => x.w - y.w).slice(0, 4).map((x) => x.f);

  const relWord = RELATIONS[relation].short;
  const summary = `${lab.text} Сильнее всего ваш союз (${relWord}) в сферах «${top[0].label}» и «${top[1].label}»${growth.length ? `; зона роста — «${growth[0].title}»` : ''}.`;

  return {
    relation,
    names: [na, nb],
    index,
    label: lab.label,
    summary,
    spheres,
    systems: systems.sort((x, y) => weights[y.system] - weights[x.system]),
    agreements,
    tensions,
    growth,
    strengths,
    challenges,
    synastry: syn,
    guna: g,
    pairNumber: num.pairNumber,
    pairMatrix: mat.points,
    composite: hd.composite,
    stats: { sphereRaw: raw, sysRaw, zIndex },
  };
}

const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
};

function systemSummary(sys: SystemKey, score: number, factors: PairFactor[], g: GunaResult, rel: Relation): string {
  if (sys === 'vedic' && rel === 'love') return `Гуна Милан: ${fmtNum(g.total)} из 36. ${g.verdict}`;
  const pos = factors.filter((f) => f.value > 0).length;
  const neg = factors.filter((f) => f.value < 0).length;
  const tone = score >= 70 ? 'Система видит в паре заметную гармонию' : score >= 55 ? 'Скорее благоприятная картина' : score >= 45 ? 'Ровная картина без ярких акцентов' : 'Система указывает на зоны роста';
  return `${tone}: ${pos} ${plural(pos, 'опора', 'опоры', 'опор')}, ${neg} ${plural(neg, 'зона роста', 'зоны роста', 'зон роста')}.`;
}

export const synTitle = (s: SynAspect) => `${P_NOM[s.a]} ${ASPECT_LOC[s.type]} ${P_INS[s.b]}`;
