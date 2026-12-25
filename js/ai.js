// Бесплатные ИИ-сервисы и работа над текстом: черновик → проверка → правка слабых строк.
import { countSyl, rhyme, isProfane } from './lang.js';
import { syllableRange } from './flow.js';

export const PROVIDERS = {
  gemini: { name: 'Google Gemini', url: 'https://aistudio.google.com/apikey', base: 'https://generativelanguage.googleapis.com/v1beta',
    steps: ['Открой страницу и войди в аккаунт Google.', 'Нажми «Create API key» и скопируй ключ.', 'Вставь его ниже.'], note: 'Работает не во всех странах. На бесплатном тарифе Google может использовать запросы для улучшения своих продуктов.' },
  groq: { name: 'Groq', url: 'https://console.groq.com/keys', base: 'https://api.groq.com/openai/v1',
    steps: ['Открой страницу и зарегистрируйся.', 'Нажми «Create API Key» и скопируй ключ.', 'Вставь его ниже.'], note: 'Отвечает быстро, но бесплатный лимит в минуту небольшой.' },
  openrouter: { name: 'OpenRouter', url: 'https://openrouter.ai/settings/keys', base: 'https://openrouter.ai/api/v1',
    steps: ['Открой страницу и зарегистрируйся.', 'Создай ключ и скопируй его.', 'Вставь его ниже.'], note: 'Показываются только бесплатные модели. На один текст уходит до трёх запросов из дневного лимита.' },
  custom: { name: 'Другой сервис', url: '', base: '', steps: ['Подойдёт любой сервис с API, совместимым с OpenAI, если он разрешает запросы из браузера.'], note: '' },
};

export class AiError extends Error {}
const fail = m => { throw new AiError(m); };

async function call(url, init, signal) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort('timeout'), 120000);
  const stop = () => ctl.abort('user'); signal?.addEventListener('abort', stop);
  if (signal?.aborted) stop();
  let res, text;
  try { res = await fetch(url, { ...init, signal: ctl.signal }); text = await res.text(); }
  catch {
    if (signal?.aborted) fail('Остановлено.');
    if (ctl.signal.aborted) fail('Сервис не ответил за две минуты. Попробуй ещё раз или выбери модель полегче.');
    fail(navigator.onLine === false ? 'Нет интернета. Писать новый текст можно только онлайн.' : 'Не получилось связаться с сервисом. Возможно, он недоступен в твоей стране или сети. Попробуй другой сервис в настройках.');
  } finally { clearTimeout(t); signal?.removeEventListener('abort', stop); }
  let data = null; try { data = JSON.parse(text); } catch { /* не JSON */ }
  if (!res.ok) {
    const msg = data?.error?.message || data?.[0]?.error?.message || data?.message || '';
    if (/location|country|region/i.test(msg)) fail('Этот сервис не работает в твоей стране. Выбери другой в настройках.');
    if (res.status === 401 || /api key/i.test(msg)) fail('Сервис не принял ключ. Проверь его в настройках.');
    if (res.status === 429) fail('Бесплатный лимит исчерпан. Подожди минуту, а если не поможет, выбери другую модель или сервис.');
    if (res.status === 403) fail('Сервис отказал в доступе. Он может быть недоступен в твоей стране, или у ключа нет прав.');
    if (res.status === 404) fail('Эта модель больше не доступна. Выбери другую в настройках.');
    if (res.status === 413) fail('Запрос слишком большой для этой модели. Выбери другую в настройках.');
    if (res.status >= 500) fail('Сервис сейчас перегружен. Попробуй через минуту или выбери другую модель.');
    fail(`Сервис вернул ошибку ${res.status}. ${msg.slice(0, 160)}`);
  }
  return data;
}

const baseOf = c => (c.provider === 'custom' ? c.base : PROVIDERS[c.provider].base).replace(/\/+$/, '');

const RANK = [[/gemini-flash-latest/, 100], [/gemini-[3-9][\d.]*-flash(?!.*(lite|image|tts|live))/, 95], [/gemini.*flash(?!.*(lite|image|tts|live))/, 85],
  [/qwen.*(max|235b|plus|397b)/, 88], [/deepseek.*(v|chat)/, 87], [/kimi/, 86], [/glm/, 82], [/llama.*(70b|maverick|405b)/, 78], [/gpt-oss-120b/, 76], [/gemma.*(27b|31b)/, 74], [/qwen/, 70], [/mistral|nemotron/, 60], [/flash-lite/, 58], [/gemini/, 40]];
