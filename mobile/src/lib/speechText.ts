// Подготовка текста к озвучке: без зависимостей от React Native, чтобы проверять тестами.

/** Делит слишком длинный абзац по предложениям (у системного синтеза есть предел длины) */
export function splitForSpeech(text: string, max = 1500): string[] {
  if (text.length <= max) return [text];
  const parts: string[] = [];
  let cur = '';
  for (const s of text.split(/(?<=[.!?…])\s+/)) {
    if (cur && cur.length + s.length + 1 > max) {
      parts.push(cur);
      cur = s;
    } else cur = cur ? `${cur} ${s}` : s;
  }
  if (cur) parts.push(cur);
  return parts.flatMap((p) => (p.length > max ? p.match(new RegExp(`.{1,${max}}(\\s|$)`, 'g')) ?? [p] : [p]));
}

/** Убирает из текста то, что синтез читает плохо: символы-глифы, «R» и т. п. */
const degWord = (n: string) => {
  if (n.includes(',')) return 'градуса';
  const x = Number(n);
  const m10 = x % 10;
  const m100 = x % 100;
  if (m10 === 1 && m100 !== 11) return 'градус';
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return 'градуса';
  return 'градусов';
};

/** Убирает из текста то, что синтез читает плохо: символы-глифы, стрелки, знак градуса */
export function speakable(text: string): string {
  return text
    .replace(/[☉☽☿♀♂♃♄♅♆♇☊♈-♓✦✧✺△□☌⚹☍⌂№▦🜂]\uFE0E?/g, '')
    .replace(/(\d+(?:,\d+)?)°/g, (_, n: string) => `${n} ${degWord(n)}`)
    .replace(/\s*→\s*/g, ', получаем ')
    .replace(/\s+/g, ' ')
    .trim();
}
