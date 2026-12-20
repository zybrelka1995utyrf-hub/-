import type { Reading } from '../synthesis';
import { planetLongitude } from '../astro';
import { norm360 } from '../util';
import { yearStar, monthStar } from '../ninestar';
import { dayPillarOf, type YMD } from '../forecast/day';
import { addDays } from '../forecast/period';
import { DIRECTIONS, KUA_DIRECTION_TYPES, KUA_INFO, KUA_TABLE, BRANCHES, ANIMALS, type Direction } from '../data/chinese';
import {
  BAGUA_GRID, BRANCH_SECTOR, COMBOS, FLY_ORDER, HOME_ACTIONS, LOSHU_HOME, MOUNTAINS, OFFICERS, REMEDY, ROOM_TYPES,
  SECTOR_LOC, SECTOR_NAMES, SIDE_ANGLE, STAR_INFO, STATUS_NAMES, threeKillings,
  type BaguaZone, type HomeAction, type RoomType, type Sector, type Side, type StarStatus,
} from './data';

export * from './data';

// ---------------- Ориентация плана ----------------

/** Азимут «верха» плана, если сторона side смотрит на азимут facingDeg */
export const upBearing = (facingDeg: number, facingSide: Side) => norm360(facingDeg - SIDE_ANGLE[facingSide]);

/** Направление каждой клетки сетки 3×3 (индекс r*3+c, r=0 — верх плана) */
export function cellSectors(facingDeg: number, facingSide: Side): Sector[] {
  const up = upBearing(facingDeg, facingSide);
  return Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3);
    const c = i % 3;
    if (r === 1 && c === 1) return 'Ц';
    const ang = (Math.atan2(c - 1, 1 - r) * 180) / Math.PI;
    const b = norm360(up + ang);
    return DIRECTIONS[Math.round(b / 45) % 8];
  });
}

/** Клетка, которая соответствует стороне плана (для Ба Гуа от входа) */
export function baguaCells(entranceSide: Side): BaguaZone[] {
  // Сетка Ба Гуа задана при входе снизу; поворачиваем её, чтобы вход оказался на нужной стороне
  const turns = { bottom: 0, left: 1, top: 2, right: 3 }[entranceSide];
  let grid = BAGUA_GRID.slice();
  for (let t = 0; t < turns; t++) {
    // поворот на 90° по часовой стрелке
    grid = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
      const r = Math.floor(i / 3);
      const c = i % 3;
      return grid[(2 - c) * 3 + r];
    });
  }
  return grid;
}

// ---------------- Летящие звёзды ----------------

export function periodOf(year: number) {
  return ((Math.floor((year - 1864) / 20) % 9) + 9) % 9 + 1;
}
/** Годы периода в цикле 1864–2043 (для периода 1 — также 2044–2063) */
export const PERIOD_YEARS = (p: number): [number, number] => [1864 + (p - 1) * 20, 1864 + (p - 1) * 20 + 19];

export function mountainOf(deg: number) {
  const d = norm360(deg);
  const idx = Math.floor(norm360(d - 337.5) / 15);
  const start = norm360(337.5 + idx * 15);
  const into = norm360(d - start);
  const toEdge = Math.min(into, 15 - into);
  const palaceEdge = MOUNTAINS[idx].sub === 0 ? into : MOUNTAINS[idx].sub === 2 ? 15 - into : 99;
  return { index: idx, ...MOUNTAINS[idx], toEdge, toPalaceEdge: palaceEdge };
}

/** Полярность горы: в «крестовых» дворцах (С, Ю, В, З) первая гора ян, в угловых — инь */
function isYang(palace: Sector, sub: number) {
  const cardinal = ['С', 'Ю', 'В', 'З'].includes(palace);
  return cardinal ? sub === 0 : sub !== 0;
}

export function fly(center: number, forward = true): Record<Sector, number> {
  const out = {} as Record<Sector, number>;
  FLY_ORDER.forEach((s, i) => {
    out[s] = ((((forward ? center + i : center - i) - 1) % 9) + 9) % 9 + 1;
  });
  return out;
}

