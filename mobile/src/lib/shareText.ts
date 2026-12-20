/** Тексты для «Поделиться». Только имена и выводы, без дат и мест рождения. Модуль чистый — его проверяют тесты. */
import { RELATIONS, type CompatResult } from '@/engine/compat';
import { SECTOR_NAMES, type SpaceAnalysis } from '@/engine/fengshui';

const FOOTER = '— «Созвездие». Для самопознания и размышлений, не научный прогноз.';

export function pairShareText(c: CompatResult): string {
  const lines = [
    `${c.names[0]} и ${c.names[1]} · ${RELATIONS[c.relation].label}`,
    `Индекс ${c.index}/100 — «${c.label}»`,
    '',
    c.summary,
    '',
    ...c.spheres.map((s) => `${s.icon} ${s.label}: ${s.score}`),
  ];
  if (c.strengths.length) lines.push('', 'Опоры пары:', ...c.strengths.slice(0, 3).map((f) => `• ${f.title}`));
  if (c.growth.length) lines.push('', 'Зоны роста:', ...c.growth.map((g) => `• ${g.title}: ${g.text}`));
  lines.push('', FOOTER);
  return lines.join('\n');
}

export function spaceShareText(name: string, a: SpaceAnalysis): string {
  const best = [...a.sectors].sort((x, y) => y.score - x.score).slice(0, 2);
  const worst = a.sectors.filter((s) => s.score < 0).sort((x, y) => x.score - y.score).slice(0, 2);
  const lines = [`Фэн-шуй: ${name}`, '', ...a.summary.map((s) => `• ${s}`)];
  if (a.chart) {
    lines.push('', `Сильные сектора: ${best.map((s) => SECTOR_NAMES[s.sector].toLowerCase()).join(', ')}.`);
    if (worst.length) lines.push(`Нужна забота: ${worst.map((s) => `${SECTOR_NAMES[s.sector].toLowerCase()}${s.practical[0] ? ` (${s.practical[0]})` : ''}`).join('; ')}.`);
  }
  if (a.roomNotes.length) lines.push('', 'Комнаты:', ...a.roomNotes.slice(0, 5).map((n) => `• ${n.replace(/^[✓!]\s*/, '')}`));
  lines.push('', FOOTER);
  return lines.join('\n');
}

/** Markdown из ИИ-ответа → простой текст для мессенджера */
export function plainFromMarkdown(md: string): string {
  return md
    .replace(/^#{1,6}\s+(.*)$/gm, (_, t: string) => t.toUpperCase())
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1$2')
    .replace(/^[ \t]*[-*][ \t]+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
