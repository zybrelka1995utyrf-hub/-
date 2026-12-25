// Рисование: предметы, человечки, звери, земля. Свет падает слева сверху.
const mix = (a, b, t) => { const f = (s, i) => parseInt(s.slice(i, i + 2), 16); return '#' + [1, 3, 5].map(i => Math.round(f(a, i) + (f(b, i) - f(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
const dark = (c, t = .22) => mix(c, '#2a1840', t), light = (c, t = .25) => mix(c, '#fff6dc', t);
const rr = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } };
const el = (g, x, y, a, b, f, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); if (f) { g.fillStyle = f; g.fill(); } };
const pa = (g, d, f) => { const p = new Path2D(d); g.fillStyle = f; g.fill(p); return p; };
const ln = (g, d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
const grad = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
// Коробчатый предмет: крышка сверху, лицевая сторона и тень справа
const slab = (g, w, h, t, c, r = 6) => { rr(g, -w / 2, -h, w, h, r, c); g.save(); g.clip(); g.fillStyle = light(c); g.fillRect(-w / 2, -h, w, t); g.fillStyle = dark(c, .16); g.fillRect(w / 2 - w * .1, -h + t, w, h); g.restore(); };
const blob = (g, pts, c) => { for (const [x, y, r] of pts) el(g, x + 3, y + 5, r, r * .92, dark(c, .2)); for (const [x, y, r] of pts) el(g, x, y, r, r * .92, c); for (const [x, y, r] of pts) el(g, x - r * .25, y - r * .3, r * .55, r * .42, light(c, .2)); };

const DRAW = {
  sofa(g) { rr(g, -85, -80, 170, 74, 18, '#c8553d'); rr(g, -77, -74, 74, 46, 12, '#de6e52'); rr(g, 3, -74, 74, 46, 12, '#de6e52'); rr(g, -72, -40, 144, 26, 9, '#ef8a69'); rr(g, -72, -22, 144, 18, 6, '#b94a35'); rr(g, -92, -52, 28, 50, 12, '#d6634a'); rr(g, 64, -52, 28, 50, 12, '#b94a35'); g.save(); g.translate(-42, -46); g.rotate(-.25); rr(g, -15, -14, 30, 27, 7, '#f6c453'); ln(g, 'M-8 -6L8 6M8 -6L-8 6', '#e0a02f', 3); g.restore(); },
  armchair(g) { rr(g, -40, -82, 80, 76, 24, '#2f7f86'); rr(g, -30, -74, 60, 48, 16, '#3d989f'); rr(g, -30, -36, 60, 22, 9, '#59b5b8'); rr(g, -46, -48, 22, 46, 10, '#3a9097'); rr(g, 24, -48, 22, 46, 10, '#276b72'); rr(g, -26, -16, 52, 13, 4, '#276b72'); },
  wardrobe(g) { slab(g, 104, 146, 10, '#a76a3f', 7); rr(g, -46, -130, 92, 118, 4, '#8a5330'); rr(g, -43, -127, 41, 112, 4, '#bb7c4c'); rr(g, 2, -127, 41, 112, 4, '#b07143'); el(g, -8, -56, 3, 3, '#f6c453'); el(g, 8, -56, 3, 3, '#f6c453'); rr(g, -48, -8, 12, 8, 3, '#6d3f24'); rr(g, 36, -8, 12, 8, 3, '#6d3f24'); },
  table(g) { pa(g, 'M-62 -58H62L66 -14Q54 -6 44 -13Q32 -5 22 -13Q10 -5 0 -13Q-10 -5 -22 -13Q-32 -5 -44 -13Q-54 -6 -66 -14Z', '#e8e2cf'); g.fillStyle = '#d95d4e'; for (let i = -54; i < 60; i += 24) g.fillRect(i, -40, 11, 24); rr(g, -64, -62, 128, 24, 9, '#fffaf0'); el(g, -34, -52, 13, 6, '#5fb7b5'); el(g, -34, -54, 9, 4, '#f6c453'); rr(g, 22, -70, 15, 17, 4, '#d95d4e'); ln(g, 'M38 -65q8 3 0 8', '#d95d4e', 3); },
  box(g) { slab(g, 66, 46, 0, '#cf9a5f', 3); pa(g, 'M-33 -46L-43 -34L-37 -30L-31 -40ZM33 -46L43 -34L37 -30L31 -40Z', '#e3b37a'); rr(g, -33, -48, 66, 8, 2, '#e3b37a'); rr(g, -7, -40, 14, 38, 1, '#e9c795'); ln(g, 'M14 -24l5 -7l5 7M19 -31v14', '#8a5a30', 2.5); },
  basket(g) { rr(g, -32, -52, 64, 50, 13, '#d9a45b'); for (let j = -42; j < -6; j += 10) for (let i = -28 + (j / 10 % 2 ? 6 : 0); i < 26; i += 13) rr(g, i, j, 9, 5, 2, '#b98240'); rr(g, -35, -57, 70, 12, 6, '#ecc284'); pa(g, 'M10 -53Q24 -52 27 -30Q20 -24 14 -31Q15 -44 10 -53Z', '#7fb8d8'); },
  fridge(g) { slab(g, 70, 134, 7, '#dfeef0', 10); g.fillStyle = '#a9c5cb'; g.fillRect(-35, -88, 70, 3); rr(g, -27, -116, 5, 20, 2, '#8ba9b1'); rr(g, -27, -78, 5, 30, 2, '#8ba9b1'); rr(g, 2, -74, 18, 20, 2, '#fff7d0'); el(g, 11, -75, 3, 3, '#d95d4e'); ln(g, 'M6 -66h10M6 -60h7', '#b9a978', 1.5); },
  bush(g) { blob(g, [[-32, -24, 23], [32, -24, 23], [-13, -42, 23], [15, -44, 24], [0, -20, 22]], '#4d9a4f'); for (const [x, y] of [[-34, -30], [-8, -52], [24, -38], [8, -18], [40, -20]]) el(g, x, y, 3.6, 3.6, '#e2524a'); },
  oak(g) { pa(g, 'M-22 0Q-15 -26 -17 -80H17Q14 -26 25 0Q12 -5 0 -1Q-12 -5 -22 0Z', '#8a5a3a'); pa(g, 'M6 -80H17Q14 -26 25 0Q14 -5 8 -3Z', '#6f4530'); el(g, -3, -40, 5, 7, '#573424'); blob(g, [[-56, -112, 36], [56, -112, 36], [-28, -150, 40], [30, -152, 40], [0, -114, 42]], '#5da84d'); },
  fir(g) { rr(g, -8, -20, 16, 20, 3, '#7d5330'); for (const [y, w] of [[-14, 60], [-62, 50], [-106, 38]]) { pa(g, `M0 ${y - 72}Q${w * .45} ${y - 24} ${w} ${y}Q${w * .5} ${y + 9} 0 ${y + 6}Q${-w * .5} ${y + 9} ${-w} ${y}Q${-w * .45} ${y - 24} 0 ${y - 72}Z`, '#2f7f62'); pa(g, `M0 ${y - 72}Q${w * .45} ${y - 24} ${w} ${y}Q${w * .6} ${y + 8} ${w * .25} ${y + 7}Q${w * .3} ${y - 30} 0 ${y - 72}Z`, '#256a55'); } },
  rock(g) { pa(g, 'M-56 -4Q-60 -44 -28 -66Q4 -84 34 -62Q60 -40 56 -4Q0 6 -56 -4Z', '#9aa3ab'); pa(g, 'M34 -62Q60 -40 56 -4Q30 2 10 0Q36 -26 14 -72Z', '#7b858f'); pa(g, 'M-40 -44Q-24 -66 -4 -68Q-14 -52 -40 -44Z', '#c3cacf'); el(g, -30, -8, 18, 7, '#6fae55'); el(g, -16, -5, 13, 5, '#5da84d'); },
  log(g) { rr(g, -73, -38, 146, 36, 17, '#9a6641'); rr(g, -60, -34, 116, 8, 4, '#b98256'); ln(g, 'M-40 -18H0M14 -12H46', '#7d5030', 3); el(g, 60, -20, 13, 18, '#e8c290'); el(g, 60, -20, 8, 11, '#d2a36b'); el(g, 60, -20, 3, 5, '#b98256'); el(g, -48, -37, 15, 5, '#6fae55'); },
  stump(g) { pa(g, 'M-28 -34L-34 -1Q0 5 34 -1L28 -34Z', '#8a5a3a'); pa(g, 'M12 -34H28L34 -1Q24 3 14 2Z', '#6f4530'); el(g, 0, -34, 29, 9, '#e8c290'); el(g, 0, -34, 18, 5.4, '#d2a36b'); el(g, 0, -34, 8, 2.6, '#b98256'); },
  boat(g) { pa(g, 'M-98 -48Q0 -34 98 -52Q88 -6 54 -2H-56Q-86 -8 -98 -48Z', '#3d86b8'); pa(g, 'M98 -52Q88 -6 54 -2H20Q64 -14 76 -46Z', '#2f6a98'); pa(g, 'M-98 -48Q0 -34 98 -52L96 -42Q0 -24 -96 -38Z', '#fff7ea'); ln(g, 'M-88 -24Q0 -12 86 -26', '#5da5d2', 3); ln(g, 'M34 -40L74 -64', '#b98256', 5); el(g, 78, -66, 10, 5, '#c9945f', -.5); },
  palm(g) { ln(g, 'M2 -4Q-10 -70 12 -150', '#a8754a', 21); ln(g, 'M-6 -30h14M-8 -58h14M-5 -86h14M0 -112h14', '#8a5a3a', 4); for (const [a, b, c] of [[-80, -140, 1], [96, -136, 0], [-56, -188, 0], [76, -190, 1], [-34, -118, 1], [60, -114, 0]]) { pa(g, `M12 -154Q${(a + 12) / 2} ${b - 34} ${a} ${b}Q${(a + 12) / 2} ${b - 6} 12 -154Z`, c ? '#4fae62' : '#3a9356'); } el(g, 4, -148, 8, 8, '#6f4530'); el(g, 20, -146, 8, 8, '#7d5030'); },
  castle(g) { pa(g, 'M-60 -2L-50 -56H50L60 -2Q0 5 -60 -2Z', '#e9bd6e'); pa(g, 'M30 -56H50L60 -2Q46 2 34 2Z', '#cf9c4c'); for (const x of [-42, 42]) { rr(g, x - 15, -78, 30, 40, 3, '#efc97f'); for (const i of [-13, -3, 7]) rr(g, x + i, -84, 6, 8, 1, '#efc97f'); } for (const i of [-20, -6, 8]) rr(g, i, -62, 10, 8, 1, '#f3d391'); pa(g, 'M-11 -2V-20Q0 -34 11 -20V-1Z', '#9a6d33'); ln(g, 'M-42 -84v-12', '#8a5a3a', 2.5); pa(g, 'M-41 -96L-26 -91L-41 -86Z', '#ef6a5a'); el(g, 28, -20, 5, 4, '#fff7ea'); },
  coolbox(g) { slab(g, 76, 40, 0, '#ef6a5a', 7); rr(g, -40, -48, 80, 16, 6, '#fff7ea'); rr(g, -12, -36, 24, 7, 3, '#d8cdb8'); rr(g, -24, -24, 48, 5, 2, '#fff7ea'); },
  barrel(g) { pa(g, 'M-24 -60Q-34 -30 -24 -2Q0 4 24 -2Q34 -30 24 -60Z', '#b07143'); pa(g, 'M12 -60H24Q34 -30 24 -2Q18 1 12 1Q22 -30 12 -60Z', '#8a5330'); for (const y of [-48, -14]) ln(g, `M-28 ${y}Q0 ${y + 6} 28 ${y}`, '#7f8a94', 5); el(g, 0, -60, 25, 7, '#6d3f24'); },
  mound(g) { pa(g, 'M-60 0Q-40 -26 -6 -27Q36 -30 60 0Q0 7 -60 0Z', '#efcf8f'); pa(g, 'M10 -27Q42 -24 60 0Q36 3 14 3Q34 -10 10 -27Z', '#dcb26c'); el(g, -24, -9, 5, 4, '#ef8a69'); },
  desk(g) { rr(g, -67, -54, 134, 13, 4, '#d9a872'); rr(g, -64, -42, 128, 38, 4, '#8f6b58'); rr(g, 26, -39, 34, 33, 3, '#a98370'); el(g, 43, -28, 3, 2, '#f0dfc6'); rr(g, -34, -98, 60, 40, 5, '#39415f'); rr(g, -30, -94, 52, 31, 3, '#9fe0ea'); ln(g, 'M-24 -86h26M-24 -79h36M-24 -72h18', '#4c97b5', 3); rr(g, -8, -58, 8, 8, 1, '#39415f'); rr(g, 38, -64, 11, 12, 3, '#ef6a5a'); rr(g, -60, -57, 18, 5, 1, '#fff7ea'); },
  cabinet(g) { slab(g, 96, 134, 8, '#7d8bb0', 5); for (const [i, x] of [-44, 2].entries()) { rr(g, x, -120, 42, 108, 3, i ? '#6c799d' : '#8b99bd'); } ln(g, 'M-6 -58v12M6 -58v12', '#dfe5f3', 3); rr(g, -26, -146, 38, 14, 2, '#cf9a5f'); },
  printer(g) { slab(g, 84, 30, 0, '#5f6b8c', 4); rr(g, -42, -72, 84, 48, 8, '#e9ecf4'); rr(g, 28, -72, 14, 48, 6, '#c2c8d8'); rr(g, -30, -52, 56, 9, 3, '#39415f'); pa(g, 'M-22 -48H18L22 -28H-18Z', '#fff'); ln(g, 'M-14 -42h24M-12 -36h24', '#b8c0d2', 2); el(g, 20, -62, 3, 3, '#5fd08a'); rr(g, -34, -82, 48, 11, 4, '#c2c8d8'); },
  vending(g) { slab(g, 86, 148, 8, '#d94f5c', 7); rr(g, -36, -134, 52, 92, 4, '#ffeec2'); const cs = ['#ef6a5a', '#4c97d5', '#5fae5b', '#f6a13c']; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) rr(g, -31 + i * 16, -130 + j * 22, 11, 15, 3, cs[(i + j * 2) % 4]); rr(g, 21, -120, 15, 20, 2, '#39415f'); el(g, 28, -90, 3, 3, '#f6c453'); rr(g, -36, -34, 52, 18, 4, '#4a2036'); },
  bin(g) { pa(g, 'M-23 -50L-18 -1Q0 4 18 -1L23 -50Z', '#6b7799'); pa(g, 'M10 -50H23L18 -1Q12 1 8 1Z', '#525d7e'); rr(g, -26, -55, 52, 10, 4, '#8b97b8'); ln(g, 'M-10 -38l2 28M2 -38v28', '#525d7e', 3); },
  logs(g) { for (const [y, n] of [[-14, 4], [-36, 3], [-58, 4], [-80, 3]]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 24; el(g, x, y, 13, 12.5, '#8a5a3a'); el(g, x - 1, y - 1, 10, 9.5, '#e8c290'); el(g, x - 1, y - 1, 6, 5.5, '#d2a36b'); el(g, x - 1, y - 1, 2.5, 2.2, '#b98256'); } ln(g, 'M-50 -2V-88M50 -2V-88', '#6f4530', 5); },
  boatup(g) { pa(g, 'M0 -140Q46 -100 42 -40Q40 -8 26 -1H-26Q-40 -8 -42 -40Q-46 -100 0 -140Z', '#3d86b8'); pa(g, 'M0 -140Q46 -100 42 -40Q40 -8 26 -1H12Q30 -60 0 -140Z', '#2f6a98'); pa(g, 'M0 -122Q32 -92 30 -42Q28 -14 18 -9H-18Q-28 -14 -30 -42Q-32 -92 0 -122Z', '#c9945f'); ln(g, 'M-29 -40H29M-27 -72H27', '#fff7ea', 7); },
  cratepile(g) { for (const [x, y] of [[-21, 0], [21, 0], [0, -42]]) { rr(g, x - 21, y - 43, 42, 42, 3, '#d9a45b'); rr(g, x - 16, y - 38, 32, 32, 2, '#b98240'); ln(g, `M${x - 15} ${y - 37}l30 30`, '#ecc284', 6); rr(g, x - 21, y - 43, 42, 7, 2, '#ecc284'); } el(g, -8, -88, 9, 8, '#f08a3c'); el(g, 8, -88, 9, 8, '#f2bd3a'); el(g, 0, -96, 8, 7, '#e2524a'); },
};

// ---------- человечки ----------
const HATS = { none: 'Без шапки', pom: 'С помпоном', cap: 'Кепка', panama: 'Панама', crown: 'Корона', cone: 'Колпак', bow: 'Бант' };
const COLORS = ['#e2524a', '#f08a3c', '#f2bd3a', '#58a856', '#2f9c95', '#4c8fd6', '#6a63c9', '#b160b8', '#ec7fa4', '#8a5f48'];
const SKINS = ['#f8d2ae', '#eebb90', '#c98d62', '#8d5a3e'], HAIRS = ['#4a2f28', '#8a4f2a', '#d99a3e', '#2c2433', '#c2553a', '#d8d3cb'];

function drawHat(g, k, c) {
  const a = mix(c, '#fff6dc', .3), b = dark(c, .15);
  if (k === 'pom') { pa(g, 'M-19 -57Q-19 -78 0 -78Q19 -78 19 -57Z', a); rr(g, -21, -62, 42, 9, 4, b); el(g, 0, -80, 6, 6, '#fff7ea'); }
  if (k === 'cap') { pa(g, 'M-19 -58Q-18 -76 0 -76Q18 -76 19 -58Z', a); rr(g, -8, -62, 32, 7, 4, b); }
  if (k === 'panama') { rr(g, -14, -76, 28, 18, 8, '#f3e2b8'); rr(g, -26, -63, 52, 8, 4, '#e3cb95'); rr(g, -14, -66, 28, 4, 1, c); }
  if (k === 'crown') { pa(g, 'M-15 -62L-17 -80L-7 -72L0 -84L7 -72L17 -80L15 -62Z', '#f6c453'); rr(g, -15, -66, 30, 6, 2, '#dc9d2c'); el(g, 0, -63, 2.4, 2.4, '#e2524a'); }
  if (k === 'cone') { pa(g, 'M-14 -62L2 -98L14 -62Q0 -57 -14 -62Z', a); el(g, 2, -98, 5, 5, '#f6c453'); el(g, -3, -70, 2.6, 2.6, b); el(g, 5, -77, 2.6, 2.6, b); }
  if (k === 'bow') { pa(g, 'M4 -70L-12 -80V-60ZM4 -70L20 -80V-60Z', a); el(g, 4, -70, 4.5, 4.5, b); }
}
function eyes(g, x, y, gap, o, big = 1) {
  const m = o.mood, blink = (o.t + o.seed) % 3.7 < .13;
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    if (m === 'sleep' || (blink && m !== 'wow')) ln(g, `M${ex - 4} ${y}q4 3 8 0`, '#38243c', 2.2);
    else if (m === 'happy') ln(g, `M${ex - 4} ${y + 2}q4 -6 8 0`, '#38243c', 2.4);
    else if (m === 'dizzy') ln(g, `M${ex - 3} ${y - 3}l6 6M${ex + 3} ${y - 3}l-6 6`, '#38243c', 2.2);
    else {
      const r = (m === 'wow' || m === 'scared' ? 6.4 : 5.4) * big;
      el(g, ex, y, r, r * 1.08, '#fff'); const p = m === 'wow' || m === 'scared' ? 2.4 : 3.1;
      el(g, ex + (o.dir?.x || 0) * 2.2, y + (o.dir?.y || 0) * 1.6, p * big, p * big, '#38243c');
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
  el(g, fx - 12, -43, 3.6, 2.3, '#f0907f'); el(g, fx + 12, -43, 3.6, 2.3, '#f0907f');
  const m = o.mood;
  if (m === 'wow' || m === 'dizzy') el(g, fx, -40.5, 3, 3.8, '#7a2f38'); else if (m === 'happy') pa(g, `M${fx - 6} -43Q${fx} -33 ${fx + 6} -43Z`, '#7a2f38');
  else if (m === 'scared') ln(g, `M${fx - 5} -40q2.5 -3 5 0t5 0`, '#7a2f38', 2); else ln(g, `M${fx - 4} -41.5q4 3.5 8 0`, '#7a2f38', 2);
  drawHat(g, l.hat, l.color);
}
function lens(g, x, y) { ln(g, `M${x} ${y}l6 9`, '#8a5330', 4.5); el(g, x - 4, y - 7, 9.5, 9.5, '#f6c453'); el(g, x - 4, y - 7, 6.8, 6.8, '#cdeefa'); el(g, x - 6, y - 9, 2, 2, '#fff'); }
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
  else for (const s of [-1, 1]) { const f = Math.max(0, w * s) * 6; rr(g, s * 8 - 5, -14 - f, 10, 13, 4, pants); rr(g, s * 8 - 6 + o.dir.x * 2, -6 - f, 12, 7, 3.5, '#4a3346'); }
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
  if (p === 'fall' || p === 'stun') for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; star(g, (p === 'fall' ? 44 : 0) + Math.cos(a) * 20, (p === 'fall' ? -26 : -82) + Math.sin(a) * 6, 5, '#f6c453'); }
}
function star(g, x, y, r, c) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - 1.57, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fillStyle = c; g.fill(); }