export function starStatus(star: number, period: number): StarStatus {
  const next = (n: number) => (n % 9) + 1;
  if (star === period) return 'prosperous';
  if (star === next(period) || star === next(next(period))) return 'growing';
  if (star === (period === 1 ? 9 : period - 1)) return 'retreating';
  return 'untimely';
}

export interface Formation {
  key: string;
  title: string;
  text: string;
  value: number;
}

export interface FlyingStarChart {
  period: number;
  facing: ReturnType<typeof mountainOf>;
  sitting: ReturnType<typeof mountainOf>;
  base: Record<Sector, number>;
  mountain: Record<Sector, number>;
  water: Record<Sector, number>;
  formations: Formation[];
  warnings: string[];
}

export function flyingStarChart(period: number, facingDeg: number): FlyingStarChart {
  const facing = mountainOf(facingDeg);
  const sitting = mountainOf(facingDeg + 180);
  const base = fly(period, true);
  const ms = base[sitting.palace];
  const ws = base[facing.palace];
  const forwardOf = (star: number, m: typeof facing) => (star === 5 ? isYang(m.palace, m.sub) : isYang(LOSHU_HOME[star], m.sub));
  const mountain = fly(ms, forwardOf(ms, sitting));
  const water = fly(ws, forwardOf(ws, facing));
  const formations: Formation[] = [];
  const P = period;
  if (mountain[sitting.palace] === P && water[facing.palace] === P) formations.push({ key: 'wsws', title: 'Ван Шань Ван Шуй', text: 'Лучшая формация: процветающая звезда горы у тыла, звезда воды — у фасада. Хорошо и для здоровья и отношений, и для денег.', value: 2 });
  if (mountain[facing.palace] === P && water[sitting.palace] === P) formations.push({ key: 'reversed', title: 'Шан Шань Ся Шуй («гора в воде»)', text: 'Звёзды «перевёрнуты»: процветающая звезда горы у фасада, воды — у тыла. Традиция советует активизировать тыл (движение, вход, вода) и дать опору фасаду (тяжёлые предметы, стены).', value: -1.5 });
  if (mountain[facing.palace] === P && water[facing.palace] === P) formations.push({ key: 'double-facing', title: 'Двойная звезда у фасада', text: 'Обе процветающие звезды у фасада: хорошо для денег. Для отношений по традиции нужна «гора» перед домом — высокое здание, деревья, тяжёлая мебель у фасадной стены.', value: 1 });
  if (mountain[sitting.palace] === P && water[sitting.palace] === P) formations.push({ key: 'double-sitting', title: 'Двойная звезда у тыла', text: 'Обе процветающие звезды у тыла: благоприятно для здоровья и отношений. Для денег традиция советует «воду» и движение у тыльной стороны.', value: 1 });
  const all = (fn: (s: Sector) => boolean) => FLY_ORDER.every(fn);
  if (all((s) => mountain[s] + base[s] === 10)) formations.push({ key: 'ten-m', title: 'Комбинация десяти (гора)', text: 'Звёзды горы в сумме с базовыми дают 10 во всех секторах: традиция считает это знаком гармонии в отношениях.', value: 1.2 });
  if (all((s) => water[s] + base[s] === 10)) formations.push({ key: 'ten-w', title: 'Комбинация десяти (вода)', text: 'Звёзды воды в сумме с базовыми дают 10 во всех секторах: знак удачи в делах.', value: 1.2 });
  const seq = (s: Sector) => {
    const xs = [base[s], mountain[s], water[s]].sort((a, b) => a - b);
    const set = new Set(xs.map(String));
    return set.size === 3 && ((xs[1] === xs[0] + 1 && xs[2] === xs[1] + 1) || xs.join() === '1,8,9' || xs.join() === '1,2,9');
  };
  if (all(seq)) formations.push({ key: 'pearl', title: 'Нить жемчуга', text: 'Во всех секторах три последовательных числа — редкая гармоничная формация.', value: 1.2 });
  const fam = (n: number) => n % 3;
  if (all((s) => fam(base[s]) === fam(mountain[s]) && fam(base[s]) === fam(water[s]))) formations.push({ key: 'parent', title: 'Родительская нить', text: 'Во всех секторах числа одной «семьи» (1-4-7, 2-5-8, 3-6-9) — редкая формация удачи.', value: 1.2 });
  if (mountain['Ц'] === 5 && FLY_ORDER.every((s) => mountain[s] === fly(5)[s])) formations.push({ key: 'fuyin-m', title: 'Фу Инь (гора)', text: 'Звёзды горы повторяют исходный квадрат Ло Шу: по традиции знак застоя. Нужно больше движения и обновления.', value: -1 });
  if (water['Ц'] === 5 && FLY_ORDER.every((s) => water[s] === fly(5)[s])) formations.push({ key: 'fuyin-w', title: 'Фу Инь (вода)', text: 'Звёзды воды повторяют исходный квадрат Ло Шу: по традиции знак застоя в делах.', value: -1 });
  const warnings: string[] = [];
  if (facing.toPalaceEdge < 2) warnings.push('Фасад смотрит почти на границу двух секторов (меньше 2°). Перемерьте направление в нескольких точках: от этого зависит вся карта.');
  else if (facing.toEdge < 1.5) warnings.push('Направление близко к границе двух «гор» (меньше 1,5°). Карта может быть неточной — перемерьте компасом подальше от металла и техники.');
  return { period, facing, sitting, base, mountain, water, formations, warnings };
}

