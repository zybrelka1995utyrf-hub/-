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
  wardrobe(g) { slab(g, 104, 146, 10, '#a76a3f', 7); rr(g, -46, -130, 92, 118, 4, '#8a5330'); rr(g, -43, -127, 41, 112, 4, '#bb7c4c'); rr(g, 2, -127, 41, 112, 4, '#b07143'); rr(g, -18, -99, 36, 30, 8, '#2c1a24'); el(g, -8, -56, 3, 3, '#f6c453'); el(g, 8, -56, 3, 3, '#f6c453'); rr(g, -48, -8, 12, 8, 3, '#6d3f24'); rr(g, 36, -8, 12, 8, 3, '#6d3f24'); },
  bed(g) { rr(g, -65, -128, 130, 60, 14, '#a76a3f'); rr(g, -57, -120, 114, 44, 9, '#c08552'); rr(g, -63, -100, 126, 98, 10, '#f6f1e4'); rr(g, -52, -98, 46, 26, 9, '#fff'); rr(g, 6, -98, 46, 26, 9, '#fff'); rr(g, -65, -62, 130, 60, 10, '#5b8bd0'); rr(g, -65, -66, 130, 15, 6, '#86aee6'); g.fillStyle = '#4a77ba'; for (let i = -48; i < 60; i += 24) for (let j = -40; j < -6; j += 18) { el(g, i, j, 3.4, 3.4, '#86aee6'); } rr(g, -65, -12, 130, 10, 5, '#4a77ba'); },
  curtain(g) { rr(g, -52, -118, 104, 7, 4, '#8a5330'); pa(g, 'M-44 -112H44C48 -70 38 -40 46 -6Q34 2 24 -5Q12 2 0 -5Q-12 2 -24 -5Q-34 2 -46 -6C-38 -40 -48 -70 -44 -112Z', '#e6a13c'); for (const x of [-28, -8, 12, 32]) ln(g, `M${x} -108Q${x + 5} -60 ${x - 2} -10`, '#cb8427', 5); rr(g, 2, -78, 32, 24, 11, '#5e3a17'); },
  table(g) { pa(g, 'M-62 -58H62L66 -14Q54 -6 44 -13Q32 -5 22 -13Q10 -5 0 -13Q-10 -5 -22 -13Q-32 -5 -44 -13Q-54 -6 -66 -14Z', '#e8e2cf'); g.fillStyle = '#d95d4e'; for (let i = -54; i < 60; i += 24) g.fillRect(i, -40, 11, 24); rr(g, -64, -62, 128, 24, 9, '#fffaf0'); rr(g, -18, -32, 36, 24, 9, '#41283a'); el(g, -34, -52, 13, 6, '#5fb7b5'); el(g, -34, -54, 9, 4, '#f6c453'); rr(g, 22, -70, 15, 17, 4, '#d95d4e'); ln(g, 'M38 -65q8 3 0 8', '#d95d4e', 3); },
  box(g) { slab(g, 66, 46, 0, '#cf9a5f', 3); pa(g, 'M-33 -46L-43 -34L-37 -30L-31 -40ZM33 -46L43 -34L37 -30L31 -40Z', '#e3b37a'); rr(g, -33, -48, 66, 8, 2, '#e3b37a'); rr(g, -7, -40, 14, 38, 1, '#e9c795'); ln(g, 'M14 -24l5 -7l5 7M19 -31v14', '#8a5a30', 2.5); },
  basket(g) { rr(g, -32, -52, 64, 50, 13, '#d9a45b'); for (let j = -42; j < -6; j += 10) for (let i = -28 + (j / 10 % 2 ? 6 : 0); i < 26; i += 13) rr(g, i, j, 9, 5, 2, '#b98240'); rr(g, -35, -57, 70, 12, 6, '#ecc284'); pa(g, 'M10 -53Q24 -52 27 -30Q20 -24 14 -31Q15 -44 10 -53Z', '#7fb8d8'); },
  ficus(g) { ln(g, 'M0 -30Q-4 -60 2 -90M0 -50Q16 -64 20 -82M0 -46Q-16 -60 -20 -72', '#7d5330', 5); blob(g, [[-22, -78, 15], [22, -84, 16], [0, -108, 18], [-10, -90, 15], [12, -98, 14]], '#3f9b62'); pa(g, 'M-20 -34H20L15 0H-15Z', '#e9785a'); rr(g, -23, -38, 46, 11, 4, '#f49a78'); },
  lamp(g) { el(g, 0, -4, 16, 6, '#6b4a3a'); rr(g, -2.5, -96, 5, 92, 2, '#8a6450'); pa(g, 'M-15 -126H15L25 -90H-25Z', '#ffd97a'); pa(g, 'M6 -126H15L25 -90H12Z', '#f2bb4e'); },
  shelf(g) { slab(g, 116, 138, 8, '#a76a3f', 5); for (const y of [-126, -84, -42]) { rr(g, -51, y, 102, 34, 2, '#6d3f24'); let x = -48, i = 0; const cs = ['#d95d4e', '#5fb7b5', '#f6c453', '#f6f1e4', '#5b8bd0', '#e9785a']; while (x < (y === -84 ? 8 : 34)) { const w = 7 + (i * 5 % 6), h = 22 + (i * 7 % 9); rr(g, x, y + 34 - h, w, h, 1.5, cs[(i + (y / 42 | 0) + 6) % 6]); x += w + 1.5; i++; } } rr(g, 22, -64, 20, 14, 6, '#f49a78'); el(g, 32, -70, 10, 9, '#3f9b62'); },
  counter(g) { slab(g, 150, 62, 12, '#f2ead6', 5); rr(g, -77, -66, 154, 12, 4, '#7c5a48'); for (const x of [-70, 3]) { rr(g, x, -48, 67, 42, 4, '#5fb7b5'); rr(g, x + 5, -43, 57, 32, 3, '#4aa09f'); } rr(g, 20, -42, 32, 24, 9, '#27404a'); el(g, -10, -28, 3, 3, '#fff'); rr(g, -60, -78, 34, 14, 5, '#d95d4e'); rr(g, -50, -83, 14, 5, 2, '#a8402f'); rr(g, 34, -76, 22, 12, 4, '#f6c453'); },
  fridge(g) { slab(g, 70, 134, 7, '#dfeef0', 10); g.fillStyle = '#a9c5cb'; g.fillRect(-35, -88, 70, 3); rr(g, -27, -116, 5, 20, 2, '#8ba9b1'); rr(g, -27, -78, 5, 30, 2, '#8ba9b1'); rr(g, 2, -74, 18, 20, 2, '#fff7d0'); el(g, 11, -75, 3, 3, '#d95d4e'); ln(g, 'M6 -66h10M6 -60h7', '#b9a978', 1.5); },
  bush(g) { blob(g, [[-32, -24, 23], [32, -24, 23], [-13, -42, 23], [15, -44, 24], [0, -20, 22]], '#4d9a4f'); for (const [x, y] of [[-34, -30], [-8, -52], [24, -38], [8, -18], [40, -20]]) el(g, x, y, 3.6, 3.6, '#e2524a'); },
  oak(g) { pa(g, 'M-22 0Q-15 -26 -17 -80H17Q14 -26 25 0Q12 -5 0 -1Q-12 -5 -22 0Z', '#8a5a3a'); pa(g, 'M6 -80H17Q14 -26 25 0Q14 -5 8 -3Z', '#6f4530'); el(g, -3, -40, 5, 7, '#573424'); blob(g, [[-56, -112, 36], [56, -112, 36], [-28, -150, 40], [30, -152, 40], [0, -114, 42]], '#5da84d'); },
  fir(g, plain) { rr(g, -8, -20, 16, 20, 3, '#7d5330'); for (const [y, w] of [[-14, 60], [-62, 50], [-106, 38]]) { pa(g, `M0 ${y - 72}Q${w * .45} ${y - 24} ${w} ${y}Q${w * .5} ${y + 9} 0 ${y + 6}Q${-w * .5} ${y + 9} ${-w} ${y}Q${-w * .45} ${y - 24} 0 ${y - 72}Z`, '#2f7f62'); pa(g, `M0 ${y - 72}Q${w * .45} ${y - 24} ${w} ${y}Q${w * .6} ${y + 8} ${w * .25} ${y + 7}Q${w * .3} ${y - 30} 0 ${y - 72}Z`, '#256a55'); } if (!plain) rr(g, -18, -60, 36, 25, 11, '#123c34'); },
  tent(g) { pa(g, 'M0 -114L84 -2H-84Z', '#f08a3c'); pa(g, 'M0 -114L84 -2H38Z', '#cf6a28'); pa(g, 'M0 -92L36 -2H-36Z', '#3a2433'); pa(g, 'M0 -92L-36 -2H-20Q-14 -40 0 -92Z', '#ffc06a'); ln(g, 'M-84 -2L-94 4M84 -2L94 4M0 -114v-6', '#7d5330', 3); },
  rock(g) { pa(g, 'M-56 -4Q-60 -44 -28 -66Q4 -84 34 -62Q60 -40 56 -4Q0 6 -56 -4Z', '#9aa3ab'); pa(g, 'M34 -62Q60 -40 56 -4Q30 2 10 0Q36 -26 14 -72Z', '#7b858f'); pa(g, 'M-40 -44Q-24 -66 -4 -68Q-14 -52 -40 -44Z', '#c3cacf'); el(g, -30, -8, 18, 7, '#6fae55'); el(g, -16, -5, 13, 5, '#5da84d'); },
  log(g) { rr(g, -73, -38, 146, 36, 17, '#9a6641'); rr(g, -60, -34, 116, 8, 4, '#b98256'); ln(g, 'M-40 -18H0M14 -12H46', '#7d5030', 3); el(g, 60, -20, 13, 18, '#e8c290'); el(g, 60, -20, 8, 11, '#d2a36b'); el(g, 60, -20, 3, 5, '#b98256'); el(g, -48, -37, 15, 5, '#6fae55'); },
  stump(g) { pa(g, 'M-28 -34L-34 -1Q0 5 34 -1L28 -34Z', '#8a5a3a'); pa(g, 'M12 -34H28L34 -1Q24 3 14 2Z', '#6f4530'); el(g, 0, -34, 29, 9, '#e8c290'); el(g, 0, -34, 18, 5.4, '#d2a36b'); el(g, 0, -34, 8, 2.6, '#b98256'); },
  mushroom(g) { pa(g, 'M-16 -60Q-14 -24 -22 -2Q0 5 22 -2Q14 -24 16 -60Z', '#fbf1dc'); pa(g, 'M5 -60Q8 -24 6 1Q16 0 22 -2Q14 -24 16 -60Z', '#e3d2b4'); pa(g, 'M-55 -54Q-52 -103 0 -103Q52 -103 55 -54Q0 -40 -55 -54Z', '#dd4b43'); pa(g, 'M24 -98Q52 -88 55 -54Q38 -49 20 -48Q44 -66 24 -98Z', '#b83a3b'); for (const [x, y, r] of [[-28, -74, 9], [2, -88, 8], [22, -66, 8], [-6, -60, 6]]) el(g, x, y, r, r * .75, '#fff7ea'); },
  fire(g) { for (const [x, y] of [[-24, -5], [-9, 0], [9, 0], [24, -5]]) el(g, x, y, 9, 7, '#8d95a0'); g.save(); g.translate(0, -8); g.rotate(.35); rr(g, -24, -5, 48, 9, 4, '#7d5330'); g.rotate(-.7); rr(g, -24, -5, 48, 9, 4, '#8f6240'); g.restore(); },
  pond(g) { el(g, 0, -47, 106, 48, '#8cc46a'); el(g, 0, -46, 99, 43, '#3f93b8'); el(g, 0, -42, 96, 39, '#5fb7d3'); ln(g, 'M-50 -52h28M18 -34h34M-14 -64h22', '#a4dcea', 3); el(g, 50, -58, 16, 7, '#5da84d'); el(g, -52, -28, 13, 6, '#5da84d'); el(g, 48, -62, 6, 5, '#f6a9c0'); },
  boat(g) { pa(g, 'M-98 -48Q0 -34 98 -52Q88 -6 54 -2H-56Q-86 -8 -98 -48Z', '#3d86b8'); pa(g, 'M98 -52Q88 -6 54 -2H20Q64 -14 76 -46Z', '#2f6a98'); pa(g, 'M-98 -48Q0 -34 98 -52L96 -42Q0 -24 -96 -38Z', '#fff7ea'); ln(g, 'M-88 -24Q0 -12 86 -26', '#5da5d2', 3); ln(g, 'M34 -40L74 -64', '#b98256', 5); el(g, 78, -66, 10, 5, '#c9945f', -.5); },
  palm(g) { ln(g, 'M2 -4Q-10 -70 12 -150', '#a8754a', 21); ln(g, 'M-6 -30h14M-8 -58h14M-5 -86h14M0 -112h14', '#8a5a3a', 4); for (const [a, b, c] of [[-80, -140, 1], [96, -136, 0], [-56, -188, 0], [76, -190, 1], [-34, -118, 1], [60, -114, 0]]) { pa(g, `M12 -154Q${(a + 12) / 2} ${b - 34} ${a} ${b}Q${(a + 12) / 2} ${b - 6} 12 -154Z`, c ? '#4fae62' : '#3a9356'); } el(g, 4, -148, 8, 8, '#6f4530'); el(g, 20, -146, 8, 8, '#7d5030'); },
  cabin(g) { rr(g, -50, -122, 100, 118, 3, '#fff7ea'); g.fillStyle = '#4bb0b8'; for (let i = -50; i < 50; i += 25) g.fillRect(i, -122, 12.5, 118); g.fillStyle = 'rgba(42,24,64,.14)'; g.fillRect(36, -122, 14, 118); pa(g, 'M-60 -120L0 -158L60 -120Z', '#ef6a5a'); pa(g, 'M0 -158L60 -120H26Z', '#cf5148'); rr(g, -26, -108, 52, 100, 5, '#f6c453'); rr(g, -17, -98, 34, 27, 8, '#3a2433'); el(g, 18, -50, 3, 3, '#a8702a'); rr(g, -54, -7, 108, 7, 3, '#c9945f'); },
  lounger(g) { rr(g, -58, -12, 6, 12, 2, '#a8754a'); rr(g, 50, -12, 6, 12, 2, '#a8754a'); pa(g, 'M-68 -40L-46 -46L-30 -20H66V-10H-44Z', '#fff7ea'); pa(g, 'M-62 -40L-48 -44L-30 -17H60V-14H-40Z', '#ef8a69'); rr(g, 38, -150, 5, 148, 2, '#fff7ea'); pa(g, 'M-32 -116Q-22 -160 40 -162Q102 -160 112 -116Q96 -126 76 -118Q58 -128 40 -118Q22 -128 4 -118Q-16 -126 -32 -116Z', '#ef6a5a'); pa(g, 'M4 -118Q10 -154 40 -162Q70 -154 76 -118Q58 -128 40 -118Q22 -128 4 -118Z', '#fff7ea'); pa(g, 'M40 -162Q102 -160 112 -116Q96 -126 76 -118Q70 -154 40 -162Z', '#d9524a'); el(g, 40, -163, 4, 4, '#f6c453'); },
  castle(g) { pa(g, 'M-60 -2L-50 -56H50L60 -2Q0 5 -60 -2Z', '#e9bd6e'); pa(g, 'M30 -56H50L60 -2Q46 2 34 2Z', '#cf9c4c'); for (const x of [-42, 42]) { rr(g, x - 15, -78, 30, 40, 3, '#efc97f'); for (const i of [-13, -3, 7]) rr(g, x + i, -84, 6, 8, 1, '#efc97f'); } for (const i of [-20, -6, 8]) rr(g, i, -62, 10, 8, 1, '#f3d391'); pa(g, 'M-11 -2V-20Q0 -34 11 -20V-1Z', '#9a6d33'); ln(g, 'M-42 -84v-12', '#8a5a3a', 2.5); pa(g, 'M-41 -96L-26 -91L-41 -86Z', '#ef6a5a'); el(g, 28, -20, 5, 4, '#fff7ea'); },
  coolbox(g) { slab(g, 76, 40, 0, '#ef6a5a', 7); rr(g, -40, -48, 80, 16, 6, '#fff7ea'); rr(g, -12, -36, 24, 7, 3, '#d8cdb8'); rr(g, -24, -24, 48, 5, 2, '#fff7ea'); },
  surf(g) { for (const [x, c, s, a] of [[-14, '#f6c453', '#ef6a5a', -.06], [14, '#4bb0b8', '#fff7ea', .06]]) { g.save(); g.translate(x, 0); g.rotate(a); el(g, 0, -66, 17, 68, c); g.clip(); g.fillStyle = s; g.fillRect(-4, -140, 8, 140); g.fillStyle = 'rgba(42,24,64,.14)'; g.fillRect(9, -140, 10, 140); g.restore(); } el(g, 0, -1, 40, 7, '#efcf8f'); },
  barrel(g) { pa(g, 'M-24 -60Q-34 -30 -24 -2Q0 4 24 -2Q34 -30 24 -60Z', '#b07143'); pa(g, 'M12 -60H24Q34 -30 24 -2Q18 1 12 1Q22 -30 12 -60Z', '#8a5330'); for (const y of [-48, -14]) ln(g, `M-28 ${y}Q0 ${y + 6} 28 ${y}`, '#7f8a94', 5); el(g, 0, -60, 25, 7, '#6d3f24'); },
  mound(g) { pa(g, 'M-60 0Q-40 -26 -6 -27Q36 -30 60 0Q0 7 -60 0Z', '#efcf8f'); pa(g, 'M10 -27Q42 -24 60 0Q36 3 14 3Q34 -10 10 -27Z', '#dcb26c'); el(g, -24, -9, 5, 4, '#ef8a69'); },
  cart(g) { el(g, -36, -10, 13, 13, '#5a4358'); el(g, 36, -10, 13, 13, '#5a4358'); el(g, -36, -10, 5, 5, '#f6c453'); el(g, 36, -10, 5, 5, '#f6c453'); rr(g, -58, -66, 116, 54, 10, '#f6a9c0'); rr(g, 42, -66, 16, 54, 8, '#dc86a3'); rr(g, -62, -70, 124, 13, 5, '#fff7ea'); g.fillStyle = '#c9945f'; g.fillRect(-52, -130, 5, 64); g.fillRect(47, -130, 5, 64); rr(g, -68, -146, 136, 22, 6, '#fff7ea'); for (let i = -68; i < 60; i += 34) rr(g, i, -146, 17, 28, [0, 0, 8, 8], '#ef6a5a'); pa(g, 'M-10 -40L0 -18L10 -40Z', '#e0a45c'); el(g, 0, -45, 11, 10, '#fff7ea'); el(g, 0, -56, 3, 3, '#dd4b43'); },
  desk(g) { rr(g, -67, -54, 134, 13, 4, '#d9a872'); rr(g, -64, -42, 128, 38, 4, '#8f6b58'); rr(g, 26, -39, 34, 33, 3, '#a98370'); el(g, 43, -28, 3, 2, '#f0dfc6'); rr(g, -42, -36, 40, 28, 9, '#241d38'); rr(g, -34, -98, 60, 40, 5, '#39415f'); rr(g, -30, -94, 52, 31, 3, '#9fe0ea'); ln(g, 'M-24 -86h26M-24 -79h36M-24 -72h18', '#4c97b5', 3); rr(g, -8, -58, 8, 8, 1, '#39415f'); rr(g, 38, -64, 11, 12, 3, '#ef6a5a'); rr(g, -60, -57, 18, 5, 1, '#fff7ea'); },
  cabinet(g) { slab(g, 96, 134, 8, '#7d8bb0', 5); for (const [i, x] of [-44, 2].entries()) { rr(g, x, -120, 42, 108, 3, i ? '#6c799d' : '#8b99bd'); } rr(g, -18, -99, 36, 30, 8, '#1d1a30'); ln(g, 'M-6 -58v12M6 -58v12', '#dfe5f3', 3); rr(g, -26, -146, 38, 14, 2, '#cf9a5f'); },
  printer(g) { slab(g, 84, 30, 0, '#5f6b8c', 4); rr(g, -42, -72, 84, 48, 8, '#e9ecf4'); rr(g, 28, -72, 14, 48, 6, '#c2c8d8'); rr(g, -30, -52, 56, 9, 3, '#39415f'); pa(g, 'M-22 -48H18L22 -28H-18Z', '#fff'); ln(g, 'M-14 -42h24M-12 -36h24', '#b8c0d2', 2); el(g, 20, -62, 3, 3, '#5fd08a'); rr(g, -34, -82, 48, 11, 4, '#c2c8d8'); },
  water(g) { rr(g, -18, -72, 36, 72, 5, '#eef1f7'); rr(g, 8, -72, 10, 72, 4, '#c8cfdf'); rr(g, -11, -56, 22, 18, 3, '#7f8bab'); el(g, -5, -53, 2.5, 2.5, '#4c97d5'); el(g, 5, -53, 2.5, 2.5, '#ef6a5a'); rr(g, -17, -116, 34, 42, 9, '#8fd0ec'); rr(g, -12, -110, 7, 30, 3, '#cdeefa'); rr(g, -8, -78, 16, 8, 2, '#5da5d2'); },
  board(g) { rr(g, -54, -40, 6, 40, 2, '#7f8bab'); rr(g, 48, -40, 6, 40, 2, '#7f8bab'); rr(g, -62, -126, 124, 92, 5, '#a6afc6'); rr(g, -56, -120, 112, 78, 3, '#fbfbff'); ln(g, 'M-46 -60L-24 -78L-6 -70L22 -104', '#ef6a5a', 4); ln(g, 'M12 -103L23 -105L24 -94', '#ef6a5a', 4); ln(g, 'M30 -80h16M30 -70h12M-46 -108h34', '#4c97d5', 3); rr(g, -20, -38, 40, 5, 2, '#7f8bab'); },
  vending(g) { slab(g, 86, 148, 8, '#d94f5c', 7); rr(g, -36, -134, 52, 92, 4, '#ffeec2'); const cs = ['#ef6a5a', '#4c97d5', '#5fae5b', '#f6a13c']; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) rr(g, -31 + i * 16, -130 + j * 22, 11, 15, 3, cs[(i + j * 2) % 4]); rr(g, 21, -120, 15, 20, 2, '#39415f'); el(g, 28, -90, 3, 3, '#f6c453'); rr(g, -36, -34, 52, 18, 4, '#4a2036'); },
  bin(g) { pa(g, 'M-23 -50L-18 -1Q0 4 18 -1L23 -50Z', '#6b7799'); pa(g, 'M10 -50H23L18 -1Q12 1 8 1Z', '#525d7e'); rr(g, -26, -55, 52, 10, 4, '#8b97b8'); ln(g, 'M-10 -38l2 28M2 -38v28', '#525d7e', 3); },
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
  const l = o.look, back = o.dir.y < -.75 && !o.pose, fx = o.dir.x * 5;
  el(g, 0, -52, 19, 18.5, l.skin); el(g, -19, -51, 4, 5, l.skin); el(g, 19, -51, 4, 5, dark(l.skin, .1));
  if (back) { el(g, 0, -54, 19.5, 18, l.hair); drawHat(g, l.hat, l.color); return; }
  g.save(); el(g, 0, -52, 19, 18.5); g.clip(); el(g, 13, -44, 14, 22, dark(l.skin, .07)); el(g, fx, -48, 15.5, 16, l.skin); g.restore();
  pa(g, `M-20 -53Q-21 -73 0 -73Q21 -73 20 -53Q${12 + fx} -64 ${2 + fx} -61Q${-8 + fx} -57 -20 -53Z`, l.hair);
  if (o.pose !== 'cover' && (o.costume !== 'hands' || o.lift > .5)) eyes(g, fx, -50, 7.4, o);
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
  if (p === 'cover' || o.costume === 'hands') { h.L = [-7, -50]; h.R = [7, -50]; }
  if (o.costume === 'hands' && o.lift > .5) h.R = [17, -42];
  if (p === 'peek') { h.L = [-7, -50]; h.R = [15, -42]; }
  if (p === 'dance') { h.L = [-24, -48 + Math.sin(t * 9) * 8]; h.R = [24, -48 - Math.sin(t * 9) * 8]; }
  if (p === 'laugh') { h.L = [-9, -20]; h.R = [9, -20]; }
  if (p === 'shrug') { h.L = [-27, -32]; h.R = [27, -32]; }
  if (p === 'point') h[o.dir.x < 0 ? 'L' : 'R'] = [o.dir.x < 0 ? -32 : 32, -32];
  if (p === 'eat') h.R = [8, -36 + Math.sin(t * 12) * 3];
  if (p === 'look') h.R = [17 + Math.sin(t * 4) * 6, -38];
  if (o.busy && o.role === 'hide' && o.moving) { h.L = [-24, -46 + w * 6]; h.R = [24, -46 - w * 6]; }
  const front = ['cover', 'peek', 'eat', 'look', 'laugh'].includes(p) || o.costume === 'hands';
  const arms = () => { for (const [k, s] of [['L', -1], ['R', 1]]) { ln(g, `M${s * 12} -30Q${s * 19} ${(h[k][1] - 30) / 2 + 3} ${h[k][0]} ${h[k][1]}`, k === 'R' ? d : c, 9); el(g, h[k][0], h[k][1], 5.4, 5.4, l.skin); } if (o.role === 'seek' && !['cover', 'peek', 'eat', 'dance', 'laugh', 'shrug', 'fall'].includes(p)) lens(g, h.R[0] + 2, h.R[1] - 6); if (p === 'eat') { pa(g, `M${h.R[0] - 5} ${h.R[1] - 5}h11l-5 13Z`, '#e0a45c'); el(g, h.R[0], h.R[1] - 8, 6.5, 6, '#f6a9c0'); } };
  if (!front) arms();
  rr(g, -15, -37, 30, 29, 12, c); g.save(); g.clip(); g.fillStyle = d; g.fillRect(8, -40, 10, 40); g.fillStyle = light(c, .35); g.fillRect(-16, -24, 32, 5); g.restore();
  drawHead(g, o);
  if (front) arms();
  if (o.costume) COSTUME[o.costume]?.(g, o);
  g.restore();
  if (p === 'fall' || p === 'stun') for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; star(g, (p === 'fall' ? 44 : 0) + Math.cos(a) * 20, (p === 'fall' ? -26 : -82) + Math.sin(a) * 6, 5, '#f6c453'); }
}
function star(g, x, y, r, c) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - 1.57, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fillStyle = c; g.fill(); }

