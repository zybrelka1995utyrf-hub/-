// Подробная консультация: связный разбор карты «как на приёме у астролога и нумеролога».
// Результат — чистый текст по главам и разделам, пригодный и для чтения, и для озвучки.
import type { Reading } from '../synthesis';
import { SYSTEM_NAMES } from '../synthesis';
import { signOf, type AspectKey, type PlanetKey, type PlanetPos, PLANET_KEYS } from '../astro';
import { ELEMENT_NAMES, MODALITY_NAMES, SIGNS, inSign } from '../data/signs';
import { HOUSES, PLANETS } from '../data/planets';
import { NUMBERS, PERSONAL_YEAR, PSYCHO_CELLS, PSYCHO_LINES } from '../data/numbers';
import { digitSum, reduceMaster } from '../util';
import { buildPalmReading, type PalmAnswers, type PalmMethod } from '../palm';
import {
  ASC_IN_SIGN,
  JUPITER_IN_SIGN,
  MARS_IN_SIGN,
  MC_IN_SIGN,
  MERCURY_IN_SIGN,
  MOON_IN_SIGN,
  NODE_IN_SIGN,
  OUTER_IN_SIGN_NOTE,
  SATURN_IN_SIGN,
  VENUS_IN_SIGN,
} from '../data/consult/planetSign';
import { HOUSE_DETAIL, OUTER_IN_HOUSE, PLANET_IN_HOUSE, SIGN_MANNER, SIGN_RULER } from '../data/consult/houses';
import { ASPECT_FRAME, ELEMENT_DOMINANT, ELEMENT_LACK, MODALITY_DOMINANT, PAIR_NUANCE, PAIR_THEME, RETRO_NOTE } from '../data/consult/aspects';

export interface ConsultSection {
  title: string;
  paras: string[];
}

export interface ConsultChapter {
  id: string;
  title: string;
  icon: string;
  /** Одна строка: о чём глава */
  about: string;
  sections: ConsultSection[];
}

export interface Consultation {
  chapters: ConsultChapter[];
  /** Примерное время чтения вслух, минут */
  listenMinutes: number;
  words: number;
}

const HOUSE_ORD = ['первом', 'втором', 'третьем', 'четвёртом', 'пятом', 'шестом', 'седьмом', 'восьмом', 'девятом', 'десятом', 'одиннадцатом', 'двенадцатом'];
const HOUSE_NOM = ['Первый', 'Второй', 'Третий', 'Четвёртый', 'Пятый', 'Шестой', 'Седьмой', 'Восьмой', 'Девятый', 'Десятый', 'Одиннадцатый', 'Двенадцатый'];
const HOUSE_GEN = ['первого', 'второго', 'третьего', 'четвёртого', 'пятого', 'шестого', 'седьмого', 'восьмого', 'девятого', 'десятого', 'одиннадцатого', 'двенадцатого'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const SIGN_TEXT: Partial<Record<PlanetKey, string[]>> = {
  moon: MOON_IN_SIGN,
  mercury: MERCURY_IN_SIGN,
  venus: VENUS_IN_SIGN,
  mars: MARS_IN_SIGN,
  jupiter: JUPITER_IN_SIGN,
  saturn: SATURN_IN_SIGN,
};

const pointName = (k: string) => (k === 'asc' ? 'Асцендент' : k === 'mc' ? 'Середина неба' : PLANETS[k as PlanetKey].name);
const deg = (lonInSign: number) => `${Math.floor(lonInSign)}°`;
const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
};
const ELEMENT_GEN = { fire: 'Огня', earth: 'Земли', air: 'Воздуха', water: 'Воды' } as const;
const FEM = new Set<string>(['moon', 'venus']);
const COUNT_WORDS: Record<number, string> = { 2: 'две', 3: 'три', 4: 'четыре', 5: 'пять', 6: 'шесть', 7: 'семь' };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** «21 → 3» или просто «5», если сводить нечего */
function chain(n: number): string {
  const steps = [n];
  let x = n;
  while (x > 9 && x !== 11 && x !== 22 && x !== 33) {
    x = digitSum(x);
    steps.push(x);
  }
  return steps.join(' → ');
}

