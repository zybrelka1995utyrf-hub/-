import type { ChineseElement, QualityVector } from '../types';

export const STEMS: { char: string; name: string; element: ChineseElement; yang: boolean }[] = [
  { char: '甲', name: 'Цзя', element: 'wood', yang: true },
  { char: '乙', name: 'И', element: 'wood', yang: false },
  { char: '丙', name: 'Бин', element: 'fire', yang: true },
  { char: '丁', name: 'Дин', element: 'fire', yang: false },
  { char: '戊', name: 'У', element: 'earth', yang: true },
  { char: '己', name: 'Цзи', element: 'earth', yang: false },
  { char: '庚', name: 'Гэн', element: 'metal', yang: true },
  { char: '辛', name: 'Синь', element: 'metal', yang: false },
  { char: '壬', name: 'Жэнь', element: 'water', yang: true },
  { char: '癸', name: 'Гуй', element: 'water', yang: false },
];

export const BRANCHES: { char: string; name: string; animal: number; element: ChineseElement; hidden: number[] }[] = [
  { char: '子', name: 'Цзы', animal: 0, element: 'water', hidden: [9] },
  { char: '丑', name: 'Чоу', animal: 1, element: 'earth', hidden: [5, 9, 7] },
  { char: '寅', name: 'Инь', animal: 2, element: 'wood', hidden: [0, 2, 4] },
  { char: '卯', name: 'Мао', animal: 3, element: 'wood', hidden: [1] },
  { char: '辰', name: 'Чэнь', animal: 4, element: 'earth', hidden: [4, 1, 9] },
  { char: '巳', name: 'Сы', animal: 5, element: 'fire', hidden: [2, 6, 4] },
  { char: '午', name: 'У', animal: 6, element: 'fire', hidden: [3, 5] },
  { char: '未', name: 'Вэй', animal: 7, element: 'earth', hidden: [5, 3, 1] },
  { char: '申', name: 'Шэнь', animal: 8, element: 'metal', hidden: [6, 8, 4] },
  { char: '酉', name: 'Ю', animal: 9, element: 'metal', hidden: [7] },
  { char: '戌', name: 'Сюй', animal: 10, element: 'earth', hidden: [4, 7, 3] },
  { char: '亥', name: 'Хай', animal: 11, element: 'water', hidden: [8, 0] },
];

export interface AnimalInfo {
  name: string;
  /** Женский род названия (для согласования: «Огненная Лошадь») */
  fem: boolean;
  gen: string;
  emoji: string;
  character: string;
  love: string;
  career: string;
  best: number[];
  q: QualityVector;
}