// Маскировка поверх человечка. lift приподнимает её, и видно глаза
const COSTUME = {
  box(g, o) { const u = -o.lift * 7; g.save(); g.translate(0, -8 + u); rr(g, -27, -72, 54, 62, 3, '#cf9a5f'); rr(g, 15, -72, 12, 62, 3, '#b27f48'); rr(g, -27, -74, 54, 9, 2, '#e3b37a'); rr(g, -5, -65, 10, 54, 1, '#e9c795'); rr(g, -17, -52, 34, 15, 6, '#3a2433'); eyes(g, 0, -44.5, 8, o, .95); g.restore(); },
  shade(g, o) { const u = -o.lift * 9; pa(g, `M-15 ${-88 + u}H15L30 ${-46 + u}H-30Z`, '#ffd97a'); pa(g, `M5 ${-88 + u}H15L30 ${-46 + u}H14Z`, '#f2bb4e'); rr(g, -30, -49 + u, 60, 5, 2, '#e0a02f'); if (o.lift < .4) eyes(g, 0, -56, 8, o, .9); },
  leaf(g, o) { const s = 20 + o.lift * 9; for (const k of [-1, 1]) { ln(g, `M${k * 17} -20L${k * s} -52`, '#7d5330', 4); blob(g, [[k * s, -58, 12], [k * (s + 5), -42, 10], [k * (s - 7), -36, 11]], '#4d9a4f'); } blob(g, [[-9, -76, 9], [8, -78, 10]], '#4d9a4f'); },
  cap(g, o) { const u = -o.lift * 9; pa(g, `M-36 ${-56 + u}Q-34 ${-92 + u} 0 ${-92 + u}Q34 ${-92 + u} 36 ${-56 + u}Q0 ${-46 + u} -36 ${-56 + u}Z`, '#dd4b43'); for (const [x, y, r] of [[-18, -72, 6], [4, -82, 5], [18, -68, 6], [-2, -62, 4]]) el(g, x, y + u, r, r * .8, '#fff7ea'); },
  bucket(g, o) { const u = -o.lift * 10; pa(g, `M-18 ${-84 + u}H18L24 ${-44 + u}H-24Z`, '#4bb0b8'); pa(g, `M7 ${-84 + u}H18L24 ${-44 + u}H12Z`, '#35939b'); rr(g, -26, -48 + u, 52, 7, 3, '#7fd0d3'); star(g, -3, -65 + u, 8, '#f6c453'); if (o.lift < .4) eyes(g, 0, -52, 8, o, .8); },
};

