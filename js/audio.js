// Весь звук синтезируется на лету, файлов нет. Браузер разрешает звук только после первого касания.
const Sound = {
  ctx: null, on: { music: true, nature: true, fx: true }, volume: .7, muted: false, map: 'home', last: {},
  start() {
    if (this.ctx) return;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.ctx = new A(); this.main = c.createGain(); this.main.connect(c.destination);
    for (const k of ['music', 'nature', 'fx']) { this[k] = c.createGain(); this[k].connect(this.main); }
    const n = this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.next = c.currentTime + .2; this.bar = 0; this.apply(); this.setMap(this.map);
    setInterval(() => this.tick(), 400);
  },
  apply() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.main.gain.setTargetAtTime(this.muted ? 0 : this.volume, t, .08);
    for (const [k, v] of [['music', .5], ['nature', .5], ['fx', .8]]) this[k].gain.setTargetAtTime(this.on[k] ? v : 0, t, .15);
  },
  run(go) { if (this.ctx) (go ? this.ctx.resume() : this.ctx.suspend()).catch(() => {}); },
  tone(bus, f, { at = 0, len = .2, vol = .2, type = 'sine', to = f, attack = .008 } = {}) {
    const c = this.ctx; if (!c) return; const t = (bus === this.fx ? c.currentTime : 0) + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(bus); o.start(t); o.stop(t + len + .05);
  },
  hiss({ at = 0, len = .2, vol = .2, f = 1800, q = 1, to = f } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(this.fx); s.start(t, Math.random()); s.stop(t + len);
  },
  // Постоянный фон места: отфильтрованный шум, который медленно «дышит»
  setMap(id) {
    this.map = id; if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    if (this.bg) { const o = this.bg; o.g.gain.setTargetAtTime(0, t, .4); o.s.stop(t + 2); o.l.stop(t + 2); }
    const [f, v, rate, deep] = { home: [260, .05, .07, .015], forest: [620, .07, .11, .035], beach: [520, .2, .1, .15], office: [150, .16, .05, .02] }[id];
    const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; b.type = 'lowpass'; b.frequency.value = f; g.gain.value = 0; g.gain.setTargetAtTime(v, t, .8);
    l.frequency.value = rate; lg.gain.value = deep; l.connect(lg).connect(g.gain); s.connect(b).connect(g).connect(this.nature); s.start(); l.start(); this.bg = { s, g, l };
  },
  tick() {
    const c = this.ctx; if (c.state !== 'running') return; const beat = .92;
    if (this.next < c.currentTime) this.next = c.currentTime + .1;
    while (this.next < c.currentTime + 1.2) {
      const key = { home: 0, forest: 2, beach: 5, office: -3 }[this.map], hz = n => 261.63 * 2 ** ((n + key) / 12), b = this.bar % 4;
      const chord = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 9]][Math.floor(this.bar / 4) % 4];
      if (!b) for (const n of chord) this.tone(this.music, hz(n - 12), { at: this.next, len: beat * 4.6, vol: .05, type: 'triangle', attack: 1.1 });
      this.tone(this.music, hz(chord[b] - (b ? 0 : 12)), { at: this.next, len: 1.6, vol: .09 });
      if (Math.random() < .6) { const n = [0, 2, 4, 7, 9, 12, 14, 16][Math.floor(Math.random() * 8)]; const at = this.next + (Math.random() < .35 ? beat / 2 : 0); this.tone(this.music, hz(n + 12), { at, len: 1.9, vol: .075 }); this.tone(this.music, hz(n + 24), { at, len: .7, vol: .018 }); }
      this.next += beat; this.bar++;
    }
    const t = c.currentTime;
    if (this.map === 'forest' && Math.random() < .16) { const f = 2300 + Math.random() * 1500; for (let i = 0; i < 2 + Math.random() * 4; i++) this.tone(this.nature, f, { at: t + i * .13, len: .1, vol: .05, to: f * (i % 2 ? 1.25 : .82) }); }
    if (this.map === 'beach' && Math.random() < .03) for (let i = 0; i < 3; i++) this.tone(this.nature, 1250, { at: t + i * .32, len: .27, vol: .035, to: 820, type: 'triangle' });
    if (this.map === 'office' && Math.random() < .1) for (let i = 0; i < 4; i++) this.tone(this.nature, 4200, { at: t + i * .07, len: .05, vol: .012 });
    if (this.map === 'home' && this.bar % 2) this.tone(this.nature, 1400, { at: t, len: .04, vol: .02 });
  },
  play(type, o) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.muted) return;
    // Одинаковые звуки не накладываются друг на друга
    const gap = { step: .09, rustle: .25 }[type] ?? .06; if (c.currentTime - (this.last[type] ?? -9) < gap) return; this.last[type] = c.currentTime;
    const F = this.fx, p = .9 + ((o?.id || 0) % 5) * .09, T = (f, q) => this.tone(F, f * p, q), H = q => this.hiss(q);
    const giggle = (n = 5) => { for (let i = 0; i < n; i++) T(620 + (i % 2) * 90 - i * 18, { at: i * .1, len: .085, vol: .09, type: 'triangle', to: 780 * p }); };
    ({
      step: () => H({ len: .05, vol: .035, f: 700 + Math.random() * 300 }),
      rustle: () => { H({ len: .22, vol: .1, f: 2400, to: 1200 }); H({ at: .12, len: .16, vol: .07, f: 1800 }); },
      knock: () => { T(210, { len: .09, vol: .2, to: 130 }); T(200, { at: .13, len: .09, vol: .16, to: 120 }); },
      tap: () => T(520, { len: .12, vol: .08, to: 760 }),
      giggle: () => giggle(), found: () => { [523, 659, 784].forEach((f, i) => this.tone(F, f, { at: i * .09, len: .3, vol: .1, type: 'triangle' })); setTimeout(() => giggle(4), 450); },
      tada: () => [523, 784, 1046].forEach((f, i) => this.tone(F, f, { at: i * .1, len: .35, vol: .08, type: 'triangle' })),
      oops: () => T(620, { len: .24, vol: .13, to: 330, type: 'triangle' }), chase: () => T(420, { len: .3, vol: .1, to: 980, type: 'triangle' }),
      sneeze: () => { H({ len: .32, vol: .34, f: 2600, to: 700 }); T(760, { len: .2, vol: .14, to: 260, type: 'triangle' }); },
      fall: () => { T(520, { len: .28, vol: .09, to: 160 }); T(110, { at: .26, len: .16, vol: .24, to: 60 }); },
      bonk: () => { T(330, { len: .16, vol: .24, to: 190 }); T(880, { at: .03, len: .4, vol: .05 }); },
      snore: () => { H({ len: .9, vol: .06, f: 200, to: 330, q: 3 }); H({ at: 1.1, len: .8, vol: .05, f: 900, to: 500, q: 4 }); },
      munch: () => { for (let i = 0; i < 5; i++) H({ at: i * .3, len: .07, vol: .12, f: 1500 }); }, count: () => T(392, { len: .12, vol: .06, type: 'triangle' }),
      go: () => [392, 523].forEach((f, i) => this.tone(F, f, { at: i * .16, len: .3, vol: .1, type: 'triangle' })),
      end: () => [523, 659, 587, 784].forEach((f, i) => this.tone(F, f, { at: i * .17, len: .4, vol: .09, type: 'triangle' })),
      beast: () => ({ cat: () => { this.tone(F, 520, { len: .22, vol: .12, to: 820, type: 'triangle' }); this.tone(F, 820, { at: .2, len: .32, vol: .11, to: 430, type: 'triangle' }); }, squirrel: () => { for (let i = 0; i < 4; i++) this.tone(F, 1700, { at: i * .09, len: .05, vol: .08, to: 2300 }); }, crab: () => { for (let i = 0; i < 3; i++) H({ at: i * .13, len: .035, vol: .3, f: 3200, q: 4 }); }, vacuum: () => { this.tone(F, 880, { len: .1, vol: .07 }); this.tone(F, 1175, { at: .13, len: .16, vol: .07 }); } })[o.beast](),
    })[type]?.();
  },
};