function planetHouseText(p: PlanetPos): string | null {
  if (!p.house) return null;
  const h = p.house - 1;
  if (p.key in PLANET_IN_HOUSE) return PLANET_IN_HOUSE[p.key as keyof typeof PLANET_IN_HOUSE][h];
  const k = p.key as keyof typeof OUTER_IN_HOUSE;
  return `${PLANETS[p.key].name} в ${HOUSE_ORD[h]} доме ${OUTER_IN_HOUSE[k]} Сфера дома: ${HOUSES[h].sphere}.`;
}

function intro(r: Reading, palm?: ConsultPalm): ConsultChapter {
  const b = r.birth;
  const when = `${b.date.d} ${MONTHS_GEN[b.date.m - 1]} ${b.date.y} года`;
  const paras = [
    `${b.firstName}, это подробная консультация по вашей дате рождения: ${when}${b.time ? `, ${String(b.time.h).padStart(2, '0')}:${String(b.time.min).padStart(2, '0')}` : ''}, место — ${b.place.name}.`,
    `Сначала мы разберём натальную карту: Солнце, Луну и Асцендент как основу личности, баланс стихий, каждую планету в знаке и доме, двенадцать сфер жизни и связи между планетами. Затем перейдём к нумерологии: числам судьбы, имени и квадрату Пифагора.${palm ? ' Потом посмотрим на ваши ладони: форму руки, линии и холмы.' : ''} В конце — как всё это складывается вместе.`,
    'Знак показывает, как проявляется энергия, планета — что именно проявляется, а дом — где, в какой сфере жизни. Аспекты описывают, как части вашей личности взаимодействуют: поддерживают друг друга или спорят.',
  ];
  if (!b.time) {
    paras.push('Время рождения не указано, поэтому дома, Асцендент и Середина неба не рассчитываются, а положение Луны примерное. Если вы узнаете время, разбор станет заметно подробнее.');
  }
  paras.push('Помните: это язык символов для самопознания, а не научный прогноз и не руководство к действию. Берите то, что откликается.');
  return { id: 'intro', title: 'Как читать консультацию', icon: '✧', about: 'Что будет разобрано и как понимать символы', sections: [{ title: 'Вступление', paras }] };
}

function core(r: Reading): ConsultChapter {
  const a = r.astro;
  const sun = a.planets.find((p) => p.key === 'sun')!;
  const moon = a.planets.find((p) => p.key === 'moon')!;
  const S = SIGNS[sun.sign];
  const sections: ConsultSection[] = [];

  const sunParas = [
    `Солнце ${inSign(S)}, ${deg(sun.degInSign)}. Солнце — это ядро личности: воля, жизненные цели, то, ради чего вы живёте и в чём хотите проявиться.`,
    S.character,
    `Ключевые слова: ${S.keywords}. Стихия — ${ELEMENT_NAMES[S.element].toLowerCase()}, управитель знака — ${S.ruler}.`,
    S.path,
  ];
  const sh = planetHouseText(sun);
  if (sh) sunParas.push(sh);
  sections.push({ title: `Солнце ${inSign(S)}`, paras: sunParas });

  const M = SIGNS[moon.sign];
  const moonParas = [
    `Луна ${inSign(M)}${a.timeKnown ? `, ${deg(moon.degInSign)}` : ''}. Луна — это чувства, эмоциональные потребности, привычки, то, что даёт ощущение безопасности. Это «внутренний ребёнок» и то, как вы восстанавливаете силы.`,
    MOON_IN_SIGN[moon.sign],
  ];
  if (!a.timeKnown) moonParas.push('Луна за сутки проходит около 13 градусов, поэтому без времени рождения её знак может быть соседним. Если описание не откликается, прочитайте и соседние знаки.');
  const mh = planetHouseText(moon);
  if (mh) moonParas.push(mh);
  if (sun.sign === moon.sign) {
    moonParas.push('Солнце и Луна в одном знаке: воля и чувства действуют заодно, характер цельный, но тем сильнее выражены и сильные, и слабые стороны знака.');
  } else if (SIGNS[sun.sign].element === M.element) {
    moonParas.push('Солнце и Луна в знаках одной стихии: желания и чувства в согласии, вам легче понимать себя.');
  } else {
    moonParas.push(`Солнце — в стихии ${ELEMENT_GEN[S.element]}, а Луна — в стихии ${ELEMENT_GEN[M.element]}: то, чего вы хотите, и то, что вам нужно для покоя, иногда расходится. Это нормально: важно давать место обеим сторонам.`);
  }
  sections.push({ title: `Луна ${inSign(M)}`, paras: moonParas });

  if (a.asc != null) {
    const ascSign = signOf(a.asc);
    const ruler = SIGN_RULER[ascSign];
    const rp = a.planets.find((p) => p.key === ruler);
    const ascParas = [
      `Асцендент — восходящий знак, точка горизонта в момент рождения. Он описывает вашу «внешнюю оболочку»: манеру держаться, первое впечатление, то, как вы начинаете новое.`,
      ASC_IN_SIGN[ascSign],
    ];
    if (rp) {
      ascParas.push(
        `Управитель Асцендента, а значит и всей карты, — ${PLANETS[ruler].name}. ${FEM.has(ruler) ? 'Она находится' : 'Он находится'} ${inSign(SIGNS[rp.sign])}${rp.house ? ` в ${HOUSE_ORD[rp.house - 1]} доме` : ''}. Это одна из самых важных планет для вас: ${PLANETS[ruler].acc} во многом определяют вашу жизнь${rp.house ? `, а сфера «${HOUSES[rp.house - 1].sphere}» становится одной из главных` : ''}.`,
      );
    }
    sections.push({ title: `Асцендент ${inSign(SIGNS[ascSign])}`, paras: ascParas });
  }

  if (a.mc != null) {
    const mcSign = signOf(a.mc);
    sections.push({
      title: `Середина неба ${inSign(SIGNS[mcSign])}`,
      paras: ['Середина неба — самая высокая точка карты. Она говорит о призвании, карьере и о том, каким вас видит общество.', MC_IN_SIGN[mcSign]],
    });
  }

  return {
    id: 'core',
    title: 'Основа личности',
    icon: '☉',
    about: a.asc != null ? 'Солнце, Луна, Асцендент и Середина неба' : 'Солнце и Луна',
    sections,
  };
}

