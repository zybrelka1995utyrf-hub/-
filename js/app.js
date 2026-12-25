import { loadDict, dict, syllables, countSyl, rhyme, findRhymes, isProfane } from './lang.js';
import { placeLine, syllableRange, timeline } from './flow.js';
import { PROVIDERS, MOODS, listModels, writeSong, writeSection, variants } from './ai.js';
import { saveTrack, allTracks, saveAudio, getAudio, dropTrack, settings, saveSettings, conn } from './store.js';
import { toWav } from './beat.js';
import { player } from './player.js';

const $ = s => document.querySelector(s), view = $('#view'), stage = $('#stage'), sheet = $('#sheet');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const plural = (n, a, b, c) => { const d = n % 100, e = n % 10; return `${n} ${d > 10 && d < 20 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c}`; };
const STYLES = { boombap: 'Бум-бэп', drill: 'Дрилл' };
const NAMES = { verse: 'Куплет', hook: 'Припев' };

let T, tab = 'beat', mode = 'lines', busy = null, open = null, grid = false;

const fresh = () => ({
  id: uid(), title: 'Новый трек', updated: Date.now(), theme: '', mood: 'dark', style: 'boombap', profanity: 'clean', facts: settings.facts, stress: {}, sections: [],
  beat: { kind: 'gen', bpm: 90, offset: 0, intro: 4, seed: 1 + Math.floor(Math.random() * 9999), name: '', duration: 0, loop: false },
});
let saveT;
const persist = async () => { clearTimeout(saveT); saveT = null; T.updated = Date.now(); settings.last = T.id; saveSettings(); try { await saveTrack(T); } catch { toast('Не удалось сохранить трек: на телефоне мало места.'); } };
const save = () => { clearTimeout(saveT); saveT = setTimeout(persist, 400); };
addEventListener('visibilitychange', () => { if (document.hidden && saveT) persist(); });

function toast(text, act, fn) {
  const box = $('#toast'); box.innerHTML = `<div><span>${esc(text)}</span>${act ? `<button>${esc(act)}</button>` : ''}</div>`;
  if (act) box.querySelector('button').onclick = () => { box.innerHTML = ''; fn(); };
  if (box.showPopover) { if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); } // поверх шторки
  clearTimeout(toast.t); toast.t = setTimeout(() => { box.innerHTML = ''; box.hidePopover?.(); }, act ? 9000 : 5500);
}

/* ---------- бит ---------- */
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), jobs = new Map(); let jid = 0;
worker.onmessage = ({ data }) => { const j = jobs.get(data.id); jobs.delete(data.id); data.err ? j[1](new Error(data.err)) : j[0](data.ok); };
const work = (op, args, tr = []) => new Promise((a, b) => { jobs.set(++jid, [a, b]); worker.postMessage({ id: jid, op, args }, tr); });

const barLen = () => 240 / T.beat.bpm;
const DEFAULT = [['verse', 16], ['hook', 8], ['verse', 16], ['hook', 8]];
function planOf() {
  const p = Array(T.beat.intro).fill('intro');
  if (T.sections.length) for (const s of T.sections) p.push(...Array(s.gap || 0).fill('verse'), ...Array(s.lines.length).fill(s.type));
  else for (const [k, n] of DEFAULT) p.push(...Array(n).fill(k));
  return [...p, 'outro', 'outro'];
}
/** Сколько тактов бита остаётся на текст. */
const room = () => T.beat.kind !== 'file' || T.beat.loop ? 48 : Math.max(0, Math.floor((T.beat.duration - T.beat.offset) / barLen() + .05) - T.beat.intro);
function shapeOf() {
  const n = room();
  const s = n >= 48 ? DEFAULT : n >= 40 ? DEFAULT.slice(0, 3) : n >= 24 ? DEFAULT.slice(0, 2) : [['verse', Math.max(4, Math.min(16, n - n % 4))]];
  return s.map(([type, bars]) => ({ type, bars }));
}
let bufKey = '';
async function loadBuffer() {
  const b = T.beat, id = T.id;
  const key = b.kind === 'file' ? `file:${id}:${b.name}:${b.duration}` : JSON.stringify([b.kind, T.style, b.bpm, T.mood, b.seed, planOf()]);
  if (key !== bufKey) {
    if (b.kind === 'file') {
      const blob = await getAudio(id); if (!blob) throw new Error('Файл бита не найден. Загрузи его ещё раз.');
      const buf = await player.ctx.decodeAudioData(await blob.arrayBuffer());
      if (T.id !== id) return false; player.buffer = buf;
    } else {
      const sr = 32000, o = await work('render', { sr, opts: { style: b.kind === 'click' ? 'click' : T.style, bpm: b.bpm, mood: T.mood, seed: b.seed, plan: planOf() } });
      if (T.id !== id) return false;
      const buf = player.ctx.createBuffer(2, o.left.length, sr); buf.copyToChannel(o.left, 0); buf.copyToChannel(o.right, 1); player.buffer = buf;
    }
    bufKey = key;
  }
  const bars = Math.floor((b.duration - b.offset) / barLen() + .05);
  player.loop = b.kind === 'file' && b.loop && bars > 0 ? { start: Math.max(0, b.offset), end: Math.min(b.duration, b.offset + bars * barLen()) } : null;
  player.click = b.kind === 'file' && grid ? { offset: b.offset, beat: barLen() / 4 } : null;
  return true;
}
let starting = false;
async function play(from) {
  if (starting) return; starting = true; player.ctx.resume(); $('#play').disabled = true;
  const slow = setTimeout(() => toast(T.beat.kind === 'file' ? 'Открываю бит…' : 'Собираю бит…'), 500);
  try { if (await loadBuffer()) player.play(from ?? player.at); } catch (e) { toast(e.message || 'Не получилось включить бит.'); }
  clearTimeout(slow); starting = false; $('#play').disabled = false; playUi(); frame();
  if (player.playing) guide();
}
/** Кнопка «играть» включает только бит, поэтому подсказываем следующий шаг. */
function guide() {
  if (tab === 'stage' || sheet.open || busy) return;
  if (T.sections.length) { if (tab === 'text') toast('Играет бит. Текст читаешь ты, слоги подсвечиваются в «Читке».', 'Открыть', () => go('stage')); return; }
  if (!T.theme.trim()) { if (tab !== 'beat') toast('Играет только бит. Чтобы появился текст, напиши тему.', 'К теме', () => go('theme')); return; }
  if (!conn().model) toast('Играет только бит. Чтобы программа написала текст, подключи ИИ.', 'Подключить', settingsSheet);
  else toast('Играет только бит. Текста пока нет.', 'Написать', () => { go('theme'); write(); });
}
const stop = (rewind = false) => { player.pause(); if (rewind) player.at = 0; playUi(); frame(true); };
/** Бит изменился: если он играл, продолжаем с того же места. */
let reT;
function beatChanged(live = true) { save(); if (!live) return stop(true); if (player.playing) { clearTimeout(reT); reT = setTimeout(() => { if (player.playing) play(player.time()); }, 250); } }
player.onEnd = () => { playUi(); frame(true); };
let wake = null;
async function playUi() {
  $('#play').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${player.playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4.5v15l13-7.5z'}"/></svg>`;
  $('#play').setAttribute('aria-label', player.playing ? 'Пауза' : 'Играть');
  try { if (player.playing && !wake) { wake = await navigator.wakeLock?.request('screen'); wake?.addEventListener('release', () => { wake = null; }); if (!player.playing) wake?.release(); } else if (!player.playing) await wake?.release(); } catch { /* экран может погаснуть, это не ошибка */ }
}

async function takeFile(f) {
  if (!f) return; const track = T; stop(true); toast('Слушаю бит…');
  let buf; try { buf = await player.ctx.decodeAudioData(await f.arrayBuffer()); } catch { return toast('Этот файл не открывается. Нужен MP3, WAV, M4A или OGG.'); }
  if (buf.duration < 5) return toast('Файл слишком короткий: нужно хотя бы 5 секунд.');
  try { await saveAudio(track.id, f); } catch { return toast('Не хватило места, чтобы сохранить бит.'); }
  if (T !== track) return;
  Object.assign(T.beat, { kind: 'file', name: f.name, duration: buf.duration, offset: 0, loop: buf.duration < 60 });
  bufKey = ''; await analyse(buf);
}
async function analyse(buf = player.buffer) {
  const mono = new Float32Array(buf.length), n = buf.numberOfChannels;
  for (let c = 0; c < n; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) mono[i] += d[i] / n; }
  const track = T, r = await work('detect', { mono, sr: buf.sampleRate, style: T.style }, [mono.buffer]).catch(() => null);
  if (T !== track) return;
  if (r) { T.beat.bpm = r.bpm; T.beat.offset = r.offset; toast(`Темп ${r.bpm} BPM. Включи щелчок и проверь, что он попадает в бит.`); grid = true; }
  else toast('Темп определить не вышло. Настучи его пальцем.');
  save(); render();
}

