/** Связь с ИИ-сервером «Созвездия». */
import { Platform } from 'react-native';
import { fetch as expoFetch } from 'expo/fetch';

export interface AiServer {
  url: string;
  code: string;
}

export interface Limits {
  remainingHour: number;
  remainingDay: number;
}

export type AiErrorCode =
  | 'not_configured'
  | 'unreachable'
  | 'ai_unavailable'
  | 'unauthorized'
  | 'auth_blocked'
  | 'rate_limited'
  | 'refused'
  | 'bad_request'
  | 'too_large'
  | 'upstream'
  | 'aborted'
  | 'internal';

export class AiError extends Error {
  constructor(
    public code: AiErrorCode,
    message: string,
    public retryAfter?: number,
  ) {
    super(message);
  }
  /** Ошибки, при которых честно показать демо-ответ, а не просто ошибку */
  get demoFallback() {
    return this.code === 'not_configured' || this.code === 'unreachable' || this.code === 'ai_unavailable' || this.code === 'upstream';
  }
}

export const normalizeUrl = (u: string) => {
  let s = u.trim().replace(/\/+$/, '');
  if (s && !/^https?:\/\//i.test(s)) s = `${/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(s) ? 'http' : 'https'}://${s}`;
  return s;
};

const headers = (srv: AiServer) => ({
  'Content-Type': 'application/json',
  // В заголовках HTTP нельзя кириллицу — сервер раскодирует обратно
  Authorization: `Bearer ${encodeURIComponent(srv.code.trim().normalize('NFC'))}`,
});

export function waitText(sec?: number) {
  if (!sec) return '';
  if (sec < 90) return `через ${sec} с`;
  const m = Math.round(sec / 60);
  if (m < 90) return `через ${m} мин`;
  return `через ${Math.round(m / 60)} ч`;
}

async function toError(res: Response): Promise<AiError> {
  let body: { error?: string; message?: string; retryAfter?: number } = {};
  try {
    body = await res.json();
  } catch {
    // не JSON — например, страница ошибки хостинга
  }
  const code = (body.error as AiErrorCode) ?? (res.status === 404 ? 'unreachable' : 'upstream');
  let msg = body.message ?? `Сервер ответил ошибкой ${res.status}.`;
  if (code === 'unreachable') msg = 'По этому адресу нет сервера «Созвездия». Проверьте адрес в настройках.';
  if ((code === 'rate_limited' || code === 'auth_blocked') && body.retryAfter) msg += ` Можно снова ${waitText(body.retryAfter)}.`;
  return new AiError(code, msg, body.retryAfter);
}

export interface Health {
  reachable: boolean;
  ai: boolean;
  auth?: boolean;
  limits?: Limits & { perHour: number; perDay: number };
  error?: string;
}

export async function checkHealth(srv: AiServer, timeoutMs = 10000): Promise<Health> {
  const url = normalizeUrl(srv.url);
  if (!url) return { reachable: false, ai: false, error: 'Адрес сервера не указан.' };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${url}/health`, { headers: srv.code ? headers(srv) : {}, signal: ctrl.signal });
    if (!res.ok) {
      const e = await toError(res);
      return { reachable: res.status !== 404, ai: false, error: e.message };
    }
    const j = await res.json();
    if (j?.service !== 'sozvezdie') return { reachable: false, ai: false, error: 'По этому адресу отвечает другой сервер.' };
    return { reachable: true, ai: !!j.ai, auth: j.auth, limits: j.limits };
  } catch {
    return { reachable: false, ai: false, error: ctrl.signal.aborted ? 'Сервер не ответил за 10 секунд.' : 'Не удалось подключиться к серверу.' };
  } finally {
    clearTimeout(t);
  }
}

export interface CallOpts {
  onDelta?: (fullSoFar: string) => void;
  signal?: AbortSignal;
}

/** Обычный запрос: ответ целиком */
export async function callAi<T = { text: string; truncated?: boolean; limits?: Limits }>(
  srv: AiServer,
  path: string,
  body: unknown,
  opts: CallOpts = {},
): Promise<T> {
  const url = normalizeUrl(srv.url);
  if (!url || !srv.code.trim()) throw new AiError('not_configured', 'ИИ-сервер не настроен.');
  let res: Response;
  try {
    res = await fetch(`${url}${path}`, { method: 'POST', headers: headers(srv), body: JSON.stringify(body), signal: opts.signal });
  } catch {
    if (opts.signal?.aborted) throw new AiError('aborted', 'Запрос отменён.');
    throw new AiError('unreachable', 'Сервер недоступен.');
  }
  if (!res.ok) throw await toError(res);
  return (await res.json()) as T;
}

type StreamFetch = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  body: ReadableStream<Uint8Array> | null;
  json: () => Promise<unknown>;
  text: () => Promise<string>;
}>;

/** Потоковый запрос: текст приходит частями (NDJSON) */
export async function streamAi(
  srv: AiServer,
  path: string,
  body: unknown,
  opts: CallOpts = {},
): Promise<{ text: string; truncated: boolean; limits?: Limits }> {
  const url = normalizeUrl(srv.url);
  if (!url || !srv.code.trim()) throw new AiError('not_configured', 'ИИ-сервер не настроен.');
  const f = (Platform.OS === 'web' ? globalThis.fetch : expoFetch) as unknown as StreamFetch;
  let res: Awaited<ReturnType<StreamFetch>>;
  try {
    res = await f(`${url}${path}${path.includes('?') ? '&' : '?'}stream=1`, {
      method: 'POST',
      headers: headers(srv),
      body: JSON.stringify(body),
      signal: opts.signal,
    });
  } catch {
    if (opts.signal?.aborted) throw new AiError('aborted', 'Запрос отменён.');
    throw new AiError('unreachable', 'Сервер недоступен.');
  }
  if (!res.ok) throw await toError(res as unknown as Response);

  let acc = '';
  let limits: Limits | undefined;
  let done: { text: string; truncated: boolean } | null = null;
  const handle = (line: string) => {
    if (!line.trim()) return;
    let ev: { type: string; text?: string; truncated?: boolean; limits?: Limits; error?: AiErrorCode; message?: string };
    try {
      ev = JSON.parse(line);
    } catch {
      return;
    }
    if (ev.type === 'meta') limits = ev.limits;
    else if (ev.type === 'delta' && ev.text) {
      acc += ev.text;
      opts.onDelta?.(acc);
    } else if (ev.type === 'done') done = { text: ev.text ?? acc, truncated: !!ev.truncated };
    else if (ev.type === 'error') throw new AiError(ev.error ?? 'upstream', ev.message ?? 'Ошибка ИИ.');
  };

  try {
    const reader = res.body?.getReader();
    if (reader) {
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done: end } = await reader.read();
        if (end) break;
        buf += dec.decode(value, { stream: true });
        let i: number;
        while ((i = buf.indexOf('\n')) >= 0) {
          handle(buf.slice(0, i));
          buf = buf.slice(i + 1);
        }
      }
      handle(buf + dec.decode());
    } else {
      for (const l of (await res.text()).split('\n')) handle(l);
    }
  } catch (e) {
    if (e instanceof AiError) throw e;
    if (opts.signal?.aborted) throw new AiError('aborted', 'Запрос отменён.');
    throw new AiError('unreachable', 'Связь с сервером прервалась.');
  }
  if (!done) throw new AiError('unreachable', 'Ответ оборвался. Попробуйте ещё раз.');
  const final = done as { text: string; truncated: boolean };
  return { ...final, limits };
}
