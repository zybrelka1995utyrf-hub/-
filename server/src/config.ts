/** Настройки сервера из переменных окружения. */

export interface Config {
  port: number;
  /** Ключ Anthropic есть — работает ИИ; нет — приложение уходит в демо-режим */
  aiConfigured: boolean;
  /** Код доступа, который вводится в настройках приложения */
  accessCode: string;
  model: string;
  /** Серверный резерв при отказе модели: 'default' или выключен */
  fallbacks: 'default' | 'off';
  limitHour: number;
  limitDay: number;
  /** Брать IP клиента из X-Forwarded-For (за прокси хостинга) */
  trustProxy: boolean;
  /** Разрешённые источники для браузерной версии (CORS); '*' — любые */
  corsOrigin: string;
}

const int = (v: string | undefined, def: number, min: number, max: number) => {
  const n = v == null || v === '' ? def : Number.parseInt(v, 10);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const accessCode = (env.ACCESS_CODE ?? '').trim();
  if (accessCode.length < 6) {
    throw new Error(
      'ACCESS_CODE не задан или короче 6 символов. Придумайте длинный код (например, 4 случайных слова) и задайте его в переменной окружения ACCESS_CODE.',
    );
  }
  const hasKey = Boolean(
    (env.ANTHROPIC_API_KEY ?? '').trim() || (env.ANTHROPIC_AUTH_TOKEN ?? '').trim() || env.ANTHROPIC_PROFILE,
  );
  return {
    port: int(env.PORT, 8787, 1, 65535),
    aiConfigured: hasKey && env.AI_DISABLED !== '1',
    accessCode,
    model: (env.AI_MODEL ?? '').trim() || 'claude-opus-5-5',
    fallbacks: env.AI_FALLBACKS === 'off' ? 'off' : 'default',
    limitHour: int(env.LIMIT_PER_HOUR, 30, 1, 10_000),
    limitDay: int(env.LIMIT_PER_DAY, 100, 1, 100_000),
    trustProxy: env.TRUST_PROXY === '1' || env.TRUST_PROXY === 'true',
    corsOrigin: (env.CORS_ORIGIN ?? '').trim() || '*',
  };
}
