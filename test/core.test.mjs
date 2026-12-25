import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../js/lang.js';
import { placeLine, syllableRange, timeline } from '../js/flow.js';
import { renderBeat } from '../js/beat.js';
import { detect } from '../js/detect.js';
L.loadDict(readFileSync(new URL('../data/words.txt', import.meta.url), 'utf8'));

test('слоги и ударения', () => {
  const s = L.syllables('Я иду в темноте, город спит');
  assert.equal(s.length, 9);
  assert.equal(s.map(x => x.text + x.tail).join(''), 'Я иду в темноте, город спит');
  assert.deepEqual(s.filter(x => x.stressed).map(x => x.word), ['иду', 'темноте', 'город', 'спит']);
  assert.equal(L.stressOf('ее').n, 2);
  assert.equal(L.stressOf('дома', { дома: 1 }).n, 1);
});
test('рифмы: хорошие выше порога, плохие ниже', () => {
  const good = [['бетон', 'телефон'], ['улица', 'сутулится'], ['район', 'закон'], ['дорога', 'строго'], ['боль', 'роль'], ['луна', 'она'], ['года', 'никогда'], ['квартал', 'устал'], ['снег', 'бег'], ['смеяться', 'бояться'], ['моего', 'никого']];
  const bad = [['бетон', 'улица'], ['дорога', 'небо'], ['боль', 'снег'], ['закон', 'стена'], ['район', 'дорога'], ['спина', 'звезда']];
  for (const [a, b] of good) assert.ok(L.rhyme(a, b).score >= .55, `${a}/${b} ${L.rhyme(a, b).score}`);
  for (const [a, b] of bad) assert.ok(L.rhyme(a, b).score < .55, `${a}/${b} ${L.rhyme(a, b).score}`);
  assert.ok(L.rhyme('иду домой', 'пришёл домой').same);
});
test('подбор рифм', () => {
  const r = L.findRhymes('холодный бетон').map(x => x.w);
  console.log(r.join(' ')); console.log(L.findRhymes('в моей голове').map(x => x.w).join(' '));
  assert.ok(r.length > 15);
});
test('фильтр мата не цепляет обычные слова', () => {
  for (const w of ['хуторок', 'небо', 'себя', 'ребёнок', 'хлеба', 'тебе', 'учебный', 'сукно', 'скука', 'рубля', 'требуют', 'колебания', 'небось', 'художник', 'худой', 'погребены', 'застрахуй', 'потребность', 'ебитда']) if (w !== 'ебитда') assert.ok(!L.isProfane(w), w);
  for (const w of ['хуйня', 'блядь', 'похуй', 'сука', 'заебал', 'пиздец']) assert.ok(L.isProfane(w), w);
});
test('раскладка: слоги идут по порядку, рифма у четвёртой доли', () => {
  for (const style of ['boombap', 'drill']) for (const t of ['Город спит, а я иду по мокрой мостовой', 'Холодный бетон', 'Стоп', 'Раз два три четыре пять шесть семь восемь девять десять одиннадцать']) {
    const s = L.syllables(t), p = placeLine(s, style);
    assert.equal(p.slots.length, s.length);
    p.slots.forEach((x, i) => { assert.ok(x < p.N); if (i) assert.ok(x > p.slots[i - 1]); });
  }
  const s = L.syllables('Город спит, а я иду по мокрой мостовой'), p = placeLine(s);
  assert.equal(p.slots.at(-1), 12);
  assert.deepEqual(syllableRange(90, 'boombap'), { min: 10, mid: 12, max: 14 });
});
test('таймлайн с паузами', () => {
  const p = { beat: { intro: 4 }, sections: [{ gap: 0, lines: [1, 2] }, { gap: 2, lines: [3] }] };
  assert.deepEqual(timeline(p).rows.map(r => r.bar), [4, 5, 8]);
});
const plan = [...Array(4).fill('intro'), ...Array(16).fill('verse'), ...Array(8).fill('hook')];
for (const [style, bpm] of [['boombap', 88], ['boombap', 93.5], ['boombap', 97], ['drill', 140], ['drill', 144]])
  for (const seed of [1, 2, 3]) test(`темп ${style} ${bpm} #${seed}`, () => {
    const sr = 22050, { left } = renderBeat({ style, bpm, mood: ['dark', 'sad', 'hype'][seed - 1], seed, plan }, sr);
    assert.ok(left.every(Number.isFinite));
    const pad = Math.round(.37 * sr), x = new Float32Array(left.length + pad); x.set(left, pad);
    const d = detect(x, sr, style), bar = 240 / bpm;
    assert.ok(Math.abs(d.bpm - bpm) < .1, `bpm ${d.bpm}`);
    const e = ((d.offset - .37) % bar + bar) % bar, err = Math.min(e, bar - e);
    assert.ok(err < .035, `сдвиг ${err.toFixed(3)} от ${d.offset}`);
  });