/* ---------- текст: оценка ---------- */
const aiParams = () => ({ theme: T.theme.trim(), mood: T.mood, facts: T.facts, style: T.style, profanity: T.profanity, bpm: T.beat.bpm, stress: T.stress });
const layout = l => { const syl = syllables(l.text, T.stress); return l.slots?.length === syl.length ? { syl, N: l.N, slots: l.slots, over: false } : { syl, ...placeLine(syl, T.style) }; };
function lineState(sec, i) {
  const l = sec.lines[i], m = sec.lines[i ^ 1], { min, max } = syllableRange(T.beat.bpm, T.style), n = countSyl(l.text);
  const r = m ? rhyme(l.text, m.text, T.stress) : null;
  return { n, count: n < min - 1 ? 'мало слогов' : n > max ? 'много слогов' : '', r, no: !!r && (r.same || r.score < .55), mat: T.profanity === 'clean' && isProfane(l.text) };
}
const lastWord = t => { const m = /^(.*?)([а-яёa-z-]+)([^а-яёa-z]*)$/i.exec(t); return m ? `${esc(m[1])}<u>${esc(m[2])}</u>${esc(m[3])}` : esc(t); };
const secName = s => { const same = T.sections.filter(x => x.type === s.type); return NAMES[s.type] + (s.type === 'verse' && same.length > 1 ? ' ' + (same.indexOf(s) + 1) : ''); };
const find = id => { for (const sec of T.sections) { const i = sec.lines.findIndex(l => l.id === id); if (i >= 0) return { sec, i, line: sec.lines[i] }; } return null; };
const songText = () => T.sections.map(s => `[${secName(s)}]\n${s.lines.map(l => l.text).join('\n')}`).join('\n\n');

/* ---------- экраны ---------- */
const seg = (key, opts, val) => `<div class="seg n${Object.keys(opts).length}">${Object.entries(opts).map(([k, v]) => `<button data-set="${key}" data-v="${k}" aria-pressed="${k === val}">${v}</button>`).join('')}</div>`;
const stepper = (label, key, val) => `<div class="step"><span>${label}</span><button class="btn small" data-a="inc" data-k="${key}" data-d="-1" aria-label="${label}: меньше">−</button><b>${val}</b><button class="btn small" data-a="inc" data-k="${key}" data-d="1" aria-label="${label}: больше">+</button></div>`;

