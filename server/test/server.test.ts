import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createHandler } from '../src/app.js';
import { loadConfig, type Config } from '../src/config.js';
import { RefusedError, UpstreamError, type AiEngine, type GenRequest } from '../src/ai.js';
import { AuthGuard, RateLimiter } from '../src/limits.js';
import { normalizeOuija } from '../src/prompts.js';

const CODE = 'луна-сова-кедр-7';

const CONTEXT = {
  name: 'Анна',
  gender: 'f',
  timeKnown: true,
  systems: [
    { title: 'Астрология', facts: ['Солнце в Близнецах', 'Луна в Водолее'] },
    { title: 'Нумерология', facts: ['Число судьбы 4'] },
  ],
};

/** Поддельный ИИ: запоминает запросы и отвечает заданным текстом */
class FakeEngine implements AiEngine {
  calls: GenRequest[] = [];
  reply = 'Привет, это ответ.';
  fail: Error | null = null;
  async generate(req: GenRequest, onDelta?: (t: string) => void): Promise<{ text: string; truncated: boolean }> {
    this.calls.push(req);
    if (this.fail) throw this.fail;
    if (onDelta) for (const w of this.reply.split(/(?<= )/)) onDelta(w);
    return { text: this.reply, truncated: false };
  }
}

function makeConfig(over: Partial<Config> = {}): Config {
  return { ...loadConfig({ ACCESS_CODE: CODE, ANTHROPIC_API_KEY: 'test' }), ...over };
}

async function start(cfg: Config, engine: AiEngine | null, logs: string[] = []) {
  const server: Server = createServer(createHandler({ config: cfg, engine, log: (l) => logs.push(l) }));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { server, base, close: () => new Promise<void>((r) => server.close(() => r())) };
}

const post = (base: string, path: string, body: unknown, code: string | null = CODE) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(code ? { Authorization: `Bearer ${encodeURIComponent(code)}` } : {}) },
    body: JSON.stringify(body),
  });

const fakeImage = (seed: string) => Buffer.alloc(3000, seed).toString('base64');

test('конфиг: короткий код доступа не принимается', () => {
  assert.throws(() => loadConfig({ ACCESS_CODE: '123' }), /ACCESS_CODE/);
  const c = loadConfig({ ACCESS_CODE: CODE });
  assert.equal(c.aiConfigured, false);
  assert.equal(c.model, 'claude-opus-5-5');
  assert.equal(c.limitHour, 30);
  assert.equal(c.limitDay, 100);
  assert.equal(loadConfig({ ACCESS_CODE: CODE, ANTHROPIC_API_KEY: 'x', LIMIT_PER_HOUR: '5' }).limitHour, 5);
});

test('health: без кода, с неверным и с верным кодом', async () => {
  const s = await start(makeConfig(), new FakeEngine());
  try {
    let r = await (await fetch(`${s.base}/health`)).json();
    assert.equal(r.ok, true);
    assert.equal(r.ai, true);
    assert.equal(r.auth, undefined);
    r = await (await fetch(`${s.base}/health`, { headers: { 'X-Access-Code': encodeURIComponent('не тот') } })).json();
    assert.equal(r.auth, false);
    r = await (await fetch(`${s.base}/health`, { headers: { Authorization: `Bearer ${encodeURIComponent(CODE)}` } })).json();
    assert.equal(r.auth, true);
    assert.deepEqual(r.limits, { perHour: 30, perDay: 100, remainingHour: 30, remainingDay: 100 });
  } finally {
    await s.close();
  }
});

test('без ключа ИИ — 503 ai_unavailable (приложение уйдёт в демо)', async () => {
  const s = await start(makeConfig({ aiConfigured: false }), null);
  try {
    const h = await (await fetch(`${s.base}/health`)).json();
    assert.equal(h.ai, false);
    const r = await post(s.base, '/v1/portrait', { context: CONTEXT });
    assert.equal(r.status, 503);
    assert.equal((await r.json()).error, 'ai_unavailable');
  } finally {
    await s.close();
  }
});

test('неверный код — 401, и ИИ не вызывается', async () => {
  const eng = new FakeEngine();
  const s = await start(makeConfig(), eng);
  try {
    const r = await post(s.base, '/v1/portrait', { context: CONTEXT }, 'чужой-код');
    assert.equal(r.status, 401);
    assert.equal(eng.calls.length, 0);
    const r2 = await post(s.base, '/v1/portrait', { context: CONTEXT }, null);
    assert.equal(r2.status, 401);
  } finally {
    await s.close();
  }
});

