'use strict';
/* Exploration: floor generation, tile baking, movement, awareness, shooting. */
const T = 16, CW = 24, CH = 20, GW = 5, GH = 4;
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
    this.walls(); this.fittings(); this.chunks = {}; this.lt = new Lights(); this.fl = [];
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
  ent(k, x, y, o = {}) { const box = { crate: [7, 7], barrel: [6, 6], chest: [9, 7], goldchest: [10, 7], terminal: [9, 7], eventbox: [10, 7], station: [11, 7], stand: [17, 9], lift: [17, 8], cart: [16, 8], rack: [9, 8], wreck: [12, 6], firebarrel: [7, 6], table: [14, 8], plant: [5, 5], mags: [0, 0] }[k] || [8, 6]; const e = { k, x, y, bw: box[0], bh: box[1], ph: this.rng.next() * 4, ...o }; this.ents.push(e); return e; }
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
  isFace(x, y) { return this.tile(x, y) === 2 && this.tile(x, y + 1) === 1; }
  /* choose signs, pipes, posters and litter from the tile position, so a floor always looks the same */
  fittings() {
    const f = this.run.floor, S = HD * T; this.fits = []; this.lamps = []; let last = -9, ly = -1, n = 0, m = 0;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const h = hash2(x + 7, y + 3), t = this.tile(x, y); if (y !== ly) { last = -9; ly = y; }
      if (this.isFace(x, y)) {
        const wide = this.isFace(x - 1, y) && this.isFace(x + 1, y); let k = null; if (x - last < 2) continue;
        if ((h > .72 && x - last > 2 || x - last > 6 && h > .4) && wide) k = SIGNS[f][(n++) % SIGNS[f].length]; else if (h < .4) k = HANG[f][(m++) % HANG[f].length]; if (!k || (!wide && FIT[k][0] > 26)) continue; last = x;
        const w = FIT[k][0], H = FIT[k][1], X = x * S + 16 - (w >> 1), Y = y * S - 16 + (H > 34 ? 4 : H > 25 ? 7 : k === 'graf' ? 16 : 9); this.fits.push({ k, X, Y });
        if (SIGN_COL[k]) this.lamps.push({ k, X, Y, w, h: H, x: x * T + 8, y: y * T + 6, fy: (y + 1) * T, col: SIGN_COL[k], r: k === 'window' ? 34 : k === 'lamp3' ? 58 : 72, ph: hash2(x + 40, y + 11), a: k === 'window' ? .5 : .95 });
      } else if (t === 1 && hash2(x + 31, y + 77) < .075) { const k = LITTER[f][Math.floor(hash2(x + 5, y + 19) * LITTER[f].length)], w = FIT[k][0], H = FIT[k][1], X = x * S + 16 - (w >> 1) + Math.round((h - .5) * (k === 'grate' ? 0 : 10)), Y = y * S + 16 - (H >> 1); this.fits.push({ k, X, Y, fl: 1 }); if (k === 'grate') this.lamps.push({ k, X, Y, w, h: H, x: x * T + 8, y: y * T + 8, fy: 0, col: SIGN_COL.grate, r: 44, ph: h * .7, a: .8 }); }
    }
  }
  /* paint one room-sized piece of the map the first time it is seen */
  chunk(cx, cy) {
    const key = cx + ',' + cy; if (this.chunks[key] !== undefined) return this.chunks[key]; if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return this.chunks[key] = null;
    const S = HD * T, W = CW * S, H = CH * S, x0 = cx * CW, y0 = cy * CH, f = this.run.floor, r = this.rooms.find(q => q.gx === cx && q.gy === cy); let any = false; for (let y = 0; y < CH && !any; y++) for (let x = 0; x < CW; x++) if (this.tile(x0 + x, y0 + y)) { any = true; break; } if (!any) return this.chunks[key] = null;
    const cv = newCanvas(W, H), g = cv.getContext('2d'), im = g.createImageData(W, H), D8 = im.data;
    const put = (X, Y, R, t) => { t += BAY[(Y & 3) * 4 + (X & 3)] * .5; const c = R[t < 0 ? 0 : t > 5 ? 5 : t | 0], i = (Y * W + X) * 4; D8[i] = c[0]; D8[i + 1] = c[1]; D8[i + 2] = c[2]; D8[i + 3] = 255; };
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const wx = x0 + x, wy = y0 + y, t = this.tile(wx, wy); if (!t) continue; const PX = x * S, PY = y * S, WX = wx * S, WY = wy * S;
      if (t === 1) {
        const up = this.tile(wx, wy - 1) === 2, lf = this.tile(wx - 1, wy) === 2, rt = this.tile(wx + 1, wy) === 2, inr = r && wx >= r.x && wy >= r.y && wx < r.x + r.w && wy < r.y + r.h, red = inr && f === 3 && r.fight ? wy - r.cy : 9, ucx = r ? (r.cx * T + 8) * HD : 0, ucy = r ? (r.cy * T + 8) * HD : 0;
        for (let ly = 0; ly < S; ly++) for (let lx = 0; lx < S; lx++) {
          let [R, v] = floorPx(f, WX + lx, WY + ly, wx, wy);
          if (red >= -1 && red <= 1) { const e = red === -1 ? ly : red === 1 ? 31 - ly : 16, X = WX + lx, Y = WY + ly; v = 2.3 + (hash2(X, Y) - .5) * .9 + (vn(X / 20, Y / 20) - .5) * 1.4; R = G1.carpet; if (e < 2) { v -= 1.6; } else if (e < 5) { R = G1.gold; v = e === 3 ? 3.2 : 2.2; } else if ((Math.abs((X & 31) - 16) + Math.abs((Y & 31) - 16)) === 11) v += 1; }
          if (inr) { const q = emblemPx(f, r.type, WX + lx - ucx, WY + ly - ucy); if (q) { if (q[0]) { R = q[0]; v = q[1] + (v - 2.3) * .6; } else v += q[1]; } }
          if (up && ly < 18) v -= (18 - ly) * .14; if (lf && lx < 7) v -= (7 - lx) * .2; if (rt && lx > 25) v -= (lx - 25) * .16; put(PX + lx, PY + ly, R, v);
        }
        continue;
      }
      const face = this.isFace(wx, wy), half = !face && this.isFace(wx, wy + 1), nb = (a, b) => { const q = this.tile(wx + a, wy + b); return q === 2 ? 0 : q === 1 ? 2 : 1; }, L = nb(-1, 0), Rr = nb(1, 0), U = nb(0, -1), Dn = nb(0, 1), R3 = [0, G1.roof, G1.roof2, G1.roof3][f], lfF = this.isFace(wx - 1, wy), rtF = this.isFace(wx + 1, wy);
      for (let ly = 0; ly < S; ly++) for (let lx = 0; lx < S; lx++) {
        if (face || (half && ly >= 16)) { const fy = face ? ly + 16 : ly - 16; let [R, v] = facePx(f, WX + lx, WY + ly, WX + lx, fy); if (L && lx < 2) v -= 1; if (Rr && lx > 29) v -= 1.2; put(PX + lx, PY + ly, R, v); continue; }
        let [R, v] = roofPx(f, WX + lx, WY + ly); const lip = k => k === 2 ? 5.4 : 4.5, bot = half ? 15 - ly : 99; if (bot < 2) v = bot ? 4.5 : 5.4; else if (bot === 2) v = .4; if (L && lx < 2) v = lx ? .5 : lip(L); if (Rr && lx > 29) v = lx === 31 ? lip(Rr) : .5; if (U && ly < 2) v = ly ? .5 : lip(U); if (Dn && ly > 29) v = ly === 31 ? lip(Dn) - 1 : .5;
        if (lfF && lx === 0 && !half) v = 4.5; if (rtF && lx === 31 && !half) v = 4.5; put(PX + lx, PY + ly, R3, v);
      }
    }
    g.putImageData(im, 0, 0); for (const q of this.fits) { const X = q.X - x0 * S, Y = q.Y - y0 * S; if (X < -40 || Y < -56 || X > W || Y > H) continue; g.globalAlpha = q.fl && q.k !== 'grate' ? .85 : 1; g.drawImage(fit(q.k).r, X - 1, Y - 1); } g.globalAlpha = 1; return this.chunks[key] = cv;
  }
  /* paint neighbouring rooms ahead of time, one per call, so walking in never stutters */
  prebake() { const r = this.room; for (const j of [r.i, ...r.links]) { const q = this.rooms[j], k = q.gx + ',' + q.gy; if (this.chunks[k] === undefined) { this.chunk(q.gx, q.gy); return; } } }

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
    if (inp.fire && p.cd <= 0) { p.cd = .3; p.kick = 1; const c = Math.cos(p.aim), s = Math.sin(p.aim); this.bolts.push({ x: p.x + c * 11, y: p.y - 8 + s * 9, vx: c * 280, vy: s * 280, t: .8 }); this.fl.push({ x: p.x + c * 14, y: p.y - 8 + s * 12, r: 54, c: '#ffd08a', t: .09, m: .09 }); SFX.play('shoot'); }
    p.kick = Math.max(0, (p.kick || 0) - dt * 8);
    // rooms
    const tx = Math.floor(p.x / T), ty = Math.floor((p.y - 2) / T), r = this.rooms.find(q => tx > q.x && ty > q.y && tx < q.x + q.w - 1 && ty < q.y + q.h - 1);
    if (r && r !== this.room) { this.room = r; if (!r.seen) { r.seen = true; G.roomSeen(r); } }
    if (r && r.fight && !r.clear && this.locked !== r) { this.locked = r; this.lockT = this.time; SFX.play('gate'); this.shakeT = .15; G.roomLocked(r); }
    this.updateBolts(dt); this.updateFoes(dt); for (const q of this.fl) q.t -= dt; this.fl = this.fl.filter(q => q.t > 0);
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
    this.burst(e.x, e.y - 6, barrel ? [C.org, C.yel, C.red2] : ['#646052', '#938d78', '#5c2520'], barrel ? 24 : 10, barrel ? 130 : 70); SFX.play(barrel ? 'boom' : 'crate');
    if (barrel) { this.fl.push({ x: e.x, y: e.y - 8, r: 130, c: '#ff8a3a', t: .5, m: .5 }); this.shakeT = .25; for (const o of this.ents.slice()) if (o.brk && Math.hypot(o.x - e.x, o.y - e.y) < 30) setTimeout(() => this.smash(o), 90); const f = this.foes.find(f => f.room === this.room && Math.hypot(f.x - e.x, f.y - e.y) < 40); if (f) this.g.pendingHp = .8; if (Math.hypot(this.p.x - e.x, this.p.y - e.y) < 24 && this.p.dash <= 0) this.g.fieldHurt(4); }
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
    const p = this.p, th = this.th, f = this.run.floor, sh = this.shakeT > 0 && this.g.opt.shake ? 2 : 0, sn = v => Math.round(v * HD) / HD, cx = sn(clamp(this.cam.x, VW / 2 - 40, this.W * T - VW / 2 + 40) - VW / 2 + (Math.random() - .5) * sh * 2), cy = sn(clamp(this.cam.y, VH / 2 - 40, this.H * T - VH / 2 + 40) - VH / 2 + (Math.random() - .5) * sh * 2);
    this.ox = cx; this.oy = cy; const t = this.time, fr = Math.floor(t * 6), L = this.lt, vis = e => e.x > cx - 60 && e.x < cx + VW + 60 && e.y > cy - 20 && e.y < cy + VH + 80; if ((this.pb = (this.pb || 0) + 1) % 8 === 0) this.prebake();
    // the city below, then the floor
    g.fillStyle = th.void; g.fillRect(0, 0, VW, VH); const vd = voidTex(f), px = sn(-((cx * .5) % 512)), py = sn(-((cy * .5) % 512)); for (let y = py; y < VH; y += 512) for (let x = px; x < VW; x += 512) g.drawImage(vd, x, y); if (px > 0) g.drawImage(vd, px - 512, py); if (py > 0) g.drawImage(vd, px, py - 512);
    for (let j = Math.floor(cy / (CH * T)); j <= Math.floor((cy + VH) / (CH * T)); j++) for (let i = Math.floor(cx / (CW * T)); i <= Math.floor((cx + VW) / (CW * T)); i++) { const c = this.chunk(i, j); if (c) g.drawImage(c, i * CW * T - cx, j * CH * T - cy, CW * T, CH * T); }
    // light map
    L.begin(VW, VH, th.amb); const lamps = this.lamps.filter(q => q.x > cx - 90 && q.x < cx + VW + 90 && q.y > cy - 90 && q.y < cy + VH + 90); for (const q of lamps) { q.on = flick(t, q.ph); L.add(q.x - cx, q.y - cy + (q.fy ? 12 : 0), q.r, q.col, q.a * q.on * .8, q.fy ? q.r * .85 : q.r); }
    for (const r of this.rooms) if (r.seen) L.add(r.cx * T + 8 - cx, r.cy * T + 8 - cy, r.w * 10, th.spot, r === this.room ? .3 : .14, r.h * 10);
    for (const e of this.ents) { const G = ENT_GLOW[e.k]; if (!G || !vis(e)) continue; const used = e.use && e.room.used[e.use] && e.use !== 'shop'; if (!used) L.add(e.x - cx, e.y - 8 - cy, G[1], G[0], G[2] * (e.k === 'firebarrel' ? .8 + hash2(fr, Math.floor(e.ph * 99)) * .3 : 1)); }
    for (const e of this.foes) if (vis(e) && e.room.seen) L.add(e.x - cx, e.y - sprite(e.id).h * .55 - cy, 20 + sprite(e.id).w * .8, FOE_GLOW[e.id] || '#ffffff', .5);
    for (const q of this.gates) if (!q.crack) { const cl = this.closed(q); L.add(q.x + q.w / 2 - cx, q.y + q.h / 2 - cy, cl ? 52 : 26, cl ? '#ff2f45' : '#3fd66b', cl ? .75 + Math.sin(t * 9) * .15 : .32); }
    L.add(p.x - cx, p.y - 10 - cy, 92, '#c8d4e2', .62); L.add(p.x - cx + Math.cos(p.aim) * 42, p.y - 8 - cy + Math.sin(p.aim) * 42, 50, '#dfe6d8', .3);
    for (const b of this.bolts) L.add(b.x - cx, b.y - cy, 30, '#ffb25a', .8); for (const q of this.fl) L.add(q.x - cx, q.y - cy, q.r, q.c, q.t / q.m);
    const R = this.room; let sx = 0, sy = 0; if (R && !R.clear) { sx = R.cx * T + 8 + Math.sin(t * .45 + R.i) * R.w * 6.4 - cx; sy = R.cy * T + 8 + Math.sin(t * .71 + R.i * 2) * R.h * 5.6 - cy; L.add(sx, sy, 44, th.spot, .55, 30); }      // a patrol drone's searchlight
    g.save(); g.translate(-cx, -cy); const P = new Pen(g);
    // neon smeared over the wet floor
    if (f !== 2) { g.globalCompositeOperation = 'lighter'; for (const q of lamps) if (q.fy) { const c = fit(q.k).gr; if (!c) continue; const n = 6, hh = q.h * .8 / n; for (let i = 0; i < n; i++) { g.globalAlpha = .2 * q.on * (1 - i / n) * q.a; g.save(); g.scale(1, -1); g.drawImage(c, 0, c.height - (i + 1) * c.height / n, c.width, c.height / n, (q.X - 1) / HD + Math.sin(t * 2 + i * 1.7 + q.ph * 9) * .8, -(q.fy + 2 + (i + 1) * hh), c.width / HD, hh + .5); g.restore(); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (const q of this.gates) this.drawGate(P, g, q, t); g.restore(); L.dark(g, 1); g.save(); g.translate(-cx, -cy);
    for (const q of lamps) if (!q.fy) { const c = fit(q.k).gr; g.globalAlpha = .75 + Math.sin(t * 2 + q.ph * 20) * .2; g.drawImage(c, (q.X - 1) / HD, (q.Y - 1) / HD, c.width / HD, c.height / HD); } g.globalAlpha = 1;
    // everything that stands up, back to front
    const Q = [], GL = [], put = (id, x, y, o) => { drawSprite(g, id, x, y, o); GL.push([id, x, y, o]); };
    for (const e of this.ents) if (vis(e)) Q.push({ y: e.y, d: () => { shadow(g, e.x, e.y, e.bw + 1); const used = e.use && e.room.used[e.use] && e.use !== 'shop'; put(used && (e.k === 'chest' || e.k === 'goldchest') ? 'chestopen' : e.k, e.x, e.y, { frame: used ? 0 : fr / 2 + e.ph, dead: used }); } });
    for (const e of this.foes) if (vis(e) && e.room.seen) Q.push({ y: e.y, d: () => { shadow(g, e.x, e.y, Math.min(24, sprite(e.id).w / 2.6)); const w = e.wind > 0; put(e.id, e.x + (w ? (fr % 2 ? 1 : -1) : 0), e.y, { left: e.left, frame: e.moving ? t * 12 + e.ph : t * 6 + e.ph, run: e.moving, flash: w && e.wind < .12 }); } });
    for (const q of this.gates) if (!q.crack && q.hor) for (const y of [q.y + 5, q.y + q.h + 3]) Q.push({ y, d: () => { shadow(g, q.x + 8, y, 6); put(this.closed(q) ? 'post_on' : 'post_off', q.x + 8, y, {}); } }); else if (!q.crack) for (const x of [q.x + 1, q.x + q.w - 1]) Q.push({ y: q.y + 14, d: () => { shadow(g, x, q.y + 14, 6); put(this.closed(q) ? 'post_on' : 'post_off', x, q.y + 14, {}); } });
    Q.push({ y: p.y, d: () => this.drawHero(g, P, p, t, put) }); for (const q of this.parts) if (q.gh) drawSprite(g, this.run.hero, q.x, q.y, { left: q.l, alpha: q.t / q.m * .5 }); Q.sort((a, b) => a.y - b.y).forEach(o => o.d()); g.restore(); L.dark(g, .26); g.save(); g.translate(-cx, -cy);
    // light sources sit on top of the dark
    for (const q of lamps) { const c = q.fy && fit(q.k).gr; if (!c) continue; g.globalAlpha = q.on; g.drawImage(c, (q.X - 1) / HD, (q.Y - 1) / HD, c.width / HD, c.height / HD); } g.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter'; for (const [id, x, y, o] of GL) if (!o.flash && !o.dead) drawSprite(g, id, x, y, { ...o, glow: 1, alpha: .55 * (o.alpha == null ? 1 : o.alpha) }); this.beams(P, g, t);
    for (const b of this.bolts) { const a = Math.atan2(b.vy, b.vx), c = Math.cos(a), s = Math.sin(a); g.globalAlpha = .5; for (let i = 5; i >= 0; i--) P.r(b.x - c * i * 2 - 2, b.y - s * i * 2 - 2, 4, 4, i > 2 ? '#5a1a10' : '#8a3a14'); g.globalAlpha = 1; for (let i = 6; i >= 0; i--) P.r(b.x - c * i * 1.5 - .5, b.y - s * i * 1.5 - .5, i > 3 ? 1 : 1.5, i > 3 ? 1 : 1.5, i > 4 ? th.neon : i > 1 ? '#ffb23e' : '#fff6d8'); } g.globalCompositeOperation = 'source-over';
    for (const q of this.parts) { if (q.gh || q.txt) continue; g.globalAlpha = Math.min(1, q.t / q.m * 1.6); P.r(q.x, q.y, q.s * .6, q.s * .6, q.c); g.globalAlpha = 1; }
    g.restore(); L.haze(g, .085); this.weather(g, VW, VH, cx, cy, t); vignette(g, VW, VH, .62);
    // markers stay bright
    g.save(); g.translate(-cx, -cy);
    for (const e of this.ents) if (e.use && vis(e) && !(e.room.used[e.use] && e.use !== 'shop')) { const y = e.y - sprite(e.k).h - 7 + Math.round(Math.sin(t * 4) * 2) / 2; P.r(e.x - 3.5, y - .5, 7, 5, C.ink).r(e.x - 2.5, y, 5, 1.5, '#ffb43c').r(e.x - 1.5, y + 1.5, 3, 1, '#ffb43c').r(e.x - .5, y + 2.5, 1, 1, '#ffb43c'); }
    for (const e of this.foes) if (vis(e) && e.room.seen) { const w = e.wind > 0, h = sprite(e.id).h; if (e.st === 'alert' || w) pxText(g, '!', e.x, e.y - h - 9, w ? '#ff4254' : '#ffc23a'); else if (e.st === 'idle' && e.room === this.locked && !e.big) { const s = Math.floor(t * 2 + e.ph) % 3; for (let i = 0; i <= s; i++) P.r(e.x - 4 + i * 3.5, e.y - h - 4, 1.5, 1.5, '#9aa8b8'); } }
    if (p.dcd > 0) P.r(p.x - 7, p.y + 3, 14, 2, C.ink).r(p.x - 6.5, p.y + 3.5, 13 * (1 - p.dcd / .85), 1, '#46e6f5'); for (const q of this.parts) if (q.txt) pxText(g, q.txt, q.x, q.y, q.c); g.restore();
  }
  drawHero(g, P, p, t, put) {
    shadow(g, p.x, p.y, 8); const id = this.run.hero, up = Math.sin(p.aim) < -.5, mv = p.moving && p.dash <= 0, gun = () => {
      const a = p.aim, k = p.kick || 0, c = sprite('gun_' + id).fr(0, 0).r, gx = p.x + (p.left ? -3 : 3) - Math.cos(a) * k * 3, gy = p.y - 9 - Math.sin(a) * k * 2; g.save(); g.translate(gx, gy); g.rotate(a); if (p.left) g.scale(1, -1); g.drawImage(c, -4, -3, c.width / HD, c.height / HD); if (k > .55) { const q = new Pen(g), x = c.width / HD - 4; q.r(x, -3.5, 3, 6, '#ff9a3a').r(x, -2.5, 6, 4, '#ffd36a').r(x, -1.5, 8, 2, '#fff6d8'); } g.restore(); P.r(gx - 2, gy - 1.5, 4, 4, C.ink).r(gx - 1.5, gy - 1, 3, 3, '#262a36').r(gx - 1.5, gy - 1, 3, 1, '#41475a'); };
    const o = { left: p.left, frame: mv ? p.run * 1.25 : t * 6, run: mv, alpha: p.safe > 0 && Math.floor(t * 14) % 2 && this.locked ? .5 : 1 }; if (up) gun(); put(id, p.x, p.y, o); if (!up) gun();
  }
  /* hidden doors look like wall with a hairline crack */
  drawGate(P, g, q, t) {
    if (!q.crack || q.open) return; if (!q.cv) {
      const S = HD * T, f = this.run.floor, w = q.w * HD, h = q.hor ? q.h * HD : 48, c = q.cv = newCanvas(w, h), k = c.getContext('2d'), im = k.createImageData(w, h), X0 = q.x * HD, Y0 = q.y * HD - (q.hor ? 0 : 16);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let [R, v] = q.hor ? roofPx(f, X0 + x, Y0 + y) : facePx(f, X0 + x, Y0 + y, X0 + x, y); if (q.hor) { if (x === 0 || x === w - 1) v = 5; else if (x === 1 || x === w - 2) v = .5; } else if (y < 2) v = 4.4; const m = q.hor ? w / 2 + Math.sin(y / 5) * 3 + (hash2(y >> 1, 3) - .5) * 5 : w / 2 + Math.sin(y / 5) * 4 + (hash2(y >> 1, 3) - .5) * 5; const d = Math.abs(x - m), e = q.hor ? Math.min(y, h - y) > 12 : y > 5; if (e && d < 1.2) v = 0; else if (e && d < 2.4) v += 1.1; v += BAY[(y & 3) * 4 + (x & 3)] * .5; const u = R[clamp(Math.floor(v), 0, 5)], i = (y * w + x) * 4; im.data[i] = u[0]; im.data[i + 1] = u[1]; im.data[i + 2] = u[2]; im.data[i + 3] = 255; } k.putImageData(im, 0, 0);
    }
    g.drawImage(q.cv, q.x, q.y - (q.hor ? 0 : 8), q.cv.width / HD, q.cv.height / HD); if (Math.floor(t * 1.3) % 3 === 0 && t % 1 < .25) { g.globalAlpha = .22; P.r(q.x, q.y, q.w, q.h, this.th.neon2); g.globalAlpha = 1; }
  }
  beams(P, g, t) {
    for (const q of this.gates) { if (q.crack || !this.closed(q)) continue; for (let i = 0; i < 4; i++) { const w = Math.sin(t * 30 + i * 2) * .5, f = .7 + hash2(Math.floor(t * 20), i) * .3; if (q.hor) { const x = q.x + 3 + i * 3; g.globalAlpha = .28 * f; P.r(x - 1.5 + w, q.y + 2, 4, q.h - 6, '#a80f24'); g.globalAlpha = f; P.r(x + w, q.y + 2, 1, q.h - 6, '#ff3b52'); P.r(x + w, q.y + 2, .5, q.h - 6, '#ffc2c9'); } else { const y = q.y - 2 + i * 4; g.globalAlpha = .28 * f; P.r(q.x + 6, y - 1.5 + w, q.w - 12, 4, '#a80f24'); g.globalAlpha = f; P.r(q.x + 6, y + w, q.w - 12, 1, '#ff3b52'); P.r(q.x + 6, y + w, q.w - 12, .5, '#ffc2c9'); } } g.globalAlpha = 1; }
  }
  weather(g, VW, VH, cx, cy, t) {
    const P = new Pen(g), f = this.run.floor, th = this.th, md = (v, m) => ((v % m) + m) % m; drawFog(g, VW, VH, cx, cy, t, th.fog, th.fogA);
    if (f === 1) { for (let i = 0; i < 90; i++) { const a = hash2(i, 9), b = hash2(i, 77), x = md(a * VW * 1.3 - cx * (1 + a * .2) - t * 60, VW + 10), y = md(b * VH + t * (300 + a * 160) - cy, VH + 12) - 8, l = 5 + a * 5; g.globalAlpha = .1 + a * .2; P.r(x, y, .5, l, '#a8cfe0').r(x - .5, y + l, .5, 2, '#a8cfe0'); } for (let i = 0; i < 26; i++) { const k = Math.floor(t * 3 + i / 26 * 3), u = (t * 3 + i / 26 * 3) % 1, wx = Math.floor((hash2(i, k) * VW + cx)), wy = Math.floor(hash2(i + 50, k) * VH + cy); if (this.tile(Math.floor(wx / T), Math.floor(wy / T)) !== 1) continue; g.globalAlpha = .4 * (1 - u); const r = 1 + u * 2.5; P.r(wx - cx - r, wy - cy, r * .7, .5, '#9ecbe0').r(wx - cx + r * .4, wy - cy, r * .7, .5, '#9ecbe0'); if (u < .3) P.r(wx - cx, wy - cy - 2, .5, 1.5, '#cfe9f5'); } }
    else if (f === 2) for (let i = 0; i < 46; i++) { const a = hash2(i, 9), b = hash2(i, 77), x = md(a * VW - cx * .9 + Math.sin(t * 2 + i) * 7, VW), y = md(b * VH - t * (14 + a * 30) - cy * .9, VH), h = Math.sin(t * 6 + i * 3); g.globalAlpha = .35 + h * .3; P.r(x, y, a > .8 ? 1.5 : 1, a > .8 ? 1.5 : 1, a > .5 ? '#ff7a22' : '#ffb43c'); }
    else for (let i = 0; i < 40; i++) { const a = hash2(i, 9), b = hash2(i, 77), x = md(a * VW - cx * .9 + t * 5, VW), y = md(b * VH + t * (5 + a * 9) - cy * .9, VH); g.globalAlpha = .12 + .22 * Math.max(0, Math.sin(t * 2 + i * 2)); P.r(x, y, 1, 1, i % 4 ? '#8d86a6' : '#d9a441'); } g.globalAlpha = 1;
  }
  minimap(cv, big) {
    const s = big ? 22 : 11, hs = big ? 15 : 8, g = cv.getContext('2d'); cv.width = GW * s + 4; cv.height = GH * hs + 4; const P = new Pen(g, 2, 2), w = s - (big ? 6 : 3), h = hs - (big ? 5 : 3), th = this.th, shown = r => r.seen || (r.type !== 'secret' && r.links.some(j => this.rooms[j].seen && this.rooms[j].type !== 'secret')) || this.run.mapped === this.run.floor;
    for (const r of this.rooms) for (const j of r.links) if (j > r.i) { const b = this.rooms[j]; if (!(shown(r) && shown(b)) || ((r.type === 'secret' || b.type === 'secret') && !(r.seen && b.seen) && this.run.mapped !== this.run.floor)) continue; const x0 = Math.min(r.gx, b.gx) * s + (w >> 1), y0 = Math.min(r.gy, b.gy) * hs + (h >> 1); P.r(x0 - 1, y0 - 1, r.gx === b.gx ? 2 : s, r.gy === b.gy ? 2 : hs, C.n4); }
    for (const r of this.rooms) { if (!shown(r)) continue; const x = r.gx * s, y = r.gy * hs, cur = r === this.room, col = { shop: C.pu, event: C.mg, chest: C.yel, rest: C.grn, elite: C.org, boss: C.red2, secret: C.cy }[r.type]; P.r(x - 1, y - 1, w + 2, h + 2, cur ? C.white : C.ink).r(x, y, w, h, r.seen ? (r.clear ? C.n5 : C.n4) : C.n2); if (col) P.r(x + (w >> 1) - (big ? 3 : 2), y + (h >> 1) - (big ? 2 : 1), big ? 6 : 4, big ? 5 : 3, col); if (cur && !col) P.r(x + (w >> 1) - 1, y + (h >> 1) - 1, 3, 3, C.white); }
  }
}
