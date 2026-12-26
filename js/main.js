(() => {
  const $ = id => document.getElementById(id), cv = $('film'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DAY = 480, SPEED = calm ? 45 : 85, KEY = 'night-train';
  const scene = new Scenery(Math.random() * 1e6 | 0), train = new Train(), director = new Director(), sound = new Sound();
  let quality = 1, slow = 0, v = {}, pal, paused = false, started = false, last = 0, idle = 0, envAt = 0, stars = [], flies = [], ripples = [], shoot = null, wink = 0, rain = 0, lamp = null, light = null;
  const cam = { e: 0, from: 0, to: 0, k: 1, z: 2, who: 2, wait: 32, wide: true }, drops = Array.from({ length: 150 }, () => [Math.random(), Math.random(), .6 + Math.random() * .6]);
  try { Object.assign(sound.on, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}

  function size() {
    const W = innerWidth, H = innerHeight, D = Math.max(.75, Math.min(2, devicePixelRatio || 1) * quality); cv.width = W * D; cv.height = H * D; const S = Math.min(H / 620, Math.max(W / 1200, .62));
    v = { W, H, D, S, VW: W / S, VH: H / S, TY: H / S * (W < H ? .8 : .755) }; v.down = v.VH - v.TY; scene.half = v.VW / 2;
  }
  // Узкий экран видит поезд не целиком, поэтому взгляд медленно плывёт вдоль вагонов
  const tail = () => { const free = v.VW - TRAIN, t = scene.clock; return free > 40 ? free / 2 + Math.sin(t * .05) * Math.min(30, free / 3) : lerp(free - 24, 24, .5 - .5 * Math.cos(t * .055)); };
  const focus = () => cam.who < 3 ? { x: tail() + train.window(cam.who).x, y: -76 } : { x: tail() + 3 * CAR + 170, y: -80 };
  let R = {};
  // Камера: чем дальше слой, тем слабее на нём приближение
  function set(p) {
    const k = p <= 1 ? .2 + .8 * p : 1.1, e = cam.e, f = focus(), z = 1 + (cam.z - 1) * k * e, fy = v.TY + f.y, ox = f.x * (1 - z) + (v.VW / 2 - f.x) * k * e, oy = fy * (1 - z) + (v.VH * .52 - fy) * k * e, q = v.D * v.S;
    R = { l: -ox / z - 2, r: (v.VW - ox) / z + 2, z, ox, oy: oy + v.TY * z }; g.setTransform(q * z, 0, 0, q * z, q * ox, q * R.oy); return R;
  }
  function shot(dt) {
    cam.k = Math.min(1, cam.k + dt / 7); const u = cam.k; cam.e = lerp(cam.from, cam.to, u * u * u * (u * (u * 6 - 15) + 10));
    if ((cam.wait -= dt) > 0) return; cam.wide = !cam.wide; cam.from = cam.e; cam.to = cam.wide ? 0 : 1; cam.k = 0; cam.wait = cam.wide ? 42 + Math.random() * 18 : 21; if (!cam.wide) { cam.who = cam.next ?? 2; cam.next = (cam.who + 1) % 4; cam.z = v.VW < 800 ? 1.9 : 2.3; }
  }

  function update(dt) {
    scene.clock += dt; scene.X += SPEED * dt; scene.t = (scene.t + dt / DAY) % 1; pal = palette(scene.t); train.update(dt, SPEED); if (started) shot(dt);
    const e = started && director.update(dt, scene, v); if (e?.name === 'hedgehog') sound.fx('bell'); wink = Math.max(0, wink - dt);
    const want = scene.clock > 100 ? ss(.62, .74, noise(scene.clock / 75, 5)) : 0; rain += (want - rain) * dt * .15;
    for (const s of stars) s.a += dt; stars = stars.filter(s => s.a < 70 && pal.night > .05); for (const r of ripples) r.a += dt; ripples = ripples.filter(r => r.a < 3); if (shoot && (shoot.a += dt) > 1.6) shoot = null;
    if (!calm && !shoot && pal.night > .7 && rain < .1 && Math.random() < dt / 38) shoot = { a: 0, x: .2 + Math.random() * .6, y: .08 + Math.random() * .2 };
    const L = scene.land, green = L.is('field', scene.X) + L.is('forest', scene.X) + L.is('village', scene.X) * .5; if (flies.length < 26 * pal.night * green * (1 - rain) && Math.random() < dt * 2) fly(Math.random() * v.VW * 1.2, 30 + Math.random() * 100);
    for (const f of flies) { f.a += dt; f.x -= SPEED * dt * .55; f.x += Math.sin(f.a * 1.3 + f.s) * 16 * dt + f.vx * dt; f.y += Math.cos(f.a * 1.7 + f.s) * 13 * dt + f.vy * dt; f.vx *= 1 - dt; f.vy *= 1 - dt; } flies = flies.filter(f => f.a < f.life);
    if ((envAt -= dt) < 0) { envAt = .8; const X = scene.X, sea = L.is('sea', X), dawn = ss(.64, .74, scene.t) * (1 - ss(.94, 1, scene.t)), fo = L.is('forest', X); sound.env = { crickets: pal.night * green * (1 - rain), waves: sea + L.is('bridge', X) * .45, wind: L.is('mountain', X) * .8 + .08, rain: rain * (1 - L.is('mountain', X)), birds: dawn * (1 - rain) * (1 - sea * .7), owls: pal.night * fo, leaves: fo }; }
  }
  function fly(x, y, burst = 0) { flies.push({ x, y, a: 0, s: Math.random() * 9, life: 7 + Math.random() * 6, vx: (Math.random() - .5) * burst + (burst ? 40 : 0), vy: (Math.random() - .8) * burst }); }

  // Солнце и луна; луна спит, но на касание подмигивает
  function lights() {
    const t = scene.t, W = v.VW, sun = t > .9 ? t - 1 : t, up = v.TY - HORIZON, rad = Math.min(40, W * .06); lamp = light = null; g.setTransform(v.D * v.S, 0, 0, v.D * v.S, 0, 0);
    const day = sun < .12 ? { x: W * .7, y: up * (.62 + sun * 4.6), k: 1 - ss(.07, .11, sun) } : t > .68 ? { x: W * (.26 + (t - .68) * .5), y: up * (1.15 - (t - .68) * 3.1), k: ss(.68, .73, t) * (1 - ss(.86, .9, t)) } : null;
    if (day && day.k > .01) { glow(g, day.x, day.y, rad * 6, [255, 196, 140], .5 * day.k); g.globalAlpha = day.k; ell(g, day.x, day.y, rad, rad, '#ffe6bf'); g.globalAlpha = 1; light = { x: day.x, r: rad * 2, c: [255, 226, 180], a: day.k }; }
    const m = (t - .15) / .5; if (m > 0 && m < 1) {
      const a = ss(0, .1, m) * (1 - ss(.9, 1, m)), x = W * (.86 - m * .66), y = up * (.62 - .4 * Math.sin(m * Math.PI)) + 20; lamp = { x, y, r: rad }; glow(g, x, y, rad * 5, [190, 205, 235], .38 * a); g.save(); g.globalAlpha = a; g.translate(x, y); ell(g, 0, 0, rad, rad, '#f5ecd6'); g.fillStyle = 'rgba(196,182,166,.3)'; for (const [q, w, r] of [[-.5, -.45, .16], [.5, .35, .2], [.3, -.6, .1], [-.45, .5, .12]]) ell(g, q * rad, w * rad, r * rad, r * rad * .9);
      const c = '#a08f86', s = rad / 40; for (const k of [-1, 1]) wink > 0 && k > 0 ? (ell(g, k * 13 * s, -3 * s, 3 * s, 3.8 * s, c)) : arc(g, k * 13 * s, -5 * s, 5 * s, .3, 2.84, c, 2 * s); arc(g, 0, 7 * s, (wink > 0 ? 8 : 5) * s, .4, 2.74, c, 2 * s); g.restore(); if (!light || a > day?.k) light = { x, r: rad * 1.6, c: [235, 236, 240], a };
    }
  }
  function draw() {
    const s = scene, W = v.VW, H = v.VH, base = () => g.setTransform(v.D * v.S, 0, 0, v.D * v.S, 0, 0), tone = d => mix(pal.haze, pal.dark, d), x = tail();
    g.setTransform(v.D * v.S, 0, 0, v.D * v.S, 0, 0); s.sky(g, W, H, pal, v); lights(); s.clouds(g, v, pal); base();
    for (const q of stars) { const a = ss(0, .6, q.a) * (1 - ss(55, 70, q.a)) * pal.night; for (const o of stars) if (o !== q && o.a < q.a && Math.hypot(o.x - q.x, o.y - q.y) * W < 190) { g.strokeStyle = `rgba(255,246,226,${.28 * a * ss(0, 1.5, o.a)})`; g.lineWidth = 1; g.beginPath(); g.moveTo(q.x * W, q.y * W); g.lineTo(o.x * W, o.y * W); g.stroke(); } glow(g, q.x * W, q.y * W, 15 + Math.sin(q.a * 2) * 2, [255, 240, 205], a); ell(g, q.x * W, q.y * W, 2 * a, 2 * a, '#fffaf0'); }
    if (shoot) { const k = shoot.a / 1.6, q = shoot.x * W + k * 260, w = shoot.y * H + k * 90, z = g.createLinearGradient(q, w, q - 110, w - 38); z.addColorStop(0, `rgba(255,250,235,${Math.sin(k * Math.PI) * .9})`); z.addColorStop(1, 'rgba(255,250,235,0)'); g.strokeStyle = z; g.lineWidth = 2; g.beginPath(); g.moveTo(q, w); g.lineTo(q - 110, w - 38); g.stroke(); }

    let r = set(.04); s.ridge(g, r, .04, 'far', tone(.2), tone(.02), 170); director.draw(g, set, [.06], s, pal, v, train);
    r = set(.1); s.ridge(g, r, .1, 'mid', tone(.36), tone(.08), 150); r = set(.2); s.water(g, r, pal, light); director.draw(g, set, [.2], s, pal, v, train);
    r = set(.25); if (s.wet < 1.98) { s.trees(g, r, .25, 'hill', 15, 46, tone(.54)); s.mill(g, r, tone(.56), pal); s.houses(g, r, .25, 'hill', 74, 26, tone(.55), pal); s.ridge(g, r, .25, 'hill', tone(.52), tone(.2), 130); director.draw(g, set, [.25], s, pal, v, train); }
    r = set(.5); s.trees(g, r, .5, 'near', 34, 112, tone(.74)); s.houses(g, r, .5, 'near', 190, 62, tone(.74), pal); s.ridge(g, r, .5, 'near', tone(.72), tone(.5), 130); director.draw(g, set, [0], s, pal, v, train);
    r = set(1); s.poles(g, r, pal); const br = s.land.is('bridge', s.X); if (br > .5) train.reflect(g, x, pal, ss(.6, .9, br), s.clock); s.track(g, r, pal, v.down); train.smoke(g, x, pal); train.draw(g, x, pal);
    if (pal.lit > .3 && br < .7) for (let i = 0; i < 3; i++) { g.save(); g.translate(x + i * CAR + 121, 26); g.scale(1, .22); glow(g, 0, 0, 130, [255, 176, 96], .22 * pal.lit * (1 - br)); g.restore(); }
    r = set(1.15); s.slope(g, r, pal); director.draw(g, set, [1.15], s, pal, v, train); set(1.15);
    for (const f of flies) { const a = Math.sin(f.a / f.life * Math.PI) * (.45 + .55 * Math.sin(f.a * 2.6 + f.s) ** 2); glow(g, f.x, f.y, 13, [226, 236, 140], a); ell(g, f.x, f.y, 1.5, 1.5, `rgba(255,252,214,${a})`); }
    for (const q of ripples) for (let k = 0; k < 3; k++) { const a = q.a - k * .35; if (a < 0) continue; g.strokeStyle = `rgba(255,250,238,${.5 * (1 - a / 3)})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(q.x - q.a * 16, q.y, 6 + a * 30, 2 + a * 8, 0, 0, TAU); g.stroke(); if (!k && q.fish && q.a < 1.1) { const u = q.a / 1.1; g.save(); g.translate(q.x + (u - .5) * 44, q.y - Math.sin(u * Math.PI) * 42); g.rotate((u - .5) * 2.2); g.fillStyle = css(mix(pal.low, pal.dark, .25)); g.scale(-.5, .5); train.shape(g, 'fish'); g.restore(); } }
    r = set(1.6); s.front(g, r, pal, v.down + 4); base();
    if (rain > .02) { const sn = s.land.is('mountain', s.X); g.strokeStyle = css(mix(pal.low, [255, 255, 255], .4), .26 * rain * (1 - sn)); g.lineWidth = 1.1; g.beginPath(); for (const [a, b, k] of drops) { const y = (b + s.clock * k * .9) % 1 * H, q = ((a - s.clock * .12 * k) % 1 + 1) % 1 * W; g.moveTo(q, y); g.lineTo(q - 3 * k, y + 17 * k); } g.stroke(); if (sn > .02) { g.fillStyle = `rgba(255,252,246,${.7 * rain * sn})`; g.beginPath(); for (const [a, b, k] of drops) { const y = (b + s.clock * k * .07) % 1 * H, q = ((a - s.clock * .05 * k + Math.sin(s.clock * .5 + b * 9) * .01) % 1 + 1) % 1 * W; g.moveTo(q + k * 2, y); g.arc(q, y, k * 2, 0, TAU); } g.fill(); } }
    // мягкое затемнение по краям
    const z = g.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .4, W / 2, H * .5, Math.hypot(W, H) * .56); z.addColorStop(0, 'rgba(14,12,32,0)'); z.addColorStop(1, 'rgba(14,12,32,.3)'); g.fillStyle = z; g.fillRect(0, 0, W, H);
  }

  function tap(e) {
    const sx = e.clientX / v.S, sy = e.clientY / v.S; let r = set(1); const x = (sx - r.ox) / r.z - tail(), y = (sy - r.oy) / r.z;
    if (x > -10 && x < TRAIN && y > -150 && y < 4) { if (x > 3 * CAR + 86) { train.whistle(); sound.fx('whistle'); } else { const i = clamp(Math.floor(x / CAR), 0, 2); train.poke(i); sound.fx(['soft', 'soft', Math.random() < .5 ? 'cat' : 'purr'][i]); } return; }
    if (lamp && Math.hypot(sx - lamp.x, sy - lamp.y) < lamp.r + 14) { wink = 2.6; sound.fx('star'); return; }
    const L = scene.land, wet = L.is('bridge', scene.X) > .6, sea = L.is('sea', scene.X) > .6; if ((sea && y > -HORIZON && y < 0) || (wet && y > -HORIZON)) { r = set(1.15); ripples.push({ x: (sx - r.ox) / r.z, y: (sy - r.oy) / r.z, a: 0, fish: y > 20 || Math.random() < .5 }); sound.fx('drop'); return; }
    if (y > 0) { r = set(1.15); for (let i = 0; i < 9; i++) fly((sx - r.ox) / r.z, (sy - r.oy) / r.z, 90); sound.fx('star'); return; }
    if (y < -HORIZON) { if (pal.night > .3) { stars.push({ x: sx / v.VW, y: sy / v.VW, a: 0 }); if (stars.length > 14) stars.shift(); } else train.puffs.push({ x: (sx - r.ox) / r.z - tail() - 3 * CAR - 252, y: y + 146, s: 13, a: 0, life: 7, shape: ['heart', 'fish', 'cat', 'star'][Math.random() * 4 | 0], vx: -8, vy: -5 }); sound.fx('star'); return; }
    sound.fx('soft'); for (let i = 0; i < 5; i++) fly((sx - r.ox) / r.z, y, 70);
  }

  const awake = () => { idle = 0; $('bar').classList.remove('idle'); }, hold = p => { paused = p; $('pause').setAttribute('aria-pressed', p); $('pause').setAttribute('aria-label', p ? 'Продолжить' : 'Пауза'); sound.hold(p); };
  function frame(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    // Слабое устройство: если кадры долго идут медленно, рисуем чуть менее чётко
    slow = dt > .026 ? slow + 1 : Math.max(0, slow - 2); if (slow > 70 && quality > .5) { quality *= .8; slow = 0; size(); }
    if (!paused) { update(dt); draw(); if (started && (idle += dt) > 4) $('bar').classList.add('idle'); } requestAnimationFrame(frame); }
  cv.addEventListener('pointerdown', e => { if (started && !paused) tap(e); awake(); }); addEventListener('pointermove', awake); addEventListener('keydown', e => { awake(); if (e.code === 'Space' && started && e.target.tagName !== 'BUTTON') { e.preventDefault(); hold(!paused); } });
  $('go').onclick = () => { started = true; sound.start(); $('intro').classList.add('gone'); $('bar').hidden = false; setTimeout(() => { train.whistle(); sound.fx('whistle'); }, 900); }; $('pause').onclick = () => hold(!paused);
  for (const k of ['music', 'nature']) { const b = $(k); b.setAttribute('aria-pressed', sound.on[k]); b.onclick = () => { sound.set(k, !sound.on[k]); b.setAttribute('aria-pressed', sound.on[k]); try { localStorage.setItem(KEY, JSON.stringify(sound.on)); } catch {} }; }
  if (!document.documentElement.requestFullscreen) $('full').hidden = true; $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  addEventListener('resize', () => { size(); if (paused) draw(); }); size(); update(0); requestAnimationFrame(frame);
  // Для проверок: перемотка и постановка кадра
  window.film = { scene, train, director, sound, cam, v: () => v, update, draw, set: o => { if (o.kind) scene.X = (KINDS.indexOf(o.kind) + .35) * LEN; if (o.t != null) scene.t = o.t; if (o.rain) rain = o.rain; if (o.ev) director.start(o.ev, scene, v); } };
})();
