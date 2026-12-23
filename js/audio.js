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
      cut: () => { N('highpass', 5200, 90, .34); N('bandpass', 1700, 130, .3, .012); T('sine', 190, 60, 110, .4); }, punch: () => { T('sine', 210, 48, 130, .85); N('lowpass', 2300, 60, .6); T('square', 130, 60, 50, .16); }, heavy: () => { T('sine', 92, 28, 340, .95); N('lowpass', 520, 230, .7); }, slash: () => { N('bandpass', 5200, 70, .3); N('bandpass', 2500, 110, .28, .03); T('sawtooth', 1900, 520, 90, .04); }, slash2: () => { N('bandpass', 6400, 90, .4); N('bandpass', 2100, 210, .42, .04); T('sawtooth', 2600, 300, 190, .06); T('triangle', 3100, 2900, 260, .06, .03); },
      swing: () => { N('bandpass', 4200, 60, .16); N('bandpass', 2000, 90, .16, .02); }, jab: () => { N('bandpass', 800, 70, .26); T('sine', 220, 90, 70, .22); },
      sheath: () => { N('bandpass', 3400, 230, .16); T('triangle', 1700, 2500, 220, .06); }, unsheath: () => { N('highpass', 5200, 160, .2); T('triangle', 2300, 3500, 200, .12); T('sine', 4100, 4000, 420, .07, .05); }, click: () => { T('square', 1900, 900, 26, .16); T('triangle', 420, 200, 60, .34, .012); }, whoosh: () => N('bandpass', 900, 120, .3), thud: () => { T('sine', 120, 45, 110, .5); N('lowpass', 700, 70, .3); },
      glitch: () => { for (let i = 0; i < 6; i++) T('square', 200 + Math.random() * 2400, 150 + Math.random() * 900, 24, .08, i * .022); N('highpass', 3500, 90, .12); }, gunshot: () => { N('lowpass', 3200, 130, .62); N('highpass', 3000, 40, .4); T('sine', 180, 50, 110, .55); }, bigshot: () => { N('lowpass', 2100, 340, .8); N('highpass', 2600, 60, .5); T('sine', 130, 30, 300, .9); T('square', 90, 40, 140, .2); },
      nail: () => { N('highpass', 2400, 36, .26); T('square', 520, 180, 36, .12); }, needle: () => T('triangle', 1500 + a * 90, 2300 + a * 90, 50, .14), whip: () => { N('highpass', 4200, 150, .16); N('highpass', 2000, 46, .55, .09); T('square', 1900, 280, 40, .14, .09); }, buzz: () => { T('sawtooth', 150, 190, 360, .07); T('sawtooth', 156, 199, 360, .07); }, charge: () => { T('sawtooth', 120, 900, 260, .08); T('sine', 240, 1800, 260, .14); }, scope: () => { T('sine', 1200, 1200, 40, .14); T('sine', 1600, 1600, 40, .14, .13); T('sine', 2000, 2000, 60, .14, .26); },
      piston: () => { N('bandpass', 700, 160, .4); T('square', 80, 160, 130, .13); }, steam: () => N('highpass', 3600, 340, .13), petal: () => [1319, 1568, 1976].forEach((f, i) => T('sine', f, f * 1.01, 260, .06, i * .05)), power: () => { T('sawtooth', 160, 640, 240, .1); T('sine', 320, 1280, 260, .14); }, flame: () => { N('lowpass', 900, 380, .42); N('bandpass', 2000, 260, .14); }, shield: () => { T('triangle', 260, 520, 170, .3); T('sine', 780, 1040, 210, .15, .03); N('lowpass', 900, 80, .3); },
      bell: () => { [660, 1333, 1987, 2650].forEach((f, i) => T('sine', f, f * .996, 900 - i * 170, .2 / (i + 1))); N('highpass', 4000, 26, .2); }, chain: () => { for (let i = 0; i < 6; i++) { T('square', 900 + (i % 3) * 260, 700, 28, .08, i * .028); N('highpass', 5000, 20, .1, i * .028); } }, stretch: () => T('sawtooth', 90, 180, 240, .12), note: () => { const f = 196 * Math.pow(1.122, a); T('triangle', f, f, 200, .2); T('sine', f * 1.5, f * 1.5, 200, .1); }, train: () => { N('lowpass', 420, 720, .9); T('sawtooth', 233, 196, 560, .16); T('sawtooth', 294, 247, 560, .14); }, ping: () => { T('sine', 1760, 1740, 240, .16); T('sine', 2640, 2600, 130, .08, .02); }, drip: () => T('sine', 700 + a * 60, 1300 + a * 60, 70, .2),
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
  /* what each district adds: anvils, a lounge ride, festival plucks, a heart monitor, glass bells */
  local(z, n, bar, s, at, bat, st, M, ch, o) {
    const v = bat ? .6 : 1; if (z === 2 && (s === 4 || s === 12 && bar % 2)) { this.tone('square', 1180, 1140, 90, .035 * v, at, o); this.noise('bandpass', 2300, 110, .16 * v, at, o); }
    if (z === 3 && !bat && (s % 4 === 0 || s % 8 === 7)) this.noise('highpass', 8200, 55, s % 8 === 4 ? .1 : .05, at, o); if (z === 3 && !bat && s % 8 === 0) this.tone('triangle', M(ch[0] + [0, 7, 3, 5][(n >> 3) % 4]), M(ch[0] + [0, 7, 3, 5][(n >> 3) % 4]), st * 3200, .16, at, o);
    if (z === 4 && s % 2 === 0 && hash2(n >> 1, 5) > (bat ? .72 : .5)) { const m = 69 + [0, 3, 5, 7, 10, 12][Math.floor(hash2(n >> 1, 8) * 6)]; this.tone('triangle', M(m), M(m) * .996, 260, .085 * v, at, o); this.tone('square', M(m + 12), M(m + 12), 40, .018 * v, at, o); }
    if (z === 5 && !bat && s === 8) this.tone('sine', 988, 988, 110, .05, at, o); if (z === 5 && s === 0 && bar % 2) this.noise('highpass', 5200, 700, .035, at, o);
    if (z === 6 && (bat ? s === 14 && bar % 2 : s % 8 === 4 && hash2(n, 3) > .35)) { const m = ch[1 + n % 3] + 24; this.tone('sine', M(m), M(m), 1500, .07 * v, at, o); this.tone('sine', M(m) * 2.76, M(m) * 2.76, 420, .018 * v, at, o); }
  },
  seq(n, at, bat, st) {
    const z = this.zone || 1, M = m => 440 * Math.pow(2, (m + [0, 0, -2, 1, 3, -4, 5][z] - 69) / 12), bar = Math.floor(n / 16), s = n % 16, o = this.mg, boss = this.mode === 'boss';
    const ch = (boss ? [[38, 62, 65, 69], [34, 58, 62, 65], [36, 60, 63, 67], [33, 57, 61, 64]] : bat ? [[33, 57, 60, 64], [34, 58, 62, 65], [29, 53, 56, 60], [28, 56, 59, 64]] : [[33, 52, 57, 60], [33, 52, 57, 60], [34, 53, 58, 62], [32, 51, 56, 59]])[bar % 4];
    const bass = (m, l) => this.tone('sawtooth', M(m), M(m), l, .2, at, o);
    if (bat) { bass(ch[0] + ([0, 0, 12, 0][s % 4]), st * 900); if (s % 4 === 0) this.tone('sine', 150, 45, 120, .8, at, o); if (s % 8 === 4) this.noise('bandpass', 1800, 150, .5, at, o); if (s % 4 === 2) this.noise('highpass', 7000, 40, .2, at, o); if (bar % 8 >= 4 && [0, 3, 6, 10, 12, 14].includes(s)) { const mel = [2, 3, 1, 3, 2, 1][[0, 3, 6, 10, 12, 14].indexOf(s)]; this.tone('square', M(ch[mel] + 12), M(ch[mel] + 12), st * 1700, .09, at, o); } }
    else { // out on the floor: a low drone, a slow heartbeat, metal dripping somewhere far off
      if (s === 0) { this.tone('sawtooth', M(ch[0] - 12), M(ch[0] - 12), st * 16500, .13, at, o); this.tone('sawtooth', M(ch[0]) * 1.006, M(ch[0]) * .994, st * 16500, .08, at, o); } if (s === 0 || s === 3) this.tone('sine', 92, 36, 230, s ? .38 : .7, at, o); if (s === 8) this.noise('bandpass', 420, 420, .22, at, o); if (hash2(n, 7) > .86) this.noise('bandpass', 2600 + hash2(n, 9) * 3000, 60, .1, at, o); if (bar % 4 === 3 && s === 6) this.tone('triangle', M(ch[3] + 24), M(ch[3] + 23), st * 9000, .05, at, o); if (bar % 8 >= 4 && s % 8 === 2) this.tone('square', M(ch[1 + (n >> 3) % 3] + 12), M(ch[1 + (n >> 3) % 3] + 12), st * 2600, .022, at, o); }
    this.local(z, n, bar, s, at, bat, st, M, ch, o);
    if (s === 0) for (let i = 1; i < 4; i++) { this.tone('sawtooth', M(ch[i]) * 1.003, M(ch[i]) * 1.003, st * 15000, .035, at, o); this.tone('triangle', M(ch[i]) * .997, M(ch[i]) * .997, st * 15000, .06, at, o); }
  },
};
