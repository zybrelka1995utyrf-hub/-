import { createHash, timingSafeEqual } from 'node:crypto';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export interface LimitState {
  ok: boolean;
  remainingHour: number;
  remainingDay: number;
  /** Через сколько секунд освободится место (если ok = false) */
  retryAfter: number;
}

/**
 * Скользящие окна «в час» и «в сутки». Память процесса: после перезапуска
 * сервера счётчики обнуляются — для личного сервера этого достаточно.
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private perHour: number,
    private perDay: number,
    private now: () => number = Date.now,
  ) {}

  private prune(key: string): number[] {
    const t = this.now();
    const list = (this.hits.get(key) ?? []).filter((x) => t - x < DAY);
    this.hits.set(key, list);
    return list;
  }

  peek(key: string): LimitState {
    const t = this.now();
    const list = this.prune(key);
    const inHour = list.filter((x) => t - x < HOUR);
    const remainingHour = Math.max(0, this.perHour - inHour.length);
    const remainingDay = Math.max(0, this.perDay - list.length);
    let retryAfter = 0;
    if (remainingDay === 0) retryAfter = Math.ceil((list[list.length - this.perDay] + DAY - t) / 1000);
    else if (remainingHour === 0) retryAfter = Math.ceil((inHour[inHour.length - this.perHour] + HOUR - t) / 1000);
    return { ok: remainingHour > 0 && remainingDay > 0, remainingHour, remainingDay, retryAfter: Math.max(1, retryAfter) };
  }

  /** Проверить и, если можно, засчитать запрос */
  take(key: string): LimitState {
    const s = this.peek(key);
    if (!s.ok) return s;
    this.hits.get(key)!.push(this.now());
    return { ...s, remainingHour: s.remainingHour - 1, remainingDay: s.remainingDay - 1 };
  }

  /** Вернуть запрос, который не дошёл до ИИ (ошибка сети, отказ сервиса) */
  refund(key: string) {
    const list = this.hits.get(key);
    if (list?.length) list.pop();
  }
}

/** Защита от подбора кода: после 10 неверных попыток за 15 минут IP блокируется на 15 минут. */
export class AuthGuard {
  private fails = new Map<string, number[]>();
  private digest: Buffer;

  constructor(
    code: string,
    private now: () => number = Date.now,
    private maxFails = 10,
    private windowMs = 15 * 60 * 1000,
  ) {
    this.digest = createHash('sha256').update(code.normalize('NFC')).digest();
  }

  blocked(ip: string): number {
    const t = this.now();
    const list = (this.fails.get(ip) ?? []).filter((x) => t - x < this.windowMs);
    this.fails.set(ip, list);
    if (list.length < this.maxFails) return 0;
    return Math.max(1, Math.ceil((list[list.length - this.maxFails] + this.windowMs - t) / 1000));
  }

  check(ip: string, given: string | undefined): boolean {
    const d = createHash('sha256').update(given ?? '').digest();
    const ok = timingSafeEqual(d, this.digest);
    if (!ok) {
      const list = this.fails.get(ip) ?? [];
      list.push(this.now());
      this.fails.set(ip, list);
      if (this.fails.size > 10_000) this.fails.clear();
    }
    return ok;
  }
}