test('подбор кода: после 10 ошибок IP блокируется', async () => {
  const s = await start(makeConfig(), new FakeEngine());
  try {
    for (let i = 0; i < 10; i++) assert.equal((await post(s.base, '/v1/ouija', { question: 'да?' }, `плохой${i}`)).status, 401);
    const r = await post(s.base, '/v1/ouija', { question: 'да?' });
    assert.equal(r.status, 429);
    assert.equal((await r.json()).error, 'auth_blocked');
    assert.ok(Number(r.headers.get('retry-after')) > 0);
  } finally {
    await s.close();
  }
});

test('портрет: карта и имя попадают в запрос, ответ возвращается', async () => {
  const eng = new FakeEngine();
  eng.reply = '## Суть\nВы — человек ветра.';
  const s = await start(makeConfig(), eng);
  try {
    const r = await post(s.base, '/v1/portrait', { context: CONTEXT });
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.equal(j.text, eng.reply);
    assert.equal(j.limits.remainingHour, 29);
    assert.equal(r.headers.get('x-ratelimit-remaining-day'), '99');
    const call = eng.calls[0];
    assert.equal(call.task, 'portrait');
    assert.match(call.context, /Имя: Анна/);
    assert.match(call.context, /### Астрология\n- Солнце в Близнецах/);
    assert.match(call.system, /## Где системы спорят/);
  } finally {
    await s.close();
  }
});

test('чат в потоке: meta → delta… → done; данные дня приклеены к последнему вопросу', async () => {
  const eng = new FakeEngine();
  eng.reply = 'Сегодня хороший день для разговора.';
  const s = await start(makeConfig(), eng);
  try {
    const r = await post(s.base, '/v1/chat?stream=1', {
      context: CONTEXT,
      messages: [
        { role: 'assistant', content: 'Здравствуйте! О чём спросите?' },
        { role: 'user', content: 'Что у меня с работой?' },
        { role: 'assistant', content: 'Работа — ваша сильная сторона.' },
        { role: 'user', content: 'А сегодня?' },
      ],
      today: ['Индекс дня 72', 'Луна в Раке'],
    });
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type') ?? '', /ndjson/);
    const lines = (await r.text()).trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(lines[0].type, 'meta');
    assert.equal(lines.at(-1).type, 'done');
    assert.equal(lines.at(-1).text, eng.reply);
    const joined = lines.filter((l) => l.type === 'delta').map((l) => l.text).join('');
    assert.equal(joined, eng.reply);
    const msgs = eng.calls[0].messages;
    assert.equal(msgs[0].role, 'user', 'приветствие ассистента в начале отброшено');
    assert.equal(msgs.length, 3);
    assert.match(String(msgs.at(-1)!.content), /<сегодня>\n- Индекс дня 72/);
  } finally {
    await s.close();
  }
});

test('лимит в час: четвёртый запрос — 429 с Retry-After; ошибка ИИ лимит не съедает', async () => {
  const eng = new FakeEngine();
  const s = await start(makeConfig({ limitHour: 3 }), eng);
  try {
    eng.fail = new UpstreamError('сеть', 502);
    assert.equal((await post(s.base, '/v1/day', { context: CONTEXT, date: '20 декабря', facts: ['Индекс 60'] })).status, 502);
    eng.fail = null;
    for (let i = 0; i < 3; i++) assert.equal((await post(s.base, '/v1/day', { context: CONTEXT, date: '20 декабря', facts: ['Индекс 60'] })).status, 200);
    const r = await post(s.base, '/v1/day', { context: CONTEXT, date: '20 декабря', facts: ['Индекс 60'] });
    assert.equal(r.status, 429);
    const j = await r.json();
    assert.equal(j.error, 'rate_limited');
    assert.ok(j.retryAfter > 3000 && j.retryAfter <= 3600);
    assert.equal(r.headers.get('retry-after'), String(j.retryAfter));
  } finally {
    await s.close();
  }
});

test('ошибка в данных — 400 до списания лимита', async () => {
  const eng = new FakeEngine();
  const s = await start(makeConfig({ limitHour: 1 }), eng);
  try {
    let r = await post(s.base, '/v1/chat', { context: CONTEXT, messages: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }] });
    assert.equal(r.status, 400);
    r = await post(s.base, '/v1/portrait', { context: { ...CONTEXT, systems: [] } });
    assert.equal(r.status, 400);
    r = await post(s.base, '/v1/palm', { context: CONTEXT, dominant: 'right', images: { dominant: { mediaType: 'image/gif', data: fakeImage('a') } } });
    assert.equal(r.status, 400);
    assert.equal(eng.calls.length, 0);
    r = await post(s.base, '/v1/portrait', { context: CONTEXT });
    assert.equal(r.status, 200, 'лимит не был потрачен на ошибки');
  } finally {
    await s.close();
  }
});

