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
    const mw = portrait ? 680 : 1000, mh = portrait ? 1000 : 680, s = Math.min(w / (mw + 28), (h - top - bottom) / (mh + 104));
    view = { w, h, d, s, portrait, ox: (w - mw * s) / 2, oy: top + ((h - top - bottom) - (mh + 104) * s) / 2 + 86 * s };
    view.box = { x0: -view.ox / s, y0: -view.oy / s, x1: (w - view.ox) / s, y1: (h - view.oy) / s };
    if (flip || !world) newWorld(); else { paint(); if (paused) draw(); }
  }
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function shadows(q, w) { q.fillStyle = 'rgba(42,24,64,.16)'; for (const p of w.props) if (p.kind !== 'pond') { q.beginPath(); q.ellipse(p.x + 7, p.y - p.def.d * .3, p.def.w / 2 + 9, p.def.d * .5 + 5, 0, 0, 7); q.fill(); } }
  function paint() {
    const { d, s, ox, oy, box } = view;
    ground = layer(cv.width, cv.height); const q = ground.getContext('2d'); q.setTransform(d * s, 0, 0, d * s, d * ox, d * oy);
    GROUND[S.map](q, world, box); shadows(q, world);
    sprites = {};
    for (const p of world.props) if (!sprites[p.kind]) {
      const k = p.def, hw = Math.max(k.w, k.vw || 0) / 2 + 16, c = layer(hw * 2 * s * d, (k.h + 36) * s * d), x = c.getContext('2d');
      x.setTransform(d * s, 0, 0, d * s, hw * d * s, (k.h + 20) * d * s); DRAW[p.kind](x); sprites[p.kind] = { c, hw, up: k.h + 20, w: c.width / d / s, h: c.height / d / s };
    }
    night = null;
    if (map().night) {
      night = layer(view.w / 3, view.h / 3); const x = night.getContext('2d'), z = s / 3; x.fillStyle = 'rgba(22,18,66,.3)'; x.fillRect(0, 0, night.width, night.height);
      x.setTransform(z, 0, 0, z, ox / 3, oy / 3); x.globalCompositeOperation = 'destination-out';
      const glow = (a, b, r, v) => { const f = x.createRadialGradient(a, b, 0, a, b, r); f.addColorStop(0, `rgba(0,0,0,${v})`); f.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = f; x.fillRect(a - r, b - r, r * 2, r * 2); };
      glow(world.base.x, world.base.y + 10, 210, .95); for (const p of world.props) if (p.kind === 'desk' || p.kind === 'vending') glow(p.x, p.y - 40, 170, .85);
    }
  }

  // ---------- частицы и события ----------
  const puff = (x, y, n, o) => { if (calm) n = Math.min(n, 2); for (let i = 0; i < n && parts.length < 160; i++) { const a = Math.random() * 6.28, v = o.v * (.4 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g || 0, t: 0, life: o.life || .8, c: o.c[i % o.c.length], k: o.k || 'dot', r: o.r || 4, text: o.text }); } };
  let bannerT;
  const banner = t => { const b = $('banner'); b.textContent = t; b.classList.add('show'); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), 2600); };
  function onEvent(type, o) {
    Sound.play(type, o);
    if (!world && type === 'round') return;
    if (type === 'round') banner('Все прячутся!');
    if (type === 'go') banner('Кто не спрятался…');
    if (type === 'end') banner(o.allFound ? 'Всех нашли!' : o.noneFound ? 'Прятки удались!' : 'Нашли, но не всех');
    if (type === 'found' || type === 'tada') puff(o.x, o.y - 60, 18, { v: 110, up: 90, g: 260, life: 1.3, k: 'paper', c: COLORS, r: 5 });
    if (type === 'fall') puff(o.x, o.y, 7, { v: 46, up: 10, c: ['#fff7ea'], r: 6 });
    if (type === 'sneeze') { const a = anchor(o); puff(a.x, a.y + 30, 10, { v: 80, up: 10, c: ['#ffffff', '#d5effa'], r: 4 }); }
    if (type === 'bonk') puff(o.x, o.y - 60, 7, { v: 80, up: 20, k: 'star', c: ['#f6c453'], r: 8 });
    if (type === 'tap') puff(o.x, o.y, 1, { v: 0, k: 'ring', c: ['#ffffff'], life: .6 });
  }

  // ---------- где на экране голова: там реплики и касания ----------
  function anchor(c) {
    if (c.beast) return { x: c.x, y: c.y - 48 };
    const p = c.spot; if (!p) return { x: c.x, y: c.y - (c.pose === 'fall' ? 40 : 88) };
    const s = p.def.spot;
    if (s.k === 'pop') return { x: p.x + s.dx, y: p.y - s.top - 34 - c.lift * 22 };
    if (s.k === 'side') return { x: p.x + side(p) * s.dx, y: p.y - 92 };
    return { x: p.x + s.x, y: p.y + s.y - (s.k === 'lump' ? 34 : 22) };
  }
  const side = p => p.id % 2 ? 1 : -1;

  // ---------- кадр ----------
  function drawProp(p) {
    const q = sprites[p.kind], a = p.shake && !calm ? Math.sin(p.shake * 26) * p.shake * .035 : 0;
    // Высокая крона становится прозрачной, если за ней кто-то есть
    const behind = p.def.h > 120 && [...world.chars, world.beast].some(c => !c.spot && c.y < p.y && c.y > p.y - p.def.h && Math.abs(c.x - p.x) < q.hw);
    p.fade = (p.fade ?? 1) + ((behind ? .5 : 1) - (p.fade ?? 1)) * .12;
    g.save(); g.globalAlpha = p.fade; g.translate(p.x, p.y); g.transform(1, 0, a, 1, 0, 0); g.drawImage(q.c, -q.hw, -q.up, q.w, q.h);
    if (p.kind === 'fire') for (const [w, h, c, k] of [[17, 42, '#ef6a3a', 0], [11, 28, '#f6a13c', 1], [6, 15, '#ffe08a', 2]]) { const f = Math.sin(clock * 7 + k) * 4; pa(g, `M${-w} -10Q${-w} ${-h * .5} ${f} ${-h - 8 - f}Q${w} ${-h * .5} ${w} -10Q0 -3 ${-w} -10Z`, c); }
    g.restore();
  }
  function drawHidden(c, p) {
    const s = p.def.spot, tremble = c.mood === 'scared' && !calm ? Math.sin(clock * 40) * .9 : 0, o = { ...c, t: clock, moving: false, pose: null, dir: lookDir(c) };
    g.save(); g.translate(p.x + tremble, p.y);
    if (s.k === 'pop') {
      g.beginPath(); g.rect(-130, -260, 260, 260 - s.top * .5); g.clip(); g.translate(s.dx, 52 - s.top + 9 - c.lift * 25); drawPerson(g, o);
    } else if (s.k === 'side') { g.translate(side(p) * s.dx * (.72 + c.lift * .5), -6); drawPerson(g, o); }
    else if (s.k === 'eyes') {
      if (s.feet !== undefined) for (const k of [-1, 1]) { rr(g, s.x + k * 9 - 7, s.feet - 9 - (c.mood ? 0 : Math.max(0, Math.sin(clock * 3 + k)) * 2), 14, 9, 4, dark(c.look.color, .1)); }
      eyes(g, s.x, s.y, 8, o, c.mood === 'sleep' ? 1 : .8 + c.lift * .25);
    } else {
      const b = 1 + Math.sin(clock * 2) * .04, col = s.c; g.translate(s.x, s.y);
      for (const k of [0, 1]) { const f = Math.sin(clock * 2.6 + k * 2) * 3; rr(g, 44, -16 + k * 13 + f, 19, 11, 5, c.look.skin); }
      g.save(); g.translate(-34, 48 - c.lift * 6); drawHead(g, o); g.restore();
      pa(g, `M-24 14Q-26 ${-22 * b} 4 ${-24 * b}Q40 ${-24 * b} 54 -10Q60 10 50 16Q12 22 -24 14Z`, col); pa(g, `M-24 14Q-26 ${-22 * b} 4 ${-24 * b}Q-8 -8 -8 17Q-16 17 -24 14Z`, light(col, .35)); ln(g, 'M14 -16Q18 0 12 14M34 -14Q36 0 32 13', dark(col, .13), 3);
    }
    g.restore();
  }
  // Спрятавшиеся следят глазами за ближайшим ищущим
  function lookDir(c) {
    const p = c.spot || c; let b = null, bd = 260; for (const s of world.seekers) { const d = world.dist(s, p); if (d < bd) { bd = d; b = s; } }
    if (b) return { x: (b.x - p.x) / (bd || 1), y: Math.max(-.6, (b.y - p.y) / (bd || 1)) }; const a = Math.floor(clock / 2 + c.seed) % 3 - 1; return { x: a, y: .2 };
  }
  function drawChar(c) {
    g.save(); g.fillStyle = 'rgba(42,24,64,.18)'; g.beginPath(); g.ellipse(c.x + 3, c.y - 1, c.beast ? 18 : 19, 6.5, 0, 0, 7); g.fill();
    const h = Math.sin(Math.min(1, c.hop) * Math.PI) * 22; g.translate(c.x, c.y - h);
    if (c.beast) { if (c.dir.x < 0) g.scale(-1, 1); BEAST[c.beast](g, { ...c, t: clock }); }
    else drawPerson(g, { ...c, t: clock, dir: c.costume && !c.moving ? lookDir(c) : c.costume ? { x: c.dir.x, y: .2 } : c.dir });
    g.restore();
  }
  function waves() {
    const { x0, x1 } = view.box;
    for (const [y, c, a] of [[122, '#e3bd77', 9], [112, '#ffffff', 8], [104, '#6fcfd6', 7]]) { const m = Math.sin(clock * .7) * 9; g.beginPath(); g.moveTo(x0, y - 60); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, y + m + Math.sin(x / 55 + clock * .8) * a); g.lineTo(x1 + 20, y - 60); g.fillStyle = c; g.fill(); }
    for (let i = 0; i < 9; i++) { const x = x0 + ((i * 173 + clock * 7) % (x1 - x0)), y = -60 + i * 41 % 130; ln(g, `M${x} ${y}q9 -6 18 0t18 0`, '#a9e3e6', 3); }
  }
  function butterflies() { for (let i = 0; i < 4; i++) { const x = world.W * (.5 + .46 * Math.sin(clock * .11 + i * 1.9)), y = world.H * (.45 + .38 * Math.sin(clock * .17 + i * 2.7)) + Math.sin(clock * 3 + i) * 6, f = .3 + Math.abs(Math.sin(clock * 9 + i)) * .7, c = ['#f6a13c', '#fff7ea', '#ee8fa8', '#7db8ea'][i]; for (const s of [-1, 1]) { el(g, x + s * 5 * f, y - 3, 5.5 * f, 6, c); el(g, x + s * 4 * f, y + 4, 4 * f, 4, c); } ln(g, `M${x} ${y - 5}v10`, '#38243c', 2); } }

  function draw() {
    const { d, s, ox, oy } = view; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ground, 0, 0); g.setTransform(d * s, 0, 0, d * s, d * ox, d * oy);
    if (S.map === 'beach') waves();
    const list = [...world.props.map(p => ({ y: p.y, p })), ...world.walls.map(r => ({ y: r[1] + r[3], r })), ...world.chars.filter(c => !c.spot).map(c => ({ y: c.y, c })), { y: world.beast.y, c: world.beast }].sort((a, b) => a.y - b.y);
    for (const o of list) {
      if (o.r) drawWall(g, o.r, map());
      else if (o.c) drawChar(o.c);
      else { const h = o.p.taken, k = o.p.def.spot?.k, under = k === 'pop' || k === 'side'; if (h && under) drawHidden(h, o.p); drawProp(o.p); if (h && !under) drawHidden(h, o.p); }
    }
    if (S.map === 'forest') butterflies();
    if (night) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(night, 0, 0, cv.width, cv.height); g.setTransform(d * s, 0, 0, d * s, d * ox, d * oy);
      if (world.phase === 'seek') for (const c of world.seekers) if (!c.pose || c.pose === 'look') { const a = Math.atan2(c.dir.y, c.dir.x), y = c.y - 26, f = g.createRadialGradient(c.x, y, 8, c.x, y, 170); f.addColorStop(0, 'rgba(255,238,170,.42)'); f.addColorStop(1, 'rgba(255,238,170,0)'); g.fillStyle = f; g.beginPath(); g.moveTo(c.x, y); g.arc(c.x, y, 170, a - .42, a + .42); g.fill(); }
    }
    for (const p of parts) {
      const a = 1 - p.t / p.life; g.globalAlpha = Math.max(0, Math.min(1, a * 1.6));
      if (p.k === 'ring') { g.strokeStyle = p.c; g.lineWidth = 4; g.beginPath(); g.arc(p.x, p.y, 8 + (1 - a) * 34, 0, 7); g.stroke(); }
      else if (p.k === 'star') star(g, p.x, p.y, p.r, p.c);
      else if (p.k === 'text') { g.fillStyle = p.c; g.font = `700 ${p.r}px "Balsamiq Sans",sans-serif`; g.textAlign = 'center'; g.fillText(p.text, p.x, p.y); }
      else if (p.k === 'paper') { g.save(); g.translate(p.x, p.y); g.rotate(p.t * 7 + p.vx); rr(g, -4, -2.5, 8, 5, 1, p.c); g.restore(); }
      else el(g, p.x, p.y, p.r * a, p.r * a, p.c);
    }
    g.globalAlpha = 1; labels();
  }
  // Имена и реплики рисуются в пикселях экрана, чтобы текст всегда читался
  function labels() {
    const { d, s, ox, oy, w } = view; g.setTransform(d, 0, 0, d, 0, 0); g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = '13px "Balsamiq Sans",sans-serif';
    for (const c of world.chars) {
      if (!c.look.name) continue; const p = c.spot || c, x = p.x * s + ox, y = (p.y + 4) * s + oy + 10, m = g.measureText(c.look.name).width + 14;
      rr(g, x - m / 2, y - 9, m, 18, 9, c.role === 'seek' ? '#f6c453' : 'rgba(255,255,255,.9)'); g.fillStyle = '#38243c'; g.fillText(c.look.name, x, y + 1);
    }
    g.font = '15px "Balsamiq Sans",sans-serif';
    for (const c of [...world.chars, world.beast]) if (c.say) {
      const a = anchor(c), t = c.say.text, m = g.measureText(t).width + 22, k = calm ? 1 : Math.min(1, c.say.t * 7), ax = a.x * s + ox, x = Math.max(m / 2 + 6, Math.min(w - m / 2 - 6, ax)), y = Math.max(24, a.y * s + oy - 20);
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
    const p = world.phase, n = world.nHide, line = paused ? 'Пауза' : p === 'count' ? 'Прячутся…' : p === 'seek' ? `Найдено: ${world.foundCount} из ${n}` : 'Меняемся ролями';
    if (line !== shown) $('line').textContent = shown = line;
    $('bar').style.transform = `scaleX(${Math.max(0, 1 - world.t / (p === 'count' ? TIME.count : p === 'seek' ? TIME.seek : 10))})`;
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!paused) { step(dt * S.speed); draw(); } hud(); requestAnimationFrame(frame);
  }

  // ---------- касания ----------
  function hit(e) {
    const x = (e.clientX - view.ox) / view.s, y = (e.clientY - view.oy) / view.s, near = c => { const a = anchor(c), cy = c.beast ? c.y - 18 : a.y + 42; return Math.hypot(x - a.x, (y - cy) * .8) < Math.max(c.beast ? 30 : 34, 24 / view.s); };
    const c = [world.beast, ...world.chars].filter(near).sort((a, b) => Math.abs(anchor(a).x - x) - Math.abs(anchor(b).x - x))[0];
    const p = [...world.props].sort((a, b) => b.y - a.y).find(p => p.kind !== 'pond' && Math.abs(x - p.x) < Math.max(p.def.w, (p.def.vw || 0) * .8) / 2 && y < p.y + 4 && y > p.y - p.def.h);
    return { what: c || p || {}, x, y };
  }
  cv.addEventListener('pointerdown', e => { if (paused) { setPause(false); return; } const h = hit(e); world.poke(h.what, h.x, h.y); });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const w = hit(e).what; cv.style.cursor = w.look || w.beast || w.def ? 'pointer' : 'default'; } });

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
    const m = MAPS[i], x = b.querySelector('canvas').getContext('2d'), w = { W: 1000, H: 680, portrait: false, still: true, base: { x: m.base[0][0], y: m.base[0][1] }, props: m.p.map(a => ({ kind: a[0], x: a[1], y: a[2], def: KINDS[a[0]] })) };
    x.scale(.36, .36); x.translate(-100, 30); GROUND[m.id](x, w, { x0: -60, y0: -90, x1: 1100, y1: 760 }); shadows(x, w);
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
