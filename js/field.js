'use strict';
/* What you do on the floor besides walking into a battle: the shootout, floor shocks, pickups,
   the laser vault, the shooting range, the courier drone and fast travel. Extends World (js/world.js). */

/* How each enemy behaves before the cards come out.
   ai: rush = runs at you and pounces, gun = keeps its distance and circles, still = stands its ground
   tough: wear needed to Stagger it   pat: what it shoots, in order   cd: seconds between volleys */
const FOE_MAP = {
  skitter:  { ai: 'rush', sp: 90, lg: 245, tough: 9, cd: 1.9, pat: [['aim', 2, 106], ['fan', 3, 98, .6]] },
  bruiser:  { ai: 'rush', sp: 54, lg: 210, tough: 18, cd: 1.7, pat: [['ring', 14, 78], ['fan', 5, 98, .9]] },
  fusekid:  { ai: 'gun', sp: 50, keep: 92, tough: 11, cd: 1.35, pat: [['lob', 2], ['fan', 3, 104, .5], ['lob', 3]] },
  leech:    { ai: 'gun', sp: 46, keep: 84, tough: 13, cd: 1.2, pat: [['aim', 3, 110], ['fan', 5, 94, .8]] },
  hound:    { ai: 'rush', sp: 88, lg: 250, tough: 12, cd: 2.6, pat: [['fan', 3, 100, .7]] },
  turret:   { ai: 'still', tough: 14, cd: 1.5, pat: [['aim', 4, 118], ['fan', 5, 94, .9]] },
  crane:    { ai: 'gun', sp: 30, keep: 80, tough: 18, cd: 1.8, pat: [['lob', 2], ['fan', 5, 92, 1]] },
  nurse:    { ai: 'gun', sp: 50, keep: 112, tough: 10, cd: 1.7, pat: [['aim', 2, 108]], mend: 1 },
  valet:    { ai: 'gun', sp: 58, keep: 88, tough: 13, cd: 1.4, pat: [['fan', 3, 112, .42], ['aim', 3, 122]], k: 'card' },
  auditor:  { ai: 'gun', sp: 48, keep: 96, tough: 15, cd: 1.7, pat: [['ring', 10, 84], ['fan', 4, 108, .7]] },
  choir:    { ai: 'gun', sp: 28, keep: 84, tough: 20, cd: 2.2, pat: [['spin', 14, 86, .45], ['ring', 12, 76]] },
  golem:    { ai: 'rush', sp: 38, lg: 165, tough: 22, cd: 2, pat: [['ring', 12, 70], ['fan', 5, 88, 1.1]] },
  marla:    { ai: 'gun', sp: 46, keep: 100, tough: 32, cd: 1.1, pat: [['fan', 7, 114, .8], ['aim', 4, 134], ['ring', 14, 82], ['cross', 3, 92]] },
  switchman:{ ai: 'gun', sp: 40, keep: 92, tough: 29, cd: 1.5, pat: [['cross', 4, 96], ['aim', 4, 124], ['ring', 14, 82]] },
  under:    { ai: 'gun', sp: 66, keep: 78, tough: 32, cd: 1.15, pat: [['aim', 3, 126], ['fan', 5, 106, .8], ['ring', 12, 88]] },
  ampere:   { ai: 'still', tough: 46, cd: 1.3, pat: [['ring', 18, 80], ['spin', 24, 88, .42], ['fan', 8, 106, 1.1], ['aim', 5, 128], ['cross', 4, 90]] },
  kiln:     { ai: 'still', tough: 44, cd: 1.5, pat: [['lob', 3], ['ring', 16, 76], ['lob', 4], ['fan', 7, 102, 1.2]] },
  house:    { ai: 'still', tough: 50, cd: 1.4, pat: [['ring', 16, 84], ['spin', 26, 92, .5], ['aim', 5, 130], ['cross', 5, 98]], k: 'die' },
  bouncer:  { ai: 'rush', sp: 60, lg: 200, tough: 16, pat: [['ring', 8, 80]] },
  crook:    { ai: 'rush', sp: 90, lg: 220, tough: 8, k: 'die' },
  koi:      { ai: 'rush', sp: 94, lg: 250, tough: 9, cd: 2, pat: [['fan', 3, 108, .5], ['aim', 2, 116]] },
  claw:     { ai: 'rush', sp: 34, lg: 150, tough: 20, cd: 1.6, pat: [['lob', 3], ['ring', 14, 78]] },
  tout:     { ai: 'gun', sp: 56, keep: 92, tough: 12, cd: 1.35, pat: [['fan', 5, 100, .8], ['aim', 3, 112]], k: 'card' },
  idol:     { ai: 'gun', sp: 48, keep: 96, tough: 32, cd: 1.1, pat: [['spin', 18, 90, .5], ['fan', 6, 106, .9], ['ring', 16, 82], ['aim', 3, 124]] },
  dragon:   { ai: 'still', tough: 46, cd: 1.25, pat: [['fan', 8, 104, 1.1], ['lob', 4], ['spin', 24, 86, .4], ['ring', 18, 80]] },
  lampling: { ai: 'rush', sp: 70, lg: 200, tough: 5 },
  scalpel:  { ai: 'rush', sp: 92, lg: 240, tough: 12, cd: 2.2, pat: [['aim', 3, 120]] },
  vat:      { ai: 'rush', sp: 32, lg: 160, tough: 20, cd: 2, pat: [['lob', 2], ['ring', 10, 72]] },
  runner:   { ai: 'gun', sp: 66, keep: 80, tough: 12, cd: 1.6, pat: [['fan', 3, 108, .5], ['aim', 2, 122]] },
  surgeon:  { ai: 'gun', sp: 50, keep: 86, tough: 29, cd: 1.35, pat: [['fan', 4, 118, .7], ['aim', 4, 128], ['cross', 4, 92]] },
  triage:   { ai: 'still', tough: 44, cd: 1.5, pat: [['spin', 22, 90, .45], ['fan', 7, 106, 1.1], ['cross', 5, 96], ['ring', 16, 80]] },
  clone:    { ai: 'rush', sp: 44, lg: 180, tough: 9 },
  cherub:   { ai: 'gun', sp: 64, keep: 100, tough: 12, cd: 1.5, pat: [['aim', 3, 124], ['ring', 10, 84]] },
  lobby:    { ai: 'rush', sp: 60, lg: 200, tough: 22, cd: 2, pat: [['fan', 5, 104, .9], ['ring', 10, 84]] },
  broker:   { ai: 'gun', sp: 56, keep: 98, tough: 15, cd: 1.5, pat: [['fan', 4, 112, .6], ['aim', 3, 124]], k: 'card' },
  magpie:   { ai: 'gun', sp: 58, keep: 96, tough: 32, cd: 1.2, pat: [['aim', 5, 132], ['lob', 3], ['fan', 6, 108, .9]] },
};
const REUSE = { lift: 1, shop: 1, gun: 1, vend: 1 };              // things that stay usable
const usedUp = e => !!e.use && !!e.room.used[e.use] && !REUSE[e.use];
const RANGE = { time: 20, tiers: [12, 18, 24], aim: 62, n: 34, gap: .54, life: 1.35 };                    // points for bronze, silver, gold; auto-aim only helps this close
const near2 = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;

