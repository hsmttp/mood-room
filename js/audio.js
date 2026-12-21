// All sounds are synthesised, so there are no audio files to ship.
const Sound = {
  ctx: null, loop: null,
  unlock() {
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { console.warn('no audio', e); }
  },
  ready() { return !!this.ctx && this.ctx.state === 'running'; },
  tone(f, at, len, type = 'square', v = 0.2) {
    if (!this.ctx || !S.set.vol) return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v * S.set.vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + len + 0.02);
  },
  tunes: {
    bells: s => { for (let i = 0; i < 12; i++) s.tone(i % 2 ? 1568 : 1318, i * 0.07, 0.07, 'square', 0.35); },
    chirp: s => { [880, 1175, 1568].forEach((f, i) => { s.tone(f, i * 0.11, 0.12, 'triangle', 0.6); s.tone(f, 0.5 + i * 0.11, 0.12, 'triangle', 0.6); }); },
    musicbox: s => { [1047, 1319, 1568, 2093, 1568, 1319].forEach((f, i) => s.tone(f, i * 0.16, 0.45, 'sine', 0.6)); },
    beep: s => { [0, 0.18, 0.36].forEach(t => s.tone(988, t, 0.1, 'square', 0.35)); },
  },
  play(name) { (this.tunes[name] || this.tunes.beep)(this); },
  ring(name, times) {               // times = Infinity rings until dismissed (2 min cap)
    this.stop(); this.unlock();
    let n = 0; const go = () => { this.play(name); if (++n >= Math.min(times, 80)) this.stop(); };
    this.loop = setInterval(go, 1500); go();
  },
  stop() { clearInterval(this.loop); this.loop = null; },
  meow() {                          // a sawtooth "voice" through two moving mouth-shaped filters
    if (!this.ctx || !S.set.vol) return;
    const c = this.ctx, t = c.currentTime, k = 0.9 + Math.random() * 0.25, L = 0.5 + Math.random() * 0.25, o = c.createOscillator(), out = c.createGain();
    const curve = (p, a) => { p.setValueAtTime(a[0], t); p.linearRampToValueAtTime(a[1], t + L * 0.3); p.linearRampToValueAtTime(a[2], t + L); };
    o.type = 'sawtooth'; curve(o.frequency, [480 * k, 720 * k, 400 * k]);
    for (const [f, g] of [[[500, 1150, 600], 1], [[1900, 2500, 1300], 0.5]]) { const b = c.createBiquadFilter(), v = c.createGain(); b.type = 'bandpass'; b.Q.value = 5; curve(b.frequency, f); v.gain.value = g; o.connect(b).connect(v).connect(out); }
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(1.7 * S.set.vol, t + L * 0.2); out.gain.setValueAtTime(1.7 * S.set.vol, t + L * 0.5); out.gain.exponentialRampToValueAtTime(0.0001, t + L);
    out.connect(c.destination); o.start(t); o.stop(t + L + 0.05);
  },
  purr() {
    if (!this.ctx || !S.set.vol) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), lp = c.createBiquadFilter(), am = c.createGain(), lfo = c.createOscillator(), d = c.createGain(), out = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 72; lp.type = 'lowpass'; lp.frequency.value = 420; am.gain.value = 0.5; lfo.frequency.value = 23; d.gain.value = 0.5; lfo.connect(d).connect(am.gain);
    out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.35 * S.set.vol, t + 0.3); out.gain.setValueAtTime(0.35 * S.set.vol, t + 1.6); out.gain.linearRampToValueAtTime(0.0001, t + 2.2);
    o.connect(lp).connect(am).connect(out).connect(c.destination); for (const n of [o, lfo]) { n.start(t); n.stop(t + 2.3); }
  },
  blip() { this.tone(620, 0, 0.05, 'square', 0.1); },
  thud() { this.tone(140, 0, 0.09, 'triangle', 0.5); },
  yay() { [659, 784, 988, 1319].forEach((f, i) => this.tone(f, i * 0.07, 0.16, 'square', 0.2)); },
};
