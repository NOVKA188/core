'use strict';
/* Pixel art engine: palette, tiny drawing helpers, auto-outline, sprite baking. */
const C = {
  ink:'#07070c', n1:'#10121a', n2:'#1f232e', n3:'#313746', n4:'#4c5467', n5:'#7a8397', n6:'#b2bac9', white:'#eef1f6',
  fl1:'#2e4057', fl2:'#3f5a73', fl3:'#587a91',
  sk1:'#5a2e35', sk2:'#a65b45', sk3:'#f0b088',
  red1:'#7a1230', red2:'#e0284f', red3:'#ff6b7a', org1:'#b8481a', org:'#ff7a2e', org3:'#ffb066',
  yel1:'#8a5a12', yel:'#f5b32c', yel3:'#fff29a', grn1:'#12633f', grn:'#2fd66b', grn3:'#a5f5b4',
  cy1:'#0e5e78', cy:'#1fc8e8', cy3:'#9cf6ff', bl1:'#2344b8', bl:'#4c8dff',
  pu1:'#4a1f8c', pu:'#a24bff', pu3:'#e0a0ff', mg1:'#8c1465', mg:'#ff2fa0', mg3:'#ff9ad0',
};

function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* The screen holds HD fine pixels per world unit, so art has HD times the detail of the layout grid. */
const HD = 2;
/* Pen: whole-pixel primitives so nothing is ever anti-aliased. q = fine pixels per unit of its canvas. */
class Pen {
  constructor(ctx, ox = 0, oy = 0) { this.c = ctx; this.ox = ox; this.oy = oy; this.q = ctx._q || 1; }
  at(x, y) { return new Pen(this.c, this.ox + x, this.oy + y); }
  r(x, y, w, h, col) { const q = this.q; this.c.fillStyle = col; this.c.fillRect(Math.round((x + this.ox) * q) / q, Math.round((y + this.oy) * q) / q, Math.round(w * q) / q, Math.round(h * q) / q); return this; }
  p(x, y, col) { return this.r(x, y, 1, 1, col); }
  /* box with clipped corners, plus light top/left and dark bottom/right */
  b(x, y, w, h, col, hi, lo, cut = 1) {
    for (let i = 0; i < h; i++) { const k = Math.max(0, cut - Math.min(i, h - 1 - i)); this.r(x + k, y + i, w - 2 * k, 1, col); }
    if (lo) { this.r(x + cut, y + h - 1, w - 2 * cut, 1, lo); this.r(x + w - 1, y + cut, 1, h - 2 * cut, lo); }
    if (hi) { this.r(x + cut, y, w - 2 * cut - 1, 1, hi); this.r(x, y + cut, 1, h - 2 * cut - 1, hi); }
    return this;
  }
  e(cx, cy, rx, ry, col) {
    const s = 1 / this.q;
    for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y += s) { const t = 1 - (y * y) / (ry * ry); if (t < 0) continue; const hw = Math.floor(rx * Math.sqrt(t) * this.q + 0.001) * s; this.r(cx - hw, cy + y, hw * 2 + s, s, col); }
    return this;
  }
  l(x0, y0, x1, y1, col, th = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let er = dx + dy;
    for (let n = 0; n < 900; n++) { this.r(x0, y0, th, th, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * er; if (e2 >= dy) { er += dy; x0 += sx; } if (e2 <= dx) { er += dx; y0 += sy; } }
    return this;
  }
  /* rows of characters mapped through a palette; '.' is empty */
  m(x, y, rows, pal) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const k = row[i]; if (k !== '.' && pal[k]) this.p(x + i, y + j, pal[k]); } }); return this; }
}

/* ---------- Clay: a tiny sculpting painter ----------
   Shapes are lit from the upper front, and the light is cut into six flat tones per material, so
   the result is still pixel art. Every pixel remembers its material and tone, which lets seams,
   creases, scratches and rust be added afterwards as tone changes instead of new colours. */
