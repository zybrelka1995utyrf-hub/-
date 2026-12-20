/**
 * Демо-режим: ответы без ИИ, собранные из расчётов на телефоне.
 * Используется, когда сервер не настроен, недоступен или на нём нет ключа.
 */
import type { Reading, Theme, ThemeKey } from '@/engine/synthesis';
import { SYSTEM_NAMES } from '@/engine/synthesis';
import type { DayForecast } from '@/engine/forecast';
import { SPHERES } from '@/engine/data/forecast';
import { ELEMENT_NAMES } from '@/engine/data/signs';
import type { WesternElement } from '@/engine/types';
import { safeFirstName } from './context';

const theme = (r: Reading, k: ThemeKey) => r.synthesis.themes.find((t) => t.key === k) as Theme;
const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const sentence = (s: string) => (/[.!?…]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

function themeBlock(t: Theme, n = 4) {
  const items = t.items.slice(0, n).map((it) => `**${it.label}** (${SYSTEM_NAMES[it.system]}). ${sentence(it.text)}`);
  return [t.summary, ...items].join('\n\n');
}

/** Детерминированный «случай»: одинаковый вопрос в один день — одинаковый ответ */
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ---------------- Портрет ----------------

export function demoPortrait(r: Reading): string {
  const s = r.synthesis;
  const name = safeFirstName(r.birth.firstName);
  const top = [...s.qualities].sort((a, b) => b.score - a.score);
  const period = s.keyNumbers.find((k) => k.label.startsWith('Личный год'));
  const career = theme(r, 'career');
  const dashaItem = career.items.find((i) => i.system === 'vedic');

  const parts = [
    '## Суть',
    `${name}, ${lc(s.portrait.replace(/^[^,]+,\s*/, ''))}`,
    '## Характер',
    themeBlock(theme(r, 'character'), 5),
    '## Любовь и близость',
    themeBlock(theme(r, 'love'), 4),
    '## Работа и призвание',
    themeBlock(career, 4),
    '## Путь и уроки',
    themeBlock(theme(r, 'path'), 4),
    '## Где системы сходятся',
    s.agreements.length
      ? s.agreements.slice(0, 3).map((a) => `**${a.title}.** ${a.text}`).join('\n\n')
      : `Ярче всего звучат ${top[0].label.toLowerCase()} и ${top[1].label.toLowerCase()} — их отмечают сразу несколько традиций.`,
    '## Где системы спорят',
    s.tensions.length
      ? s.tensions.slice(0, 3).map((a) => `**${a.title}.** ${a.text}`).join('\n\n')
      : 'Серьёзных противоречий между системами нет — портрет получился цельным. Тем интереснее присмотреться к самой слабой стороне: ' +
        `${top[top.length - 1].label.toLowerCase()} (${top[top.length - 1].score}/100) — это зона роста.`,
    '## На этот период',
    [
      period ? `${period.label} — число ${period.value}: время, когда особенно важны ${lc(top[0].label)} и последовательность.` : '',
      dashaItem ? `${dashaItem.label} (Джйотиш). ${sentence(dashaItem.text)}` : '',
    ]
      .filter(Boolean)
      .join(' '),
  ];
  return parts.join('\n\n');
}

// ---------------- Чат ----------------

/** Слово должно начинаться с корня: «брак» не должен ловиться в «абракадабре» */
const words = (alts: string) => new RegExp(`(?:^|[^а-яё])(?:${alts})`, 'i');

const TOPICS: { key: ThemeKey | 'today' | 'health' | 'money'; re: RegExp }[] = [
  { key: 'today', re: words('сегодн|завтра|день|дня|сейчас|недел') },
  { key: 'health', re: words('здоров|болез|болит|врач|лечени|самочув|сон|сна|устал') },
  { key: 'love', re: words('любов|любв|отношен|партн|муж|жен|брак|свидан|семь|роман|пара|встреч') },
  { key: 'money', re: words('деньг|денег|финанс|доход|зарплат|богат|достат') },
  { key: 'career', re: words('работ|карьер|професс|призван|бизнес|дело|учёб|учеб|проект') },
  { key: 'path', re: words('путь|пути|предназнач|смысл|судьб|урок|миссия|зачем') },
  { key: 'character', re: words('характер|кто я|какой я|какая я|сильн|слаб|талант|личност') },
];

export function demoChat(r: Reading, question: string, today?: DayForecast | null): string {
  const name = safeFirstName(r.birth.firstName);
  const topic = TOPICS.find((t) => t.re.test(question))?.key;

  if (topic === 'health') {
    const t = theme(r, 'health');
    return [
      'О здоровье — только к врачу: ни одна из систем не заменяет обследование.',
      `Символически традиции говорят о ресурсе так. ${t.items
        .slice(0, 2)
        .map((i) => `${sentence(i.text)} (${SYSTEM_NAMES[i.system]})`)
        .join(' ')}`,
      'Прислушивайтесь к ритму сна и отдыха — это лучшая «карта» самочувствия.',
    ].join('\n\n');
  }
  if (topic === 'today') {
    if (!today) return `${name}, откройте «Прогноз» — там расчёт дня по семи системам, а здесь я смогу пересказать его.`;
    return demoDayText(today);
  }
  if (topic === 'money') {
    const t = theme(r, 'career');
    const money = t.items.filter((i) => i.system === 'matrix' || i.system === 'bazi');
    return [
      `${name}, о деньгах системы говорят через ваши сильные стороны, а не через суммы.`,
      ...money.map((i) => `**${i.label}** (${SYSTEM_NAMES[i.system]}). ${sentence(i.text)}`),
      'Конкретные финансовые решения лучше принимать с цифрами на руках — а карта подскажет, в каком деле вы будете на своём месте.',
    ].join('\n\n');
  }
  if (topic) {
    const t = theme(r, topic);
    const picks = t.items.slice(0, 3);
    return [
      `${name}, ${lc(t.summary)}`,
      ...picks.map((i) => `**${i.label}** (${SYSTEM_NAMES[i.system]}). ${sentence(i.text)}`),
    ].join('\n\n');
  }
  const top = [...r.synthesis.qualities].sort((a, b) => b.score - a.score);
  return [
    `${name}, в демо-режиме я отвечаю по готовым разделам карты. Ваши самые яркие черты — ${top[0].label.toLowerCase()} и ${top[1].label.toLowerCase()}.`,
    'Спросите, например: «Что у меня с любовью?», «Где мне лучше работать?», «В чём мой путь?», «Какой сегодня день?»',
  ].join('\n\n');
}

// ---------------- Текст дня ----------------

export function demoDayText(f: DayForecast): string {
  const order = [...SPHERES].sort((a, b) => f.spheres[b.key] - f.spheres[a.key]);
  const best = order[0];
  const weak = order[order.length - 1];
  const factors = [...f.factors].sort((a, b) => Object.values(b.effect).reduce((x, y) => x + Math.abs(y ?? 0), 0) - Object.values(a.effect).reduce((x, y) => x + Math.abs(y ?? 0), 0));
  const f1 = factors[0];
  const f2 = factors.find((x) => x.system !== f1?.system);
  const p1 = `${f.label} — ${f.overall >= 60 ? 'на него можно опереться' : f.overall >= 45 ? 'ровный, без резких поворотов' : 'лучше двигаться бережно и без спешки'}. Сильнее всего поддержана сфера «${best.label.toLowerCase()}», а «${weak.label.toLowerCase()}» просит больше внимания.`;
  const p2 = [f1 ? `${f1.title}: ${lc(sentence(f1.text))}` : '', f2 ? `${f2.title}: ${lc(sentence(f2.text))}` : ''].filter(Boolean).join(' ');
  const advice = f.doList[0] ? `Совет дня: ${lc(sentence(f.doList[0].replace(/^[^:]+:\s*/, '')))}` : 'Совет дня: держите свой ритм.';
  return [p1, p2, advice].filter(Boolean).join('\n\n');
}

// ---------------- Уиджа ----------------

export type OuijaKind = 'yes' | 'no' | 'goodbye' | 'word';

const BANNED_Q = /смерт|умр|умир|умер|погиб|болезн|болен|больн|рак|травм|кров|убий|убит|демон|дьявол|проклят|могил|похорон|катастроф|авари|покойн|призрак|самоуб/i;
const BYE_Q = /^\s*(пока|прощай|до свидан|хватит|конец|стоп|всё|все|заверш|закончи)/i;

const ANSWERS: Record<string, string[]> = {
  when: ['СЕМЬ ДНЕЙ', 'ПОСЛЕ ПОЛНОЛУНИЯ', 'ЖДИ ВЕСНЫ', 'СКОРО', 'НЕ ТОРОПИ', 'ТРИ ЛУНЫ', 'КОГДА РЕШИШЬ'],
  who: ['ТОТ КТО РЯДОМ', 'СТАРЫЙ ДРУГ', 'НОВОЕ ЛИЦО', 'ТЫ САМ ЗНАЕШЬ', 'ВЗГЛЯНИ ВОКРУГ'],
  where: ['НА ВОСТОКЕ', 'БЛИЖЕ ЧЕМ КАЖЕТСЯ', 'В ПУТИ', 'ДОМА', 'У ВОДЫ'],
  why: ['ЧТОБЫ ВЫРАСТИ', 'ТАК ЛЕГЛИ ЗВЕЗДЫ', 'СПРОСИ СЕРДЦЕ', 'УРОК'],
  what: ['ПЕРЕМЕНЫ', 'НОВАЯ ДВЕРЬ', 'СЛУШАЙ СЕРДЦЕ', 'ТИШИНА', 'ВСТРЕЧА', 'ДОРОГА'],
  yesno: ['ДА', 'НЕТ', 'ДА', 'НЕТ', 'СКОРЕЕ ДА', 'ПОКА НЕТ', 'ТУМАН', 'ДА'],
};

/** Стихия карты подкрашивает загадочные ответы */
const ELEMENT_WORDS: Record<WesternElement, string[]> = {
  fire: ['ДОВЕРЬСЯ ОГНЮ', 'ИСКРА РЯДОМ'],
  earth: ['ШАГ ЗА ШАГОМ', 'КОРНИ КРЕПКИ'],
  air: ['ВЕТЕР ПЕРЕМЕН', 'СЛОВО ВАЖНО'],
  water: ['ПЛЫВИ ПО ТЕЧЕНИЮ', 'СЛУШАЙ ИНТУИЦИЮ'],
};

export function demoOuija(question: string, r?: Reading | null, day = new Date().toDateString()): { text: string; kind: OuijaKind } {
  const q = question.trim();
  if (BYE_Q.test(q)) return { text: 'ПРОЩАЙ', kind: 'goodbye' };
  if (BANNED_Q.test(q)) return { text: 'ЭТО НЕ ДЛЯ ДОСКИ', kind: 'word' };
  const h = hashStr(`${q.toLowerCase()}|${day}|${r?.synthesis.dominantElement ?? ''}`);
  let bucket = 'yesno';
  if (/^\s*когда|скоро ли|сколько ждать/i.test(q)) bucket = 'when';
  else if (/^\s*(кто|с кем|кого)/i.test(q)) bucket = 'who';
  else if (/^\s*(где|куда|откуда)/i.test(q)) bucket = 'where';
  else if (/^\s*(почему|зачем)/i.test(q)) bucket = 'why';
  else if (/^\s*(что|как|какой|какая|какое|чем)/i.test(q)) bucket = 'what';
  let list = ANSWERS[bucket];
  if (r && bucket === 'what') list = [...list, ...ELEMENT_WORDS[r.synthesis.dominantElement]];
  const text = list[h % list.length];
  return { text, kind: text === 'ДА' ? 'yes' : text === 'НЕТ' ? 'no' : 'word' };
}

// ---------------- Ладонь по анкете ----------------

export interface PalmAnswers {
  shape: 'earth' | 'air' | 'fire' | 'water';
  life: 'long' | 'short' | 'broken' | 'double';
  head: 'straight' | 'curved' | 'short' | 'forked';
  heart: 'index' | 'middle' | 'straight' | 'short';
  fate: 'clear' | 'faint' | 'none' | 'broken';
}

export const PALM_QUESTIONS: {
  key: keyof PalmAnswers;
  title: string;
  hint: string;
  options: { value: string; label: string; desc: string }[];
}[] = [
  {
    key: 'shape',
    title: 'Форма ладони и пальцев',
    hint: 'Сравните длину ладони (от запястья до основания пальцев) с длиной среднего пальца.',
    options: [
      { value: 'earth', label: 'Квадратная, пальцы короткие', desc: 'Рука Земли' },
      { value: 'air', label: 'Квадратная, пальцы длинные', desc: 'Рука Воздуха' },
      { value: 'fire', label: 'Вытянутая, пальцы короткие', desc: 'Рука Огня' },
      { value: 'water', label: 'Вытянутая, пальцы длинные', desc: 'Рука Воды' },
    ],
  },
  {
    key: 'life',
    title: 'Линия жизни',
    hint: 'Огибает большой палец. Это линия жизненной силы — не длительности жизни.',
    options: [
      { value: 'long', label: 'Длинная и чёткая', desc: 'широкой дугой' },
      { value: 'short', label: 'Короткая', desc: 'заканчивается рано' },
      { value: 'broken', label: 'С разрывами', desc: 'прерывается' },
      { value: 'double', label: 'Двойная', desc: 'рядом сестринская линия' },
    ],
  },
  {
    key: 'head',
    title: 'Линия ума',
    hint: 'Идёт поперёк ладони, начинаясь рядом с линией жизни.',
    options: [
      { value: 'straight', label: 'Прямая', desc: 'горизонтально' },
      { value: 'curved', label: 'Изогнутая вниз', desc: 'к запястью' },
      { value: 'short', label: 'Короткая', desc: 'до середины' },
      { value: 'forked', label: 'Раздвоенная на конце', desc: 'вилка' },
    ],
  },
  {
    key: 'heart',
    title: 'Линия сердца',
    hint: 'Верхняя поперечная линия, под пальцами.',
    options: [
      { value: 'index', label: 'Уходит к указательному', desc: 'изгиб вверх' },
      { value: 'middle', label: 'Заканчивается под средним', desc: 'короче' },
      { value: 'straight', label: 'Прямая через ладонь', desc: 'параллельно уму' },
      { value: 'short', label: 'Короткая', desc: 'едва заметна' },
    ],
  },
  {
    key: 'fate',
    title: 'Линия судьбы',
    hint: 'Вертикальная, от запястья к среднему пальцу. Есть не у всех.',
    options: [
      { value: 'clear', label: 'Чёткая', desc: 'хорошо видна' },
      { value: 'faint', label: 'Слабая', desc: 'еле заметна' },
      { value: 'broken', label: 'С разрывами', desc: 'меняет направление' },
      { value: 'none', label: 'Не вижу', desc: 'это нормально' },
    ],
  },
];

const SHAPE_TEXT: Record<PalmAnswers['shape'], string> = {
  earth: 'Рука Земли: квадратная ладонь и короткие пальцы. Традиция видит в такой руке практичность, надёжность и любовь к делу, которое можно потрогать руками. Вы лучше доверяете опыту, чем теориям, и умеете доводить начатое до конца.',
  air: 'Рука Воздуха: квадратная ладонь и длинные пальцы. Это рука мысли и общения — любознательность, рациональность, тяга к идеям и разговорам. Сильная сторона — анализ, зона роста — не уходить целиком в голову.',
  fire: 'Рука Огня: вытянутая ладонь и короткие пальцы. Энергия, порыв, смелость и вдохновение. Такие люди зажигают других, но им важно беречь силы и не бросать дела на полпути.',
  water: 'Рука Воды: вытянутая ладонь и длинные пальцы. Чувствительность, воображение, глубокая интуиция и сопереживание. Вам важна атмосфера и люди вокруг; ресурс восстанавливается в тишине и творчестве.',
};
const LIFE_TEXT: Record<PalmAnswers['life'], string> = {
  long: 'Длинная чёткая линия жизни говорит о хорошем запасе жизненной энергии и устойчивости: вы умеете опираться на себя.',
  short: 'Короткая линия жизни в хиромантии — не о длительности жизни. Она говорит о том, что вы черпаете силы не столько из «запаса», сколько из интереса: когда дело увлекает, энергия появляется.',
  broken: 'Разрывы на линии жизни традиция связывает с поворотами — переездами, сменой дела или взглядов. Это знак человека, который умеет начинать заново.',
  double: 'Двойная линия жизни — «линия-хранитель»: в традиции это дополнительная опора, поддержка близких или внутренний запас прочности.',
};
const HEAD_TEXT: Record<PalmAnswers['head'], string> = {
  straight: 'Прямая линия ума — практичный, логичный склад: вы цените факты, структуру и ясные решения.',
  curved: 'Линия ума, плавно уходящая вниз, — признак воображения и образного мышления. Идеи приходят к вам через чувства и ассоциации.',
  short: 'Короткая линия ума говорит о быстром, прямом мышлении: вы схватываете суть и предпочитаете действовать, а не рассуждать.',
  forked: 'Раздвоенная на конце линия ума — «вилка писателя»: умение видеть вопрос с двух сторон и соединять логику с фантазией.',
};
const HEART_TEXT: Record<PalmAnswers['heart'], string> = {
  index: 'Линия сердца, уходящая к указательному пальцу, — идеализм в чувствах: вы ищете отношения, которыми можно гордиться, и умеете быть верным.',
  middle: 'Линия сердца, заканчивающаяся под средним пальцем, говорит о практичном подходе к чувствам: вам важны поступки больше слов.',
  straight: 'Прямая линия сердца — спокойная, ровная эмоциональность: вы не любите драм и проявляете любовь через заботу и надёжность.',
  short: 'Короткая линия сердца в традиции — знак сдержанности: чувства глубокие, но раскрываются не сразу и не каждому.',
};
const FATE_TEXT: Record<PalmAnswers['fate'], string> = {
  clear: 'Чёткая линия судьбы — ощущение своего пути и цели. Вам важно дело, в котором видно направление.',
  faint: 'Слабая линия судьбы говорит о гибкости: вы не держитесь за один сценарий и легко меняете курс.',
  broken: 'Линия судьбы с разрывами — несколько этапов карьеры или призвания; каждый поворот добавляет опыта.',
  none: 'Отсутствие линии судьбы — не плохой знак. Традиция говорит: такой человек сам пишет свой сценарий, без заданной колеи.',
};
const SHAPE_ELEMENT: Record<PalmAnswers['shape'], WesternElement> = { earth: 'earth', air: 'air', fire: 'fire', water: 'water' };

export function palmFromAnswers(a: PalmAnswers, r: Reading): string {
  const handEl = SHAPE_ELEMENT[a.shape];
  const chartEl = r.synthesis.dominantElement;
  const echo =
    handEl === chartEl
      ? `Стихия руки совпадает с ведущей стихией карты — ${ELEMENT_NAMES[chartEl]}. Это одна из самых устойчивых ваших черт: о ней говорят и звёзды, и ладонь.`
      : `Рука говорит о стихии ${ELEMENT_NAMES[handEl]}, а карта — о стихии ${ELEMENT_NAMES[chartEl]}. Хиромантия показывает то, что проявлено в жизни, а карта — врождённый потенциал: возможно, вы развили в себе качества, которые не лежат на поверхности гороскопа.`;
  return [
    '## Форма ладони и пальцев', SHAPE_TEXT[a.shape],
    '## Линия жизни', LIFE_TEXT[a.life],
    '## Линия ума', HEAD_TEXT[a.head],
    '## Линия сердца', HEART_TEXT[a.heart],
    '## Линия судьбы', FATE_TEXT[a.fate],
    '## Перекличка с картой', echo,
  ].join('\n\n');
}