Object.assign(World.prototype, {
  initField() {
    Object.assign(this, { shots: [], bombs: [], later: [], drops: [], waves: [], rg: null, cour: null, red: 0, wakeT: -1, hold: false });
    const rr = new RNG(this.run.seed * 17 + this.run.floor * 97);
    for (const r of this.rooms) { r.plates = []; r.hits = 0; if (r.type === 'vault') this.vaultPlates(r); else { const n = { norm: rr.int(2, 4), elite: 3, easy: 1, boss: 3 }[r.type] || 0; for (let i = 0; i < n; i++) this.layPlate(r, rr); } }
  },
  gun() { return GUNS[this.run.gun] || GUNS.side; },
  sip(d) { return !!(this.run.drinks && this.run.drinks[d]); },
  heat() { return (FIELD.heat[this.run.stakes] || 1) * (this.run.floor === 3 ? 1.08 : 1); },
  hitDmg() { return Math.max(1, FIELD.hit[this.run.floor] + ({ low: -1, high: 1 }[this.run.stakes] || 0)); },

  /* ----- floor shocks: strips of plating that cycle off, humming, live ----- */
  layPlate(r, rr) {
    for (let q = 0; q < 60; q++) {
      const [w, h] = rr.pick([[3, 1], [1, 3], [2, 2], [4, 1]]), x = r.x + rr.int(1, r.w - 1 - w), y = r.y + rr.int(1, r.h - 1 - h); let ok = true;
      for (let j = -1; j <= h && ok; j++) for (let i = -1; i <= w; i++) { const tx = x + i, ty = y + j, inn = i >= 0 && j >= 0 && i < w && j < h; if (this.tile(tx, ty) !== 1 && inn) ok = false; if (inn && ((Math.abs(tx - r.cx) < 2 && (ty < r.y + 2 || ty > r.y + r.h - 3)) || (Math.abs(ty - r.cy) < 2 && (tx < r.x + 2 || tx > r.x + r.w - 3)))) ok = false; }
      const X = x * T, Y = y * T; if (!ok || this.ents.some(e => e.x + e.bw > X - 2 && e.x - e.bw < X + w * T + 2 && e.y > Y - 2 && e.y - e.bh < Y + h * T + 2) || r.plates.some(p => X < p.x + p.w + T && X + w * T > p.x - T && Y < p.y + p.h + T && Y + h * T > p.y - T)) continue;
      r.plates.push({ x: X, y: Y, w: w * T, h: h * T, ph: rr.next() * 3.4 }); return;
    }
  },
  /* three pads in three corners unlock the case, and each one speeds the lasers up */
  vaultPlates(r) { const rr = new RNG(this.run.seed + r.i * 53 + this.run.floor); r.pads = rr.shuffle([[-1, -1], [1, -1], [-1, 1], [1, 1]]).slice(0, 3).map(([a, b]) => ({ x: r.cx * T + 8 + a * 104, y: r.cy * T + 10 + b * 68, on: !!r.used.vault })); this.vaultStrips(r); },
  padsOn(r) { return r.pads.filter(q => q.on).length; },
  vaultStrips(r) { const X = r.cx * T, Y = r.cy * T; r.plates = [[-1, -4, 3, 1, 0], [-1, 4, 3, 1, 0], [-5, -1, 1, 3, 1.7], [5, -1, 1, 3, 1.7]].map(([a, b, w, h, ph]) => ({ x: X + a * T, y: Y + b * T, w: w * T, h: h * T, ph })); },
  hot(r) { return r.type === 'vault' ? r === this.room && !r.used.vault : r === this.locked; },
  plateState(p) { const v = (this.time + p.ph) % 3.4; return v < 1.8 ? 0 : v < 2.6 ? 1 : 2; },
  onPlate(p, x, y) { return x > p.x - 3 && x < p.x + p.w + 3 && y > p.y - 1 && y < p.y + p.h + 3; },

  /* ----- your gun ----- */
  shoot() {
    const p = this.p, G = this.gun(), n = G.pel || 1; p.cd = G.cd; p.kick = 1; p.sw = -(p.sw || 1); const own = this.run.gun === 'side' && { tavi: 'swing', rook: 'jab' }[this.run.hero]; const c = Math.cos(p.aim), s = Math.sin(p.aim);
    for (let i = 0; i < n; i++) { const a = p.aim + (n > 1 ? (i / (n - 1) - .5) * G.arc + (Math.random() - .5) * .08 : 0) + (Math.random() - .5) * (G.jit || 0), v = G.v * (n > 1 ? .85 + Math.random() * .3 : 1); this.bolts.push({ x: p.x + c * 11, y: p.y - 8 + s * 9, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: G.life, G, own, seen: [] }); }
    this.fl.push({ x: p.x + c * 14, y: p.y - 8 + s * 12, r: G.blast || G.pierce ? 74 : 54, c: G.col, t: .09, m: .09 }); SFX.play({ scatter: 'scatter', smg: 'smg', rail: 'rail', thump: 'thump' }[this.run.gun] || own || 'shoot');
  },
  targets() {
    const L = []; for (const f of this.foes) if (f.room === this.locked) L.push({ x: f.x, y: f.y - 6, f, w: f.down ? 90 : f.broke ? 60 : 0 }); if (this.rg) for (const q of this.rg.list) if (q.k !== 'no' && q.up) L.push({ x: q.x, y: q.y - 8, w: 0 }); if (this.cour && this.cour.hp > 0) L.push({ x: this.cour.x, y: this.cour.y - 20, w: 0 }); return L;
  },
  /* aim at the nearest thing worth shooting, like the genre's auto-aim */
  autoTarget() { const p = this.p; let b = null, bd = this.rg ? RANGE.aim : 190; for (const q of this.targets()) { const d = Math.hypot(q.x - p.x, q.y - p.y) + q.w; if (d < bd) { bd = d; b = q; } } if (!b) { bd = 46; for (const e of this.ents) if (e.brk) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; b = e; } } } return b; },
  updateBolts(dt) {
    for (const b of this.bolts) {
      const G = b.G; b.t -= dt; if (G.home) { let t = null, bd = 100; for (const q of this.targets()) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < bd) { bd = d; t = q; } } if (t) { const a = Math.atan2(b.vy, b.vx); let d = Math.atan2(t.y - b.y, t.x - b.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const n = a + clamp(d, -G.home * dt, G.home * dt); b.vx = Math.cos(n) * G.v; b.vy = Math.sin(n) * G.v; } }
      b.x += b.vx * dt; b.y += b.vy * dt; let hit = false, stop = false;
      for (const f of this.foes) if (!hit && f.room === this.locked && !b.seen.includes(f) && Math.abs(b.x - f.x) < sprite(f.id).w / 2 && b.y < f.y + 2 && b.y > f.y - sprite(f.id).h) { hit = true; b.seen.push(f); if (!G.blast) this.wear(f, G.pw * (f.st === 'idle' ? 2 : 1)); }
      const c = this.cour; if (!hit && c && c.hp > 0 && !b.seen.includes(c) && Math.abs(b.x - c.x) < 13 && Math.abs(b.y - (c.y - 20)) < 12) { hit = true; b.seen.push(c); this.hitCourier(G.pw); }
      if (this.rg) for (const q of this.rg.list) if (!hit && q.up && !b.seen.includes(q) && Math.abs(b.x - q.x) < 9 && b.y < q.y + 2 && b.y > q.y - 22) { hit = true; b.seen.push(q); this.hitTarget(q); }
      for (const e of this.ents) if (!hit && e.bw && Math.abs(b.x - e.x) < e.bw + 1 && b.y + 6 > e.y - e.bh - 6 && b.y + 6 < e.y + 3) { hit = stop = true; if (e.brk) this.smash(e); }
      const s = !hit && this.solid(b.x, b.y + 7, 1, 1, true); if (s) { hit = stop = true; if (s.crack) this.openCrack(s); }
      if (hit) this.burst(b.x, b.y, [C.yel3, G.col], 4, 50); if (hit && !(G.pierce && !stop)) b.t = 0; if (G.blast && b.t <= 0) this.blast(b.x, b.y + 7, G.blast, G.pw, 1);
    } this.bolts = this.bolts.filter(b => b.t > 0);
  },
  /* shooting an enemy wears it down; a full bar Staggers it */
  wear(f, n) {
    const M = FOE_MAP[f.id]; if (!(f.nf > this.time)) { f.hitT = .05; f.nf = this.time + .2; } if (f.st === 'idle') this.wake(f); if (f.broke) return; f.w = Math.min(M.tough, (f.w || 0) + n); if (f.w < M.tough) return;
    f.broke = f.down = true; f.wind = f.lunge = f.chg = 0; f.stun = f.big ? FIELD.stunBig : FIELD.stun; f.fx = this.gun().fx; this.text(f.x, f.y - sprite(f.id).h - 16, 'STAGGERED', C.yel3); SFX.play('stagger'); this.shakeT = .15; this.burst(f.x, f.y - 10, [C.yel, C.white, C.org], 12, 90); this.fl.push({ x: f.x, y: f.y - 10, r: 80, c: '#ffe08a', t: .3, m: .3 }); this.g.job('stagger'); this.g.floorTip('down');
    if (!f.room.sweep && this.foes.every(q => q.room !== f.room || q.broke)) { f.room.sweep = 1; this.g.job('sweep'); setTimeout(() => this.text(this.p.x, this.p.y - 40, 'ALL DOWN', C.grn3), 350); }
  },
  /* what the shootout did to one enemy, for the battle */
  prep(f) { const M = FOE_MAP[f.id]; return { cut: (f.w || 0) / M.tough * (f.big ? FIELD.wearBig : FIELD.wear), fx: f.broke ? f.fx : null }; },
  blast(x, y, r, pw, mine) {
    this.waves.push({ x, y, r, t: .32, m: .32 }); this.fl.push({ x, y: y - 6, r: r * 2.6, c: '#ff8a3a', t: .45, m: .45 }); this.burst(x, y - 4, [C.org, C.yel, C.red2], mine ? 14 : 24, mine ? 100 : 130); SFX.play('boom'); this.shakeT = Math.max(this.shakeT, mine ? .12 : .25);
    for (const f of this.foes) if (f.room === this.locked && Math.hypot(f.x - x, (f.y - 5 - y) * 1.2) < r + 6) { this.wear(f, pw); if (!mine) { f.stun = Math.max(f.stun || 0, .8); this.g.job('shock'); } }
    if (this.cour && this.cour.hp > 0 && Math.hypot(this.cour.x - x, this.cour.y - y) < r + 6) this.hitCourier(pw); if (this.rg) for (const q of this.rg.list) if (q.up && q.k !== 'no' && Math.hypot(q.x - x, q.y - y) < r) this.hitTarget(q);
    for (const o of this.ents.slice()) if (o.brk && Math.hypot(o.x - x, o.y - y) < r * .8) setTimeout(() => this.smash(o), 90); if (!mine && Math.hypot(this.p.x - x, this.p.y - y) < r * .6) this.hurtP(this.hitDmg() + 1);
  },
  smash(e) {
    if (!this.ents.includes(e)) return; this.ents.splice(this.ents.indexOf(e), 1); e.room.used[e.key] = 1; if (e.k === 'barrel') { this.blast(e.x, e.y, 46, 4); return; }
    this.burst(e.x, e.y - 6, ['#646052', '#938d78', '#5c2520'], 10, 70); SFX.play('crate'); const v = this.g.rng.next(); if (v < .5) for (let i = this.g.rng.int(1, 3); i > 0; i--) this.drop(e.x, e.y - 4, 'chit', 2); else if (v < .66) this.drop(e.x, e.y - 4, 'hp', 3); else if (v < .7) this.drop(e.x, e.y - 4, 'stim', 1);
  },
  drop(x, y, k, v) { const a = Math.random() * 6.28, s = 30 + Math.random() * 40; this.drops.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7, k, v, t: 0 }); },
  take(d) { const G = this.g; d.got = true; if (d.k === 'chit') { const n = G.chits(d.v, true); this.text(this.p.x, this.p.y - 26, '+' + n, C.yel); } else if (d.k === 'hp') { const n = G.heal(d.v); if (n) this.text(this.p.x, this.p.y - 26, '+' + n, C.grn); } else G.addStim(); },
  grab() { for (const d of this.drops) if (!d.got) this.take(d); this.drops = []; },
  hurtP(n) { const p = this.p; if (p.safe > 0 || p.dash > 0 || this.busy) return false; p.safe = .85; this.red = .4; this.shakeT = .22; if (this.room) this.room.hits++; this.g.fieldHurt(n, true); this.text(p.x, p.y - 30, '-' + n, C.red3); this.burst(p.x, p.y - 8, [C.red2, C.red3], 8, 80); return true; },

  /* ----- enemies on the floor ----- */
  wake(f) { if (f.st !== 'idle') return; f.st = 'alert'; f.tm = f.big ? .7 : .45; f.fire = .5 + Math.random() * .7; f.sd = Math.random() < .5 ? 1 : -1; SFX.play('alert'); if (this.wakeT < 0) this.wakeT = .55; },
  spot(R) { return [R.cx * T + 8 + Math.sin(this.time * .45 + R.i) * R.w * 6.4, R.cy * T + 8 + Math.sin(this.time * .71 + R.i * 2) * R.h * 5.6]; },
  contact(f, how) { const p = this.p; if (this.busy || (p.safe > 0 && p.dash <= 0)) return; this.busy = true; this.grab(); this.shots = []; this.bombs = []; this.later = []; this.g.startFight(f.room, f, how); },
  updateFoes(dt) {
    const p = this.p, R = this.locked; if (!R) { for (const f of this.foes) f.moving = false; return; } const L = this.foes.filter(f => f.room === R), age = this.time - this.lockT, shy = this.sip('mint') ? .5 : 1, heat = this.heat(), k0 = Math.min(1, dt * 9); this.pvx = (this.pvx || 0) + ((p.x - (this.plx ?? p.x)) / dt - (this.pvx || 0)) * k0; this.pvy = (this.pvy || 0) + ((p.y - (this.ply ?? p.y)) / dt - (this.pvy || 0)) * k0; this.plx = p.x; this.ply = p.y;
    if (this.wakeT >= 0 && (this.wakeT -= dt) < 0) { this.wakeT = -1; L.forEach(f => { if (f.st === 'idle') { f.st = 'alert'; f.tm = .3 + Math.random() * .3; f.fire = .6 + Math.random(); f.sd = Math.random() < .5 ? 1 : -1; } }); }
    if (R.type !== 'boss' && L.every(f => f.st === 'idle') && age > .7 && p.dash <= 0) { const [x, y] = this.spot(R); if (Math.hypot(p.x - x, (p.y - y) * 1.45) < 44 * shy) { this.text(p.x, p.y - 34, 'SPOTTED', C.red3); L.forEach(f => this.wake(f)); this.wakeT = -1; } }
    for (const f of L) {
      const M = FOE_MAP[f.id], d = Math.hypot(p.x - f.x, p.y - f.y) || 1, hw = Math.min(12, sprite(f.id).w / 3), ux = (p.x - f.x) / d, uy = (p.y - f.y) / d; f.tm -= dt; f.moving = false; f.hitT = Math.max(0, (f.hitT || 0) - dt);
      if (d < hw + 9 && Math.abs(p.y - f.y) < 13) { if (p.dash > 0 || f.down) { this.contact(f, f.st === 'idle' || f.down ? 'strike' : 'normal'); if (this.busy) return; } else if (p.safe <= 0) { this.contact(f, f.lunge > 0 ? 'jumped' : 'normal'); return; } }
      if (f.stun > 0) { f.stun -= dt; if (f.stun <= 0) { if (f.down) SFX.play('alert'); f.down = false; f.st = 'chase'; f.tm = .8; f.fire = 1; } continue; }
      if (f.st === 'idle') {
        const facing = (p.x < f.x) === f.left; if (age > (f.big ? 1.6 : .5) && p.safe <= 0 && (f.big ? d < 120 * shy || age > 4 : d < 42 * shy || (facing && d < 112 * shy && Math.abs(p.y - f.y) < 62))) { this.wake(f); continue; }
        if (f.big) { f.left = p.x < f.x; continue; } if (f.tm <= 0) { f.tm = 1 + Math.random() * 1.6; if (Math.random() < .55) { const a = Math.random() * 6.28; f.vx = Math.cos(a) * 22; f.vy = Math.sin(a) * 22; f.left = f.vx < 0; } else f.vx = f.vy = 0; }
        if (f.vx || f.vy) { f.moving = true; if (this.move(f, f.vx * dt, f.vy * dt, 7, 5)) { f.vx *= -1; f.vy *= -1; f.left = f.vx < 0; } } continue;
      }
      f.left = p.x < f.x; if (f.st === 'alert') { if (f.tm <= 0) { f.st = 'chase'; f.tm = 1; } continue; }
      if (M.mend && (f.mt = (f.mt || 3) - dt) <= 0) { f.mt = 3.4; const o = L.filter(q => q !== f && q.w > 0 && !q.broke).sort((a, b) => b.w - a.w)[0]; if (o) { o.w = Math.max(0, o.w - 2.5); this.text(o.x, o.y - sprite(o.id).h - 12, 'MENDED', C.grn); this.beam = { a: f, b: o, t: .4 }; SFX.play('heal'); } }
      if (M.pat && !(f.lunge > 0) && !(f.wind > 0)) { if (f.chg > 0) { f.chg -= dt; if (f.chg <= 0) { this.volley(f, M.pat[(f.pi = (f.pi || 0) + 1) % M.pat.length], M); f.fire = M.cd / heat * (.85 + Math.random() * .3) * (L.length > 2 ? 1.25 : 1); } if (M.ai !== 'gun') continue; } else if ((f.fire -= dt) <= 0) f.chg = .42; }
      let mx = 0, my = 0, sp = M.sp || 0; if (M.ai === 'still') continue;
      if (M.ai === 'rush') { const l = f.lunge > 0; if (l) f.lunge -= dt; else { f.wind = Math.max(0, (f.wind || 0) - dt); if (f.wind > 0) { if (f.wind - dt <= 0) { f.lunge = .28; f.ldx = ux; f.ldy = uy; } continue; } if (d < 56 && f.tm <= 0) { f.wind = .4; f.tm = 1.9; } } sp = l ? M.lg : sp; mx = l ? f.ldx : ux; my = l ? f.ldy : uy; }
      else { if ((f.st2 = (f.st2 || 0) - dt) <= 0) { f.st2 = 1.1 + Math.random() * 1.3; f.sd = -f.sd || 1; } const k = d > M.keep + 16 ? 1 : d < M.keep - 24 ? -1 : 0; mx = ux * k - uy * f.sd * .75; my = uy * k + ux * f.sd * .75; const l = Math.hypot(mx, my) || 1; mx /= l; my /= l; if (f.chg > 0) sp *= .3; }
      for (const o of L) if (o !== f) { const q = Math.hypot(o.x - f.x, o.y - f.y); if (q < 24 && q > 0) { mx += (f.x - o.x) / q * .5; my += (f.y - o.y) / q * .5; } } f.moving = true; if (this.move(f, mx * sp * dt, my * sp * dt, 7, 5) && M.ai === 'gun') { f.sd = -f.sd; f.st2 = 1; }
    }
  },
  /* one volley. Every shot leaves from about ankle height so it meets walls and crates where you would expect */
  volley(f, [k, n, sp, x], M) {
    const p = this.p, c = FOE_GLOW[f.id] || '#ff4254', hot = Math.sqrt(this.heat()); if (sp) sp *= hot;
    /* lead: aim where you are running to, not where you are */
    const at = (lead = 0) => { const d = Math.hypot(p.x - f.x, p.y - f.y), q = lead && sp ? Math.min(.9, d / sp) * lead : 0; return Math.atan2(p.y - 6 + (this.pvy || 0) * q - (f.y - 8), p.x + (this.pvx || 0) * q - f.x); }, go = (a, v = sp) => { if (this.shots.length < 170) this.shots.push({ x: f.x + Math.cos(a) * 8, y: f.y - 8 + Math.sin(a) * 5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 4.2, c, k: M.k }); }, wait = (t, fn) => this.later.push({ t, f, fn });
    SFX.play('foeshot'); this.fl.push({ x: f.x, y: f.y - 10, r: 46, c, t: .15, m: .15 });
    if (k === 'aim') for (let i = 0; i < n; i++) wait(i * .15, () => go(at(i % 2 || n === 1 ? FIELD.lead : 0))); if (k === 'fan') { const a = at(f.pi % 4 < 2 ? FIELD.lead * .6 : 0); for (let i = 0; i < n; i++) go(a + (i / (n - 1) - .5) * x); } if (k === 'ring') { const a = at() + (f.pi % 2 ? Math.PI / n : 0); for (let i = 0; i < n; i++) go(a + i / n * 6.283); }
    if (k === 'spin') { const a = at() + .8; for (let i = 0; i < n; i++) wait(i * .085, () => { go(a + i * x); go(a + i * x + Math.PI); }); } if (k === 'cross') { const a = at(); for (let j = 0; j < 3; j++) wait(j * .26, () => { for (let i = 0; i < n; i++) go(a + j * .3 + i / n * 6.283); }); }
    if (k === 'lob') for (let i = 0; i < n; i++) wait(i * .2, () => { const a = Math.random() * 6.28, r = i ? 26 + Math.random() * 26 : 0; this.bombs.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, x0: f.x, y0: f.y - 16, t: 1, m: 1 }); });
  },

  /* ----- everything else that ticks ----- */
  updateField(dt) {
    const p = this.p, R = this.room, G = this.g; this.red = Math.max(0, this.red - dt); if (this.beam && (this.beam.t -= dt) <= 0) this.beam = null;
    for (const q of this.later) { q.t -= dt; if (q.t <= 0 && !q.f.down && !(q.f.stun > 0) && this.locked) q.fn(); } this.later = this.later.filter(q => q.t > 0 && !q.f.down);
    for (const s of this.shots) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; if (Math.hypot(s.x - p.x, s.y - (p.y - 6)) < 6.5 && this.hurtP(this.hitDmg())) s.t = 0; else if (this.solid(s.x, s.y + 6, 1, 1)) { s.t = 0; this.burst(s.x, s.y, [s.c], 2, 30); } } this.shots = this.shots.filter(s => s.t > 0);
    for (const b of this.bombs) { b.t -= dt; if (b.t <= 0) { this.waves.push({ x: b.x, y: b.y, r: 25, t: .3, m: .3 }); this.fl.push({ x: b.x, y: b.y, r: 80, c: '#ff8a3a', t: .35, m: .35 }); this.burst(b.x, b.y - 4, [C.org, C.yel], 12, 90); SFX.play('crate'); if (Math.hypot(p.x - b.x, (p.y - b.y) * 1.25) < 25) this.hurtP(this.hitDmg()); } } this.bombs = this.bombs.filter(b => b.t > 0); for (const w of this.waves) w.t -= dt; this.waves = this.waves.filter(w => w.t > 0);
    if (R && this.hot(R)) for (const q of R.plates) { const st = this.plateState(q); if (st === 2) { if (q.st !== 2) { q.done = []; SFX.play('zap'); } if (this.onPlate(q, p.x, p.y)) this.zapP(R); for (const f of this.foes) if (f.room === R && !q.done.includes(f) && this.onPlate(q, f.x, f.y - 2)) { q.done.push(f); f.stun = Math.max(f.stun || 0, .7); this.wear(f, 2.5); this.text(f.x, f.y - 30, 'ZAP', C.cy3); G.job('shock'); } } q.st = st; }
    if (R && R.type === 'vault' && this.hot(R)) { R.lt = (R.lt || 0) + dt * (.86 + this.run.floor * .07 + this.padsOn(R) * .24); for (const q of R.pads) if (!q.on && Math.hypot(p.x - q.x, p.y - q.y) < 13) { q.on = true; p.safe = Math.max(p.safe, .7); SFX.play('settle', this.padsOn(R) * 3); this.text(q.x, q.y - 26, this.padsOn(R) + '/3', C.grn3); if (this.padsOn(R) === 3) { G.toast('The case is unlocked', C.grn3); SFX.play('gate'); } } const a0 = Math.atan2(p.y - 4 - (R.cy * T + 8), p.x - (R.cx * T + 8)), d = Math.hypot(p.x - (R.cx * T + 8), p.y - 4 - (R.cy * T + 8)); for (const b of this.lasers(R)) if (d > b.r0 && d < b.r1 && Math.abs(Math.atan2(Math.sin(a0 - b.a), Math.cos(a0 - b.a))) * d < 4.5) this.zapP(R); }
    for (const d of this.drops) { d.t += dt; if (d.t < .3) { this.move(d, d.vx * dt, d.vy * dt, 2, 2); continue; } const l = Math.hypot(p.x - d.x, p.y - 4 - d.y) || 1; if (l < 9) { this.take(d); continue; } if (l < 54 || d.t > 3) { d.x += (p.x - d.x) / l * 190 * dt; d.y += (p.y - 4 - d.y) / l * 190 * dt; } } this.drops = this.drops.filter(d => !d.got);
    this.updateRange(dt); this.updateCourier(dt); G.payJob();
  },

  /* ----- the laser vault: three seals, and every shock breaks one ----- */
  lasers(r) {
    const two = this.run.floor > 1 || this.padsOn(r) > 0, t = r.lt || 0, hw = r.w * 8 - 5, hh = r.h * 8 - 5, L = [], arm = (a, r0, r1) => { const m = Math.min(r1, hw / Math.max(.01, Math.abs(Math.cos(a))), hh / Math.max(.01, Math.abs(Math.sin(a)))); if (m > r0) L.push({ a, r0, r1: m }); };
    for (let i = 0; i < 3; i++) arm(t + i / 3 * 6.283, 15, two ? 72 : 118); if (two) for (let i = 0; i < 3; i++) arm(-t * .9 + .5 + i / 3 * 6.283, 60, 122); return L;
  },
  seals(r) { return r.used.seals == null ? 3 : r.used.seals; },
  zapP(r) { if (!this.hurtP(this.hitDmg())) return; if (r.type !== 'vault') return; r.used.seals = Math.max(0, this.seals(r) - 1); this.text(r.cx * T + 8, r.cy * T - 26, r.used.seals ? 'SEAL LOST' : 'SEALS GONE', C.red3); SFX.play('shatter'); },

  /* ----- the shooting range: twenty seconds of pop-up targets ----- */
  startRange(r) { const rr = new RNG(this.g.rng.int(1, 1e9)), S = []; for (let i = 0; i < RANGE.n; i++) S.push({ at: 1 + i * RANGE.gap, k: i % 4 === 2 ? 'no' : i % 7 === 5 ? 'gold' : 'std' }); this.rg = { r, t: 0, score: 0, S, list: [], rr }; this.p.safe = 0; SFX.play('gate'); },
  updateRange(dt) {
    const q = this.rg; if (!q) return; q.t += dt; if (this.room !== q.r) { this.rg = null; this.g.toast('You left the range'); return; } const r = q.r, p = this.p;
    while (q.S.length && q.S[0].at <= q.t) { const s = q.S.shift(); for (let i = 0; i < 40; i++) { const a = q.rr.next() * 6.283, x = r.cx * T + 8 + Math.cos(a) * (r.w * 8 - 26), y = r.cy * T + 12 + Math.sin(a) * (r.h * 8 - 24); if ((i < 30 && Math.hypot(x - p.x, y - p.y) < 66) || this.solid(x, y, 9, 8) || q.list.some(o => o.up && near2(o, { x, y }, 34))) continue; q.list.push({ x, y, k: s.k, t: 0, life: RANGE.life - q.t * .02, up: true, vx: (s.k === 'gold' ? 56 : q.t > 5 && q.rr.chance(.6) ? 36 : 0) * (q.rr.chance(.5) ? 1 : -1) }); SFX.play('tick'); break; } }
    for (const o of q.list) { o.t += dt; if (o.up && o.vx) { if (this.solid(o.x + o.vx * dt, o.y, 9, 6)) o.vx *= -1; else o.x += o.vx * dt; } if (o.up && o.t > o.life) { o.up = false; o.t = 0; } } q.list = q.list.filter(o => o.up || o.t < .25);
    if (q.t >= RANGE.time) { this.rg = null; SFX.play('gate'); this.g.rangeDone(r, q.score); }
  },
  hitTarget(o) { const n = { std: 1, gold: 3, no: -2 }[o.k]; o.up = false; o.t = 0; this.rg.score = Math.max(0, this.rg.score + n); this.text(o.x, o.y - 26, (n > 0 ? '+' : '') + n, n > 0 ? C.yel3 : C.red3); SFX.play(n > 0 ? 'coin' : 'bad'); this.burst(o.x, o.y - 12, n > 0 ? [C.red2, C.white, C.yel] : ['#2fd6c4', C.white], 10, 80); },

  /* ----- the courier drone: crosses rooms you have cleared, runs when it sees you ----- */
  lanes(r) { return r.links.map(i => this.rooms[i]).filter(q => q.clear && !['secret', 'boss', 'vault', 'range'].includes(q.type)); },
  callCourier() {
    const r0 = this.room, run = this.run; if (run.cour === run.floor || this.cour || !r0) return; const D = new Map([[r0, 0]]), q = [r0]; while (q.length) { const a = q.shift(); for (const b of this.lanes(a)) if (!D.has(b)) { D.set(b, D.get(a) + 1); q.push(b); } } D.delete(r0); if (!D.size) return;
    const r = [...D.keys()].sort((a, b) => D.get(b) - D.get(a))[0]; this.cour = { x: r.cx * T + 8, y: r.cy * T + 8, from: r, to: null, hp: 13, t: 55, wait: 1.2, ph: 0, cd: 0 }; this.g.toast('A courier drone is crossing this floor. Shoot it down!', C.cy3); SFX.play('alert'); this.g.floorTip('cour');
  },
  updateCourier(dt) {
    const c = this.cour; if (!c) return; const p = this.p; c.t -= dt; c.hitT = Math.max(0, (c.hitT || 0) - dt); c.cd -= dt; if (c.t <= 0) { this.cour = null; this.run.cour = this.run.floor; this.g.toast('The courier got away'); return; } if (this.locked) return;
    const d = Math.hypot(p.x - c.x, p.y - c.y), scared = d < 125; if (scared && !c.saw) { c.saw = true; SFX.play('alert'); this.text(c.x, c.y - 40, '!', C.red3); }
    if (!c.to) { c.wait -= dt * (scared ? 4 : 1); if (c.wait > 0) return; const L = this.lanes(c.from); if (!L.length) { c.wait = 1; return; } const ang = q => { const a = Math.atan2(q.cy - c.from.cy, q.cx - c.from.cx), b = Math.atan2(p.y - c.y, p.x - c.x); return Math.cos(a - b); }; c.to = scared || L.length < 2 ? L.sort((a, b) => ang(a) - ang(b))[0] : this.g.rng.pick(L.filter(q => q !== c.last)); }
    const tx = c.to.cx * T + 8, ty = c.to.cy * T + 8, l = Math.hypot(tx - c.x, ty - c.y) || 1, sp = scared ? 104 : 54; c.left = tx < c.x - 1; if (scared && c.cd <= 0 && (p.x - c.x) * (tx - c.x) + (p.y - c.y) * (ty - c.y) > 0 && d < 70) { c.cd = 1.6; [c.from, c.to] = [c.to, c.from]; return; }
    if (l < 3) { c.last = c.from; c.from = c.to; c.to = null; c.wait = 1.8; } else { c.x += (tx - c.x) / l * sp * dt; c.y += (ty - c.y) / l * sp * dt; }
  },
  hitCourier(n) { const c = this.cour; c.hp -= n; if (!(c.nf > this.time)) { c.hitT = .05; c.nf = this.time + .2; } SFX.play('tick'); if (c.hp > 0) return; this.cour = null; this.run.cour = this.run.floor; this.burst(c.x, c.y - 18, [C.org, C.yel, '#46e6f5'], 26, 130); this.fl.push({ x: c.x, y: c.y - 12, r: 120, c: '#ffb23e', t: .5, m: .5 }); SFX.play('boom'); this.shakeT = .25; for (let i = 0; i < 8; i++) this.drop(c.x, c.y, 'chit', 5); this.g.job('courier'); this.g.courierDown(); },

  /* ----- fast travel from the big map ----- */
  canTravel(r) { return !this.locked && !this.rg && !this.busy && r && r.seen && r.clear; },
  travel(r) { this.grab(); const s = this.freeSpot(r), p = this.p; p.x = s.x; p.y = s.y; p.safe = 1; this.cam.x = p.x; this.cam.y = p.y; this.room = r; this.bolts = []; },

  /* ===== drawing ===== */
  fieldLights(L, cx, cy, t) {
    for (const r of this.rooms) if (r.seen && this.hot(r)) for (const q of r.plates) { const s = this.plateState(q); if (s) L.add(q.x + q.w / 2 - cx, q.y + q.h / 2 - cy, Math.max(q.w, q.h) * (s === 2 ? 1.15 : .7), s === 2 ? '#46d6ff' : '#ffb23e', s === 2 ? .7 + Math.random() * .3 : .28); }
    let n = 0; for (const s of this.shots) if (n++ < 60) L.add(s.x - cx, s.y - cy, 20, s.c, .7); for (const d of this.drops) L.add(d.x - cx, d.y - cy, 16, d.k === 'chit' ? '#ffb23e' : d.k === 'hp' ? '#4fe07a' : '#46e6f5', .6); for (const r of this.rooms) if (r.seen && r.pads) for (const q of r.pads) L.add(q.x - cx, q.y - cy, 30, q.on ? '#4fe07a' : '#ff5a6a', .5); if (this.cour) L.add(this.cour.x - cx, this.cour.y - 18 - cy, 52, '#46e6f5', .6);
    for (const b of this.bombs) L.add(b.x - cx, b.y - cy, 34, '#ff7a22', .35 + (1 - b.t / b.m) * .4); const R = this.room; if (R && R.type === 'vault' && this.hot(R)) for (const b of this.lasers(R)) for (let i = 0; i < 4; i++) { const d = lerp(b.r0, b.r1, (i + .5) / 4); L.add(R.cx * T + 8 + Math.cos(b.a) * d - cx, R.cy * T + 8 + Math.sin(b.a) * d - cy, 24, '#ff2f45', .5); } if (this.rg) for (const o of this.rg.list) if (o.up) L.add(o.x - cx, o.y - 10 - cy, 30, o.k === 'no' ? '#2fd6c4' : '#ffd9a0', .7);
  },
  /* painted on the floor, under everyone's feet */
  floorFx(P, g, t) {
    for (const r of this.rooms) if (r.seen) for (const q of r.plates) {
      const s = this.hot(r) ? this.plateState(q) : 0; P.r(q.x + .5, q.y + .5, q.w - 1, q.h - 1, '#0b0d13').r(q.x + 1, q.y + 1, q.w - 2, q.h - 2, '#262c3a').r(q.x + 1, q.y + 1, q.w - 2, .5, '#4b5670'); for (let y = 0; y < q.h; y += T) for (let x = 0; x < q.w; x += T) { P.r(q.x + x + 2, q.y + y + 2, 12, 12, '#161a24').r(q.x + x + 3, q.y + y + 4, 10, 1, '#7a4a26').r(q.x + x + 3, q.y + y + 7.5, 10, 1, '#7a4a26').r(q.x + x + 3, q.y + y + 11, 10, 1, '#7a4a26'); }
      for (let i = 0; i < q.w; i += 4) P.r(q.x + i + .5, q.y + q.h - 1.5, 2, 1, '#c98a26').r(q.x + i + .5, q.y + .5, 2, 1, '#c98a26'); if (s === 1 && Math.floor(t * 12) % 2) { g.globalAlpha = .3; P.r(q.x + 1, q.y + 1, q.w - 2, q.h - 2, '#ffb23e'); g.globalAlpha = 1; } if (s === 2) { g.globalAlpha = .4; P.r(q.x + 1, q.y + 1, q.w - 2, q.h - 2, '#2a9ad8'); g.globalAlpha = 1; }
    }
    for (const r of this.rooms) if (r.seen && r.pads) for (const q of r.pads) { const c = q.on ? '#4fe07a' : '#ff5a6a'; P.r(q.x - 10, q.y - 7, 20, 14, '#0b0d13').r(q.x - 9, q.y - 6, 18, 12, '#2a3040').r(q.x - 9, q.y - 6, 18, 1, '#56617c').r(q.x - 7, q.y - 4, 14, 8, q.on ? '#14401f' : '#3a1018'); g.globalAlpha = q.on ? 1 : .6 + Math.sin(t * 6) * .4; P.r(q.x - 6, q.y - 3, 12, 1, c).r(q.x - 6, q.y + 2, 12, 1, c).r(q.x - 6, q.y - 3, 1, 6, c).r(q.x + 5, q.y - 3, 1, 6, c).r(q.x - 1.5, q.y - 1, 3, 2, c); g.globalAlpha = 1; }
    const R = this.room; if (R && !R.clear && R.type !== 'boss' && this.locked === R) { const [x, y] = this.spot(R), on = this.foes.some(f => f.room === R && f.st !== 'idle'), k = this.sip('mint') ? .5 : 1; if (!on) for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283 + t * .5; g.globalAlpha = .75; P.r(x + Math.cos(a) * 38 * k - .5, y + Math.sin(a) * 26 * k - .5, 1.5, 1, i % 2 ? '#ffd9d9' : '#ff5a6a'); } g.globalAlpha = 1; }
    for (const b of this.bombs) { const k = 1 - b.t / b.m; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; P.r(b.x + Math.cos(a) * 25 - .5, b.y + Math.sin(a) * 20 - .5, 1.5, 1, '#ff5a2a'); if (i % 2) P.r(b.x + Math.cos(a) * 25 * k - .5, b.y + Math.sin(a) * 20 * k - .5, 1.5, 1, '#ffd36a'); } }
    for (const w of this.waves) { const k = 1 - w.t / w.m; g.globalAlpha = w.t / w.m; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; P.r(w.x + Math.cos(a) * w.r * k - 1, w.y + Math.sin(a) * w.r * .8 * k - 1, 2.5, 2, i % 3 ? '#ffb23e' : '#fff2b0'); } g.globalAlpha = 1; }
  },
  fieldSprites(Q, g, P, put, t, fr) {
    const c = this.cour; if (c) Q.push({ y: c.y + 6, d: () => { shadow(g, c.x, c.y, 8); if (c.t > 10 || Math.floor(t * 8) % 2) put('courier', c.x, c.y - 12 + Math.sin(t * 5) * 1.5, { frame: t * 16, left: c.left, flash: c.hitT > 0 }); } });
    if (this.rg) for (const o of this.rg.list) Q.push({ y: o.y, d: () => { const k = o.up ? Math.min(1, o.t * 8) : Math.max(0, 1 - o.t * 4); if (k > .05) { shadow(g, o.x, o.y, 6); put({ std: 'target', gold: 'target_gold', no: 'target_no' }[o.k], o.x, o.y, { sy: k }); } } });
    for (const d of this.drops) Q.push({ y: d.y, d: () => { const y = d.y - 2 - Math.abs(Math.sin(t * 5 + d.vx)) * 2; shadow(g, d.x, d.y, 3); if (d.k === 'chit') P.r(d.x - 2.5, y - 4, 5, 5, C.ink).r(d.x - 2, y - 3.5, 4, 4, '#f5b32c').r(d.x - 2, y - 3.5, 4, 1, '#fff29a').r(d.x - .5, y - 2.5, 1, 2, '#8a5a12'); else if (d.k === 'hp') P.r(d.x - 3, y - 5.5, 6, 6.5, C.ink).r(d.x - 1, y - 5, 2, 5.5, '#7dff8c').r(d.x - 2.5, y - 3.5, 5, 2, '#7dff8c'); else P.r(d.x - 2, y - 7, 4, 8, C.ink).r(d.x - 1.5, y - 6.5, 3, 7, '#1fc8e8').r(d.x - 1.5, y - 6.5, 3, 2, '#e4ffff'); } });
  },
  /* bright things on top of the dark: shots, arcs, lasers */
  fieldGlow(P, g, t) {
    const zig = (x0, y0, x1, y1, c, w) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 4)); let px = x0, py = y0; for (let i = 1; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k + (i < n ? (Math.random() - .5) * 7 : 0), y = y0 + (y1 - y0) * k + (i < n ? (Math.random() - .5) * 7 : 0), m = Math.max(1, Math.round(Math.hypot(x - px, y - py))); for (let j = 0; j < m; j++) P.r(px + (x - px) * j / m, py + (y - py) * j / m, w, w, c); px = x; py = y; } };
    for (const r of this.rooms) if (r.seen && this.hot(r)) for (const q of r.plates) if (this.plateState(q) === 2) for (let i = 0; i < 3; i++) { const h = q.w >= q.h; zig(q.x + (h ? 1 : Math.random() * q.w), q.y + (h ? Math.random() * q.h : 1), q.x + (h ? q.w - 1 : Math.random() * q.w), q.y + (h ? Math.random() * q.h : q.h - 1), i ? '#46d6ff' : '#e4fbff', i ? 1 : .5); }
    const R = this.room; if (R && R.type === 'vault' && this.hot(R)) for (const b of this.lasers(R)) { const x = R.cx * T + 8, y = R.cy * T + 8, c = Math.cos(b.a), s = Math.sin(b.a); for (let d = b.r0; d < b.r1; d += 1) { const X = x + c * d, Y = y + s * d; g.globalAlpha = .3; P.r(X - 2, Y - 2, 4, 4, '#a80f24'); } g.globalAlpha = 1; for (let d = b.r0; d < b.r1; d += .5) P.r(x + c * d - .5, y + s * d - .5, 1, 1, d % 6 < 1 ? '#ffd9de' : '#ff3b52'); P.r(x + c * b.r1 - 2, y + s * b.r1 - 2, 4, 4, '#ff8a9a'); }
    if (this.beam) zig(this.beam.a.x, this.beam.a.y - 14, this.beam.b.x, this.beam.b.y - 14, '#7dff8c', 1);
    for (const b of this.bolts) { const G = b.G, a = Math.atan2(b.vy, b.vx); if (b.own) { const u = Math.min(1, b.t / .25), c = b.own === 'swing' ? FC.steel : FC.orange; g.globalAlpha = u; for (let k = 2; k >= 0; k--) { g.globalAlpha = u * (1 - k * .3); const q = b.own === 'swing' ? 13 : 9; bladeArc(P, b.x - Math.cos(a) * (q + k * 4), b.y - Math.sin(a) * (q + k * 4), q, a - .95, a + .95, b.own === 'swing' ? 5 - k : 4 - k, c); } g.globalAlpha = 1; continue; } const c = Math.cos(a), s = Math.sin(a), n = G.pierce ? 14 : G.blast ? 3 : 6, w = G.blast ? 5 : G.pel || G.cd < .2 ? 1 : 1.5; g.globalAlpha = .5; for (let i = n - 1; i >= 0; i -= 2) P.r(b.x - c * i * 1.6 - w * 1.2, b.y - s * i * 1.6 - w * 1.2, w * 2.4, w * 2.4, i > 2 ? '#4a1a14' : '#7a3a1a'); g.globalAlpha = 1; for (let i = n; i >= 0; i--) P.r(b.x - c * i * 1.5 - w / 2, b.y - s * i * 1.5 - w / 2, i > n / 2 ? 1 : w, i > n / 2 ? 1 : w, i > n * .3 ? G.col : '#fff6d8'); }
  },
  /* enemy shots: dark rim, coloured body, white heart, so they read on any floor */
  drawShots(P, g, t) {
    for (const b of this.bombs) { const k = 1 - b.t / b.m, x = lerp(b.x0, b.x, k), y = lerp(b.y0, b.y, k) - Math.sin(k * Math.PI) * 46; P.r(x - 3.5, y - 3.5, 7, 7, C.ink).r(x - 2.5, y - 2.5, 5, 5, '#3a3f4e').r(x - 2.5, y - 2.5, 5, 1, '#7a8397').r(x - .5, y - 5, 1.5, 2, Math.floor(t * 16) % 2 ? '#fff2b0' : '#ff5a2a'); }
    for (const s of this.shots) { const x = s.x, y = s.y; if (s.k === 'card') { P.r(x - 2.5, y - 3.5, 5, 7, C.ink).r(x - 2, y - 3, 4, 6, '#eef1f6').r(x - 1, y - 1.5, 2, 3, s.c); continue; } if (s.k === 'die') { P.r(x - 3.5, y - 3.5, 7, 7, C.ink).r(x - 3, y - 3, 6, 6, '#e8283f').r(x - 3, y - 3, 6, 1, '#ff9aa6').r(x - 2, y - 1.5, 1, 1, '#fff').r(x - .5, y - .5, 1, 1, '#fff').r(x + 1, y + .8, 1, 1, '#fff'); continue; } P.r(x - 3, y - 2, 6, 4, C.ink).r(x - 2, y - 3, 4, 6, C.ink).r(x - 2.5, y - 1.5, 5, 3, s.c).r(x - 1.5, y - 2.5, 3, 5, s.c).r(x - 1, y - 1, 2, 2, '#ffffff'); }
  },
  /* bars, stars and arrows, never darkened */
  fieldMarks(P, g, t, VW, VH, cx, cy) {
    for (const f of this.foes) if (f.room === this.locked) { const M = FOE_MAP[f.id], w = f.big ? 40 : 22, y = f.y - sprite(f.id).h - 3.5, x = f.x - w / 2, k = (f.w || 0) / M.tough; if (k > 0) P.r(x - 1, y - 1, w + 2, 4, C.ink).r(x, y, w, 2, '#2a2230').r(x, y, w * k, 2, f.broke ? '#ffe08a' : '#ff7a2e').r(x, y, w * k, .5, f.broke ? '#fffbe0' : '#ffb58a');
      if (f.down) { for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.09; P.r(f.x + Math.cos(a) * 11 - 1.5, y - 5 + Math.sin(a) * 3 - 1.5, 3, 3, C.ink).r(f.x + Math.cos(a) * 11 - 1, y - 5 + Math.sin(a) * 3 - 1, 2, 2, '#ffe08a'); } if (Math.floor(t * 4) % 2 && near2(f, this.p, 120)) pxText(g, 'DASH', f.x, y - 19, '#ffe08a'); } }
    const c = this.cour; if (c && c.hp > 0) { if (c.x > cx + 8 && c.x < cx + VW - 8 && c.y > cy + 20 && c.y < cy + VH - 8) { const x = c.x - 10, y = c.y - 34; P.r(x - 1, y - 1, 22, 4, C.ink).r(x, y, 20, 2, '#10303a').r(x, y, 20 * c.hp / 9, 2, '#46e6f5'); } else { const a = Math.atan2(c.y - this.p.y, c.x - this.p.x), r = Math.min(VW, VH) * .34, x = this.p.x + Math.cos(a) * r, y = this.p.y - 8 + Math.sin(a) * r; for (let i = 0; i < 6; i++) { const b = a + (i - 2.5) * .5; P.r(x - Math.cos(a) * i - 1.5, y - Math.sin(a) * i - 1.5, 3, 3, C.ink); } for (let i = 0; i < 5; i++) for (const s of [-1, 1]) P.r(x - Math.cos(a + s * .7) * i - .5, y - Math.sin(a + s * .7) * i - .5, 1.5, 1.5, Math.floor(t * 4) % 2 ? '#46e6f5' : '#e4ffff'); } }
    const R = this.room; if (R && R.type === 'vault' && this.hot(R)) { const n = this.seals(R), x = R.cx * T + 8, y = R.cy * T - 20; for (const q of R.pads) if (!q.on) { const Y = q.y - 16 + Math.sin(t * 4) * 1.5; P.r(q.x - 3.5, Y - .5, 7, 5, C.ink).r(q.x - 2.5, Y, 5, 1.5, '#ff8a9a').r(q.x - 1.5, Y + 1.5, 3, 1, '#ff8a9a').r(q.x - .5, Y + 2.5, 1, 1, '#ff8a9a'); } for (let i = 0; i < 3; i++) P.r(x - 14 + i * 10, y, 8, 8, C.ink).r(x - 13 + i * 10, y + 1, 6, 6, i < n ? '#ffb23e' : '#3a1218').r(x - 13 + i * 10, y + 1, 6, 1.5, i < n ? '#fff2b0' : '#5a1a24'); }
    const q = this.rg; if (q) { const x = q.r.cx * T + 8, y = q.r.y * T + 26, tier = RANGE.tiers.filter(v => q.score >= v).length, w = 96; P.r(x - w / 2 - 1, y + 11, w + 2, 5, C.ink).r(x - w / 2, y + 12, w * Math.max(0, 1 - q.t / RANGE.time), 3, '#ff5a6a'); pxText(g, q.score, x, y - 8, ['#b2bac9', '#d98a4a', '#e4ecf4', '#ffe08a'][tier], 2); }
  },
  redFlash(g, VW, VH) { if (this.red <= 0) return; g.globalAlpha = this.red * .7; g.drawImage(lightDisc('#ff1430'), -VW * .4, -VH * .4, VW * .8, VH * 1.8); g.drawImage(lightDisc('#ff1430'), VW * .6, -VH * .4, VW * .8, VH * 1.8); g.globalAlpha = 1; },
});
