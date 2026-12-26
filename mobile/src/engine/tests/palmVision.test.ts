// Распознавание линий по фото: на тестовых снимках ладони должны находиться ладонь, сторона
// большого пальца, основные линии и правильная разметка.
import jpeg from 'jpeg-js';
import { detectPalm, compareHands, LINE_NAMES } from '../palmVision';
import { buildPalmReading, isCompletePalm, type PalmAnswers } from '../palm';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as { readFileSync(p: string): Uint8Array };
const dir = 'src/engine/tests/fixtures/';
let fails = 0;
const check = (ok: boolean, msg: string) => {
  if (!ok) {
    fails++;
    console.error('FAIL:', msg);
  }
};
const load = (name: string) => {
  const img = jpeg.decode(fs.readFileSync(dir + name), { useTArray: true, formatAsRGBA: true });
  return { width: img.width, height: img.height, data: img.data };
};

const expect: Record<string, { side: 'left' | 'right'; a: Partial<PalmAnswers>; lines: string[] }> = {
  'palm-full.jpg': { side: 'right', a: { life: 'long', head: 'straight', fate: 'clear', start: 'joined' }, lines: ['heart', 'head', 'life', 'fate'] },
  'palm-nofate.jpg': { side: 'right', a: { life: 'short', head: 'straight', fate: 'none' }, lines: ['heart', 'head', 'life'] },
  'palm-curved.jpg': { side: 'right', a: { life: 'broken', head: 'curved', fate: 'clear' }, lines: ['heart', 'head', 'life', 'fate'] },
  'palm-left.jpg': { side: 'left', a: { life: 'long', head: 'straight', fate: 'clear' }, lines: ['heart', 'head', 'life', 'fate'] },
  'palm-noisy.jpg': { side: 'right', a: { life: 'long', head: 'curved', fate: 'clear' }, lines: ['heart', 'head', 'life', 'fate'] },
};

const results: Record<string, ReturnType<typeof detectPalm>> = {};
for (const [name, exp] of Object.entries(expect)) {
  const t = Date.now();
  const d = detectPalm(load(name), { hand: exp.side });
  results[name] = d;
  check(Date.now() - t < 3000, `${name}: слишком долго (${Date.now() - t} мс)`);
  check(d.ok, `${name}: не распознано (${d.reason})`);
  check(d.thumbSide === exp.side, `${name}: большой палец ${d.thumbSide}, ожидали ${exp.side}`);
  for (const k of exp.lines) check(d.lines.some((l) => l.key === k), `${name}: не найдена ${LINE_NAMES[k as keyof typeof LINE_NAMES]}`);
  for (const [k, v] of Object.entries(exp.a)) check(d.answers[k as keyof PalmAnswers] === v, `${name}: ${k}=${d.answers[k as keyof PalmAnswers]}, ожидали ${v}`);
  check(isCompletePalm(d.answers), `${name}: разметка неполная`);
  for (const l of d.lines) for (const s of l.segments) for (const [x, y] of s) check(x >= 0 && x <= 1 && y >= 0 && y <= 1, `${name}: точка вне фото`);
  // Ладонь — в пределах фото и разумного размера
  check(d.palm.x1 - d.palm.x0 > 0.2 && d.palm.y1 - d.palm.y0 > 0.15, `${name}: ладонь слишком маленькая`);
  // Расшифровка строится сразу
  const rd = buildPalmReading(d.answers as PalmAnswers);
  check(rd.sections.length >= 6 && rd.summary.length > 50, `${name}: расшифровка не собралась`);
}

// Пустое фото / фон без руки — понятная ошибка, а не падение
const blank = { width: 200, height: 300, data: new Uint8Array(200 * 300 * 4).fill(60) };
const db = detectPalm(blank);
check(!db.ok && !!db.reason, 'пустое фото должно давать понятную причину');
// Шум
const noise = new Uint8Array(200 * 300 * 4);
for (let i = 0; i < noise.length; i++) noise[i] = (i * 2654435761) % 255;
const dn = detectPalm({ width: 200, height: 300, data: noise });
check(typeof dn.ok === 'boolean', 'шум не роняет распознавание');

// Сравнение рук
const cmp = compareHands(results['palm-full.jpg'], results['palm-nofate.jpg']);
check(cmp === 'weaker' || cmp === 'different', `сравнение рук: ${cmp}`);
check(compareHands(results['palm-full.jpg'], results['palm-left.jpg']) === 'same', 'одинаковые руки — same');

if (fails) {
  console.error(`palmVision: ${fails} fail(s)`);
  process.exit(1);
}
console.log('palmVision: all passed');
