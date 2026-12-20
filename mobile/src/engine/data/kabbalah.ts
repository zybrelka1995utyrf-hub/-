import type { QualityVector } from '../types';

export interface Sephirah {
  name: string;
  hebrew: string;
  meaning: string;
  text: string;
  /** Положение на схеме Древа (0..100) */
  x: number;
  y: number;
  q: QualityVector;
}

export const SEPHIROT: Sephirah[] = [
  { name: 'Кетер', hebrew: 'כתר', meaning: 'Венец', text: 'Источник, единство и высшая воля. Ваша задача — соединять земное с высшим смыслом, быть проводником идей.', x: 50, y: 6, q: { intuition: 1 } },
  { name: 'Хохма', hebrew: 'חכמה', meaning: 'Мудрость', text: 'Вспышка озарения, творческий импульс. Вы рождаете идеи и видите целое раньше деталей.', x: 85, y: 18, q: { intellect: 0.6, intuition: 0.6 } },
  { name: 'Бина', hebrew: 'בינה', meaning: 'Понимание', text: 'Форма, структура и глубокое понимание. Вы умеете превращать идеи в стройные системы.', x: 15, y: 18, q: { intellect: 0.6, practicality: 0.6 } },
  { name: 'Хесед', hebrew: 'חסד', meaning: 'Милосердие', text: 'Щедрость, любовь и расширение. Ваша сила — в великодушии и умении дарить.', x: 85, y: 40, q: { empathy: 0.8, harmony: 0.4 } },
  { name: 'Гвура', hebrew: 'גבורה', meaning: 'Строгость', text: 'Сила, дисциплина и границы. Ваша задача — справедливо направлять силу и говорить «нет».', x: 15, y: 40, q: { leadership: 0.6, practicality: 0.6 } },
  { name: 'Тиферет', hebrew: 'תפארת', meaning: 'Красота', text: 'Сердце Древа, гармония и истинное «я». Вы соединяете противоположности и ищете баланс.', x: 50, y: 52, q: { harmony: 0.8, creativity: 0.4 } },
  { name: 'Нецах', hebrew: 'נצח', meaning: 'Вечность', text: 'Чувства, вдохновение, творчество и упорство в любви. Вы движимы страстью и красотой.', x: 85, y: 66, q: { creativity: 0.8, empathy: 0.4 } },
  { name: 'Ход', hebrew: 'הוד', meaning: 'Слава', text: 'Разум, слово, анализ и знание. Ваша сила — в ясном мышлении и умении объяснить.', x: 15, y: 66, q: { intellect: 1 } },
  { name: 'Йесод', hebrew: 'יסוד', meaning: 'Основание', text: 'Подсознание, сны, воображение. Вы чувствуете скрытые течения и умеете их воплощать.', x: 50, y: 78, q: { intuition: 0.8, empathy: 0.4 } },
  { name: 'Малкут', hebrew: 'מלכות', meaning: 'Царство', text: 'Материальный мир, тело и воплощение. Ваша задача — приземлять идеи и создавать реальное.', x: 50, y: 94, q: { practicality: 1 } },
];

/** 22 пути Древа (Золотая Заря): буква, значение, соединяемые сефиры (1..10), аркан */
export const PATHS: { letter: string; name: string; value: number; from: number; to: number; arcanum: number }[] = [
  { letter: 'א', name: 'Алеф', value: 1, from: 1, to: 2, arcanum: 0 },
  { letter: 'ב', name: 'Бет', value: 2, from: 1, to: 3, arcanum: 1 },
  { letter: 'ג', name: 'Гимель', value: 3, from: 1, to: 6, arcanum: 2 },
  { letter: 'ד', name: 'Далет', value: 4, from: 2, to: 3, arcanum: 3 },
  { letter: 'ה', name: 'Хе', value: 5, from: 2, to: 6, arcanum: 4 },
  { letter: 'ו', name: 'Вав', value: 6, from: 2, to: 4, arcanum: 5 },
  { letter: 'ז', name: 'Заин', value: 7, from: 3, to: 6, arcanum: 6 },
  { letter: 'ח', name: 'Хет', value: 8, from: 3, to: 5, arcanum: 7 },
  { letter: 'ט', name: 'Тет', value: 9, from: 4, to: 5, arcanum: 8 },
  { letter: 'י', name: 'Йуд', value: 10, from: 4, to: 6, arcanum: 9 },
  { letter: 'כ', name: 'Каф', value: 20, from: 4, to: 7, arcanum: 10 },
  { letter: 'ל', name: 'Ламед', value: 30, from: 5, to: 6, arcanum: 11 },
  { letter: 'מ', name: 'Мем', value: 40, from: 5, to: 8, arcanum: 12 },
  { letter: 'נ', name: 'Нун', value: 50, from: 6, to: 7, arcanum: 13 },
  { letter: 'ס', name: 'Самех', value: 60, from: 6, to: 9, arcanum: 14 },
  { letter: 'ע', name: 'Айин', value: 70, from: 6, to: 8, arcanum: 15 },
  { letter: 'פ', name: 'Пе', value: 80, from: 7, to: 8, arcanum: 16 },
  { letter: 'צ', name: 'Цади', value: 90, from: 7, to: 9, arcanum: 17 },
  { letter: 'ק', name: 'Куф', value: 100, from: 7, to: 10, arcanum: 18 },
  { letter: 'ר', name: 'Рейш', value: 200, from: 8, to: 9, arcanum: 19 },
  { letter: 'ש', name: 'Шин', value: 300, from: 8, to: 10, arcanum: 20 },
  { letter: 'ת', name: 'Тав', value: 400, from: 9, to: 10, arcanum: 21 },
];

/** Условная транслитерация кириллицы в иврит для гематрии */
export const TRANSLIT: Record<string, string> = {
  а: 'א', б: 'ב', в: 'ו', г: 'ג', д: 'ד', е: 'ה', ё: 'יו', ж: 'ז', з: 'ז', и: 'י', й: 'י',
  к: 'כ', л: 'ל', м: 'מ', н: 'נ', о: 'ע', п: 'פ', р: 'ר', с: 'ס', т: 'ת', у: 'ו', ф: 'פ',
  х: 'ח', ц: 'צ', ч: 'צ', ш: 'ש', щ: 'ש', ъ: '', ы: 'י', ь: '', э: 'א', ю: 'יו', я: 'יא',
  a: 'א', b: 'ב', c: 'כ', d: 'ד', e: 'ה', f: 'פ', g: 'ג', h: 'ה', i: 'י', j: 'י', k: 'כ',
  l: 'ל', m: 'מ', n: 'נ', o: 'ע', p: 'פ', q: 'ק', r: 'ר', s: 'ס', t: 'ת', u: 'ו', v: 'ו',
  w: 'ו', x: 'כס', y: 'י', z: 'ז',
};
