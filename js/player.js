// Плеер: один буфер бита, музыкальное время, зацикливание, щелчок по сетке.
let ctx = null, src = null, t0 = 0, clicked = 0, onEnd = null;
export const player = {
  buffer: null, playing: false, at: 0, loop: null, click: null,
  get ctx() { return ctx ||= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); },
  set onEnd(f) { onEnd = f; },
  /** Сколько секунд бита слушатель уже услышал. */
  time() { return this.playing ? Math.max(this.at, ctx.currentTime - t0 - (ctx.outputLatency || ctx.baseLatency || 0)) : this.at; },
  play(from = this.at) {
    this.halt(); if (!this.buffer) return;
    this.ctx.resume();
    if (!this.loop && from >= this.buffer.duration - .05) from = 0;
    src = ctx.createBufferSource(); src.buffer = this.buffer;
    let off = Math.max(0, from);
    if (this.loop) { const { start, end } = this.loop; src.loop = true; src.loopStart = start; src.loopEnd = end; if (off >= end) off = start + (off - start) % (end - start); }
    src.connect(ctx.destination);
    const me = src; src.onended = () => { if (src === me && this.playing) { this.playing = false; this.at = 0; onEnd?.(); } };
    const when = ctx.currentTime + .06; src.start(when, off);
    t0 = when - Math.max(0, from); this.at = Math.max(0, from); this.playing = true; clicked = this.at - .001;
  },
  halt() { if (src) { src.onended = null; try { src.stop(); } catch { /* уже остановлен */ } src.disconnect(); src = null; } this.playing = false; },
  pause() { this.at = this.time(); this.halt(); },
  tick() { // щелчки ставим заранее, чтобы не зависеть от кадров
    if (!this.playing || !this.click) return;
    const { offset, beat } = this.click, now = ctx.currentTime - t0;
    let k = Math.ceil((Math.max(clicked, now) - offset) / beat + 1e-6);
    for (let t = offset + k * beat; t < now + .25; t = offset + ++k * beat) {
      const o = ctx.createOscillator(), g = ctx.createGain(), w = t + t0;
      o.frequency.value = ((k % 4) + 4) % 4 ? 1100 : 1900; g.gain.setValueAtTime(.5, w); g.gain.exponentialRampToValueAtTime(.001, w + .05);
      o.connect(g).connect(ctx.destination); o.start(w); o.stop(w + .06); clicked = t;
    }
  },
};