function balance(r: Reading): ConsultChapter {
  const a = r.astro;
  const els = (['fire', 'earth', 'air', 'water'] as const).map((e) => ({ e, v: a.elements[e] }));
  const pct = els.map(({ e, v }) => `${ELEMENT_NAMES[e]} — ${Math.round(v)}%`).join(', ');
  const lack = els.filter((x) => x.v < 15);
  const elParas = [
    `Каждая планета находится в знаке одной из четырёх стихий. Подсчитав их с учётом важности планет, получаем баланс: ${pct}.`,
    ELEMENT_DOMINANT[a.dominantElement],
    ...lack.filter((x) => x.e !== a.dominantElement).map((x) => ELEMENT_LACK[x.e]),
  ];
  if (lack.length === 0) elParas.push('Ни одна стихия не провалена: у вас есть доступ ко всем четырём способам действовать — вдохновению, практичности, мысли и чувству.');
  const top = (Object.keys(a.modalities) as (keyof typeof a.modalities)[]).reduce((x, y) => (a.modalities[y] > a.modalities[x] ? y : x));
  const modParas = [
    `Кресты показывают, как вы действуете во времени: начинаете (кардинальный), удерживаете (фиксированный) или приспосабливаетесь (мутабельный). У вас: ${(['cardinal', 'fixed', 'mutable'] as const).map((m) => `${MODALITY_NAMES[m].toLowerCase()} — ${Math.round(a.modalities[m])}%`).join(', ')}.`,
    MODALITY_DOMINANT[top],
  ];
  return {
    id: 'balance',
    title: 'Стихии и кресты',
    icon: '🜂',
    about: 'Темперамент: какой энергии много, а какой не хватает',
    sections: [
      { title: 'Баланс стихий', paras: elParas },
      { title: 'Кресты (качества)', paras: modParas },
    ],
  };
}

