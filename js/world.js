'use strict';
/* Exploration: floor generation, tile baking, movement, awareness, shooting. */
const T = 16, CW = 24, CH = 20, GW = 5, GH = 4;
const THEME = {
  1: { fl: '#3e6b73', fl2: '#477882', fl3: '#355d66', line: '#2c4f59', cap: '#2b4557', lip: '#5f8ea0', face: '#1f3342', face2: '#182835', trim: '#e8b04a', neon: '#ff4f9a', neon2: '#38f2d0', void: '#0e1520', deco: ['cart', 'crate', 'plant', 'barrel'] },
  2: { fl: '#8a5a44', fl2: '#96654d', fl3: '#7a4e3b', line: '#633c2f', cap: '#573541', lip: '#a06a62', face: '#3c232c', face2: '#2f1a22', trim: '#f2c14e', neon: '#ff6b1a', neon2: '#6be4ff', void: '#160d13', deco: ['rack', 'crate', 'barrel', 'rack'] },
  3: { fl: '#cfc9e2', fl2: '#dcd7ec', fl3: '#bdb5d6', line: '#a79dc6', cap: '#7a70a8', lip: '#d9a93f', face: '#564b86', face2: '#463b73', trim: '#d9a93f', neon: '#b14cff', neon2: '#ff3355', void: '#1c1732', deco: ['table', 'plant', 'crate', 'plant'] },
};
const ROOM_ICON = { start: '', fight: '', elite: 'elite', boss: 'boss', shop: 'shop', event: 'event', chest: 'chest', rest: 'rest', secret: 'secret' };

function planFloor(rng) {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let tries = 0; tries < 500; tries++) {
    const used = {}, key = (x, y) => x + ',' + y, rooms = [];
    const add = (x, y, type, from) => { const r = { i: rooms.length, gx: x, gy: y, type, links: [] }; rooms.push(r); used[key(x, y)] = r; if (from) { r.links.push(from.i); from.links.push(r.i); } return r; };
    const free = r => dirs.map(([a, b]) => [r.gx + a, r.gy + b]).filter(([x, y]) => x >= 0 && y >= 0 && x < GW && y < GH && !used[key(x, y)]);
    let cur = add(rng.int(0, 1), rng.int(0, GH - 1), 'start'), ok = true;
    for (const t of ['easy', 'norm', 'norm', 'elite', 'rest', 'boss']) { const f = free(cur); if (!f.length) { ok = false; break; } const [x, y] = rng.pick(f); cur = add(x, y, t, cur); }
    if (!ok) continue;
    const spine = rooms.slice(1, 5);
    for (const t of ['chest', 'shop', 'event', 'norm', 'event']) { const c = rng.shuffle([...spine, ...rooms.slice(7)].filter(r => r.type !== 'chest' && free(r).length)); if (!c.length) { ok = false; break; } const [x, y] = rng.pick(free(c[0])); add(x, y, t, c[0]); }
    if (!ok) continue;
    const c = rng.shuffle(rooms.filter(r => !['boss', 'secret', 'start'].includes(r.type) && free(r).length)); if (!c.length) continue;
    const [x, y] = rng.pick(free(c[0])); add(x, y, 'secret', c[0]);
    return rooms;
  }
  throw new Error('floor');
}