test('ладонь: оба фото уходят в ИИ, но не в журнал; огромный запрос — 413', async () => {
  const eng = new FakeEngine();
  const logs: string[] = [];
  const s = await start(makeConfig(), eng, logs);
  try {
    const dom = fakeImage('A');
    const oth = fakeImage('B');
    const r = await post(s.base, '/v1/palm', {
      context: CONTEXT,
      dominant: 'left',
      images: { dominant: { mediaType: 'image/jpeg', data: `data:image/jpeg;base64,${dom}` }, other: { mediaType: 'image/png', data: oth } },
    });
    assert.equal(r.status, 200);
    const content = eng.calls[0].messages[0].content as { type: string; text?: string; source?: { data: string; media_type: string } }[];
    const images = content.filter((b) => b.type === 'image');
    assert.equal(images.length, 2);
    assert.equal(images[0].source!.data, dom);
    assert.equal(images[1].source!.media_type, 'image/png');
    assert.match(content[0].text!, /ведущая рука \(левая\)/);
    assert.match(content[2].text!, /другая рука \(правая\)/);
    await new Promise((res) => setTimeout(res, 20));
    assert.ok(logs.length > 0);
    for (const l of logs) {
      assert.ok(!l.includes(dom.slice(0, 50)) && !l.includes(oth.slice(0, 50)), 'фото не попадает в журнал');
      assert.ok(!l.includes('Анна'), 'имя не попадает в журнал');
    }
    const huge = await post(s.base, '/v1/palm', { context: CONTEXT, images: { dominant: { mediaType: 'image/jpeg', data: 'A'.repeat(17_000_000) } } });
    assert.equal(huge.status, 413);
  } finally {
    await s.close();
  }
});

test('отказ модели — 422 refused', async () => {
  const eng = new FakeEngine();
  eng.fail = new RefusedError('нет');
  const s = await start(makeConfig(), eng);
  try {
    const r = await post(s.base, '/v1/chat', { context: CONTEXT, messages: [{ role: 'user', content: 'вопрос' }] });
    assert.equal(r.status, 422);
    assert.equal((await r.json()).error, 'refused');
  } finally {
    await s.close();
  }
});

test('Уиджа: ответ чистится, запретные темы глушатся, карта необязательна', async () => {
  const eng = new FakeEngine();
  const s = await start(makeConfig(), eng);
  try {
    eng.reply = 'Да.';
    let j = await (await post(s.base, '/v1/ouija', { question: 'Будет ли удача?' })).json();
    assert.deepEqual([j.text, j.kind], ['ДА', 'yes']);
    eng.reply = 'смерть рядом';
    j = await (await post(s.base, '/v1/ouija', { question: 'Что меня ждёт?', context: CONTEXT })).json();
    assert.equal(j.text, 'ТУМАН СКРЫВАЕТ ОТВЕТ');
    assert.match(eng.calls[1].context, /Имя: Анна/);
    eng.reply = 'ждите весны, Анна!';
    j = await (await post(s.base, '/v1/ouija', { question: 'Когда?', history: [{ q: 'Привет', a: 'ДА' }] })).json();
    assert.deepEqual([j.text, j.kind], ['ЖДИТЕ ВЕСНЫ АННА', 'word']);
    assert.equal(eng.calls[2].messages.length, 3);
  } finally {
    await s.close();
  }
});