function planets(r: Reading): ConsultChapter {
  const a = r.astro;
  const sections: ConsultSection[] = [];
  for (const key of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const) {
    const p = a.planets.find((x) => x.key === key)!;
    const s = SIGNS[p.sign];
    const paras = [`${PLANETS[key].name} отвечает за ${PLANETS[key].acc}. У вас он${key === 'venus' ? 'а' : ''} ${inSign(s)}, ${deg(p.degInSign)}.`];
    const signTexts = SIGN_TEXT[key];
    if (signTexts) paras.push(signTexts[p.sign]);
    else paras.push(`${OUTER_IN_SIGN_NOTE[key as keyof typeof OUTER_IN_SIGN_NOTE]} ${cap(inSign(s))} это темы: ${s.keywords}.`);
    const ht = planetHouseText(p);
    if (ht) paras.push(ht);
    if (p.retro && RETRO_NOTE[key]) paras.push(RETRO_NOTE[key]!);
    sections.push({ title: `${PLANETS[key].name} ${inSign(s)}${p.house ? `, ${HOUSE_NOM[p.house - 1].toLowerCase()} дом` : ''}${p.retro ? (key === 'venus' ? ', ретроградная' : ', ретроградный') : ''}`, paras });
  }
  const venus = a.planets.find((x) => x.key === 'venus')!;
  const mars = a.planets.find((x) => x.key === 'mars')!;
  sections.push({
    title: 'Венера и Марс вместе: любовь и притяжение',
    paras: [
      `Венера показывает, как вы любите и что вас притягивает, Марс — как вы проявляете желание и добиваетесь. У вас Венера ${inSign(SIGNS[venus.sign])}, а Марс ${inSign(SIGNS[mars.sign])}.`,
      SIGNS[venus.sign].element === SIGNS[mars.sign].element
        ? 'Они в одной стихии: нежность и страсть действуют согласованно, вы последовательны в любви.'
        : `Стихии разные (${ELEMENT_NAMES[SIGNS[venus.sign].element].toLowerCase()} и ${ELEMENT_NAMES[SIGNS[mars.sign].element].toLowerCase()}): то, что вас очаровывает, и то, что заводит, может различаться. Это добавляет вам глубины, но иногда приносит противоречия в чувства.`,
    ],
  });
  return { id: 'planets', title: 'Планеты в знаках и домах', icon: '✦', about: 'Ум, любовь, энергия, удача, уроки и поколенческие темы', sections };
}

function houses(r: Reading): ConsultChapter | null {
  const a = r.astro;
  if (!a.cusps) return null;
  const sections: ConsultSection[] = [];
  for (let h = 0; h < 12; h++) {
    const cuspSign = signOf(a.cusps[h]);
    const inside = a.planets.filter((p) => p.house === h + 1 && p.key !== 'node');
    const nodeHere = a.planets.some((p) => p.house === h + 1 && p.key === 'node');
    const ruler = SIGN_RULER[cuspSign];
    const rp = a.planets.find((p) => p.key === ruler)!;
    const paras = [
      HOUSE_DETAIL[h],
      `Куспид ${HOUSE_GEN[h]} дома ${inSign(SIGNS[cuspSign])}: в этой сфере вы действуете ${SIGN_MANNER[cuspSign]}.`,
    ];
    if (inside.length) {
      const names = inside.map((p) => PLANETS[p.key].name);
      const count = `${COUNT_WORDS[inside.length] ?? inside.length} ${plural(inside.length, 'планета', 'планеты', 'планет')}`;
      paras.push(
        inside.length === 1
          ? `В доме одна планета — ${names[0]}. Сфера активна: ${lc(PLANETS[inside[0].key].theme)} проявляются здесь особенно заметно.`
          : `В доме ${count}: ${names.slice(0, -1).join(', ')} и ${names[names.length - 1]}. ${inside.length >= 3 ? 'Это скопление планет: сфера становится одной из главных в жизни, на неё уходит много сил и внимания.' : 'Сфера активна: обе планеты приносят сюда свои темы.'}`,
      );
    } else {
      paras.push('Планет в доме нет. Это не значит, что сфера неважна: она работает спокойнее, а её дела зависят от управителя.');
    }
    if (nodeHere) paras.push('Здесь же находится Северный узел: развитие в этой сфере особенно важно для вас.');
    if (rp.house === h + 1) {
      paras.push(`Управитель дома, ${PLANETS[ruler].name}, находится в этом же доме: сфера самодостаточна, вы сами её хозяин.`);
    } else if (rp.house) {
      const from = HOUSES[h].sphere;
      const to = HOUSES[rp.house - 1].sphere;
      const where = `${PLANETS[ruler].name}, управитель дома, находится в ${HOUSE_ORD[rp.house - 1]} доме.`;
      const link = [
        `Поэтому дела сферы «${from}» зависят от сферы «${to}»: ключ к первой часто лежит во второй.`,
        `Сфера «${from}» связана со сферой «${to}»: успехи и трудности в одной отражаются на другой.`,
        `Чтобы наладить сферу «${from}», стоит обратить внимание на сферу «${to}»: именно оттуда приходят ресурсы и поводы для перемен.`,
      ][h % 3];
      paras.push(`${where} ${link}`);
    }
    sections.push({ title: `${HOUSE_NOM[h]} дом: ${HOUSES[h].sphere}`, paras });
  }
  return { id: 'houses', title: 'Двенадцать домов', icon: '⌂', about: 'Сферы жизни и что от чего зависит', sections };
}

