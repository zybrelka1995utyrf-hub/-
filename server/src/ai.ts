import Anthropic from '@anthropic-ai/sdk';
import type { Config } from './config.js';

export type Task = 'portrait' | 'chat' | 'day' | 'palm' | 'ouija' | 'pair' | 'home';

export interface GenRequest {
  task: Task;
  /** Неизменная инструкция (кешируется) */
  system: string;
  /** Карта человека (кешируется вместе с инструкцией) */
  context: string;
  messages: Anthropic.Beta.BetaMessageParam[];
}

export interface GenResult {
  text: string;
  /** Ответ прерван лимитом длины — текст может быть неполным */
  truncated: boolean;
}

/** Модель отказалась отвечать по правилам безопасности */
export class RefusedError extends Error {}
/** Сервис ИИ недоступен (ключ, лимиты аккаунта, сеть) — это не вина пользователя */
export class UpstreamError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

export interface AiEngine {
  generate(req: GenRequest, onDelta?: (text: string) => void, signal?: AbortSignal): Promise<GenResult>;
}

/** Сколько думать и сколько писать для каждой задачи */
const TASK: Record<Task, { maxTokens: number; effort: 'low' | 'medium' | 'high' }> = {
  portrait: { maxTokens: 32000, effort: 'medium' },
  palm: { maxTokens: 24000, effort: 'medium' },
  pair: { maxTokens: 24000, effort: 'medium' },
  home: { maxTokens: 24000, effort: 'medium' },
  chat: { maxTokens: 8000, effort: 'low' },
  day: { maxTokens: 6000, effort: 'low' },
  ouija: { maxTokens: 3000, effort: 'low' },
};

/** Модели, у которых есть серверный резерв на случай отказа */
const FALLBACK_MODELS = /^claude-(opus-5|opus-5-5|fable-5(-\d)?|sonnet-5-5)$/;

export class AnthropicEngine implements AiEngine {
  private client = new Anthropic({ maxRetries: 2, timeout: 5 * 60 * 1000 });

  constructor(private cfg: Pick<Config, 'model' | 'fallbacks'>) {}

  async generate(req: GenRequest, onDelta?: (text: string) => void, signal?: AbortSignal): Promise<GenResult> {
    const t = TASK[req.task];
    const useFallback = this.cfg.fallbacks === 'default' && FALLBACK_MODELS.test(this.cfg.model);
    try {
      const stream = this.client.beta.messages.stream(
        {
          model: this.cfg.model,
          max_tokens: t.maxTokens,
          output_config: { effort: t.effort },
          system: [
            { type: 'text', text: req.system },
            // Инструкция + карта — общий префикс для всех запросов о человеке
            { type: 'text', text: req.context, cache_control: { type: 'ephemeral' } },
          ],
          messages: req.messages,
          ...(useFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
        },
        { signal },
      );
      if (onDelta) stream.on('text', (delta) => onDelta(delta));
      const msg = await stream.finalMessage();
      if (msg.stop_reason === 'refusal') {
        throw new RefusedError('Модель отказалась отвечать на этот запрос.');
      }
      const text = msg.content
        .map((b) => (b.type === 'text' ? b.text : ''))
        .join('')
        .trim();
      if (!text) throw new UpstreamError('Пустой ответ от ИИ.');
      return { text, truncated: msg.stop_reason === 'max_tokens' };
    } catch (e) {
      if (e instanceof RefusedError || e instanceof UpstreamError) throw e;
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
        throw new UpstreamError('Ключ Anthropic на сервере неверный или отозван.', 503);
      }
      if (e instanceof Anthropic.RateLimitError) {
        throw new UpstreamError('Сервис ИИ сейчас перегружен или исчерпан лимит аккаунта. Попробуйте позже.', 503);
      }
      if (e instanceof Anthropic.BadRequestError) {
        throw new UpstreamError(`Сервис ИИ не принял запрос: ${e.message}`, 502);
      }
      if (e instanceof Anthropic.APIUserAbortError) throw new UpstreamError('Запрос отменён.', 499);
      if (e instanceof Anthropic.APIError) {
        throw new UpstreamError(`Сервис ИИ ответил ошибкой${e.status ? ` ${e.status}` : ''}. Попробуйте позже.`, 502);
      }
      throw new UpstreamError('Не удалось связаться с сервисом ИИ.', 502);
    }
  }
}
