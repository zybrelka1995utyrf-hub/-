// Темп, сетка и первая доля. На входе моно-сигнал.
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, h = len >> 1;
    for (let k = 0; k < h; k++) {
      const c = Math.cos(ang * k), s = Math.sin(ang * k);
      for (let i = k; i < n; i += len) {
        const j = i + h, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c;
        re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y;
      }
    }
  }
}

export function detect(mono, sr, style = 'boombap') {
  const D = Math.max(1, Math.round(sr / 11025)), fs = sr / D, L = Math.floor(mono.length / D);
  const x = new Float32Array(L);
  for (let i = 0; i < L; i++) { let s = 0; for (let k = 0; k < D; k++) s += mono[i * D + k]; x[i] = s / D; }
  const W = 512, H = 110, T = Math.floor((L - W) / H), fps = fs / H;
  if (T < fps * 4) return null;
  const low = new Float32Array(T), mid = new Float32Array(T), all = new Float32Array(T);
  let prev = new Float32Array(W / 2), cur = new Float32Array(W / 2);
  const re = new Float32Array(W), im = new Float32Array(W);
  const win = Float32Array.from({ length: W }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / W));
  const lb = Math.max(2, Math.round(130 * W / fs)), mb = Math.round(1200 * W / fs);
  for (let t = 0; t < T; t++) {
    for (let i = 0; i < W; i++) { re[i] = x[t * H + i] * win[i]; im[i] = 0; }
    fft(re, im);
    for (let k = 1; k < W / 2; k++) {
      cur[k] = Math.log1p(20 * Math.hypot(re[k], im[k]));
      const d = cur[k] - prev[k];
      if (d > 0 && t) { if (k <= lb) low[t] += d; else if (k >= mb) mid[t] += d; all[t] += d; }
    }
    [prev, cur] = [cur, prev];
  }
  const norm = a => { // вычитаем локальное среднее
    const R = Math.round(fps * .4), o = new Float32Array(T); let s = 0, c = 0, m = 0;
    for (let i = 0; i < Math.min(R, T); i++) { s += a[i]; c++; }
    for (let i = 0; i < T; i++) { if (i + R < T) { s += a[i + R]; c++; } if (i - R > 0) { s -= a[i - R - 1]; c--; } o[i] = Math.max(0, a[i] - s / c); m += o[i]; }
    m = m / T || 1; for (let i = 0; i < T; i++) o[i] /= m; return o;
  };
  const l = norm(low), md = norm(mid), a = norm(all);
  const env = a.map((v, i) => v + l[i]);
  if (!env.some(v => v > 0)) return null;
  // грубый темп: автокорреляция с кратными лагами
  const ac = lag => { const i0 = Math.floor(lag), f = lag - i0; let s = 0; const e = T - i0 - 1; for (let i = 0; i < e; i++) s += env[i] * (env[i + i0] * (1 - f) + env[i + i0 + 1] * f); return s / e; };
  const center = style === 'drill' ? 140 : 92;
  let best = 0, bpm0 = center;
  for (let bpm = 60; bpm <= 180; bpm += .5) {
    const lag = fps * 60 / bpm; if (lag * 4 >= T) continue;
    const s = (ac(lag) + .8 * ac(lag * 2) + .8 * ac(lag * 4)) * Math.exp(-.5 * (Math.log2(bpm / center) / .55) ** 2);
    if (s > best) { best = s; bpm0 = bpm; }
  }
  // точный темп: когерентность со всей длиной трека
  const coh = bpm => { let sum = 0; for (const h of [1, 2, 4]) { const w = 2 * Math.PI * bpm / 60 / fps * h; let c = 0, s = 0; for (let i = 0; i < T; i++) { c += env[i] * Math.cos(w * i); s += env[i] * Math.sin(w * i); } sum += Math.hypot(c, s); } return sum; };
  const search = (from, to, st) => { let b = 0, r = from; for (let q = from; q <= to; q += st) { const c = coh(q); if (c > b) { b = c; r = q; } } return r; };
  let bpm = search(bpm0 - 1.5, bpm0 + 1.5, .1); bpm = search(bpm - .12, bpm + .12, .01);
  if (Math.abs(bpm - Math.round(bpm)) <= .06) bpm = Math.round(bpm);
  // фаза
  const per = fps * 60 / bpm, at = (arr, p) => { const i = Math.round(p); return i < 1 || i >= T - 1 ? 0 : Math.max(arr[i - 1], arr[i], arr[i + 1]); };
  // сетка: мелкий шаг (в дрилле 16-е, в бум-бэпе 8-е, там 16-е свингуют)
  const S = style === 'drill' ? 16 : 8, step = per * 4 / S;
  let ph = 0, pb = -1;
  for (let p = 0; p < step; p += .5) { let s = 0; for (let q = p; q < T; q += step) s += at(env, q) ** 1.5; if (s > pb) { pb = s; ph = p; } }
  // усреднённый такт и сравнение с шаблоном: бочка на «раз», малый на своих долях
  const lo = new Float64Array(S), hi = new Float64Array(S);
  for (let q = ph, i = 0; q < T; q += step, i++) { lo[i % S] += at(l, q); hi[i % S] += at(md, q); }
  const unit = a => { const m = Math.max(...a) || 1; for (let i = 0; i < S; i++) a[i] /= m; };
  unit(lo); unit(hi);
  let down = 0, db = -Infinity;
  for (let k = 0; k < S; k++) {
    const g = (a, sixteenth) => a[(k + sixteenth * S / 16) % S];
    const s = style === 'drill'
      ? 1.3 * g(lo, 0) + 1.6 * g(hi, 8) - .5 * g(hi, 0) - .5 * (g(hi, 4) + g(hi, 12)) - .3 * g(lo, 8)
      : 1.2 * g(lo, 0) + g(hi, 4) + g(hi, 12) - .5 * (g(hi, 0) + g(hi, 8)) - .3 * (g(lo, 4) + g(lo, 12)) - .3 * g(lo, 8);
    if (s > db) { db = s; down = k; }
  }
  const bar = 240 / bpm;
  let offset = ((ph + down * step) * H + W / 2) / fs;
  offset = ((offset % bar) + bar) % bar; if (bar - offset < .06) offset -= bar;
  return { bpm: Math.round(bpm * 100) / 100, offset: Math.round(offset * 1000) / 1000 };
}