class World {
  constructor(game) {
    this.g = game; const run = this.run = game.run, rng = this.rng = new RNG(run.seed * 31 + run.floor * 7919);
    this.th = THEME[run.floor]; this.W = GW * CW; this.H = GH * CH; this.t = new Uint8Array(this.W * this.H);
    this.rooms = planFloor(rng); this.ents = []; this.gates = []; this.foes = []; this.bolts = []; this.parts = []; this.time = 0; this.shakeT = 0;
    const saved = run.rooms || (run.rooms = {});
    const sz = { start: [13, 11], easy: [17, 13], norm: [19, 13], elite: [19, 15], boss: [21, 15], shop: [13, 11], event: [11, 9], chest: [9, 9], rest: [11, 9], secret: [7, 7] };
    for (const r of this.rooms) {
      const [w, h] = sz[r.type]; r.w = w; r.h = h; r.cx = r.gx * CW + CW / 2; r.cy = r.gy * CH + CH / 2; r.x = r.cx - (w >> 1); r.y = r.cy - (h >> 1);
      r.fight = ['easy', 'norm', 'elite', 'boss'].includes(r.type); const s = saved[r.i] || {}; r.seen = !!s.seen || r.type === 'start'; r.clear = !!s.clear || !r.fight; r.used = s.used || {};
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.set(r.x + x, r.y + y, 1);
    }
    for (const a of this.rooms) for (const j of a.links) if (j > a.i) this.corridor(a, this.rooms[j]);
    for (const r of this.rooms) this.furnish(r);
    this.walls(); this.bake();
    const at = this.rooms[run.at || 0]; this.p = { x: at.cx * T + 8, y: at.cy * T + 26, vx: 0, vy: 0, left: false, aim: 0, dash: 0, dcd: 0, cd: 0, run: 0, safe: 1, step: 0 };
    if (run.at) { const d = this.freeSpot(at); this.p.x = d.x; this.p.y = d.y; }
    this.cam = { x: this.p.x, y: this.p.y }; this.room = at; this.locked = null; this.near = null;
  }
  set(x, y, v) { this.t[y * this.W + x] = v; }
  tile(x, y) { return x < 0 || y < 0 || x >= this.W || y >= this.H ? 0 : this.t[y * this.W + x]; }
  freeSpot(r) { for (const [dx, dy] of [[0, 2], [0, -2], [2, 2], [-2, 2], [3, 0], [-3, 0], [0, 3], [2, -2]]) { const x = (r.cx + dx) * T + 8, y = (r.cy + dy) * T + 10; if (!this.solid(x, y, 5, 5)) return { x, y }; } return { x: r.cx * T + 8, y: r.cy * T + 10 }; }
  corridor(a, b) {
    const hor = a.gy === b.gy, sec = b.type === 'secret'; if ((hor && a.gx > b.gx) || (!hor && a.gy > b.gy)) [a, b] = [b, a];
    const secR = sec ? (a.type === 'secret' ? a : b) : null;
    const gate = (r, x, y, w, h) => { const g = { room: r, x: x * T, y: y * T, w: w * T, h: h * T, hor, crack: false }; this.gates.push(g); return g; };
    if (hor) { const x0 = a.x + a.w, x1 = b.x; for (let x = x0; x < x1; x++) for (let k = -1; k <= 1; k++) this.set(x, a.cy + k, 1); const g1 = gate(a, x0, a.cy - 1, 1, 3), g2 = gate(b, x1 - 1, b.cy - 1, 1, 3); if (sec) { const g = secR === b ? g1 : g2; g.crack = true; g.sec = secR; } }
    else { const y0 = a.y + a.h, y1 = b.y; for (let y = y0; y < y1; y++) for (let k = -1; k <= 1; k++) this.set(a.cx + k, y, 1); const g1 = gate(a, a.cx - 1, y0, 3, 1), g2 = gate(b, b.cx - 1, y1 - 1, 3, 1); if (sec) { const g = secR === b ? g1 : g2; g.crack = true; g.sec = secR; } }
    for (const g of this.gates) if (g.crack && g.sec && g.sec.seen) g.open = true;
  }
  ent(k, x, y, o = {}) { const box = { crate: [7, 7], barrel: [6, 6], chest: [9, 7], goldchest: [10, 7], terminal: [9, 7], eventbox: [10, 7], station: [11, 7], stand: [17, 9], lift: [17, 8], cart: [16, 8], rack: [9, 8], table: [14, 8], plant: [5, 5], mags: [0, 0] }[k] || [8, 6]; const e = { k, x, y, bw: box[0], bh: box[1], ph: this.rng.next() * 4, ...o }; this.ents.push(e); return e; }
  furnish(r) {
    const rng = this.rng, th = this.th, C0 = [r.cx * T + 8, r.cy * T + 8], id = (k, n = 0) => k + n;
    const act = (k, x, y, use, label) => this.ent(k, x, y, { room: r, use, label });
    if (r.type === 'chest') act('goldchest', C0[0], C0[1] + 4, 'implant', 'Open');
    if (r.type === 'secret') act('chest', C0[0], C0[1] + 4, 'secret', 'Open');
    if (r.type === 'event') act(this.rooms.filter(q => q.type === 'event').indexOf(r) ? 'terminal' : 'eventbox', C0[0], C0[1] + 4, this.rooms.filter(q => q.type === 'event').indexOf(r) ? 'terminal' : 'event', 'Use');
    if (r.type === 'rest') act('station', C0[0], C0[1] + 4, 'rest', 'Rest');
    if (r.type === 'shop') { this.ent('mags', C0[0], C0[1] - 14, { room: r }); act('stand', C0[0], C0[1] + 2, 'shop', 'Shop'); this.ent('plant', C0[0] - 60, C0[1] - 40); this.ent('plant', C0[0] + 60, C0[1] - 40); }
    if (r.type === 'boss' && r.clear) act('lift', C0[0], C0[1] - 40, 'lift', 'Go up');
    const inner = (dx, dy, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.set(r.cx + dx + x, r.cy + dy + y, 0); };
    if (r.type === 'norm' || r.type === 'elite') { const m = rng.int(0, 3); if (m === 0) { inner(-6, -4, 2, 2); inner(5, -4, 2, 2); inner(-6, 3, 2, 2); inner(5, 3, 2, 2); } if (m === 1) { inner(-4, -3, 1, 2); inner(4, -3, 1, 2); inner(-4, 2, 1, 2); inner(4, 2, 1, 2); } if (m === 2) { inner(-7, -4, 3, 2); inner(5, 3, 3, 2); } }
    if (r.fight || r.type === 'start') {
      const n = r.type === 'boss' ? 4 : r.type === 'start' ? 3 : rng.int(5, 8); let c = 0;
      for (let q = 0; q < 80 && c < n; q++) {
        const tx = r.x + rng.int(1, r.w - 2), ty = r.y + rng.int(1, r.h - 2); if (Math.abs(tx - r.cx) < 3 || Math.abs(ty - r.cy) < 3) continue; if (this.tile(tx, ty) !== 1 || this.tile(tx + 1, ty) !== 1 || this.tile(tx - 1, ty) !== 1 || this.tile(tx, ty - 1) !== 1 || this.tile(tx, ty + 1) !== 1) continue;
        const x = tx * T + 8, y = ty * T + 13; if (this.ents.some(e => Math.abs(e.x - x) < e.bw + 18 && Math.abs(e.y - y) < e.bh + 18)) continue;
        const k = rng.pick(th.deco), brk = k === 'crate' || k === 'barrel', key = id('d', c++); if (brk && r.used[key]) continue; this.ent(k, x, y, { room: r, brk, key });
        if (k === 'crate' && rng.chance(0.5) && !r.used[key + 'b']) this.ent('crate', x + 17, y + (rng.chance(.5) ? 0 : 3), { room: r, brk: true, key: key + 'b' });
      }
    }
    if (r.fight && !r.clear) {
      const G = GROUPS[this.run.floor], rr = new RNG(this.run.seed + r.i * 991 + this.run.floor * 13); let g;
      if (r.type === 'elite' || r.type === 'boss') g = [rr.pick(G[r.type])]; else if (r.type === 'easy') g = rr.pick(G.easy); else { const list = new RNG(this.run.seed + this.run.floor).shuffle(G.norm.slice()), idx = this.rooms.filter(q => q.type === 'norm').indexOf(r); g = list[idx % list.length]; }
      r.group = g; g.forEach((idn, i) => { let x = C0[0], y = C0[1]; if (g.length > 1 || r.type === 'norm') for (let q = 0; q < 40; q++) { const tx = r.cx + rng.int(-3, 3), ty = r.cy + rng.int(-2, 2); if (this.tile(tx, ty) === 1) { x = tx * T + 8; y = ty * T + 12; if (!this.foes.some(f => f.room === r && Math.hypot(f.x - x, f.y - y) < 30)) break; } } this.foes.push({ id: idn, room: r, x, y, hx: x, hy: y, left: rng.chance(.5), st: 'idle', tm: rng.next() * 2, vx: 0, vy: 0, ph: rng.next() * 4, big: ENEMIES[idn].boss || ENEMIES[idn].elite }); });
    }
  }
  walls() {
    const W = this.W, H = this.H, add = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!this.tile(x, y)) { let near = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (this.tile(x + i, y + j) === 1) near = true; if (near) add.push([x, y]); }
    add.forEach(([x, y]) => this.set(x, y, 2));
    add.forEach(([x, y]) => { if (this.tile(x, y + 1) === 1 && !this.tile(x, y - 1)) this.set(x, y - 1, 2); });
  }
  bake() {
    const cv = this.map = newCanvas(this.W * T, this.H * T), g = cv.getContext('2d'), p = new Pen(g), th = this.th, f = this.run.floor;
    g.fillStyle = th.void; g.fillRect(0, 0, cv.width, cv.height);
    const inRoom = (x, y) => this.rooms.find(r => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h);
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const t = this.tile(x, y), X = x * T, Y = y * T, h = hash2(x, y); if (!t) continue;
      if (t === 1) {
        const r = inRoom(x, y);
        if (f === 1) {
          p.r(X, Y, T, T, h < 0.18 ? th.fl2 : h > 0.86 ? th.fl3 : th.fl).r(X, Y + 15, T, 1, th.line).r(X + 15, Y, 1, T, th.line).r(X, Y, 15, 1, '#54858f');
          if (h > 0.93) { p.b(X + 2, Y + 5, 12, 7, '#2f5661', null, null, 2).r(X + 4, Y + 6, 6, 1, th.neon2).r(X + 7, Y + 9, 4, 1, th.neon); }
          else if (h > 0.9) p.b(X + 3, Y + 3, 10, 10, '#2c4f59', '#477882', null, 2).r(X + 5, Y + 6, 6, 1, '#1f3b44').r(X + 5, Y + 9, 6, 1, '#1f3b44');
          else if (h < 0.04) p.l(X + 1, Y + 3, X + 13, Y + 12, th.line).p(X + 6, Y + 6, th.line);
          else if (h < 0.07) p.r(X + 4, Y + 6, 3, 2, C.n6).r(X + 9, Y + 9, 2, 2, th.trim);
        } else if (f === 2) {
          p.r(X, Y, T, T, (x + y) % 2 ? th.fl : th.fl2).r(X, Y + 15, T, 1, th.line).r(X + 15, Y, 1, T, th.line).r(X, Y, 15, 1, '#a9745a').p(X + 2, Y + 2, th.line).p(X + 12, Y + 2, th.line).p(X + 2, Y + 12, th.line).p(X + 12, Y + 12, th.line);
          if (h > 0.92) { p.r(X + 2, Y + 3, 12, 10, th.face2); for (let i = 0; i < 4; i++) p.r(X + 3, Y + 4 + i * 2, 10, 1, i % 2 ? th.neon : '#8a2f14'); }
          else if (h < 0.05) p.r(X + 3, Y + 5, 8, 1, th.fl3).r(X + 5, Y + 8, 7, 1, th.fl3);
        } else {
          p.r(X, Y, T, T, (x + y) % 2 ? th.fl : th.fl2).r(X, Y + 15, T, 1, th.fl3).r(X + 15, Y, 1, T, th.fl3);
          if (h < 0.25) p.l(X + 2, Y + 12, X + 9, Y + 4, th.fl3).p(X + 10, Y + 4, th.fl3).p(X + 11, Y + 3, th.fl3);
          if (r && (x === r.x || x === r.x + r.w - 1 || y === r.y || y === r.y + r.h - 1)) p.r(X + 5, Y + 5, 6, 6, th.fl3).r(X + 6, Y + 6, 4, 4, th.trim);
        }
        if (r && f === 3 && r.fight && Math.abs(y - r.cy) <= 1) { p.r(X, Y, T, T, '#7a2350').r(X, Y + (Math.abs(y - r.cy) ? (y < r.cy ? 0 : 14) : 7), T, Math.abs(y - r.cy) ? 2 : 1, Math.abs(y - r.cy) ? th.trim : '#8f2f62'); }
        if (this.tile(x, y - 1) === 2) { g.globalAlpha = .4; p.r(X, Y, T, 4, C.ink); g.globalAlpha = 1; }
        if (this.tile(x - 1, y) === 2) { g.globalAlpha = .2; p.r(X, Y, 2, T, C.ink); g.globalAlpha = 1; }
      }
    }
    for (const r of this.rooms) { // room emblems
      const x = r.cx * T + 8, y = r.cy * T + 8;
      if (r.type === 'boss' || r.type === 'start') { const R = r.type === 'boss' ? 46 : 26; g.globalAlpha = .55; p.e(x, y, R, R * .72, r.type === 'boss' ? th.neon : th.neon2); g.globalAlpha = 1; p.e(x, y, R - 3, R * .72 - 3, f === 3 ? '#a79dc6' : th.line).e(x, y, R - 6, R * .72 - 6, th.fl3); if (r.type === 'boss') { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.r(x + Math.cos(a) * (R - 11) - 1, y + Math.sin(a) * (R * .72 - 10) - 1, 3, 3, th.trim); } } else p.b(x - 6, y - 6, 13, 13, th.fl2, null, th.line).p(x - 3, y - 3, th.line).p(x + 3, y + 3, th.line).r(x - 1, y - 1, 2, 2, th.line).p(x + 3, y - 3, th.line).p(x - 3, y + 3, th.line); }
      if (r.type === 'shop') { p.b(x - 46, y - 34, 93, 62, '#7b3fa0', th.trim, th.trim, 2).b(x - 42, y - 30, 85, 54, '#5a2a80', C.pu3, null, 1); }
      if (r.type === 'rest') p.b(x - 24, y - 16, 49, 38, C.grn1, C.grn, C.grn, 3);
      if (r.type === 'chest' || r.type === 'secret') p.b(x - 22, y - 14, 45, 34, th.line, th.trim, th.trim, 3);
    }
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) if (this.tile(x, y) === 2) {
      const X = x * T, Y = y * T, h = hash2(x + 7, y + 3), south = this.tile(x, y + 1) === 1;
      if (south) {
        p.r(X, Y, T, T, th.face).r(X, Y, T, 2, th.lip).r(X, Y + 2, T, 1, th.face2).r(X, Y + 14, T, 2, th.face2);
        if (f === 1) { p.r(X + (y % 2 ? 4 : 11), Y + 3, 1, 5, th.face2).r(X, Y + 8, T, 1, th.face2).r(X + (y % 2 ? 11 : 4), Y + 9, 1, 5, th.face2); if (h > 0.82) { p.b(X + 2, Y + 3, 12, 9, C.ink, th.neon, th.neon, 1); const k = Math.floor(h * 100) % 3; if (k === 0) p.r(X + 4, Y + 7, 8, 2, th.neon2).r(X + 5, Y + 9, 6, 1, th.neon2).r(X + 6, Y + 4, 1, 2, C.white).r(X + 9, Y + 4, 1, 2, C.white); else if (k === 1) p.r(X + 5, Y + 5, 2, 5, th.neon2).r(X + 9, Y + 5, 2, 5, th.trim); else p.r(X + 4, Y + 5, 8, 1, C.white).r(X + 4, Y + 7, 5, 1, th.neon2).r(X + 4, Y + 9, 7, 1, th.neon2); } else if (h < 0.12) p.r(X + 6, Y + 3, 2, 11, '#38536a').r(X + 5, Y + 6, 4, 1, C.n5); }
        if (f === 2) { if (h > 0.8) { p.r(X + 2, Y + 4, 12, 9, C.ink); for (let i = 0; i < 3; i++) p.r(X + 3, Y + 5 + i * 3, 10, 2, i % 2 ? th.neon : th.trim); } else if (h < 0.3) { for (let i = 0; i < 4; i++) p.r(X + i * 4, Y + 10, 2, 3, th.trim).r(X + i * 4 + 2, Y + 10, 2, 3, C.ink); } else p.r(X + 3, Y + 6, 2, 2, th.lip).r(X + 11, Y + 6, 2, 2, th.lip); }
        if (f === 3) { p.r(X, Y + 11, T, 1, th.trim); if (h > 0.78) p.b(X + 4, Y + 3, 8, 7, C.ink, th.trim, th.trim, 0).r(X + 6, Y + 5, 4, 3, h > 0.9 ? th.neon2 : th.neon); else if (x % 3 === 0) p.r(X + 7, Y + 3, 2, 8, th.neon).p(X + 7, Y + 3, C.white); else p.r(X + 3, Y + 5, 10, 4, th.face2); }
      } else {
        p.r(X, Y, T, T, th.cap); if (f === 1 && h > .85) p.r(X + 4, Y + 5, 7, 6, th.face).r(X + 5, Y + 6, 5, 1, th.lip); if (f === 2 && (x + y) % 3 === 0) p.r(X + 5, Y + 5, 5, 5, th.face2).r(X + 6, Y + 6, 3, 3, h > .6 ? th.neon : th.face); if (f === 3 && (x + y) % 2) p.r(X + 6, Y + 6, 4, 4, th.face);
        const o = (a, b) => this.tile(x + a, y + b) !== 2 || (b === 0 && this.tile(x + a, y + 1) === 1 && this.tile(x + a, y) === 2);
        if (this.tile(x, y - 1) !== 2) p.r(X, Y, T, 1, th.lip).r(X, Y + 1, T, 1, th.face); if (o(-1, 0)) p.r(X, Y, 1, T, th.lip); if (o(1, 0)) p.r(X + 15, Y, 1, T, th.lip);
      }
    }
    // neon light spilling onto floor under bright wall tiles
    g.globalCompositeOperation = 'lighter';
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) if (this.tile(x, y) === 2 && this.tile(x, y + 1) === 1 && hash2(x + 7, y + 3) > (f === 1 ? .82 : .8)) { const X = x * T + 8, Y = y * T + 22; [[20, 9], [13, 6], [7, 3]].forEach(([a, b]) => { g.globalAlpha = f === 3 ? .05 : .09; p.e(X, Y, a, b, th.neon); }); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  /* ----- collision ----- */
  solid(x, y, hw = 5, hh = 4, forBolt) {
    for (const [a, b] of [[-hw, -hh], [hw, -hh], [-hw, 0], [hw, 0]]) { const t = this.tile(Math.floor((x + a) / T), Math.floor((y + b) / T)); if (t !== 1) return true; }
    for (const g of this.gates) if (this.closed(g) && x + hw > g.x && x - hw < g.x + g.w && y > g.y && y - hh < g.y + g.h) return g;
    if (!forBolt) for (const e of this.ents) if (e.bw && x + hw > e.x - e.bw && x - hw < e.x + e.bw && y > e.y - e.bh && y - hh < e.y) return e;
    return false;
  }
  closed(g) { return (g.crack && !g.open) || (this.locked && g.room === this.locked); }
  move(o, dx, dy, hw, hh) { let hit = null; if (dx) { const s = this.solid(o.x + dx, o.y, hw, hh); if (!s) o.x += dx; else hit = s; } if (dy) { const s = this.solid(o.x, o.y + dy, hw, hh); if (!s) o.y += dy; else hit = s; } return hit; }

  /* ----- update ----- */
  update(dt, inp) {
    this.time += dt; const p = this.p, G = this.g; this.shakeT = Math.max(0, this.shakeT - dt); p.safe = Math.max(0, p.safe - dt); p.dcd = Math.max(0, p.dcd - dt); p.cd = Math.max(0, p.cd - dt);
    let mx = inp.x, my = inp.y; const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    if (inp.dash && p.dcd <= 0 && p.dash <= 0) { p.dash = 0.17; p.dcd = 0.85; const l = Math.hypot(mx, my); p.ddx = l > .1 ? mx / l : p.left ? -1 : 1; p.ddy = l > .1 ? my / l : 0; SFX.play('dash'); for (let i = 0; i < 6; i++) this.puff(p.x, p.y, '#cfe6ff'); }
    if (p.dash > 0) { p.dash -= dt; const h = this.move(p, p.ddx * 330 * dt, p.ddy * 330 * dt); if (h && h.brk) this.smash(h); if (h && h.crack) this.openCrack(h); if (Math.random() < .7) this.parts.push({ gh: 1, x: p.x, y: p.y, l: p.left, t: .22, m: .22 }); }
    else if (m > .12) { this.move(p, mx * 98 * dt, my * 98 * dt); p.run += dt * 10; p.step += dt; if (p.step > .24) { p.step = 0; this.puff(p.x, p.y, '#ffffff55'); } }
    p.moving = m > .12;
    // aim: pointer if used, otherwise nearest target in the room, like the genre's auto-aim
    const tgt = this.autoTarget(); let ax, ay;
    if (inp.aim) { ax = inp.aim.x - p.x; ay = inp.aim.y - (p.y - 9); } else if (tgt) { ax = tgt.x - p.x; ay = tgt.y - 6 - (p.y - 9); } else if (m > .12) { ax = mx; ay = my; } else { ax = Math.cos(p.aim); ay = Math.sin(p.aim); }
    p.aim = Math.atan2(ay, ax); p.left = Math.abs(ax) > .5 ? ax < 0 : p.left;
    if (inp.fire && p.cd <= 0) { p.cd = .3; p.kick = 1; const c = Math.cos(p.aim), s = Math.sin(p.aim); this.bolts.push({ x: p.x + c * 11, y: p.y - 8 + s * 9, vx: c * 280, vy: s * 280, t: .8 }); SFX.play('shoot'); }
    p.kick = Math.max(0, (p.kick || 0) - dt * 8);
    // rooms
    const tx = Math.floor(p.x / T), ty = Math.floor((p.y - 2) / T), r = this.rooms.find(q => tx > q.x && ty > q.y && tx < q.x + q.w - 1 && ty < q.y + q.h - 1);
    if (r && r !== this.room) { this.room = r; if (!r.seen) { r.seen = true; G.roomSeen(r); } }
    if (r && r.fight && !r.clear && this.locked !== r) { this.locked = r; this.lockT = this.time; SFX.play('gate'); this.shakeT = .15; G.roomLocked(r); }
    this.updateBolts(dt); this.updateFoes(dt);
    for (const q of this.parts) { q.t -= dt; if (!q.gh) { q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt; if (q.g) q.vy += q.g * dt; } } this.parts = this.parts.filter(q => q.t > 0);
    this.near = null; let bd = 30; for (const e of this.ents) if (e.use && !(e.room.used[e.use] && e.use !== 'lift' && e.use !== 'shop')) { const d = Math.hypot(e.x - p.x, (e.y - 4 - p.y) * 1.2) - e.bw * .6; if (d < bd) { bd = d; this.near = e; } } if (bd > 22) this.near = null;
    this.cam.x = lerp(this.cam.x, p.x + Math.cos(p.aim) * 12, 1 - Math.pow(.002, dt)); this.cam.y = lerp(this.cam.y, p.y - 8 + Math.sin(p.aim) * 8, 1 - Math.pow(.002, dt));
  }
  autoTarget() { let b = null, bd = 130; for (const f of this.foes) if (f.room === this.room) { const d = Math.hypot(f.x - this.p.x, f.y - this.p.y); if (d < bd) { bd = d; b = f; } } if (!b) { bd = 46; for (const e of this.ents) if (e.brk) { const d = Math.hypot(e.x - this.p.x, e.y - this.p.y); if (d < bd) { bd = d; b = e; } } } return b; }
  puff(x, y, col) { this.parts.push({ x: x + (Math.random() - .5) * 6, y: y - Math.random() * 3, vx: (Math.random() - .5) * 20, vy: -8 - Math.random() * 14, t: .3, m: .3, c: col, s: 2 }); }
  burst(x, y, cols, n = 10, sp = 80) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (.4 + Math.random() * .8); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 220, t: .35 + Math.random() * .3, m: .6, c: cols[i % cols.length], s: Math.random() < .4 ? 3 : 2 }); } }
  text(x, y, t, c) { this.parts.push({ x, y, vx: 0, vy: -22, t: 1, m: 1, txt: t, c }); }
  updateBolts(dt) {
    for (const b of this.bolts) {
      b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; let hit = false;
      for (const f of this.foes) if (!hit && f.room === this.locked && Math.abs(b.x - f.x) < sprite(f.id).w / 2 && b.y < f.y + 2 && b.y > f.y - sprite(f.id).h) { hit = true; this.contact(f, f.st === 'idle' ? 'strike' : 'tag'); }
      for (const e of this.ents) if (!hit && e.bw && Math.abs(b.x - e.x) < e.bw + 1 && b.y + 6 > e.y - e.bh - 6 && b.y + 6 < e.y + 3) { hit = true; if (e.brk) this.smash(e); }
      const s = !hit && this.solid(b.x, b.y + 7, 1, 1, true); if (s) { hit = true; if (s.crack) this.openCrack(s); }
      if (hit) { b.t = 0; this.burst(b.x, b.y, [C.yel3, C.org], 4, 50); }
    } this.bolts = this.bolts.filter(b => b.t > 0);
  }
  smash(e) {
    if (!this.ents.includes(e)) return; this.ents.splice(this.ents.indexOf(e), 1); e.room.used[e.key] = 1; const barrel = e.k === 'barrel';
    this.burst(e.x, e.y - 6, barrel ? [C.org, C.yel, C.red2] : ['#c98a4b', '#8a5a2c', '#eab576'], barrel ? 24 : 10, barrel ? 130 : 70); SFX.play(barrel ? 'boom' : 'crate');
    if (barrel) { this.shakeT = .25; for (const o of this.ents.slice()) if (o.brk && Math.hypot(o.x - e.x, o.y - e.y) < 30) setTimeout(() => this.smash(o), 90); const f = this.foes.find(f => f.room === this.room && Math.hypot(f.x - e.x, f.y - e.y) < 40); if (f) this.g.pendingHp = .8; if (Math.hypot(this.p.x - e.x, this.p.y - e.y) < 24 && this.p.dash <= 0) this.g.fieldHurt(4); }
    else this.g.crateLoot(e);
  }
  openCrack(g) { if (g.open) return; g.open = true; SFX.play('boom'); this.shakeT = .3; this.burst(g.x + g.w / 2, g.y + g.h / 2, [this.th.cap, this.th.lip, this.th.face], 26, 110); this.g.toast('Hidden door'); }
  contact(f, how) { if (this.p.safe > 0 && how !== 'strike' && how !== 'tag') return; if (this.busy) return; this.busy = true; this.g.startFight(f.room, f, how); }
  updateFoes(dt) {
    const p = this.p;
    for (const f of this.foes) {
      if (f.room !== this.locked) { f.moving = false; continue; }
      const d = Math.hypot(p.x - f.x, p.y - f.y), hw = Math.min(12, sprite(f.id).w / 3); f.tm -= dt; f.moving = false;
      if (d < hw + 9 && Math.abs(p.y - f.y) < 13) { if (p.dash > 0) { this.contact(f, 'strike'); return; } if (p.safe <= 0) { this.contact(f, f.st === 'chase' && (f.lunge > 0) ? 'jumped' : 'normal'); return; } }
      if (f.big) { f.left = p.x < f.x; continue; }
      if (f.st === 'idle') {
        const facing = (p.x < f.x) === f.left; if (this.time - this.lockT > .5 && (d < 34 || (facing && d < 92 && Math.abs(p.y - f.y) < 50)) && p.safe <= 0) { f.st = 'alert'; f.tm = .5; SFX.play('alert'); continue; }
        if (f.tm <= 0) { f.tm = 1 + Math.random() * 1.6; if (Math.random() < .55) { const a = Math.random() * 6.28; f.vx = Math.cos(a) * 22; f.vy = Math.sin(a) * 22; f.left = f.vx < 0; } else f.vx = f.vy = 0; }
        if (f.vx || f.vy) { f.moving = true; if (this.move(f, f.vx * dt, f.vy * dt, 7, 5)) { f.vx *= -1; f.vy *= -1; f.left = f.vx < 0; } }
      } else if (f.st === 'alert') { f.left = p.x < f.x; if (f.tm <= 0) { f.st = 'chase'; f.tm = 1.4; } }
      else if (f.st === 'chase') {
        f.left = p.x < f.x; f.moving = true; const l = f.lunge > 0; if (l) f.lunge -= dt; else { f.wind = Math.max(0, (f.wind || 0) - dt); if (f.wind > 0) { f.moving = false; if (f.wind - dt <= 0) { f.lunge = .28; f.ldx = (p.x - f.x) / d; f.ldy = (p.y - f.y) / d; } continue; } if (d < 52 && f.tm <= 0) { f.wind = .38; f.tm = 1.8; } }
        const sp = l ? 190 : f.id === 'turret' ? 26 : 56, ux = l ? f.ldx : (p.x - f.x) / (d || 1), uy = l ? f.ldy : (p.y - f.y) / (d || 1); let sx = 0, sy = 0; for (const o of this.foes) if (o !== f && o.room === f.room) { const q = Math.hypot(o.x - f.x, o.y - f.y); if (q < 24 && q > 0) { sx += (f.x - o.x) / q; sy += (f.y - o.y) / q; } }
        this.move(f, (ux * sp + sx * 26) * dt, (uy * sp + sy * 26) * dt, 7, 5);
      }
    }
  }
  cleared(r) { r.clear = true; this.locked = null; this.foes = this.foes.filter(f => f.room !== r); this.busy = false; this.p.safe = 1; if (r.type === 'boss') { const C0 = [r.cx * T + 8, r.cy * T + 8]; this.ent('lift', C0[0], C0[1] - 40, { room: r, use: 'lift', label: 'Go up' }); if (this.solid(this.p.x, this.p.y)) this.p.y += 30; } SFX.play('gate'); }

  /* ----- draw ----- */
  draw(g, VW, VH, touch) {
    const p = this.p, sh = this.shakeT > 0 && this.g.opt.shake ? 2 : 0; let cx = Math.round(clamp(this.cam.x, VW / 2 - 40, this.W * T - VW / 2 + 40) - VW / 2 + (Math.random() - .5) * sh * 2), cy = Math.round(clamp(this.cam.y, VH / 2 - 40, this.H * T - VH / 2 + 40) - VH / 2 + (Math.random() - .5) * sh * 2);
    this.ox = cx; this.oy = cy; g.fillStyle = this.th.void; g.fillRect(0, 0, VW, VH); g.drawImage(this.map, -cx, -cy); g.save(); g.translate(-cx, -cy);
    const P = new Pen(g), t = this.time, fr = Math.floor(t * 6), vis = e => e.x > cx - 50 && e.x < cx + VW + 50 && e.y > cy - 20 && e.y < cy + VH + 70;
    for (const q of this.gates) this.drawGate(P, g, q, t);
    const L = []; for (const e of this.ents) if (vis(e)) L.push({ y: e.y, d: () => { shadow(g, e.x, e.y, e.bw + 1); const used = e.use && e.room.used[e.use] && e.use !== 'shop'; const id = used && (e.k === 'chest' || e.k === 'goldchest') ? 'chestopen' : e.k; drawSprite(g, id, e.x, e.y, { frame: used ? 0 : fr / 2 + e.ph }); if (e.use && !used) { const y = e.y - sprite(e.k).h - 6 + Math.round(Math.sin(t * 4)); P.r(e.x - 2, y, 5, 2, C.yel).r(e.x - 1, y + 2, 3, 1, C.yel).p(e.x, y + 3, C.yel); } } });
    for (const f of this.foes) if (vis(f) && (f.room.seen)) L.push({ y: f.y, d: () => { shadow(g, f.x, f.y, Math.min(20, sprite(f.id).w / 2.6)); const w = f.wind > 0; drawSprite(g, f.id, f.x + (w ? (fr % 2 ? 1 : -1) : 0), f.y, { left: f.left, frame: f.moving ? t * 10 + f.ph : t * 6 + f.ph, run: f.moving, flash: w && f.wind < .12 }); const h = sprite(f.id).h; if (f.st === 'alert' || w) pxText(g, '!', f.x, f.y - h - 10, w ? C.red2 : C.yel); else if (f.st === 'idle' && f.room === this.locked && !f.big) { const s = Math.floor(t * 2 + f.ph) % 3; for (let i = 0; i <= s; i++) P.r(f.x - 4 + i * 4, f.y - h - 4, 2, 2, C.white); } } });
    L.push({ y: p.y, d: () => this.drawHero(g, P, p, t) });
    L.sort((a, b) => a.y - b.y).forEach(o => o.d());
    for (const b of this.bolts) { const a = Math.atan2(b.vy, b.vx), c = Math.cos(a), s = Math.sin(a); for (let i = 3; i >= 0; i--) P.r(b.x - c * i * 2 - 1, b.y - s * i * 2 - 1, i ? 2 : 3, i ? 2 : 3, i > 1 ? this.th.neon : i ? C.yel : C.white); }
    for (const q of this.parts) { if (q.gh) { drawSprite(g, this.run.hero, q.x, q.y, { left: q.l, alpha: q.t / q.m * .5 }); continue; } if (q.txt) { pxText(g, q.txt, q.x, q.y, q.c); continue; } g.globalAlpha = Math.min(1, q.t / q.m * 1.6); P.r(q.x, q.y, q.s, q.s, q.c); g.globalAlpha = 1; }
    g.restore(); this.weather(g, VW, VH, cx, cy, t);
  }
  drawHero(g, P, p, t) {
    shadow(g, p.x, p.y, 7); const up = Math.sin(p.aim) < -.5, mv = p.moving && p.dash <= 0, gun = () => {
      const a = p.aim, k = p.kick || 0, gx = Math.round(p.x + (p.left ? -3 : 3) - Math.cos(a) * k * 3), gy = Math.round(p.y - 7 - Math.sin(a) * k * 2); g.save(); g.translate(gx, gy); g.rotate(a); if (p.left) g.scale(1, -1); const q = new Pen(g); const id = this.run.hero;
      if (id === 'brickell') q.r(-3, -3, 13, 6, C.ink).r(-2, -2, 11, 4, C.yel).r(7, -1, 3, 2, C.n6).r(1, 1, 3, 4, C.n2); else if (id === 'ansel') q.r(-1, -3, 11, 4, C.ink).r(0, -2, 9, 2, C.n6).r(0, 0, 3, 4, C.pu).r(9, -2, 1, 2, C.cy); else q.r(-2, -3, 12, 5, C.ink).r(-1, -2, 10, 3, C.n5).r(4, 1, 2, 4, C.n3).r(8, -1, 2, 1, C.org).r(0, 1, 2, 3, C.n3); if (k > .6) q.r(10, -3, 4, 5, C.yel3).r(13, -2, 3, 3, C.white); g.restore(); P.b(gx - 2, gy - 1, 4, 4, C.ink, null, null, 0).r(gx - 1, gy, 2, 2, C.sk3); };
    if (up) gun(); drawSprite(g, this.run.hero, p.x, p.y, { left: p.left, frame: mv ? p.run : t * 6, run: mv, alpha: p.safe > 0 && Math.floor(t * 14) % 2 && this.locked ? .5 : 1 }); if (!up) gun();
    if (p.dcd > 0) { P.r(p.x - 7, p.y + 3, 14, 2, C.ink).r(p.x - 6, p.y + 3, 12 * (1 - p.dcd / .85), 1, C.cy); }
  }
  drawGate(P, g, q, t) {
    const th = this.th, cl = this.closed(q); if (q.crack) { if (!q.open) { const n = q.hor ? 3 : 3; for (let i = 0; i < n; i++) { const x = q.x + (q.hor ? 0 : i * T), y = q.y + (q.hor ? i * T : 0); P.r(x, y, T, T, th.cap).r(x, y, T, 1, th.lip).r(x + 3, y + 5, 8, 1, th.face).r(x + 7, y + 6, 1, 6, th.face); } if (Math.floor(t * 1.3) % 3 === 0 && t % 1 < .25) { g.globalAlpha = .5; P.r(q.x, q.y, q.w, q.h, th.neon2); g.globalAlpha = 1; } } return; }
    if (q.hor) { for (const y of [q.y - 2, q.y + q.h - 6]) P.b(q.x + 3, y, 10, 9, C.n3, C.n5, C.n2).r(q.x + 6, y + 3, 4, 3, cl ? C.red2 : C.grn); if (cl) for (let i = 0; i < 4; i++) { const w = Math.floor(t * 12 + i) % 3; P.r(q.x + 3 + i * 3, q.y + 4, 1, q.h - 8, i % 2 ? th.neon : C.white); g.globalAlpha = .35; P.r(q.x + 2 + i * 3 + w - 1, q.y + 4, 2, q.h - 8, th.neon); g.globalAlpha = 1; } }
    else { for (const x of [q.x - 2, q.x + q.w - 7]) P.b(x, q.y + 2, 9, 12, C.n3, C.n5, C.n2).r(x + 3, q.y + 5, 3, 4, cl ? C.red2 : C.grn); if (cl) for (let i = 0; i < 4; i++) { P.r(q.x + 6, q.y + 2 + i * 3, q.w - 12, 1, i % 2 ? th.neon : C.white); g.globalAlpha = .35; P.r(q.x + 6, q.y + 2 + i * 3 + Math.floor(t * 12 + i) % 3 - 1, q.w - 12, 2, th.neon); g.globalAlpha = 1; } }
  }
  weather(g, VW, VH, cx, cy, t) {
    const P = new Pen(g), f = this.run.floor; g.globalAlpha = f === 1 ? .35 : .7;
    for (let i = 0; i < (f === 1 ? 46 : 26); i++) { const a = hash2(i, 9), b = hash2(i, 77); if (f === 1) { const x = ((a * VW * 1.3 - cx * .2 - t * 40) % VW + VW) % VW, y = ((b * VH + t * (230 + a * 120) - cy) % VH + VH) % VH; P.r(x, y, 1, 5, '#a8e6ff').p(x - 1, y + 5, '#a8e6ff'); } else if (f === 2) { const x = ((a * VW - cx * .6 + Math.sin(t * 2 + i) * 6) % VW + VW) % VW, y = ((b * VH - t * (16 + a * 24) - cy) % VH + VH) % VH; P.r(x, y, a > .7 ? 2 : 1, 1, a > .5 ? C.org : C.yel); } else { const x = ((a * VW - cx * .8 + t * 4) % VW + VW) % VW, y = ((b * VH + t * (6 + a * 8) - cy * .8) % VH + VH) % VH; if (Math.sin(t * 3 + i * 2) > .2) P.p(x, y, C.yel); } } g.globalAlpha = 1;
  }
  minimap(cv, big) {
    const s = big ? 22 : 11, hs = big ? 15 : 8, g = cv.getContext('2d'); cv.width = GW * s + 4; cv.height = GH * hs + 4; const P = new Pen(g, 2, 2), w = s - (big ? 6 : 3), h = hs - (big ? 5 : 3), th = this.th, shown = r => r.seen || (r.type !== 'secret' && r.links.some(j => this.rooms[j].seen && this.rooms[j].type !== 'secret')) || this.run.mapped === this.run.floor;
    for (const r of this.rooms) for (const j of r.links) if (j > r.i) { const b = this.rooms[j]; if (!(shown(r) && shown(b)) || ((r.type === 'secret' || b.type === 'secret') && !(r.seen && b.seen) && this.run.mapped !== this.run.floor)) continue; const x0 = Math.min(r.gx, b.gx) * s + (w >> 1), y0 = Math.min(r.gy, b.gy) * hs + (h >> 1); P.r(x0 - 1, y0 - 1, r.gx === b.gx ? 2 : s, r.gy === b.gy ? 2 : hs, C.n4); }
    for (const r of this.rooms) { if (!shown(r)) continue; const x = r.gx * s, y = r.gy * hs, cur = r === this.room, col = { shop: C.pu, event: C.mg, chest: C.yel, rest: C.grn, elite: C.org, boss: C.red2, secret: C.cy }[r.type]; P.r(x - 1, y - 1, w + 2, h + 2, cur ? C.white : C.ink).r(x, y, w, h, r.seen ? (r.clear ? C.n5 : C.n4) : C.n2); if (col) P.r(x + (w >> 1) - (big ? 3 : 2), y + (h >> 1) - (big ? 2 : 1), big ? 6 : 4, big ? 5 : 3, col); if (cur && !col) P.r(x + (w >> 1) - 1, y + (h >> 1) - 1, 3, 3, C.white); }
  }
}
