// Рисование: предметы, человечки, звери, земля. Свет падает слева сверху.
const mix = (a, b, t) => { const f = (s, i) => parseInt(s.slice(i, i + 2), 16); return '#' + [1, 3, 5].map(i => Math.round(f(a, i) + (f(b, i) - f(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
const dark = (c, t = .22) => mix(c, '#2a1840', t), light = (c, t = .25) => mix(c, '#fff6dc', t);
const rr = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } };
const el = (g, x, y, a, b, f, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); if (f) { g.fillStyle = f; g.fill(); } };
const pa = (g, d, f) => { const p = new Path2D(d); g.fillStyle = f; g.fill(p); return p; };
const ln = (g, d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
const grad = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };

// ---------- человечки ----------
const HATS = { none: 'Без шапки', pom: 'С помпоном', cap: 'Кепка', panama: 'Панама', crown: 'Корона', cone: 'Колпак', bow: 'Бант' };
const COLORS = ['#b9736c', '#c48f68', '#c9ae72', '#86a17f', '#72a09c', '#7f9dbd', '#8583ae', '#a283a8', '#c493a1', '#927766'];
const SKINS = ['#f0d6bf', '#e2bd9e', '#bd9273', '#8a6753'], HAIRS = ['#5a463f', '#8a6450', '#c2a473', '#433e48', '#a87566', '#cfcac2'];

function drawHat(g, k, c) {
  const a = mix(c, '#fff6dc', .3), b = dark(c, .15);
  if (k === 'pom') { pa(g, 'M-19 -57Q-19 -78 0 -78Q19 -78 19 -57Z', a); rr(g, -21, -62, 42, 9, 4, b); el(g, 0, -80, 6, 6, '#fff7ea'); }
  if (k === 'cap') { pa(g, 'M-19 -58Q-18 -76 0 -76Q18 -76 19 -58Z', a); rr(g, -8, -62, 32, 7, 4, b); }
  if (k === 'panama') { rr(g, -14, -76, 28, 18, 8, '#e9dfc8'); rr(g, -26, -63, 52, 8, 4, '#d3c5a5'); rr(g, -14, -66, 28, 4, 1, c); }
  if (k === 'crown') { pa(g, 'M-15 -62L-17 -80L-7 -72L0 -84L7 -72L17 -80L15 -62Z', '#d6bf8c'); rr(g, -15, -66, 30, 6, 2, '#b89b62'); el(g, 0, -63, 2.4, 2.4, '#b9736c'); }
  if (k === 'cone') { pa(g, 'M-14 -62L2 -98L14 -62Q0 -57 -14 -62Z', a); el(g, 2, -98, 5, 5, '#d6bf8c'); el(g, -3, -70, 2.6, 2.6, b); el(g, 5, -77, 2.6, 2.6, b); }
  if (k === 'bow') { pa(g, 'M4 -70L-12 -80V-60ZM4 -70L20 -80V-60Z', a); el(g, 4, -70, 4.5, 4.5, b); }
}
function eyes(g, x, y, gap, o, big = 1) {
  const m = o.mood, blink = (o.t + o.seed) % 3.7 < .13;
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    if (m === 'sleep' || (blink && m !== 'wow')) ln(g, `M${ex - 4} ${y}q4 3 8 0`, '#453d49', 2.2);
    else if (m === 'happy') ln(g, `M${ex - 4} ${y + 2}q4 -6 8 0`, '#453d49', 2.4);
    else if (m === 'dizzy') ln(g, `M${ex - 3} ${y - 3}l6 6M${ex + 3} ${y - 3}l-6 6`, '#453d49', 2.2);
    else {
      const r = (m === 'wow' || m === 'scared' ? 6.4 : 5.4) * big;
      el(g, ex, y, r, r * 1.08, '#fff'); const p = m === 'wow' || m === 'scared' ? 2.4 : 3.1;
      el(g, ex + (o.dir?.x || 0) * 2.2, y + (o.dir?.y || 0) * 1.6, p * big, p * big, '#453d49');
    }
  }
}
function drawHead(g, o) {
  const l = o.look, back = o.dir.y < -.75 && (!o.pose || ['push', 'climb', 'look'].includes(o.pose)), fx = o.dir.x * 5;
  el(g, 0, -52, 19, 18.5, l.skin); el(g, -19, -51, 4, 5, l.skin); el(g, 19, -51, 4, 5, dark(l.skin, .1));
  if (back) { el(g, 0, -54, 19.5, 18, l.hair); drawHat(g, l.hat, l.color); return; }
  g.save(); el(g, 0, -52, 19, 18.5); g.clip(); el(g, 13, -44, 14, 22, dark(l.skin, .07)); el(g, fx, -48, 15.5, 16, l.skin); g.restore();
  pa(g, `M-20 -53Q-21 -73 0 -73Q21 -73 20 -53Q${12 + fx} -64 ${2 + fx} -61Q${-8 + fx} -57 -20 -53Z`, l.hair);
  if (o.pose !== 'cover') eyes(g, fx, -50, 7.4, o);
  el(g, fx - 12, -43, 3.6, 2.3, '#dfa99c'); el(g, fx + 12, -43, 3.6, 2.3, '#dfa99c');
  const m = o.mood;
  if (m === 'wow' || m === 'dizzy') el(g, fx, -40.5, 3, 3.8, '#7d5050'); else if (m === 'happy') pa(g, `M${fx - 6} -43Q${fx} -33 ${fx + 6} -43Z`, '#7d5050');
  else if (m === 'scared') ln(g, `M${fx - 5} -40q2.5 -3 5 0t5 0`, '#7d5050', 2); else ln(g, `M${fx - 4} -41.5q4 3.5 8 0`, '#7d5050', 2);
  drawHat(g, l.hat, l.color);
}
function lens(g, x, y) { ln(g, `M${x} ${y}l6 9`, '#8a7060', 4.5); el(g, x - 4, y - 7, 9.5, 9.5, '#d6bf8c'); el(g, x - 4, y - 7, 6.8, 6.8, '#dfe9ec'); el(g, x - 6, y - 9, 2, 2, '#fff'); }
// Рисует человечка с ногами в точке (0, 0)
function drawPerson(g, o) {
  const l = o.look, t = o.t + o.seed, p = o.pose, w = o.moving ? Math.sin(o.walk / 9) : 0, c = l.color, d = dark(c, .18), pants = dark(c, .5);
  g.save();
  if (p === 'fall') { g.translate(0, -12); g.rotate(1.45); g.translate(0, 30); }
  if (p === 'stun') g.rotate(Math.sin(t * 6) * .09);
  let y = p === 'sit' ? 12 : 0, bob = o.moving ? Math.abs(w) * 3 : Math.sin(t * 2) * .8;
  if (p === 'dance') { bob = Math.abs(Math.sin(t * 6)) * 9; g.rotate(Math.sin(t * 6) * .1); }
  if (p === 'laugh') bob = Math.abs(Math.sin(t * 14)) * 3;
  if (p === 'sit') { rr(g, -17, -8, 14, 9, 4, pants); rr(g, 3, -8, 14, 9, 4, pants); }
  else for (const s of [-1, 1]) { const f = Math.max(0, w * s) * 6; rr(g, s * 8 - 5, -14 - f, 10, 13, 4, pants); rr(g, s * 8 - 6 + o.dir.x * 2, -6 - f, 12, 7, 3.5, '#57505c'); }
  g.translate(0, y - bob);
  // Руки: от плеч к ладоням
  const h = { L: [-19, -17 + w * 5], R: [19, -17 - w * 5] };
  if (p === 'cover') { h.L = [-7, -50]; h.R = [7, -50]; }
  if (p === 'dance') { h.L = [-24, -48 + Math.sin(t * 9) * 8]; h.R = [24, -48 - Math.sin(t * 9) * 8]; }
  if (p === 'laugh') { h.L = [-9, -20]; h.R = [9, -20]; }
  if (p === 'shrug') { h.L = [-27, -32]; h.R = [27, -32]; }
  if (p === 'point') h[o.dir.x < 0 ? 'L' : 'R'] = [o.dir.x < 0 ? -32 : 32, -32];
  if (p === 'look') h.R = [17 + Math.sin(t * 4) * 6, -38];
  if (p === 'push') { const k = Math.sin(t * 9) * 2; h.L = [-11 + o.dir.x * 12, -38 + k + o.dir.y * 6]; h.R = [11 + o.dir.x * 12, -38 + k + o.dir.y * 6]; }
  if (p === 'climb') { h.L = [-12, -62]; h.R = [12, -62]; }
  if (p === 'dig') { h.L = [-12, -14 + Math.sin(t * 9) * 9]; h.R = [12, -14 - Math.sin(t * 9) * 9]; }
  const front = ['cover', 'look', 'laugh', 'dig'].includes(p) || p === 'push' && o.dir.y > 0;
  const arms = () => { for (const [k, s] of [['L', -1], ['R', 1]]) { ln(g, `M${s * 12} -30Q${s * 19} ${(h[k][1] - 30) / 2 + 3} ${h[k][0]} ${h[k][1]}`, k === 'R' ? d : c, 9); el(g, h[k][0], h[k][1], 5.4, 5.4, l.skin); } if (o.role === 'seek' && !['cover', 'dance', 'laugh', 'shrug', 'fall', 'push', 'climb', 'dig'].includes(p)) lens(g, h.R[0] + 2, h.R[1] - 6); };
  if (!front) arms();
  rr(g, -15, -37, 30, 29, 12, c); g.save(); g.clip(); g.fillStyle = d; g.fillRect(8, -40, 10, 40); g.fillStyle = light(c, .35); g.fillRect(-16, -24, 32, 5); g.restore();
  drawHead(g, o);
  if (front) arms();
  g.restore();
  if (p === 'fall' || p === 'stun') for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; star(g, (p === 'fall' ? 44 : 0) + Math.cos(a) * 20, (p === 'fall' ? -26 : -82) + Math.sin(a) * 6, 5, '#d6bf8c'); }
}
function star(g, x, y, r, c) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - 1.57, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fillStyle = c; g.fill(); }

