import test from 'node:test';
import assert from 'node:assert/strict';
import { parseJson, writeSong, listModels, writeSection } from '../js/ai.js';
const c = { provider: 'groq', key: 'k', model: 'm' };
const p = { theme: 'ночь', mood: 'dark', facts: '', style: 'boombap', profanity: 'clean', bpm: 90, stress: {} };
const reply = o => new Response(JSON.stringify({ choices: [{ message: { content: '<think>{x}</think>```json\n' + JSON.stringify(o) + '\n```' } }] }));
const A = 'Я выхожу во двор, под ногами бетон', B = 'В кармане разряжен старый телефон', X = 'Я выхожу во двор, где погас фонарь';
test('JSON из ответа с мусором', () => { assert.deepEqual(parseJson('ну {вот} {"a":[1,2,],"b":"}"} ок'), { a: [1, 2], b: '}' }); assert.throws(() => parseJson('нет')); });
test('слабая пара уходит на переписывание, хорошая правка принимается, припев копируется', async () => {
  let n = 0;
  globalThis.fetch = async () => reply(n++ ? { fixes: [{ id: 1, lines: [A, B] }] } : { title: 'Ночь', sections: [{ type: 'verse', lines: [X, B] }, { type: 'hook', lines: [A, B] }] });
  const r = await writeSong(c, p, [{ type: 'verse', bars: 2 }, { type: 'hook', bars: 2 }, { type: 'hook', bars: 2 }], () => {});
  assert.equal(n, 2); assert.deepEqual(r.sections.map(s => s.lines), [[A, B], [A, B], [A, B]]);
});
test('ошибка на доработке не теряет черновик', async () => {
  let n = 0; globalThis.fetch = async () => n++ ? new Response('{}', { status: 429 }) : reply({ sections: [{ type: 'verse', lines: [X, B] }] });
  const r = await writeSong(c, p, [{ type: 'verse', bars: 2 }]); assert.equal(r.sections.length, 1); assert.match(r.warn, /лимит/);
});
test('закреплённая строка не меняется', async () => {
  globalThis.fetch = async () => reply({ lines: [X, B], fixes: [{ id: 1, lines: ['другое', B] }] });
  assert.equal((await writeSection(c, p, 'verse', 2, '', [A, null])).lines[0], A);
});
test('понятные ошибки и фильтр бесплатных моделей', async () => {
  globalThis.fetch = async () => new Response('{"error":{"message":"API key not valid"}}', { status: 400 });
  await assert.rejects(listModels({ provider: 'gemini', key: 'x' }), /не принял ключ/);
  globalThis.fetch = async () => new Response('{"data":[{"id":"a/paid"},{"id":"meta/llama-70b:free"}]}');
  assert.deepEqual(await listModels({ provider: 'openrouter', key: 'x' }), ['meta/llama-70b:free']);
});