const views = {
  beat() {
    const b = T.beat, f = b.kind === 'file';
    return `<h2>Какой бит</h2>${seg('kind', { gen: 'Создать', file: 'Свой файл', click: 'Метроном' }, b.kind)}
    <div class="lab">Стиль</div>${seg('style', STYLES, T.style)}
    ${b.kind === 'gen' ? `<div class="lab">Настроение</div>${seg('mood', cap(MOODS), T.mood)}
      <div class="row" style="margin-top:14px"><button class="btn" data-a="seed">Другой бит</button><button class="btn small" data-a="wav">Скачать WAV</button></div>` : ''}
    ${f ? `<label class="file" style="margin-top:18px"><input type="file" id="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac">${b.name && b.duration ? `<b>${esc(b.name)}</b><br><span class="hint">${Math.floor(b.duration / 60)}:${String(Math.round(b.duration % 60)).padStart(2, '0')} · нажми, чтобы заменить</span>` : '<b>Выбрать файл с битом</b><br><span class="hint">MP3, WAV, M4A или OGG. Файл останется на телефоне.</span>'}</label>` : ''}
    <h2>Темп</h2>
    <div class="step"><span>BPM</span><button class="btn small" data-a="inc" data-k="bpm" data-d="-1" aria-label="Темп меньше">−</button><input type="number" id="bpm" inputmode="decimal" min="50" max="200" step="0.01" value="${b.bpm}" aria-label="Темп, ударов в минуту"><button class="btn small" data-a="inc" data-k="bpm" data-d="1" aria-label="Темп больше">+</button></div>
    ${f && b.duration ? `<div class="row" style="margin-top:10px"><button class="btn small" data-a="half">÷ 2</button><button class="btn small" data-a="dbl">× 2</button><button class="btn small" data-a="again">Определить заново</button><button class="btn small" data-a="grid" aria-pressed="${grid}">Щелчок: ${grid ? 'включён' : 'выключен'}</button></div>` : ''}
    <div class="taps" ${f && b.duration ? '' : 'style="grid-template-columns:1fr"'}><button class="tap" data-a="tap">Настучать темп<small>жми ровно в долю</small></button>
    ${f && b.duration ? '<button class="tap" data-a="one">Раз!<small>жми на первую долю такта, пока бит играет</small></button>' : ''}</div>
    ${f && b.duration ? `<div class="step"><span>Сдвинуть сетку</span><button class="btn small" data-a="nudge" data-d="-0.01">−10 мс</button><button class="btn small" data-a="nudge" data-d="0.01">+10 мс</button><button class="btn small" data-a="nudge" data-d="beat">+ доля</button></div>
      <div class="step"><span>Повторять бит по кругу</span><button class="btn small" data-a="loop" aria-pressed="${b.loop}">${b.loop ? 'Да' : 'Нет'}</button></div>` : ''}
    ${stepper('Тактов до первой строки', 'intro', b.intro)}
    <button class="btn main" data-tab="theme">Дальше: тема</button>`;
  },
  theme() {
    const ok = conn().model;
    return `<h2>О чём трек</h2><label for="theme" style="margin-top:0">Тема</label><textarea id="theme" data-f="theme" maxlength="600" placeholder="Например: ночная смена, последний автобус ушёл, иду домой пешком">${esc(T.theme)}</textarea>
    <div class="lab">Настроение</div>${seg('mood', cap(MOODS), T.mood)}
    <label for="facts">Факты о тебе</label><textarea id="facts" data-f="facts" maxlength="1500" placeholder="Имя или псевдоним, город, работа, истории, детали">${esc(T.facts)}</textarea>
    <p class="hint" style="margin-top:6px">По желанию. Чем конкретнее детали, тем меньше шаблонных строк. Новые треки возьмут эти же факты.</p>
    <div class="lab">Мат</div>${seg('profanity', { clean: 'Без мата', some: 'Умеренно', free: 'Любой' }, T.profanity)}
    ${ok ? `<button class="btn main ${busy ? 'busy' : ''}" data-a="${busy ? 'cancel' : 'write'}">${busy ? esc(busy.label) + '. Остановить' : T.sections.length ? 'Написать заново' : 'Написать текст'}</button>
      <p class="hint" style="margin-top:8px">Тема, факты и текст уйдут в ${esc(PROVIDERS[settings.provider].name)}. Обычно это занимает до пары минут.</p>`
      : `<div class="note"><p>Текст пишет бесплатный ИИ-сервис. Для него нужен твой личный ключ, это делается один раз.</p><button class="btn" data-a="settings">Подключить ИИ</button></div>`}
    ${T.sections.length ? '' : '<p style="margin-top:16px"><button class="btn small" data-a="paste">Вставить свой текст</button></p>'}`;
  },
  text() {
    if (!T.sections.length) return `<h2>Текста пока нет</h2><p>Задай тему, и программа напишет черновик. Или вставь свой текст, чтобы разложить его по биту.</p><div class="row"><button class="btn" data-tab="theme">Задать тему</button><button class="btn" data-a="paste">Вставить свой</button></div>`;
    const total = timeline(T).end - T.beat.intro, r = room(), rg = syllableRange(T.beat.bpm, T.style);
    let bad = 0;
    const body = T.sections.map((s, si) => `<div class="sec"><h2>${secName(s)}</h2><button class="btn small" data-a="section" data-i="${si}">Изменить</button></div>` + s.lines.map((l, i) => {
      const st = lineState(s, i); if (st.count || st.no || st.mat) bad++;
      if (mode === 'grid') { const L = layout(l); return `<button class="bar" data-line="${l.id}" aria-label="${esc(l.text)}"><span class="g" style="grid-template-columns:repeat(${L.N},1fr)">${Array.from({ length: L.N }, (_, k) => { const j = L.slots.findIndex(x => Math.round(x) === k), y = L.syl[j]; return `<i class="${k % (L.N / 4) ? '' : 'q'}${y?.stressed ? ' s' : ''}">${y ? `<span>${esc(y.text)}</span>` : ''}</i>`; }).join('')}</span></button>`; }
      return `<button class="ln ${st.no ? 'no' : st.r ? 'r' + ((i >> 1) % 4) : 'r9'}" data-line="${l.id}"><span class="t">${lastWord(l.text)}</span>${l.locked ? '<span class="lock">закреплена</span>' : ''}<span class="n ${st.count || st.mat ? 'bad' : ''}">${st.mat ? 'мат' : st.count || st.n}</span></button>`;
    }).join('')).join('');
    return `${seg('mode', { lines: 'Строки', grid: 'Сетка' }, mode)}
    <p class="hint" style="margin-top:10px">${mode === 'grid' ? 'Одна полоса — один такт. Цветом выделены ударные слоги.' : `Число справа — слоги, удобно ${rg.min}–${rg.max}. Волна под словом — рифма слабая.`} ${bad ? `Стоит поправить: ${plural(bad, 'строка', 'строки', 'строк')}.` : 'Все строки в порядке.'} Нажми на строку, чтобы изменить её.</p>
    ${total > r && T.beat.kind === 'file' && !T.beat.loop ? `<div class="note warn">Текст длиннее бита на ${plural(total - r, 'такт', 'такта', 'тактов')}. Сократи его или включи повтор бита.</div>` : ''}
    ${busy ? `<div class="note" role="status">${esc(busy.label)} <button class="btn small" data-a="cancel">Остановить</button></div>` : ''}
    ${body}
    <div class="row" style="margin-top:22px"><button class="btn small" data-a="add" data-t="verse">+ Куплет</button><button class="btn small" data-a="add" data-t="hook">+ Припев</button><button class="btn small" data-a="copy">Скопировать</button><button class="btn small" data-a="txt">Скачать .txt</button></div>
    <button class="btn main" data-tab="stage">Читать под бит</button>`;
  },
};
const cap = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v[0].toUpperCase() + v.slice(1)]));

