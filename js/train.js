// Поезд: паровозик с совой-машинистом и три вагона — заяц, медведь и кот
const CAR = 252, TRAIN = 3 * CAR + 92 + 196;
const ell = (g, x, y, a, b, c, r = 0) => { if (c) g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
const box = (g, x, y, w, h, r, c) => { if (c) g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const arc = (g, x, y, r, a, b, c, w = 1.4) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };

// Каждый зверёк рисуется в окне 116×58, центр окна — начало координат
const WHO = {
  cat(g, m, t) {
    const b = Math.sin(t * 1.1) * 1.2, c = '#b9774f', d = '#8f5639', up = m.awake * 7; ell(g, 9, 21 - b * .5, 33, 15 + b, c);
    g.strokeStyle = c; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(38, 24); const q = Math.sin(t * .8) * 4 + m.awake * Math.sin(t * 7) * 5; g.quadraticCurveTo(54, 18, 47 + q * .4, 4 + q); g.stroke();
    g.strokeStyle = d; g.lineWidth = 2.6; for (const x of [6, 15, 24]) { g.beginPath(); g.moveTo(x, 7 - b + Math.abs(x - 12) * .1); g.lineTo(x + 2, 14 - b); g.stroke(); }
    g.save(); g.translate(-23, 14 - up); g.rotate(-.08 + m.awake * .08); g.fillStyle = c; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 15, -5); g.lineTo(s * 13, -21); g.lineTo(s * 3, -13); g.fill(); } ell(g, 0, 0, 18, 15.5, c); ell(g, 0, 5, 9, 6.5, '#e3b78f');
    for (const s of [-1, 1]) m.awake > .5 && !m.blink ? (ell(g, s * 7.5, -2, 2.6, 3.4, '#3c2a2b'), ell(g, s * 7.5 + 1, -3.2, .9, 1, '#fff3dc')) : arc(g, s * 7.5, -3, 3.2, .3, 2.84, '#4e3230', 1.6);
    ell(g, 0, 2.2, 1.9, 1.4, '#7b443c'); arc(g, -2, 4, 2, 0, 2.6, '#7b443c', 1); arc(g, 2, 4, 2, .5, 3.1, '#7b443c', 1); g.restore();
  },
  bear(g, m, t) {
    const c = '#7a5745', nod = m.awake > .3 ? 0 : ss(.2, 1, Math.sin(t * .13)) * (5 + Math.sin(t * .9)); ell(g, 0, 34, 31, 24, '#5f7a80'); g.save(); g.translate(0, -2 + nod); g.rotate(nod * .012);
    for (const s of [-1, 1]) { ell(g, s * 14, -15, 6.5, 6.5, c); ell(g, s * 14, -15, 3.2, 3.2, '#a67e66'); } ell(g, 0, -1, 19, 17.5, c); ell(g, 0, 6, 10, 7.5, '#b8927a'); ell(g, 0, 2.6, 3.4, 2.4, '#3f2c2b'); arc(g, 0, 6, 3, .4, 2.7, '#3f2c2b', 1.2);
    for (const s of [-1, 1]) { const shut = nod > 3.4 || m.blink; shut ? arc(g, s * 8, -4, 2.6, .3, 2.8, '#3f2c2b', 1.5) : ell(g, s * 8, -3 + (m.awake > .5 ? -1 : .8), 1.9, 2.2, '#3f2c2b'); arc(g, s * 8, -3, 5.4, 0, TAU, '#ecd7a8', 1.3); } g.fillStyle = '#ecd7a8'; g.fillRect(-2.6, -4, 5.2, 1.3); g.restore();
    // книга, страница иногда переворачивается
    const f = (t % 9) / 1.1; g.fillStyle = '#a4574f'; g.beginPath(); g.moveTo(-23, 13); g.lineTo(0, 17); g.lineTo(23, 13); g.lineTo(23, 30); g.lineTo(-23, 30); g.fill(); if (f < 1) { g.fillStyle = '#fbeccb'; g.beginPath(); g.moveTo(0, 16); g.quadraticCurveTo(Math.cos(f * Math.PI) * 13, 3, Math.cos(f * Math.PI) * 21, 12); g.lineTo(0, 24); g.fill(); }
    for (const s of [-1, 1]) ell(g, s * 21, 22, 6, 5, c);
  },
  hare(g, m, t) {
    const c = '#cbb5a4', sip = ss(.75, .95, Math.sin(t * .35)), wave = m.awake; ell(g, -4, 34, 22, 20, '#8a6f8f'); g.save(); g.translate(-4, 3); g.rotate(-sip * .1);
    for (const s of [-1, 1]) { const fl = Math.sin(t * .7 + s) * .06 + (s > 0 ? .25 : -.1) + wave * s * .1; g.save(); g.translate(s * 6, -10); g.rotate(fl); ell(g, 0, -11, 4.6, 14, c); ell(g, 0, -10, 2.2, 9.5, '#dfa79c'); g.restore(); }
    ell(g, 0, 0, 14.5, 13.5, c); ell(g, 0, 5, 7, 5, '#ecdccc'); for (const s of [-1, 1]) sip > .4 || m.blink ? arc(g, s * 6, -2, 2.4, 3.4, 6, '#46343b', 1.5) : (ell(g, s * 6, -2, 2, 2.7, '#46343b'), ell(g, s * 6 + .7, -3, .7, .8, '#fff')); ell(g, 0, 2.4, 1.8, 1.3, '#b26a68'); g.restore();
    const cy = 18 - sip * 9, cx = 19 - sip * 11; box(g, cx - 6, cy - 5, 12, 11, 3, '#f5e6cb'); arc(g, cx + 7, cy, 3, -1.5, 1.5, '#f5e6cb', 2); ell(g, cx - 5, cy + 4, 4.5, 4, c);
    for (let k = 0; k < 3; k++) { const a = (t * .3 + k / 3) % 1; g.fillStyle = `rgba(255,248,232,${.4 * (1 - a)})`; ell(g, cx + Math.sin(a * 6 + k) * 3, cy - 8 - a * 20, 1.5 + a * 2.5, 2 + a * 3); }
    if (wave > .05) { g.save(); g.translate(-25, 21); g.rotate(-.3 + Math.sin(t * 9) * .4 * wave); g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 6); g.lineTo(-3, -17 * wave); g.stroke(); g.restore(); }
  },
};