// ---------- площадка: ровные спокойные плоскости, без узоров ----------
function board(g, w, m, v) {
  g.fillStyle = m.bg; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); const P = w.plan, y0 = w.rooms[0].b + 6;
  rr(g, 12, y0, w.W - 24, P.edge - y0 + 4, 26, m.yard); rr(g, w.W / 2 - 230, P.side - 32, 460, 62, 24, mix(m.bg, m.yard, .55));
  for (const r of w.rooms) { rr(g, r.x - 12, r.y - 50, r.w + 24, r.h + 62, 8, m.wall); g.fillStyle = mix(m.wall, m.floor, .35); g.fillRect(r.x, r.y - 38, r.w, 38); g.fillStyle = m.floor; g.fillRect(r.x, r.y, r.w, r.h + WALL); rr(g, r.x - 12, r.y - 50, r.w + 24, 12, 6, m.top); }
}
function drawWall(g, q, m) {
  if (q.back) return; const up = 36, tall = q.h > 20 ? 12 : 0;
  rr(g, q.x, q.y - up, q.w, q.h + up, 3, m.wall); rr(g, q.x, q.y - up - tall, q.w, q.h + tall, 3, m.top);
}
function drawCube(g, m) { rr(g, -39, -78, 78, 78, 9, m.cube); g.save(); g.clip(); g.fillStyle = mix(m.cube, '#ffffff', .28); g.fillRect(-39, -78, 78, 32); g.fillStyle = mix(m.cube, '#2f2b3a', .1); g.fillRect(28, -46, 11, 46); g.restore(); }
// dip — насколько прогнулось полотно
function drawTramp(g, m, dip, t) {
  const y = -23 + Math.sin(dip * 14) * dip * 3, k = dip * 13, c = mix(m.cube, '#2f2b3a', .22);
  for (const x of [-44, -16, 16, 44]) rr(g, x - 3, -18, 6, 18 + (Math.abs(x) < 20 ? 3 : -4), 2, c);
  el(g, 0, -22, 56, 21, c); el(g, 0, -24, 56, 21, m.top); el(g, 0, -23, 46, 16, mix(m.cube, '#2f2b3a', .32)); g.save(); el(g, 0, -23, 46, 16); g.clip(); el(g, 0, y + k * .6, 40 - dip * 8, 12, mix(m.cube, '#2f2b3a', .16)); g.restore();
}