const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mat = (s, sp = 0) => { const a = s.split(' ').map(h => hexRGB('#' + h)); a.sp = sp; return a; };
const M = {
  steel: mat('0b0d16 1b2030 333b4f 56617a 8a97ab d3dee6', .7), iron: mat('07080e 11131d 1f2330 333847 50576a 8490a6', .7), rust: mat('150a10 32141a 5c2520 8c3f26 bf6733 eba75a', .3),
  brass: mat('180d10 3a2116 6b4218 a67022 daa43a ffe594', .8), hazard: mat('1b0f10 472711 85500f c4841a ecb733 ffec9c', .2), bone: mat('1c1622 40364a 736577 a89a9b d6c9ba f8f0de'),
  white: mat('171927 383d56 69718e a0aabd d2dae0 ffffff', .2), skin: mat('280f18 582630 934c49 c98266 ecb691 ffe3c4'), tan: mat('190a12 381720 612d2b 8c4d3b b77955 e0b081'), ash: mat('14141f 2c2d40 4e5067 777a8d a3a7b1 d6dad8'),
  red: mat('14060d 3a0a18 71112a b02039 e0484c ff9c88', .3), teal: mat('06121a 0e2a35 174d59 267c82 4db0a7 a6e8d0'), mag: mat('16061a 3b0c32 73154f b4286f e85896 ffabc9'), purple: mat('0c0717 1f1236 39215c 5c378a 8b5fba c8a3e6'),
  black: mat('050509 0c0c14 161722 242635 393d50 5f667f'), orange: mat('1a0910 4b1917 8a3217 cb591b f48e33 ffd37e', .25), green: mat('06130e 0e3123 1a5b37 319049 70c665 cff3a2'), olive: mat('0f110d 24271a 424728 686d3a 98995a cecb90'),
  glass: mat('04060c 091320 11273a 1c4a61 3a8ba2 a9f3f7', 1), denim: mat('080a14 141a2e 25304c 3a4b70 5d749a 98b1cb'), hair: mat('08060d 15101d 261d30 3e3047 5f4b62 93798b'), wine: mat('10060d 290b18 4d1225 7c2036 ac3e4c d98077'),
  crt: mat('0b0b0c 201e1a 3d3a30 646052 938d78 cbc5a8'), slime: mat('07140a 10371c 1f6a2a 47a332 94d83f e8ff8a', .8), flesh: mat('190814 40142c 772a45 ae4a5d da7d7c f9bfa8', .5), gun: mat('08080f 14161f 262a36 41475a 6b7488 b6c2d2', .9),
};
const _raw = {};
const rawMat = c => _raw[c] || (_raw[c] = (() => { const k = hexRGB(c); return [.2, .42, .7, 1, 1, 1].map(f => k.map(v => v * f)); })());
const LX = .40, LY = -.70, LZ = .59, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47);
class Clay {
  constructor(w, h) { const n = w * h; this.w = w; this.h = h; this.m = new Array(n).fill(null); this.t = new Float32Array(n); this.id = new Int16Array(n); this.e = new Uint8Array(n); this.n = 0; this.dx = 0; this.dy = 0; this.dith = .22; }
  mv(x, y) { this.dx = x; this.dy = y; return this; }
  /* paint every pixel where fn gives a tone; then darken whatever the new part overlaps */
  shape(x0, y0, x1, y1, mt, o, fn) {
    if (typeof mt === 'string') mt = rawMat(mt); const { w, h, dx, dy } = this, id = ++this.n, X0 = Math.max(0, Math.floor(x0 + dx)), Y0 = Math.max(0, Math.floor(y0 + dy)), X1 = Math.min(w - 1, Math.ceil(x1 + dx)), Y1 = Math.min(h - 1, Math.ceil(y1 + dy)), base = o.t || 0;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const v = fn(x - dx, y - dy); if (v === null) continue; const i = y * w + x; if (o.on && !this.m[i]) continue; if (o.under && this.m[i]) continue;
      this.m[i] = mt; this.t[i] = clamp(v + base, 0, 5.4); this.id[i] = id; this.e[i] = o.glow ? 1 : 0;
    }
    if (o.seam !== 0 && !o.under) for (let y = Math.max(0, Y0 - 1); y <= Math.min(h - 1, Y1 + 2); y++) for (let x = Math.max(0, X0 - 1); x <= Math.min(w - 1, X1 + 1); x++) {
      const i = y * w + x; if (this.id[i] === id || !this.m[i] || this.e[i]) continue; const q = (a, b) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && this.id[i + b * w + a] === id;
      if (q(1, 0) || q(-1, 0) || q(0, 1) || q(0, -1)) this.t[i] = Math.min(this.t[i], .35); else if (q(0, -2) || q(-1, -1) || q(1, -1)) this.t[i] -= 1.1;
    }
    return this;
  }
  lit(nx, ny, sp) { const r = nx * nx + ny * ny; if (r > .98) { const k = Math.sqrt(.98 / r); nx *= k; ny *= k; } const d = nx * LX + ny * LY + Math.sqrt(1 - nx * nx - ny * ny) * LZ; return Math.max(.75, 2.95 + (d - .59) * (d > .59 ? 4.2 : 2.7) + (ny > .55 ? .35 : 0)) + (sp && d > .9 ? sp * (d - .9) * 14 : 0); }
  ball(cx, cy, rx, ry, mt, o = {}) { const sp = mt.sp; return this.shape(cx - rx, cy - ry, cx + rx, cy + ry, mt, o, (x, y) => { const u = (x - cx) / rx, v = (y - cy) / ry; return u * u + v * v > 1.02 ? null : this.lit(u * .96, v * .96, sp); }); }
  /* rounded box: r corner radius, b bevel width, c how barrel-like the face is */
  box(x, y, w, h, mt, o = {}) {
    const r = o.r == null ? 3 : o.r, b = o.b == null ? 3 : o.b, cv = o.c == null ? .3 : o.c, cx = x + (w - 1) / 2, cy = y + (h - 1) / 2, hw = w / 2, hh = h / 2, sp = mt.sp;
    return this.shape(x, y, x + w - 1, y + h - 1, mt, o, (px, py) => { const ux = px - cx, uy = py - cy, qx = Math.abs(ux) - hw + r, qy = Math.abs(uy) - hh + r, s = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; if (s > -.2) return null; const e = Math.max(0, 1 + (s + .5) / b); let gx = 0, gy = 0; if (e > 0) { if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); gx = qx / l; gy = qy / l; } else if (qx > qy) gx = 1; else gy = 1; gx *= Math.sign(ux) * e * .85; gy *= Math.sign(uy) * e * .85; } return this.lit(gx + ux / hw * cv, gy + uy / hh * cv, sp); });
  }
  /* tapered limb or tube */
  cap(x0, y0, x1, y1, r0, r1, mt, o = {}) { const R = Math.max(r0, r1), dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, sp = mt.sp; return this.shape(Math.min(x0, x1) - R, Math.min(y0, y1) - R, Math.max(x0, x1) + R, Math.max(y0, y1) + R, mt, o, (x, y) => { const t = clamp(((x - x0) * dx + (y - y0) * dy) / l2, 0, 1), r = r0 + (r1 - r0) * t, u = (x - x0 - dx * t) / r, v = (y - y0 - dy * t) / r; return u * u + v * v > 1.03 ? null : this.lit(u * .93, v * .93, sp); }); }
  /* any outline: flat list of x,y */
  poly(p, mt, o = {}) {
    const n = p.length / 2, b = o.b == null ? 3 : o.b, cv = o.c == null ? .3 : o.c, xs = p.filter((_, i) => !(i % 2)), ys = p.filter((_, i) => i % 2), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, sp = mt.sp;
    return this.shape(x0, y0, x1, y1, mt, o, (x, y) => {
      let inn = false, bd = 1e9, bx = 0, by = 0; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = p[i * 2], ay = p[i * 2 + 1], cx = p[j * 2], cy = p[j * 2 + 1]; if ((ay > y) !== (cy > y) && x < (cx - ax) * (y - ay) / (cy - ay) + ax) inn = !inn; const ex = cx - ax, ey = cy - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1), qx = ax + ex * t - x, qy = ay + ey * t - y, d = qx * qx + qy * qy; if (d < bd) { bd = d; bx = qx; by = qy; } }
      bd = Math.sqrt(bd); if (!inn && bd > .3) return null; const e = Math.max(0, 1 - bd / b), l = bd || 1; return this.lit((bd ? bx / l : 0) * e * .85 + (x - mx) / (x1 - x0 || 1) * 2 * cv, (bd ? by / l : 0) * e * .85 + (y - my) / (y1 - y0 || 1) * 2 * cv, sp);
    });
  }
  /* flat marks. mt is a material (with a tone) or a plain colour */
  r(x, y, w, h, mt, t = 3, o) { return this.shape(x, y, x + w - 1, y + h - 1, mt, { seam: 0, on: 1, ...o }, () => t); }
  p(x, y, mt, t = 3) { return this.r(x, y, 1, 1, mt, t); }
  g(x, y, w, h, col) { return this.r(x, y, w, h, col, 3, { glow: 1, on: 0 }); }
  l(x0, y0, x1, y1, mt, t = 3, th = 1, o) { const a = Math.abs(x1 - x0), b = Math.abs(y1 - y0), n = Math.max(a, b) || 1; for (let i = 0; i <= n; i++) this.r(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), th, th, mt, t, o); return this; }
  /* tone change along a line: creases, panel gaps, scratches */
  k(x0, y0, x1, y1, dt, th = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) { const X = Math.round(x0 + (x1 - x0) * i / n) + this.dx, Y = Math.round(y0 + (y1 - y0) * i / n) + this.dy; for (let j = 0; j < th; j++) for (let a = 0; a < th; a++) { const q = (Y + j) * this.w + X + a; if (X + a >= 0 && X + a < this.w && this.m[q] && !this.e[q]) this.t[q] = clamp(this.t[q] + dt, 0, 5.4); } } return this; }
  /* panel gap: dark line with a lit lip */
  gap(x0, y0, x1, y1) { const v = Math.abs(x1 - x0) < Math.abs(y1 - y0); this.k(x0, y0, x1, y1, -2.2); return this.k(x0 + (v ? -1 : 0), y0 + (v ? 0 : 1), x1 + (v ? -1 : 0), y1 + (v ? 0 : 1), .8); }
  rivets(...a) { for (let i = 0; i < a.length; i += 2) { this.k(a[i], a[i + 1], a[i], a[i + 1], 1.6); this.k(a[i], a[i + 1] + 1, a[i], a[i + 1] + 1, -1.6); } return this; }
  /* scuffs and chips on the last part painted */
  wear(seed, dens = .08, mt) { const id = this.n; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x; if (this.id[i] !== id) continue; const a = hash2(x + seed * 31, y + seed * 17), c = hash2((x >> 1) + seed * 7, (y >> 1) + seed); if (c < dens) { if (mt) this.m[i] = mt; this.t[i] -= a > .5 ? 1.2 : .5; } else if (a > 1 - dens * .5) this.t[i] += .9; this.t[i] = clamp(this.t[i], 0, 5.4); } return this; }
  /* finished frame: body and glowing pixels, facing right and left */
  done(o = {}) {
    const { w, h } = this, W = w + 2, H = h + 2, cv = newCanvas(W, H), gl = newCanvas(W, H), g = cv.getContext('2d'), G = gl.getContext('2d'), a = g.createImageData(W, H), b = G.createImageData(W, H), rim = o.rim ? hexRGB(o.rim) : null, ink = hexRGB(o.ink || '#07060b'), at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && this.m[y * w + x], ao = o.ao == null ? .8 : o.ao;
    let any = false; const set = (im, x, y, c, al = 255) => { const i = ((y + 1) * W + x + 1) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = al; };
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      const m = at(x, y); if (!m) { if (o.outline !== 0 && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) set(a, x, y, ink); continue; }
      const i = y * w + x, e = this.e[i]; let t = this.t[i]; if (!e) { t -= Math.max(0, y / h - .62) * ao * 2.4; t += BAY[(y & 3) * 4 + (x & 3)] * this.dith; } let c = m[clamp(Math.floor(t), 0, 5)];
      if (rim && !e && !at(x - 1, y) && y < h * .9) { const k = at(x, y - 1) ? .5 : .7; c = c.map((v, j) => v + (rim[j] - v) * k); } else if (rim && !e && !at(x - 2, y) && y < h * .8) c = c.map((v, j) => v + (rim[j] - v) * .2);
      set(a, x, y, e && o.dim ? c.map(v => v * o.dim) : c); if (e) { any = true; set(b, x, y, c); }
    }
    g.putImageData(a, 0, 0); G.putImageData(b, 0, 0); const flip = c => { const q = flipX(c); if (o.txt) { const [x, y, tw, th] = o.txt, X = x + 1 + (o.pad || 0), Y = y + 1 + (o.up || 0), n = q.getContext('2d'); n.setTransform(1, 0, 0, 1, 0, 0); n.clearRect(W - X - tw, Y, tw, th); n.drawImage(c, X, Y, tw, th, W - X - tw, Y, tw, th); } return q; };
    if (any) { const s = newCanvas(W, H), S = s.getContext('2d'); S.globalAlpha = .3; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) S.drawImage(gl, x, y); S.globalAlpha = .13; for (const [x, y] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]]) S.drawImage(gl, x, y); S.globalAlpha = 1; S.drawImage(gl, 0, 0); return { r: cv, l: flip(cv), gr: s, gl: flip(s) }; }
    return { r: cv, l: flip(cv) };
  }
}

