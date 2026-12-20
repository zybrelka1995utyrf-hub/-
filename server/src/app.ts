import type { IncomingMessage, ServerResponse } from 'node:http';
import type Anthropic from '@anthropic-ai/sdk';
import type { Config } from './config.js';
import { RefusedError, UpstreamError, type AiEngine, type GenRequest, type Task } from './ai.js';
import { AuthGuard, RateLimiter, type LimitState } from './limits.js';
import { SYSTEM, normalizeOuija, renderContext, renderHome, renderPair } from './prompts.js';
import { BadRequest, cleanText, parseChat, parseContext, parseFacts, parseHomeContext, parseImage, parsePairContext } from './validate.js';

export const VERSION = '1.0.0';

class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

const SMALL_BODY = 256 * 1024;
const PALM_BODY = 16 * 1024 * 1024;

function readJson(req: IncomingMessage, limit: number): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers['content-length'] ?? 0);
    if (declared > limit) {
      reject(new HttpError(413, 'too_large', 'Запрос слишком большой.'));
      req.resume();
      return;
    }
    const chunks: Buffer[] = [];
    let size = 0;
    let failed = false;
    req.on('data', (c: Buffer) => {
      if (failed) return;
      size += c.length;
      if (size > limit) {
        failed = true;
        reject(new HttpError(413, 'too_large', 'Запрос слишком большой.'));
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (failed) return;
      try {
        const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        chunks.length = 0; // фото не задерживаем в памяти дольше нужного
        if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error('not an object');
        resolve(v as Record<string, unknown>);
      } catch {
        reject(new HttpError(400, 'bad_request', 'Тело запроса — не JSON-объект.'));
      }
    });
    req.on('error', () => reject(new HttpError(400, 'bad_request', 'Обрыв при чтении запроса.')));
  });
}

function send(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  if (res.headersSent) return;
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(data);
}

const limitsBody = (s: LimitState) => ({ remainingHour: s.remainingHour, remainingDay: s.remainingDay });

export interface Deps {
  config: Config;
  engine: AiEngine | null;
  now?: () => number;
  log?: (line: string) => void;
}