test('normalizeOuija', () => {
  assert.deepEqual(normalizeOuija('ПРОЩАЙ'), { text: 'ПРОЩАЙ', kind: 'goodbye' });
  assert.deepEqual(normalizeOuija('нет\nпотому что'), { text: 'НЕТ', kind: 'no' });
  assert.equal(normalizeOuija('Ёлка зажжётся').text, 'ЕЛКА ЗАЖЖЕТСЯ');
  assert.equal(normalizeOuija('болезнь отступит').text, 'ТУМАН СКРЫВАЕТ ОТВЕТ');
  assert.equal(normalizeOuija('адрес верный').text, 'АДРЕС ВЕРНЫЙ', 'короткие корни не ловят лишнее');
  assert.equal(normalizeOuija('...').text, 'ТУМАН');
  assert.ok(normalizeOuija('очень длинный ответ который никак не помещается на доску').text.length <= 34);
});

test('RateLimiter и AuthGuard на подставных часах', () => {
  let t = 0;
  const rl = new RateLimiter(2, 3, () => t);
  assert.ok(rl.take('k').ok);
  assert.ok(rl.take('k').ok);
  const s = rl.take('k');
  assert.equal(s.ok, false);
  assert.equal(s.retryAfter, 3600);
  t += 3600 * 1000;
  assert.ok(rl.take('k').ok);
  const d = rl.take('k');
  assert.equal(d.ok, false);
  assert.equal(d.remainingDay, 0);
  t += 23 * 3600 * 1000;
  assert.ok(rl.take('k').ok, 'через сутки окно сдвинулось');

  const g = new AuthGuard('secret-code', () => t, 3, 1000);
  assert.equal(g.check('ip', 'secret-code'), true);
  g.check('ip', 'x');
  g.check('ip', 'y');
  g.check('ip', 'z');
  assert.ok(g.blocked('ip') > 0);
  t += 1001;
  assert.equal(g.blocked('ip'), 0);
});

const PAIR = {
  names: ['Анна', 'Борис'],
  relation: 'Любовь и брак',
  sections: [
    { title: 'Индекс', facts: ['68/100 — Сильный союз'] },
    { title: 'Астрология', facts: ['Солнце в гармонии с Луной'] },
  ],
};
const HOME = {
  kind: 'Квартира',
  residents: ['Анна'],
  sections: [{ title: 'Летящие звёзды', facts: ['Период 8, фасад — юг'] }],
};

test('пара и дом: свои инструкции и данные; фото плана — только на /v1/home-plan', async () => {
  const eng = new FakeEngine();
  const logs: string[] = [];
  const s = await start(makeConfig(), eng, logs);
  try {
    let r = await post(s.base, '/v1/pair', { context: PAIR });
    assert.equal(r.status, 200);
    assert.match(eng.calls[0].system, /портрет пары/);
    assert.match(eng.calls[0].context, /Пара: Анна и Борис/);
    assert.match(eng.calls[0].context, /Сильный союз/);

    r = await post(s.base, '/v1/pair', { context: { ...PAIR, names: ['Анна'] } });
    assert.equal(r.status, 400);

    r = await post(s.base, '/v1/home', { context: HOME });
    assert.equal(r.status, 200);
    assert.match(eng.calls[1].system, /фэн-шуй/);
    assert.match(eng.calls[1].context, /Жильцы: Анна/);
    assert.equal(typeof eng.calls[1].messages[0].content, 'string');

    const plan = fakeImage('P');
    r = await post(s.base, '/v1/home', { context: HOME, image: { mediaType: 'image/jpeg', data: plan } });
    assert.equal(r.status, 400, 'обычный маршрут не принимает фото');
    r = await post(s.base, '/v1/home-plan', { context: HOME });
    assert.equal(r.status, 400, 'без фото — ошибка');
    r = await post(s.base, '/v1/home-plan?stream=1', { context: HOME, image: { mediaType: 'image/jpeg', data: plan } });
    assert.equal(r.status, 200);
    const text = await r.text();
    assert.match(text, /"type":"done"/);
    const content = eng.calls[2].messages[0].content as { type: string; source?: { data: string } }[];
    assert.equal(content.filter((b) => b.type === 'image')[0].source!.data, plan);
    assert.equal(eng.calls.length, 3);
    await new Promise((res) => setTimeout(res, 20));
    for (const l of logs) assert.ok(!l.includes(plan.slice(0, 50)) && !l.includes('Борис'), 'фото и имена не попадают в журнал');
  } finally {
    await s.close();
  }
});