let shown = '';
function render() {
  $('#name').textContent = T.title; const st = tab === 'stage';
  document.body.classList.toggle('dark', st); document.querySelector('meta[name=theme-color]').content = st ? '#16181A' : '#D8DAD4';
  view.hidden = st; stage.hidden = !st;
  document.querySelectorAll('nav button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (st) { stageKey = ''; frame(true); shown = tab; return; }
  const y = shown === tab ? view.scrollTop : 0; view.innerHTML = views[tab](); view.scrollTop = y; shown = tab;
}
const go = t => { tab = t; render(); if (t !== 'stage') view.focus({ preventScroll: true }); };

/* ---------- читка ---------- */
let stageKey = '', raf = 0, hitEls = [];
$('#steps').innerHTML = '<i></i>'.repeat(16); const leds = [...$('#steps').children];
function frame(force) {
  cancelAnimationFrame(raf);
  const b = T.beat, bl = barLen(), t = player.time() - b.offset - settings.shift / 1000, bar = Math.floor(t / bl), six = Math.floor((t / bl - bar) * 16);
  leds.forEach((e, i) => e.classList.toggle('on', player.playing && i === six));
  $('#pos').textContent = `такт ${Math.max(1, bar + 1)}`;
  if (player.playing) {
    player.tick();
    if (player.loop && T.sections.length && bar > timeline(T).end + 1) stop(true);
  }
  if (tab === 'stage') drawStage(t / bl, bar, force);
  if (player.playing) raf = requestAnimationFrame(() => frame());
}
function drawStage(pos, bar, force) {
  const { rows } = timeline(T);
  if (!rows.length) { if (force || stageKey !== 'none') { stageKey = 'none'; stage.innerHTML = '<div class="k cur">Сначала нужен текст</div><button class="k next" data-tab="theme">Задать тему →</button>'; } return; }
  let i = rows.findIndex(r => r.bar >= bar); if (i < 0) i = rows.length;
  const cur = rows[i]?.bar === bar ? rows[i] : null, wait = rows[i] && !cur ? rows[i].bar - pos : 0;
  const count = wait > 0 && wait <= 1 && player.playing ? Math.ceil(wait * 4) : 0, key = `${i}:${!!cur}:${count}`;
  if (force || key !== stageKey) {
    stageKey = key;
    const k = (r, c) => r ? `<button class="k ${c}" data-seek="${r.bar}">${esc(r.line.text)}</button>` : '';
    let main = '', L = null;
    if (cur) { L = layout(cur.line); main = `<button class="k cur" data-seek="${cur.bar}">${L.syl.map(y => `<span class="${y.stressed ? 'st' : ''}">${esc(y.text)}</span>${esc(y.tail)}`).join('')}</button>`; }
    else if (count) main = `<div class="count">${count}</div>`;
    const what = cur ? secName(cur.sec) : i >= rows.length ? 'Конец текста' : count ? 'Приготовься' : player.playing ? `Вступаешь через ${plural(Math.ceil(wait), 'такт', 'такта', 'тактов')}` : 'Нажми «играть» или на строку, с которой начать';
    const from = cur ? i + 1 : i;
    stage.innerHTML = `<div class="what">${what}</div>${k(rows[i - 1], '')}${main}${k(rows[from], 'next')}${k(rows[from + 1], '')}${cur ? '' : k(rows[from + 2], '')}`;
    hitEls = cur ? [...stage.querySelectorAll('.cur span')].map((e, j) => [e, L.slots[j] / L.N]) : [];
  }
  const p = pos - bar; for (const [e, at] of hitEls) e.classList.toggle('hit', p >= at - .004);
}

/* ---------- шторки ---------- */
const show = html => { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); };
const head = t => `<div class="top"><h2>${t}</h2><button class="flat" data-a="close">Готово</button></div>`;
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
sheet.addEventListener('close', () => { open?.stop?.abort(); open = null; render(); });