/** Солнечный год (с Ли Чунь ≈ 4 февраля) и индекс солнечного месяца (0 — месяц Тигра) */
export function solarCalendar(date: YMD) {
  const t = new Date(Date.UTC(date.y, date.m - 1, date.d, 4));
  const lon = planetLongitude('sun', t);
  const monthIdx = Math.floor(norm360(lon - 315) / 30);
  const solarYear = date.m <= 2 && monthIdx >= 10 ? date.y - 1 : date.y;
  const monthBranch = (monthIdx + 2) % 12;
  return { solarYear, monthIdx, monthBranch, yearBranch: (((solarYear - 4) % 12) + 12) % 12 };
}

export interface AnnualInfo {
  solarYear: number;
  star: number;
  chart: Record<Sector, number>;
  fiveYellow: Sector;
  twoBlack: Sector;
  taiSui: Direction;
  suiPo: Direction;
  threeKillings: Direction;
  animal: string;
}

export function annualInfo(solarYear: number): AnnualInfo {
  const star = yearStar(solarYear);
  const chart = fly(star, true);
  const find = (n: number) => FLY_ORDER.find((s) => chart[s] === n)!;
  const yb = (((solarYear - 4) % 12) + 12) % 12;
  const taiSui = BRANCH_SECTOR[yb];
  const opp = DIRECTIONS[(DIRECTIONS.indexOf(taiSui) + 4) % 8];
  return { solarYear, star, chart, fiveYellow: find(5), twoBlack: find(2), taiSui, suiPo: opp, threeKillings: threeKillings(yb), animal: ANIMALS[BRANCHES[yb].animal].name };
}

export function monthlyChart(date: YMD) {
  const sc = solarCalendar(date);
  const ys = yearStar(sc.solarYear);
  const star = monthStar(ys, sc.monthIdx);
  return { star, chart: fly(star, true), monthIdx: sc.monthIdx };
}

// ---------------- Восемь дворцов ----------------

const DIR_SCORE = [4, 3, 3, 2, -1, -2, -2, -3];

export interface PersonDirections {
  name: string;
  kua: number;
  group: 'east' | 'west';
  bySector: Record<Direction, { type: (typeof KUA_DIRECTION_TYPES)[number]; score: number }>;
}

export function personDirections(r: Reading): PersonDirections {
  const dirs = KUA_TABLE[r.kua.kua];
  const bySector = {} as PersonDirections['bySector'];
  dirs.forEach((d, i) => {
    bySector[d] = { type: KUA_DIRECTION_TYPES[i], score: DIR_SCORE[i] };
  });
  return { name: r.birth.firstName.trim().split(/\s+/)[0] || 'Жилец', kua: r.kua.kua, group: r.kua.group, bySector };
}

