import type { PlanetKey } from '../astro';

export const PLANETS: Record<PlanetKey, { name: string; glyph: string; theme: string; acc: string }> = {
  sun: { name: 'Солнце', glyph: '☉', theme: 'ядро личности и воля', acc: 'вашу суть, волю и самовыражение' },
  moon: { name: 'Луна', glyph: '☽', theme: 'эмоции и потребности', acc: 'ваши эмоции, привычки и потребность в безопасности' },
  mercury: { name: 'Меркурий', glyph: '☿', theme: 'мышление и общение', acc: 'ваш способ думать, учиться и говорить' },
  venus: { name: 'Венера', glyph: '♀', theme: 'любовь и ценности', acc: 'ваш стиль любви, вкус и представление о красоте' },
  mars: { name: 'Марс', glyph: '♂', theme: 'энергия и действие', acc: 'вашу энергию, напор и способ добиваться желаемого' },
  jupiter: { name: 'Юпитер', glyph: '♃', theme: 'рост и удача', acc: 'вашу веру, щедрость и пути роста' },
  saturn: { name: 'Сатурн', glyph: '♄', theme: 'дисциплина и уроки', acc: 'ваши обязательства, страхи и уроки зрелости' },
  uranus: { name: 'Уран', glyph: '♅', theme: 'свобода и перемены', acc: 'ваше стремление к свободе и обновлению' },
  neptune: { name: 'Нептун', glyph: '♆', theme: 'мечты и вдохновение', acc: 'ваши мечты, идеалы и вдохновение' },
  pluto: { name: 'Плутон', glyph: '♇', theme: 'сила и трансформация', acc: 'вашу глубинную силу и способность к перерождению' },
  node: { name: 'Северный узел', glyph: '☊', theme: 'направление развития', acc: 'направление вашего развития' },
};

export const ANGLE_NAMES = { asc: 'Асцендент', mc: 'Середина неба' } as const;

export const HOUSES: { name: string; sphere: string }[] = [
  { name: 'I', sphere: 'личность, внешность, первое впечатление' },
  { name: 'II', sphere: 'деньги, ресурсы, самооценка' },
  { name: 'III', sphere: 'общение, учёба, ближнее окружение' },
  { name: 'IV', sphere: 'дом, семья, корни' },
  { name: 'V', sphere: 'творчество, любовь, дети, удовольствия' },
  { name: 'VI', sphere: 'работа, режим, здоровье' },
  { name: 'VII', sphere: 'партнёрство и брак' },
  { name: 'VIII', sphere: 'кризисы, общие ресурсы, глубина' },
  { name: 'IX', sphere: 'мировоззрение, путешествия, высшее образование' },
  { name: 'X', sphere: 'карьера, статус, призвание' },
  { name: 'XI', sphere: 'друзья, сообщества, мечты' },
  { name: 'XII', sphere: 'подсознание, уединение, духовность' },
];

export const ASPECT_INFO = {
  conjunction: { name: 'Соединение', glyph: '☌', text: 'энергии сливаются и усиливают друг друга', color: 'gold' },
  sextile: { name: 'Секстиль', glyph: '⚹', text: 'возможность, которая раскрывается при усилии', color: 'soft' },
  square: { name: 'Квадрат', glyph: '□', text: 'напряжение, дающее толчок к росту', color: 'hard' },
  trine: { name: 'Трин', glyph: '△', text: 'природный талант и лёгкость', color: 'soft' },
  opposition: { name: 'Оппозиция', glyph: '☍', text: 'поиск баланса между двумя полюсами', color: 'hard' },
} as const;
