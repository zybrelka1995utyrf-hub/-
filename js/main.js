// Сцена на экране и управление
{
  const $ = id => document.getElementById(id), cv = $('scene'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const NAMES = ['Боря', 'Тося', 'Лёва', 'Муся', 'Гоша', 'Ася', 'Фёдор', 'Нюра', 'Сёма', 'Зоя'], hatIds = Object.keys(HATS);
  const defaults = () => NAMES.map((name, i) => ({ name, color: COLORS[[0, 5, 2, 7, 3, 8, 1, 4, 6, 9][i]], hat: ['cap', 'bow', 'pom', 'panama', 'none', 'crown', 'pom', 'bow', 'cone', 'panama'][i], skin: SKINS[[0, 1, 0, 2, 1, 0, 3, 1, 2, 0][i]], hair: HAIRS[i % 6] }));

  // ---------- сохранение настроек в этом браузере ----------
  const KEY = 'pryatki-1';
  const S = { map: 'home', seek: 2, hide: 2, speed: 1, volume: 70, muted: false, music: true, nature: true, fx: true, people: defaults() };
  try {
    const o = JSON.parse(localStorage.getItem(KEY)) || {}, n = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
    if (MAPS.some(m => m.id === o.map)) S.map = o.map;
    S.seek = Math.round(n(o.seek, 1, 5, 2)); S.hide = Math.round(n(o.hide, 1, 5, 2)); S.volume = n(o.volume, 0, 100, 70); if ([.6, 1, 1.7].includes(o.speed)) S.speed = o.speed;
    for (const k of ['muted', 'music', 'nature', 'fx']) if (typeof o[k] === 'boolean') S[k] = o[k];
    (Array.isArray(o.people) ? o.people : []).slice(0, 10).forEach((p, i) => { const q = S.people[i]; if (typeof p?.name === 'string') q.name = p.name.slice(0, 12); if (COLORS.includes(p?.color)) q.color = p.color; if (p?.hat in HATS) q.hat = p.hat; if (SKINS.includes(p?.skin)) q.skin = p.skin; if (HAIRS.includes(p?.hair)) q.hair = p.hair; });
  } catch { /* хранилище недоступно — работаем с настройками по умолчанию */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* не страшно */ } };

  // ---------- камера и заранее нарисованные слои ----------
  let world, view = {}, ground, night, sprites = {}, parts = [], paused = false, clock = 0;
  const map = () => MAPS.find(m => m.id === S.map);
  function newWorld() {
    parts = []; world = new World(map(), view.portrait, S.people, S.seek, S.hide, { emit: onEvent });
    paint(); if (paused) draw();
  }
  function layout() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2), top = h < 480 ? 62 : 80, bottom = h < 480 ? 62 : 104;
    const portrait = w / (h - top - bottom) < .95, flip = portrait !== view.portrait;
    cv.width = w * d; cv.height = h * d;
    const P = PLANS[portrait ? 1 : 0], mw = P.W, mh = P.H - P.top, s = Math.min(w / mw, (h - top - bottom) / mh);
    view = { w, h, d, s, portrait, ox: (w - mw * s) / 2, oy: top + ((h - top - bottom) - mh * s) / 2 - P.top * s };
    view.box = { x0: -view.ox / s, y0: -view.oy / s, x1: (w - view.ox) / s, y1: (h - view.oy) / s };
    if (flip || !world) newWorld(); else { paint(); if (paused) draw(); }
  }
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function shadows(q, w) { q.fillStyle = 'rgba(42,24,64,.16)'; for (const p of w.props) if (!p.isBar) { q.beginPath(); q.ellipse(p.x + 7, p.y - p.def.d * .3, p.def.w / 2 + 9, p.def.d * .5 + 5, 0, 0, 7); q.fill(); } }
  function paint() {
    const { d, s, ox, oy, box } = view;
    ground = layer(cv.width, cv.height); const q = ground.getContext('2d'); q.setTransform(d * s, 0, 0, d * s, d * ox, d * oy);
    GROUND[S.map](q, world, box); board(q, world, S.map); shadows(q, world);
    sprites = {};
    for (const p of world.props) if (!sprites[p.kind]) {
      const k = p.def, hw = Math.max(k.w, k.vw || 0) / 2 + 16, c = layer(hw * 2 * s * d, (k.h + 36) * s * d), x = c.getContext('2d');
      x.setTransform(d * s, 0, 0, d * s, hw * d * s, (k.h + 20) * d * s); DRAW[p.kind](x); sprites[p.kind] = { c, hw, up: k.h + 20, w: c.width / d / s, h: c.height / d / s };
    }
    night = null;
    if (map().night) {
      night = layer(view.w / 3, view.h / 3); const x = night.getContext('2d'), z = s / 3; x.fillStyle = 'rgba(22,18,66,.3)'; x.fillRect(0, 0, night.width, night.height);
      x.setTransform(z, 0, 0, z, ox / 3, oy / 3); x.globalCompositeOperation = 'destination-out';
      for (const [a, b, r] of [...world.rooms.map(r => [r.x + r.w / 2, r.y + r.h * .45, 260]), [world.base.x, world.base.y, 200]]) { const f = x.createRadialGradient(a, b, 0, a, b, r); f.addColorStop(0, 'rgba(0,0,0,.95)'); f.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = f; x.fillRect(a - r, b - r, r * 2, r * 2); }
    }
  }

  // ---------- частицы и события ----------
  const puff = (x, y, n, o) => { if (calm) n = Math.min(n, 2); for (let i = 0; i < n && parts.length < 160; i++) { const a = Math.random() * 6.28, v = o.v * (.4 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g || 0, t: 0, life: o.life || .8, c: o.c[i % o.c.length], k: o.k || 'dot', r: o.r || 4, text: o.text }); } };
  let bannerT;
  const banner = t => { const b = $('banner'); b.textContent = t; b.classList.add('show'); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), 2600); };
  function onEvent(type, o) {
    Sound.play(type, o);
    if (type === 'round') banner('Закрываем двери!');
    if (type === 'go') banner('Кто не спрятался…');
    if (type === 'end') banner(o.allFound ? 'Всех нашли!' : o.noneFound ? 'Крепость выстояла!' : 'Нашли, но не всех');
    if (type === 'found' || type === 'tada') puff(o.x, o.y - 60, 18, { v: 110, up: 90, g: 260, life: 1.3, k: 'paper', c: COLORS, r: 5 });
    if (type === 'fall') puff(o.x, o.y, 7, { v: 46, up: 10, c: ['#fff7ea'], r: 6 });
    if (type === 'sneeze') { const a = anchor(o); puff(a.x, a.y + 30, 10, { v: 80, up: 10, c: ['#ffffff', '#d5effa'], r: 4 }); }
      if (type === 'dig') puff(o.x, o.y, 6, { v: 70, up: 60, g: 260, c: ['#a8754a', '#c08a5c'], r: 5 });
    if (type === 'open') puff(o.x, o.y - 60, 12, { v: 90, up: 70, g: 240, life: 1.1, k: 'paper', c: COLORS, r: 5 });
    if (type === 'tap') puff(o.x, o.y, 1, { v: 0, k: 'ring', c: ['#ffffff'], life: .6 });
  }

  // ---------- где на экране голова: там реплики и касания ----------
  function anchor(c) {
    const p = c.spot; if (p) return { x: c.x, y: p.y - p.def.top - 34 - c.lift * 22 };
    return { x: c.x, y: c.y - (c.pose === 'fall' ? 40 : 88) };
  }

  // ---------- кадр ----------
  function drawProp(p) {
    const q = sprites[p.kind], a = p.shake && !calm ? Math.sin(p.shake * 26) * p.shake * .035 : 0;
    // Высокий засов становится прозрачным, если за ним кто-то есть
    const behind = p.isBar && world.chars.some(c => !c.under && c.y < p.y && c.y > p.y - p.def.h && Math.abs(c.x - p.x) < q.hw);
    p.fade = (p.fade ?? 1) + ((behind ? .6 : 1) - (p.fade ?? 1)) * .12;
    g.save(); g.translate(p.x, p.y);
    if (p.isBar) { g.fillStyle = 'rgba(42,24,64,.16)'; g.beginPath(); g.ellipse(5, -p.def.d * .3, p.def.w / 2 + 6, p.def.d * .45, 0, 0, 7); g.fill(); }
    g.globalAlpha = p.fade; g.transform(1, 0, a, 1, 0, 0); g.drawImage(q.c, -q.hw, -q.up, q.w, q.h); g.restore();
  }
  // За предметом: видна макушка, а когда человечек выглядывает — и глаза
  function drawHidden(c) {
    const p = c.spot, tremble = c.mood === 'scared' && !calm ? Math.sin(clock * 40) * .9 : 0;
    g.save(); g.translate(c.x + tremble, p.y); g.beginPath(); g.rect(-130, -260, 260, 260 - p.def.top * .5); g.clip(); g.translate(0, 61 - p.def.top - c.lift * 25);
    drawPerson(g, { ...c, t: clock, moving: false, pose: null, dir: lookDir(c) }); g.restore();
  }
  // Спрятавшиеся следят глазами за ближайшим ищущим
  function lookDir(c) {
    let b = null, bd = 260; for (const s of world.seekers) { const d = world.dist(s, c); if (d < bd) { bd = d; b = s; } }
    if (b) return { x: (b.x - c.x) / (bd || 1), y: Math.max(-.6, (b.y - c.y) / (bd || 1)) }; return { x: Math.floor(clock / 2 + c.seed) % 3 - 1, y: .2 };
  }
  function drawChar(c) {
    if (c.under) return; g.save();
    if (c.pose !== 'climb') { g.fillStyle = 'rgba(42,24,64,.18)'; g.beginPath(); g.ellipse(c.x + 3, c.y - 1, 19, 6.5, 0, 0, 7); g.fill(); }
    g.translate(c.x, c.y - Math.sin(Math.min(1, c.hop) * Math.PI) * 22);
    if (c.pose === 'dig') { g.beginPath(); g.rect(-60, -140, 120, 142); g.clip(); g.translate(0, 20 + Math.sin(clock * 9) * 3); }
    if (c.pose === 'climb') { g.translate(0, -20); g.rotate(Math.sin(clock * 11) * .07); }
    drawPerson(g, { ...c, t: clock, moving: c.moving || c.pose === 'climb' || c.pose === 'push', walk: c.pose === 'climb' ? clock * 110 : c.pose === 'push' ? clock * 45 : c.walk }); g.restore();
  }
  // Пунктир от глаз ищущего к найденному: сначала дорисовывается, потом «бежит»
  function drawRays() {
    for (const q of world.rays) {
      const k = Math.min(1, q.t / .7), up = 34, x = q.from.x + (q.to.x - q.from.x) * k, y = q.from.y + (q.to.y - q.from.y) * k;
      g.globalAlpha = Math.min(1, (q.life - q.t) * 2.5); g.lineCap = 'round'; g.setLineDash([12, 13]); g.lineDashOffset = calm ? 0 : -clock * 26;
      for (const [c, w] of [['#ffffff', 11], ['#d1433f', 6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(q.from.x, q.from.y - up); g.lineTo(x, y - up); g.stroke(); }
      g.setLineDash([]); if (k === 1) { g.strokeStyle = '#d1433f'; g.lineWidth = 5; g.beginPath(); g.arc(q.to.x, q.to.y - up - 10, 34 + Math.sin(clock * 6) * 2, 0, 7); g.stroke(); } g.globalAlpha = 1;
    }
  }
  function waves() {
    const { x0, x1, y0 } = view.box;
    for (const [y, c, a] of [[30, '#e3bd77', 7], [21, '#ffffff', 6], [14, '#6fcfd6', 6]]) { const m = Math.sin(clock * .7) * 7; g.beginPath(); g.moveTo(x0, y - 40); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, y + m + Math.sin(x / 55 + clock * .8) * a); g.lineTo(x1 + 20, y - 40); g.fillStyle = c; g.fill(); }
    for (let i = 0; i < 9; i++) { const x = x0 + ((i * 173 + clock * 7) % (x1 - x0)), y = -20 - i * 41 % 170; if (y > y0) ln(g, `M${x} ${y}q9 -6 18 0t18 0`, '#a9e3e6', 3); }
  }
  function draw() {
    const { d, s, ox, oy } = view; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ground, 0, 0); g.setTransform(d * s, 0, 0, d * s, d * ox, d * oy);
    if (S.map === 'beach') waves();
    for (const h of world.holes) drawHole(g, h);
    const list = [...world.props.map(p => ({ y: p.y, p })), ...world.walls.map(q => ({ y: q.y + q.h, q })), ...world.rooms.map(r => ({ y: r.b + WALL + .5, r })), ...world.chars.map(c => ({ y: c.spot ? c.spot.y - .1 : c.y + (c.pose === 'climb' ? 9 : 0), c }))].sort((a, b) => a.y - b.y);
    for (const o of list) if (o.q) drawWall(g, o.q, S.map); else if (o.r) drawDoor(g, o.r, S.map, clock); else if (o.p) drawProp(o.p); else if (o.c.spot) drawHidden(o.c); else drawChar(o.c);
    if (night) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(night, 0, 0, cv.width, cv.height); g.setTransform(d * s, 0, 0, d * s, d * ox, d * oy); }
    drawRays();
    for (const p of parts) {
      const a = 1 - p.t / p.life; g.globalAlpha = Math.max(0, Math.min(1, a * 1.6));
      if (p.k === 'ring') { g.strokeStyle = p.c; g.lineWidth = 4; g.beginPath(); g.arc(p.x, p.y, 8 + (1 - a) * 34, 0, 7); g.stroke(); }
      else if (p.k === 'text') { g.fillStyle = p.c; g.font = `700 ${p.r}px "Balsamiq Sans",sans-serif`; g.textAlign = 'center'; g.fillText(p.text, p.x, p.y); }
      else if (p.k === 'paper') { g.save(); g.translate(p.x, p.y); g.rotate(p.t * 7 + p.vx); rr(g, -4, -2.5, 8, 5, 1, p.c); g.restore(); }
      else el(g, p.x, p.y, p.r * a, p.r * a, p.c);
    }
    g.globalAlpha = 1; labels();
  }
  // Имена и реплики рисуются в пикселях экрана, чтобы текст всегда читался
  function labels() {
    const { d, s, ox, oy, w } = view; g.setTransform(d, 0, 0, d, 0, 0); g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = '14px "Balsamiq Sans",sans-serif';
    if (!world.foundCount) { g.fillStyle = map().night ? '#e4e2ff' : '#38243c'; g.fillText('Сюда уходят попавшиеся', world.W / 2 * s + ox, (world.plan.side + 1) * s + oy); }
    g.font = '13px "Balsamiq Sans",sans-serif';
    for (const c of world.chars) {
      if (!c.look.name || c.under) continue; const p = c.spot ? { x: c.x, y: c.spot.y } : c, x = p.x * s + ox, y = (p.y + 4) * s + oy + 10, m = g.measureText(c.look.name).width + 14;
      rr(g, x - m / 2, y - 9, m, 18, 9, c.role === 'seek' ? '#f6c453' : 'rgba(255,255,255,.9)'); g.fillStyle = '#38243c'; g.fillText(c.look.name, x, y + 1);
    }
    g.font = '15px "Balsamiq Sans",sans-serif';
    const spots = [];
    for (const c of world.chars) if (c.say && !c.under) {
      const a = anchor(c), t = c.say.text, m = g.measureText(t).width + 22, k = calm ? 1 : Math.min(1, c.say.t * 7), ax = a.x * s + ox, x = Math.max(m / 2 + 6, Math.min(w - m / 2 - 6, ax)), y0 = Math.max(24, a.y * s + oy - 20);
      // Соседние реплики встают одна над другой
      let y = y0; for (let n = 0; n < 5 && spots.some(q => Math.abs(q.y - y) < 32 && Math.abs(q.x - x) < (q.m + m) / 2 + 4); n++) y -= 34; spots.push({ x, y, m });
      g.save(); g.globalAlpha = Math.min(1, (c.say.life - c.say.t) * 4); g.translate(ax, y + 20); g.scale(k, k); g.translate(-ax, -y - 20);
      rr(g, x - m / 2, y - 15, m, 30, 14, '#fff'); g.beginPath(); g.moveTo(ax - 7, y + 13); g.lineTo(ax + 7, y + 13); g.lineTo(ax, y + 22); g.fill(); g.fillStyle = '#38243c'; g.fillText(t, x, y + 1); g.restore();
    }
  }

  // ---------- время ----------
  let last = 0, zzz = 0, shown = '';
  function step(dt) {
    clock += dt; world.update(dt);
    zzz -= dt; if (zzz < 0) { zzz = 1.1; for (const c of world.chars) { const a = anchor(c); if (c.asleep) parts.push({ x: a.x + 14, y: a.y + 10, vx: 8, vy: -24, g: 0, t: 0, life: 1.8, k: 'text', text: 'z', c: '#ffffff', r: 26 }); else if (c.mood === 'scared') parts.push({ x: a.x + 18, y: a.y + 18, vx: 10, vy: -10, g: 90, t: 0, life: .7, k: 'dot', c: '#8fd8f2', r: 6 }); } }
    for (const p of parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter(p => p.t < p.life);
  }
  function hud() {
    const p = world.phase, n = world.nHide, line = paused ? 'Пауза' : p === 'count' ? 'Закрывают двери…' : p === 'seek' ? `Найдено: ${world.foundCount} из ${n}` : 'Меняемся ролями';
    if (line !== shown) $('line').textContent = shown = line;
    $('bar').style.transform = `scaleX(${Math.max(0, 1 - world.t / (p === 'count' ? TIME.count : p === 'seek' ? TIME.seek : 10))})`;
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!paused) { step(dt * S.speed); draw(); } hud(); requestAnimationFrame(frame);
  }

  // ---------- касания ----------
  function hit(e) {
    const x = (e.clientX - view.ox) / view.s, y = (e.clientY - view.oy) / view.s, near = c => { const a = anchor(c); return !c.under && Math.hypot(x - a.x, (y - a.y - 42) * .8) < Math.max(34, 24 / view.s); };
    const c = [...world.chars].filter(near).sort((a, b) => Math.abs(anchor(a).x - x) - Math.abs(anchor(b).x - x))[0];
    const p = [...world.props].sort((a, b) => b.y - a.y).find(p => Math.abs(x - p.x) < p.def.w / 2 && y < p.y + 4 && y > p.y - p.def.h);
    const r = world.rooms.find(r => r.plug && Math.abs(x - r.win) < WIN / 2 + 6 && y < r.b + 18 && y > r.b - 44);
    return { what: c || r || p || {}, x, y };
  }
  cv.addEventListener('pointerdown', e => { if (paused) { setPause(false); return; } const h = hit(e); world.poke(h.what, h.x, h.y); });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const w = hit(e).what; cv.style.cursor = w.look || w.def || w.plug ? 'pointer' : 'default'; } });

  // ---------- управление ----------
  function setPause(v) { paused = v; $('pause').classList.toggle('off', v); $('pause').setAttribute('aria-label', v ? 'Продолжить' : 'Пауза'); Sound.run(!v && !document.hidden); }
  function applySound() { Object.assign(Sound.on, { music: S.music, nature: S.nature, fx: S.fx }); Sound.volume = S.volume / 100; Sound.muted = S.muted; Sound.apply(); $('mute').classList.toggle('off', S.muted); $('mute').setAttribute('aria-label', S.muted ? 'Включить звук' : 'Выключить звук'); }
  function setMap(id) { if (id === S.map) return; S.map = id; save(); Sound.setMap(id); newWorld(); banner(map().name); press('maps', 'id', id); }
  const press = (box, key, v) => { for (const b of $(box).querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset[key] === String(v)); };
  const toggleMute = () => { S.muted = !S.muted; applySound(); save(); };
  const toggleFull = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => banner('Полный экран здесь недоступен')); };
  $('pause').onclick = () => setPause(!paused); $('mute').onclick = toggleMute;
  if (document.fullscreenEnabled) $('full').onclick = toggleFull; else $('full').hidden = true;
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { if (!Sound.ctx) { Sound.start(); Sound.run(!paused); } }, true);
  addEventListener('keydown', e => {
    if (e.target.matches('input') || $('settings').open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPause(!paused); }
    if (e.code === 'KeyM') toggleMute(); if (e.code === 'KeyF' && document.fullscreenEnabled) toggleFull();
    const m = MAPS[+e.key - 1]; if (m) setMap(m.id);
  });
  document.addEventListener('visibilitychange', () => Sound.run(!document.hidden && !paused));

  // Миниатюры карт рисуются теми же кистями, что и сцена
  $('maps').innerHTML = MAPS.map(m => `<button data-id="${m.id}"><canvas width="264" height="96"></canvas><span>${m.name}</span></button>`).join('');
  $('maps').querySelectorAll('button').forEach((b, i) => {
    const m = MAPS[i], x = b.querySelector('canvas').getContext('2d'), w = new World(m, false, [S.people[0], S.people[1]], 1, 1);
    x.scale(.52, .52); x.translate(-60, -52); GROUND[m.id](x, w, { x0: 0, y0: -60, x1: 700, y1: 400 }); board(x, w, m.id); shadows(x, w);
    for (const p of [...w.props].sort((a, b) => a.y - b.y)) { x.save(); x.translate(p.x, p.y); DRAW[p.kind](x); x.restore(); }
    b.onclick = () => setMap(m.id);
  });
  press('maps', 'id', S.map);

  // ---------- настройки ----------
  let who = 0; const count = () => S.seek + S.hide;
  function face(c, l) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.save(); x.scale(1.6, 1.6); x.translate(40, 103); drawPerson(x, { look: l, dir: { x: 0, y: .2 }, t: 1, seed: 1, lift: 0 }); x.restore(); }
  function people() {
    who = Math.min(who, count() - 1);
    $('faces').replaceChildren(...S.people.slice(0, count()).map((l, i) => { const b = document.createElement('button'), c = layer(128, 172), s = document.createElement('span'); face(c, l); s.textContent = l.name || 'Без имени'; b.append(c, s); b.dataset.i = i; b.onclick = () => { who = i; people(); $('faces').children[i].focus(); }; return b; }));
    press('faces', 'i', who); const l = S.people[who]; if ($('pname').value !== l.name) $('pname').value = l.name; press('colors', 'c', l.color); press('hats', 'h', l.hat);
  }
  function numbers() { $('nseek').value = S.seek; $('nhide').value = S.hide; for (const b of document.querySelectorAll('[data-n]')) { const v = S[b.dataset.n] + +b.dataset.d; b.disabled = v < 1 || v > 5; } }
  for (const b of document.querySelectorAll('[data-n]')) b.onclick = () => { S[b.dataset.n] += +b.dataset.d; numbers(); people(); save(); newWorld(); };
  const changed = () => { people(); save(); if (paused) draw(); };
  $('colors').innerHTML = COLORS.map((c, i) => `<button data-c="${c}" style="background:${c}" aria-label="${['Красный', 'Оранжевый', 'Жёлтый', 'Зелёный', 'Бирюзовый', 'Голубой', 'Синий', 'Сиреневый', 'Розовый', 'Коричневый'][i]}"></button>`).join('');
  $('hats').innerHTML = hatIds.map(h => `<button data-h="${h}">${HATS[h]}</button>`).join('');
  $('colors').onclick = e => { const c = e.target.dataset.c; if (c) { S.people[who].color = c; changed(); } };
  $('hats').onclick = e => { const h = e.target.dataset.h; if (h) { S.people[who].hat = h; changed(); } };
  $('pname').oninput = e => { S.people[who].name = e.target.value.trim(); $('faces').children[who].querySelector('span').textContent = S.people[who].name || 'Без имени'; save(); if (paused) draw(); };
  const any = a => a[Math.floor(Math.random() * a.length)];
  $('dice').onclick = () => { Object.assign(S.people[who], { color: any(COLORS), hat: any(hatIds), skin: any(SKINS), hair: any(HAIRS) }); changed(); };
  $('reset').onclick = () => { defaults().forEach((l, i) => Object.assign(S.people[i], l)); changed(); };
  $('speed').onclick = e => { const v = +e.target.dataset.v; if (v) { S.speed = v; press('speed', 'v', v); save(); } };
  $('volume').oninput = e => { S.volume = +e.target.value; if (S.volume) S.muted = false; applySound(); save(); };
  for (const k of ['music', 'nature', 'fx']) { $('s-' + k).checked = S[k]; $('s-' + k).onchange = e => { S[k] = e.target.checked; applySound(); save(); }; }
  $('volume').value = S.volume; press('speed', 'v', S.speed);
  $('open').onclick = () => { if ($('settings').open) $('settings').close(); else { numbers(); people(); $('settings').show(); $('close').focus({ focusVisible: false }); } };
  $('close').onclick = () => { $('settings').close(); $('open').focus({ focusVisible: false }); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('settings').open) $('close').click(); });

  addEventListener('resize', layout); applySound(); layout(); requestAnimationFrame(frame);
  // Для проверок: перемотать игру на t секунд
  window.pryatki = { get world() { return world; }, skip(t) { for (let i = 0; i < t * 30; i++) step(1 / 30); draw(); } };
}