export const ANIMALS: AnimalInfo[] = [
  { name: 'Крыса', fem: true, gen: 'Крысы', emoji: '🐀', character: 'Находчивая, обаятельная и сообразительная. Быстро видит возможности и умеет копить ресурсы.', love: 'Преданна и заботлива к своим, но осторожна в доверии.', career: 'Бизнес, финансы, аналитика, журналистика.', best: [4, 8, 1], q: { intellect: 0.8, practicality: 0.5 } },
  { name: 'Бык', fem: false, gen: 'Быка', emoji: '🐂', character: 'Терпеливый, надёжный и упорный. Работает основательно и не любит спешки.', love: 'Верный и постоянный партнёр, выражает любовь делом.', career: 'Сельское хозяйство, инженерия, медицина, управление.', best: [0, 5, 9], q: { practicality: 1 } },
  { name: 'Тигр', fem: false, gen: 'Тигра', emoji: '🐅', character: 'Смелый, энергичный и харизматичный. Любит вызовы и защищает слабых.', love: 'Страстный и великодушный, но ценит свободу.', career: 'Руководство, спорт, военное дело, предпринимательство.', best: [6, 10, 11], q: { leadership: 0.8, freedom: 0.6 } },
  { name: 'Кролик', fem: false, gen: 'Кролика', emoji: '🐇', character: 'Мягкий, дипломатичный и утончённый. Ценит покой, красоту и уют.', love: 'Нежный и заботливый, избегает конфликтов.', career: 'Дизайн, дипломатия, искусство, право.', best: [7, 11, 10], q: { harmony: 0.8, empathy: 0.5 } },
  { name: 'Дракон', fem: false, gen: 'Дракона', emoji: '🐉', character: 'Яркий, уверенный и амбициозный. Притягивает удачу и внимание.', love: 'Пылкий и щедрый, нуждается в восхищении.', career: 'Руководство, шоу-бизнес, политика, изобретательство.', best: [0, 8, 9], q: { leadership: 0.8, creativity: 0.6 } },
  { name: 'Змея', fem: true, gen: 'Змеи', emoji: '🐍', character: 'Мудрая, интуитивная и загадочная. Мыслит глубоко и действует продуманно.', love: 'Притягательна и ревнива, ищет глубокой связи.', career: 'Наука, психология, финансы, философия.', best: [9, 1, 8], q: { intuition: 0.8, intellect: 0.6 } },
  { name: 'Лошадь', fem: true, gen: 'Лошади', emoji: '🐎', character: 'Свободолюбивая, энергичная и общительная. Любит движение и новые впечатления.', love: 'Романтична и увлечённа, но не терпит ограничений.', career: 'Путешествия, продажи, спорт, медиа.', best: [2, 7, 10], q: { freedom: 1 } },
  { name: 'Коза', fem: true, gen: 'Козы', emoji: '🐐', character: 'Творческая, мягкая и сострадательная. Обладает тонким вкусом.', love: 'Нежна и романтична, ищет защиты и тепла.', career: 'Искусство, дизайн, помогающие профессии.', best: [3, 11, 6], q: { creativity: 0.8, empathy: 0.5 } },
  { name: 'Обезьяна', fem: true, gen: 'Обезьяны', emoji: '🐒', character: 'Остроумная, изобретательная и гибкая. Легко решает любые задачи.', love: 'Весёлая и непредсказуемая, нужен интересный партнёр.', career: 'IT, торговля, наука, развлечения.', best: [0, 4, 5], q: { intellect: 0.8, creativity: 0.5 } },
  { name: 'Петух', fem: false, gen: 'Петуха', emoji: '🐓', character: 'Честный, трудолюбивый и наблюдательный. Ценит порядок и точность.', love: 'Прямолинеен и предан, проявляет заботу делом.', career: 'Военное дело, бухгалтерия, медицина, мода.', best: [1, 5, 4], q: { practicality: 0.8, intellect: 0.4 } },
  { name: 'Собака', fem: true, gen: 'Собаки', emoji: '🐕', character: 'Верная, честная и справедливая. Защищает близких и идеалы.', love: 'Самый преданный партнёр, ценит доверие.', career: 'Право, социальная работа, медицина, охрана.', best: [2, 6, 3], q: { harmony: 0.6, empathy: 0.6 } },
  { name: 'Свинья', fem: true, gen: 'Свиньи', emoji: '🐖', character: 'Добрая, щедрая и жизнелюбивая. Умеет наслаждаться жизнью.', love: 'Нежна, щедра и искренна.', career: 'Гостеприимство, искусство, благотворительность.', best: [3, 7, 2], q: { empathy: 0.8, harmony: 0.5 } },
];

export interface ChineseElementInfo {
  name: string;
  adj: string;
  adjF: string;
  color: string;
  character: string;
  dayMaster: string;
  organ: string;
  q: QualityVector;
}

export const CH_ELEMENTS: Record<ChineseElement, ChineseElementInfo> = {
  wood: { name: 'Дерево', adj: 'Деревянный', adjF: 'Деревянная', color: 'зелёный', character: 'рост, гибкость, щедрость и стремление развиваться', dayMaster: 'Вы как дерево: растёте вверх, стремитесь к развитию и помогаете расти другим. Вам важны цели и простор.', organ: 'печень и желчный пузырь', q: { creativity: 0.6, freedom: 0.5 } },
  fire: { name: 'Огонь', adj: 'Огненный', adjF: 'Огненная', color: 'красный', character: 'страсть, яркость, тепло и общительность', dayMaster: 'Вы как огонь: дарите тепло и свет, вдохновляете и зажигаете. Важно не сгорать и поддерживать пламя.', organ: 'сердце и тонкий кишечник', q: { leadership: 0.6, creativity: 0.6 } },
  earth: { name: 'Земля', adj: 'Земляной', adjF: 'Земляная', color: 'жёлтый', character: 'стабильность, надёжность и забота', dayMaster: 'Вы как земля: опора для других, терпеливы и надёжны. Вам важны стабильность и чувство принадлежности.', organ: 'селезёнка и желудок', q: { practicality: 0.8, harmony: 0.4 } },
  metal: { name: 'Металл', adj: 'Металлический', adjF: 'Металлическая', color: 'белый', character: 'решительность, справедливость и сила воли', dayMaster: 'Вы как металл: решительны, принципиальны и точны. Вы цените порядок, справедливость и качество.', organ: 'лёгкие и толстый кишечник', q: { practicality: 0.6, leadership: 0.6 } },
  water: { name: 'Вода', adj: 'Водяной', adjF: 'Водяная', color: 'чёрный', character: 'мудрость, гибкость и глубина', dayMaster: 'Вы как вода: мудры, гибки и находите путь в обход препятствий. Вам важны знания и свобода течения.', organ: 'почки и мочевой пузырь', q: { intellect: 0.6, intuition: 0.6 } },
};

