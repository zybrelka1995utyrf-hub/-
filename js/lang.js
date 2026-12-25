// Русская фонетика: слоги, ударения, рифмы. Работает без интернета.
const V = 'аеёиоуыэюяaeiouy';
const isV = c => V.includes(c);
const WEAK = new Set(('в во на не ни и а но да же ж бы б ли ль по за до из изо от ото об обо о у к ко с со под над про при без для ' +
  'что чтоб как то я ты мы вы он мой твой мне нас вас их им так уж вот где кто чем тем или его её меня тебя это').split(' '));

export const dict = { stress: new Map(), words: [], ready: false };

export function loadDict(text) {
  dict.stress.clear(); dict.words = [];
  const folded = [];
  for (const row of text.split('\n')) {
    const m = /^([а-яё]+)(\d*)$/.exec(row.trim());
    if (!m) continue;
    const marks = m[2] ? [...m[2]].map(Number) : [1];
    dict.stress.set(m[1], marks);
    dict.words.push(m[1]);
    if (m[1].includes('ё')) folded.push([m[1].replace(/ё/g, 'е'), marks]);
  }
  for (const [w, marks] of folded) if (!dict.stress.has(w)) dict.stress.set(w, marks);
  dict.ready = true;
}

const vowelCount = w => { let n = 0; for (const c of w) if (isV(c)) n++; return n; };

/** Номер ударной гласной (с 1), уверенность и список допустимых вариантов. */
export function stressOf(word, overrides = {}) {
  const w = word.toLowerCase();
  const n = vowelCount(w);
  if (!n) return { n: 0, sure: true, alts: [] };
  if (overrides[w] >= 1 && overrides[w] <= n) return { n: overrides[w], sure: true, alts: [overrides[w]] };
  if (n === 1) return { n: 1, sure: true, alts: [1] };
  const yo = w.indexOf('ё');
  if (yo >= 0) { const k = vowelCount(w.slice(0, yo + 1)); return { n: k, sure: true, alts: [k] }; }
  const known = dict.stress.get(w);
  if (known) return { n: known[0], sure: known.length === 1, alts: known };
  const guess = isV(w.at(-1)) ? n - 1 : n;
  return { n: guess, sure: false, alts: Array.from({ length: n }, (_, i) => i + 1) };
}

function splitWord(word) {
  const w = word.toLowerCase(), pos = [];
  for (let i = 0; i < w.length; i++) if (isV(w[i])) pos.push(i);
  if (!pos.length) return [];
  const cuts = [0];
  for (let k = 0; k + 1 < pos.length; k++) {
    const a = pos[k] + 1, b = pos[k + 1];
    let cut = a;
    if (b - a >= 2) {
      const c = w[a];
      if ('йрлмн'.includes(c)) cut = a + 1;
      else if (b - a >= 3) cut = a + 1;
      if ('ьъ'.includes(w[cut])) cut++;
    }
    cuts.push(Math.min(cut, b));
  }
  return cuts.map((c, i) => word.slice(c, cuts[i + 1] ?? word.length));
}

/** Строка → слоги с ударениями. Слова без гласных («в», «к») прилипают к соседнему слогу. */
export function syllables(line, overrides = {}) {
  const out = [];
  let prefix = '', wi = -1;
  for (const m of line.matchAll(/[а-яёa-z]+|[^а-яёa-z]+/gi)) {
    const tok = m[0];
    if (!/[а-яёa-z]/i.test(tok)) {
      const t = tok.replace(/\s+/g, ' ');
      if (prefix) prefix += t;
      else if (out.length) out.at(-1).tail += t; else prefix = t.trimStart();
      continue;
    }
    const parts = splitWord(tok);
    if (!parts.length) { prefix += tok; continue; }
    wi++;
    const low = tok.toLowerCase(), st = stressOf(low, overrides);
    const weak = WEAK.has(low);
    parts.forEach((p, i) => out.push({
      text: (i ? '' : prefix) + p, tail: '', word: low, wi, i: i + 1, first: !i,
      stressed: i + 1 === st.n && !(weak && parts.length === 1), weak, sure: st.sure,
    }));
    prefix = '';
  }
  if (prefix && out.length) out.at(-1).tail += prefix;
  // Конец строки всегда звучит под ударением, даже если это служебное слово
  if (out.length) {
    const last = out.filter(s => s.wi === wi);
    if (!last.some(s => s.stressed)) last[0].stressed = true;
  }
  return out;
}

export const countSyl = line => { let n = 0; for (const c of line.toLowerCase()) if (isV(c)) n++; return n; };

