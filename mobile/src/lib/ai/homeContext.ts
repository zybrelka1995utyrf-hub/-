/**
 * Что уходит на ИИ-сервер для разбора дома: расчёты фэн-шуй, разметка комнат и имена жильцов (первое слово).
 * Без адресов, дат рождения и названия помещения. Фото плана — только отдельной галочкой (не здесь).
 */
import { ROOM_TYPES, SECTOR_NAMES, STAR_INFO, STATUS_NAMES, type SpaceAnalysis } from '@/engine/fengshui';
import { safeFirstName } from './context';

export interface HomeAiContext {
  kind: string;
  facing: string | null;
  chart: string | null;
  formations: string[];
  warnings: string[];
  annual: string;
  sectors: { sector: string; rooms: string[]; stars: string; score: number; notes: string[] }[];
  residents: { name: string; kua: number; group: string; good: string[]; bad: string[] }[];
  shared: string[];
  roomNotes: string[];
}

const room = (k: string) => ROOM_TYPES.find((r) => r.key === k)?.label ?? k;
const clip = (s: string, n = 300) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function buildHomeContext(a: SpaceAnalysis, kindLabel: string): HomeAiContext {
  const ch = a.chart;
  return {
    kind: kindLabel,
    facing: ch ? `${SECTOR_NAMES[ch.facing.palace]}, гора ${ch.facing.name}; тыл — ${ch.sitting.name}` : null,
    chart: ch ? `Период ${ch.period} (${a.chartBasis === 'moved' ? 'по году въезда/ремонта' : 'по году постройки'})` : null,
    formations: ch ? ch.formations.map((f) => clip(`${f.title}: ${f.text}`)) : [],
    warnings: ch ? ch.warnings.map((w) => clip(w)) : [],
    annual: clip(a.summary[a.summary.length - 1]),
    sectors: a.sectors.map((s) => ({
      sector: SECTOR_NAMES[s.sector],
      rooms: s.rooms.map(room),
      stars: ch
        ? `гора ${s.mountain} (${STATUS_NAMES[s.mStatus]}), вода ${s.water} (${STATUS_NAMES[s.wStatus]}), базовая ${s.base}, годовая ${s.annual}, месячная ${s.monthly}`
        : `годовая ${s.annual}, месячная ${s.monthly}`,
      score: s.score,
      notes: s.notes.slice(0, 4).map((n) => clip(n)),
    })),
    residents: a.mansions.people.map((p) => ({
      name: safeFirstName(p.name),
      kua: p.kua,
      group: p.group === 'east' ? 'восточная' : 'западная',
      good: Object.entries(p.bySector).filter(([, v]) => v.type.good).sort((x, y) => y[1].score - x[1].score).map(([d, v]) => `${d} — ${v.type.name}`),
      bad: Object.entries(p.bySector).filter(([, v]) => !v.type.good).map(([d, v]) => `${d} — ${v.type.name}`),
    })),
    shared: a.mansions.shared.slice(0, 4).map((s) => `${s.dir}: сумма ${s.score}${s.allGood ? ', хорошо для всех' : ''}`),
    roomNotes: a.roomNotes.slice(0, 12).map((n) => clip(n)),
  };
}

/** Демо-разбор дома из готовых фрагментов расчёта */
export function demoHomeText(a: SpaceAnalysis): string {
  const best = [...a.sectors].sort((x, y) => y.score - x.score).slice(0, 2);
  const worst = [...a.sectors].sort((x, y) => x.score - y.score).filter((x) => x.score < 0).slice(0, 2);
  const parts = ['## Главное', a.summary.join('\n\n')];
  if (best.length && a.chart) {
    parts.push(
      '## Сильные места',
      best.map((s) => `- **${SECTOR_NAMES[s.sector]}** — ${s.title.toLowerCase()}: звезда горы ${s.mountain}, звезды воды ${s.water} (${STAR_INFO[s.water].name}). ${s.notes[0] ?? ''}`).join('\n'),
    );
  }
  if (worst.length) {
    parts.push(
      '## Где нужна забота',
      worst.map((s) => `- **${SECTOR_NAMES[s.sector]}**. ${s.practical.length ? `Практично: ${s.practical.join('; ')}.` : s.notes[0] ?? ''}${s.traditional.length ? ` По традиции: ${s.traditional[0]}.` : ''}`).join('\n'),
    );
  }
  if (a.roomNotes.length) parts.push('## Комнаты', a.roomNotes.slice(0, 6).map((n) => `- ${n.replace(/^[✓!]\s*/, '')}`).join('\n'));
  if (a.mansions.people.length) {
    parts.push(
      '## Жильцы',
      a.mansions.people
        .map((p) => {
          const top = Object.entries(p.bySector).sort((x, y) => y[1].score - x[1].score)[0];
          return `- **${p.name}** (Гуа ${p.kua}): лучшее направление — ${top[0]} (${top[1].type.name}). Изголовье кровати и взгляд за рабочим столом — в эту сторону.`;
        })
        .join('\n'),
    );
  }
  parts.push('## Итог', 'Начните с практичного: свет, порядок, свободный вход и удобная расстановка. Традиционные «средства» — по желанию, без покупок «на удачу».');
  return parts.join('\n\n');
}

/** Тело запроса /v1/home(-plan): разделы с фактами, как ждёт сервер */
export function homePayload(a: SpaceAnalysis, kindLabel: string, baguaFacts: string[] = []) {
  const x = buildHomeContext(a, kindLabel);
  const sections = [
    { title: 'Летящие звёзды', facts: [x.facing ? `Фасад: ${x.facing}` : 'Азимут фасада не указан', x.chart ?? 'Год постройки не указан — карты периода нет', ...x.formations, ...x.warnings] },
    { title: 'Год и месяц', facts: [x.annual] },
    ...x.sectors.map((s) => ({ title: `Сектор ${s.sector}`, facts: [`Комнаты: ${s.rooms.length ? s.rooms.join(', ') : 'не отмечены'}`, `Звёзды: ${s.stars}`, `Оценка: ${s.score}`, ...s.notes] })),
    ...x.residents.map((r) => ({ title: `Жилец ${r.name} (Гуа ${r.kua}, ${r.group} группа)`, facts: [`Благоприятные: ${r.good.join('; ')}`, `Неблагоприятные: ${r.bad.join('; ')}`] })),
  ];
  if (x.shared.length && x.residents.length > 1) sections.push({ title: 'Общие направления', facts: x.shared });
  if (x.roomNotes.length) sections.push({ title: 'Комнаты и звёзды', facts: x.roomNotes });
  if (baguaFacts.length) sections.push({ title: 'Ба Гуа (западная школа)', facts: baguaFacts });
  return { context: { kind: x.kind, residents: x.residents.map((r) => r.name), sections: sections.filter((s) => s.facts.length) } };
}