const GENERATIONAL = new Set(['uranus', 'neptune', 'pluto']);

function aspects(r: Reading): ConsultChapter {
  const a = r.astro;
  const order = [...PLANET_KEYS, 'asc', 'mc'] as string[];
  const list = a.aspects.filter((x) => !(GENERATIONAL.has(x.a) && GENERATIONAL.has(x.b))).slice(0, 14);
  const sections: ConsultSection[] = [
    {
      title: 'Что такое аспекты',
      paras: [
        'Аспекты — это углы между планетами. Они показывают, как разные части личности общаются друг с другом. Гармоничные аспекты (трин, секстиль) дают таланты и лёгкость, напряжённые (квадрат, оппозиция) — внутренние конфликты, которые становятся источником силы и роста. Соединение сливает энергии в одну.',
        list.length ? `Ниже — ${list.length} самых точных ${plural(list.length, 'аспект', 'аспекта', 'аспектов')} вашей карты: чем меньше орб (отклонение), тем сильнее аспект ощущается.` : 'Мажорных аспектов между личными планетами почти нет: части личности действуют довольно независимо друг от друга.',
      ],
    },
  ];
  const explained = new Set<string>();
  const HARSH = new Set(['mars', 'saturn', 'uranus', 'neptune', 'pluto']);
  for (const x of list) {
    const [p, q] = order.indexOf(x.a) < order.indexOf(x.b) ? [x.a, x.b] : [x.b, x.a];
    const f = ASPECT_FRAME[x.type as AspectKey];
    const theme = PAIR_THEME[`${p}-${q}`];
    const nuance = PAIR_NUANCE[`${p}-${q}`];
    const soft = x.type === 'trine' || x.type === 'sextile' || (x.type === 'conjunction' && !HARSH.has(p) && !HARSH.has(q));
    const paras = [`${theme ? `Здесь связаны ${theme}. ` : ''}${f.what} Орб ${x.orb.toFixed(1).replace('.', ',')}°.`];
    if (nuance) paras.push(nuance[soft ? 0 : 1]);
    if (!explained.has(x.type)) {
      paras.push(f.how);
      explained.add(x.type);
    }
    sections.push({ title: `${pointName(p)} — ${f.name} — ${pointName(q)}`, paras });
  }
  return { id: 'aspects', title: 'Аспекты', icon: '△', about: 'Как части личности поддерживают друг друга или спорят', sections };
}

function nodes(r: Reading): ConsultChapter {
  const n = r.astro.planets.find((p) => p.key === 'node')!;
  const paras = [
    'Лунные узлы — точки пересечения орбиты Луны с эклиптикой. В астрологии Северный узел показывает направление развития, то, к чему стоит стремиться, а Южный — привычные, «наработанные» качества, на которые легко опереться, но в которых легко и застрять.',
    `Северный узел ${inSign(SIGNS[n.sign])}, Южный — ${inSign(SIGNS[(n.sign + 6) % 12])}.`,
    NODE_IN_SIGN[n.sign],
  ];
  if (n.house) {
    paras.push(`Северный узел в ${HOUSE_ORD[n.house - 1]} доме ${OUTER_IN_HOUSE.node} Это сфера «${HOUSES[n.house - 1].sphere}». Южный узел — в ${HOUSE_ORD[(n.house + 5) % 12]} доме, в сфере «${HOUSES[(n.house + 5) % 12].sphere}»: там вам всё знакомо, но рост — в противоположном направлении.`);
  }
  return { id: 'nodes', title: 'Лунные узлы', icon: '☊', about: 'Направление развития и привычки, которые тянут назад', sections: [{ title: 'Северный и Южный узлы', paras }] };
}

