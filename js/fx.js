'use strict';
/* How every card and enemy move looks when it lands. Added onto BattleView.
   A blow goes: wind-up while the damage dice roll, strike, a few frozen frames on contact (hit-stop), then everything springs back.
   ANIM maps a card to a routine in ACTS, FOE_ANIM does the same for enemy moves. Colours are [core, light, edge]. */
const FC = {
  steel: ['#ffffff', '#cfe4ff', '#4f7fd8'], red: ['#ffffff', '#ffa0ac', '#d81f48'], gold: ['#ffffff', '#ffe28a', '#e08a1e'], green: ['#f2ffe4', '#8dff9c', '#1f9a4c'], cyan: ['#ffffff', '#9cf6ff', '#1a9ac0'],
  pink: ['#fff4fa', '#ffb3d6', '#e0408c'], purple: ['#ffffff', '#dcb6ff', '#7a35d0'], orange: ['#fff6d8', '#ffc25a', '#e0521a'], white: ['#ffffff', '#e4e8f2', '#8a93a8'], dark: ['#ffffff', '#ff4a6a', '#2a0a1c'],
};
const rnd = (a, b) => a + Math.random() * (b - a), pickOf = a => a[Math.floor(Math.random() * a.length)];

/* ---------- small props that fly about ---------- */
defSprite('fx_drone', 28, 22, (d, q) => drone(d, 14, 10, q.f), { ao: 0 });
defSprite('fx_die', 18, 18, d => { d.poly([1, 5, 9, 0, 17, 5, 17, 13, 9, 17, 1, 13], M.bone, { b: 1, c: .3 }).poly([1, 5, 9, 0, 17, 5, 9, 9], M.bone, { b: 1, t: 1.4, seam: 0 }).poly([1, 6, 9, 9, 9, 17, 1, 13], M.bone, { b: 1, t: -1, seam: 0 }).g(8, 4, 3, 2, '#ff3355').g(3, 9, 2, 2, '#c81f42').g(6, 12, 2, 2, '#c81f42').g(12, 10, 2, 2, '#ff3355'); }, { ao: 0 });
defSprite('fx_bomb', 20, 20, d => { d.box(2, 5, 16, 11, M.olive, { r: 3, b: 3 }).box(5, 2, 10, 5, M.gun, { r: 1, b: 1 }).r(4, 9, 12, 2, M.hazard, 3.6).g(8, 3, 4, 2, '#ff4a3a'); }, { ao: 0 });
defSprite('fx_card', 14, 18, d => { d.box(0, 0, 14, 18, M.bone, { r: 2, b: 1, t: .6 }).box(2, 2, 10, 14, M.wine, { r: 1, b: 1, t: .6 }).r(5, 6, 4, 6, M.red, 4).p(7, 5, M.red, 4).p(6, 12, M.red, 4); }, { ao: 0 });
defSprite('fx_mail', 22, 16, d => { d.box(0, 0, 22, 16, M.bone, { r: 1, b: 2, t: .6 }).l(1, 1, 10, 9, M.bone, 1).l(20, 1, 11, 9, M.bone, 1).ball(11, 9, 3, 3, M.green).g(10, 8, 2, 2, '#d4ffb8'); }, { ao: 0 });
defSprite('fx_syr', 26, 9, d => { d.box(0, 2, 3, 5, M.steel, { r: 1, b: 1 }).cap(3, 4, 8, 4, 1, 1, M.steel).box(7, 1, 12, 7, M.glass, { r: 1, b: 2, t: .6 }).g(9, 3, 7, 3, '#58ff8e').l(19, 4, 25, 4, M.white, 4, 1, { on: 0 }); }, { ao: 0 });
defSprite('fx_pipe', 40, 9, d => { d.cap(3, 4, 36, 4, 2.4, 2.4, M.steel).wear(5, .16, M.rust).box(33, 0, 6, 9, M.iron, { r: 1, b: 1 }).cap(2, 4, 9, 4, 2.8, 2.8, M.umber); }, { ao: 0 });
defSprite('fx_wall', 40, 58, d => { d.box(0, 0, 40, 58, M.ash, { r: 1, b: 3, t: -.6 }).wear(9, .12).gap(1, 19, 39, 19).gap(1, 38, 39, 38).gap(20, 1, 20, 19).gap(12, 20, 12, 38).gap(28, 39, 28, 57); for (let i = 0; i < 5; i++) d.poly([i * 9 - 4, 8, i * 9 + 1, 0, i * 9 + 5, 0, i * 9, 8], M.hazard, { b: 1, t: .4, seam: 0, on: 1 }); }, { ao: .4 });
defSprite('fx_plate', 26, 46, d => { d.poly([4, 0, 22, 0, 26, 6, 26, 40, 20, 46, 6, 46, 0, 40, 0, 6], M.steel, { b: 4, t: -.2 }).wear(4, .08).box(5, 8, 16, 8, M.glass, { r: 1, b: 2 }).gap(3, 24, 23, 24).rivets(4, 20, 21, 20, 4, 38, 21, 38).r(6, 29, 14, 3, M.hazard, 3); }, { ao: .4 });
defSprite('fx_bell', 26, 26, d => { d.poly([13, 1, 19, 5, 21, 17, 25, 21, 1, 21, 5, 17, 7, 5], M.brass, { b: 4 }).ball(13, 23, 3, 2.6, M.iron).box(11, 0, 4, 3, M.iron, { r: 1, b: 1 }); }, { ao: 0 });
defSprite('fx_pot', 24, 24, d => { d.ball(12, 14, 11, 9.6, M.orange).box(4, 2, 16, 6, M.umber, { r: 2, b: 2 }).poly([6, 7, 18, 7, 17, 13, 14, 11, 12, 16, 9, 11], M.hazard, { b: 1, t: 1 }).g(9, 14, 2, 2, '#58ff8e').g(14, 14, 2, 2, '#58ff8e'); }, { ao: 0 });
defSprite('fx_coin', 16, 16, d => { d.ball(8, 8, 7.6, 7.6, M.brass).ball(8, 8, 5, 5, M.brass, { t: .8 }).r(7, 5, 2, 7, M.umber, 2); }, { ao: 0 });
defSprite('fx_chip', 14, 14, d => { d.ball(7, 7, 6.6, 6.6, M.red).ball(7, 7, 3.4, 3.4, M.white, { t: -.4 }); for (const [x, y] of [[6, 0], [6, 11], [0, 6], [11, 6]]) d.r(x, y, 2, 2, M.white, 4.4); }, { ao: 0 });
defSprite('fx_worm', 34, 12, (d, q) => { for (let i = 6; i >= 0; i--) d.ball(4 + i * 4.4, 7 + Math.sin(i * 1.3 + q.f * 1.57) * 2.4, 3.6 - (6 - i) * .22, 3.4 - (6 - i) * .2, M.slime, { t: i % 2 ? -.5 : .2 }); d.g(31, 5, 2, 2, '#ff4a6a'); }, { ao: 0 });
defSprite('fx_pillar', 34, 70, d => { d.box(9, 0, 16, 50, M.steel, { r: 1, b: 3, c: .9 }).wear(3, .08).box(3, 14, 28, 7, M.gun, { r: 1, b: 2 }).box(0, 48, 34, 22, M.gun, { r: 3, b: 4 }).wear(8, .12); for (let i = 0; i < 4; i++) d.poly([i * 10 - 4, 62, i * 10 + 2, 54, i * 10 + 7, 54, i * 10 + 1, 62], M.hazard, { b: 1, t: .2, seam: 0, on: 1 }); }, { ao: .3 });
defSprite('fx_fist', 24, 20, d => { d.box(0, 4, 9, 12, M.iron, { r: 2, b: 2 }).box(7, 0, 17, 20, M.gun, { r: 4, b: 4 }).box(13, 1, 11, 5, M.steel, { r: 2, b: 2 }).box(13, 7, 11, 5, M.steel, { r: 2, b: 2 }).box(13, 13, 11, 5, M.steel, { r: 2, b: 2 }); }, { ao: 0 });
defSprite('fx_marker', 24, 16, d => { d.box(0, 0, 24, 16, M.bone, { r: 1, b: 2, t: .7 }).l(3, 4, 13, 4, M.black, 1.4).l(3, 7, 11, 7, M.black, 1.4).l(3, 10, 13, 10, M.black, 1.4).ball(18, 10, 4, 4, M.red).ball(18, 10, 2, 2, M.bone); }, { ao: 0 });
defSprite('fx_scalpel', 26, 7, d => { d.box(0, 2, 15, 4, M.steel, { r: 1, b: 1 }).poly([14, 2, 25, 0, 21, 6, 14, 6], M.glass, { b: 1, t: 1.4 }); }, { ao: 0 });
defSprite('fx_rocket', 34, 12, d => { d.box(6, 2, 19, 8, M.white, { r: 1, b: 3 }).poly([25, 2, 33, 6, 25, 10], M.red, { b: 2 }).poly([0, 0, 8, 2, 8, 10, 0, 12], M.black, { b: 1, t: .6 }).r(18, 2, 2, 8, M.hazard, 3.6).g(0, 5, 3, 2, '#ffc25a'); }, { ao: 0 });
defSprite('fx_claw', 44, 40, d => { d.box(16, 0, 12, 9, M.steel, { r: 2, b: 3 }).ball(22, 12, 7, 5, M.brass); for (const [s, t] of [[-1, .2], [1, -.4]]) d.cap(22 + s * 5, 13, 22 + s * 18, 21, 2.6, 2.4, M.steel, { t }).cap(22 + s * 18, 21, 22 + s * 12, 36, 2.4, 1.2, M.steel, { t }).ball(22 + s * 18, 21, 3, 3, M.mag, { t }); d.cap(22, 15, 22, 33, 2.4, 1.2, M.steel); }, { ao: 0 });
defSprite('fx_rivet', 12, 6, d => { d.cap(1, 3, 9, 3, 1.4, 1.2, M.steel).box(0, 0, 3, 6, M.rust, { r: 1, b: 1 }); }, { ao: 0 });

