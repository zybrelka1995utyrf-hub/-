// Раскладка слогов по сетке такта: одна строка = один такт.
/** Сколько слогов удобно прочитать за такт при данном темпе и стиле. */
export function syllableRange(bpm, style) {
  const bar = 240 / bpm, rate = style === 'drill' ? 5.4 : 4.6;
  const mid = Math.max(6, Math.min(16, Math.round(bar * rate)));
  return { min: Math.max(4, mid - 2), mid, max: Math.min(18, mid + 2) };
}

const STRONG = {
  boombap: [0, 1.8, .7, 1.8, 0, 1.8, .7, 1.8, 0, 1.8, .7, 1.8, 0, 1.6, .8, 1.8],
  drill: [0, 1.8, .9, .4, .6, 1.8, .1, 1.8, .2, 1.8, .9, .3, 0, 1.8, .4, 1.8],
};

/** Динамика: ударные слоги тянем к сильным долям, рифму — к четвёртой доле. */
export function placeLine(syl, style = 'boombap') {
  const n = syl.length;
  if (!n) return { N: 16, slots: [], over: false };
  const N = n > 15 ? 24 : 16;
  if (n > N) return { N, slots: syl.map((_, i) => i * N / n), over: true };
  const table = STRONG[style] || STRONG.boombap;
  const strength = s => N === 16 ? table[s] : s % 6 === 0 ? 0 : s % 3 === 0 ? .7 : 1.5;
  const beat = N / 4;
  let ry = n - 1; while (ry > 0 && !syl[ry].stressed) ry--;
  const cost = (i, s) => {
    const st = strength(s), y = syl[i];
    let c = y.stressed ? st : y.weak ? (s % beat ? .1 : .7) : (s % beat ? .15 : 1.3);
    if (i === ry) c += Math.abs(s - 3 * beat) * .55 * 16 / N;
    return c;
  };
  const gapCost = (i, g) => { // пауза внутри слова звучит плохо, между словами — нормально
    if (!syl[i].first) return g === 1 ? 0 : g === 2 ? .35 : 1.4 * g;
    return g === 1 ? 0 : g === 2 ? .1 : .22 * g;
  };
  const F = [], P = [];
  for (let i = 0; i < n; i++) {
    F.push(new Array(N).fill(Infinity)); P.push(new Array(N).fill(-1));
    for (let s = i; s <= N - (n - i); s++) {
      const c = cost(i, s);
      if (!i) { F[0][s] = c + s * .25; continue; }
      for (let p = i - 1; p < s; p++) {
        const f = F[i - 1][p] + gapCost(i, s - p) + c;
        if (f < F[i][s]) { F[i][s] = f; P[i][s] = p; }
      }
    }
  }
  let s = F[n - 1].indexOf(Math.min(...F[n - 1]));
  const slots = new Array(n);
  for (let i = n - 1; i >= 0; i--) { slots[i] = s; s = P[i][s]; }
  return { N, slots, over: false };
}

/** Начала всех строк в тактах от первого такта бита. */
export function timeline(project) {
  const out = []; let bar = project.beat.intro;
  for (const sec of project.sections) {
    bar += sec.gap || 0;
    for (const line of sec.lines) out.push({ bar: bar++, line, sec });
  }
  return { rows: out, end: bar };
}