class Train {
  constructor() { this.roll = 0; this.t = 0; this.puffs = []; this.next = 0; this.pull = 0; this.who = ['hare', 'bear', 'cat'].map(kind => ({ kind, wake: 0, awake: 0, blink: false, z: Math.random() * 4 })); this.owl = { awake: 0, blink: false }; }
  window(i) { return { x: i * CAR + 121, y: -74 }; }
  poke(i) { this.who[i].wake = 5; }
  whistle() { this.pull = 1.6; const k = ['heart', 'fish', 'cat', 'star'][Math.random() * 4 | 0]; this.puffs.push({ x: 0, y: 0, s: 5, a: 0, life: 9, shape: k, vx: -20, vy: -30 }); }
  update(dt, speed) {
    this.t += dt; this.roll += speed * dt / 15; this.pull = Math.max(0, this.pull - dt);
    for (const m of [...this.who, this.owl]) { if (m.wake > 0) m.wake -= dt; m.awake += ((m.wake > 0 ? 1 : 0) - m.awake) * Math.min(1, dt * 4); m.blink = (this.t + (m.kind || 'o').length * 1.7) % 4.3 < .14; }
    if ((this.next -= dt) < 0) { this.next = .34; this.puffs.push({ x: 0, y: 0, s: 6 + Math.random() * 4, a: 0, life: 6 + Math.random() * 2, vx: -speed * .5, vy: -24 - Math.random() * 9 }); }
    for (const p of this.puffs) { p.a += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 1 - dt * .22; p.s += dt * (p.shape ? 5 : 6.5); } this.puffs = this.puffs.filter(p => p.a < p.life);
  }
  smoke(g, x, pal) {
    const c = mix(pal.haze, mix(pal.low, [255, 250, 240], .4), .55); x += 3 * CAR + 92 + 160;
    const tone = c.map(q => Math.round(q / 12) * 12); // мягкие клубы без резких краёв
    for (const p of this.puffs) { const a = ss(0, .5, p.a) * (1 - ss(.45, 1, p.a / p.life)); g.fillStyle = css(c, a * (p.shape ? .85 : .3)); if (!p.shape) { glow(g, x + p.x, -146 + p.y, p.s * 1.9, tone, a * 1.5, 'source-over'); continue; } g.save(); g.translate(x + p.x, -146 + p.y); if (p.shape) { g.scale(p.s / 20, p.s / 20); this.shape(g, p.shape); } g.restore(); }
  }
  shape(g, k) {
    g.beginPath(); if (k === 'heart') { g.moveTo(0, 18); g.bezierCurveTo(-34, -6, -16, -28, 0, -11); g.bezierCurveTo(16, -28, 34, -6, 0, 18); }
    if (k === 'fish') { g.ellipse(-3, 0, 19, 11, 0, 0, TAU); g.moveTo(12, 0); g.lineTo(28, -11); g.lineTo(28, 11); g.closePath(); }
    if (k === 'cat') { g.arc(0, 2, 17, 0, TAU); g.moveTo(-16, -2); g.lineTo(-15, -25); g.lineTo(-2, -14); g.moveTo(16, -2); g.lineTo(15, -25); g.lineTo(2, -14); }
    if (k === 'star') for (let i = 0; i < 10; i++) { const r = i % 2 ? 10 : 22, a = i * TAU / 10 - TAU / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
  }
  wheel(g, x, r, dark, light) { ell(g, x, -r, r, r, css(dark)); arc(g, x, -r, r - 1.5, 0, TAU, css(light), 1.6); g.strokeStyle = css(light); g.lineWidth = 1.3; g.beginPath(); for (let k = 0; k < 3; k++) { const a = this.roll * 11 / r + k * TAU / 6; g.moveTo(x - Math.cos(a) * r * .8, -r - Math.sin(a) * r * .8); g.lineTo(x + Math.cos(a) * r * .8, -r + Math.sin(a) * r * .8); } g.stroke(); }
  draw(g, x, pal, rail = 0) {
    const dark = mix(pal.dark, [20, 18, 36], .35), edge = mix(pal.dark, pal.low, .35), day = 1 - pal.lit, tint = (h, k = 0) => mix(mix(rgb(h), pal.dark, .42 - day * .22), pal.low, k), t = this.t, bob = k => Math.sin(t * 2.1 + k) * .7;
    g.save(); g.translate(x, -2.5);
    if (pal.lit > .3) for (let i = 0; i < 3; i++) glow(g, i * CAR + 121, -66, 175, [255, 176, 96], .2 * pal.lit);
    g.fillStyle = css(dark); g.fillRect(20, -22, 3 * CAR + 92, 5);
    ['#7d5f86', '#4d7a7c', '#a4604f'].forEach((col, i) => {
      const cx = i * CAR; for (const w of [34, 62, 180, 208]) this.wheel(g, cx + w, 11, dark, edge); g.save(); g.translate(cx, bob(i * 2)); g.fillStyle = css(dark); g.fillRect(12, -24, 218, 7);
      box(g, 6, -116, 230, 95, [16, 16, 5, 5], css(tint(col))); box(g, 0, -122, 242, 13, [10, 10, 3, 3], css(tint(col, .16).map(v => v * .72))); g.fillStyle = css(tint(col, .22)); g.fillRect(6, -40, 230, 3);
      const lamp = mix([148, 160, 168], [250, 208, 142], .35 + .65 * pal.lit), win = (wx, wy, ww, wh) => { box(g, wx - 2.5, wy - 2.5, ww + 5, wh + 5, 8, css(tint(col, .3))); const q = g.createLinearGradient(0, wy, 0, wy + wh); q.addColorStop(0, css(mix(lamp, [255, 236, 196], .45))); q.addColorStop(1, css(lamp)); box(g, wx, wy, ww, wh, 6, q); };
      win(21, -100, 27, 46); win(194, -100, 27, 46); win(63, -103, 116, 58); g.save(); g.beginPath(); g.roundRect(63, -103, 116, 58, 6); g.clip(); g.translate(121, -74);
      // занавески, лампа и спинка дивана
      box(g, -50, 0, 100, 40, 12, 'rgba(158,96,72,.35)'); g.fillStyle = 'rgba(120,72,60,.5)'; g.fillRect(-.7, -30, 1.4, 6); g.beginPath(); g.moveTo(-8, -17); g.lineTo(-4, -24); g.lineTo(4, -24); g.lineTo(8, -17); g.fill(); WHO[this.who[i].kind](g, this.who[i], t);
      for (const s of [-1, 1]) { g.fillStyle = css(tint(col, .12), .85); g.beginPath(); g.moveTo(s * 59, -31); g.lineTo(s * 36, -31); g.quadraticCurveTo(s * 40, -6, s * 54, 4); g.lineTo(s * 51, 30); g.lineTo(s * 59, 30); g.fill(); } g.restore();
      // цветы и тень на окнах сбоку
      g.fillStyle = 'rgba(110,70,62,.45)'; for (const wx of [21, 194]) { g.fillRect(wx + 12.8, -100, 1.6, 46); } if (i === 1) { box(g, 201, -64, 13, 10, 2, '#a4574f'); for (const s of [-5, 0, 5]) { g.strokeStyle = '#66805f'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(207, -64); g.lineTo(207 + s, -78); g.stroke(); ell(g, 207 + s, -79, 3, 3, '#d98f86'); } }
      const m = this.who[i]; if (m.kind === 'cat' && m.awake < .3) for (let k = 0; k < 2; k++) { const a = (t * .16 + k / 2) % 1; g.fillStyle = `rgba(255,244,222,${.75 * Math.sin(a * Math.PI)})`; g.font = `${9 + a * 10}px Philosopher,serif`; g.fillText('z', 106 + a * 16 + Math.sin(a * 6) * 4, -118 - a * 36); }
      g.restore();
    });
    // фонарик на последнем вагоне
    ell(g, 2, -58, 4, 5, css(mix([150, 80, 76], [255, 150, 120], pal.lit))); glow(g, 2, -58, 26, [255, 130, 100], .5 * pal.lit);
    // тендер с дровами
    const T = 3 * CAR; this.wheel(g, T + 24, 11, dark, edge); this.wheel(g, T + 62, 11, dark, edge); g.save(); g.translate(T, bob(7)); for (let k = 0; k < 9; k++) ell(g, 16 + (k % 5) * 13 + (k > 4 ? 6 : 0), k > 4 ? -79 : -69, 6.5, 6.5, css(tint(k % 2 ? '#8a6a52' : '#9c7b5e'))); box(g, 2, -66, 82, 46, 4, css(tint('#4a5f70'))); g.fillStyle = css(tint('#4a5f70', .25)); g.fillRect(2, -60, 82, 2.5); g.restore();
    // паровоз
    const E = T + 92, cab = tint('#4a5f70'), hi = tint('#4a5f70', .28), gold = tint('#c9a566', .1); g.save(); g.translate(E, bob(9) * .8);
    if (pal.lit > .2) { const q = g.createLinearGradient(184, 0, 640, 0); q.addColorStop(0, `rgba(255,226,160,${.34 * pal.lit})`); q.addColorStop(1, 'rgba(255,226,160,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(186, -80); g.lineTo(640, -140); g.lineTo(640, 26); g.lineTo(186, -70); g.fill(); }
    g.fillStyle = css(dark); g.fillRect(4, -28, 172, 9); box(g, 60, -98, 118, 66, 26, css(cab)); g.fillStyle = css(hi); box(g, 66, -93, 104, 6, 3); g.fillStyle = css(gold); for (const b of [88, 120]) g.fillRect(b, -98, 4, 66);
    g.fillStyle = css(cab); g.fillRect(147, -128, 16, 34); g.beginPath(); g.moveTo(141, -142); g.lineTo(169, -142); g.lineTo(163, -126); g.lineTo(147, -126); g.fill(); g.fillStyle = css(gold); g.fillRect(140, -143, 30, 4); ell(g, 105, -99, 12, 11, css(gold)); g.fillStyle = css(cab); g.fillRect(93, -99, 24, 6);
    box(g, 4, -124, 60, 102, 5, css(cab)); box(g, -4, -131, 76, 11, [9, 9, 3, 3], css(tint('#a4604f').map(v => v * .85))); box(g, 13, -112, 43, 42, 6, css(mix([148, 160, 168], [250, 208, 142], .35 + .65 * pal.lit)));
    g.save(); g.beginPath(); g.roundRect(13, -112, 43, 42, 6); g.clip(); g.translate(33, -84); ell(g, 0, 14, 17, 18, '#7c6657'); ell(g, 0, -3, 15, 13.5, '#7c6657'); for (const s of [-1, 1]) { ell(g, s * 6, -3, 6.2, 6.4, '#ead7ba'); const shut = this.owl.blink; shut ? arc(g, s * 6, -4, 3, .3, 2.8, '#4a3734', 1.4) : ell(g, s * 6 + 1.2, -3, 2.6, 3, '#4a3734'); } g.fillStyle = '#d59d57'; g.beginPath(); g.moveTo(-2, 0); g.lineTo(2.6, 0); g.lineTo(.5, 4.5); g.fill(); box(g, -13, -19, 26, 9, [5, 5, 0, 0], '#43566a'); g.fillStyle = '#33424f'; g.fillRect(-11, -11, 29, 2.6); const pu = this.pull > 0 ? Math.sin(Math.min(1, (1.6 - this.pull) * 3) * Math.PI) : 0; g.strokeStyle = '#7c6657'; g.lineWidth = 6; g.beginPath(); g.moveTo(-13, 10); g.lineTo(-15, -14 + pu * 7); g.stroke(); g.strokeStyle = '#4a3734'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-15, -28); g.lineTo(-15, -14 + pu * 7); g.stroke(); g.restore();
    ell(g, 183, -75, 6, 9, css(mix([190, 180, 160], [255, 236, 180], pal.lit))); glow(g, 186, -75, 62, [255, 214, 140], .75 * pal.lit); g.fillStyle = css(dark); g.beginPath(); g.moveTo(168, -30); g.lineTo(180, -30); g.lineTo(200, -2); g.lineTo(168, -2); g.fill(); g.restore();
    for (const w of [30, 74, 118]) this.wheel(g, E + w, 18, dark, edge); this.wheel(g, E + 156, 11, dark, edge); const a = this.roll * .61, rx = Math.cos(a) * 10, ry = Math.sin(a) * 10; g.strokeStyle = css(gold); g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(E + 30 + rx, -18 + ry); g.lineTo(E + 118 + rx, -18 + ry); g.stroke(); g.restore();
  }
  // Тёплые отражения окон в воде под мостом
  reflect(g, x, pal, a, t) { for (let i = 0; i < 3; i++) for (let k = 0; k < 15; k++) { const w = 96 - k * 2 + Math.sin(t * 1.3 + k * 1.7 + i) * 16; g.fillStyle = `rgba(255,196,120,${a * pal.lit * .3 * (1 - k / 15)})`; g.fillRect(x + i * CAR + 121 - w / 2, 62 + k * 10, w, 3); } }
}