export function createHandler({ config, engine, now = Date.now, log = (l) => console.log(l) }: Deps) {
  const limiter = new RateLimiter(config.limitHour, config.limitDay, now);
  const guard = new AuthGuard(config.accessCode, now);

  const clientIp = (req: IncomingMessage) => {
    const fwd = req.headers['x-forwarded-for'];
    if (config.trustProxy && typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
    return req.socket.remoteAddress ?? 'unknown';
  };

  /** Код приходит закодированным через encodeURIComponent: в заголовках HTTP нельзя кириллицу */
  const givenCode = (req: IncomingMessage) => {
    const auth = req.headers.authorization;
    let raw: string | undefined;
    if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) raw = auth.slice(7).trim();
    else if (typeof req.headers['x-access-code'] === 'string') raw = req.headers['x-access-code'].trim();
    if (raw === undefined) return undefined;
    try {
      return decodeURIComponent(raw).normalize('NFC');
    } catch {
      return raw;
    }
  };

  function authorize(req: IncomingMessage) {
    const ip = clientIp(req);
    const wait = guard.blocked(ip);
    if (wait) throw new HttpError(429, 'auth_blocked', 'Слишком много неверных попыток кода. Подождите и попробуйте снова.', { retryAfter: wait });
    if (!guard.check(ip, givenCode(req))) throw new HttpError(401, 'unauthorized', 'Неверный код доступа. Проверьте его в настройках приложения.');
  }

  /** Собрать запрос к ИИ по маршруту; ошибки данных — до списания лимита */
  function build(task: Task, body: Record<string, unknown>, withPlan = false): { gen: GenRequest; post?: (t: string) => Record<string, unknown> } {
    if (task === 'pair') {
      const pc = parsePairContext(body.context);
      return {
        gen: { task, system: SYSTEM.pair, context: renderPair(pc), messages: [{ role: 'user', content: `Составь портрет пары: ${pc.names[0]} и ${pc.names[1]}.` }] },
      };
    }
    if (task === 'home') {
      const hc = parseHomeContext(body.context);
      const ask = `Сделай разбор помещения (${hc.kind}).`;
      if (!withPlan) {
        if (body.image != null) throw new BadRequest('Фото плана отправляется на маршрут /v1/home-plan.');
        return { gen: { task, system: SYSTEM.home, context: renderHome(hc), messages: [{ role: 'user', content: ask }] } };
      }
      const img = parseImage(body.image, 'план');
      return {
        gen: {
          task,
          system: SYSTEM.home,
          context: renderHome(hc),
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: 'Фото плана помещения (сетка 3×3 в расчёте наложена на него пользователем):' },
                { type: 'image', source: { type: 'base64', media_type: img.mediaType, data: img.data } },
                { type: 'text', text: ask },
              ],
            },
          ],
        },
      };
    }
    if (task === 'ouija') {
      const question = cleanText(body.question, 300, 'вопрос');
      let context = '<карта>нет данных</карта>';
      if (body.context != null) context = renderContext(parseContext(body.context));
      const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
      const messages: Anthropic.Beta.BetaMessageParam[] = [];
      for (const h of history) {
        if (typeof h !== 'object' || h === null) continue;
        const q = cleanText((h as Record<string, unknown>).q, 300, 'вопрос', false);
        const a = cleanText((h as Record<string, unknown>).a, 60, 'ответ', false);
        if (q && a) messages.push({ role: 'user', content: q }, { role: 'assistant', content: a });
      }
      messages.push({ role: 'user', content: question });
      return { gen: { task, system: SYSTEM.ouija, context, messages }, post: (t) => normalizeOuija(t) };
    }

    const ctx = parseContext(body.context);
    const context = renderContext(ctx);

    if (task === 'portrait') {
      return {
        gen: { task, system: SYSTEM.portrait, context, messages: [{ role: 'user', content: `Составь глубокий портрет для: ${ctx.name}.` }] },
      };
    }
    if (task === 'chat') {
      const turns = parseChat(body.messages);
      const today = body.today == null ? [] : parseFacts(body.today, 'данные дня');
      const messages: Anthropic.Beta.BetaMessageParam[] = turns.map((t) => ({ role: t.role, content: t.content }));
      if (today.length) {
        const last = messages[messages.length - 1];
        last.content = `${last.content as string}\n\n<сегодня>\n${today.map((f) => `- ${f}`).join('\n')}\n</сегодня>`;
      }
      return { gen: { task, system: SYSTEM.chat, context, messages } };
    }
    if (task === 'day') {
      const date = cleanText(body.date, 60, 'дата');
      const facts = parseFacts(body.facts, 'факторы дня', 60);
      return {
        gen: {
          task,
          system: SYSTEM.day,
          context,
          messages: [{ role: 'user', content: `Прогноз на ${date}.\n${facts.map((f) => `- ${f}`).join('\n')}` }],
        },
      };
    }
    // palm
    const dominant = body.dominant === 'left' ? 'левая' : 'правая';
    const other = dominant === 'левая' ? 'правая' : 'левая';
    const imgs = (body.images ?? {}) as Record<string, unknown>;
    const a = parseImage(imgs.dominant, 'ведущая рука');
    const b = parseImage(imgs.other, 'другая рука');
    return {
      gen: {
        task,
        system: SYSTEM.palm,
        context,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: `Фото 1 — ведущая рука (${dominant}):` },
              { type: 'image', source: { type: 'base64', media_type: a.mediaType, data: a.data } },
              { type: 'text', text: `Фото 2 — другая рука (${other}):` },
              { type: 'image', source: { type: 'base64', media_type: b.mediaType, data: b.data } },
              { type: 'text', text: `Сделай разбор ладоней для: ${ctx.name}.` },
            ],
          },
        ],
      },
    };
  }

  async function runTask(task: Task, req: IncomingMessage, res: ServerResponse, url: URL, withPlan = false) {
    authorize(req);
    if (!config.aiConfigured || !engine) {
      throw new HttpError(503, 'ai_unavailable', 'На сервере не настроен ключ ИИ — приложение работает в демо-режиме.');
    }
    const body = await readJson(req, task === 'palm' || withPlan ? PALM_BODY : SMALL_BODY);
    const { gen, post } = build(task, body, withPlan);
    // Тело больше не нужно: для ладони и плана там были фото
    for (const k of Object.keys(body)) delete body[k];

    const key = 'code';
    const lim = limiter.take(key);
    if (!lim.ok) {
      throw new HttpError(429, 'rate_limited', lim.remainingDay === 0 ? 'Дневной лимит запросов исчерпан.' : 'Лимит запросов в час исчерпан.', {
        retryAfter: lim.retryAfter,
        ...limitsBody(lim),
      });
    }
    const limitHeaders = {
      'X-RateLimit-Remaining-Hour': String(lim.remainingHour),
      'X-RateLimit-Remaining-Day': String(lim.remainingDay),
    };

    const abort = new AbortController();
    res.on('close', () => {
      if (!res.writableFinished) abort.abort();
    });

    const stream = url.searchParams.get('stream') === '1' && task !== 'ouija';
    if (!stream) {
      try {
        const r = await engine.generate(gen, undefined, abort.signal);
        send(res, 200, { ...(post ? post(r.text) : { text: r.text }), truncated: r.truncated, limits: limitsBody(lim) }, limitHeaders);
      } catch (e) {
        if (!(e instanceof RefusedError)) limiter.refund(key);
        throw e;
      }
      return;
    }

    res.writeHead(200, {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
      ...limitHeaders,
    });
    const line = (o: unknown) => res.write(`${JSON.stringify(o)}\n`);
    line({ type: 'meta', limits: limitsBody(lim) });
    try {
      const r = await engine.generate(gen, (d) => line({ type: 'delta', text: d }), abort.signal);
      line({ type: 'done', text: r.text, truncated: r.truncated });
    } catch (e) {
      if (!(e instanceof RefusedError)) limiter.refund(key);
      const { code, message } = describe(e);
      line({ type: 'error', error: code, message });
    }
    res.end();
  }

  function describe(e: unknown): { status: number; code: string; message: string; extra?: Record<string, unknown> } {
    if (e instanceof HttpError) return { status: e.status, code: e.code, message: e.message, extra: e.extra };
    if (e instanceof BadRequest) return { status: 400, code: 'bad_request', message: e.message };
    if (e instanceof RefusedError) return { status: 422, code: 'refused', message: 'ИИ не стал отвечать на этот запрос. Попробуйте сформулировать иначе.' };
    if (e instanceof UpstreamError) return { status: e.status === 499 ? 499 : e.status, code: 'upstream', message: e.message };
    return { status: 500, code: 'internal', message: 'Внутренняя ошибка сервера.' };
  }

  return async function handler(req: IncomingMessage, res: ServerResponse) {
    const started = now();
    res.setHeader('Access-Control-Allow-Origin', config.corsOrigin);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Access-Code');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'X-RateLimit-Remaining-Hour, X-RateLimit-Remaining-Day, Retry-After');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const url = new URL(req.url ?? '/', 'http://localhost');
    // В журнал — только метод, путь, статус и время. Ни данных карты, ни фото.
    res.once('finish', () => log(`${req.method} ${url.pathname} ${res.statusCode} ${now() - started}ms`));
    try {
      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }
      if (req.method === 'GET' && (url.pathname === '/health' || url.pathname === '/')) {
        const out: Record<string, unknown> = { ok: true, service: 'sozvezdie', version: VERSION, ai: config.aiConfigured && !!engine };
        if (givenCode(req) !== undefined) {
          const ip = clientIp(req);
          const wait = guard.blocked(ip);
          if (wait) throw new HttpError(429, 'auth_blocked', 'Слишком много неверных попыток кода. Подождите и попробуйте снова.', { retryAfter: wait });
          out.auth = guard.check(ip, givenCode(req));
          if (out.auth) {
            const s = limiter.peek('code');
            out.limits = { perHour: config.limitHour, perDay: config.limitDay, ...limitsBody(s) };
          }
        }
        send(res, 200, out);
        return;
      }
      const m = /^\/v1\/(portrait|chat|day|palm|ouija|pair|home|home-plan)$/.exec(url.pathname);
      if (m && req.method === 'POST') {
        if (m[1] === 'home-plan') await runTask('home', req, res, url, true);
        else await runTask(m[1] as Task, req, res, url);
        return;
      }
      throw new HttpError(404, 'not_found', 'Нет такого адреса.');
    } catch (e) {
      const d = describe(e);
      if (d.code === 'internal') log(`[error] ${e instanceof Error ? e.stack : String(e)}`);
      const headers: Record<string, string> = {};
      if (typeof d.extra?.retryAfter === 'number') headers['Retry-After'] = String(d.extra.retryAfter);
      send(res, d.status, { error: d.code, message: d.message, ...(d.extra ?? {}) }, headers);
    }
  };
}
