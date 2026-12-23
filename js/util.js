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
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* stable per-tile noise */
const hash2 = (x, y) => { let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
