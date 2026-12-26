// Маленькие случаи по дороге. Каждый живёт в своём слое и приходит редко
const FUR = (pal, h, k = .45) => css(mix(rgb(h), pal.dark, k * (.5 + .5 * pal.lit)));
const EVENTS = {
  // Овцы прыгают через заборчик, последняя обходит его
  sheep: { p: .25, where: ['field', 'village'], width: 230, life: 75, draw(g, e, s, pal) {
    const at = x => s.hillY(e.lx + x) + 2, wool = FUR(pal, '#efe6da', .3), skin = FUR(pal, '#4c4150', .3); g.strokeStyle = FUR(pal, '#8a7262', .4); g.lineWidth = 2.6; g.lineCap = 'round'; const f = at(0); g.beginPath(); for (const x of [-9, 0, 9]) { g.moveTo(x, f + 2); g.lineTo(x, f - 17); } g.moveTo(-13, f - 13); g.lineTo(13, f - 13); g.moveTo(-13, f - 7); g.lineTo(13, f - 7);
    const lazy = u => u > .5; g.stroke();
    for (let i = 0; i < 6; i++) {
      const u = e.t - 5 - i * 6.5, last = i === 5; let x = clamp(-70 - i * 26 + Math.max(0, u + 5) * 14, -400, 170 - i * 24), hop = 0, ph = x * .35, tip = 0;
      if (last && x > -26 && x < 26) { x = -26; hop = 0; e.stuck = (e.stuck || 0) + e.dt; if (e.stuck > 5) e.round = true; } if (last) { if (e.round) { e.rx = Math.min(60, (e.rx ?? -26) + e.dt * 11); x = e.rx; } else if (e.stuck) x = -26; }
      if (!last && Math.abs(x) < 24) { hop = (1 - (x / 24) ** 2) * 30; tip = x / 24 * .35; } const moving = Math.abs(x - (e.px?.[i] ?? x)) > .001; (e.px ||= [])[i] = x; const y = at(x) - hop + (last && e.round && Math.abs(x) < 24 ? 7 : 0);
      g.save(); g.translate(x, y); g.rotate(tip); g.scale(1.35, 1.35); g.strokeStyle = skin; g.lineWidth = 2.4; g.beginPath(); for (const l of [-6, -3, 4, 7]) { g.moveTo(l, -7); g.lineTo(l + (moving ? Math.sin(ph + l) * 3 : 0), 0); } g.stroke(); g.fillStyle = wool; g.beginPath(); for (const [a, b, r] of [[-7, -11, 6], [0, -14, 7], [7, -12, 6], [0, -9, 7]]) { g.moveTo(a + r, b); g.arc(a, b, r, 0, TAU); } g.fill(); ell(g, 12, -14, 4.5, 4, skin, .3); ell(g, 9, -17, 3.2, 2.6, wool); g.restore();
    }
  } },
  // Корова в ночном колпаке провожает поезд взглядом
  cow: { p: .25, where: ['field', 'village'], width: 90, life: 80, draw(g, e, s, pal, v) {
    const y = s.hillY(e.lx) + 3, w = FUR(pal, '#e8ddd2', .3), b = FUR(pal, '#5a4a50', .3), look = clamp((v.VW / 2 - e.sx) / 200, -1, 1); g.save(); g.translate(0, y); g.scale(1.35, 1.35); g.strokeStyle = w; g.lineWidth = 4; g.beginPath(); for (const x of [-15, -9, 9, 14]) { g.moveTo(x, -14); g.lineTo(x, 0); } g.stroke(); g.strokeStyle = b; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-19, -26); g.quadraticCurveTo(-26, -20, -23 + Math.sin(e.t * 1.4) * 3, -9); g.stroke();
    box(g, -20, -30, 40, 19, 8, w); ell(g, -9, -23, 7, 5, b, .4); ell(g, 6, -17, 5, 4, b); g.translate(21, -33); ell(g, 0, 0, 8, 9, w); ell(g, -8, -4, 4, 2.4, b, .5); ell(g, 8, -4, 4, 2.4, b, -.5); ell(g, look * 2, 5 + Math.sin(e.t * 3) * .7, 6, 4, FUR(pal, '#d9a49a', .3)); for (const q of [-1, 1]) ell(g, q * 3.4 + look * 1.5, -2, 1.2, 1.6, b); g.fillStyle = FUR(pal, '#8583ae', .2); g.beginPath(); g.moveTo(-7, -7); g.lineTo(7, -7); g.quadraticCurveTo(8, -20, 17, -13); g.quadraticCurveTo(2, -28, -7, -7); g.fill(); ell(g, 17, -12, 2.6, 2.6, w); g.restore();
  } },
  // Кит всплывает, а на нём спит чайка
  whale: { p: .2, where: ['sea'], width: 220, life: 34, draw(g, e, s, pal) {
    const up = ss(2, 8, e.t) * (1 - ss(24, 31, e.t)), y = -HORIZON + 14 + (1 - up) * 52 + Math.sin(e.t * .7) * 2, c = FUR(pal, '#8fa9c4', .3); g.save(); g.beginPath(); g.rect(-200, -HORIZON - 170, 400, 202); g.clip(); g.fillStyle = c; g.beginPath(); g.moveTo(-68, y + 20); g.bezierCurveTo(-68, y - 34, 26, y - 36, 62, y + 20); g.fill(); g.fillStyle = FUR(pal, '#c6d2d8', .4); g.beginPath(); g.moveTo(-66, y + 9); g.quadraticCurveTo(-30, y + 14, -12, y + 24); g.lineTo(-66, y + 24); g.fill();
    arc(g, -36, y - 3, 3.4, .3, 2.8, css(pal.dark), 1.8); const tl = y - 6 + Math.sin(e.t * .9) * 4; g.fillStyle = c; g.beginPath(); g.moveTo(84, y + 30); g.quadraticCurveTo(100, tl + 6, 92, tl - 12); g.quadraticCurveTo(103, tl - 13, 107, tl - 3); g.quadraticCurveTo(112, tl - 13, 123, tl - 10); g.quadraticCurveTo(116, tl + 8, 104, y + 30); g.fill(); const b = FUR(pal, '#f1ebe0', .2); ell(g, 8, y - 24, 8, 5.5, b); ell(g, 1, y - 28, 4, 3.6, b); g.fillStyle = FUR(pal, '#d6a15e', .2); g.fillRect(-6, y - 28, 5, 1.7);
    const f = (e.t % 9) - 4.5; if (f > 0 && f < 3) for (let i = 0; i < 16; i++) { const a = (f * .7 + i / 16) % 1, q = (i % 2 ? 1 : -1) * a * (12 + i); g.fillStyle = `rgba(240,248,252,${.55 * (1 - a) * Math.sin(f / 3 * Math.PI)})`; ell(g, -18 + q, y - 26 - Math.sin(a * 2.4) * 40, 2.4, 2.4); } g.restore();
    g.strokeStyle = css(mix(pal.low, [255, 250, 240], .4), .4 * up); g.lineWidth = 1.6; for (const k of [0, 1]) { g.beginPath(); g.ellipse(6, -HORIZON + 34 + k * 4, 86 + k * 24, 4, 0, 0, Math.PI); g.stroke(); }
  } },
  // Утка обгоняет поезд с чемоданом
  duck: { p: 0, where: KINDS, width: 60, life: 40, draw(g, e, s, pal, v) {
    const x = -90 + e.t * (v.VW + 180) / 22, y = -290 + Math.sin(e.t * .9) * 14, f = Math.sin(e.t * 7), c = FUR(pal, '#8c7a68', .3); e.sx = x; g.save(); g.translate(x - e.x0, y); g.rotate(-.05); ell(g, 0, 0, 19, 9, c); g.fillStyle = c; g.beginPath(); g.moveTo(-15, -3); g.lineTo(-29, -8); g.lineTo(-17, 5); g.fill(); g.strokeStyle = c; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(14, -3); g.lineTo(25, -9); g.stroke(); ell(g, 28, -11, 6, 5.5, FUR(pal, '#5f8372', .3)); g.fillStyle = FUR(pal, '#d8a25e', .2); g.fillRect(32, -11, 9, 3); ell(g, 29, -12.5, 1.2, 1.4, css(pal.dark));
    g.strokeStyle = FUR(pal, '#b9736c', .15); g.lineWidth = 4; g.beginPath(); g.moveTo(20, -5); g.quadraticCurveTo(4, -14 + f * 2, -10, -13 - f * 4); g.stroke(); box(g, -9, 17, 24, 16, 3, FUR(pal, '#a4704f', .25)); g.fillStyle = FUR(pal, '#d8bd8c', .25); g.fillRect(-4, 17, 2.5, 16); g.fillRect(8, 17, 2.5, 16); g.strokeStyle = c; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 8); g.lineTo(3, 17); g.lineTo(5, 8); g.stroke();
    g.fillStyle = FUR(pal, '#a5927c', .3); g.beginPath(); g.moveTo(9, -3); g.quadraticCurveTo(2, -20 * f - 6, -13, -27 * f); g.quadraticCurveTo(-12, -4 * f, -9, 0); g.fill(); g.restore();
  } },
  // Ёжик на велосипеде обгоняет поезд по тропинке
  hedgehog: { p: 1.15, free: true, where: ['field', 'forest', 'village', 'mountain', 'sea'], width: 60, life: 45, draw(g, e, s, pal, v) {
    const x = -80 + e.t * (v.VW + 160) / 26 + Math.sin(e.t * .8) * 24, y = s.meadow(x + s.X * 1.15) + 2, a = e.t * 5, d = css(mix(pal.low, pal.dark, .35)); e.sx = x; g.save(); g.translate(x - e.x0, y); g.scale(1.25, 1.25); g.strokeStyle = d; g.lineWidth = 2; for (const w of [-15, 15]) { g.beginPath(); g.arc(w, -9, 9, 0, TAU); for (let k = 0; k < 3; k++) { g.moveTo(w, -9); g.lineTo(w + Math.cos(a + k * 2.09) * 9, -9 + Math.sin(a + k * 2.09) * 9); } g.stroke(); }
    g.strokeStyle = FUR(pal, '#c08078', .1); g.lineWidth = 2.6; g.beginPath(); g.moveTo(-15, -9); g.lineTo(-5, -21); g.lineTo(11, -21); g.lineTo(15, -9); g.moveTo(-5, -21); g.lineTo(0, -9); g.lineTo(11, -21); g.lineTo(10, -28); g.lineTo(15, -29); g.stroke(); const n = Math.sin(a * 2) * .8; g.fillStyle = FUR(pal, '#6d574f', .15); g.beginPath(); for (let k = 0; k <= 12; k++) { const q = 2.5 + k * .29, r = k % 2 ? 12 : 17; g.lineTo(-5 + Math.cos(q) * r, -33 + n + Math.sin(q) * r); } g.fill(); ell(g, -1, -31 + n, 10, 9, FUR(pal, '#c9a789', .15)); ell(g, 9, -32 + n, 5, 3.4, FUR(pal, '#c9a789', .15)); ell(g, 13.5, -33 + n, 1.8, 1.8, css(pal.dark)); ell(g, 4, -35 + n, 1.4, 1.8, css(pal.dark)); g.strokeStyle = FUR(pal, '#c9a789', .15); g.lineWidth = 3; g.beginPath(); g.moveTo(2, -27 + n); g.lineTo(12, -28); g.stroke();
    ell(g, 18, -26, 2.6, 2.6, '#ffe2a0'); glow(g, 24, -26, 30, [255, 214, 140], .5 * pal.lit); g.restore();
  } },
  // Лис с фонарём машет поезду, заяц машет в ответ
  fox: { p: 1.15, where: ['village', 'forest'], width: 60, life: 30, draw(g, e, s, pal, v, train) {
    const y = s.meadow(e.lx) + 3, c = FUR(pal, '#c07d55', .2), w = FUR(pal, '#efe0cc', .2), a = Math.sin(e.t * 3.2) * .35; if (!e.said && e.sx < v.VW * .7) { e.said = 1; train.poke(0); } g.save(); g.translate(0, y); g.scale(1.3, 1.3); g.strokeStyle = c; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, -6); g.quadraticCurveTo(-24, -4, -22, -20 + a * 6); g.stroke(); ell(g, -22, -21 + a * 6, 4, 5, w); ell(g, 0, -14, 10, 15, c); ell(g, 2, -12, 5.5, 10, w); g.fillStyle = c; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 10, -36); g.lineTo(q * 9, -49); g.lineTo(q * 1, -41); g.fill(); } ell(g, 0, -34, 11, 9.5, c); ell(g, 0, -30, 6, 4.5, w); ell(g, 0, -32.5, 1.8, 1.4, css(pal.dark)); for (const q of [-1, 1]) arc(g, q * 5, -36, 2, 3.5, 5.9, css(pal.dark), 1.4);
    g.save(); g.translate(9, -22); g.rotate(-1.9 + a); g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(19, 0); g.stroke(); g.translate(22, 0); g.rotate(1.9 - a); g.strokeStyle = css(pal.dark); g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 5); g.stroke(); box(g, -5, 5, 10, 13, 3, '#ffdf9c'); glow(g, 0, 11, 50, [255, 200, 120], .4 * Math.max(.3, pal.lit)); g.restore(); g.restore();
  } },
  balloon: { p: .06, where: KINDS, width: 100, life: 110, draw(g, e, s, pal) {
    const y = -400 + Math.sin(e.t * .3) * 14, x = e.t * 3, a = .75 * pal.lit * (.6 + .4 * Math.sin(e.t * .9)); g.save(); g.translate(x, y); g.scale(.85, .85); for (let k = -2; k <= 2; k++) { g.fillStyle = FUR(pal, k % 2 ? '#e6cfae' : '#c08078', .35); g.beginPath(); g.moveTo(0, 48); g.bezierCurveTo(k * 17 - 9, 30, k * 19 - 10, -34, 0, -36); g.bezierCurveTo(k * 19 + 10, -34, k * 17 + 9, 30, 0, 48); g.fill(); } g.strokeStyle = css(pal.dark); g.lineWidth = 1; g.beginPath(); g.moveTo(-5, 42); g.lineTo(-6, 58); g.moveTo(5, 42); g.lineTo(6, 58); g.stroke(); box(g, -8, 57, 16, 11, 2, FUR(pal, '#8a6a52', .3)); glow(g, 0, 22, 62, [255, 184, 104], a); g.restore();
  } },
};
class Director {
  constructor() { this.list = []; this.next = 9; this.last = []; }
  start(name, s, v) { const E = EVENTS[name], e = { name, t: 0, dt: 0, ...E }; e.x0 = E.free || !E.p ? 0 : name === 'balloon' ? v.VW * .55 : name === 'whale' ? v.VW * .75 : v.VW + E.width * .7; e.lx = e.x0 + s.X * E.p; e.sx = e.x0; this.list.push(e); return e; }
  update(dt, s, v) {
    for (const e of this.list) { e.t += dt; e.dt = dt; if (!e.free && e.p) e.sx = e.lx - s.X * e.p; } this.list = this.list.filter(e => e.t < e.life && (e.free || !e.p || e.sx > -e.width - 160) && !(e.free && e.t > 27));
    if ((this.next -= dt) > 0 || this.list.length > 1) return; this.next = 16 + Math.random() * 14;
    const land = c => { const [a, b, k] = s.land.at(c); return k < .5 ? a : b; }, ok = Object.keys(EVENTS).filter(n => { const E = EVENTS[n]; if (this.last.includes(n) || this.list.some(e => e.name === n)) return false; const c = E.p ? s.X + (v.VW / 2 + E.width) / Math.max(E.p, .25) : s.X, soon = s.X + (E.free ? 2600 : 1200); return E.where.includes(land(c)) && (E.p < .25 || E.where.includes(land(soon))); });
    if (!ok.length) { this.next = 5; return; } const n = ok[Math.random() * ok.length | 0]; this.last = [n, ...this.last].slice(0, 3); return this.start(n, s, v);
  }
  draw(g, set, ps, s, pal, v, train) { for (const e of this.list) if (ps.includes(e.p)) { set(e.p); g.save(); g.translate(e.p && !e.free ? e.sx : e.x0, 0); e.draw(g, e, s, pal, v, train); g.restore(); } }
}