const rank = id => { for (const [r, s] of RANK) if (r.test(id)) return s; return 10; };
const NOTEXT = /embed|whisper|tts|image|guard|audio|live|veo|imagen|aqa|orpheus|robotics|computer|lyria|vision-only|moderation|safeguard|coder|research/i;

export async function listModels(c, signal) {
  let ids;
  if (c.provider === 'gemini') {
    const d = await call(`${baseOf(c)}/models?pageSize=200`, { headers: { 'x-goog-api-key': c.key } }, signal);
    ids = (d?.models || []).filter(m => m.supportedGenerationMethods?.includes('generateContent')).map(m => m.name.replace('models/', ''));
  } else {
    if (!baseOf(c)) fail('Укажи адрес сервиса.');
    // OpenRouter отдаёт список моделей без ключа, поэтому сам ключ проверяем отдельно
    if (c.provider === 'openrouter') await call(`${baseOf(c)}/key`, { headers: { Authorization: `Bearer ${c.key}` } }, signal);
    const d = await call(`${baseOf(c)}/models`, { headers: c.key ? { Authorization: `Bearer ${c.key}` } : {} }, signal);
    ids = (d?.data || []).map(m => m.id);
    if (c.provider === 'openrouter') ids = ids.filter(i => i.endsWith(':free') || i === 'openrouter/free');
  }
  ids = ids.filter(i => !NOTEXT.test(i)).sort((a, b) => rank(b) - rank(a) || a.localeCompare(b));
  if (!ids.length) fail('Сервис не показал ни одной подходящей модели.');
  return ids;
}

async function chat(c, system, user, { temperature = .95, signal } = {}) {
  if (!c.model || (!c.key && c.provider !== 'custom')) fail('Сначала подключи ИИ-сервис в настройках.');
  let text;
  if (c.provider === 'gemini') {
    const d = await call(`${baseOf(c)}/models/${encodeURIComponent(c.model)}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { temperature, responseMimeType: 'application/json' } }),
    }, signal);
    if (d?.promptFeedback?.blockReason) fail('Модель отказалась писать на эту тему. Смягчи тему или уровень мата.');
    text = (d?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    if (!text) fail('Модель не вернула текст. Смягчи тему или попробуй ещё раз.');
  } else {
    const d = await call(`${baseOf(c)}/chat/completions`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(c.key && { Authorization: `Bearer ${c.key}` }) },
      body: JSON.stringify({ model: c.model, temperature: Math.min(temperature, 1), messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
    }, signal);
    text = d?.choices?.[0]?.message?.content || '';
    if (!text) fail('Модель не вернула текст. Попробуй ещё раз или выбери другую.');
  }
  return parseJson(text);
}

/** Достаёт JSON из ответа, даже если вокруг есть рассуждения или ```. */
export function parseJson(text) {
  const t = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  for (let i = t.indexOf('{'); i >= 0; i = t.indexOf('{', i + 1)) {
    let depth = 0, str = false;
    for (let j = i; j < t.length; j++) {
      const ch = t[j];
      if (str) { if (ch === '\\') j++; else if (ch === '"') str = false; continue; }
      if (ch === '"') str = true; else if (ch === '{') depth++;
      else if (ch === '}' && !--depth) { try { return JSON.parse(t.slice(i, j + 1).replace(/,\s*([}\]])/g, '$1')); } catch { break; } }
    }
  }
  throw new AiError('Модель ответила не по форме. Попробуй ещё раз или выбери другую.');
}

const STYLE = {
  boombap: 'Бум-бэп, лирика. Рассказ от первого лица через конкретные сцены: предметы, места, звуки, время суток. Плотные рифмы, внутренние созвучия внутри строки, двойные смыслы, панчлайн в конце каждого четверостишия.',
  drill: 'Дрилл, жёсткий. Короткие рубленые фразы, холодная уверенная подача, напряжение, повторы звуков внутри строки. Угроза и сила через детали и недосказанность, без инструкций и без призывов к реальному насилию.',
};
export const MOODS = { dark: 'мрачное', sad: 'грустное', calm: 'спокойное', hype: 'боевое' };
const MAT = { clean: 'Мат и грубая брань запрещены.', some: 'Мат допустим изредка, один-два раза на куплет, только ради силы строки.', free: 'Мат разрешён без ограничений, но не вместо смысла.' };

function system(p) {
  return `Ты опытный русскоязычный рэп-автор и редактор. Пишешь оригинальные тексты, не копируешь чужие строки.
Стиль: ${STYLE[p.style]}
${MAT[p.profanity]}
Правила:
— Одна строка = один такт. Последний ударный слог строки попадает на четвёртую долю.
— Рифмуются соседние строки: 1 со 2, 3 с 4. Рифма точная по звуку: совпадает ударная гласная и всё после неё. Нельзя рифмовать слово с самим собой, избегай глагольных рифм и рифм на одинаковых окончаниях.
— Живой разговорный язык, правильные падежи и ударения. Каждая строка понятна и связана с соседними.
— Без штампов: «улицы научили», «мечты сбываются», «огонь в груди», «путь к успеху», «этот мир жесток».
— Числа пиши словами. Без пояснений и ремарок в строках.
Отвечай только JSON.`;
}
const brief = p => `Тема: ${p.theme}
Настроение: ${MOODS[p.mood]}
${p.facts?.trim() ? `Факты об авторе. Вплети их как детали, ничего не выдумывай об авторе сверх них:\n${p.facts.trim()}` : 'Фактов об авторе нет: не придумывай ему имя и город.'}`;
const range = p => syllableRange(p.bpm, p.style);

/** Оценка пар строк: что именно не так. Чем больше penalty, тем хуже. */
export function reviewPair(a, b, p) {
  const { min, max } = range(p), bad = []; let penalty = 0;
  [a, b].forEach((t, i) => {
    if (t == null) return;
    const n = countSyl(t);
    if (n < min - 1 || n > max) { bad.push(`строка ${i + 1}: ${n} слогов, нужно ${min}–${max}`); penalty += .4 + Math.abs(n - (n > max ? max : min)) * .15; }
    if (p.profanity === 'clean' && isProfane(t)) { bad.push(`строка ${i + 1}: мат запрещён`); penalty += 1.5; }
  });
  if (a != null && b != null) {
    const r = rhyme(a, b, p.stress);
    if (r.same) { bad.push('в конце обеих строк одно и то же слово'); penalty += 1; }
    else if (r.score < .55) { bad.push('концы строк не рифмуются'); penalty += 1 - r.score; }
  }
  return { bad, penalty };
}

const cleanLine = s => String(s ?? '').replace(/[\u0300\u0301]/g, '').replace(/^\s*(\d+[.)]|[-–—•])\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 160);

