/** Проверка входящих данных. Всё, что не прошло, — 400 с понятным текстом. */

export class BadRequest extends Error {}

export interface ChartContext {
  name: string;
  gender: 'm' | 'f';
  timeKnown: boolean;
  systems: { title: string; facts: string[] }[];
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface PalmImage {
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp';
  data: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Убираем управляющие символы, обрезаем по длине */
export function cleanText(v: unknown, max: number, field: string, required = true): string {
  if (v == null || v === '') {
    if (required) throw new BadRequest(`Не заполнено поле «${field}».`);
    return '';
  }
  if (typeof v !== 'string') throw new BadRequest(`Поле «${field}» должно быть текстом.`);
  // eslint-disable-next-line no-control-regex
  const s = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !s) throw new BadRequest(`Не заполнено поле «${field}».`);
  if (s.length > max) throw new BadRequest(`Поле «${field}» слишком длинное (больше ${max} символов).`);
  return s;
}

export function parseContext(v: unknown): ChartContext {
  if (!isObj(v)) throw new BadRequest('Нет данных карты (context).');
  const name = cleanText(v.name, 40, 'имя');
  const gender = v.gender === 'm' ? 'm' : 'f';
  const timeKnown = v.timeKnown === true;
  if (!Array.isArray(v.systems) || v.systems.length === 0) throw new BadRequest('В карте нет ни одной системы.');
  if (v.systems.length > 24) throw new BadRequest('Слишком много систем в карте.');
  const systems = v.systems.map((s, i) => {
    if (!isObj(s)) throw new BadRequest(`Система №${i + 1} записана неверно.`);
    const title = cleanText(s.title, 60, 'название системы');
    if (!Array.isArray(s.facts)) throw new BadRequest(`У системы «${title}» нет списка фактов.`);
    if (s.facts.length > 40) throw new BadRequest(`У системы «${title}» слишком много фактов.`);
    const facts = s.facts.map((f) => cleanText(f, 600, 'факт карты')).filter(Boolean);
    return { title, facts };
  });
  return { name, gender, timeKnown, systems };
}

export function parseChat(v: unknown): ChatTurn[] {
  if (!Array.isArray(v) || v.length === 0) throw new BadRequest('Пустой диалог.');
  // Последние 20 реплик достаточно: старое уже учтено в разговоре
  const turns = v.slice(-20).map((t) => {
    if (!isObj(t)) throw new BadRequest('Реплика диалога записана неверно.');
    const role = t.role === 'assistant' ? 'assistant' : 'user';
    return { role, content: cleanText(t.content, role === 'user' ? 1000 : 6000, 'реплика') } as ChatTurn;
  });
  while (turns.length && turns[0].role !== 'user') turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== 'user') throw new BadRequest('Диалог должен заканчиваться вопросом.');
  return turns;
}

export function parseFacts(v: unknown, field: string, maxItems = 40): string[] {
  if (!Array.isArray(v) || v.length === 0) throw new BadRequest(`Нет данных: ${field}.`);
  if (v.length > maxItems) throw new BadRequest(`Слишком много строк: ${field}.`);
  return v.map((f) => cleanText(f, 600, field));
}

const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
/** ~5 МБ двоичных данных на одно фото */
const MAX_B64 = 7_000_000;

export function parseImage(v: unknown, label: string): PalmImage {
  if (!isObj(v)) throw new BadRequest(`Нет фото: ${label}.`);
  const mediaType = v.mediaType;
  if (mediaType !== 'image/jpeg' && mediaType !== 'image/png' && mediaType !== 'image/webp') {
    throw new BadRequest(`Фото «${label}» должно быть в формате JPEG, PNG или WebP.`);
  }
  let data = typeof v.data === 'string' ? v.data : '';
  const comma = data.indexOf(',');
  if (data.startsWith('data:') && comma > 0) data = data.slice(comma + 1);
  data = data.replace(/\s+/g, '');
  if (data.length < 1000) throw new BadRequest(`Фото «${label}» пустое или повреждено.`);
  if (data.length > MAX_B64) throw new BadRequest(`Фото «${label}» слишком большое — уменьшите его до 5 МБ.`);
  if (!B64.test(data)) throw new BadRequest(`Фото «${label}» повреждено.`);
  return { mediaType, data };
}

export interface Section {
  title: string;
  facts: string[];
}
export interface PairContext {
  names: [string, string];
  relation: string;
  sections: Section[];
}
export interface HomeContext {
  kind: string;
  residents: string[];
  sections: Section[];
}

function parseSections(v: unknown, what: string): Section[] {
  if (!Array.isArray(v) || v.length === 0) throw new BadRequest(`Нет данных расчёта: ${what}.`);
  if (v.length > 30) throw new BadRequest(`Слишком много разделов: ${what}.`);
  return v.map((s, i) => {
    if (!isObj(s)) throw new BadRequest(`Раздел №${i + 1} записан неверно.`);
    const title = cleanText(s.title, 80, 'название раздела');
    if (!Array.isArray(s.facts)) throw new BadRequest(`В разделе «${title}» нет списка фактов.`);
    if (s.facts.length > 40) throw new BadRequest(`В разделе «${title}» слишком много фактов.`);
    return { title, facts: s.facts.map((f) => cleanText(f, 600, 'факт')).filter(Boolean) };
  });
}

export function parsePairContext(v: unknown): PairContext {
  if (!isObj(v)) throw new BadRequest('Нет данных пары (context).');
  if (!Array.isArray(v.names) || v.names.length !== 2) throw new BadRequest('Нужны два имени.');
  const names = [cleanText(v.names[0], 44, 'имя'), cleanText(v.names[1], 44, 'имя')] as [string, string];
  const relation = cleanText(v.relation, 40, 'тип отношений');
  return { names, relation, sections: parseSections(v.sections, 'совместимость') };
}

export function parseHomeContext(v: unknown): HomeContext {
  if (!isObj(v)) throw new BadRequest('Нет данных помещения (context).');
  const kind = cleanText(v.kind, 40, 'тип помещения');
  const residents = Array.isArray(v.residents) ? v.residents.slice(0, 12).map((r) => cleanText(r, 40, 'имя жильца')) : [];
  return { kind, residents, sections: parseSections(v.sections, 'фэн-шуй') };
}