function lineSheet() {
  const f = find(open.id); if (!f) return sheet.close();
  const { line, sec, i } = f, L = layout(line), st = lineState(sec, i), y = L.syl[open.sel], cols = L.N === 24 ? 6 : 4;
  const words = [...new Set(L.syl.filter(s => !s.sure).map(s => s.word))];
  const info = [plural(st.n, 'слог', 'слога', 'слогов') + (st.count ? `, ${st.count}` : ''), st.r ? st.r.same ? 'рифмуется само с собой' : st.r.score >= .8 ? 'рифма точная' : st.r.score >= .55 ? 'рифма неточная, но звучит' : 'рифмы нет' : 'строка без пары', st.mat ? 'есть мат' : ''].filter(Boolean).join(' · ');
  show(`${head('Строка')}<textarea id="ltext" aria-label="Текст строки" style="min-height:76px;margin-top:8px" maxlength="160">${esc(line.text)}</textarea>
  <p class="hint" id="linfo" style="margin-top:6px">${info}</p>
  <div class="row"><button class="btn small" data-a="hear">Послушать место</button><button class="btn small" data-a="lock" aria-pressed="${!!line.locked}">${line.locked ? 'Открепить' : 'Закрепить'}</button><button class="btn small" data-a="delline">Удалить</button><button class="btn small" data-a="addline">+ Строка ниже</button></div>
  <div class="lab">Слоги по долям</div>
  <p class="hint">${y ? `Выбран слог «${esc(y.text)}». Нажми на пустой пэд, чтобы перенести его.` : 'Каждый ряд — одна доля. Нажми на слог, чтобы сдвинуть его или поменять ударение.'}</p>
  <div class="pads" style="grid-template-columns:repeat(${cols},1fr)">${Array.from({ length: L.N }, (_, k) => { const j = L.slots.findIndex(x => Math.round(x) === k), z = L.syl[j]; return `<button class="pad ${k % cols ? '' : 'q'} ${z?.stressed ? 's' : ''} ${z && j === open.sel ? 'sel' : ''}" data-pad="${k}" data-j="${j}" aria-label="Пэд ${k + 1}${z ? ': ' + esc(z.text) : ', пусто'}">${z ? esc(z.text) : ''}</button>`; }).join('')}</div>
  ${L.over ? '<div class="note warn">Слогов больше, чем помещается в такт. Сократи строку.</div>' : ''}
  <div class="row">${y ? `<button class="btn small" data-a="accent">Ударение на «${esc(y.text)}»</button>` : ''}${line.slots ? '<button class="btn small" data-a="auto">Разложить заново</button>' : ''}</div>
  ${words.length ? `<p class="hint" style="margin-top:10px">Проверь ударение: ${words.map(w => `«${esc(w)}»`).join(', ')}. Программа в нём не уверена.</p>` : ''}
  <div class="lab">Другая строка</div><input type="text" id="wish" maxlength="200" placeholder="Пожелание, если есть: злее, про дождь…" value="${esc(open.wish || '')}">
  <div class="row" style="margin:8px 0"><button class="btn" data-a="variants" ${open.stop ? 'disabled' : ''}>${open.stop ? 'Подбираю…' : 'Предложить варианты'}</button><button class="btn" data-a="rhymes">Рифмы к паре</button></div>
  <div id="extra">${open.vars ? open.vars.map((v, n) => `<button class="opt" data-var="${n}">${esc(v.text)}<small>${plural(v.n, 'слог', 'слога', 'слогов')}${v.pen < .05 ? ', ложится в бит' : ''}</small></button>`).join('') : ''}${open.words ? (open.words.length ? `<p class="hint">Слова к «${esc(open.to)}». Нажми, чтобы поставить в конец строки.</p><div class="words">${open.words.map(w => `<button data-word="${esc(w.w)}">${esc(w.w)}</button>`).join('')}</div>` : '<p>Подходящих слов в словаре нет.</p>') : ''}</div>`);
}
function setText(line, text) { line.text = text; delete line.slots; delete line.N; save(); }

function sectionSheet(i) {
  const s = T.sections[i]; if (!s) return; open = { sec: i };
  show(`${head(secName(s))}${stepper('Пауза перед частью, тактов', 'gap', s.gap || 0)}
  <div class="row" style="margin:16px 0"><button class="btn small" data-a="up" ${i ? '' : 'disabled'}>Выше</button><button class="btn small" data-a="down" ${i < T.sections.length - 1 ? '' : 'disabled'}>Ниже</button><button class="btn small" data-a="dup">Повторить в конце</button><button class="btn small" data-a="delsec">Удалить часть</button></div>
  <button class="btn" data-a="rewrite">Переписать незакреплённые строки</button><p class="hint" style="margin-top:8px">Закреплено: ${s.lines.filter(l => l.locked).length} из ${s.lines.length}. Их программа не тронет.</p>`);
}

