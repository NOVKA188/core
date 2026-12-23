'use strict';
/* Every sound is synthesised, so there are no audio files to load. */
const SFX = {
  ctx: null, on: true, music: true, mode: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      const c = this.ctx = new A(); this.comp = c.createDynamicsCompressor(); this.comp.connect(c.destination);
      this.sg = c.createGain(); this.sg.gain.value = .42; this.sg.connect(this.comp); this.mg = c.createGain(); this.mg.gain.value = this.music ? .2 : 0; this.mg.connect(this.comp);
      const n = this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setInterval(() => this.tick(), 40);
    } catch (e) { this.ctx = null; }
  },
  tone(w, f0, f1, ms, v = .3, at = 0, out) { const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = w; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + ms / 1000); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + ms / 1000); o.connect(g); g.connect(out || this.sg); o.start(t); o.stop(t + ms / 1000 + .02); },
  noise(type, f, ms, v = .3, at = 0, out) { const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + ms / 1000); s.connect(q); q.connect(g); g.connect(out || this.sg); s.start(t, Math.random() * .5, ms / 1000 + .05); },
  play(n, a = 0) {
    if (!this.on || !this.ctx) return; const T = (...x) => this.tone(...x), N = (...x) => this.noise(...x);
    ({
      ui: () => T('square', 880, 880, 25, .08), draw: () => { T('square', 660 + a * 60, 760 + a * 60, 25, .06); N('highpass', 4000, 30, .08); }, card: () => { T('triangle', 300, 900, 90, .3); N('highpass', 3000, 50, .15); },
      bad: () => { T('square', 160, 110, 60, .15); T('square', 160, 110, 60, .15, .08); }, tick: () => T('square', 900 + Math.random() * 500, 900, 18, .07), settle: () => T('triangle', 520 * Math.pow(1.122, a), 390 * Math.pow(1.122, a), 60, .35),
      shatter: () => { N('highpass', 3200, 130, .32); T('square', 1500, 210, 110, .12); T('triangle', 760, 120, 150, .2, .03); },
      clang: () => { T('square', 1240, 1200, 180, .13); T('square', 1870, 1800, 180, .1); N('highpass', 4000, 40, .3); }, win: () => [523, 659, 784, 1047].forEach((f, i) => T('square', f, f, 70, .14, i * .045)), lose: () => T('sawtooth', 330, 82, 260, .2), tie: () => { T('square', 440, 440, 60, .12); T('square', 440, 330, 90, .12, .07); },
      crit: () => [784, 1047, 1319, 1568].forEach((f, i) => T('square', f, f, 90, .15, i * .05)), hit: () => { T('sine', 170, 45, 150, .7); N('lowpass', 1800, 90, .5); }, block: () => { T('triangle', 700, 500, 160, .3); T('sine', 1050, 1050, 160, .15); }, heal: () => [660, 880, 1100].forEach((f, i) => T('sine', f, f, 110, .2, i * .06)),
      enc: () => { T('sawtooth', 109, 440, 380, .18); T('sawtooth', 111, 446, 380, .18); T('sine', 55, 40, 300, .6, .38); }, loot: () => [660, 880, 1320].forEach((f, i) => T('triangle', f, f, 80, .28, i * .06)), coin: () => { T('square', 988, 988, 50, .1); T('square', 1319, 1319, 120, .1, .05); },
      dash: () => N('bandpass', 1200, 120, .3), shoot: () => { T('square', 720, 180, 90, .13); N('highpass', 2500, 40, .15); }, scatter: () => { N('lowpass', 1500, 170, .5); T('square', 300, 80, 110, .16); }, smg: () => { T('square', 880, 300, 45, .08); N('highpass', 3000, 22, .09); }, rail: () => { T('sawtooth', 1600, 120, 240, .13); T('sine', 90, 50, 160, .4); }, thump: () => { T('sine', 210, 70, 150, .5); N('lowpass', 600, 90, .3); }, foeshot: () => T('square', 380, 210, 80, .07), zap: () => { N('highpass', 2600, 240, .13); T('sawtooth', 120, 96, 240, .08); }, stagger: () => { T('square', 220, 880, 120, .15); T('triangle', 880, 440, 220, .25, .1); N('lowpass', 900, 140, .4); }, crate: () => { N('lowpass', 900, 120, .5); T('triangle', 220, 90, 80, .3); }, boom: () => { N('lowpass', 500, 420, .8); T('sine', 120, 35, 380, .7); }, gate: () => { T('sawtooth', 90, 180, 160, .15); N('bandpass', 700, 140, .25); }, alert: () => { T('square', 700, 700, 50, .14); T('square', 1000, 1000, 90, .14, .06); },
      status: () => T('square', 300, 520, 80, .1), buff: () => { T('sawtooth', 200, 420, 180, .12); T('square', 420, 640, 120, .07, .08); }, die: () => { T('square', 400, 60, 300, .16); N('lowpass', 1400, 250, .4); }, boss: () => { T('sawtooth', 55, 52, 900, .3); T('sawtooth', 82, 78, 900, .2, .1); }, d20: () => T('square', 600 + Math.random() * 600, 700, 22, .08),
    }[n] || (() => {}))();
  },
  setMode(m) { if (this.mode !== m) { this.mode = m; this.step = 0; this.next = 0; } },
  setMusic(b) { this.music = b; if (this.mg) this.mg.gain.value = b ? .2 : 0; },
  tick() {
    if (!this.ctx || !this.mode || !this.music || this.ctx.state !== 'running') return; const c = this.ctx, bat = this.mode === 'battle' || this.mode === 'boss', bpm = this.mode === 'boss' ? 126 : bat ? 112 : 72, st = 60 / bpm / 4;
    if (!this.next || this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .14) { this.seq(this.step++, this.next - c.currentTime, bat, st); this.next += st; }
  },
  seq(n, at, bat, st) {
    const M = m => 440 * Math.pow(2, (m - 69) / 12), bar = Math.floor(n / 16), s = n % 16, o = this.mg, boss = this.mode === 'boss';
    const ch = (boss ? [[38, 62, 65, 69], [34, 58, 62, 65], [36, 60, 63, 67], [33, 57, 61, 64]] : bat ? [[33, 57, 60, 64], [34, 58, 62, 65], [29, 53, 56, 60], [28, 56, 59, 64]] : [[33, 52, 57, 60], [33, 52, 57, 60], [34, 53, 58, 62], [32, 51, 56, 59]])[bar % 4];
    const bass = (m, l) => this.tone('sawtooth', M(m), M(m), l, .2, at, o);
    if (bat) { bass(ch[0] + ([0, 0, 12, 0][s % 4]), st * 900); if (s % 4 === 0) this.tone('sine', 150, 45, 120, .8, at, o); if (s % 8 === 4) this.noise('bandpass', 1800, 150, .5, at, o); if (s % 4 === 2) this.noise('highpass', 7000, 40, .2, at, o); if (bar % 8 >= 4 && [0, 3, 6, 10, 12, 14].includes(s)) { const mel = [2, 3, 1, 3, 2, 1][[0, 3, 6, 10, 12, 14].indexOf(s)]; this.tone('square', M(ch[mel] + 12), M(ch[mel] + 12), st * 1700, .09, at, o); } }
    else { // out on the floor: a low drone, a slow heartbeat, metal dripping somewhere far off
      if (s === 0) { this.tone('sawtooth', M(ch[0] - 12), M(ch[0] - 12), st * 16500, .13, at, o); this.tone('sawtooth', M(ch[0]) * 1.006, M(ch[0]) * .994, st * 16500, .08, at, o); } if (s === 0 || s === 3) this.tone('sine', 92, 36, 230, s ? .38 : .7, at, o); if (s === 8) this.noise('bandpass', 420, 420, .22, at, o); if (hash2(n, 7) > .86) this.noise('bandpass', 2600 + hash2(n, 9) * 3000, 60, .1, at, o); if (bar % 4 === 3 && s === 6) this.tone('triangle', M(ch[3] + 24), M(ch[3] + 23), st * 9000, .05, at, o); if (bar % 8 >= 4 && s % 8 === 2) this.tone('square', M(ch[1 + (n >> 3) % 3] + 12), M(ch[1 + (n >> 3) % 3] + 12), st * 2600, .022, at, o); }
    if (s === 0) for (let i = 1; i < 4; i++) { this.tone('sawtooth', M(ch[i]) * 1.003, M(ch[i]) * 1.003, st * 15000, .035, at, o); this.tone('triangle', M(ch[i]) * .997, M(ch[i]) * .997, st * 15000, .06, at, o); }
  },
};