// ---------- звери ----------
const BEAST = {
  cat(g, o) { const w = o.moving ? Math.sin(o.walk / 6) : 0, t = o.t; ln(g, `M-17 -16Q-32 ${-22 + Math.sin(t * 3) * 6} -28 ${-38 + Math.sin(t * 2) * 5}`, '#e59a4c', 6); for (const x of [-12, -5, 6, 13]) rr(g, x - 2.5, -9 - Math.max(0, w * (x % 2 ? 1 : -1)) * 3, 5, 9, 2, '#d08238'); el(g, 0, -15, 19, 10, '#f0a959'); ln(g, 'M-8 -24v7M-1 -25v7', '#d08238', 3); el(g, 18, -25, 11, 10, '#f0a959'); pa(g, 'M9 -30L10 -42L18 -34ZM19 -34L27 -42L28 -29Z', '#f0a959'); face2(g, o, 18, -26, 4.5); el(g, 19, -21, 2, 1.4, '#c9576a'); },
  squirrel(g, o) { const w = o.moving ? Math.abs(Math.sin(o.walk / 9)) * 5 : 0; g.translate(0, -w); pa(g, 'M-8 -6Q-34 -8 -29 -34Q-24 -48 -12 -41Q-20 -34 -12 -24Q-6 -16 -4 -8Z', '#c96a35'); el(g, 0, -13, 10, 13, '#dd7f42'); el(g, 3, -11, 5.5, 9, '#fbe3c4'); el(g, 7, -29, 9.5, 8.5, '#dd7f42'); pa(g, 'M0 -34L1 -44L7 -37ZM8 -37L13 -44L14 -33Z', '#c96a35'); face2(g, o, 8, -30, 3.6); el(g, 12, -13, 4, 4.5, '#8a5330'); },
  crab(g, o) { const w = Math.sin(o.t * (o.moving ? 14 : 2)); for (const s of [-1, 1]) { for (const i of [0, 1, 2]) ln(g, `M${s * 12} -10L${s * (22 + i * 2)} ${-1 - i * 5 + w * s * 1.5}`, '#c9443f', 3.5); ln(g, `M${s * 14} -16L${s * 24} ${-26 + w * 2}`, '#c9443f', 4.5); el(g, s * 25, -30 + w * 2, 7.5, 7, '#ef5f55'); pa(g, `M${s * 25} ${-31 + w * 2}l${-4} -9h8Z`, '#f3dcae'); } el(g, 0, -13, 18, 12, '#ef5f55'); el(g, -4, -17, 9, 4, '#f78d7d'); ln(g, 'M-6 -22v-7M6 -22v-7', '#c9443f', 3); face2(g, o, 0, -30, 6); },
  vacuum(g, o) { el(g, 0, -7, 24, 14, '#39415f'); el(g, 0, -12, 24, 14, '#6b7799'); el(g, 0, -13, 18, 10, '#8b97b8'); el(g, 0, -13, 6, 3.5, '#5fd08a'); face2(g, o, o.dir.x * 9, -8, 5); },
};
function face2(g, o, x, y, d) { const b = (o.t + o.seed) % 4 < .14 || o.rest && o.beast !== 'vacuum'; for (const s of [-1, 1]) b ? ln(g, `M${x + s * d - 2} ${y}h4`, '#38243c', 1.8) : el(g, x + s * d, y, 2.2, 2.7, '#38243c'); }