const SITTING_GUA: Record<Direction, number> = { С: 1, ЮЗ: 2, В: 3, ЮВ: 4, СЗ: 6, З: 7, СВ: 8, Ю: 9 };

export interface EightMansions {
  houseGua: number;
  houseGroup: 'east' | 'west';
  houseName: string;
  houseBySector: Record<Direction, { type: (typeof KUA_DIRECTION_TYPES)[number]; score: number }>;
  people: PersonDirections[];
  /** Направления, лучшие для всех жильцов вместе (сумма баллов) */
  shared: { dir: Direction; score: number; allGood: boolean }[];
  notes: string[];
}

export function eightMansions(sittingPalace: Direction, residents: Reading[]): EightMansions {
  const g = SITTING_GUA[sittingPalace];
  const houseBySector = {} as EightMansions['houseBySector'];
  KUA_TABLE[g].forEach((d, i) => {
    houseBySector[d] = { type: KUA_DIRECTION_TYPES[i], score: DIR_SCORE[i] };
  });
  const houseGroup = [1, 3, 4, 9].includes(g) ? 'east' : 'west';
  const people = residents.map(personDirections);
  const shared = DIRECTIONS.map((d) => ({
    dir: d,
    score: people.reduce((s, p) => s + p.bySector[d].score, 0),
    allGood: people.length > 0 && people.every((p) => p.bySector[d].score > 0),
  })).sort((a, b) => b.score - a.score);
  const notes: string[] = [];
  const GN = { east: 'восточной', west: 'западной' };
  for (const p of people) {
    notes.push(p.group === houseGroup
      ? `${p.name} (Гуа ${p.kua}) — из ${GN[p.group]} группы, как и дом: дом поддерживает ${p.name}.`
      : `${p.name} (Гуа ${p.kua}) — из ${GN[p.group]} группы, а дом — из ${GN[houseGroup]}. Это решается расстановкой: кровать и стол по личным направлениям.`);
  }
  if (people.length >= 2) {
    const groups = new Set(people.map((p) => p.group));
    notes.push(groups.size === 1
      ? 'Все жильцы из одной группы: общие благоприятные направления легко найти.'
      : 'Жильцы из разных групп: для общих мест выбирайте направления с наибольшей суммой (ниже), а личные места — по своим направлениям.');
  }
  return { houseGua: g, houseGroup, houseName: KUA_INFO[g].name, houseBySector, people, shared, notes };
}

// ---------------- Анализ помещения ----------------

export interface SpaceInput {
  facingDeg: number;
  facingSide: Side;
  entranceSide: Side;
  yearBuilt: number | null;
  yearMoved: number | null;
  /** Строить карту по году въезда, а не постройки */
  useMoved: boolean;
  /** Комнаты по клеткам сетки (индекс r*3+c) */
  rooms: RoomType[][];
}

export interface SectorAdvice {
  sector: Sector;
  cell: number;
  base: number;
  mountain: number;
  water: number;
  annual: number;
  monthly: number;
  rooms: RoomType[];
  mStatus: StarStatus;
  wStatus: StarStatus;
  score: number;
  title: string;
  notes: string[];
  practical: string[];
  traditional: string[];
  persons: { name: string; type: string; good: boolean }[];
  bagua: BaguaZone;
}

export interface SpaceAnalysis {
  cells: Sector[];
  chart: FlyingStarChart | null;
  chartYear: number | null;
  chartBasis: 'built' | 'moved' | null;
  altChart: FlyingStarChart | null;
  annual: AnnualInfo;
  monthly: ReturnType<typeof monthlyChart>;
  sectors: SectorAdvice[];
  mansions: EightMansions;
  bagua: BaguaZone[];
  summary: string[];
  roomNotes: string[];
}

