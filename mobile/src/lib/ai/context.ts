/**
 * Что уходит на ИИ-сервер. Только имя и результаты расчётов:
 * ни фамилии, ни отчества, ни даты, времени и места рождения.
 * Модуль чистый (без React Native), его проверяют тесты.
 */
import { SYSTEM_NAMES, type Reading } from '@/engine/synthesis';
import type { SystemKey } from '@/engine/types';
import { dashaAt } from '@/engine/vedic';
import { GRAHA_INFO } from '@/engine/data/vedic';
import { kinName, personalYearKin } from '@/engine/tzolkin';
import { ELEMENT_NAMES } from '@/engine/data/signs';
import type { DayForecast } from '@/engine/forecast';
import { buildPalmReading, type PalmAnswers } from '@/engine/palm';
import { SPHERES } from '@/engine/data/forecast';
import { FORECAST_SYSTEM_NAMES } from '@/engine/forecast/day';

export interface AiContext {
  name: string;
  gender: 'm' | 'f';
  timeKnown: boolean;
  systems: { title: string; facts: string[] }[];
}

const ORDER: SystemKey[] = [
  'astrology', 'vedic', 'numerology', 'matrix', 'chinese', 'bazi', 'fengshui', 'kabbalah', 'humandesign', 'tzolkin', 'ninestar', 'loshu',
];

const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const clip = (s: string, n = 580) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Только первое слово имени: «Анна-Мария» оставляем, «Анна Иванова» — нет */
export function safeFirstName(first: string): string {
  const w = first.trim().split(/\s+/)[0] ?? '';
  return w.slice(0, 40) || 'Друг';
}

/** Ладонь для контекста ИИ: итог и смысл каждой отмеченной линии (без фото) */
export function palmFacts(a: PalmAnswers, r: Reading): string[] {
  const pr = buildPalmReading(a, r);
  const facts = [clip(`Итог: ${pr.summary}`)];
  for (const sec of pr.sections) {
    if (sec.title === 'Как читать этот разбор' || sec.title === 'Итог по ладони') continue;
    // Второй абзац раздела — вариант именно этого человека; первый — общая справка о линии
    const own = sec.paras[1] ?? sec.paras[0];
    facts.push(clip(`${sec.title}. ${own}`, 420));
  }
  return facts.slice(0, 16);
}

export function buildAiContext(r: Reading, now = new Date(), palm?: PalmAnswers): AiContext {
  const s = r.synthesis;
  const bySystem = new Map<SystemKey, string[]>();
  const add = (k: SystemKey, f: string) => {
    const list = bySystem.get(k) ?? [];
    if (!list.includes(f)) list.push(clip(f));
    bySystem.set(k, list);
  };

  for (const kn of s.keyNumbers) add(kn.system, `${kn.label}: ${kn.value}`);
  for (const th of s.themes) {
    for (const it of th.items) add(it.system, `[${th.title}] ${it.label}. ${it.text}`);
  }

  const systems: AiContext['systems'] = [];
  const top = [...s.qualities].sort((a, b) => b.score - a.score);
  systems.push({
    title: 'Синтез всех систем',
    facts: [
      `Сильные качества: ${top.slice(0, 3).map((q) => `${q.label} ${q.score}/100`).join(', ')}`,
      `Слабее выражены: ${top.slice(-2).map((q) => `${q.label} ${q.score}/100`).join(', ')}`,
      `Ведущая стихия: ${ELEMENT_NAMES[s.dominantElement]}`,
      ...s.agreements.slice(0, 5).map((a) => clip(`Совпадение: ${a.title}. ${a.text}`)),
      ...s.tensions.slice(0, 4).map((a) => clip(`Противоречие: ${a.title}. ${a.text}`)),
      ...s.themes.map((t) => clip(`Тема «${t.title}»: ${t.summary}`)),
    ],
  });

  for (const k of ORDER) {
    const facts = bySystem.get(k);
    if (facts?.length) systems.push({ title: SYSTEM_NAMES[k], facts: facts.slice(0, 40) });
  }

  // Текущий период — без дат, привязанных к дню рождения
  const period: string[] = [];
  const py = s.keyNumbers.find((x) => x.label.startsWith('Личный год'));
  if (py) period.push(`${py.label}: ${py.value} (нумерология)`);
  const d = dashaAt(r.vedic.dashas, now);
  if (d) {
    const end = (x: Date) => `${MONTHS_GEN[x.getMonth()]} ${x.getFullYear()}`;
    period.push(`Махадаша ${GRAHA_INFO[d.maha.lord].west} (до ${end(d.maha.end)}), антардаша ${GRAHA_INFO[d.antar.lord].west} (до ${end(d.antar.end)}) (Джйотиш)`);
  }
  const yk = personalYearKin(r.birth, { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() });
  period.push(`Кин личного года: ${kinName(yk.kin)} (Цолькин)`);
  if (palm) systems.push({ title: 'Хиромантия (ладонь)', facts: palmFacts(palm, r) });
  systems.push({ title: 'Текущий период', facts: period });

  return {
    name: safeFirstName(r.birth.firstName),
    gender: r.birth.gender,
    timeKnown: r.astro.timeKnown,
    systems,
  };
}

const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

export function dayLabel(f: DayForecast): string {
  const dt = new Date(f.date.y, f.date.m - 1, f.date.d);
  return `${f.date.d} ${MONTHS_GEN[f.date.m - 1]}, ${WEEKDAYS[dt.getDay()]}`;
}

/** Факторы дня для ИИ-текста и для чата («сегодня») */
export function dayFacts(f: DayForecast): string[] {
  return [
    `Индекс дня ${f.overall}/100 — ${f.label}`,
    `Сферы: ${SPHERES.map((sp) => `${sp.label.toLowerCase()} ${f.spheres[sp.key]}`).join(', ')}`,
    `Луна: ${f.moon.phase.name}, ${f.moon.lunarDay}-й лунный день`,
    clip(`Итог расчёта: ${f.summary}`),
    ...f.factors.slice(0, 14).map((x) => clip(`${FORECAST_SYSTEM_NAMES[x.system]}: ${x.title}. ${x.text}`, 400)),
    ...(f.doList.length ? [`Хорошо: ${f.doList.slice(0, 4).join('; ')}`] : []),
    ...(f.avoidList.length ? [`Осторожно: ${f.avoidList.slice(0, 4).join('; ')}`] : []),
  ].slice(0, 30);
}
