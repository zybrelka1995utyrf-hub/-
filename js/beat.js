// Синтез бита без готовых сэмплов: бум-бэп, дрилл, метроном.
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12);
const PROG = {
  dark: [[0, 0, 5, 4], [0, 5, 0, 6]], sad: [[0, 5, 2, 6], [0, 3, 5, 4]],
  calm: [[0, 3, 0, 5], [3, 0, 5, 6]], hype: [[0, 0, 6, 5], [0, 6, 0, 4]],
};
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const deg = d => MINOR[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);

function shot(sr, sec, f) { const a = new Float32Array(Math.floor(sr * sec)); for (let i = 0; i < a.length; i++) a[i] = f(i / sr, i); return a; }
function drums(sr, r, drill) {
  const noise = () => r() * 2 - 1;
  let p = 0, lp = 0, lp2 = 0;
  const kick = shot(sr, .32, t => { p += TAU * (46 + 130 * Math.exp(-t * 38)) / sr; return Math.tanh(1.7 * Math.sin(p) * Math.exp(-t * 11)) + (t < .004 ? noise() * .25 : 0); });
  p = 0;
  const snare = shot(sr, .26, t => { const n = noise(); lp += .55 * (n - lp); lp2 += .06 * (n - lp2); p += TAU * (185 + 60 * Math.exp(-t * 40)) / sr; return (lp - lp2) * Math.exp(-t * (drill ? 24 : 17)) * .95 + Math.sin(p) * Math.exp(-t * 28) * .55; });
  const hatF = k => { let a = 0, b = 0; return t => { const n = noise(); a += .75 * (n - a); const h = n - a; b = h; return b * Math.exp(-t * k) * 1.1; }; };
  const hat = shot(sr, .07, hatF(75)), open = shot(sr, .3, hatF(13));
  const rim = shot(sr, .06, t => (Math.sin(TAU * 1700 * t) * .5 + Math.sin(TAU * 820 * t) * .5) * Math.exp(-t * 85));
  return { kick, snare, hat, open, rim };
}

