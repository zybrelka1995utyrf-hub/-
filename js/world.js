// Мир: цвета времени суток, местность, слои пейзажа. Высоты — вверх от рельсов.
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n, s = 0) => { let h = Math.imul(n | 0, 374761393) + Math.imul(s | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, s = 0) => { const i = Math.floor(x), f = x - i; return lerp(hash(i, s), hash(i + 1, s), f * f * (3 - 2 * f)); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// Сутки: 0 — закат, 0.4 — глубокая ночь, 0.75 — рассвет
const SKY = [
  [0, '#5d5c8a', '#c28b98', '#f4c69f', '#cb9da0', '#3b3452', .55], [.12, '#343a68', '#76669a', '#d29a9b', '#8a7899', '#292a49', .95],
  [.24, '#17203f', '#2a3963', '#4f6089', '#43537c', '#131a32', 1], [.52, '#121a35', '#213259', '#435a82', '#394e76', '#10172c', 1],
  [.66, '#2f3e69', '#717a9f', '#d8aca8', '#8a90ad', '#282f4d', .85], [.77, '#7e93b9', '#dcbdb8', '#f8debb', '#c8b7b9', '#4a4b67', .35],
  [.87, '#8eabc2', '#c6d3d2', '#f3e4ca', '#b6c1c5', '#4b5b69', .15], [1, '#5d5c8a', '#c28b98', '#f4c69f', '#cb9da0', '#3b3452', .55],
].map(r => ({ t: r[0], c: r.slice(1, 6).map(rgb), lit: r[6] }));
function palette(t) {
  let i = 0; while (i < SKY.length - 2 && SKY[i + 1].t <= t) i++;
  const a = SKY[i], b = SKY[i + 1], k = clamp((t - a.t) / (b.t - a.t)), c = a.c.map((q, n) => mix(q, b.c[n], k));
  return { top: c[0], mid: c[1], low: c[2], haze: c[3], dark: c[4], lit: lerp(a.lit, b.lit, k), night: ss(.08, .22, t) * (1 - ss(.58, .72, t)) };
}

// Местности идут друг за другом, каждые шесть перемешиваются
const LEN = 7000, KINDS = ['field', 'forest', 'sea', 'mountain', 'village', 'bridge'];
const LAND = {
  field: { far: 300, jag: .1, mid: 235, hill: 172, near: 118 }, forest: { far: 340, jag: .35, mid: 265, hill: 192, near: 132 },
  sea: { far: 214, jag: .2, mid: 120, hill: -80, near: -80 }, mountain: { far: 470, jag: 1, mid: 335, hill: 205, near: 128 },
  village: { far: 310, jag: .2, mid: 245, hill: 176, near: 122 }, bridge: { far: 400, jag: .7, mid: 270, hill: -80, near: -80 },
};
const HORIZON = 186;
class Land {
  constructor(seed) { this.seed = seed; this.blocks = [KINDS]; }
  kind(i) {
    if (i < 0) return 'field'; const b = Math.floor(i / 6);
    while (this.blocks.length <= b) { const n = this.blocks.length, q = [...KINDS].sort((a, z) => hash(n * 9 + KINDS.indexOf(a), this.seed) - hash(n * 9 + KINDS.indexOf(z), this.seed)); if (q[0] === this.blocks[n - 1][5]) q.push(q.shift()); this.blocks.push(q); }
    return this.blocks[b][i % 6];
  }
  at(c) { const i = Math.floor(c / LEN); return [this.kind(i), this.kind(i + 1), ss(.74, 1, c / LEN - i)]; }
  is(k, c) { const [a, b, e] = this.at(c); return (a === k ? 1 - e : 0) + (b === k ? e : 0); }
  val(n, c) { const [a, b, e] = this.at(c); return lerp(LAND[a][n], LAND[b][n], e); }
}

class Scenery {
  constructor(seed) { this.land = new Land(seed); this.X = 0; this.t = .03; this.clock = 0; this.half = 600; }
  // Какая местность соответствует точке слоя: дальние слои меняются медленно, ближние стоят на месте
  place(lx, p) { return p >= .25 ? (lx - this.half) / p : this.X + (lx - this.X * p - this.half) / .3; }
  height(name, lx, p) {
    const L = this.land, c = this.place(lx, p), h = L.val(name, c);
    if (name === 'far') { const j = L.val('jag', c), r = 1 - Math.abs(noise(lx / 150, 1) * 2 - 1), q = noise(lx / 52, 2), up = h - HORIZON; return HORIZON - 6 + up * lerp(.55 + .45 * noise(lx / 260, 3), .2 + .62 * r + .18 * q, j); }
    if (name === 'mid') return h * (.86 + .22 * noise(lx / 190, 4) + .05 * noise(lx / 40, 5));
    if (name === 'hill') return h + 26 * (noise(lx / 260, 6) - .5) + 6 * noise(lx / 60, 7);
    return h + 24 * (noise(lx / 330, 8) - .5);
  }
  ground(x) { return lerp(-3, -420, ss(.4, .62, this.land.is('bridge', x - this.half))) - 3 * noise(x / 40, 9); }
  hillY(lx) { return -this.height('hill', lx, .25); }

  sky(g, W, H, pal, view) {
    const q = g.createLinearGradient(0, 0, 0, H * .72); q.addColorStop(0, css(pal.top)); q.addColorStop(.55, css(pal.mid)); q.addColorStop(1, css(pal.low)); g.fillStyle = q; g.fillRect(0, 0, W, H);
    if (pal.night > .02) for (let i = 0; i < 190; i++) {
      const a = pal.night * (.35 + .65 * hash(i, 13)) * (.7 + .3 * Math.sin(this.clock * (.5 + hash(i, 14)) + i)); g.globalAlpha = a; g.fillStyle = '#fff6e4';
      const s = (.6 + 1.3 * hash(i, 15) ** 3) * view.S ** .5; g.beginPath(); g.arc(hash(i, 11) * W, hash(i, 12) ** 1.3 * H * .62, s, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  clouds(g, v, pal) {
    for (let i = 0; i < 7; i++) {
      const span = v.VW + 700, x = ((hash(i, 21) * span - this.X * (.012 + i * .003) - this.clock * 2.5) % span + span) % span - 350, y = v.TY * (.12 + .5 * hash(i, 22)), w = 90 + 130 * hash(i, 23);
      const c = mix(pal.low, pal.mid, .25 + hash(i, 24) * .4); g.fillStyle = css(mix(c, [255, 246, 232], .14), .34 - .14 * pal.night); g.beginPath();
      for (let k = 0; k < 5; k++) { const u = k / 4 - .5; g.moveTo(x + u * w * 1.7, y); g.ellipse(x + u * w * 1.7, y - (1 - Math.abs(u) * 2) * w * .1, w * (.5 - Math.abs(u) * .42), w * (.17 - Math.abs(u) * .15), 0, 0, TAU); }
      g.fill();
    }
  }
  // Холм или хребет: сверху чистый цвет, книзу уходит в дымку
  ridge(g, r, p, name, top, low, deep) {
    const off = this.X * p, st = name === 'far' ? 7 : 12, a = Math.floor((r.l + off) / st) * st; let hi = -999; g.beginPath(); g.moveTo(a - off, 900);
    for (let lx = a; lx <= r.r + off + st; lx += st) { const h = this.height(name, lx, p); if (h > hi) hi = h; g.lineTo(lx - off, -h); }
    g.lineTo(r.r + st, 900); g.closePath(); if (hi < -40) return false;
    const q = g.createLinearGradient(0, -hi, 0, -hi + deep); q.addColorStop(0, css(top)); q.addColorStop(1, css(low)); g.fillStyle = q; g.fill(); return true;
  }
  water(g, r, pal, light) {
    const L = this.land, seen = Math.max(...[-.5, -.2, .2, .6, 1.2].map(k => { const c = this.X + k * this.half * 3; return L.is('sea', c) + L.is('bridge', c); })); this.wet = seen; if (seen < .02) return;
    const q = g.createLinearGradient(0, -HORIZON, 0, 200); q.addColorStop(0, css(mix(pal.low, pal.haze, .35))); q.addColorStop(.03, css(mix(mix(pal.mid, pal.haze, .5), pal.dark, .1))); q.addColorStop(.35, css(mix(pal.mid, pal.haze, .4))); q.addColorStop(1, css(mix(pal.top, pal.dark, .3)));
    g.fillStyle = q; g.fillRect(r.l, -HORIZON, r.r - r.l, 1000);
    for (let i = 0; i < 90; i++) { // мелкая рябь
      const d = hash(i, 31) ** 1.6, y = -HORIZON + 5 + d * 370, w = (12 + 60 * d) * (.6 + hash(i, 32)), sp = r.r - r.l + 200, x = r.l - 100 + ((hash(i, 33) * sp - this.X * (.12 + d * .5)) % sp + sp) % sp;
      g.fillStyle = css(mix(pal.low, [255, 250, 240], .3), .1 + .1 * Math.sin(this.clock * .9 + i)); g.fillRect(x - w / 2, y, w, 1 + d * 1.6);
    }
    if (light) for (let i = 0; i < 34; i++) { // дорожка света
      const d = i / 34, y = -HORIZON + 3 + d * d * 360, w = (light.r * .7 + d * 46) * (.55 + .45 * Math.sin(this.clock * (1 + hash(i, 35)) + i * 2.1)); g.fillStyle = css(light.c, light.a * .42 * (1 - d * .6)); g.fillRect(light.x - w / 2 + Math.sin(this.clock * .6 + i) * 5, y, w, 1.6 + d * 2.4);
    }
  }
  fir(g, x, y, h, lean = 0) { const w = h * .21; g.moveTo(x + lean, y - h); for (let k = 1; k <= 3; k++) { const f = k / 3; g.lineTo(x + w * f + lean * (1 - f), y - h * (1 - f * .88)); if (k < 3) g.lineTo(x + w * f * .55 + lean * (1 - f), y - h * (1 - f * .85)); } g.lineTo(x + 2, y - h * .12); g.lineTo(x + 2, y + 9); g.lineTo(x - 2, y + 9); g.lineTo(x - 2, y - h * .12); for (let k = 3; k >= 1; k--) { const f = k / 3; if (k < 3) g.lineTo(x - w * f * .55 + lean * (1 - f), y - h * (1 - f * .85)); g.lineTo(x - w * f + lean * (1 - f), y - h * (1 - f * .88)); } g.closePath(); }
  leafy(g, x, y, h) { g.rect(x - h * .035, y - h * .5, h * .07, h * .5 + 9); for (const [a, b, r] of [[0, -.72, .27], [-.17, -.55, .2], [.18, -.56, .21]]) { g.moveTo(x + a * h + r * h, y + b * h); g.arc(x + a * h, y + b * h, r * h, 0, TAU); } }
  trees(g, r, p, name, cell, size, color) {
    const L = this.land, off = this.X * p, wind = Math.sin(this.clock * .6); g.fillStyle = css(color); g.beginPath();
    for (let i = Math.floor((r.l + off) / cell) - 2; i * cell < r.r + off + cell * 2; i++) {
      const lx = (i + hash(i, 41 + cell) * .8) * cell, c = this.place(lx, p), h = size * (.55 + .6 * hash(i, 42 + cell)), k = hash(i, 43 + cell);
      const fo = L.is('forest', c), mo = L.is('mountain', c), ot = L.is('field', c) + L.is('village', c); if (k > fo * .95 + mo * .45 + ot * .13) continue;
      const y = -this.height(name, lx, p) + 4; if (hash(i, 44) < fo * .8 + mo) this.fir(g, lx - off, y, h, wind * h * .012); else this.leafy(g, lx - off, y, h * .72);
    }
    g.fill();
  }
  // Домики со светом в окнах, мельница в полях
  houses(g, r, p, name, cell, size, wall, pal) {
    const L = this.land, off = this.X * p;
    for (let i = Math.floor((r.l + off) / cell) - 1; i * cell < r.r + off + cell; i++) {
      const lx = (i + .25 + hash(i, 51 + cell) * .5) * cell, c = this.place(lx, p), v = L.is('village', c), k = hash(i, 52 + cell); if (k > v * .92 + L.is('field', c) * .1) continue;
      const x = lx - off, y = -this.height(name, lx, p) + 5, w = size * (.8 + .5 * hash(i, 53)), h = size * (.55 + .3 * hash(i, 54)), roof = size * .5, tone = css(wall); g.fillStyle = tone;
      g.beginPath(); g.rect(x - w / 2, y - h, w, h + 8); g.moveTo(x - w * .6, y - h); g.lineTo(x - w * .1, y - h - roof); g.lineTo(x + w * .1, y - h - roof); g.lineTo(x + w * .6, y - h); g.closePath(); g.rect(x + w * .22, y - h - roof * 1.05, w * .12, roof); g.fill();
      if (hash(i, 55) > .4) for (let n = 0; n < 5; n++) { const a = (this.clock * .12 + n / 5 + hash(i, 56)) % 1; g.fillStyle = css(mix(pal.haze, pal.low, .4), .22 * (1 - a) * ss(0, .1, a)); g.beginPath(); g.arc(x + w * .28 - a * size * .5 + Math.sin(a * 5 + i) * 3, y - h - roof - a * size * .9, size * (.06 + a * .16), 0, TAU); g.fill(); }
      const on = pal.lit * (hash(i, 57) > .15 ? 1 : .25), s = size * .17; g.fillStyle = css(mix(wall, [255, 208, 138], on));
      for (const q of [-.26, .08]) g.fillRect(x + q * w, y - h * .68, s, s * 1.15); if (on > .5) glow(g, x, y - h * .5, size * 1.1, [255, 190, 110], .2 * on);
    }
  }
  mill(g, r, wall, pal) {
    const off = this.X * .25, cell = 900;
    for (let i = Math.floor((r.l + off) / cell) - 1; i * cell < r.r + off + cell; i++) {
      const lx = (i + .5 + .3 * hash(i, 61)) * cell; if (this.land.is('field', this.place(lx, .25)) < .5) continue; const x = lx - off, y = this.hillY(lx) + 4, a = this.clock * .28 + i; g.fillStyle = css(wall);
      g.beginPath(); g.moveTo(x - 15, y); g.lineTo(x - 9, y - 58); g.quadraticCurveTo(x, y - 74, x + 9, y - 58); g.lineTo(x + 15, y); g.fill(); g.strokeStyle = css(wall); g.lineWidth = 2;
      for (let k = 0; k < 4; k++) { g.save(); g.translate(x, y - 58); g.rotate(a + k * TAU / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -46); g.stroke(); g.globalAlpha = .8; g.fillRect(1, -44, 8, 32); g.restore(); }
      g.fillStyle = css(mix(wall, [255, 208, 138], pal.lit)); g.fillRect(x - 3, y - 30, 6, 8);
    }
  }
  track(g, r, pal, down) {
    const X = this.X, L = this.land, dark = mix(pal.haze, pal.dark, .93), a = Math.floor((r.l + X) / 14) * 14;
    // опоры моста
    g.fillStyle = css(mix(pal.haze, pal.dark, .8)); const sp = 190;
    for (let i = Math.floor((r.l + X) / sp) - 1; i * sp < r.r + X + sp; i++) { const x = i * sp - X; if (L.is('bridge', x + X - this.half) < .28) continue; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + sp + 1, 0); g.lineTo(x + sp + 1, 900); g.lineTo(x + sp - 13, 900); g.lineTo(x + sp - 13, 100); g.quadraticCurveTo(x + sp / 2, -52, x + 13, 100); g.lineTo(x + 13, 900); g.lineTo(x, 900); g.fill(); }
    g.beginPath(); g.moveTo(a - X, 900); for (let x = a; x < r.r + X + 28; x += 14) g.lineTo(x - X, -this.ground(x)); g.lineTo(r.r + 28, 900); g.closePath();
    const q = g.createLinearGradient(0, 0, 0, down); q.addColorStop(0, css(dark)); q.addColorStop(1, css(mix(pal.haze, pal.dark, .72))); g.fillStyle = q; g.fill();
    g.fillStyle = css(dark); g.fillRect(r.l, 0, r.r - r.l, 9); g.fillStyle = css(mix(pal.low, pal.dark, .45)); g.fillRect(r.l, -2.5, r.r - r.l, 2.5);
  }
  poles(g, r, pal) {
    const X = this.X, sp = 430, c = css(mix(pal.haze, pal.dark, .8)); g.strokeStyle = g.fillStyle = c;
    for (let i = Math.floor((r.l + X) / sp) - 1; i * sp < r.r + X + sp; i++) {
      const x = i * sp - X; g.fillRect(x - 2, -196, 4, 200); g.fillRect(x - 17, -186, 34, 3); g.lineWidth = 1; g.beginPath();
      for (const d of [-15, 15]) { g.moveTo(x + d, -187); g.quadraticCurveTo(x + d + sp / 2, -150, x + d + sp, -187); } g.stroke();
      if (hash(i, 71) > .72) for (let k = 0; k < 3; k++) { const bx = x + 110 + k * 13, u = (bx - x - 15) / sp, by = -187 + 4 * 18.5 * u * (1 - u); g.beginPath(); g.ellipse(bx, by - 3.5, 4.5, 3.5, -.3, 0, TAU); g.arc(bx + 3, by - 7, 2.3, 0, TAU); g.fill(); }
    }
  }
  // Склон перед путями: по нему ходят и ездят маленькие гости
  meadow(x) { return 70 + 14 * noise(x / 170, 81) + 420 * ss(.25, .6, this.land.is('bridge', this.place(x, 1.15))); }
  slope(g, r, pal) {
    const off = this.X * 1.15, a = Math.floor((r.l + off) / 14) * 14; g.beginPath(); g.moveTo(a - off, 900); for (let x = a; x < r.r + off + 28; x += 14) g.lineTo(x - off, this.meadow(x)); g.lineTo(r.r + 28, 900); g.closePath(); g.fillStyle = css(mix(pal.haze, pal.dark, 1)); g.fill();
    g.strokeStyle = css(pal.dark); g.lineWidth = 1.6; g.beginPath();
    for (let i = Math.floor((r.l + off) / 9); i * 9 < r.r + off; i++) { const h = hash(i, 82); if (h < .35) continue; const x = i * 9, y = this.meadow(x) + 1, b = Math.sin(this.clock * .9 + x * .02) * 2.5 - 1.5; g.moveTo(x - off, y); g.quadraticCurveTo(x - off, y - 5 * h, x - off + b, y - 13 * h); } g.stroke();
  }
  front(g, r, pal, down) {
    const off = this.X * 1.6, c = mix(pal.dark, [10, 10, 26], .3); g.fillStyle = g.strokeStyle = css(c); g.lineWidth = 2.4; g.beginPath(); const tips = [];
    for (let i = Math.floor((r.l + off) / 17); i * 17 < r.r + off + 17; i++) {
      const x = i * 17 - off, d = noise(i / 9, 91); if (d < .5) continue; const h = (d - .5) * Math.max(190, down * 1.1) * (.5 + .6 * hash(i, 92)), b = Math.sin(this.clock * .8 + i * .3) * h * .08 - h * .12;
      g.moveTo(x, down + 8); g.quadraticCurveTo(x, down - h * .5, x + b, down - h); if (hash(i, 93) > .72) tips.push([x + b, down - h, 2 + h * .05]);
    }
    g.stroke(); g.beginPath(); for (const [x, y, s] of tips) { g.moveTo(x + s, y); g.ellipse(x, y, s * .7, s * 1.8, -.25, 0, TAU); } g.fill();
  }
}
// Мягкое свечение
let GLOW = {}, glows = 0;
function glow(g, x, y, r, c, a = 1, op = 'lighter') {
  const k = c.join(); let s = GLOW[k]; if (!s) { if (++glows > 80) { GLOW = {}; glows = 1; } s = GLOW[k] = document.createElement('canvas'); s.width = s.height = 128; const q = s.getContext('2d'), z = q.createRadialGradient(64, 64, 0, 64, 64, 64); z.addColorStop(0, css(c)); z.addColorStop(.35, css(c, .42)); z.addColorStop(1, css(c, 0)); q.fillStyle = z; q.fillRect(0, 0, 128, 128); }
  const o = g.globalAlpha; g.globalAlpha = o * a; g.globalCompositeOperation = op; g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = o;
}