/* ---------- drawing primitives, all in whole pixels ---------- */
/* a crescent, worked out pixel by pixel so it has no holes: thick in the middle, bright along the outer edge */
function bladeArc(P, cx, cy, r, a0, a1, w, col, ky = 1) {
  const lo = Math.min(a0, a1), sp = Math.abs(a1 - a0); if (sp < .04 || w < .4) return; const rev = a1 < a0; cx = Math.round(cx * HD) / HD; cy = Math.round(cy * HD) / HD;
  for (let y = -Math.ceil(r); y <= r; y += .5) { let run = 0, c0 = -1; const v = y / ky; if (Math.abs(v) > r) continue; const e = Math.ceil(Math.sqrt(r * r - v * v) * 2) / 2;
    for (let x = -e; x <= e + .5; x += .5) { let c = -1; const q = Math.sqrt(x * x + v * v), k = r - q; if (x <= e && k >= 0 && k < w) { let f = (Math.atan2(v, x) - lo) % TAU; if (f < 0) f += TAU; f /= sp; if (f <= 1) { const W = w * Math.sin(Math.PI * Math.pow(rev ? 1 - f : f, .75)); if (k < W) { const u = k / W; c = u < .4 ? 0 : u < .68 ? 1 : 2; } } } if (c !== c0) { if (c0 >= 0) P.r(cx + run, cy + y, x - run, .5, col[c0]); run = x; c0 = c; } } }
}
function thickLine(P, x0, y0, x1, y1, w, col, taper = 1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .9)); for (const [j, k] of [[2, 1], [1, .62], [0, .3]]) for (let i = 0; i <= n; i++) { const f = i / n, W = Math.max(.5, w * k * (taper ? Math.pow(Math.sin(Math.PI * clamp(f, .02, .98)), .5) : 1)); P.r(x0 + (x1 - x0) * f - W / 2, y0 + (y1 - y0) * f - W / 2, W, W, col[j]); } }
function starBurst(P, x, y, R, n, rot, col) { for (const [j, k] of [[2, 1], [1, .74], [0, .5]]) for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, L = R * k * (i % 2 ? .62 : 1), m = Math.ceil(L); for (let q = 0; q <= m; q++) { const W = Math.max(.5, (1 - q / m) * R * .3 * k); P.r(x + Math.cos(a) * q - W / 2, y + Math.sin(a) * q - W / 2, W, W, col[j]); } } }
function pxRing(P, x, y, rx, ry, w, col) { const n = Math.ceil(Math.max(rx, ry) * TAU / 1.1); for (let i = 0; i < n; i++) { const a = i / n * TAU; P.r(x + Math.cos(a) * rx - w / 2, y + Math.sin(a) * ry - w / 2, w, w, col); } }
function boltLine(P, x0, y0, x1, y1, col, seed, amp = 7, w = 1.5) { const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9)), nx = -(y1 - y0), ny = x1 - x0, L = Math.hypot(nx, ny) || 1; let px = x0, py = y0; for (let i = 1; i <= n; i++) { const f = i / n, o = i === n ? 0 : (hash2(seed, i) - .5) * 2 * amp, X = x0 + (x1 - x0) * f + nx / L * o, Y = y0 + (y1 - y0) * f + ny / L * o; P.l(px - w, py - w, X - w, Y - w, col[2], w * 2); P.l(px - w / 2, py - w / 2, X - w / 2, Y - w / 2, col[0], w); px = X; py = Y; } }
function fxImg(g, id, x, y, o = {}) { const k = sprite(id), f = o.col ? k.tint(o.col, o.act) : k.fr(o.run, o.f || 0, o.act), cv = f.r, w = cv.width / HD * (o.sc || 1) * (o.sx == null ? 1 : o.sx), h = cv.height / HD * (o.sc || 1); g.save(); g.globalAlpha = o.a == null ? 1 : o.a; g.translate(Math.round(x * HD) / HD, Math.round(y * HD) / HD); if (o.rot) g.rotate(o.rot); if (o.left) g.scale(-1, 1); g.drawImage(cv, -w / 2, -h / 2, w, h); if (f.gr) { g.globalCompositeOperation = 'lighter'; g.globalAlpha *= .6; g.drawImage(f.gr, -w / 2, -h / 2, w, h); } g.restore(); }