// ---------- земля ----------
// v — видимая область: рисуем с запасом, чтобы карта заполняла весь экран
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const GROUND = {
  home(g, w, v) {
    const R = seeded(11); meadow(g, v, '#a9cf7c', '#98c26c', R);
    house(g, w, { floors: [['#e9bd86', '#dfae74'], ['#f3ead8', '#cfe3df'], ['#d8b7a6', '#cda693']], wall: '#f7d9b0', trim: '#fff3dc', out: '#b9714f' }, 'home');
    const b = w.base; el(g, b.x, b.y + 26, 128, 62, '#c9574c'); el(g, b.x, b.y + 26, 114, 53, '#f4dcb0'); el(g, b.x, b.y + 26, 90, 40, '#5aa9a8'); el(g, b.x, b.y + 26, 52, 22, '#f4dcb0');
  },
  office(g, w, v) {
    g.fillStyle = grad(g, v.y0, v.y1, '#232350', '#3b3470'); g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const R = seeded(5); for (let i = 0; i < 260; i++) { const x = v.x0 + R() * (v.x1 - v.x0), y = v.y0 + R() * (v.y1 - v.y0); rr(g, x, y, 7, 9, 1, ['#f7cf74', '#4d4a8c', '#4d4a8c', '#7c78c2'][i % 4]); }
    house(g, w, { floors: [['#6f7fa8', '#68779f'], null, ['#8d7ba0', '#857398']], wall: '#aab6d8', trim: '#dfe5f6', out: '#2d2b57' }, 'office');
    const b = w.base; rr(g, b.x - 84, b.y - 26, 168, 96, 16, '#4f8f94'); rr(g, b.x - 74, b.y - 18, 148, 80, 11, '#5fa3a6');
  },
  forest(g, w, v) {
    const R = seeded(23); meadow(g, v, '#9fcf6e', '#8fc262', R);
    el(g, w.W * .45, w.H * .47, w.W * .42, w.H * .36, '#b4db80'); const b = w.base;
    ln(g, w.portrait ? `M${v.x0} 660Q200 620 340 540T${b.x} ${b.y + 20}T${v.x1} 250` : `M${v.x0} 520Q200 510 330 400T${b.x} ${b.y + 20}T${v.x1} 300`, '#e3cf93', 46);
    el(g, b.x, b.y + 22, 92, 44, '#ead9a2');
    // Лес вокруг поляны
    for (let i = 0; i < 150; i++) { const x = v.x0 + R() * (v.x1 - v.x0), y = v.y0 + R() * (v.y1 - v.y0); if (x > -46 && x < w.W + 46 && y > 10 && y < w.H + 96) continue; g.save(); g.translate(x, y); g.scale(.9, .9); (i % 3 ? DRAW.fir : DRAW.bush)(g, true); g.restore(); }
  },
  beach(g, w, v) {
    g.fillStyle = '#f3d79a'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); const R = seeded(31);
    for (let i = 0; i < 420; i++) el(g, v.x0 + R() * (v.x1 - v.x0), 170 + R() * (v.y1 - 170), 2 + R() * 2, 1.5, i % 3 ? '#e6c37d' : '#fbe9bd');
    for (let i = 0; i < 26; i++) { const x = v.x0 + R() * (v.x1 - v.x0), y = 200 + R() * (v.y1 - 200); if (i % 3) { el(g, x, y, 5, 4, '#ef9f86'); ln(g, `M${x - 3} ${y}h6`, '#fff0dc', 1.5); } else star(g, x, y, 8, '#ef8a5a'); }
    g.fillStyle = grad(g, v.y0, w.still ? 130 : 44, '#2f94bd', '#6fcfd6'); g.fillRect(v.x0, v.y0, v.x1 - v.x0, (w.still ? 118 : 90) - v.y0);
    const b = w.base; g.save(); g.translate(b.x, b.y + 20); rr(g, -86, -36, 172, 82, 8, '#fff7ea'); for (let i = -86; i < 80; i += 43) { g.fillStyle = '#4bb0b8'; g.fillRect(i, -36, 21, 82); } g.restore();
  },
};
function meadow(g, v, a, b, R) {
  g.fillStyle = a; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  for (let i = 0; i < 70; i++) el(g, v.x0 + R() * (v.x1 - v.x0), v.y0 + R() * (v.y1 - v.y0), 40 + R() * 70, 18 + R() * 26, i % 2 ? b : mix(a, '#fff6b0', .16));
  for (let i = 0; i < 260; i++) { const x = v.x0 + R() * (v.x1 - v.x0), y = v.y0 + R() * (v.y1 - v.y0); if (i % 4) ln(g, `M${x - 4} ${y - 7}L${x} ${y}L${x + 4} ${y - 8}`, dark(b, .16), 2); else { const c = ['#fff7ea', '#f6c453', '#ee8fa8'][i % 3]; for (let k = 0; k < 5; k++) el(g, x + Math.cos(k * 1.26) * 3.6, y + Math.sin(k * 1.26) * 3.2, 2.5, 2.3, c); el(g, x, y, 2, 2, '#e59a2c'); } }
}
// Дом или офис в разрезе: пол по комнатам, задняя стена с окнами, внешние стены
function house(g, w, c, kind) {
  const { W, H } = w, P = w.portrait, fl = (x, y, a, b, q, tile) => { g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); g.fillStyle = q[0]; g.fillRect(x, y, a, b); g.fillStyle = q[1]; if (tile) { for (let i = 0; i < a; i += 40) for (let j = 0; j < b; j += 40) if ((i + j) / 40 % 2) g.fillRect(x + i, y + j, 40, 40); } else for (let j = 0, n = 0; j < b; j += 24, n++) { g.fillRect(x, y + j, a, 2); for (let i = n % 2 * 70; i < a; i += 140) g.fillRect(x + i, y + j, 2, 24); } g.restore(); };
  rr(g, -18, -84, W + 36, H + 102, 14, c.out);
  const [F, K, B] = c.floors, s = kind === 'home' ? 620 : 680;
  if (P) { fl(0, 0, W, s, F); if (K) { fl(0, s, 340, H - s, K, 1); fl(340, s, 340, H - s, B); } else fl(0, s, W, H - s, B); }
  else { fl(0, 0, s, H, F); if (K) { fl(s, 0, W - s, 360, K, 1); fl(s, 360, W - s, H - 360, B); } else fl(s, 0, W - s, H, B); }
  g.fillStyle = grad(g, -80, 44, light(c.wall, .2), c.wall); g.fillRect(0, -74, W, 114); g.fillStyle = c.trim; g.fillRect(0, 32, W, 10); g.fillStyle = 'rgba(42,24,64,.12)'; g.fillRect(0, 42, W, 12);
  for (let x = P ? 190 : 215, i = 0; x < W - 60; x += kind === 'home' ? 172 : 150, i++) {
    if (kind === 'home' && i % 2) { rr(g, x - 26, -50, 52, 42, 4, '#a76a3f'); rr(g, x - 20, -44, 40, 30, 2, '#9fd3e0'); pa(g, `M${x - 20} -14L${x - 6} -32L${x + 6} -20L${x + 12} -26L${x + 20} -14Z`, '#5da84d'); el(g, x + 10, -36, 4, 4, '#f6c453'); continue; }
    const n = kind === 'office', a = n ? 58 : 40; rr(g, x - a, -62, a * 2, 78, 5, c.trim); rr(g, x - a + 6, -56, a * 2 - 12, 66, 3, n ? '#2b2c63' : '#a6dcec');
    if (n) { for (let k = 0; k < 6; k++) { const h = 18 + (k * 17 + i * 11) % 32; g.fillStyle = '#3d3f80'; g.fillRect(x - 50 + k * 17, 10 - h, 15, h); g.fillStyle = '#f7cf74'; g.fillRect(x - 46 + k * 17, 14 - h, 3, 4); g.fillRect(x - 40 + k * 17, 22 - h, 3, 4); } if (i === 1) el(g, x + 30, -40, 8, 8, '#fdf3c8'); }
    else { el(g, x - 8, -30, 14, 7, '#fff'); el(g, x + 2, -34, 10, 7, '#fff'); }
    g.fillStyle = c.trim; g.fillRect(x - 2, -56, 4, 66);
  }
}
function drawWall(g, r, map) {
  const c = map.night ? ['#dfe5f6', '#94a1c8'] : ['#fff3dc', '#efc894'];
  const up = 38; g.fillStyle = 'rgba(42,24,64,.13)'; g.fillRect(r[0], r[1] + r[3], r[2] + 7, 8);
  rr(g, r[0], r[1] - up, r[2], r[3] + up, 3, c[1]); rr(g, r[0], r[1] - up, r[2], r[3], 3, c[0]);
}