function numerology(r: Reading): ConsultChapter {
  const n = r.numerology;
  const { y, m, d } = r.birth.date;
  const dd = reduceMaster(d);
  const mm = reduceMaster(m);
  const yy = reduceMaster(digitSum(y));
  const sumLP = dd + mm + yy;
  const N = (k: number) => NUMBERS[k];
  const sections: ConsultSection[] = [
    {
      title: `Число жизненного пути: ${n.lifePath} — ${N(n.lifePath).title}`,
      paras: [
        'Число жизненного пути — главное число нумерологии. Оно считается по полной дате рождения и описывает главную задачу и стиль жизни.',
        `Расчёт: день ${chain(d)}, месяц ${chain(m)}, год ${y} → сумма цифр ${digitSum(y)}${digitSum(y) !== yy ? ` → ${yy}` : ''}. Складываем: ${dd} + ${mm} + ${yy} = ${chain(sumLP)}.${[11, 22, 33].includes(n.lifePath) ? ' Это мастер-число: его не сводят к одной цифре, оно несёт усиленную задачу.' : ''}`,
        `Суть числа ${n.lifePath}: ${N(n.lifePath).essence}.`,
        N(n.lifePath).character,
        `В любви: ${lc(N(n.lifePath).love)}`,
        `В работе: ${lc(N(n.lifePath).career)}`,
        `Задача пути: ${lc(N(n.lifePath).path)}`,
      ],
    },
    {
      title: `Число выражения (судьбы): ${n.expression} — ${N(n.expression).title}`,
      paras: [
        'Число выражения считается по всем буквам полного имени (фамилия, имя, отчество): каждой букве соответствует цифра от 1 до 9. Оно говорит о врождённых талантах и о том, как вы проявляетесь в делах.',
        `У вас ${n.expression}: ${N(n.expression).essence}.`,
        N(n.expression).character,
        `Профессиональные склонности: ${lc(N(n.expression).career)}`,
      ],
    },
    {
      title: `Число души: ${n.soul} — ${N(n.soul).title}`,
      paras: [
        'Число души считается только по гласным буквам имени. Это сокровенные желания сердца — то, чего вы хотите на самом деле, даже если не говорите об этом.',
        `У вас ${n.soul}: ${N(n.soul).essence}. ${N(n.soul).love}`,
      ],
    },
    {
      title: `Число личности: ${n.personality} — ${N(n.personality).title}`,
      paras: [
        'Число личности считается по согласным буквам. Это ваш «фасад»: как вас воспринимают при знакомстве, какое впечатление вы производите.',
        `У вас ${n.personality}: окружающие видят в вас прежде всего ${N(n.personality).essence}.`,
      ],
    },
    {
      title: `Число дня рождения: ${n.birthday}`,
      paras: [
        `Число дня рождения (${chain(d)}) — особый дар, который помогает на жизненном пути.`,
        `Ваш дар — ${N(n.birthday).essence}.`,
      ],
    },
    {
      title: `Число зрелости: ${n.maturity}`,
      paras: [
        'Число зрелости — сумма чисел жизненного пути и выражения. Его качества особенно раскрываются после 35–40 лет, когда человек приходит к своей истинной цели.',
        `У вас ${n.maturity}: со временем всё больше проявляется ${N(n.maturity).essence}. ${N(n.maturity).path}`,
      ],
    },
    {
      title: `Персональный год ${n.personalYearOf}: ${n.personalYear}`,
      paras: [
        'Персональный год считается по дню и месяцу рождения и текущему году. Годы идут циклом из девяти, и каждый имеет свою задачу.',
        PERSONAL_YEAR[n.personalYear],
      ],
    },
  ];
  return { id: 'numerology', title: 'Нумерология', icon: '№', about: 'Числа пути, имени, души и текущего года — с расчётами', sections };
}

