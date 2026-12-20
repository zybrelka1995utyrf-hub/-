import { createServer } from 'node:http';
import { AnthropicEngine } from './ai.js';
import { createHandler, VERSION } from './app.js';
import { loadConfig } from './config.js';

let config;
try {
  config = loadConfig();
} catch (e) {
  console.error(`[config] ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}

const engine = config.aiConfigured ? new AnthropicEngine(config) : null;
const server = createServer(createHandler({ config, engine }));
server.requestTimeout = 6 * 60 * 1000;
server.headersTimeout = 30 * 1000;

server.listen(config.port, () => {
  console.log(`«Созвездие» ИИ-сервер ${VERSION} слушает порт ${config.port}`);
  console.log(config.aiConfigured ? `ИИ включён, модель: ${config.model}` : 'Ключ ИИ не задан — сервер отвечает, приложение работает в демо-режиме');
  console.log(`Лимиты: ${config.limitHour} в час, ${config.limitDay} в сутки`);
});

const stop = () => server.close(() => process.exit(0));
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