// ---------- земля ----------
// v — видимая область: рисуем с запасом, чтобы карта заполняла весь экран
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const LOOK = {
  home: { floor: [['#e9bd86', '#dfae74'], ['#f3ead8', '#cfe3df']], wall: '#f7d9b0', top: '#fff3dc', side: '#efc894', door: '#b9714f', yard: '#ead9a2', plug: '#f49a78' },
  forest: { floor: [['#b9dc84', '#a8d072'], ['#b9dc84', '#a8d072']], wall: '#a9744a', top: '#c79561', side: '#9a6641', door: '#7d5330', yard: '#e3cf93', plug: '#4d9a4f' },
  beach: { floor: [['#f8e3b2', '#efd395'], ['#f8e3b2', '#efd395']], wall: '#fff7ea', top: '#ffffff', side: '#4bb0b8', door: '#f6c453', yard: '#ecca84', plug: '#ef6a5a' },
  office: { floor: [['#7f8fb8', '#7786ae'], ['#9d8ab0', '#937fa6']], wall: '#aab6d8', top: '#dfe5f6', side: '#94a1c8', door: '#5fa3a6', yard: '#4a4a86', plug: '#f6c453' },
};
const GROUND = {
  home(g, w, v) { meadow(g, v, '#a9cf7c', '#98c26c', seeded(11)); },
  forest(g, w, v) {
    const R = seeded(23); meadow(g, v, '#9fcf6e', '#8fc262', R);
    for (let i = 0; i < 170; i++) { const x = v.x0 + R() * (v.x1 - v.x0), y = v.y0 + R() * (v.y1 - v.y0); if (x > -60 && x < w.W + 60 && y > 40 && y < w.H + 200) continue; g.save(); g.translate(x, y); g.scale(.9, .9); (i % 4 ? DRAW.fir : DRAW.oak)(g); g.restore(); }
  },
  beach(g, w, v) {
    g.fillStyle = '#f3d79a'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); const R = seeded(31);
    for (let i = 0; i < 420; i++) el(g, v.x0 + R() * (v.x1 - v.x0), 60 + R() * (v.y1 - 60), 2 + R() * 2, 1.5, i % 3 ? '#e6c37d' : '#fbe9bd');
    g.fillStyle = grad(g, v.y0, 20, '#2f94bd', '#6fcfd6'); g.fillRect(v.x0, v.y0, v.x1 - v.x0, Math.max(0, 6 - v.y0));
    for (const [x, y] of [[-70, 250], [w.W + 60, 330], [-90, 560], [w.W + 90, 620]]) { g.save(); g.translate(x, y); DRAW.palm(g); g.restore(); }
  },
  office(g, w, v) { g.fillStyle = grad(g, v.y0, v.y1, '#232350', '#3b3470'); g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); const R = seeded(5); for (let i = 0; i < 240; i++) rr(g, v.x0 + R() * (v.x1 - v.x0), v.y0 + R() * (v.y1 - v.y0), 7, 9, 1, ['#f7cf74', '#4d4a8c', '#4d4a8c', '#7c78c2'][i % 4]); },
};
function meadow(g, v, a, b, R) {
  g.fillStyle = a; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  for (let i = 0; i < 70; i++) el(g, v.x0 + R() * (v.x1 - v.x0), v.y0 + R() * (v.y1 - v.y0), 40 + R() * 70, 18 + R() * 26, i % 2 ? b : mix(a, '#fff6b0', .16));
  for (let i = 0; i < 220; i++) { const x = v.x0 + R() * (v.x1 - v.x0), y = v.y0 + R() * (v.y1 - v.y0); if (i % 4) ln(g, `M${x - 4} ${y - 7}L${x} ${y}L${x + 4} ${y - 8}`, dark(b, .16), 2); else { const c = ['#fff7ea', '#f6c453', '#ee8fa8'][i % 3]; for (let k = 0; k < 5; k++) el(g, x + Math.cos(k * 1.26) * 3.6, y + Math.sin(k * 1.26) * 3.2, 2.5, 2.3, c); el(g, x, y, 2, 2, '#e59a2c'); } }
}
// Поле игры, две комнаты и полоса для попавшихся за краем
function board(g, w, id) {
  const L = LOOK[id], P = w.plan, y0 = w.rooms[0].b + 6;
  rr(g, 12, y0, w.W - 24, P.edge - y0 + 4, 26, L.yard); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([2, 15]); g.stroke(new Path2D(`M30 ${P.edge}H${w.W - 30}`)); g.setLineDash([]);
  rr(g, w.W / 2 - 240, P.side - 32, 480, 66, 24, id === 'office' ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.42)');
  w.rooms.forEach((r, i) => {
    const [a, b] = L.floor[i]; g.save(); g.beginPath(); g.rect(r.x, r.y - 70, r.w, r.h + 84); g.clip(); g.fillStyle = a; g.fillRect(r.x, r.y, r.w, r.h + 14); g.fillStyle = b;
    if (id === 'home' && i) { for (let x = 0; x < r.w; x += 40) for (let y = 0; y < r.h + 14; y += 40) if ((x + y) / 40 % 2) g.fillRect(r.x + x, r.y + y, 40, 40); }
    else if (id === 'home' || id === 'office') for (let y = 0, n = 0; y < r.h; y += 24, n++) { g.fillRect(r.x, r.y + y, r.w, 2); for (let x = n % 2 * 70; x < r.w; x += 140) g.fillRect(r.x + x, r.y + y, 2, 24); }
    else { const R = seeded(7 + i); for (let k = 0; k < 40; k++) el(g, r.x + R() * r.w, r.y + R() * r.h, id === 'beach' ? 3 : 15, id === 'beach' ? 2 : 6, b); }
    // Задняя стена
    g.fillStyle = grad(g, r.y - 66, r.y, light(L.wall, .2), L.wall); g.fillRect(r.x, r.y - 66, r.w, 66);
    if (id === 'beach') { g.fillStyle = L.side; for (let x = 0; x < r.w; x += 44) g.fillRect(r.x + x, r.y - 66, 22, 66); }
    if (id === 'forest') for (let y = -66; y < 0; y += 22) { ln(g, `M${r.x} ${r.y + y + 21}H${r.x + r.w}`, '#7d5330', 3); ln(g, `M${r.x} ${r.y + y + 5}H${r.x + r.w}`, '#c08a5c', 3); }
    if (id === 'home') for (const q of [.3, .72]) { const x = r.x + r.w * q; rr(g, x - 27, r.y - 56, 54, 42, 4, '#a76a3f'); rr(g, x - 21, r.y - 50, 42, 30, 2, '#9fd3e0'); pa(g, `M${x - 21} ${r.y - 20}l14 -18l12 12l6 -6l10 12Z`, '#5da84d'); }
    if (id === 'office') for (const q of [.28, .72]) { const x = r.x + r.w * q; rr(g, x - 50, r.y - 58, 100, 46, 4, L.top); rr(g, x - 45, r.y - 53, 90, 36, 2, '#2b2c63'); for (let k = 0; k < 5; k++) { const h = 12 + (k * 13) % 20; g.fillStyle = '#4a4c92'; g.fillRect(x - 42 + k * 17, r.y - 17 - h, 14, h); g.fillStyle = '#f7cf74'; g.fillRect(x - 38 + k * 17, r.y - 13 - h, 3, 4); } }
    g.fillStyle = 'rgba(42,24,64,.12)'; g.fillRect(r.x, r.y, r.w, 11); g.restore();
    rr(g, r.x - 12, r.y - 78, r.w + 24, 13, 4, L.top);
    rr(g, r.door - 30, r.b + 20, 60, 22, 6, id === 'office' ? '#5fa3a6' : '#c9574c'); ln(g, `M${r.door - 22} ${r.b + 25}h44M${r.door - 22} ${r.b + 37}h44`, 'rgba(255,255,255,.5)', 2);
  });
}
// Стены, окно и дверь спереди низкие, чтобы была видна комната
function drawWall(g, q, id) {
  const L = LOOK[id], up = 40; if (q.back) return;
  if (!q.window) { g.fillStyle = 'rgba(42,24,64,.13)'; g.fillRect(q.x, q.y + q.h, q.w, 7); rr(g, q.x, q.y - up, q.w, q.h + up, 3, L.side); if (id === 'forest' && q.w > 14) for (let y = 14; y < up; y += 13) ln(g, `M${q.x} ${q.y - up + y + 12}h${q.w}`, '#7d5330', 2.5); rr(g, q.x, q.y - up - (q.h > 20 ? 26 : 0), q.w, q.h + (q.h > 20 ? 26 : 0), 3, L.top); return; }
  const r = q.window, x = q.x, w = q.w, y = q.y + q.h;
  rr(g, x, y - 16, w, 16, 2, L.side); g.fillStyle = 'rgba(190,235,250,.28)'; g.fillRect(x, y - 46, w, 32);
  if (r.plug) { rr(g, x + 5, y - 48, w - 10, 36, 13, L.plug); rr(g, x + 11, y - 44, w - 28, 9, 5, light(L.plug, .4)); ln(g, `M${x + w / 2 - 6} ${y - 30}l12 9m0 -9l-12 9`, dark(L.plug, .2), 3); }
  rr(g, x - 3, y - 18, w + 6, 7, 3, '#fffaf0'); rr(g, x - 3, y - 52, w + 6, 7, 3, '#fffaf0'); rr(g, x - 3, y - 52, 6, 40, 2, '#fffaf0'); rr(g, x + w - 3, y - 52, 6, 40, 2, '#fffaf0');
}
function drawDoor(g, r, id, t) {
  const L = LOOK[id], y = r.b + WALL, a = r.door - DOOR / 2, shake = r.push > .02 && r.shut ? Math.sin(t * 22) * 1.3 : 0;
  if (r.shut) { rr(g, a + 2 + shake, y - 50, DOOR - 4, 50, 4, L.door); rr(g, a + 10 + shake, y - 43, DOOR - 20, 15, 3, dark(L.door, .15)); rr(g, a + 10 + shake, y - 23, DOOR - 20, 17, 3, dark(L.door, .15)); el(g, a + DOOR - 11 + shake, y - 25, 3.6, 3.6, '#fff3c4'); }
  else rr(g, a - 6, y - 46, 9, 62, 3, dark(L.door, .12));
  rr(g, a - 5, y - 55, 7, 55, 2, '#fffaf0'); rr(g, a + DOOR - 2, y - 55, 7, 55, 2, '#fffaf0');
}
function drawHole(g, h) { const s = h.size; el(g, h.x, h.y + 2, 30 * s, 13 * s, '#a8754a'); for (const [x, y, r] of [[-24, 3, 8], [-12, 9, 9], [6, 11, 9], [22, 5, 8]]) el(g, h.x + x * s, h.y + y * s, r * s, r * .7 * s, '#c08a5c'); el(g, h.x, h.y, 20 * s, 8 * s, '#4a2f28'); }
