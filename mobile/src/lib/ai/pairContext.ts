/**
 * Что уходит на ИИ-сервер для портрета пары: только имена (первое слово) и результаты расчёта совместимости.
 * Ни фамилий, ни дат, времени и мест рождения. Модуль чистый — его проверяют тесты.
 */
import { RELATIONS, synTitle, type CompatResult } from '@/engine/compat';
import { SYSTEM_NAMES } from '@/engine/synthesis';
import { safeFirstName } from './context';

export interface PairAiContext {
  relation: string;
  names: [string, string];
  index: number;
  label: string;
  spheres: { label: string; score: number; pro: string[]; con: string[] }[];
  systems: { title: string; score: number; summary: string; facts: string[] }[];
  agreements: string[];
  tensions: string[];
  growth: string[];
  guna?: string;
}

const clip = (s: string, n = 320) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Имена в тексте факторов уже только первые; на всякий случай заменяем исходные строки имён на безопасные */
export function buildPairContext(c: CompatResult, rawNames: [string, string]): PairAiContext {
  const names: [string, string] = [safeFirstName(c.names[0]), c.names[1].endsWith(' (2)') ? `${safeFirstName(c.names[1])} (2)` : safeFirstName(c.names[1])];
  const scrub = (s: string) => {
    let out = s;
    for (const full of rawNames) {
      const extra = full.trim().split(/\s+/).slice(1);
      for (const w of extra) if (w.length > 1) out = out.split(w).join('');
    }
    return clip(out.replace(/\s{2,}/g, ' ').trim());
  };
  return {
    relation: RELATIONS[c.relation].label,
    names,
    index: c.index,
    label: c.label,
    spheres: c.spheres.map((s) => ({ label: s.label, score: s.score, pro: s.pro.map((k) => SYSTEM_NAMES[k]), con: s.con.map((k) => SYSTEM_NAMES[k]) })),
    systems: c.systems.map((s) => ({
      title: s.name,
      score: s.score,
      summary: scrub(s.summary),
      facts: [...s.factors]
        .sort((x, y) => Math.abs(y.value) - Math.abs(x.value))
        .slice(0, 6)
        .map((f) => scrub(`${f.title} (${f.value > 0 ? '+' : f.value < 0 ? '−' : '·'}${Math.abs(f.value)}): ${f.text}`)),
    })),
    agreements: c.agreements.map((a) => scrub(`${a.title}. ${a.text}`)),
    tensions: c.tensions.map((a) => scrub(`${a.title}. ${a.text}`)),
    growth: c.growth.map((g) => scrub(`${g.title}: ${g.text}`)),
    guna: c.guna ? scrub(`Гуна Милан ${String(c.guna.total).replace('.', ',')}/36. ${c.guna.verdict} ${c.guna.mangal}${c.guna.roleNote ? ` ${c.guna.roleNote}` : ''}`) : undefined,
  };
}

/** Демо-портрет пары из готовых фрагментов расчёта */
export function demoPairPortrait(c: CompatResult): string {
  const [a, b] = c.names;
  const top = [...c.spheres].sort((x, y) => y.score - x.score);
  const low = top[top.length - 1];
  const syn = c.synastry.slice(0, 3).map(synTitle);
  const parts = [
    '## Суть союза',
    `${a} и ${b}: ${RELATIONS[c.relation].label.toLowerCase()}, индекс ${c.index}/100 — «${c.label}». ${c.summary}`,
    '## Сильные стороны',
    c.strengths.length ? c.strengths.slice(0, 4).map((f) => `- **${f.title}** (${SYSTEM_NAMES[f.system]}). ${f.text}`).join('\n') : `Ярче всего — «${top[0].label}» (${top[0].score}/100).`,
    '## Где системы сходятся',
    c.agreements.length ? c.agreements.slice(0, 3).map((x) => `**${x.title}.** ${x.text}`).join('\n\n') : `Явного единодушия систем нет — картина пёстрая, и это нормально: союз раскрывается по-разному в разные периоды.`,
    '## Где системы спорят',
    c.tensions.length ? c.tensions.slice(0, 3).map((x) => `**${x.title}.** ${x.text}`).join('\n\n') : 'Серьёзных противоречий между системами нет.',
    '## Зоны роста',
    c.growth.length ? c.growth.map((g) => `**${g.title}.** ${g.text}`).join('\n\n') : `Самая тихая сфера — «${low.label}» (${low.score}/100). Ей стоит уделять внимание осознанно.`,
  ];
  if (syn.length) parts.push('## Звёзды пары', `Главные аспекты синастрии: ${syn.join('; ')}.`);
  if (c.guna) parts.push('## Джйотиш', `Гуна Милан — ${String(c.guna.total).replace('.', ',')} из 36. ${c.guna.verdict}`);
  parts.push('## Итог', 'Совместимость — не приговор, а карта: она показывает, где вам легко, а где пригодятся терпение и договорённости.');
  return parts.join('\n\n');
}

/** Тело запроса /v1/pair: разделы с фактами, как ждёт сервер */
export function pairPayload(c: CompatResult, rawNames: [string, string]) {
  const x = buildPairContext(c, rawNames);
  const sections = [
    { title: 'Итог', facts: [`Индекс ${x.index}/100 — «${x.label}»`] },
    { title: 'Сферы', facts: x.spheres.map((s) => `${s.label}: ${s.score}/100${s.pro.length ? `; за — ${s.pro.join(', ')}` : ''}${s.con.length ? `; против — ${s.con.join(', ')}` : ''}`) },
    ...x.systems.map((s) => ({ title: `${s.title} (${s.score}/100)`, facts: [s.summary, ...s.facts] })),
  ];
  if (x.guna) sections.push({ title: 'Гуна Милан', facts: [x.guna] });
  if (x.agreements.length) sections.push({ title: 'Где системы сходятся', facts: x.agreements });
  if (x.tensions.length) sections.push({ title: 'Где системы спорят', facts: x.tensions });
  if (x.growth.length) sections.push({ title: 'Зоны роста', facts: x.growth });
  return { context: { names: x.names, relation: x.relation, sections: sections.filter((s) => s.facts.length) } };
}