const PAIR = { б: 'п', в: 'ф', г: 'к', д: 'т', ж: 'ш', з: 'с' };
const CLASS = {};
['пбткдг', 'фвсзшжхщчц', 'мн', 'лр', 'й'].forEach((g, i) => { for (const c of g) CLASS[c] = i; });
const SV = { а: 'a', я: 'a', о: 'o', ё: 'o', у: 'u', ю: 'u', е: 'e', э: 'e', и: 'i', ы: 'i', a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', y: 'i' };
const UV = { ...SV, о: 'a', o: 'a', е: 'i', э: 'i', e: 'i', ё: 'o' };

/** Фонетический хвост: опорный согласный, ударная гласная, далее группы согласных и гласных. */
export function tailOf(word, n) {
  let w = word.toLowerCase(), at = -1, k = 0;
  for (let i = 0; i < w.length; i++) if (isV(w[i]) && ++k === n) { at = i; break; }
  if (at < 0) return null;
  let on = '';
  for (let i = at - 1; i >= 0 && !on && !isV(w[i]); i--) if (!'ьъ'.includes(w[i])) on = w[i];
  if (at > 0 && !on && 'яюёе'.includes(w[at])) on = 'й';
  let rest = w.slice(at + 1).replace(/ть?ся$/, 'ца').replace(/^го$/, 'во').replace(/([ео])го$/, '$1во')
    .replace(/стн/g, 'сн').replace(/здн/g, 'зн').replace(/[ьъ]/g, '');
  const cons = [''], vows = [];
  for (const c of rest) { if (isV(c)) { vows.push(UV[c]); cons.push(''); } else cons[cons.length - 1] += c; }
  const dev = g => { // оглушение на конце и перед глухими
    const a = [...g]; let voiceless = true;
    for (let i = a.length - 1; i >= 0; i--) { if (voiceless && PAIR[a[i]]) a[i] = PAIR[a[i]]; voiceless = 'пфктшсхцчщ'.includes(a[i]); }
    return a.join('');
  };
  cons[cons.length - 1] = dev(cons.at(-1));
  return { on, v: SV[w[at]], cons, vows, word: w };
}

const conSim = (a, b) => a === b ? 1 : PAIR[a] === b || PAIR[b] === a ? .85 : CLASS[a] === CLASS[b] ? .55 : .15;
function groupSim(a, b) {
  if (a === b) return 1;
  a = a.replace(/(.)\1/g, '$1'); b = b.replace(/(.)\1/g, '$1');
  if (!a || !b) return a === 'й' || b === 'й' ? .7 : .25;
  const L = Math.max(a.length, b.length), S = a.length < b.length ? a : b, T = S === a ? b : a;
  let best = 0;
  for (let o = 0; o + S.length <= T.length; o++) { let s = 0; for (let i = 0; i < S.length; i++) s += conSim(S[i], T[i + o]); best = Math.max(best, s); }
  return best / L;
}
export function tailScore(a, b) {
  if (!a || !b || a.v !== b.v || a.vows.length !== b.vows.length) return 0;
  if (!a.vows.length && !a.cons[0] && !b.cons[0]) // «луна — она»: без опорного согласного рифма слабая
    return a.on === b.on ? 1 : .3 + .35 * conSim(a.on, b.on);
  let s = 0, w = 0;
  a.cons.forEach((g, i) => { const k = i ? .8 : 1; s += k * groupSim(g, b.cons[i]); w += k; });
  a.vows.forEach((v, i) => { s += v === b.vows[i] ? .8 : .3; w += .8; });
  return s / w;
}

function lineTails(line, overrides) {
  const syl = syllables(line, overrides);
  if (!syl.length) return null;
  const wi = syl.at(-1).wi, last = syl.at(-1).word;
  const prev = syl.filter(s => s.wi === wi - 1);
  const tails = stressOf(last, overrides).alts.map(n => tailOf(last, n));
  // составная рифма: «где ты — ракеты»
  if (prev.length && WEAK.has(last)) {
    const pw = prev[0].word, st = stressOf(pw, overrides);
    tails.push(...st.alts.map(n => tailOf(pw + last, n)));
  }
  return { last, tails };
}

/** Качество рифмы двух строк: 0…1; same — повтор одного и того же слова. */
export function rhyme(a, b, overrides = {}) {
  const x = lineTails(a, overrides), y = lineTails(b, overrides);
  if (!x || !y) return { score: 0, same: false };
  if (x.last === y.last) return { score: 0, same: true };
  let best = 0;
  for (const t of x.tails) for (const u of y.tails) best = Math.max(best, tailScore(t, u));
  return { score: best, same: false };
}

/** Подбор рифм к последнему слову по словарю, частые слова выше. */
export function findRhymes(line, { overrides = {}, clean = false, limit = 36 } = {}) {
  const x = lineTails(line, overrides);
  if (!x || !dict.ready) return [];
  const t = tailOf(x.last, stressOf(x.last, overrides).n), res = [];
  dict.words.forEach((w, i) => {
    if (w.length < 3 || w === x.last) return;
    const marks = dict.stress.get(w);
    if (vowelCount(w) - marks[0] !== t.vows.length) return;
    const s = tailScore(t, tailOf(w, marks[0]));
    if (s < .72 || (clean && isProfane(w))) return;
    res.push({ w, s, r: s * 9 - Math.log2(i + 50) * .55 });
  });
  res.sort((a, b) => b.r - a.r);
  const stems = new Map(), out = [];
  for (const o of res) { // не больше двух форм одного корня
    const k = o.w.slice(0, Math.max(3, o.w.length - 3)), c = stems.get(k) || 0;
    if (c >= 2) continue;
    stems.set(k, c + 1); out.push(o);
    if (out.length >= limit) break;
  }
  return out;
}

const MAT = /(^|[^а-яё])((на|по|о|а|до|за|ни|не|от|при|рас|вы|у)?ху[йеёяи](?!т)[а-яё]*|[а-яё]*(пизд|бляд|блят)[а-яё]*|бля|(вы|за|на|у|от|до|по|при|про|съ|разъ|объ|подъ|въ|из|недо)?[её]б(а|у|л|н|и|ё|е|ы|ок|ец|к)[а-яё]*|мудак[а-яё]*|мудил[а-яё]*|сук[аиуе]|суч(к|ар)[а-яё]*|залуп[а-яё]*|г[ао]ндон[а-яё]*)(?![а-яё])/i;
export const isProfane = s => MAT.test(s);