function psycho(r: Reading): ConsultChapter {
  const pm = r.numerology.psychomatrix;
  const counts = pm.counts;
  const sections: ConsultSection[] = [
    {
      title: 'Как строится квадрат',
      paras: [
        `Квадрат Пифагора (психоматрица) строится из цифр даты рождения и четырёх рабочих чисел: ${pm.working.join(', ')}. Затем считают, сколько раз встречается каждая цифра от 1 до 9, и раскладывают их по девяти клеткам.`,
        'Каждая клетка описывает одно качество. Количество цифр показывает его силу: отсутствие — качество нужно развивать, одна-две — умеренная выраженность, три и больше — яркая черта.',
      ],
    },
  ];
  const cellParas = PSYCHO_CELLS.map((c, i) => {
    const cnt = counts[i];
    const digits = cnt ? String(i + 1).repeat(cnt) : 'нет';
    return `Клетка ${i + 1}, «${c.title}» (${digits}): ${c.levels[Math.min(cnt, 3)]}`;
  });
  sections.push({ title: 'Девять клеток', paras: cellParas });
  const lineParas = PSYCHO_LINES.map((l) => {
    const s = l.cells.reduce((acc, c) => acc + counts[c - 1], 0);
    const lvl = s >= 6 ? 'выражено очень сильно' : s >= 4 ? 'выражено хорошо' : s >= 2 ? 'выражено умеренно' : 'выражено слабо, это зона развития';
    return `${l.title}: ${s} ${plural(s, 'цифра', 'цифры', 'цифр')} — ${lvl}.`;
  });
  sections.push({ title: 'Линии квадрата', paras: ['Строки, столбцы и диагонали квадрата складываются в линии, которые показывают более общие черты.', ...lineParas] });
  return { id: 'psycho', title: 'Квадрат Пифагора', icon: '▦', about: 'Девять качеств по цифрам даты рождения', sections };
}

export interface ConsultPalm {
  answers: PalmAnswers;
  dominant: 'left' | 'right';
  method: PalmMethod;
}

function palmChapter(r: Reading, palm?: ConsultPalm): ConsultChapter | null {
  if (!palm) return null;
  const pr = buildPalmReading(palm.answers, r, { dominant: palm.dominant, method: palm.method });
  return {
    id: 'palm',
    title: 'Ладони',
    icon: '✋',
    about: 'Форма руки, линии и холмы — и как они перекликаются с картой',
    sections: pr.sections.filter((x) => x.title !== 'Итог по ладони'),
  };
}

function summary(r: Reading, palm?: ConsultPalm): ConsultChapter {
  const s = r.synthesis;
  const portrait = [s.portrait];
  if (palm) portrait.push(buildPalmReading(palm.answers, r, { dominant: palm.dominant }).summary);
  const sections: ConsultSection[] = [{ title: 'Общий портрет', paras: portrait }];
  for (const t of s.themes) {
    sections.push({ title: t.title, paras: [t.summary, ...t.items.slice(0, 4).map((i) => `${SYSTEM_NAMES[i.system]}: ${i.text}`)] });
  }
  if (s.agreements.length) {
    sections.push({ title: 'Где системы сходятся', paras: s.agreements.slice(0, 5).map((x) => `${x.title}. ${x.text}`) });
  }
  if (s.tensions.length) {
    sections.push({ title: 'Где есть противоречия', paras: s.tensions.slice(0, 4).map((x) => `${x.title}. ${x.text}`) });
  }
  sections.push({
    title: 'Напутствие',
    paras: [
      'Карта рождения не приговор и не инструкция. Она показывает склонности, а что с ними делать, решаете вы. Самые напряжённые места карты чаще всего и становятся точками роста.',
      'Возвращайтесь к этому разбору время от времени: в разные периоды жизни откликаются разные его части.',
    ],
  });
  return { id: 'summary', title: 'Итог: как всё сходится', icon: '✺', about: palm ? 'Сферы жизни по всем системам и ладони' : 'Сферы жизни по всем двенадцати системам', sections };
}

export function buildConsultation(r: Reading, palm?: ConsultPalm): Consultation {
  const chapters = [intro(r, palm), core(r), balance(r), planets(r), houses(r), aspects(r), nodes(r), numerology(r), psycho(r), palmChapter(r, palm), summary(r, palm)].filter(
    (c): c is ConsultChapter => c != null,
  );
  const words = chapters.reduce(
    (acc, c) => acc + c.sections.reduce((a2, s) => a2 + s.paras.reduce((a3, p) => a3 + p.split(/\s+/).length, 0) + s.title.split(/\s+/).length, 0),
    0,
  );
  return { chapters, words, listenMinutes: Math.max(1, Math.round(words / 130)) };
}

/** Текст главы целиком для озвучки или «Поделиться» */
export function chapterPlain(c: ConsultChapter): string {
  return [c.title, ...c.sections.flatMap((s) => [s.title, ...s.paras])].join('\n\n');
}
