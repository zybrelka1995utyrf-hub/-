// Весь звук синтезируется на лету: тихая музыка, колёса и природа
class Sound {
  constructor() { this.on = { music: true, nature: true }; this.env = {}; }
  start() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(), G = (v, to) => { const q = c.createGain(); q.gain.value = v; q.connect(to); return q; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.connect(c.destination); this.out = G(0, lim); this.out.gain.setTargetAtTime(.8, c.currentTime, 1.6);
    const len = c.sampleRate * 4, ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < len; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * (1 - i / len) ** 2.6; } }
    this.verb = c.createConvolver(); this.verb.buffer = ir; this.verb.connect(this.out); this.music = G(+this.on.music, this.out); this.mwet = G(+this.on.music * .9, this.verb); this.nat = G(+this.on.nature, this.out); this.nwet = G(+this.on.nature * .5, this.verb);
    // шум, 6 секунд, концы сведены
    const n = c.sampleRate * 6, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { y = (y + (Math.random() * 2 - 1) * .06) * .985; d[i] = y * 2.2; } const f = c.sampleRate / 2; for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; } this.noise = b;
    this.beds = {}; const bed = (name, type, fr, q, lfo, depth) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .5; const w = c.createBiquadFilter(); w.type = type; w.frequency.value = fr; w.Q.value = q; const sw = G(1, this.nat), v = G(0, sw); s.connect(w).connect(v); if (lfo) { const o = c.createOscillator(), m = G(depth, sw.gain); o.frequency.value = lfo; o.connect(m); o.start(); } s.start(0, Math.random() * 4); this.beds[name] = v; };
    bed('rumble', 'lowpass', 150, .5); bed('waves', 'lowpass', 620, .4, .085, .6); bed('wind', 'bandpass', 420, .8, .06, .5); bed('rain', 'highpass', 1700, .3); bed('leaves', 'bandpass', 1500, .5, .11, .5);
    this.beds.rumble.gain.value = .3; this.at = c.currentTime + .6; this.beat = 0; this.wheel = c.currentTime + .5; this.chirp = this.bird = this.hoot = c.currentTime + 2; this.timer = setInterval(() => this.plan(), 400); this.plan();
  }
  tone(f, at, { len = 1, v = .1, type = 'sine', att = .01, to, dry = this.music, wet = this.mwet, cut } = {}) {
    const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + att); g.gain.setTargetAtTime(0, at + att, Math.max(.02, (len - att) / 4)); let n = o; if (cut) { const w = c.createBiquadFilter(); w.type = 'lowpass'; w.frequency.value = cut; o.connect(w); n = w; } n.connect(g); g.connect(dry); if (wet) g.connect(wet); o.start(at); o.stop(at + len * 1.6 + .2);
  }
  thud(at, v) { const c = this.c, s = c.createBufferSource(), w = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; w.type = 'bandpass'; w.frequency.value = 210; w.Q.value = 1.1; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .012); g.gain.setTargetAtTime(0, at + .02, .035); s.connect(w).connect(g).connect(this.nat); s.start(at, Math.random() * 4, .3); }
  plan() {
    const c = this.c, now = c.currentTime, till = now + 2.6, R = Math.random, F = n => 220 * 2 ** (n / 12); if (this.at < now) this.at = now + .1; if (this.wheel < now) this.wheel = now + .1;
    // четыре мягких аккорда по 16 долей, поверх редкие ноты
    const CH = [[-4, 3, 8, 15], [-7, 0, 5, 12], [-11, 1, 5, 8], [-9, -2, 5, 10]], SC = [8, 10, 12, 15, 17, 20, 22, 24], st = .56;
    while (this.at < till) {
      const b = this.beat % 64, ch = CH[b >> 4]; if (b % 16 === 0) for (const n of ch) for (const d of [-.05, .05]) this.tone(F(n + d), this.at, { len: 13, v: .02, att: 3.2, type: 'triangle', cut: 900 }); if (b % 8 === 0) this.tone(F(ch[0] - 12), this.at, { len: 5, v: .055, att: .08 });
      if (R() < (b % 4 === 0 ? .62 : b % 2 ? .1 : .3)) { this.deg = clamp((this.deg ?? 3) + Math.round(R() * 4 - 2), 0, 7); const f = F(SC[this.deg]), at = this.at + R() * .03, v = .035 + R() * .03; this.tone(f, at, { len: 3.4, v }); this.tone(f * 2, at, { len: 1.4, v: v * .22 }); }
      this.at += st; this.beat++;
    }
    while (this.wheel < till) { this.thud(this.wheel, .42); this.thud(this.wheel + .19, .3); this.wheel += 1.12; }
    const E = this.env, nat = { dry: this.nat, wet: this.nwet };
    while (this.chirp < till) { const v = (E.crickets || 0) * .011; if (v > .001) for (let k = 0; k < 3; k++) this.tone(4300 + R() * 120, this.chirp + k * .06, { len: .05, v, ...nat }); this.chirp += .7 + R() * .9; }
    while (this.bird < till) { const v = (E.birds || 0) * .022, f = 2100 + R() * 1500; if (v > .002) for (let k = 0, n = 2 + R() * 4; k < n; k++) this.tone(f * (1 + R() * .25), this.bird + k * .13, { len: .1, v, to: f * (.85 + R() * .4), ...nat }); this.bird += 1.6 + R() * 4; }
    while (this.hoot < till) { const v = (E.owls || 0) * .035; if (v > .004) { this.tone(392, this.hoot, { len: .35, v, att: .08, ...nat }); this.tone(370, this.hoot + .6, { len: .9, v, att: .1, ...nat }); } this.hoot += 13 + R() * 16; }
    for (const [k, v] of Object.entries({ waves: E.waves || 0, wind: E.wind || 0, rain: (E.rain || 0) * .5, leaves: (E.leaves || 0) * .45 })) this.beds[k].gain.setTargetAtTime(v, now, 1.6);
  }
  set(k, on) { this.on[k] = on; if (!this.c) return; const n = this.c.currentTime, [a, b, w] = k === 'music' ? [this.music, this.mwet, .9] : [this.nat, this.nwet, .5]; a.gain.setTargetAtTime(+on, n, .4); b.gain.setTargetAtTime(on * w, n, .4); }
  hold(p) { if (this.c) p ? this.c.suspend() : this.c.resume(); }
  // Отклики на касания
  fx(k) {
    if (!this.c) return; const n = this.c.currentTime + .02, q = { dry: this.nat, wet: this.nwet };
    if (k === 'whistle') for (const [f, v] of [[466, .045], [554, .04], [698, .03]]) { this.tone(f, n, { len: .7, v, att: .08, type: 'triangle', cut: 1500, ...q }); this.tone(f, n + .75, { len: 1.8, v, att: .1, to: f * .97, type: 'triangle', cut: 1500, ...q }); }
    if (k === 'star') { const f = 880 * 2 ** ([0, 3, 5, 7, 10, 12][Math.random() * 6 | 0] / 12); this.tone(f, n, { len: 2.6, v: .04, ...q }); this.tone(f * 1.5, n + .1, { len: 2, v: .018, ...q }); }
    if (k === 'drop') this.tone(520, n, { len: .16, v: .07, to: 1150, ...q }); if (k === 'purr') for (let i = 0; i < 16; i++) this.tone(58, n + i * .05, { len: .06, v: .1, type: 'triangle', cut: 300, ...q }); if (k === 'cat') this.tone(620, n, { len: .4, v: .035, att: .07, to: 440, type: 'triangle', cut: 1800, ...q }); if (k === 'soft') this.tone(330, n, { len: .4, v: .05, to: 262, att: .03, ...q }); if (k === 'bell') for (const d of [0, .16]) this.tone(1760, n + d, { len: .7, v: .022, ...q });
  }
}