function outline(cv, col = C.ink) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, src = g.getImageData(0, 0, w, h), d = src.data;
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  g.fillStyle = col;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
  return cv;
}

function tint(cv, col) { const o = newCanvas(cv.width, cv.height), g = o.getContext('2d'); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, o.width, o.height); return o; }
function flipX(cv) { const o = newCanvas(cv.width, cv.height), g = o.getContext('2d'); g.translate(cv.width, 0); g.scale(-1, 1); g.drawImage(cv, 0, 0); return o; }

/* A sprite is { w, h, draw(clay, pose) } in fine pixels. Pose: f frame, b breathing/step offset, run = 0-1 step cycle or -1.
   act = a held battle pose such as 'wind' or 'hit'. opt.pad / opt.up = extra canvas beside and above the body, for weapons.
   Baked frames are cached: idle[4], run[6], poses, each facing both ways, with a separate layer of glowing pixels.
   opt.txt = [x, y, w, h] marks lettering, which is kept readable when the sprite is mirrored. */
const SPR = {}, _baked = {};
function defSprite(id, w, h, draw, opt = {}) { SPR[id] = { w, h, draw, opt }; }
function bakeFrame(id, pose) { const s = SPR[id], X = s.opt.pad || 0, Y = s.opt.up || 0, d = new Clay(s.w + X * 2, s.h + Y); if (X || Y) d.mv(X, Y); s.draw(d, pose); return d.done(s.opt); }
/* poses that breathe; every other pose is one held frame */
const LIVE_POSE = { rest: 1, drawn: 1 };
class Baked {
  constructor(id) { const s = SPR[id], X = (s.opt.pad || 0) * 2, Y = s.opt.up || 0; this.id = id; this.still = !!s.opt.still; this.w = (s.w + 2) / HD; this.h = (s.h + 2) / HD; this.cw = (s.w + 2 + X) / HD; this.ch = (s.h + 2 + Y) / HD; this.c = {}; }
  fr(run, f, act) {
    const n = run && !this.still ? 6 : 4; f = act && !LIVE_POSE[act] ? 0 : ((f | 0) % n + n) % n; const k = (act || '') + (n === 6 ? 'r' : 'i') + f;
    return this.c[k] || (this.c[k] = bakeFrame(this.id, n === 6 ? { f, b: [0, 1, 2, 0, 1, 2][f], run: f / 6, act } : { f, b: act && !LIVE_POSE[act] ? 1 : [0, 1, 2, 1][f], run: -1, act }));
  }
  tint(col, act) { const k = 't' + (act || '') + col; return this.c[k] || (this.c[k] = (f => ({ r: tint(f.r, col), l: tint(f.l, col) }))(this.fr(0, 0, act))); }
}
function sprite(id) { return _baked[id] || (_baked[id] = new Baked(id)); }
/* feet-anchored draw; opt: {left, frame, run, act, flash, col (flat colour), alpha, sx, sy, lean (top pushed this far forward), glow} */
function drawSprite(g, id, x, y, o = {}) {
  const s = sprite(id), k = o.col || o.flash ? s.tint(o.col || '#ffffff', o.act) : s.fr(o.run, o.frame || 0, o.act), cv = o.glow ? (o.left ? k.gl : k.gr) : (o.left ? k.l : k.r); if (!cv) return;
  const w = Math.round(s.cw * (o.sx || 1) * HD) / HD, h = Math.round(s.ch * (o.sy || 1) * HD) / HD, X = Math.round((x - w / 2) * HD) / HD, Y = Math.round((y - h + 1) * HD) / HD; if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.lean) { const n = 12, H = cv.height, d = o.left ? -1 : 1; for (let i = 0; i < n; i++) { const a = Math.round(i * H / n), b = Math.round((i + 1) * H / n), q = Math.round(o.lean * d * Math.pow(1 - (a + b) / 2 / H, 1.3) * HD) / HD; g.drawImage(cv, 0, a, cv.width, b - a, X + q, Y + a / H * h, w, (b - a) / H * h); } }
  else g.drawImage(cv, X, Y, w, h); if (o.alpha != null) g.globalAlpha = 1;
}
function shadow(g, x, y, rx) { const p = new Pen(g), ry = Math.max(1.6, rx * .3); g.globalAlpha = .3; p.e(x, y, rx + 1.5, ry + 1, '#030308'); g.globalAlpha = .45; p.e(x, y, rx, ry, '#030308'); g.globalAlpha = 1; }

