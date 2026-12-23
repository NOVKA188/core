'use strict';
/* Pixel art engine: palette, tiny drawing helpers, auto-outline, sprite baking. */
const C = {
  ink:'#0a0912', n1:'#151426', n2:'#232240', n3:'#35355c', n4:'#4f5280', n5:'#7c82ad', n6:'#b4bcd8', white:'#f2f6ff',
  fl1:'#2e4057', fl2:'#3f5a73', fl3:'#587a91',
  sk1:'#5a2e35', sk2:'#a65b45', sk3:'#f0b088',
  red1:'#7a1230', red2:'#e0284f', red3:'#ff6b7a', org1:'#b8481a', org:'#ff7a2e', org3:'#ffb066',
  yel1:'#b57d12', yel:'#ffc928', yel3:'#fff29a', grn1:'#12633f', grn:'#2fd66b', grn3:'#a5f5b4',
  cy1:'#0e5e78', cy:'#1fc8e8', cy3:'#9cf6ff', bl1:'#2344b8', bl:'#4c8dff',
  pu1:'#4a1f8c', pu:'#a24bff', pu3:'#e0a0ff', mg1:'#8c1465', mg:'#ff2fa0', mg3:'#ff9ad0',
};

function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* Pen: integer-only primitives so nothing is ever anti-aliased. */
class Pen {
  constructor(ctx, ox = 0, oy = 0) { this.c = ctx; this.ox = ox; this.oy = oy; }
  at(x, y) { return new Pen(this.c, this.ox + x, this.oy + y); }
  r(x, y, w, h, col) { this.c.fillStyle = col; this.c.fillRect(Math.round(x + this.ox), Math.round(y + this.oy), Math.round(w), Math.round(h)); return this; }
  p(x, y, col) { return this.r(x, y, 1, 1, col); }
  /* box with clipped corners, plus light top/left and dark bottom/right */
  b(x, y, w, h, col, hi, lo, cut = 1) {
    for (let i = 0; i < h; i++) { const k = Math.max(0, cut - Math.min(i, h - 1 - i)); this.r(x + k, y + i, w - 2 * k, 1, col); }
    if (lo) { this.r(x + cut, y + h - 1, w - 2 * cut, 1, lo); this.r(x + w - 1, y + cut, 1, h - 2 * cut, lo); }
    if (hi) { this.r(x + cut, y, w - 2 * cut - 1, 1, hi); this.r(x, y + cut, 1, h - 2 * cut - 1, hi); }
    return this;
  }
  e(cx, cy, rx, ry, col) {
    for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
      const t = 1 - (y * y) / (ry * ry); if (t < 0) continue;
      const hw = Math.floor(rx * Math.sqrt(t) + 0.001);
      this.r(cx - hw, cy + y, hw * 2 + 1, 1, col);
    } return this;
  }
  l(x0, y0, x1, y1, col, th = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let er = dx + dy;
    for (let n = 0; n < 400; n++) { this.r(x0, y0, th, th, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * er; if (e2 >= dy) { er += dy; x0 += sx; } if (e2 <= dx) { er += dx; y0 += sy; } }
    return this;
  }
  /* rows of characters mapped through a palette; '.' is empty */
  m(x, y, rows, pal) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const k = row[i]; if (k !== '.' && pal[k]) this.p(x + i, y + j, pal[k]); } }); return this; }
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

/* A sprite is { w, h, draw(pen, pose) }. Pose: f = frame 0-3, bob = 0/1, run = leg phase or -1.
   Baked frames are cached: idle[4], run[4], each with a flipped and a white-flash copy. */
const SPR = {}, _baked = {};
function defSprite(id, w, h, draw, opt = {}) { SPR[id] = { w, h, draw, opt }; }
function bakeFrame(id, pose) {
  const s = SPR[id], cv = newCanvas(s.w + 2, s.h + 2);
  s.draw(new Pen(cv.getContext('2d'), 1, 1), pose);
  if (s.opt.outline !== false) outline(cv, s.opt.outline || C.ink);
  return { r: cv, l: flipX(cv) };
}
function sprite(id) {
  if (_baked[id]) return _baked[id];
  if (!SPR[id]) throw new Error('No sprite ' + id);
  const o = { w: SPR[id].w + 2, h: SPR[id].h + 2, idle: [], run: [], white: null };
  for (let f = 0; f < 4; f++) {
    o.idle.push(bakeFrame(id, { f, bob: (f === 1 || f === 2) ? 1 : 0, run: -1 }));
    o.run.push(bakeFrame(id, { f, bob: f % 2 ? 1 : 0, run: f }));
  }
  o.white = { r: tint(o.idle[0].r, '#ffffff'), l: tint(o.idle[0].l, '#ffffff') };
  return _baked[id] = o;
}
/* feet-anchored draw; opt: {left, frame, run, flash, alpha, sx, sy, tint} */
function drawSprite(g, id, x, y, o = {}) {
  const s = sprite(id), set = o.flash ? null : (o.run ? s.run : s.idle), f = (o.frame | 0) % 4;
  const cv = o.flash ? (o.left ? s.white.l : s.white.r) : (o.left ? set[f].l : set[f].r);
  const sx = o.sx || 1, sy = o.sy || 1, w = Math.round(s.w * sx), h = Math.round(s.h * sy);
  if (o.alpha != null) g.globalAlpha = o.alpha;
  g.drawImage(cv, Math.round(x - w / 2), Math.round(y - h + 1), w, h);
  if (o.alpha != null) g.globalAlpha = 1;
}
function shadow(g, x, y, rx) { g.globalAlpha = 0.35; new Pen(g).e(Math.round(x), Math.round(y), rx, Math.max(1.6, rx * 0.3), C.ink); g.globalAlpha = 1; }

