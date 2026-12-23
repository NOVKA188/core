'use strict';
/* Seeded random numbers, dice expressions and exact odds. */
class RNG {
  constructor(seed) { this.s = seed >>> 0 || 1; }
  next() { this.s = (this.s + 0x6D2B79F5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
  pick(a) { return a[Math.floor(this.next() * a.length)]; }
  chance(p) { return this.next() < p; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  weighted(o) { let t = 0; for (const k in o) t += o[k]; let r = this.next() * t; for (const k in o) if ((r -= o[k]) < 0) return k; return Object.keys(o)[0]; }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* '2d4+1' -> {n:2, s:4, k:1}; '11' -> {n:0, s:6, k:11} */
const _dc = {};
function D(x) {
  if (x == null || x === '') return null;
  if (typeof x === 'object') return x;
  if (_dc[x]) return _dc[x];
  const m = /^(?:(\d+)d(\d+))?([+-]?\d+)?$/.exec(x); if (!m) throw new Error('Bad dice ' + x);
  return _dc[x] = { n: +(m[1] || 0), s: +(m[2] || 6), k: +(m[3] || 0) };
}
function dStr(d, extra = 0) { d = D(d); if (!d) return ''; const k = d.k + extra, a = d.n ? d.n + 'd' + d.s : ''; return a + (k || !a ? (k > 0 && a ? '+' : '') + k : ''); }
const dMin = (d, x = 0) => { d = D(d); return Math.max(0, d.n + d.k + x); };
const dMax = (d, x = 0) => { d = D(d); return Math.max(0, d.n * d.s + d.k + x); };
const dAvg = (d, x = 0) => { d = D(d); return d.n * (d.s + 1) / 2 + d.k + x; };
const LADDER = [2, 3, 4, 6, 8, 10, 12, 20];
const sizeDown = s => { const i = LADDER.indexOf(s); return i > 2 ? LADDER[i - 1] : Math.min(s, 4); };

/* o: {mod, down, adv, re1, low} */
function rollDice(rng, d, o = {}) {
  d = D(d); const s = o.down ? sizeDown(d.s) : d.s, mod = d.k + (o.mod || 0);
  const once = () => { const v = []; for (let i = 0; i < d.n; i++) { let r = rng.int(1, s); if (o.re1 && r === 1) r = rng.int(1, s); if (o.low && r < o.low) r = Math.min(o.low, s); v.push(r); } return v; };
  const sum = a => a.reduce((x, y) => x + y, 0);
  let v = once(), alt = null;
  if (o.adv) { alt = once(); if (sum(alt) > sum(v)) [v, alt] = [alt, v]; }
  return { v, alt, s, mod, total: Math.max(0, sum(v) + mod), max: d.n > 0 && v.every(x => x >= s - (o.critBand || 0)) };
}
/* exact distribution as Map total -> probability */
function distOf(d, o = {}) {
  d = D(d); const s = o.down ? sizeDown(d.s) : d.s, mod = d.k + (o.mod || 0);
  let one = Array(s + 1).fill(0); for (let i = 1; i <= s; i++) one[i] = 1 / s;
  if (o.re1) { const p = one[1]; one[1] = 0; for (let i = 1; i <= s; i++) one[i] += p / s; }
  if (o.low) { const lo = Math.min(o.low, s); for (let i = 1; i < lo; i++) { one[lo] += one[i]; one[i] = 0; } }
  let cur = [1];
  for (let k = 0; k < d.n; k++) { const nx = Array(cur.length + s).fill(0); cur.forEach((p, i) => { if (p) for (let j = 1; j <= s; j++) nx[i + j] += p * one[j]; }); cur = nx; }
  if (o.adv) { let c = 0; cur = cur.map(p => { const a = c; c += p; return c * c - a * a; }); }
  const m = new Map(); cur.forEach((p, i) => { if (p > 0) { const t = Math.max(0, i + mod); m.set(t, (m.get(t) || 0) + p); } });
  return m;
}
function clashOdds(a, b, inverted) {
  let win = 0, tie = 0, lose = 0;
  for (const [x, p] of a) for (const [y, q] of b) { if (x === y) tie += p * q; else if ((x > y) !== !!inverted) win += p * q; else lose += p * q; }
  return { win, tie, lose };
}
/* ----- full clashes -----
   One side: {d, mod, aim, cor, re1, low (last die), floor (every die), band}. n = its dice still whole, r = rolls already made this clash.
   Each roll the loser's rightmost die breaks; ties break nothing. The clash ends when one side has no dice. */
const lives = d => Math.max(1, D(d).n);
/* the dice a side throws with n left. Both the real rolls and the shown odds use this, so a buff for broken dice belongs here: lives(d) - n have broken so far */
const sideDice = (c, n) => { const d = D(c.d); return { n: d.n ? n : 0, s: d.s, k: d.k }; };
const sideOpt = (c, n, r) => ({ mod: c.mod || 0, adv: (c.aim || 0) > r, down: (c.cor || 0) > r, re1: c.re1, low: Math.max(c.floor || 0, n === 1 ? c.low || 0 : 0), critBand: n === 1 ? c.band || 0 : 0 });
const _ro = new Map();
function rollOdds(a, na, b, nb, r, inv) {
  const x = sideDice(a, na), y = sideDice(b, nb), o = sideOpt(a, na, r), q = sideOpt(b, nb, r), k = [x.n, x.s, x.k + o.mod, +o.adv, +o.down, +!!o.re1, o.low, y.n, y.s, y.k + q.mod, +q.adv, +q.down, q.low, +!!inv].join();
  let v = _ro.get(k); if (!v) { if (_ro.size > 20000) _ro.clear(); _ro.set(k, v = clashOdds(distOf(x, o), distOf(y, q), inv)); } return v;
}
/* exact result of a whole clash. o: {na, nb, inv, tie (1: ties break the enemy's die, -1: yours), r}
   -> {win, lose, keep, hurt}: keep[i] / hurt[i] = chance to win / lose with i of the winner's dice left */
function clashWar(a, b, o) {
  const R = Math.max(a.aim || 0, a.cor || 0, b.aim || 0, b.cor || 0), memo = {}, NA = o.na, NB = o.nb;
  const f = (na, nb, r) => {
    r = Math.min(r, R); const k = na * 10000 + nb * 100 + r; if (memo[k]) return memo[k];
    let { win, tie, lose } = rollOdds(a, na, b, nb, r, o.inv); if (o.tie > 0) { win += tie; tie = 0; } else if (o.tie < 0) { lose += tie; tie = 0; } const out = { keep: Array(NA + 1).fill(0), hurt: Array(NB + 1).fill(0) };
    const add = (q, p) => { q.keep.forEach((v, i) => out.keep[i] += v * p); q.hurt.forEach((v, i) => out.hurt[i] += v * p); };
    if (tie > 1 - 1e-9) { out.hurt[nb] = 1; return memo[k] = out; } const z = r >= R ? 1 / (1 - tie) : 1;
    if (nb === 1) out.keep[na] += win * z; else add(f(na, nb - 1, r + 1), win * z); if (na === 1) out.hurt[nb] += lose * z; else add(f(na - 1, nb, r + 1), lose * z); if (z === 1 && tie) add(f(na, nb, r + 1), tie); return memo[k] = out;
  };
  const q = f(NA, NB, o.r || 0), sum = v => v.reduce((x, y) => x + y, 0); return { win: sum(q.keep), lose: sum(q.hurt), keep: q.keep, hurt: q.hurt };
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* stable per-tile noise */
const hash2 = (x, y) => { let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