/** Цикл порождения: дерево → огонь → земля → металл → вода → дерево */
export const GENERATES: Record<ChineseElement, ChineseElement> = {
  wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood',
};
/** Цикл контроля: дерево → земля → вода → огонь → металл → дерево */
export const CONTROLS: Record<ChineseElement, ChineseElement> = {
  wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood',
};

export const DIRECTIONS = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'] as const;
export type Direction = (typeof DIRECTIONS)[number];
export const DIRECTION_NAMES: Record<Direction, string> = {
  С: 'Север', СВ: 'Северо-восток', В: 'Восток', ЮВ: 'Юго-восток',
  Ю: 'Юг', ЮЗ: 'Юго-запад', З: 'Запад', СЗ: 'Северо-запад',
};

export const KUA_DIRECTION_TYPES = [
  { key: 'shengqi', name: 'Шэн Ци', good: true, text: 'успех, богатство, жизненная сила — лучшее направление для рабочего стола и входа' },
  { key: 'tianyi', name: 'Тянь И', good: true, text: 'здоровье и исцеление — хорошо для спальни и восстановления' },
  { key: 'yannian', name: 'Янь Нянь', good: true, text: 'любовь, гармония в семье и долголетие' },
  { key: 'fuwei', name: 'Фу Вэй', good: true, text: 'личностный рост, ясность и стабильность — для учёбы и медитации' },
  { key: 'huohai', name: 'Хо Хай', good: false, text: 'мелкие неудачи и раздражение' },
  { key: 'wugui', name: 'У Гуй', good: false, text: 'ссоры, потери, «пять духов»' },
  { key: 'liusha', name: 'Лю Ша', good: false, text: 'конфликты, сплетни, «шесть убийств»' },
  { key: 'jueming', name: 'Цзюэ Мин', good: false, text: 'самое неблагоприятное направление, его стоит избегать' },
] as const;

/** Порядок: Шэн Ци, Тянь И, Янь Нянь, Фу Вэй, Хо Хай, У Гуй, Лю Ша, Цзюэ Мин */
export const KUA_TABLE: Record<number, Direction[]> = {
  1: ['ЮВ', 'В', 'Ю', 'С', 'З', 'СВ', 'СЗ', 'ЮЗ'],
  2: ['СВ', 'З', 'СЗ', 'ЮЗ', 'В', 'ЮВ', 'Ю', 'С'],
  3: ['Ю', 'С', 'ЮВ', 'В', 'ЮЗ', 'СЗ', 'СВ', 'З'],
  4: ['С', 'Ю', 'В', 'ЮВ', 'СЗ', 'ЮЗ', 'З', 'СВ'],
  6: ['З', 'СВ', 'ЮЗ', 'СЗ', 'ЮВ', 'В', 'С', 'Ю'],
  7: ['СЗ', 'ЮЗ', 'СВ', 'З', 'С', 'Ю', 'ЮВ', 'В'],
  8: ['ЮЗ', 'СЗ', 'З', 'СВ', 'Ю', 'С', 'В', 'ЮВ'],
  9: ['В', 'ЮВ', 'С', 'Ю', 'СВ', 'З', 'ЮЗ', 'СЗ'],
};

export const KUA_INFO: Record<number, { trigram: string; name: string; element: ChineseElement; text: string }> = {
  1: { trigram: '☵', name: 'Кань (Вода)', element: 'water', text: 'Глубина, мудрость, умение приспосабливаться и находить выход.' },
  2: { trigram: '☷', name: 'Кунь (Земля)', element: 'earth', text: 'Забота, восприимчивость, надёжность и материнская сила.' },
  3: { trigram: '☳', name: 'Чжэнь (Гром)', element: 'wood', text: 'Энергия начинаний, решительность и рост.' },
  4: { trigram: '☴', name: 'Сюнь (Ветер)', element: 'wood', text: 'Мягкая настойчивость, гибкость и проникновенность.' },
  6: { trigram: '☰', name: 'Цянь (Небо)', element: 'metal', text: 'Лидерство, сила, ответственность и стремление к высокому.' },
  7: { trigram: '☱', name: 'Дуй (Озеро)', element: 'metal', text: 'Радость, общение, обаяние и красноречие.' },
  8: { trigram: '☶', name: 'Гэнь (Гора)', element: 'earth', text: 'Устойчивость, знание, сосредоточенность и терпение.' },
  9: { trigram: '☲', name: 'Ли (Огонь)', element: 'fire', text: 'Ясность, известность, страсть и вдохновение.' },
};

/** «Огненная Лошадь», «Водяной Тигр» */
export const animalTitle = (animal: number, element: ChineseElement) =>
  `${ANIMALS[animal].fem ? CH_ELEMENTS[element].adjF : CH_ELEMENTS[element].adj} ${ANIMALS[animal].name}`;