/* 5x7 bitmap digits and a few letters for in-canvas numbers. */
const GLY = {
  0:'01110 10001 10011 10101 11001 10001 01110',1:'00100 01100 00100 00100 00100 00100 01110',2:'01110 10001 00001 00110 01000 10000 11111',
  3:'11110 00001 00001 01110 00001 00001 11110',4:'00010 00110 01010 10010 11111 00010 00010',5:'11111 10000 11110 00001 00001 10001 01110',
  6:'00110 01000 10000 11110 10001 10001 01110',7:'11111 00001 00010 00100 01000 01000 01000',8:'01110 10001 10001 01110 10001 10001 01110',
  9:'01110 10001 10001 01111 00001 00010 01100','+':'00000 00100 00100 11111 00100 00100 00000','-':'00000 00000 00000 11111 00000 00000 00000',
  '%':'11001 11010 00010 00100 01000 01011 10011','!':'00100 00100 00100 00100 00100 00000 00100','?':'01110 10001 00001 00110 00100 00000 00100','x':'00000 00000 10001 01010 00100 01010 10001','=':'00000 00000 11111 00000 11111 00000 00000',
  A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 10001 11110 10001 10001 11110',C:'01111 10000 10000 10000 10000 10000 01111',D:'11110 10001 10001 10001 10001 10001 11110',
  E:'11111 10000 10000 11110 10000 10000 11111',F:'11111 10000 10000 11110 10000 10000 10000',G:'01111 10000 10000 10011 10001 10001 01111',H:'10001 10001 10001 11111 10001 10001 10001',
  I:'01110 00100 00100 00100 00100 00100 01110',K:'10001 10010 10100 11000 10100 10010 10001',L:'10000 10000 10000 10000 10000 10000 11111',M:'10001 11011 10101 10101 10001 10001 10001',
  N:'10001 11001 10101 10011 10001 10001 10001',O:'01110 10001 10001 10001 10001 10001 01110',P:'11110 10001 10001 11110 10000 10000 10000',R:'11110 10001 10001 11110 10100 10010 10001',
  S:'01111 10000 10000 01110 00001 00001 11110',T:'11111 00100 00100 00100 00100 00100 00100',U:'10001 10001 10001 10001 10001 10001 01110',V:'10001 10001 10001 10001 10001 01010 00100',W:'10001 10001 10001 10101 10101 11011 10001',J:'00111 00010 00010 00010 00010 10010 01100',Q:'01110 10001 10001 10001 10101 10010 01101','.':'00000 00000 00000 00000 00000 01100 01100',Y:'10001 10001 01010 00100 00100 00100 00100',Z:'11111 00001 00010 00100 01000 10000 11111',X:'10001 10001 01010 00100 01010 10001 10001',' ':'00000 00000 00000 00000 00000 00000 00000',
};
for (const k in GLY) GLY[k] = GLY[k].split(' ');
function txtW(s, sc = 1) { return String(s).length * 6 * sc - sc; }
function pxText(g, s, x, y, col, sc = 1, align = 0.5, ol = C.ink) {
  s = String(s).toUpperCase().replace(/[−–]/g, '-'); let cx = Math.round(x - txtW(s, sc) * align); y = Math.round(y);
  const pass = (dx, dy, c) => { g.fillStyle = c; let px = cx; for (const ch of s) { const G = GLY[ch] || GLY['?']; for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (G[j][i] === '1') g.fillRect(px + i * sc + dx, y + j * sc + dy, sc, sc); px += 6 * sc; } };
  if (ol) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2]]) pass(dx, dy, ol);
  pass(0, 0, col);
}