async function repair(c, p, secs, on, signal) {
  for (let round = 0; round < 2; round++) {
    const weak = [];
    secs.forEach((s, si) => { for (let i = 0; i < s.lines.length; i += 2) { const r = reviewPair(s.lines[i], s.lines[i + 1], p); if (r.bad.length) weak.push({ id: weak.length + 1, si, i, ...r }); } });
    if (!weak.length) return;
    on?.(`Переписываю слабые места: ${weak.length}`);
    const { min, max } = range(p);
    let d;
    try {
      d = await chat(c, system(p), `${brief(p)}

Вот текст:
${secs.map(s => `[${s.type === 'hook' ? 'Припев' : 'Куплет'}]\n${s.lines.join('\n')}`).join('\n\n')}

Перепиши только эти пары строк. Сохрани смысл и связь с соседними, исправь указанное. В каждой строке ${min}–${max} слогов. Сначала подбери пару слов с точной рифмой, потом строй под неё строки.
${weak.map(w => `#${w.id}: «${secs[w.si].lines[w.i]}» / «${secs[w.si].lines[w.i + 1] ?? ''}» — ${w.bad.join('; ')}`).join('\n')}

Формат: {"fixes":[{"id":1,"rhyme":["слово","слово"],"lines":["...","..."]}]}`, { temperature: .8, signal });
    } catch (e) { if (signal?.aborted) throw e; return 'Черновик готов, но доработать слабые строки не вышло: ' + e.message; }
    for (const f of Array.isArray(d.fixes) ? d.fixes : []) {
      const w = weak.find(x => x.id === Number(f.id)); if (!w || !Array.isArray(f.lines)) continue;
      const s = secs[w.si], locked = s.locked || [];
      const nl = [0, 1].map(k => locked[w.i + k] || s.lines[w.i + k] == null ? s.lines[w.i + k] : cleanLine(f.lines[k]) || s.lines[w.i + k]);
      if (reviewPair(nl[0], nl[1], p).penalty < w.penalty) nl.forEach((t, k) => { if (t != null) s.lines[w.i + k] = t; });
    }
  }
}

/** shape: [{type, bars}] — повторный припев не заказываем, а копируем. */
export async function writeSong(c, p, shape, on, signal) {
  const { min, mid, max } = range(p), order = []; let hook = false;
  for (const s of shape) { if (s.type === 'hook' && hook) continue; order.push(s); if (s.type === 'hook') hook = true; }
  on?.('Пишу черновик');
  const d = await chat(c, system(p), `${brief(p)}

Напиши текст трека. Темп ${Math.round(p.bpm)} BPM. В каждой строке ${min}–${max} слогов, лучше всего около ${mid}.
Части по порядку:
${order.map((s, i) => `${i + 1}. ${s.type === 'hook' ? `Припев, ровно ${s.bars} строк. Простой, цепкий, с повторяющимся образом` : `Куплет, ровно ${s.bars} строк`}`).join('\n')}
Второй куплет развивает историю, а не пересказывает первый.

Порядок работы: выбери один неожиданный угол на тему, для каждой части подбери пары рифмующихся слов, затем напиши строки, которые этими словами заканчиваются.
Формат: {"title":"название","angle":"угол одной фразой","sections":[{"type":"verse или hook","rhymes":[["слово","слово"]],"lines":["..."]}]}`, { signal });
  const got = Array.isArray(d.sections) ? d.sections.filter(s => Array.isArray(s?.lines) && s.lines.length) : [];
  if (!got.length) fail('Модель ответила не по форме. Попробуй ещё раз или выбери другую.');
  const secs = order.map((s, i) => { const g = got[i]; return { type: s.type, lines: (g?.lines || []).map(cleanLine).filter(Boolean).slice(0, s.bars) }; }).filter(s => s.lines.length);
  const warn = await repair(c, p, secs, on, signal);
  const hk = secs.find(s => s.type === 'hook'), rest = [...secs], out = [];
  for (const s of shape) {
    if (rest[0]?.type === s.type) out.push(rest.shift());
    else if (s.type === 'hook' && hk) out.push({ type: 'hook', lines: [...hk.lines] });
  }
  return { title: cleanLine(d.title).slice(0, 60), sections: out, warn };
}

/** Новая часть или переписывание существующей с сохранением закреплённых строк. */
export async function writeSection(c, p, type, bars, song, keep, on, signal) {
  const { min, max } = range(p);
  on?.(type === 'hook' ? 'Пишу припев' : 'Пишу куплет');
  const d = await chat(c, system(p), `${brief(p)}

Остальной текст трека:
${song || '(пока пусто)'}

Напиши ${type === 'hook' ? 'припев' : 'куплет'}: ровно ${bars} строк, в каждой ${min}–${max} слогов. Не повторяй образы и рифмы остального текста.
${keep.some(Boolean) ? `Эти строки оставь дословно на своих местах и зарифмуй с ними соседние:\n${keep.map((t, i) => t ? `${i + 1}: ${t}` : '').filter(Boolean).join('\n')}` : ''}
Формат: {"rhymes":[["слово","слово"]],"lines":["..."]}`, { signal });
  if (!Array.isArray(d.lines) || !d.lines.length) fail('Модель ответила не по форме. Попробуй ещё раз или выбери другую.');
  const lines = Array.from({ length: bars }, (_, i) => keep[i] || cleanLine(d.lines[i])).filter(Boolean);
  const sec = { type, lines, locked: keep.map(Boolean) };
  const warn = await repair(c, p, [sec], on, signal);
  return { lines: sec.lines, warn };
}

export async function variants(c, p, lines, idx, wish, signal) {
  const { min, max } = range(p), mate = lines[idx % 2 ? idx - 1 : idx + 1];
  const d = await chat(c, system(p), `${brief(p)}

Фрагмент:
${lines.map((l, i) => (i === idx ? '>>> ' : '') + l).slice(Math.max(0, idx - 4), idx + 5).join('\n')}

Предложи 6 разных замен для строки, отмеченной >>>. В каждой ${min}–${max} слогов.
${mate ? `Конец строки должен точно рифмоваться с концом строки «${mate}», но не повторять её последнее слово.` : ''}
${wish ? `Пожелание автора: ${wish}` : ''}
Формат: {"variants":["..."]}`, { signal });
  const cur = lines[idx];
  const out = [...new Set((Array.isArray(d.variants) ? d.variants : []).map(cleanLine))].filter(t => t && t !== cur)
    .map(text => ({ text, n: countSyl(text), pen: reviewPair(text, mate ?? null, p).penalty })).sort((a, b) => a.pen - b.pen).slice(0, 5);
  if (!out.length) fail('Модель не предложила вариантов. Попробуй ещё раз.');
  return out;
}
