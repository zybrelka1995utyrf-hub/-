import { computeReading } from '../synthesis';
import { buildConsultation, chapterPlain } from '../consult';
import { PALM_QUESTIONS, buildPalmReading, isCompletePalm, palmMarkdown, parsePalmMarkup, type PalmAnswers } from '../palm';
import { buildAiContext } from '../../lib/ai/context';
import { demoPortrait, palmFromAnswers } from '../../lib/ai/demo';
import type { BirthData } from '../types';

let fails = 0;
const check = (n: string, ok: boolean, info = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${info}`); if (!ok) fails++; };

const anna: BirthData = { lastName: 'Пример', firstName: 'Анна', middleName: '', gender: 'f', date: { y: 1992, m: 5, d: 14 }, time: { h: 8, min: 30 },
  place: { name: 'Москва', lat: 55.7558, lon: 37.6173, tz: 'Europe/Moscow', utcOffset: 4 } };
const now = new Date(2026, 11, 22, 12);
const r = computeReading(anna, now);
const rNoTime = computeReading({ ...anna, time: null }, now);

const bad = (t: string) => /undefined|NaN|null|\[object|\s{2}|\.\.(?!\.)|\s[,.]/.test(t);

// Каждый вариант каждого вопроса даёт свой текст без мусора
for (const q of PALM_QUESTIONS) {
  for (const o of q.options) {
    const a = { shape: 'earth', life: 'long', head: 'straight', heart: 'index', fate: 'clear', [q.key]: o.value } as PalmAnswers;
    for (const rr of [r, rNoTime, undefined]) {
      const pr = buildPalmReading(a, rr, { dominant: 'left', method: 'photo' });
      const all = pr.sections.flatMap((s) => [s.title, ...s.paras]).join(' ');
      if (bad(all) || pr.sections.some((s) => s.paras.some((p) => !p.trim()))) {
        check(`Вариант ${q.key}=${o.value}`, false, all.match(/.{0,40}(undefined|NaN|null|\s{2}|\s[,.]).{0,40}/)?.[0]);
      }
    }
  }
}
check('Все варианты всех вопросов без пустых и мусорных фраз', fails === 0);
check('Вопросов 10, у каждого 4–8 вариантов', PALM_QUESTIONS.length === 10 && PALM_QUESTIONS.every((q) => q.options.length >= 4 && q.options.length <= 8));

// Полная разметка
const full: PalmAnswers = { shape: 'water', life: 'double', start: 'separate', head: 'forked', heart: 'middle', fate: 'none', sun: 'several', mercury: 'clear', mount: 'moon', other: 'different' };
const pr = buildPalmReading(full, r, { dominant: 'right', method: 'survey' });
const titles = pr.sections.map((s) => s.title);
check('Полный разбор: все разделы', ['Форма руки', 'Линия жизни', 'Начало линий', 'Линия ума', 'Линия сердца', 'Линия судьбы', 'Линия Солнца', 'Линия Меркурия', 'Холмы', 'Данное и созданное', 'Итог'].every((t) => titles.some((x) => x.startsWith(t))), titles.join(' | '));
const words = pr.sections.flatMap((s) => s.paras).join(' ').split(/\s+/).length;
check('Полный разбор подробный (> 900 слов)', words > 900, String(words));
check('Перекличка с картой: Меркурий, Венера, Сатурн, Луна-холм', /мышление описывает Меркурий. У вас он/.test(pr.sections.flatMap((s) => s.paras).join(' ')) && /Венера у вас/.test(pr.sections.flatMap((s) => s.paras).join(' ')) && /Сатурн у вас/.test(pr.sections.flatMap((s) => s.paras).join(' ')) && /В вашей карте Луна/.test(pr.sections.flatMap((s) => s.paras).join(' ')));
check('Итог упоминает стихию руки и холм', /руку Воды/.test(pr.summary) && /холм Луны/.test(pr.summary), pr.summary);
check('Здоровье и срок жизни не предсказываются', !/болезн|умр|смерт|диагноз/i.test(palmMarkdown(pr)));
check('«start=unsure» не даёт раздела', !buildPalmReading({ ...full, start: 'unsure' }, r).sections.some((s) => s.title.startsWith('Начало линий')));

// Старые разборы (5 ответов) работают
const legacy = { shape: 'fire', life: 'short', head: 'curved', heart: 'short', fate: 'broken' } as PalmAnswers;
check('Старая разметка: разбор без доп. разделов', !buildPalmReading(legacy, r).sections.some((s) => /Солнца|Меркурия|Холмы|две руки/.test(s.title)));
check('palmFromAnswers даёт markdown', palmFromAnswers(legacy, r).startsWith('## '));
check('isCompletePalm', isCompletePalm(legacy) && !isCompletePalm({ shape: 'fire' }) && !isCompletePalm(undefined));

// Разметка из ответа ИИ
const ai = parsePalmMarkup('## Форма\n\nТекст разбора.\n\nРАЗМЕТКА: shape=air; life=long; start=touch; head=curved; heart=index; fate=faint; sun=none; mercury=faint; mount=jupiter; other=weaker');
check('ИИ: строка разметки убрана из текста', ai.text === '## Форма\n\nТекст разбора.', JSON.stringify(ai.text));
check('ИИ: разметка разобрана', isCompletePalm(ai.answers) && ai.answers?.mount === 'jupiter' && ai.answers?.other === 'weaker');
const aiBad = parsePalmMarkup('Текст\nРАЗМЕТКА: shape=круглая; life=long; hack=1');
check('ИИ: неверные значения отброшены', aiBad.answers?.shape === undefined && aiBad.answers?.life === 'long' && !('hack' in (aiBad.answers ?? {})));
check('ИИ: без разметки текст не меняется', parsePalmMarkup('Просто текст').text === 'Просто текст' && !parsePalmMarkup('Просто текст').answers);

// Консультация с ладонью
const c = buildConsultation(r, { answers: full, dominant: 'right', method: 'survey' });
const pc = c.chapters.find((x) => x.id === 'palm');
check('Консультация: глава «Ладони» перед итогом', !!pc && c.chapters[c.chapters.length - 2].id === 'palm');
check('Консультация: итог включает ладонь', chapterPlain(c.chapters[c.chapters.length - 1]).includes(pr.summary));
check('Консультация: вступление упоминает ладони', chapterPlain(c.chapters[0]).includes('ладони'));
check('Консультация без ладони — без главы', !buildConsultation(r).chapters.some((x) => x.id === 'palm'));

// Контекст ИИ
const ctx = buildAiContext(r, now, full);
const palmSys = ctx.systems.find((s) => s.title === 'Хиромантия (ладонь)');
check('Контекст ИИ: блок ладони', !!palmSys && palmSys.facts.length >= 8 && palmSys.facts.every((f) => f.length <= 600));
check('Контекст ИИ: систем не больше 24', ctx.systems.length <= 24);
check('Контекст ИИ без ладони — без блока', !buildAiContext(r, now).systems.some((s) => s.title.startsWith('Хиромантия')));
check('Демо-портрет включает ладони', demoPortrait(r, full).includes('## Что говорят ладони') && !demoPortrait(r).includes('ладони'));

if (process.argv.includes('--print')) console.log('\n' + palmMarkdown(pr));
console.log(fails ? `${fails} failed` : 'all passed');
if (fails) process.exit(1);