/* Dice faces as row widths, so every die has a recognisable silhouette. */
/* faces of each die as seen from the front: [x, y, ...] around the centre, then how lit the face is */
const DIE_FACES = (() => {
  const P = (r, a) => [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r], F = { 4: [[[0, -17, 11, 14, -17, 13], .4], [[0, -17, 17, 8, 11, 14], -1.3]], 6: [[[-16, -9, 8, -9, 8, 16, -16, 16], .2], [[-16, -9, -8, -16, 16, -16, 8, -9], 1.2], [[8, -9, 16, -16, 16, 9, 8, 16], -1.2]], 8: [[[0, -18, 14, 7, -14, 7], .5], [[0, -18, -14, 7, -17, -5], -.4], [[0, -18, 17, -5, 14, 7], -1], [[-14, 7, 14, 7, 0, 18], -1.5]], 10: [[[0, -18, 11, 3, 0, 10, -11, 3], .5], [[0, -18, -11, 3, -17, 3], -.2], [[0, -18, 17, 3, 11, 3], -1], [[-17, 3, -11, 3, 0, 10, 0, 18], -1], [[17, 3, 11, 3, 0, 10, 0, 18], -1.6]] };
  const lt = q => { let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; } const n = q.length / 2 * 18; return -(x / n * .6 + y / n) * 2 - .2; };
  F[12] = [[[0, 1, 2, 3, 4].flatMap(i => P(11, -90 + i * 72)), .5]]; for (let i = 0; i < 5; i++) { const q = [...P(11, -90 + i * 72), ...P(18, -90 + i * 72), ...P(18, -54 + i * 72), ...P(18, -18 + i * 72), ...P(11, -18 + i * 72)]; F[12].push([q, lt(q)]); }
  F[20] = [[[...P(12, -90), ...P(12, 30), ...P(12, 150)], .6]]; for (let i = 0; i < 3; i++) { const v = -90 + i * 120; for (const q of [[...P(12, v), ...P(18, v + 60), ...P(12, v + 120)], [...P(12, v), ...P(18, v), ...P(18, v + 60)], [...P(12, v), ...P(18, v), ...P(18, v - 60)]]) F[20].push([q, lt(q)]); } return F;
})();
const DIE_OFF = { 4: [-1, 2], 6: [-2, 1.5], 8: [0, -1], 10: [0, -1], 12: [0, 0], 20: [0, 0] }, _dice = {};
/* turn 0 is at rest, anything else is a tumbling frame */
function dieSprite(n, col, turn = 0) {
  const k = [n, col, turn].join(); if (_dice[k]) return _dice[k]; const d = new Clay(38, 38), m = rawMat(col), a = turn * .85, c = Math.cos(a), s = Math.sin(a), q = turn ? .94 : 1; d.dith = .5;
  for (const [f, t] of [...(DIE_FACES[n] || DIE_FACES[6])].reverse()) { const o = []; for (let i = 0; i < f.length; i += 2) o.push(19 + (f[i] * c - f[i + 1] * s) * q, 19 + (f[i] * s + f[i + 1] * c) * q); d.poly(o, m, { b: 2, c: .2, t: turn ? t * .7 : t, seam: 0 }); }
  return _dice[k] = d.done({ ao: 0 }).r;
}
function drawDie(g, n, val, x, y, o = {}) {
  const cv = dieSprite(n, o.col || C.cy, o.turn || 0), sc = o.sc || 1, w = 20 * sc, X = Math.round((x - w / 2) * HD) / HD, Y = Math.round((y - w / 2) * HD) / HD, a = o.alpha == null ? 1 : o.alpha; g.globalAlpha = a * .45; g.drawImage(tint(cv, '#000000'), X + sc, Y + 2 * sc, w, w); g.globalAlpha = a; g.drawImage(cv, X, Y, w, w);
  if (o.max) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4 * a; g.drawImage(tint(cv, C.yel3), X, Y, w, w); g.globalCompositeOperation = 'source-over'; } g.globalAlpha = a;
  if (val != null && !o.turn) { const f = DIE_OFF[n] || [0, 0]; pxText(g, val, x + .5 + f[0], y - 3 + f[1], o.max ? C.yel3 : '#fff', 1, .5, C.ink); } g.globalAlpha = 1;
}