const ROOM_LABEL = (k: RoomType) => ROOM_TYPES.find((r) => r.key === k)!.label.toLowerCase();
const pairKey = (a: number, b: number) => [a, b].sort((x, y) => x - y).join('-');

export function analyzeSpace(input: SpaceInput, residents: Reading[], today: YMD, year?: number): SpaceAnalysis {
  const cells = cellSectors(input.facingDeg, input.facingSide);
  const builtP = input.yearBuilt ? periodOf(input.yearBuilt) : null;
  const movedP = input.yearMoved ? periodOf(input.yearMoved) : null;
  const useMoved = (input.useMoved && movedP != null) || builtP == null;
  const mainP = useMoved ? movedP : builtP;
  const altP = useMoved ? builtP : movedP;
  const chart = mainP ? flyingStarChart(mainP, input.facingDeg) : null;
  const altChart = altP && altP !== mainP ? flyingStarChart(altP, input.facingDeg) : null;
  const sc = solarCalendar(today);
  const annual = annualInfo(year ?? sc.solarYear);
  const monthly = monthlyChart(today);
  const sitting = DIRECTIONS[(DIRECTIONS.indexOf(mountainOf(input.facingDeg).palace) + 4) % 8];
  const mansions = eightMansions(sitting, residents);
  const bagua = baguaCells(input.entranceSide);
  const P = chart?.period ?? periodOf(today.y);

  const sectors: SectorAdvice[] = cells.map((sector, cell) => {
    const base = chart?.base[sector] ?? 0;
    const m = chart?.mountain[sector] ?? 0;
    const w = chart?.water[sector] ?? 0;
    const an = annual.chart[sector];
    const mo = monthly.chart[sector];
    const mStatus = starStatus(m, P);
    const wStatus = starStatus(w, P);
    const rooms = input.rooms[cell] ?? [];
    const notes: string[] = [];
    const practical: string[] = [];
    const traditional: string[] = [];
    let score = 0;
    if (chart) {
      const timely = (s: StarStatus) => s === 'prosperous' || s === 'growing';
      if (timely(wStatus)) {
        score += wStatus === 'prosperous' ? 2 : 1;
        notes.push(`Звезда воды ${w} (${STAR_INFO[w].name}) — ${STATUS_NAMES[wStatus]}: ${STAR_INFO[w].good}. Здесь хорошо быть активным: вход, гостиная, рабочее место.`);
        traditional.push('по традиции эту зону «будят» движением и водой: живой поток людей, аквариум или фонтан');
      }
      if (timely(mStatus)) {
        score += mStatus === 'prosperous' ? 2 : 1;
        notes.push(`Звезда горы ${m} (${STAR_INFO[m].name}) — ${STATUS_NAMES[mStatus]}: поддерживает здоровье и отношения. Хорошее место для сна и отдыха.`);
        traditional.push('по традиции звезду горы поддерживают «горой»: тяжёлая мебель, книжный шкаф, крупные камни');
      }
      const combo = COMBOS[pairKey(m, w)];
      if (combo) {
        score += combo.value;
        notes.push(`${combo.title}: ${combo.text}`);
      }
      for (const [star, kind] of [[m, 'горы'], [w, 'воды']] as const) {
        if (!STAR_INFO[star].benign && starStatus(star, P) === 'untimely') {
          score -= star === 5 || star === 2 ? 1.2 : 0.8;
          const rem = REMEDY[star];
          notes.push(`Звезда ${kind} ${star} (${STAR_INFO[star].name}): ${STAR_INFO[star].bad}.`);
          if (rem) {
            practical.push(rem.practical);
            traditional.push(rem.traditional);
          }
        }
      }
    }
    if (an === 5) {
      score -= 1;
      notes.push(`В этом году здесь годовая Жёлтая Пятёрка: не начинайте ремонт и шумные работы в этом секторе.`);
      practical.push('этот год — без ремонта и перестройки в секторе');
    } else if (an === 2) {
      score -= 0.5;
      notes.push('В этом году здесь годовая Чёрная Двойка: больше света и порядка, меньше суеты.');
    } else if (an === 8 || an === 9 || an === 1) {
      score += 0.5;
      notes.push(`Годовая звезда ${an} (${STAR_INFO[an].name}) приносит в сектор ${STAR_INFO[an].theme}.`);
    }
    if (sector !== 'Ц' && sector === annual.threeKillings) notes.push('Сектор Трёх Убийств этого года: по традиции не начинать здесь ремонт и не сидеть спиной к нему.');
    if (sector !== 'Ц' && sector === annual.taiSui) notes.push('Сектор Тай Суя (Великого Князя) этого года: по традиции его не тревожат ремонтом и не сидят к нему лицом.');
    const persons = sector === 'Ц' ? [] : mansions.people.map((p) => ({ name: p.name, type: p.bySector[sector].type.name, good: p.bySector[sector].type.good }));
    const title = chart
      ? score >= 2 ? 'Сильный сектор' : score >= 0.5 ? 'Благоприятный сектор' : score > -1 ? 'Нейтральный сектор' : 'Сектор, требующий заботы'
      : 'Сектор';
    return { sector, cell, base, mountain: m, water: w, annual: an, monthly: mo, rooms, mStatus, wStatus, score: Math.round(score * 10) / 10, title, notes, practical: [...new Set(practical)], traditional: [...new Set(traditional)], persons, bagua: bagua[cell] };
  });

  // Комнаты и звёзды
  const roomNotes: string[] = [];
  for (const s of sectors) {
    for (const room of s.rooms) {
      const where = SECTOR_LOC[s.sector];
      if (chart) {
        if ((room === 'bedroom' || room === 'kids') && (s.mStatus === 'prosperous' || s.mStatus === 'growing')) roomNotes.push(`✓ ${cap(ROOM_LABEL(room))} ${where} стоит на своевременной звезде горы ${s.mountain} — удачно для сна и восстановления.`);
        if ((room === 'bedroom' || room === 'kids') && [2, 5].includes(s.mountain) && s.mStatus === 'untimely') roomNotes.push(`! ${cap(ROOM_LABEL(room))} ${where} на звезде горы ${s.mountain}: больше света, металлические оттенки, тишина; по возможности кровать — в другой части комнаты.`);
        if (['entrance', 'living', 'office'].includes(room) && (s.wStatus === 'prosperous' || s.wStatus === 'growing')) roomNotes.push(`✓ ${cap(ROOM_LABEL(room))} ${where} на своевременной звезде воды ${s.water} — хорошо для дел и денег.`);
        if (['entrance', 'living', 'office'].includes(room) && [2, 5, 3, 7].includes(s.water) && s.wStatus === 'untimely') roomNotes.push(`! ${cap(ROOM_LABEL(room))} ${where} на звезде воды ${s.water} (${STAR_INFO[s.water].name}): ${REMEDY[s.water]?.practical ?? 'держите зону в порядке'}.`);
        if (room === 'bath' && (s.wStatus === 'prosperous' || s.wStatus === 'growing')) roomNotes.push(`! Санузел ${where} на своевременной звезде воды ${s.water}: по традиции удача «утекает». Держите дверь закрытой и крышку опущенной.`);
        if (room === 'bath' && [2, 5].includes(s.mountain) && s.mStatus === 'untimely') roomNotes.push(`✓ Санузел ${where} на трудной звезде ${s.mountain}: по традиции это удачное место — неблагоприятное «смывается».`);
        if (room === 'kitchen' && ([2, 5].includes(s.mountain) || [2, 5].includes(s.water))) roomNotes.push(`! Кухня ${where} рядом с трудной звездой (${[s.mountain, s.water].filter((x) => [2, 5].includes(x)).join(' и ')}): по традиции огонь плиты её подпитывает. Больше металла в отделке, меньше красного.`);
      }
      if (room === 'kitchen' && s.sector === 'СЗ') roomNotes.push('! Кухня на северо-западе: по классической традиции это «огонь у врат Неба» — главе семьи советуют больше отдыхать. Помогают металлические и белые оттенки.');
      if (room === 'entrance' && s.sector !== 'Ц') {
        const good = mansions.people.filter((p) => p.bySector[s.sector as Direction].type.good).map((p) => p.name);
        if (good.length) roomNotes.push(`✓ Вход ${where} благоприятен для: ${good.join(', ')}.`);
      }
      if (s.sector === 'Ц' && ['bath', 'kitchen', 'storage'].includes(room)) roomNotes.push(`! ${cap(ROOM_LABEL(room))} в центре дома: традиция советует держать центр свободным и светлым — тщательный порядок и свет помогут.`);
    }
  }

  const summary: string[] = [];
  if (chart) {
    summary.push(`Карта ${chart.period}-го периода (${useMoved ? 'по году въезда' : 'по году постройки'}), фасад — гора ${chart.facing.name} ${chart.facing.char} (${SECTOR_NAMES[chart.facing.palace].toLowerCase()}), тыл — ${chart.sitting.name} ${chart.sitting.char}.`);
    chart.formations.forEach((f) => summary.push(`${f.title}: ${f.text}`));
    const best = [...sectors].sort((a, b) => b.score - a.score).slice(0, 2);
    const worst = [...sectors].sort((a, b) => a.score - b.score).slice(0, 2).filter((x) => x.score < 0);
    summary.push(`Сильнее всего сектора: ${best.map((x) => SECTOR_NAMES[x.sector].toLowerCase()).join(' и ')}.`);
    if (worst.length) summary.push(`Больше заботы нужно секторам: ${worst.map((x) => SECTOR_NAMES[x.sector].toLowerCase()).join(' и ')}.`);
  } else {
    summary.push('Укажите год постройки или въезда — тогда появится карта Летящих звёзд.');
  }
  summary.push(`${annual.solarYear} год (${annual.animal}): годовая звезда в центре — ${annual.star}; Жёлтая Пятёрка ${SECTOR_LOC[annual.fiveYellow]}, Три Убийства ${SECTOR_LOC[annual.threeKillings]}, Тай Суй ${SECTOR_LOC[annual.taiSui]}.`);
  return { cells, chart, chartYear: useMoved ? input.yearMoved : input.yearBuilt, chartBasis: chart ? (useMoved ? 'moved' : 'built') : null, altChart, annual, monthly, sectors, mansions, bagua, summary, roomNotes: [...new Set(roomNotes)] };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------- Даты для дома (Тун Шу) ----------------

export interface HomeDay {
  date: YMD;
  officer: number;
  score: number;
  label: 'good' | 'ok' | 'avoid';
  notes: string[];
}

export function homeDates(kind: HomeAction, residents: Reading[], from: YMD, days: number): HomeDay[] {
  const table = HOME_ACTIONS[kind].scores;
  const names = residents.map((r) => r.birth.firstName.trim().split(/\s+/)[0] || 'Жилец');
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(from, i);
    const dp = dayPillarOf(date);
    const sc = solarCalendar(date);
    const officer = (dp.branch - sc.monthBranch + 12) % 12;
    let score = table[officer];
    const notes: string[] = [`День ${OFFICERS[officer].char} ${OFFICERS[officer].name} — «${OFFICERS[officer].meaning}».`];
    residents.forEach((r, k) => {
      if ((dp.branch - r.bazi.year.branch + 12) % 12 === 6) {
        score -= 2;
        notes.push(`День столкновения с годом рождения ${names[k]} (${ANIMALS[r.chinese.animal].name}) — лучше другой день.`);
      } else if ((dp.branch - r.bazi.day.branch + 12) % 12 === 6) {
        score -= 1;
        notes.push(`Ветвь дня противостоит ветви дня рождения ${names[k]}.`);
      }
    });
    if ((dp.branch - sc.yearBranch + 12) % 12 === 6) {
      score -= 1.5;
      notes.push('День «разрушителя года» — по традиции не для начинаний.');
    }
    const label = score >= 1.5 ? 'good' : score >= 0 ? 'ok' : 'avoid';
    return { date, officer, score, label, notes };
  });
}