/** plan — массив тактов: 'intro' | 'verse' | 'hook' | 'outro'. Возвращает {left,right}. */
export function renderBeat({ style, bpm, mood = 'dark', seed = 1, plan }, sr = 44100) {
  const r = rng(seed * 7919 + 13), bar = 240 / bpm, st = bar / 16;
  const len = Math.ceil((plan.length * bar + 1.2) * sr);
  const drum = new Float32Array(len), low = new Float32Array(len), L = new Float32Array(len), R = new Float32Array(len);
  const add = (buf, s, t, g) => { const o = Math.round(t * sr); for (let i = 0, n = Math.min(s.length, len - o); i < n; i++) if (o + i >= 0) buf[o + i] += s[i] * g; };
  if (style === 'click') {
    const tick = f => shot(sr, .05, t => Math.sin(TAU * f * t) * Math.exp(-t * 90));
    const hi = tick(1800), lo = tick(1100);
    plan.forEach((_, b) => { for (let k = 0; k < 4; k++) add(L, k ? lo : hi, (b + k / 4) * bar, .6); });
    return { left: L, right: L.slice() };
  }
  const drill = style === 'drill', D = drums(sr, r, drill), swing = drill ? 0 : .16;
  const at = (b, s) => b * bar + (s + (s % 2 === 1 ? swing * 2 : 0)) * st;
  const root = (drill ? 40 : 41) + Math.floor(r() * 7), prog = PROG[mood][Math.floor(r() * 2)];
  const pick = a => a[Math.floor(r() * a.length)];

  // тембры
  const cache = new Map(), once = (key, f) => { let a = cache.get(key); if (!a) cache.set(key, a = f()); return a; }; // одинаковые ноты считаем один раз
  const tone = (t0, dur, midi, g, kind, pan = 0) => {
    const a = once(`${kind}|${midi}|${dur.toFixed(4)}`, () => note(dur, midi, kind)), o = Math.round(t0 * sr), n = Math.min(len - o, a.length);
    const gl = g * Math.min(1, 1 - pan), gr = g * Math.min(1, 1 + pan);
    for (let i = 0; i < n; i++) { L[o + i] += a[i] * gl; R[o + i] += a[i] * gr; }
  };
  const note = (dur, midi, kind) => {
    const f = hz(midi), rel = kind === 'pad' ? .5 : .25, n = Math.floor((dur + rel) * sr), out = new Float32Array(n);
    let ph = 0, pm = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, end = t > dur ? Math.max(0, 1 - (t - dur) / rel) : 1; let s;
      ph += TAU * f / sr;
      if (kind === 'keys') { s = Math.sin(ph + 1.3 * Math.exp(-t * 5) * Math.sin(ph)) * Math.exp(-t * 1.5) + .12 * Math.sin(ph * 4) * Math.exp(-t * 14); s *= 1 + .12 * Math.sin(TAU * 4.6 * t); }
      else if (kind === 'bell') { pm += TAU * f * 3.01 / sr; s = Math.sin(ph + 1.7 * Math.exp(-t * 7) * Math.sin(pm)) * Math.exp(-t * 3.4); }
      else { s = (Math.sin(ph) + .4 * Math.sin(ph * 2.003) + .2 * Math.sin(ph * 2.995)) * Math.min(1, t / .25) * .6; }
      s *= Math.min(1, t / .004) * end * end;
      out[i] = s;
    }
    return out;
  };
  const bass = (t0, dur, midi, g, to = null) => add(low, once(`bass|${midi}|${dur.toFixed(4)}|${to}`, () => bassNote(dur, midi, to)), t0, g);
  const bassNote = (dur, midi, to) => {
    const n = Math.floor((dur + .05) * sr), out = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, x = to == null ? 0 : Math.max(0, Math.min(1, (t - dur * .55) / .11)), m = midi + (to == null ? 0 : (to - midi) * x);
      ph += TAU * (hz(m) * (drill ? 1 + .5 * Math.exp(-t * 60) : 1)) / sr;
      const e = Math.min(1, t / .004) * (t > dur ? Math.max(0, 1 - (t - dur) / .05) : 1) * Math.exp(-t * (drill ? 1.1 : 1.8));
      out[i] = (drill ? Math.tanh(1.9 * Math.sin(ph)) * .75 : Math.sin(ph) * .85 + .2 * Math.sin(ph * 2)) * e;
    }
    return out;
  };

  const kicks = drill ? pick([[[0, 6], [0, 3, 10]], [[0, 10], [0, 6, 11]], [[0, 3], [0, 10, 13]]])
    : pick([[[0, 7, 10], [0, 3, 10]], [[0, 10], [0, 7, 9]], [[0, 5, 10], [0, 10, 15]]]);
  const motif = Array.from({ length: drill ? 6 : 5 }, () => pick([0, 2, 4, 4, 5, 7, 8]));
  const mSlots = drill ? [0, 3, 6, 8, 11, 14] : pick([[0, 3, 6, 10, 14], [2, 4, 7, 10, 12]]);

  plan.forEach((kind, b) => {
    const inPhrase = b % 4, d = prog[inPhrase], hook = kind === 'hook', full = kind === 'verse' || hook || (kind === 'intro' && b >= 2);
    const lastOfPart = plan[b + 1] && plan[b + 1] !== kind;
    const chord = [d, d + 2, d + 4, d + 6];
    // гармония
    if (drill) {
      chord.slice(0, 3).forEach((c, i) => tone(b * bar, bar * .95, root + 12 + deg(c), .1, 'pad', (i - 1) * .4));
      mSlots.forEach((s, i) => { if (hook || (i + b) % 4 !== 3) tone(at(b, s), st * 2, root + 24 + deg(d + motif[(i + (b % 2) * 2) % motif.length]), hook ? .24 : .17, 'bell', i % 2 ? .35 : -.35); });
    } else {
      [[0, 6], [10, 5]].forEach(([s, n], q) => chord.forEach((c, i) => tone(at(b, s) + i * .008, n * st, root + 12 + deg(c), q ? .085 : .12, 'keys', (i - 1.5) * .25)));
      if (hook || inPhrase % 2 === 1 || kind === 'intro') mSlots.forEach((s, i) => tone(at(b, s), st * 2.4, root + 24 + deg(d + motif[i]), hook ? .16 : .1, hook ? 'bell' : 'keys', .3));
      if (hook) chord.slice(0, 3).forEach((c, i) => tone(b * bar, bar, root + 24 + deg(c), .045, 'pad', (i - 1) * .6));
    }
    if (kind === 'outro' && b === plan.length - 1) { add(drum, D.kick, b * bar, .9); return; }
    if (!full && kind !== 'outro') return;
    // барабаны
    const ks = kicks[b % 2], drop = lastOfPart && kind !== 'intro';
    ks.forEach(s => { if (!(drop && s > 8)) add(drum, D.kick, at(b, s), s ? .82 : 1); });
    if (drill) {
      (b % 2 ? [8, 14] : [8]).forEach(s => add(drum, D.snare, at(b, s), .78));
      if (b % 4 === 3) add(drum, D.rim, at(b, 5), .4);
      mSlots.forEach(s => add(drum, D.hat, at(b, s), .4 + r() * .1));
      if (r() < .55) for (let k = 0; k < 3; k++) add(drum, D.hat, at(b, 12) + k * st * 2 / 3, .2 + k * .08);
      if (b % 4 === 1) add(drum, D.open, at(b, 10), .22);
    } else {
      [4, 12].forEach(s => add(drum, D.snare, at(b, s), .85));
      if (b % 4 === 3) add(drum, D.snare, at(b, 15), .25);
      for (let s = 0; s < 16; s += 2) add(drum, D.hat, at(b, s) + (r() - .5) * .006, (s % 4 ? .3 : .42) + r() * .06);
      if (r() < .4) add(drum, D.hat, at(b, 7), .18);
      if (b % 2) add(drum, D.open, at(b, 14), .2);
    }
    // бас следует за бочкой
    const base = root - (drill ? 12 : 12) + deg(d);
    ks.forEach((s, i) => {
      const next = ks[i + 1] ?? 16, dur = Math.min((next - s) * st * .92, drill ? 1.3 : .7);
      const slide = drill && i === ks.length - 1 && b % 2 === 1;
      bass(at(b, s), dur, base + (!drill && i === 2 ? 7 : 0), drill ? .62 : .5, slide ? base + pick([12, 7, 5]) : null);
    });
  });

  // эхо для мелодии, лёгкий винил, сведение с мягким ограничением
  const dl = Math.round(st * 3 * sr), fb = drill ? .32 : .2;
  for (let i = dl; i < len; i++) { const a = L[i - dl], c = R[i - dl]; L[i] += c * fb; R[i] += a * fb; }
  let duck = 0, peak = 0, cr = 0; const mel = drill ? .95 : 1.05;
  for (let i = 0; i < len; i++) {
    duck = Math.max(Math.abs(drum[i]), duck * .9997);
    const g = 1 - .35 * Math.min(1, duck), c = drum[i] * .8 + low[i] * (1 - .3 * Math.min(1, duck));
    if (!drill) { cr *= .7; if (r() < 9 / sr) cr = (r() - .5) * .12; }
    L[i] = Math.tanh((c + L[i] * mel * g + cr) * .95); R[i] = Math.tanh((c + R[i] * mel * g + cr) * .95);
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const k = .92 / (peak || 1), fade = Math.floor(.4 * sr);
  for (let i = 0; i < len; i++) { const f = Math.min(1, (len - i) / fade); L[i] *= k * f; R[i] *= k * f; }
  return { left: L, right: R };
}

export function toWav(left, right, sr) {
  const n = left.length, v = new DataView(new ArrayBuffer(44 + n * 4)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, left[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, right[i])) * 32767, true); }
  return v.buffer;
}