/* 5x7 bitmap digits and a few letters for in-canvas numbers. */
const GLY = {
  0:'01110 10001 10011 10101 11001 10001 01110',1:'00100 01100 00100 00100 00100 00100 01110',2:'01110 10001 00001 00110 01000 10000 11111',
  3:'11110 00001 00001 01110 00001 00001 11110',4:'00010 00110 01010 10010 11111 00010 00010',5:'11111 10000 11110 00001 00001 10001 01110',
  6:'00110 01000 10000 11110 10001 10001 01110',7:'11111 00001 00010 00100 01000 01000 01000',8:'01110 10001 10001 01110 10001 10001 01110',
  9:'01110 10001 10001 01111 00001 00010 01100','+':'00000 00100 00100 11111 00100 00100 00000','-':'00000 00000 00000 11111 00000 00000 00000',
  '!':'00100 00100 00100 00100 00100 00000 00100','?':'01110 10001 00001 00110 00100 00000 00100','x':'00000 00000 10001 01010 00100 01010 10001','=':'00000 00000 11111 00000 11111 00000 00000',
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
const DIE_ROWS = {
  4:[1,3,3,5,5,7,7,9,9,11,11,13,13,15,15], 6:[11,13,13,13,13,13,13,13,13,13,13,13,11], 8:[1,3,5,7,9,11,13,15,15,13,11,9,7,5,3,1],
  10:[1,3,5,7,9,11,13,15,15,15,13,11,7,3,1], 12:[5,9,13,15,15,15,15,15,15,13,11,7,3], 20:[1,5,9,13,15,15,15,15,15,15,15,15,13,9,5,1], 2:[5,9,11,13,13,13,13,13,13,13,11,9,5], 3:[1,3,5,7,7,9,9,11,11,13,13,15,13],
};
const _dice = {};
function dieSprite(n, col, hi, lo, turn = 0) {
  const k = [n, col, turn].join(); if (_dice[k]) return _dice[k];
  const rows = DIE_ROWS[n] || DIE_ROWS[6], cv = newCanvas(19, 19), p = new Pen(cv.getContext('2d'), 0, Math.floor((19 - rows.length) / 2));
  const sq = turn === 1 ? 0.65 : 1;
  rows.forEach((w, i) => { const ww = Math.max(1, Math.round(w * sq) | 1), x = 9 - (ww >> 1); p.r(x, i, ww, 1, col); p.r(x, i, Math.max(1, Math.round(ww * 0.22)), 1, hi); p.r(x + ww - Math.max(1, Math.round(ww * 0.2)), i, Math.max(1, Math.round(ww * 0.2)), 1, lo); });
  p.r(9 - ((Math.round(rows[rows.length - 1] * sq) | 1) >> 1), rows.length - 1, Math.round(rows[rows.length - 1] * sq) | 1, 1, lo);
  outline(cv); return _dice[k] = cv;
}
function drawDie(g, n, val, x, y, o = {}) {
  const col = o.col || C.cy, hi = o.hi || C.cy3, lo = o.lo || C.cy1;
  const cv = dieSprite(n, col, hi, lo, o.turn || 0), sc = o.sc || 1;
  if (o.alpha != null) g.globalAlpha = o.alpha;
  g.drawImage(cv, Math.round(x - 9.5 * sc), Math.round(y - 9.5 * sc), 19 * sc, 19 * sc);
  if (o.max) { g.globalAlpha = 1; const t = tint(cv, C.yel3); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; g.drawImage(t, Math.round(x - 9.5 * sc), Math.round(y - 9.5 * sc), 19 * sc, 19 * sc); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  if (val != null && !(o.turn === 1)) pxText(g, val, x + 0.5, y - 3 + (n === 4 ? 2 : 0), o.max ? C.yel3 : '#fff', 1, 0.5, C.ink);
  g.globalAlpha = 1;
}