function settingsSheet() {
  const c = conn(), P = PROVIDERS[c.provider]; open = { settings: true, stop: open?.stop };
  show(`${head('Настройки')}<div class="lab">ИИ-сервис</div>${seg('provider', Object.fromEntries(Object.entries(PROVIDERS).map(([k, v]) => [k, v.name])), c.provider)}
  <ol>${P.steps.map((s, i) => `<li>${s}${!i && P.url ? ` <a href="${P.url}" target="_blank" rel="noopener">Открыть страницу ключей</a>` : ''}</li>`).join('')}</ol>${P.note ? `<p class="hint">${P.note}</p>` : ''}
  ${c.provider === 'custom' ? `<label for="base">Адрес сервиса</label><input type="url" id="base" value="${esc(c.base)}" placeholder="https://…/v1">` : ''}
  <label for="key">Ключ</label><input type="password" id="key" value="${esc(c.key)}" autocomplete="off" spellcheck="false">
  <p class="hint" style="margin-top:6px">Хранится только на этом телефоне и отправляется только выбранному сервису.</p>
  <button class="btn" data-a="connect" ${open.stop ? 'disabled' : ''}>${open.stop ? 'Проверяю…' : c.model ? 'Проверить заново' : 'Подключить'}</button>
  ${c.models.length ? `<label for="model">Модель</label><select id="model">${c.models.map(m => `<option ${m === c.model ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select><p class="hint" style="margin-top:6px">Сервис подключён. Если рифмы слабые, попробуй другую модель.</p>` : ''}
  ${c.key ? '<p><button class="btn small" data-a="forget">Удалить ключ с телефона</button></p>' : ''}
  <h2>Синхронность</h2>${stepper('Подсветка в читке, мс', 'shift', settings.shift)}<p class="hint" style="margin-top:8px">Если слоги загораются раньше звука, например в Bluetooth-наушниках, прибавь.</p>
  <h2>Источники</h2><p class="hint">Ударения: Silero Stress (MIT). Частота слов: wordfreq (CC BY-SA 4.0). Шрифты: Golos Text и Sofia Sans (OFL).</p>`);
}
async function tracksSheet() {
  if (saveT) await persist(); const all = await allTracks(); open = { tracks: true };
  show(`${head('Треки')}<button class="btn" data-a="new" style="margin:12px 0;width:100%">Новый трек</button>${all.map(t => `<div class="row" style="flex-wrap:nowrap"><button class="opt" style="flex:1" data-open="${t.id}">${esc(t.title)}${t.id === T.id ? ' · открыт' : ''}<small>${STYLES[t.style]}, ${t.beat.bpm} BPM, ${plural(t.sections.reduce((n, s) => n + s.lines.length, 0), 'строка', 'строки', 'строк')}</small></button><button class="btn small" data-del="${t.id}" aria-label="Удалить трек ${esc(t.title)}">Удалить</button></div>`).join('')}`);
}
function promptSheet(title, body, ok, act) { open = { act }; show(`<div class="top"><h2>${title}</h2><button class="flat" data-a="close">Отмена</button></div>${body}<button class="btn main" data-a="ok">${ok}</button>`); }

/* ---------- работа ИИ ---------- */
const mkLines = a => a.map(text => ({ id: uid(), text }));
async function ai(label, fn) {
  if (busy) return toast('Дождись, пока закончится текущая работа.');
  const track = T, stopper = new AbortController(); busy = { label, stop: stopper }; render();
  const on = s => { if (busy) { busy.label = s; if (!sheet.open) render(); } };
  try { const before = structuredClone({ s: T.sections, title: T.title }); const warn = await fn(on, stopper.signal, track);
    track.updated = Date.now(); await saveTrack(track);
    if (T === track) { stop(true); toast(warn || 'Готово. Послабее строки помечены волной.', 'Вернуть как было', () => { track.sections = before.s; track.title = before.title; saveTrack(track); if (T === track) { stop(true); render(); } }); }
  } catch (e) { toast(e.message || 'Что-то пошло не так.'); }
  busy = null; render();
}
const write = () => {
  if (!T.theme.trim()) { toast('Напиши хотя бы пару слов о теме.'); return $('#theme')?.focus(); }
  if (room() < 4) return toast('После вступления в бите не остаётся места для текста. Уменьши вступление или включи повтор.');
  return ai('Готовлюсь', async (on, sig, t) => {
    const r = await writeSong(conn(), aiParams(), shapeOf(), on, sig);
    t.sections = r.sections.map(s => ({ id: uid(), type: s.type, gap: 0, lines: mkLines(s.lines) }));
    if (r.title && t.title === 'Новый трек') t.title = r.title;
    if (T === t) tab = 'text'; return r.warn;
  });
};

/* ---------- события ---------- */
let taps = [];
const mod = () => { const bl = barLen(); T.beat.offset = Math.round((((T.beat.offset % bl) + bl) % bl) * 1000) / 1000; if (bl - T.beat.offset < .03) T.beat.offset -= bl; };
const setBpm = v => { v = Math.round(v * 100) / 100; if (!(v >= 50 && v <= 200)) { toast('Темп должен быть от 50 до 200.'); return render(); } T.beat.bpm = v; mod(); beatChanged(); render(); };
const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name.replace(/[\\/:*?"<>|]/g, ' '); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const swap = (i, j) => { const s = T.sections; [s[i], s[j]] = [s[j], s[i]]; beatChanged(false); sectionSheet(j); };

const A = {
  play: () => player.playing ? stop() : play(), close: () => sheet.close(), ok: () => open.act(),
  rename: () => promptSheet('Название трека', `<input type="text" id="p" maxlength="60" aria-label="Название" value="${esc(T.title)}">`, 'Сохранить', () => { T.title = $('#p').value.trim() || T.title; save(); sheet.close(); }),
  settings: settingsSheet, tracks: tracksSheet,
  seed: () => { T.beat.seed = 1 + Math.floor(Math.random() * 9999); save(); play(0); },
  wav: async () => { toast('Готовлю файл…'); try { await loadBuffer(); const b = player.buffer; download(new Blob([toWav(b.getChannelData(0), b.getChannelData(1), b.sampleRate)], { type: 'audio/wav' }), `${T.title} ${T.beat.bpm} BPM.wav`); } catch (e) { toast(e.message); } },
  half: () => setBpm(T.beat.bpm / 2), dbl: () => setBpm(T.beat.bpm * 2),
  again: async () => { stop(true); try { await loadBuffer(); await analyse(); } catch (e) { toast(e.message); } },
  grid: () => { grid = !grid; player.click = grid ? { offset: T.beat.offset, beat: barLen() / 4 } : null; render(); },
  tap: () => { const n = performance.now(); if (taps.length && n - taps.at(-1) > 2000) taps = []; taps.push(n); taps = taps.slice(-9); if (taps.length >= 4) { const v = 60000 * (taps.length - 1) / (n - taps[0]); if (v >= 50 && v <= 200) { T.beat.bpm = Math.round(v); mod(); save(); $('#bpm').value = T.beat.bpm; if (T.beat.kind === 'file') beatChanged(); } } },
  one: () => { if (!player.playing) return toast('Сначала включи бит, потом нажми «Раз!» на первую долю.'); T.beat.offset = player.time(); mod(); beatChanged(); toast('Первая доля поставлена. Проверь её щелчком.'); },
  nudge: d => { T.beat.offset += d.d === 'beat' ? barLen() / 4 : +d.d; mod(); beatChanged(); },
  loop: () => { T.beat.loop = !T.beat.loop; beatChanged(); render(); },
  inc: ({ k, d }) => {
    d = +d;
    if (k === 'bpm') return setBpm(T.beat.bpm + d);
    if (k === 'intro') { T.beat.intro = Math.max(0, Math.min(64, T.beat.intro + d)); beatChanged(); return render(); }
    if (k === 'gap') { const s = T.sections[open.sec]; s.gap = Math.max(0, Math.min(32, (s.gap || 0) + d)); beatChanged(); return sectionSheet(open.sec); }
    if (k === 'shift') { settings.shift = Math.max(-400, Math.min(400, settings.shift + d * 10)); saveSettings(); $('#sheet .step b').textContent = settings.shift; }
  },
  write, cancel: () => busy?.stop.abort(),
  paste: () => promptSheet('Свой текст', '<p class="hint">Одна строка — один такт. Пустая строка начинает новую часть. Припев начни со слова «Припев» на отдельной строке.</p><textarea id="p" aria-label="Текст" style="min-height:240px"></textarea>', 'Разложить по биту', () => {
    const secs = $('#p').value.split(/\n\s*\n/).map(b => { let ls = b.split('\n').map(s => s.trim()).filter(Boolean), type = 'verse'; const h = /^\[?\s*(припев|куплет|бридж)[^а-яё]*$/i.exec(ls[0] || ''); if (h) { ls = ls.slice(1); if (/припев/i.test(h[1])) type = 'hook'; } return { id: uid(), type, gap: 0, lines: mkLines(ls.map(s => s.slice(0, 160))) }; }).filter(s => s.lines.length);
    if (!secs.length) return toast('Вставь хотя бы одну строку.'); T.sections = secs; beatChanged(false); tab = 'text'; sheet.close();
  }),
  section: ({ i }) => sectionSheet(+i), up: () => swap(open.sec, open.sec - 1), down: () => swap(open.sec, open.sec + 1),
  dup: () => { const s = T.sections[open.sec]; T.sections.push({ ...structuredClone(s), id: uid(), lines: s.lines.map(l => ({ ...structuredClone(l), id: uid() })) }); beatChanged(false); sheet.close(); },
  delsec: () => { const t = T, i = open.sec, [s] = t.sections.splice(i, 1); beatChanged(false); sheet.close(); toast('Часть удалена.', 'Вернуть', () => { t.sections.splice(i, 0, s); saveTrack(t); if (T === t) { stop(true); render(); } }); },
  rewrite: () => { const s = T.sections[open.sec]; if (s.lines.every(l => l.locked)) return toast('Все строки закреплены. Открепи те, что нужно переписать.'); if (!conn().model) return settingsSheet(); sheet.close();
    ai('Готовлюсь', async (on, sig, t) => { const others = t.sections.filter(x => x !== s).map(x => x.lines.map(l => l.text).join('\n')).join('\n\n');
      const r = await writeSection(conn(), { ...aiParams(), theme: t.theme.trim() || 'продолжи тему остального текста' }, s.type, s.lines.length, others, s.lines.map(l => l.locked ? l.text : null), on, sig);
      s.lines = r.lines.map((text, i) => s.lines[i]?.locked ? s.lines[i] : { id: uid(), text }); return r.warn; }); },
  add: ({ t: type }) => { if (!conn().model) return settingsSheet(); ai('Готовлюсь', async (on, sig, t) => { const n = type === 'hook' ? 8 : 16, r = await writeSection(conn(), { ...aiParams(), theme: t.theme.trim() || 'продолжи тему остального текста' }, type, n, songText(), Array(n).fill(null), on, sig); t.sections.push({ id: uid(), type, gap: 0, lines: mkLines(r.lines) }); return r.warn; }); },
  copy: async () => { try { await navigator.clipboard.writeText(songText()); toast('Текст скопирован.'); } catch { toast('Скопировать не вышло. Попробуй скачать .txt.'); } },
  txt: () => download(new Blob([`${T.title}\n${STYLES[T.style]}, ${T.beat.bpm} BPM\n\n${songText()}\n`], { type: 'text/plain;charset=utf-8' }), `${T.title}.txt`),
  hear: () => { const r = timeline(T).rows.find(x => x.line.id === open.id); play(Math.max(0, T.beat.offset + (r.bar - 1) * barLen())); },
  lock: () => { const l = find(open.id).line; l.locked = !l.locked; save(); lineSheet(); },
  delline: () => { const { sec, i, line } = find(open.id), t = T, si = T.sections.indexOf(sec); sec.lines.splice(i, 1); if (!sec.lines.length) T.sections.splice(si, 1); beatChanged(false); sheet.close();
    toast('Строка удалена.', 'Вернуть', () => { if (!sec.lines.length) t.sections.splice(si, 0, sec); sec.lines.splice(i, 0, line); saveTrack(t); if (T === t) { stop(true); render(); } }); },
  addline: () => { const { sec, i } = find(open.id), l = { id: uid(), text: 'Новая строка' }; sec.lines.splice(i + 1, 0, l); beatChanged(false); open = { id: l.id, sel: -1 }; lineSheet(); $('#ltext').select(); },
  accent: () => { const { line } = find(open.id), y = layout(line).syl[open.sel]; T.stress[y.word] = y.i; save(); lineSheet(); },
  auto: () => { const { line } = find(open.id); delete line.slots; delete line.N; save(); open.sel = -1; lineSheet(); },
  rhymes: () => { if (!dict.ready) return toast('Словарь ещё загружается.'); const { sec, i, line } = find(open.id), m = sec.lines[i ^ 1] || line; open.vars = null; open.to = syllables(m.text).at(-1)?.word || ''; open.words = findRhymes(m.text, { overrides: T.stress, clean: T.profanity === 'clean' }); lineSheet(); $('#extra').scrollIntoView({ block: 'nearest' }); },
  variants: async () => {
    if (!conn().model) return settingsSheet(); const { sec, i } = find(open.id), me = open; me.stop = new AbortController(); me.words = null; lineSheet();
    try { me.vars = await variants(conn(), { ...aiParams(), theme: T.theme.trim() || 'по смыслу фрагмента' }, sec.lines.map(l => l.text), i, me.wish, me.stop.signal); } catch (e) { if (open === me) toast(e.message); }
    me.stop = null; if (open === me) { lineSheet(); if (me.vars) $('#extra').scrollIntoView({ block: 'nearest' }); }
  },
  connect: async () => {
    const p = settings.provider, c = conn(); if (!c.key && p !== 'custom') return toast('Вставь ключ.'); const me = open; me.stop = new AbortController(); settingsSheet(); const cur = open;
    try { const models = await listModels(c, me.stop.signal); settings.conn[p] = { ...settings.conn[p], models, model: models.includes(c.model) ? c.model : models[0] }; saveSettings(); toast('Сервис подключён. Можно писать.'); } catch (e) { toast(e.message); }
    if (open?.settings) { open.stop = null; settingsSheet(); } else cur.stop = null;
  },
  forget: () => { delete settings.conn[settings.provider]; saveSettings(); settingsSheet(); },
  new: () => { use(fresh()); save(); tab = 'beat'; sheet.close(); },
};
function use(t) { stop(true); busy?.stop.abort(); T = t; bufKey = ''; player.buffer = null; grid = false; settings.last = t.id; saveSettings(); }

const setters = {
  kind: v => { T.beat.kind = v; if (v !== 'file') { T.beat.offset = 0; T.beat.bpm = Math.round(T.beat.bpm); } beatChanged(false); },
  style: v => { if (T.style === v) return; T.style = v; if (T.beat.kind !== 'file') T.beat.bpm = v === 'drill' ? 140 : 90; beatChanged(false); },
  mood: v => { T.mood = v; beatChanged(); }, profanity: v => { T.profanity = v; save(); }, mode: v => { mode = v; },
  provider: v => { open.stop?.abort(); open.stop = null; settings.provider = v; saveSettings(); settingsSheet(); },
};
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.closest('#toast')) return; const d = b.dataset;
  if (d.tab) return go(d.tab);
  if (d.set) { setters[d.set](d.v); if (!sheet.open) { render(); document.querySelector(`[data-set="${d.set}"][data-v="${d.v}"]`)?.focus({ preventScroll: true }); } return; }
  if (d.line) { open = { id: d.line, sel: -1 }; return lineSheet(); }
  if (d.seek) return play(Math.max(0, T.beat.offset + d.seek * barLen() - barLen() / 4));
  if (d.pad) {
    const { line } = find(open.id), L = layout(line), j = +d.j, k = +d.pad; if (L.over) return;
    if (j >= 0) open.sel = open.sel === j ? -1 : j;
    else if (open.sel >= 0) { // переносим слог, соседей раздвигаем, порядок сохраняем
      const s = [...L.slots], n = s.length, i = open.sel;
      if (k >= i && k <= L.N - (n - i)) { s[i] = k; for (let q = i + 1; q < n; q++) s[q] = Math.max(s[q], s[q - 1] + 1); for (let q = n - 1, m = L.N - 1; q > i; q--, m--) s[q] = Math.min(s[q], m); for (let q = i - 1; q >= 0; q--) s[q] = Math.min(s[q], s[q + 1] - 1); line.slots = s; line.N = L.N; save(); }
      else toast('Сюда не помещаются соседние слоги.');
    }
    return lineSheet();
  }
  if (d.var) { setText(find(open.id).line, open.vars[d.var].text); open.vars = null; open.sel = -1; return lineSheet(); }
  if (d.word) { const { line } = find(open.id); setText(line, line.text.replace(/[а-яёa-z-]+([^а-яёa-z]*)$/i, `${d.word}$1`)); open.sel = -1; return lineSheet(); }
  if (d.open) { const t = (await allTracks()).find(x => x.id === d.open); if (t && t.id !== T.id) { use(t); tab = t.sections.length ? 'text' : 'beat'; } return sheet.close(); }
  if (d.del) { if (!confirm('Удалить трек вместе с битом? Вернуть его не получится.')) return; await dropTrack(d.del); if (d.del === T.id) { clearTimeout(saveT); saveT = null; use((await allTracks())[0] || fresh()); } return tracksSheet(); }
  if (d.a) A[d.a]?.(d);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.f) { T[t.dataset.f] = t.value; if (t.dataset.f === 'facts') { settings.facts = t.value; saveSettings(); } save(); }
  if (t.id === 'wish') open.wish = t.value;
  if (t.id === 'key' || t.id === 'base') { settings.conn[settings.provider] = { ...conn(), [t.id]: t.value.trim(), models: [], model: '' }; delete settings.conn[settings.provider].provider; saveSettings(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'file') takeFile(t.files[0]);
  if (t.id === 'bpm') setBpm(parseFloat(t.value.replace(',', '.')));
  if (t.id === 'model') { settings.conn[settings.provider].model = t.value; saveSettings(); }
  if (t.id === 'ltext') { const v = t.value.replace(/\s+/g, ' ').trim(), l = find(open.id)?.line; if (l && v && v !== l.text) { setText(l, v); open.sel = -1; open.words = null; setTimeout(() => { if (open?.id === l.id) lineSheet(); }, 180); } }
});

/* ---------- запуск ---------- */
(async () => {
  let all = []; try { all = await allTracks(); } catch { toast('Браузер не даёт хранить треки. Возможно, включён режим инкогнито.'); }
  T = all.find(t => t.id === settings.last) || all[0] || fresh(); if (T.sections.length) tab = 'text'; render();
  try { const r = await fetch('data/words.txt'); if (!r.ok) throw 0; loadDict(await r.text()); if (!sheet.open && !document.activeElement?.matches('textarea,input')) render(); } catch { toast('Словарь ударений не загрузился. Обнови страницу при интернете.'); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.storage?.persist?.();
})();