const FxView = {
  fxReset() { this.cz = this.czT = 0; this.cx = this.fxx = this.VW / 2; this.fx = []; this.ghosts = []; this.stopT = 0; this.zoom = 0; this.zx = this.VW / 2; this.zy = this.gy; this.kx = this.ky = 0; this.kt = 9; this.inv = 0; this.lines = 0; this.dark = 0; this.darkT = 0; this.nf = 0; },
  /* o: m seconds, z layer (0 behind the fighters, 1 in front), d(g, P, u 0-1, age) */
  add(o) { if (this.fx.length < 260) this.fx.push({ t: 0, m: .3, z: 1, ...o }); return o; },
  mid(a) { return this.gy + a.oy - a.up - sprite(this.idOf(a)).h * (a === this.h ? .42 : .48); },
  idOf(a) { return a === this.h ? this.g.run.hero : a.e.id; },
  half(a) { return sprite(this.idOf(a)).w / 2; },
  /* freeze everything for a few frames */
  async stop(ms) { if (this.skip) return; this.stopT = Math.max(this.stopT, ms / 1000 * (this.g.opt.fast ? .5 : 1)); await this.W(ms); },
  kick(x, y = 0) { this.kx = x; this.ky = y; this.kt = 0; },
  /* push the camera in on a spot. The canvas and the health plates are scaled together by the page, so the pixels stay sharp */
  focus(z, x) { this.czT = z; if (x != null) this.fxx = x; },
  camera(dt) {
    const on = this.g.opt.shake && !this.skip; this.cz = lerp(this.cz, on ? this.czT : 0, 1 - Math.pow(.0008, dt)); if (this.cz < .003) { this.cz = 0; this.cx = this.fxx; } else this.cx = lerp(this.cx, this.fxx, 1 - Math.pow(.002, dt));
    const k = this.g.px, z = 1 + this.cz, t = this.cz ? `translate(${(-this.cz * this.cx * k).toFixed(1)}px,${(-this.cz * (this.gy - 16) * k).toFixed(1)}px) scale(${z.toFixed(4)})` : ''; if (t === this.ct) return; this.ct = t; this.g.cv.style.transform = t; const s = $('#stage'); if (s) s.style.transform = t;
  },
  punch(z, x, y) { if (!this.g.opt.shake) return; this.zoom = Math.max(this.zoom, z); this.zx = x; this.zy = y; },
  /* one pose, held */
  pose(p, a = this.h) { a.act = p; },

  /* ----- marks ----- */
  cut(x, y, o = {}) { const { a = 0, r = 26, span = 2.5, s = 1, w = 9, col = FC.steel, m = .22, ky = 1 } = o; this.add({ m, z: 1, d: (g, P, u) => { const h = ease.out(Math.min(1, u / .3)), t = Math.pow(clamp((u - .18) / .82, 0, 1), 1.4), a0 = a - s * span / 2; bladeArc(P, x - Math.cos(a) * r, y - Math.sin(a) * r * ky, r, a0 + s * span * t, a0 + s * span * h, w * (1 - u * .55), col, ky); } }); },
  slit(x, y, a, L, o = {}) { const { w = 3, col = FC.steel, m = .3 } = o, c = Math.cos(a), s = Math.sin(a); this.add({ m, d: (g, P, u) => { const h = L / 2 * ease.out(Math.min(1, u / .16)), W = w * (u < .2 ? 1 : Math.pow(1 - (u - .2) / .8, 1.5)); if (W > .15) thickLine(P, x - c * h, y - s * h, x + c * h, y + s * h, W, col); } }); },
  star(x, y, R, col = FC.white, o = {}) { const rot = Math.random() * 3, n = o.n || 8; this.add({ m: o.m || .13, d: (g, P, u) => starBurst(P, x, y, R * (.7 + u * .45) * (u > .6 ? (1 - u) * 2.5 : 1), n, rot, col) }); },
  ring(x, y, R, col = '#ffffff', o = {}) { const flat = o.flat ? .32 : 1; this.add({ m: o.m || .3, z: o.z == null ? 1 : o.z, d: (g, P, u) => { const r = (o.r0 || 2) + (R - (o.r0 || 2)) * (o.inward ? 1 - u : ease.out(u)); pxRing(P, x, y, r, r * flat, Math.max(.5, (o.w || 2.4) * (1 - u)), col); } }); },
  flashAt(x, y, R, col) { this.add({ m: .16, d: (g, P, u) => { g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.globalAlpha = (1 - u) * .9; g.drawImage(lightDisc(col), x - R, y - R, R * 2, R * 2); } }); },
  glowAt(x, y, R, col, m = .4) { this.add({ m, d: (g, P, u) => { g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.globalAlpha = Math.sin(Math.PI * u) * .7; g.drawImage(lightDisc(col), x - R, y - R, R * 2, R * 2); } }); },
  dust(x, n = 6, sp = 40, col = ['#3a3f4c', '#5a6070', '#23262f']) { for (let i = 0; i < n; i++) { const vx = rnd(-sp, sp), r = rnd(1.5, 4), c = pickOf(col), x0 = x + rnd(-4, 4), y0 = this.gy + rnd(-1, 3); this.add({ m: rnd(.25, .5), z: 0, d: (g, P, u) => { g.globalAlpha = .75 * (1 - u); P.e(x0 + vx * u * .4, y0 - u * 6, r * (1 - u * .4), r * .7 * (1 - u * .4), c); } }); } },
  smoke(x, y, n = 8, R = 10) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), q = rnd(0, R), x0 = x + Math.cos(a) * q, y0 = y + Math.sin(a) * q, r = rnd(3, 7), c = pickOf(['#1c1a20', '#2b272e', '#3b343a']); this.add({ m: rnd(.4, .8), z: 0, d: (g, P, u) => { g.globalAlpha = .7 * (1 - u); P.e(x0 + Math.cos(a) * u * 8, y0 - u * 18, r * (.8 + u * .7), r * (.8 + u * .7), c); } }); } },
  /* chunks: k = 'drop' streaks, 'shard' slivers, 'bit' code squares, 'petal', 'ember' */
  chunks(x, y, n, col, o = {}) { const { dir = 0, sp = 120, k = 'bit', g: gr = 260, m = .55, up = 40, spread = TAU } = o; for (let i = 0; i < n; i++) { const a = dir + (Math.random() - .5) * spread, v = sp * rnd(.35, 1), s = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, r: rnd(1, 2.6) }, c = pickOf(col), ph = Math.random() * 9; let last = 0; this.add({ m: m * rnd(.6, 1.2), d: (G, P, u, t) => { const dt = t - last; last = t; s.vy += gr * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (k === 'petal') { s.vx *= .97; s.vy = Math.min(s.vy, 34); s.x += Math.sin(t * 7 + ph) * .4; } if (s.y > this.gy + 2 && gr > 0) { s.y = this.gy + 2; s.vy *= -.3; s.vx *= .5; } G.globalAlpha = u > .7 ? (1 - u) / .3 : 1; const L = Math.hypot(s.vx, s.vy) || 1; if (k === 'drop') { P.r(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r, c); P.r(s.x - s.vx / L * 2 - .5, s.y - s.vy / L * 2 - .5, 1, 1, c); } else if (k === 'shard') P.l(s.x, s.y, s.x - s.vx / L * s.r * 2, s.y - s.vy / L * s.r * 2, c, 1); else if (k === 'petal') { const w = 1 + Math.abs(Math.sin(t * 9 + ph)) * 2.4; P.r(s.x - w / 2, s.y - 1, w, 2, c); } else P.r(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r, c); } }); } },
  /* n stacked code characters bursting off a point */
  glyphs(x, y, n, col = FC.green, R = 20) { for (let i = 0; i < n; i++) { const X = x + rnd(-R, R), Y = y + rnd(-R, R), s = pickOf(['0', '1', 'X', '0', '1', 'F', 'E', '7']), v = rnd(-26, -6); this.add({ m: rnd(.2, .55), d: (g, P, u) => { g.globalAlpha = 1 - u * .7; pxText(g, s, X, Y + v * u, u < .25 ? col[0] : col[1], 1); } }); } },
  glitch(a, m = .25, col = FC.green) { const s = sprite(this.idOf(a)); this.add({ m, d: (g, P, u) => { const x = a.x + a.rx, y0 = this.gy - s.h; for (let i = 0; i < 9; i++) { const k = Math.floor(u * 9) * 17 + i, y = y0 + hash2(k, 3) * s.h, w = 4 + hash2(k, 5) * s.w * .7, X = x - s.w / 2 + hash2(k, 7) * s.w * .7; g.globalAlpha = .85; P.r(X, y, w, 1 + hash2(k, 9) * 2.4, i % 3 ? col[2] : col[1]); } } }); },
  boom(x, y, R = 22, col = FC.orange) { SFX.play('boom'); this.flashAt(x, y, R * 2.4, col[2]); const B = Array.from({ length: 9 }, () => [rnd(-.6, .6) * R, rnd(-.6, .5) * R, rnd(.35, .62) * R, rnd(0, .3)]); this.add({ m: .42, d: (g, P, u) => { if (u < .16) return P.e(x, y, R * (.7 + u * 2), R * (.7 + u * 2), '#ffffff'); for (const [k, c] of [[1, col[2]], [.72, col[1]], [.4, col[0]]]) for (const [bx, by, br, d] of B) { const q = clamp((u - d) / .7, 0, 1), r = br * k * (1.25 - q) * (u > .7 ? (1 - u) * 3.2 : 1); if (r > .8) P.e(x + bx * (1 + q * .5), y + by * (1 + q * .4) - q * 6, r, r, c); } } }); this.ring(x, y, R * 1.9, col[1], { m: .32 }); this.smoke(x, y, 9, R * .7); this.chunks(x, y, 14, [col[1], col[2], '#3b343a'], { sp: 190, k: 'shard', up: 60 }); },
  bolt(x0, y0, x1, y1, col = FC.cyan, m = .2, amp = 8) { const s = Math.random() * 99; this.add({ m, d: (g, P, u) => { if (Math.floor(u * 7) % 3 === 2) return; boltLine(P, x0, y0, x1, y1, col, s + Math.floor(u * 6), amp, u > .6 ? .7 : 1.3); } }); this.flashAt(x1, y1, 26, col[2]); },
  beam(x0, y0, x1, y1, w, col, m = .3) { this.add({ m, d: (g, P, u) => { const W = w * (u < .12 ? .5 + u * 4 : Math.pow(1 - (u - .12) / .88, 1.3)); thickLine(P, x0, y0, x1, y1, Math.max(.5, W), col, 0); } }); },
  /* muzzle flash with a spent case */
  muzzle(x, y, dir, sz = 1, col = FC.gold) { this.add({ m: .07, d: (g, P) => { for (const [j, k] of [[2, 1], [1, .7], [0, .4]]) { P.r(x + (dir < 0 ? -14 * k * sz : 0), y - 1.6 * k * sz, 14 * k * sz, 3.2 * k * sz, col[j]); P.r(x + (dir < 0 ? -6 * k * sz : 0), y - 5 * k * sz, 6 * k * sz, 10 * k * sz, col[j]); } } }); this.flashAt(x, y, 30 * sz, col[2]); this.chunks(x - dir * 8, y, 1, ['#ffd36a'], { dir: -Math.PI / 2, spread: .8, sp: 60, up: 60, m: .7 }); },
  /* something thrown from A to B; resolves on arrival */
  fly(o) { const { x0, y0, x1, y1, ms = 160, arc = 0, spr, rot = 0, spin = 0, sc = 1, tail = 0, col = FC.white, w = 2, face = 1 } = o, m = ms / 1000; this.add({ m, d: (g, P, u) => { const at = q => [lerp(x0, x1, q), lerp(y0, y1, q) - arc * 4 * q * (1 - q)], [x, y] = at(u), [px, py] = at(Math.max(0, u - .04)), a = face ? Math.atan2(y - py, x - px) : 0; if (tail) { const n = Math.ceil(tail / 2); for (let i = n; i > 0; i--) { const [tx, ty] = at(Math.max(0, u - i * .02)); g.globalAlpha = (1 - i / n) * .7; const W = w * (1 - i / n * .7); P.r(tx - W / 2, ty - W / 2, W, W, col[i > n / 2 ? 2 : 1]); } g.globalAlpha = 1; } if (o.d) o.d(g, P, x, y, u, a); else if (spr) fxImg(g, spr, x, y, { rot: rot + a + spin * u, sc, f: Math.floor(u * 9), left: o.left }); else { const c = Math.cos(a), s = Math.sin(a); thickLine(P, x - c * w * 4, y - s * w * 4, x, y, w, col, 0); } } }); return this.W(ms); },
  ghost(a, col = '#4f7fd8', m = .26, o = {}) { this.ghosts.push({ id: this.idOf(a), act: a === this.h ? a.act : undefined, x: a.x + a.rx + (o.dx || 0), y: this.gy + a.oy - a.up, left: a.face, col, t: 0, m }); if (this.ghosts.length > 26) this.ghosts.shift(); },
  /* run to x leaving afterimages */
  async rush(a, x, ms, col, e = ease.in) { a.trail = col; a.tx = a.x; await this.tw(a, { x }, ms, e); a.trail = null; },
  /* vanish, then stand at x */
  async blink(a, x, col = '#4f7fd8') { this.ghost(a, col, .3); a.a = 0; await this.W(60); a.x = x; a.a = 1; this.ghost(a, col, .22, { dx: -6 }); },
  aura(a, col, n = 14, m = .5) { const w = this.half(a); this.ring(a.x, this.gy, w * 1.7, col[1], { flat: 1, z: 0, m: .4 }); this.glowAt(a.x, this.mid(a), w * 2.4, col[2], m); for (let i = 0; i < n; i++) { const x = a.x + rnd(-w, w), v = rnd(24, 60), d = rnd(0, .4), l = rnd(3, 9), c = pickOf(col); this.add({ m, d: (g, P, u) => { if (u < d) return; const q = (u - d) / (1 - d); g.globalAlpha = 1 - q; P.r(x, this.gy - q * v - l, 1, l, c); } }); } },
  sigil(a, f, m = .5, z = 1) { this.add({ m, z, d: (g, P, u, t) => f(g, P, u, a.x + a.rx, this.mid(a), t) }); },
  crack(x, R = 34, col = ['#050509', '#ff8a3a']) { const L = Array.from({ length: 9 }, (_, i) => ({ a: (i / 9 - .5) * Math.PI * 1.9 + (Math.random() - .5) * .4, l: R * rnd(.55, 1) })); this.add({ m: 1, z: 0, d: (g, P, u) => { g.globalAlpha = Math.min(1, (1 - u) * 2); for (const { a, l } of L) { let X = x, Y = this.gy + 2; const n = 5, q = Math.min(1, u * 9); for (let i = 1; i <= n * q; i++) { const nx = x + Math.sin(a) * l * i / n + (hash2(i, l) - .5) * 5, ny = this.gy + 2 + Math.cos(a) * l * .22 * i / n; P.l(X, Y, nx, ny, u < .3 ? col[1] : col[0], i < 3 ? 1.5 : 1); X = nx; Y = ny; } } } }); },

  /* ----- a blow lands on one body ----- */
  impact(a, n, o = {}) {
    const { dir = 1, pow = .4, kind = 'blunt', col = FC.white, crit, up = 0, end = true } = o, x = a.x + a.rx, y = this.mid(a), w = this.half(a), me = a === this.h, big = sprite(this.idOf(a)).w > 60 ? .45 : 1;
    if (n <= 0) { if (!o.blocked) return; SFX.play('block'); a.sh = .35; a.rv += dir * 70 * big; this.star(x - dir * w, y, 11, FC.cyan); this.ring(x - dir * w, y, 16, '#9cf6ff', { m: .2 }); this.chunks(x - dir * w, y, 7, ['#9cf6ff', '#4c8dff', '#ffffff'], { dir: dir > 0 ? Math.PI : 0, spread: 2, k: 'shard' }); if (end) this.pop(a, 'BLOCK', C.cy3, 1); this.kick(dir * 2); return; }
    a.fl = .05 + pow * .05; a.hurt = .16 + pow * .2; a.rv += dir * (90 + pow * 210) * big; a.ln += dir * (3 + pow * 9) * big; a.qv -= (2 + pow * 5) * big; if (up) { a.vy = Math.max(a.vy, up * big); } if (o.blocked) a.sh = .3;
    SFX.play({ slash: 'cut', blunt: 'punch', shot: 'hit', code: 'glitch', elec: 'zap', fire: 'hit' }[kind] || 'hit'); if (pow > .55 || crit) SFX.play('heavy');
    if (kind === 'slash') { const s = o.a == null ? .5 : o.a; this.slit(x, y, s, 26 + pow * 46, { w: 1.6 + pow * 2.6, col }); this.chunks(x, y, 6 + pow * 12, [col[2], col[1], '#ffffff'], { dir: dir > 0 ? 0 : Math.PI, spread: 1.9, k: 'drop', sp: 170 }); }
    else if (kind === 'blunt') { this.star(x - dir * w * .4, y, 13 + pow * 17, col); this.ring(x - dir * w * .4, y, 20 + pow * 26, col[1], { m: .24 }); this.chunks(x, y, 5 + pow * 12, [col[1], col[2], '#ffffff'], { dir: dir > 0 ? 0 : Math.PI, spread: 2.4, k: 'shard', sp: 200 }); }
    else if (kind === 'shot') { this.star(x - dir * w * .3, y, 9 + pow * 12, col); this.chunks(x, y, 6 + pow * 9, [col[1], col[2], '#ffffff'], { dir: dir > 0 ? 0 : Math.PI, spread: 1.1, k: 'shard', sp: 260 }); this.chunks(x - dir * w * .3, y, 4, [col[1], col[0]], { dir: dir > 0 ? Math.PI : 0, spread: 1.6, k: 'shard', sp: 120 }); }
    else if (kind === 'code') { this.glitch(a, .22, col); this.glyphs(x, y, 5 + pow * 8, col, w); this.star(x, y, 9 + pow * 10, col, { n: 4 }); }
    else if (kind === 'elec') { for (let i = 0; i < 3; i++) this.bolt(x + rnd(-w, w), y - rnd(14, 26), x + rnd(-w, w), y + rnd(8, 20), col, .22, 6); this.star(x, y, 12 + pow * 10, col, { n: 6 }); }
    else if (kind === 'fire') { this.star(x, y, 12 + pow * 14, col); this.chunks(x, y, 10 + pow * 8, [col[1], col[2], '#ffffff'], { k: 'bit', g: -40, up: 60, sp: 80 }); }
    this.shake = Math.max(this.shake, 1.5 + pow * 6 + (crit ? 2 : 0)); this.kick(dir * (1.5 + pow * 5), up ? 3 : pow > .7 ? 2 : 0); if (pow > .5 || crit) this.punch(.03 + pow * .05 + (crit ? .03 : 0), x, y);
    this.pop(a, n, o.dot ? o.dot : crit ? C.yel : C.white, end && (n >= 18 || crit) ? 3 : o.small ? 1 : 2, o.small ? rnd(-8, 12) : 0, o.small ? rnd(-10, 10) : 0); if (me && n >= 10) this.flash = -.18; const pl = me ? $('#me') : $(`.foe[data-u="${a.e.uid}"] .plate`); if (pl) { pl.classList.remove('jolt'); void pl.offsetWidth; pl.classList.add('jolt'); }
  },
  /* cut the sprite into tiles and throw them */
  breakUp(a, last) {
    const id = this.idOf(a), k = sprite(id), f = k.fr(0, 0, a === this.h ? 'hurt' : undefined), cv = a.face ? f.l : f.r, W = cv.width, H = cv.height, z = Math.max(7, Math.round(k.w * HD / 9)), x0 = a.x + a.rx - W / HD / 2, y0 = this.gy - a.up - H / HD + 1, dir = a === this.h ? -1 : 1, T = []; SFX.play('die'); SFX.play('shatter');
    for (let y = 0; y < H; y += z) for (let x = 0; x < W; x += z) T.push({ sx: x, sy: y, x: x0 + x / HD, y: y0 + y / HD, vx: dir * rnd(10, 120) + (x / W - .5) * 120, vy: -rnd(30, 190) * (1 - y / H * .6), d: rnd(0, .08) }); a.a = 0; let p = 0;
    this.add({ m: .95, d: (g, P, u, t) => { const dt = t - p; p = t; g.globalAlpha = u > .6 ? (1 - u) * 2.5 : 1; for (const q of T) { if (t < q.d) { g.drawImage(cv, q.sx, q.sy, z, z, q.x, q.y, z / HD, z / HD); continue; } q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > this.gy) { q.y = this.gy; q.vy *= -.3; q.vx *= .55; } const s = z / HD * (1 - u * .35); g.drawImage(cv, q.sx, q.sy, z, z, Math.round(q.x * HD) / HD, Math.round(q.y * HD) / HD, s, s); } } });
    this.flashAt(a.x, this.mid(a), k.w * 1.6, a === this.h ? '#d81f48' : FOE_GLOW[id] || '#ffffff'); this.ring(a.x, this.mid(a), k.w * (last ? 1.5 : 1), '#ffffff', { w: 3 }); this.smoke(a.x, this.mid(a), last ? 14 : 7, k.w * .4); this.shake = Math.max(this.shake, last ? 7 : 4); if (last) SFX.play('boom');
  },
  /* the black-and-white frame that sells a big hit */
  impactFrame(ms = 70) { this.inv = ms / 1000; this.lines = .22; },

  /* ----- events ----- */
  /* d: {list: [{who, n, blocked, dead}], card | foe + intent | dot | by, crit, hits, last} */
  async strike(d) {
    const v = this, h = this.h, L = d.list.map(q => ({ ...q, a: this.act(q.who) })); if (d.dot) return this.dotHit(d, L[0]);
    const foe = d.foe && this.act(d.foe), A = d.card ? ANIM[d.card.id] || { k: 'slash' } : d.intent ? foeAnim(d.foe, d.intent) : BY_ANIM[d.by] || { k: 'plain' }, src = d.card || d.by ? h : foe || h, dir = src === h ? 1 : -1, most = Math.max(...L.map(q => q.n + q.blocked), 0), pow = clamp(most / 26, .08, 1) * (A.pow || 1) + (d.crit ? .2 : 0);
    let K = clamp(A.hits === 'dice' ? Math.min(d.hits || 1, 8) : A.hits || 1, 1, Math.max(1, Math.max(...L.map(q => q.n || (q.blocked ? 2 : 1))))); L.forEach(q => q.parts = splitHits(q.n, K)); let i = 0; const t = L[0].a;
    const c = { d, A, L, K, src, dir, t, pow, tx: t.x, ty: this.mid(t), tw: this.half(t), crit: d.crit, col: FC[A.col] || FC.white, all: L.length > 1,
      /* land the next hit on everyone (or only on j), then freeze */
      hit: async (o = {}) => { const end = i >= K - 1; if (i >= K && o.j == null) return; const p = (K > 1 ? pow * (end ? .9 : .4) : pow); L.forEach((q, j) => { if (o.j != null && o.j !== j) return; if (o.j != null && q.done) return; const n = o.j != null ? q.n : q.parts[i]; if (o.j != null) q.done = 1; this.impact(q.a, n, { dir, pow: p, kind: A.hit || 'blunt', col: c.col, crit: d.crit && end, blocked: q.blocked && (i === 0 || end), end, small: K > 1 && o.j == null, ...o }); }); if (o.j == null) i++; const last = end && (o.j == null || L.every(q => q.done)); if (last) { if (o.j != null) i = K; this.sync(); if (K > 1 && o.j == null) L.forEach(q => { if (q.n > 0) this.pop(q.a, q.n, d.crit ? C.yel : C.org3, 3, -14); }); if (d.crit || (d.last && src === h)) { this.impactFrame(d.last ? 110 : 80); } } await this.stop((K > 1 && !end ? 26 : 38 + p * 75) + (last && d.crit ? 50 : 0) + (last && d.last ? 70 : 0)); },
      rest: () => K - i, i: () => i };
    this.dice = []; this.big = []; this.nf++; src.lead = 1; this.focus(L.length > 1 ? .1 : .2 + Math.min(.08, pow * .1), L.length > 1 ? this.VW * .55 : (t.x * 2 + src.x) / 3); try { await (ACTS[A.k] || ACTS.plain)(this, c); } finally { while (i < K) { await c.hit(); } }
    await this.W(d.last ? 260 : 150);
  },
  async dotHit(d, q) { const a = q.a, x = a.x, y = this.mid(a), w = this.half(a), col = { virus: FC.green, burn: FC.orange, bleed: FC.red }[d.dot] || FC.red;
    if (d.dot === 'virus') { this.glitch(a, .3); this.glyphs(x, y, 9, FC.green, w); SFX.play('glitch'); } else if (d.dot === 'burn') { SFX.play('flame'); this.flames(x, w, .5); } else if (d.dot === 'bleed') { SFX.play('cut'); this.slit(x, y, -.7, 30, { col: FC.red, w: 2 }); this.slit(x + 3, y + 3, .6, 24, { col: FC.red, w: 1.6 }); this.chunks(x, y, 12, ['#ff4a5e', '#a80f2a', '#d81f48'], { k: 'drop', sp: 110 }); }
    if (q.n > 0) { a.fl = .05; a.hurt = .15; a.ln += (a === this.h ? -1 : 1) * 3; a.rv += (a === this.h ? -1 : 1) * 40; this.shake = Math.max(this.shake, 1.5); this.pop(a, q.n, col[1], 2); } this.sync(); await this.stop(30); await this.W(240); },
  flames(x, w, m = .5, col = FC.orange, H = 34) { for (let i = 0; i < 16; i++) { const X = x + rnd(-w, w), h = rnd(.4, 1) * H, d = rnd(0, .35), r = rnd(2, 5); this.add({ m, d: (g, P, u) => { const q = clamp((u - d) / (1 - d), 0, 1); if (!q) return; const y = this.gy - q * h, k = r * (1 - q); P.e(X + Math.sin(q * 6 + i) * 2, y, k, k * 1.5, col[q < .3 ? 1 : 2]); if (q < .5) P.e(X + Math.sin(q * 6 + i) * 2, y + 1, k * .5, k * .8, col[0]); } }); } },

  /* wind-up: the pose held while the damage dice roll */
  windUp(d) {
    const src = d.who === 'e' ? this.act(d.foe) : this.h, A = d.card ? ANIM[d.card.id] || {} : d.intent ? foeAnim(d.foe, d.intent) : {}; src.lead = 1;
    if (src === this.h) { this.pose(A.w || 'wind'); src.ln -= 3; if (A.aura) this.aura(src, FC[A.aura], 8, .4); if (A.charge) this.chargeUp(src, FC[A.charge]); } else { src.ln += 8; src.qv -= 2.5; this.glowAt(src.x, this.mid(src), this.half(src) * 1.8, '#ff3b46', .5); }
  },
  /* sparks sucked towards the weapon */
  chargeUp(a, col) { const x = a.x + 18, y = this.mid(a) - 2; for (let i = 0; i < 16; i++) { const q = rnd(0, TAU), R = rnd(16, 34), dl = rnd(0, .4); this.add({ m: .4, d: (g, P, u) => { if (u < dl) return; const k = 1 - (u - dl) / (1 - dl), r = R * k; P.r(x + Math.cos(q + k) * r, y + Math.sin(q + k) * r, 1.5, 1.5, col[k > .5 ? 2 : 0]); } }); } this.glowAt(x, y, 22, col[2], .45); },

  /* swing during a clash roll */
  async clashSwing(foe, r, win, tie) {
    const h = this.h, a = this.act(foe), S = CLASH_SW[this.g.run.hero] || CLASH_SW.tavi, [p0, p1, ang, s] = S[r % S.length], x = (h.x + a.x) / 2, y = this.gy - 17; this.pose(p0); h.ln -= 3; a.ln += 5; await this.W(45);
    this.pose(p1); h.ln += 6; a.ln -= 9; a.rv -= 60; SFX.play('whoosh'); if (HERO_BLADE[this.g.run.hero]) this.cut(x - 3, y, { a: ang, s, r: 22, w: 7, col: FC.steel }); this.cut(x + 3, y, { a: Math.PI - ang, s: -s, r: 20, w: 6, col: FC.red }); await this.W(35);
    SFX.play('clang'); this.star(x, y, tie ? 10 : 15, FC.gold); this.ring(x, y, 22, '#ffffff', { m: .2 }); this.chunks(x, y, 10, ['#ffffff', '#ffe28a', '#ff9a52'], { k: 'shard', sp: 190, up: 30 }); this.shake = Math.max(this.shake, 2.5); await this.stop(tie ? 30 : 45); if (tie) { h.rv -= 90; a.rv += 90; } else if (win) { a.rv += 170; a.ln += 7; h.rv += 40; } else { h.rv -= 170; h.ln -= 7; h.hurt = .15; a.rv -= 40; }
  },

  /* ----- defence and programs ----- */
  async guard(d) { const A = ANIM[d.card.id] || {}; this.pose(A.w || 'guard'); await (GUARDS[A.k] || GUARDS.plate)(this, { d, A, h: this.h, x: this.h.x + this.half(this.h) + 7, y: this.mid(this.h), col: FC[A.col] || FC.cyan, foe: d.foe && d.win ? this.act(d.foe) : null, half: d.half }); },
  async cast(d) { const A = ANIM[d.card.id] || { k: 'buff' }; if (A.k in ACTS && !(A.k in CASTS)) { this.pose(A.w || 'cast'); await this.W(120); return; } this.pose(A.w || 'cast'); await (CASTS[A.k] || CASTS.buff)(this, { d, A, h: this.h, col: FC[A.col] || FC.cyan, foe: d.foe ? this.act(d.foe) : null, foes: this.f.filter(f => f.e.hp > 0) }); },

  /* ----- per frame ----- */
  springs(a, dt) {
    a.rv += (-a.rx * 240 - a.rv * 17) * dt; a.rx += a.rv * dt; a.lv += (-a.ln * 260 - a.lv * 17) * dt; a.ln += a.lv * dt; a.ln = clamp(a.ln, -16, 16); a.qv += (-a.q * 320 - a.qv * 16) * dt; a.q = clamp(a.q + a.qv * dt, -.32, .3);
    if (a.vy || a.up > 0) { a.vy -= 760 * dt; a.up += a.vy * dt; if (a.up <= 0) { if (a.vy < -60) { this.dust(a.x, 7); a.qv -= 4; SFX.play('thud'); this.shake = Math.max(this.shake, 2); } a.up = 0; a.vy = 0; } } a.hurt = Math.max(0, a.hurt - dt);
    if (a.trail && Math.abs(a.x - a.tx) > 9) { a.tx = a.x; this.ghost(a, a.trail, .24); }
  },
  drawGhosts(g, dt) { for (const q of this.ghosts) { q.t += dt; g.globalAlpha = 1; drawSprite(g, q.id, Math.round(q.x), Math.round(q.y), { left: q.left, act: q.act || undefined, col: q.col, alpha: .5 * (1 - q.t / q.m) }); } this.ghosts = this.ghosts.filter(q => q.t < q.m); },
  drawFx(g, P, z, dt) { for (const f of this.fx) { if (f.z !== z) continue; f.t += dt; if (f.t >= f.m) continue; g.save(); f.d(g, P, f.t / f.m, f.t); g.restore(); } },
  sweepFx() { this.fx = this.fx.filter(f => f.t < f.m); },
};
function splitHits(n, k) { if (k < 2) return [n]; const w = Array.from({ length: k }, () => .6 + Math.random()), s = w.reduce((a, b) => a + b, 0); let left = n; return w.map((q, i) => { const p = i === k - 1 ? left : Math.min(left - (k - 1 - i), Math.max(1, Math.round(n * q / s))); left -= p; return p; }); }

/* poses for the exchanges inside a clash: before, after, angle and direction of the swing */
const CLASH_SW = { tavi: [['wind', 'hit', .1, 1], ['high', 'hit', .3, 1], ['wind', 'up', -.4, -1]], brickell: [['wind', 'hit', 0, 1], ['high', 'slam', .4, 1]], ansel: [['wind', 'hit', 0, 1], ['high', 'thrust', 0, 1]], rook: [['wind', 'hit', 0, 1], ['guard', 'thrust', 0, 1], ['high', 'up', -.5, -1]], juno: [['wind', 'hit', 0, 1], ['cast', 'thrust', 0, 1]], sable: [['wind', 'hit', 0, 1], ['high', 'thrust', 0, 1]] };
const HERO_BLADE = { tavi: 1 };
