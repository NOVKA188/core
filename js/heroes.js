'use strict';
/* The playable cast, drawn facing right in fine pixels. Each hero has a pose table: where the hands go, how the weapon
   sits and how the feet are planted. Poses: idle and drawn on the map; rest, wind, high, hit, up, thrust, guard, cast and hurt in battle. */
M.fleece = mat('1b1c27 3d3f4d 676a7b 9397a6 bfc3cd e9ebf0'); M.navy = mat('060814 0b1130 121d49 1c2f6c 3156a6 86b4f4', .1); M.umber = mat('0c0608 1f0f12 3b1d1c 633226 995638 dd9a5e', .1);
M.ginger = mat('16070a 3f1210 742715 b0481b e07a30 ffc27c', .1); M.jet = mat('05060a 0c0e16 171b28 27304a 45557c 8ea6cf', .15); M.ivy = mat('040b0a 0a1a18 12302a 1d5043 38886b 9be6bd', .15); M.khaki = mat('12130f 262a1d 444a2f 6b7446 98a066 d2d79c');
const CLOSED = { 4: 'ssssssssssssssssss', 5: 'ssKsssssssssssKsss', 6: 'sssKKssssssssKKsss', 7: 'ssssKKKssssKKKssss', 8: 'sssKKssssssssKKsss', 9: 'ssKsssssssssssKsss', 12: '.sssssKKKKKssssh.' };
FACE.hurt = FACE.cool.map((r, i) => CLOSED[i] || r); FACE.bite = FACE.cool.map((r, i) => ({ 3: 'hssKKsssssssssKKsh', 12: '.sssssKWWWWKsssh.', 13: '..sssssKKKKssh...' })[i] || r);
/* arm: shoulder, elbow, hand */
function arm(d, p, m, o = {}) {
  const [a, b, c, e, x, y] = p, r = o.r || 3, t = o.t || 0, L = Math.hypot(x - c, y - e) || 1, ux = (x - c) / L, uy = (y - e) / L;
  d.cap(a, b, c, e, r, r * .95, m, { t }).cap(c, e, x - ux * 2, y - uy * 2, r * .95, r * .86, m, { t, seam: 0 }); if (o.cuff) d.cap(x - ux * 3.4, y - uy * 3.4, x - ux * 2.2, y - uy * 2.2, r * .95, r * .95, o.cuff, { t: t + (o.ct || 0) }); if (o.hand !== 0) d.ball(x, y, 2.4, 2.4, o.skin || SKIN.pale, { t: t + .5 });
}
/* katana held at x,y; a = angle, 0 forward, negative up; e = 1 edge down, -1 edge up. bare = hilt only */
function katana(d, x, y, a, e = 1, len = 40, bare) {
  const c = Math.cos(a), s = Math.sin(a), nx = -s * e, ny = c * e, at = (k, v) => [Math.round(x + c * k + nx * v), Math.round(y + s * k + ny * v)], dot = (k, v, m, t, w = 1) => { const [X, Y] = at(k, v); d.r(X, Y, w, w, m, t, { on: 0 }); };
  for (let k = -9; k <= 3; k += .5) { dot(k, 0, M.jet, 2.6, 2); } for (let k = -8; k <= 2; k += 3) dot(k, .5, M.white, 4);
  for (let v = -2.5; v <= 3; v += .5) dot(4.5, v, M.brass, v > 1 ? 4.6 : 3.4, 2);
  if (bare) return; for (let k = 6; k <= len; k += .5) { const v = -((k / len) ** 2) * 4.2; dot(k, v, M.steel, 2.7, 2); if (k < len - 3) dot(k, v + 1, M.steel, 4.3); dot(k, v + 1.8, M.white, 5.2); }
}
function saya(d, x, y, a, len = 38, hilt) { const c = Math.cos(a), s = Math.sin(a), X = x + c * len, Y = y + s * len; d.cap(x, y, x + c * len * .55, y + s * len * .55 - 1, 2, 2, M.jet, { t: .5 }).cap(x + c * len * .55, y + s * len * .55 - 1, X, Y - 3, 2, 1.6, M.jet, { t: .3, seam: 0 }).cap(X, Y - 3, X + c, Y - 3 + s, 1.8, 1.6, M.brass).cap(x + c * 7, y + s * 7, x + c * 9, y + s * 9, 2.4, 2.4, M.wine, { t: 1 }); if (hilt) katana(d, x - c * 5, y - s * 5, a + Math.PI, -1, 0, true); }

/* ---------- Tavi Quill: katana ---------- */
const TAVI = {
  idle: { n: [20, 39, 17, 45, 19, 50], f: [36, 39, 40, 44, 39, 49], tuck: 1 }, drawn: { n: [20, 39, 17, 45, 21, 49], f: [36, 39, 40, 44, 39, 49], open: 1 },
  rest: { n: [20, 39, 19, 47, 29, 48], f: [36, 39, 41, 44, 34, 47], k: [31, 48, -.36, 1], open: 1, dx: [3, -2] },
  wind: { n: [20, 39, 11, 43, 12, 41], f: [35, 39, 28, 44, 16, 43], k: [12, 41, 3.02, 1], back: 1, open: 1, dx: [5, -5], dy: 2 },
  high: { n: [20, 39, 40, 29, 44, 8], f: [36, 38, 47, 26, 46, 12], k: [45, 9, -2.45, -1], open: 1, dx: [4, -4] },
  hit: { n: [20, 39, 33, 42, 46, 42], f: [36, 39, 43, 45, 42, 43], k: [47, 42, .3, 1], open: 1, dx: [9, -8], dy: 3 },
  up: { n: [20, 39, 35, 37, 46, 25], f: [36, 39, 45, 37, 44, 28], k: [46, 25, -1.02, -1], open: 1, dx: [7, -5], dy: 1 },
  thrust: { n: [20, 39, 34, 41, 50, 38], f: [36, 39, 41, 44, 40, 41], k: [51, 38, -.02, 1], open: 1, dx: [10, -9], dy: 3 },
  iai: { n: [20, 39, 30, 47, 38, 45], f: [36, 39, 40, 46, 31, 48], tuck: 2, dx: [7, -7], dy: 4 },
  guard: { n: [20, 39, 33, 47, 44, 42], f: [36, 39, 44, 45, 43, 45], k: [44, 42, -1.72, -1], open: 1, dx: [3, -5], dy: 1 },
  cast: { n: [20, 39, 30, 46, 38, 44], f: [36, 39, 41, 46, 32, 47], tuck: 2, dx: [2, -2] },
  hurt: { n: [20, 39, 12, 45, 9, 43], f: [36, 39, 42, 42, 45, 38], k: [9, 43, 2.5, 1], open: 1, dx: [5, 1], mood: 'hurt' },
};
defSprite('tavi', 56, 63, (d, q) => {
  const p = TAVI[q.act] || TAVI.idle, b = q.b + (p.dy || 0), h = p.dy || 0, wag = Math.round(Math.sin(q.f / 2 * Math.PI) * 1.5), run = q.run >= 0, fl = run ? -4 : 0, on = a => a.map((v, i) => i % 2 ? v + b : v), F = M.fleece; d.dith = .06;
  if (p.k && p.back) katana(d, p.k[0], p.k[1] + b, p.k[2], p.k[3]);
  d.poly([15, 9 + b, 7, 19 + b, 9, 22 + b, 4, 31 + b, 7, 32 + b, 1 + wag, 43 + b + fl, 8 + wag, 41 + b + fl, 6 + wag, 49 + b + fl, 14 + wag, 45 + b + fl, 17, 50 + b, 22, 40 + b, 24, 14 + b], M.navy, { b: 3, t: -.9 });      // hair behind
  d.l(9, 25 + b, 5 + wag, 38 + b + fl, M.navy, 1).l(14, 26 + b, 10 + wag, 43 + b + fl, M.navy, 1).l(11, 23 + b, 7 + wag, 38 + b + fl, M.navy, 3.4).l(16, 30 + b, 14, 42 + b, M.navy, 3.2);
  if (!p.tuck) saya(d, 27, 46 + b, 2.75, 36); else if (p.tuck === 1) saya(d, 30, 45 + b, 2.7, 36, 1);
  const [f1, f0] = p.dx || [0, 0]; leg(d, q, 31, 47 + h, 61, 1, M.black, M.white, 3.3, { dx: f1 }); leg(d, q, 23, 47 + h, 61, 0, M.black, M.white, 3.3, { dx: f0, trim: M.navy });
  arm(d, on(p.f), F, { t: -.5, cuff: F, ct: -1 });                                                    // far arm
  d.poly([18, 34 + b, 37, 34 + b, 39, 42 + b, 38, 51 + h, 18, 51 + h, 16, 43 + b], F, { b: 4, c: .4, t: .35 });                                  // hoodie
  d.r(18, 49 + h, 21, 3, F, 1.6); for (let x = 19; x < 39; x += 2) d.r(x, 49 + h, 1, 3, F, 2.5);                                            // ribbed hem
  d.k(23, 43 + b, 21, 48 + h, -1.6).k(35, 43 + b, 37, 48 + h, -1.6).k(23, 43 + b, 35, 43 + b, -1.2).k(24, 44 + b, 34, 44 + b, .8).k(18, 38 + b, 20, 46 + b, -.8);     // front pocket
  if (p.tuck === 2) saya(d, 31, 47 + b, 2.62, 38, 1);
  d.poly([7, 30 + b, 16, 28 + b, 24, 34 + b, 34, 34 + b, 41, 30 + b, 44, 34 + b, 37, 40 + b, 28, 41 + b, 16, 41 + b, 8, 37 + b], F, { b: 3, c: .4, t: .4 }).k(11, 35 + b, 22, 39 + b, -1.5).k(12, 32 + b, 20, 36 + b, 1).k(31, 39 + b, 40, 35 + b, -1.5);   // hood, down
  d.poly([9, 22 + b, 9, 12 + b, 15, 4 + b, 25, 0 + b, 35, 1 + b, 42, 7 + b, 45, 17 + b, 43, 29 + b, 38, 34 + b, 16, 34 + b, 11, 30 + b], M.navy, { b: 5, t: -1.1 }); face(d, 21, 14 + b, { iris: ['#3a1f1a', '#b5652a', '#ffd08a'], map: FACE[p.mood] }); lens(d, 20, 15 + b);
  d.r(24, 30 + b, 13, 3, M.black, 2, { on: 0 }).r(25, 31 + b, 11, 1, M.black, 2.9);                                                          // collar under the chin
  d.poly([12, 32 + b, 19, 33 + b, 25, 36 + b, 34, 36 + b, 39, 33 + b, 43, 32 + b, 42, 37 + b, 35, 41 + b, 28, 42 + b, 19, 41 + b, 13, 38 + b], F, { b: 3, c: .35, t: .5 }).k(16, 37 + b, 25, 40 + b, -1.4).k(32, 40 + b, 39, 36 + b, -1.4).k(20, 34 + b, 26, 37 + b, .8);   // hood folds in front
  d.r(25, 40 + b, 1, 5, M.white, 4.4).r(32, 40 + b, 1, 4, M.white, 4.4).r(25, 45 + b, 1, 1, M.brass, 4).r(32, 44 + b, 1, 1, M.brass, 4);                         // drawstrings
  d.poly([10, 24 + b, 9, 13 + b, 15, 4 + b, 25, 0 + b, 35, 1 + b, 42, 7 + b, 45, 17 + b, 43, 26 + b, 41, 17 + b, 38, 12 + b, 37, 17 + b, 34, 11 + b, 32, 16 + b, 30, 20 + b, 29, 13 + b, 25, 16 + b, 23, 12 + b, 19, 18 + b, 17, 27 + b, 14, 24 + b], M.navy, { b: 3, c: .35, t: -.1 });
  lock(d, M.navy, 41, 15 + b, 42, 26 + b, 39, 38 + b, 2.2, -.2, 0); lock(d, M.navy, 18, 20 + b, 18, 29 + b, 21, 40 + b, 2.2, .1, 0);
  for (const [x0, y0, x1, y1, t] of [[17, 9, 21, 5, 4.4], [18, 11, 24, 5, 4.4], [27, 3, 31, 3, 4.4], [29, 5, 35, 5, 4.4], [37, 7, 40, 10, 4.4], [20, 8, 22, 6, 5], [31, 4, 33, 4, 5], [42, 19, 42, 24, 4.4], [18, 24, 18, 28, 4.4], [12, 14, 13, 11, 3.4]]) d.l(x0, y0 + b, x1, y1 + b, M.navy, t);
  for (const [x0, y0, x1, y1] of [[25, 2, 21, 12], [29, 1, 29, 11], [34, 3, 36, 12], [15, 8, 13, 20], [39, 8, 42, 16]]) d.l(x0, y0 + b, x1, y1 + b, M.navy, 1);
  d.ball(13, 22 + b, 4, 5, M.iron, { t: .6 }).ball(13, 22 + b, 2.2, 3, M.black).g(12, 21 + b, 2, 3, '#2fd0ee').cap(11, 18 + b, 8, 9 + b, 1, .7, M.steel).g(7, 7 + b, 2, 2, q.f % 2 ? '#46e6f5' : '#14606e');       // ear unit
  if (p.k && !p.back) katana(d, p.k[0], p.k[1] + b, p.k[2], p.k[3]); arm(d, on(p.n), F, { cuff: F, ct: -1.2, t: .35 });
}, { rim: '#2a62a8', pad: 32, up: 26 });
/* ---------- Brickell Ode: wall ---------- */
/* g = breaker arm: elbow, gauntlet corner; n = plain hand */
const BRICK = {
  idle: { g: [41, 34, 42, 32] }, rest: { g: [42, 34, 44, 31], dx: [4, -3], dy: 1 }, wind: { g: [2, 36, -14, 25], dx: [5, -6], dy: 2, n: [12, 33, 20, 42, 33, 40] }, high: { g: [47, 14, 28, -20], dx: [5, -4], n: [12, 32, 6, 40, 8, 47] },
  hit: { g: [50, 36, 60, 28], dx: [11, -9], dy: 3 }, thrust: { g: [50, 36, 60, 28], dx: [11, -9], dy: 3 }, slam: { g: [48, 42, 54, 39], dx: [9, -9], dy: 6 }, up: { g: [50, 24, 48, -2], dx: [7, -5] },
  guard: { g: [41, 34, 38, 21], dx: [5, -7], dy: 3, n: [12, 33, 24, 44, 38, 42] }, cast: { g: [42, 36, 42, 35], n: [12, 32, 12, 42, 22, 36], dx: [2, -2] }, hurt: { g: [38, 38, 36, 40], dx: [5, 2], mood: 'hurt' },
};
defSprite('brickell', 60, 60, (d, q) => {
  const p = BRICK[q.act] || BRICK.idle, h = p.dy || 0, b = q.b + h, [f1, f0] = p.dx || [0, 0];
  leg(d, q, 31, 43 + h, 58, 1, M.denim, M.black, 4.2, { dx: f1 }); leg(d, q, 20, 43 + h, 58, 0, M.denim, M.black, 4.2, { dx: f0, trim: M.steel });
  if (!p.n) d.cap(12, 32 + b, 8, 43 + b, 4.6, 3.8, M.hazard, { t: -.4 }).ball(8, 46 + b, 3.6, 3.4, SKIN.brown, { t: .6 }).k(6, 47 + b, 10, 48 + b, -1);
  d.poly([10, 27 + b, 37, 26 + b, 41, 36 + b, 40, 47 + h, 33, 45 + h, 25, 48 + h, 17, 45 + h, 9, 49 + h, 8, 38 + b], M.hazard, { b: 5, c: .4 }).wear(4, .08);     // heavy coat
  d.poly([24, 28 + b, 34, 28 + b, 32, 47 + h, 26, 47 + h], M.black, { b: 2, t: .8 }).r(25, 39 + h, 9, 3, M.iron, 3).r(28, 39 + h, 3, 3, M.brass, 4).k(27, 32 + b, 32, 33 + b, .9).k(27, 35 + b, 32, 36 + b, .9);
  d.gap(23, 30 + b, 24, 46 + h).k(35, 30 + b, 34, 45 + h, -1.8).k(14, 38 + b, 19, 43 + h, -1).k(12, 41 + h, 16, 46 + h, -1).r(11, 43 + h, 12, 2, M.white, 3.6).r(35, 42 + h, 5, 2, M.white, 3.6);
  d.k(13, 32 + b, 20, 33 + b, -1.2).r(14, 34 + b, 6, 4, M.black, 1.6).p(15, 35 + b, M.hazard, 4).p(18, 35 + b, M.hazard, 4).r(15, 37 + b, 4, 1, M.hazard, 4);
  if (p.n) arm(d, p.n.map((v, i) => i % 2 ? v + b : v), M.hazard, { r: 4.4, skin: SKIN.brown, t: .1 });
  d.dith = .06;
  d.ball(8, 10 + b, 6.5, 6.5, M.umber, { t: .2 }).l(5, 7 + b, 9, 5 + b, M.umber, 4).l(4, 11 + b, 8, 15 + b, M.umber, 1).l(8, 9 + b, 12, 14 + b, M.umber, 1);          // bun
  d.poly([9, 18 + b, 11, 7 + b, 18, 1 + b, 28, 0 + b, 37, 4 + b, 41, 13 + b, 40, 25 + b, 36, 29 + b, 16, 29 + b, 11, 26 + b], M.umber, { b: 5, t: -.9 }); face(d, 20, 12 + b, { skin: SKIN.brown, iris: ['#4a2a0c', '#c98a24', '#ffe08a'], blush: '#b5623f', lip: '#5a1f1c', under: '#5c2a1c', map: FACE[p.mood] });
  d.r(21, 24 + b, 4, 3, M.white, 4.4, { on: 0 }).r(22, 25 + b, 2, 1, M.white, 3);                                                       // plaster on the cheek
  d.poly([9, 24 + b, 9, 11 + b, 15, 3 + b, 26, 0 + b, 36, 3 + b, 41, 11 + b, 41, 22 + b, 38, 14 + b, 36, 17 + b, 33, 12 + b, 28, 16 + b, 24, 13 + b, 20, 18 + b, 18, 28 + b, 13, 27 + b], M.umber, { b: 3, c: .35 });
  for (const [x0, y0, x1, y1, t] of [[17, 5, 21, 3, 4.3], [25, 2, 30, 2, 4.3], [33, 4, 36, 6, 4.3], [13, 17, 14, 23, 3.6], [17, 19, 17, 25, 4.3], [40, 14, 40, 19, 3.8]]) d.l(x0, y0 + b, x1, y1 + b, M.umber, t); d.l(16, 15 + b, 15, 25 + b, M.umber, 1).l(24, 1 + b, 21, 6 + b, M.umber, 1).l(31, 2 + b, 32, 6 + b, M.umber, 1);
  d.poly([10, 8 + b, 24, 6 + b, 40, 7 + b, 40, 11 + b, 25, 10 + b, 10, 13 + b], M.teal, { b: 1.5, t: .3 }).poly([10, 10 + b, 1, 14 + b, 3, 19 + b, 7, 15 + b, 10, 14 + b], M.teal, { t: -.3 }).g(31, 8 + b, 4, 2, '#5ff0ff');
  d.ball(14.5, 21 + b, 2.2, 3, M.steel).p(14, 20 + b, M.steel, 5).dith = .22;
  const [ex, ey, gx, gy0] = p.g, gy = gy0 + b, sx = gx < 0 ? 14 : 38, G = gx > 0 ? 0 : 1;                                                       // breaker arm
  d.cap(sx, 32 + b, ex, ey + b, 5.4, 5, M.gun).cap(ex, ey + b, gx + (G ? 15 : 3), gy + (gy0 < 0 ? 16 : 7), 5, 5, M.gun, { seam: 0 }).ball(sx - 1, 31 + b, 5.6, 5.6, M.hazard).rivets(sx - 3, 29 + b, sx + 1, 33 + b);
  d.box(gx, gy, 18, 19, M.gun, { r: 4, b: 4 }).wear(7, .08).box(gx - 1, gy + 4, 7, 12, M.steel, { r: 2, b: 2 }).box(gx + 7, gy + 1, 11, 5, M.steel, { r: 2, b: 2 }).box(gx + 7, gy + 6, 11, 5, M.steel, { r: 2, b: 2 }).box(gx + 7, gy + 11, 11, 5, M.steel, { r: 2, b: 2 });
  const hot = /wind|high|hit|slam|up|thrust/.test(q.act || ''); d.r(gx, gy + 7, 4, 6, M.black, 0).g(gx + 1, gy + 8, 2, 4, hot ? '#ffe08a' : q.f % 2 ? '#ff8a3a' : '#ff5a22').rivets(gx + 3, gy + 2, gx + 5, gy + 17); if (hot) d.g(gx + 8, gy + 5, 9, 1, '#ff7a22').g(gx + 8, gy + 10, 9, 1, '#ff7a22');
}, { rim: '#c23a5e', pad: 26, up: 24 });

/* ---------- Ansel Naught: one big die ---------- */
function revolver(d, x, y, a) {
  const c = Math.cos(a), s = Math.sin(a), P = (k, v) => [x + c * k - s * v, y + s * k + c * v], cap = (k0, v0, k1, v1, r, m, o) => d.cap(...P(k0, v0), ...P(k1, v1), r, r, m, o);
  cap(-1, 1, -3, 7, 2, M.purple, { t: .6 }); cap(1, -3, 21, -3, 1.5, M.steel, { t: .3 }); cap(3, -.5, 14, -.5, 1.1, M.iron, { t: .4 }); d.ball(...P(4.5, -2), 3.4, 3.4, M.gun).ball(...P(4.5, -2), 1.2, 1.2, M.black); cap(20, -5, 21, -5, .6, M.brass, { t: 1 }); const [gx, gy] = P(12, -2); d.g(Math.round(gx - 2), Math.round(gy), 4, 1, '#33d6e6');
}
const ANSEL = {
  idle: {}, rest: { n: [15, 35, 20, 44, 32, 43], k: [33, 43, .1], dx: [2, -2] }, wind: { n: [16, 35, 32, 37, 47, 33], k: [48, 33, -.03], dx: [6, -5], dy: 1 }, hit: { n: [16, 35, 30, 36, 43, 29], k: [44, 29, -.55], dx: [6, -7], dy: 2 },
  high: { n: [16, 35, 34, 34, 46, 22], k: [47, 21, -1.35], dx: [3, -3] }, thrust: { n: [16, 35, 32, 40, 50, 38], k: [51, 38, .06], dx: [9, -8], dy: 3 }, guard: { n: [16, 35, 30, 42, 42, 38], k: [42, 38, -1.5], dx: [3, -5], dy: 2, die: [2, 6] }, cast: { n: [15, 35, 18, 44, 28, 45], k: [29, 45, .35], dx: [1, -1], die: [5, -14] }, hurt: { n: [15, 35, 9, 42, 7, 38], k: [6, 38, 3.6], dx: [5, 2], mood: 'hurt', die: [6, -6] },
};
for (const [a, b] of [['up', 'hit'], ['slam', 'thrust']]) ANSEL[a] = ANSEL[b];
defSprite('ansel', 56, 62, (d, q) => {
  const p = ANSEL[q.act] || ANSEL.idle, h = p.dy || 0, b = q.b + h, run = q.run >= 0, sw = run ? Math.round(Math.sin(q.run * TAU) * 2) : 0, [f1, f0] = p.dx || [0, 0], [kx, ky] = p.die || [0, 0], fl = ([0, -2, -3, -1, -1, -2][q.f] || 0) + ky;
  leg(d, q, 27, 47 + h, 60, 1, M.black, M.iron, 3.2, { trim: M.purple, dx: f1 }); leg(d, q, 19, 47 + h, 60, 0, M.black, M.iron, 3.2, { trim: M.purple, dx: f0 });
  d.poly([12, 28 + b, 35, 28 + b, 38, 42 + h, 36 + sw, 52, 32, 49, 28 + sw, 54, 23, 50, 18 + sw, 55, 14, 50, 7 + sw - (h ? 5 : 0), 54, 8, 42 + h], M.purple, { b: 5, c: .55 });    // torn cloak
  for (const [x, y, u, v] of [[15, 34, 12, 52], [21, 36, 19, 51], [32, 35, 33, 49]]) d.k(x, y + b, u + sw, v, -1.3).k(x + 1, y + b, u + 1 + sw, v, .7);
  d.poly([22, 32 + b, 31, 32 + b, 32, 50, 25, 50], M.black, { b: 2, t: .8 }).r(23, 39 + b, 9, 2, M.iron, 3).r(26, 39 + b, 3, 2, M.brass, 4).k(27, 34 + b, 28, 38 + b, .8);
  for (let i = 0; i < 3; i++) d.g(25 + i, 43 + h + i * 2, 2, 1, i % 2 ? '#1e8fa3' : '#33d6e6');
  d.cap(35, 34 + b, 41 + kx, 37 + b + ky * .7, 3.4, 3, M.purple).ball(43 + kx, 37 + b + ky * .7, 2.6, 2.4, SKIN.pale, { t: .8 });
  d.dith = .08; d.poly([12, 6 + b, 3, 9 + b, 0, 18 + b, 5, 21 + b, 8, 17 + b, 12, 17 + b], M.purple, { t: -.7 });                    // hood, with its tail hanging behind
  d.poly([4, 24 + b, 5, 12 + b, 11, 4 + b, 20, 0 + b, 31, 0 + b, 38, 4 + b, 43, 13 + b, 42, 26 + b, 36, 33 + b, 24, 35 + b, 11, 33 + b], M.purple, { b: 7, c: .4, t: -.4 });
  d.k(9, 10 + b, 8, 24 + b, -1).k(14, 4 + b, 10, 16 + b, 1.2).k(20, 2 + b, 13, 11 + b, -1).k(28, 2 + b, 20, 5 + b, 1.2).l(17, 3 + b, 13, 8 + b, M.purple, 4.4).l(24, 1 + b, 29, 1 + b, M.purple, 4.4);
  d.poly([16, 12 + b, 23, 5 + b, 34, 5 + b, 40, 12 + b, 40, 27 + b, 34, 32 + b, 22, 32 + b, 16, 26 + b], M.black, { b: 3, t: -1 });
  face(d, 20, 13 + b, { iris: ['#4a2f6b', '#8f78c4', '#e0d4ff'], lip: '#8c4358', map: FACE[p.mood] });
  d.r(30, 17 + b, 7, 2, INK, 3).r(31, 19 + b, 6, 4, M.iron, 2, { on: 0 }).r(30, 23 + b, 6, 1, M.steel, 3.6).g(32, 19 + b, 3, 4, '#1fa7b8').g(32, 20 + b, 2, 2, '#e4ffff').r(36, 18 + b, 2, 6, M.steel, 3.8);          // the counting eye
  d.poly([16, 27 + b, 15, 17 + b, 19, 9 + b, 27, 5 + b, 35, 6 + b, 40, 12 + b, 40, 17 + b, 37, 12 + b, 35, 16 + b, 32, 12 + b, 28, 17 + b, 26, 12 + b, 22, 18 + b, 20, 23 + b, 21, 34 + b, 17, 31 + b], M.white, { b: 2, c: .3, t: .4 });   // white hair
  d.l(24, 8 + b, 20, 15 + b, M.white, 2).l(29, 7 + b, 28, 13 + b, M.white, 2).l(34, 8 + b, 35, 13 + b, M.white, 2).l(18, 17 + b, 18, 28 + b, M.white, 2.2).l(21, 9 + b, 18, 14 + b, M.white, 5).l(27, 7 + b, 25, 10 + b, M.white, 5).l(32, 7 + b, 32, 10 + b, M.white, 5);
  lock(d, M.white, 38, 16 + b, 39, 24 + b, 37, 33 + b, 1.6, .1, 0);
  d.box(18, 29 + b, 20, 6, M.black, { r: 2, b: 2, t: .9 }).k(20, 32 + b, 36, 32 + b, -1).dith = .22;              // collar
  const X = 41 + kx, Y = 24 + fl; d.poly([X, Y, X + 7, Y - 4, X + 14, Y, X + 14, Y + 8, X + 7, Y + 12, X, Y + 8], M.bone, { b: 1, c: .3 }).poly([X, Y, X + 7, Y - 4, X + 14, Y, X + 7, Y + 4], M.bone, { b: 1, t: 1.4, seam: 0 }).poly([X, Y + 1, X + 7, Y + 4, X + 7, Y + 12, X, Y + 8], M.bone, { b: 1, t: -1, seam: 0 });   // floating die
  d.g(X + 6, Y - 1, 3, 2, '#ff3355').g(X + 2, Y + 4, 2, 2, '#c81f42').g(X + 4, Y + 7, 2, 2, '#c81f42').g(X + 10, Y + 5, 2, 2, '#ff3355');
  if (p.k) { revolver(d, p.k[0], p.k[1] + b, p.k[2]); arm(d, p.n.map((v, i) => i % 2 ? v + b : v), M.purple, { r: 3.2, cuff: M.black, ct: .6, t: .4 }); }
}, { rim: '#c02c74', pad: 26, up: 14 });

/* ---------- Rook Adair: combo ---------- */
function glove(d, x, y, ux, uy, t = 0) { d.cap(x - ux * 8, y - uy * 8, x - ux * 5, y - uy * 5, 3.4, 3.8, M.white, { t: t - .4 }).ball(x, y, 6.2, 5.8, M.red, { t: t + .3 }).ball(x - ux * 1.5 + uy * 3.4, y - uy * 1.5 - ux * 3.4, 2.4, 2.4, M.red, { t: t + .5 }); d.g(Math.round(x + ux * 3 - 1), Math.round(y + uy * 3 - 2), 2, 1, '#ffd36a').g(Math.round(x + ux * 3 - 1), Math.round(y + uy * 3 + 1), 2, 1, '#ffd36a'); }
const ROOK = {
  idle: { n: [17, 38, 13, 43, 16, 47], f: [38, 38, 42, 42, 40, 46] }, rest: { n: [17, 38, 21, 47, 35, 38], f: [38, 38, 46, 43, 48, 32], dx: [5, -4], dy: 1 }, wind: { n: [17, 38, 4, 43, 5, 37], f: [38, 38, 46, 42, 50, 34], dx: [6, -6], dy: 2 },
  hit: { n: [18, 38, 38, 38, 60, 34], f: [38, 38, 34, 44, 38, 34], dx: [12, -10], dy: 3 }, thrust: { n: [17, 38, 18, 46, 30, 39], f: [38, 38, 50, 37, 62, 31], dx: [10, -7], dy: 2 }, slam: { n: [18, 38, 36, 44, 54, 45], f: [38, 38, 42, 42, 44, 32], dx: [11, -8], dy: 5 },
  high: { n: [17, 38, 14, 49, 24, 54], f: [38, 38, 46, 40, 46, 30], dx: [7, -5], dy: 6 }, up: { n: [18, 36, 40, 30, 51, 8], f: [38, 38, 34, 45, 38, 37], dx: [6, -5], dy: -2 },
  guard: { n: [17, 38, 26, 45, 37, 30], f: [38, 38, 48, 42, 48, 27], dx: [4, -5], dy: 3 }, cast: { n: [17, 38, 18, 47, 32, 41], f: [38, 38, 48, 44, 44, 41], dx: [3, -3] }, hurt: { n: [17, 38, 10, 46, 8, 42], f: [38, 38, 44, 46, 46, 42], dx: [5, 2], mood: 'hurt' },
};
defSprite('rook', 58, 61, (d, q) => {
  const p = ROOK[q.act] || ROOK.idle, h = p.dy || 0, b = q.b + h, on = a => a.map((v, i) => i % 2 ? v + b : v), [f1, f0] = p.dx || [0, 0], S = SKIN.tan, fist = (a, t) => { const [, , c, e, x, y] = on(a), L = Math.hypot(x - c, y - e) || 1; glove(d, x, y, (x - c) / L, (y - e) / L, t); }, limb = (a, t) => { const v = on(a), L = Math.hypot(v[4] - v[2], v[5] - v[3]) || 1, ux = (v[4] - v[2]) / L, uy = (v[5] - v[3]) / L; arm(d, [v[0], v[1], v[2], v[3], v[4] - ux * 3, v[5] - uy * 3], S, { r: 3.1, hand: 0, t: t + .1 }); };
  leg(d, q, 32, 48 + h, 59, 1, S, M.black, 3.3, { dx: f1, trim: M.red }); leg(d, q, 23, 48 + h, 59, 0, S, M.black, 3.3, { dx: f0, trim: M.red });
  limb(p.f, -.6); fist(p.f, -.5);
  d.poly([18, 44 + h, 38, 44 + h, 40, 53 + h, 30, 52 + h, 28, 50 + h, 26, 53 + h, 15, 53 + h], M.red, { b: 3, c: .5 }).r(17, 45 + h, 2, 8, M.white, 4).r(18, 43 + h, 20, 2, M.white, 3.8);     // shorts
  d.poly([17, 34 + b, 38, 34 + b, 38, 44 + h, 18, 44 + h], M.black, { b: 4, c: .5, t: 1 }).k(27, 36 + b, 28, 43 + h, -.8).r(24, 37 + b, 8, 4, M.red, 3).r(26, 38 + b, 4, 2, M.white, 4.4);      // vest
  d.dith = .06; d.cap(28, 31 + b, 28, 35 + b, 4.5, 5, S, { t: -1 });
  d.poly([12, 24 + b, 11, 12 + b, 17, 5 + b, 27, 2 + b, 36, 4 + b, 41, 11 + b, 41, 24 + b, 36, 31 + b, 22, 32 + b, 16, 30 + b], M.jet, { b: 4, t: -1 }); face(d, 21, 14 + b, { skin: S, iris: ['#3a1210', '#b8402a', '#ffb08a'], blush: '#d9825e', lip: '#7a332c', under: '#8a4a38', map: FACE[p.mood] || (/hit|up|slam|thrust|wind|high/.test(q.act || '') ? FACE.bite : null) });
  d.ball(17, 22 + b, 2.6, 3.4, S, { t: -.2 }).r(25, 22 + b, 5, 2, M.white, 4.4, { on: 0 }).r(26, 23 + b, 3, 1, M.white, 3.2);                                                                // ear, tape on the nose
  d.poly([11, 8 + b, 26, 7 + b, 42, 8 + b, 42, 12 + b, 26, 11 + b, 11, 13 + b], M.red, { b: 1.5, t: .3 }).poly([12, 9 + b, 3, 12 + b + (q.f % 2), 0, 18 + b, 5, 17 + b, 12, 13 + b], M.red, { t: -.4 });      // headband
  d.poly([13, 17 + b, 9, 13 + b, 12, 9 + b, 8, 4 + b, 16, 4 + b, 16, -1 + b, 23, 2 + b, 27, -3 + b, 31, 1 + b, 37, -1 + b, 37, 4 + b, 44, 5 + b, 41, 9 + b, 34, 8 + b, 25, 8 + b, 17, 10 + b], M.jet, { b: 3, c: .35, t: .2 });      // spikes over the band
  d.poly([22, 12 + b, 26, 11 + b, 24, 18 + b], M.jet, { b: 1, t: .2 }).poly([28, 11 + b, 34, 11 + b, 30, 19 + b], M.jet, { b: 1, t: .3 }).poly([35, 11 + b, 41, 12 + b, 40, 19 + b, 37, 15 + b], M.jet, { b: 1 }).poly([13, 12 + b, 20, 12 + b, 18, 21 + b, 15, 18 + b, 13, 25 + b], M.jet, { b: 1.5, t: .1 });
  for (const [x0, y0, x1, y1, t] of [[16, 2, 19, 5, 4.6], [24, 1, 26, 4, 4.6], [33, 2, 35, 4, 4.6], [12, 6, 16, 7, 3.8], [29, 13, 30, 15, 4.4], [39, 6, 41, 6, 4.4], [15, 14, 15, 17, 4]]) d.l(x0, y0 + b, x1, y1 + b, M.jet, t); d.dith = .22;
  limb(p.n, .1); fist(p.n, .1);
}, { rim: '#b0344a', pad: 26, up: 14 });

/* ---------- Juno Marsh: swarm ---------- */
function drone(d, x, y, f, eye = '#ffb43c') { const s = f % 2; d.cap(x - 6, y - 4, x + 6, y - 4, 1, 1, M.iron); for (const a of [-6, 6]) d.r(x + a - (s ? 4 : 2), y - 6, s ? 9 : 5, 1, M.white, 3.4, { on: 0 }); d.ball(x, y, 5, 4, M.olive, { t: .4 }).ball(x + 2, y + .5, 2.4, 2.2, M.black).g(x + 2, y, 2, 2, eye).l(x - 3, y + 4, x - 4, y + 6, M.steel, 3).l(x + 1, y + 4, x + 2, y + 6, M.steel, 3); }
function nailgun(d, x, y, a) { const c = Math.cos(a), s = Math.sin(a), P = (k, v) => [x + c * k - s * v, y + s * k + c * v], cap = (k0, v0, k1, v1, r, m, o) => d.cap(...P(k0, v0), ...P(k1, v1), r, r, m, o); cap(0, 0, -1, 5, 1.8, M.iron); cap(-4, -3, 9, -3, 3, M.hazard); cap(9, -3, 16, -3, 1.6, M.steel); cap(5, 0, 7, 7, 1.7, M.gun, { t: .4 }); const [gx, gy] = P(2, -3); d.g(Math.round(gx - 1), Math.round(gy), 3, 1, '#46e6f5'); }
const JUNO = {
  idle: { n: [19, 38, 15, 44, 18, 49], f: [36, 38, 40, 44, 39, 48], o: [[-2, 16], [58, 10]] }, rest: { n: [19, 38, 20, 47, 33, 46], f: [36, 38, 42, 44, 40, 40], k: [34, 46, -.05], dx: [3, -2], o: [[-8, 14], [57, 6]] },
  wind: { n: [19, 38, 32, 42, 45, 37], f: [36, 38, 43, 44, 49, 40], k: [46, 37, 0], dx: [6, -5], dy: 1, o: [[-14, 8], [46, -4]] }, hit: { n: [19, 38, 28, 40, 41, 34], f: [36, 38, 41, 43, 45, 37], k: [42, 34, -.22], dx: [7, -7], dy: 2, o: [[-12, 12], [62, 4]] },
  high: { n: [19, 38, 38, 32, 47, 12], f: [36, 38, 44, 44, 42, 48], dx: [4, -4], o: [[-10, -4], [62, -4]] }, guard: { n: [19, 38, 28, 45, 36, 38], f: [36, 38, 46, 40, 50, 32], dx: [3, -6], dy: 3, o: [[56, 18], [60, 40]] }, cast: { n: [19, 38, 34, 38, 45, 26], f: [36, 38, 42, 46, 38, 44], dx: [2, -2], o: [[0, -8], [60, 2]] }, hurt: { n: [19, 38, 11, 44, 9, 39], f: [36, 38, 43, 42, 45, 37], dx: [5, 2], mood: 'hurt', o: [[-14, 24], [54, 22]] },
};
for (const [a, b] of [['up', 'high'], ['slam', 'high'], ['thrust', 'hit']]) JUNO[a] = JUNO[b];
defSprite('juno', 56, 61, (d, q) => {
  const p = JUNO[q.act] || JUNO.idle, h = p.dy || 0, b = q.b + h, on = a => a.map((v, i) => i % 2 ? v + b : v), [f1, f0] = p.dx || [0, 0], S = SKIN.brown, sk = { skin: S }, H = M.ginger, bob = [0, -1, -2, -1, 0, -1][q.f];
  drone(d, p.o[0][0], p.o[0][1] + bob, q.f);
  leg(d, q, 31, 47 + h, 59, 1, M.denim, M.rust, 3.3, { dx: f1 }); leg(d, q, 23, 47 + h, 59, 0, M.denim, M.rust, 3.3, { dx: f0, trim: M.hazard });
  d.box(8, 34 + b, 11, 15, M.iron, { r: 2, b: 3, t: -.2 }).r(9, 37 + b, 3, 1, M.hazard, 3).g(10, 41 + b, 2, 2, q.f % 2 ? '#46e6f5' : '#14606e').cap(12, 34 + b, 9, 24 + b, .8, .6, M.steel);          // drone dock on the back
  arm(d, on(p.f), M.khaki, { t: -.6, ...sk });
  d.poly([17, 33 + b, 37, 33 + b, 39, 41 + b, 38, 50 + h, 29, 48 + h, 18, 50 + h, 16, 43 + b], M.khaki, { b: 4, c: .45, t: .2 }).gap(29, 36 + b, 30, 48 + h).box(20, 40 + b, 7, 6, M.khaki, { r: 1, b: 1, t: .4 }).k(20, 42 + b, 26, 42 + b, -1.4).box(32, 40 + b, 5, 6, M.khaki, { r: 1, b: 1, t: .3 }).k(32, 42 + b, 36, 42 + b, -1.4);   // field jacket
  d.poly([24, 33 + b, 34, 33 + b, 31, 40 + b, 28, 40 + b], M.white, { b: 1, t: -.3 }).r(18, 46 + h, 20, 2, M.umber, 2.4).r(27, 46 + h, 4, 2, M.brass, 4).l(20, 36 + b, 24, 34 + b, M.khaki, 4.4);
  d.dith = .06; d.ball(9, 6 + b, 7.4, 7, H, { t: -.1 }).ball(40, 3 + b, 6.6, 6.2, H, { t: -.2 });                                                           // two buns
  for (const [x, y] of [[8, 4], [39, 1]]) d.l(x - 3, y + b, x + 1, y - 3 + b, H, 4.6).l(x - 1, y + 3 + b, x + 3, y + 1 + b, H, 1.4);
  d.poly([9, 20 + b, 10, 9 + b, 17, 2 + b, 27, 0 + b, 36, 3 + b, 42, 11 + b, 42, 25 + b, 37, 31 + b, 17, 31 + b, 11, 28 + b], H, { b: 5, t: -1 }); face(d, 21, 13 + b, { skin: S, iris: ['#123a34', '#2f9a7e', '#b8ffe0'], blush: '#b5623f', lip: '#5a1f1c', under: '#5c2a1c', map: FACE[p.mood] });
  for (const [x, y] of [[24, 23], [26, 24], [34, 23], [36, 24]]) d.r(x, y + b, 1, 1, S, 2.2, { on: 0 });                                                     // freckles
  d.poly([9, 27 + b, 9, 12 + b, 15, 4 + b, 26, 0 + b, 36, 3 + b, 42, 10 + b, 43, 24 + b, 40, 15 + b, 36, 12 + b, 33, 17 + b, 30, 12 + b, 26, 17 + b, 23, 13 + b, 20, 19 + b, 18, 32 + b, 13, 30 + b], H, { b: 3, c: .35 });
  lock(d, H, 41, 16 + b, 42, 25 + b, 40, 33 + b, 2, -.1, 0); d.l(15, 14 + b, 14, 27 + b, H, 1.2).l(17, 20 + b, 17, 28 + b, H, 4.5).l(20, 3 + b, 24, 2 + b, H, 4.6).l(31, 3 + b, 35, 5 + b, H, 4.6).l(24, 11 + b, 25, 14 + b, H, 1.4).l(33, 12 + b, 33, 15 + b, H, 1.4);
  d.poly([10, 9 + b, 25, 5 + b, 42, 8 + b, 42, 10 + b, 25, 8 + b, 10, 12 + b], M.umber, { b: 1, t: .2 }); for (const x of [20, 31]) d.ball(x + 2, 6 + b, 5, 4, M.brass).ball(x + 2, 6 + b, 3.4, 2.6, M.glass, { t: .4 }).g(x + 1, 5 + b, 2, 1, '#9ff6ff');        // goggles pushed up
  d.dith = .22; if (p.k) nailgun(d, p.k[0], p.k[1] + b, p.k[2]); arm(d, on(p.n), M.khaki, { cuff: M.umber, t: .3, ...sk }); drone(d, p.o[1][0], p.o[1][1] - bob, q.f + 1);
}, { rim: '#b0652a', pad: 26, up: 16 });

/* ---------- Sable Voss: virus ---------- */
/* s = holo screen corner, k = light in the palm */
const SABLE = {
  idle: { n: [18, 38, 15, 45, 17, 50], f: [36, 38, 41, 44, 40, 49] }, rest: { n: [18, 38, 20, 47, 32, 43], f: [36, 38, 42, 46, 41, 41], s: [46, 24, 15, 11], dx: [2, -2] }, wind: { n: [18, 38, 6, 42, 8, 34], f: [36, 38, 43, 44, 46, 38], k: [8, 32], dx: [5, -5], dy: 1 },
  hit: { n: [18, 38, 36, 40, 53, 36], f: [36, 38, 41, 45, 38, 42], k: [56, 36], dx: [9, -7], dy: 2 }, high: { n: [18, 38, 36, 43, 49, 26], f: [36, 38, 48, 34, 54, 16], k: [53, 11], s: [52, -8, 15, 11], dx: [3, -3] }, guard: { n: [18, 38, 34, 42, 46, 34], f: [36, 38, 45, 40, 49, 28], k: [51, 31], s: [52, 18, 9, 26], dx: [3, -6], dy: 2 },
  cast: { n: [18, 38, 24, 46, 38, 36], f: [36, 38, 44, 44, 44, 36], s: [44, 12, 20, 15], dx: [1, -1] }, hurt: { n: [18, 38, 11, 45, 9, 40], f: [36, 38, 43, 43, 45, 38], dx: [5, 2], mood: 'hurt', s: [48, 22, 12, 9] },
};
for (const [a, b] of [['up', 'high'], ['slam', 'high'], ['thrust', 'hit']]) SABLE[a] = SABLE[b];
defSprite('sable', 56, 62, (d, q) => {
  const p = SABLE[q.act] || SABLE.idle, h = p.dy || 0, b = q.b + h, on = a => a.map((v, i) => i % 2 ? v + b : v), [f1, f0] = p.dx || [0, 0], run = q.run >= 0, sw = run ? Math.round(Math.sin(q.run * TAU) * 2) : 0, H = M.ivy, A = '#58ff8e';
  d.poly([14, 8 + b, 8, 18 + b, 9, 34 + b, 6 + sw, 50 + b, 13 + sw, 47 + b, 15, 53 + b, 21, 46 + b, 26, 12 + b], H, { b: 3, t: -.9 }).l(12, 24 + b, 10 + sw, 44 + b, H, 1).l(16, 28 + b, 15, 48 + b, H, 1).l(11, 20 + b, 10 + sw, 38 + b, H, 3.2);      // long hair behind
  leg(d, q, 31, 47 + h, 60, 1, M.black, M.black, 3.1, { dx: f1, trim: M.green }); leg(d, q, 23, 47 + h, 60, 0, M.black, M.black, 3.1, { dx: f0, trim: M.green });
  arm(d, on(p.f), M.black, { t: .1 });
  d.poly([18, 33 + b, 37, 33 + b, 39, 44 + b, 41 + sw, 55, 33, 52, 29, 45 + h, 25, 53, 14 + sw, 56, 16, 44 + b], M.black, { b: 4, c: .45, t: .9 }).gap(28, 36 + b, 29, 46 + h);                                                 // long coat
  for (const [x0, y0, x1, y1] of [[20, 35, 18, 53], [36, 35, 38, 52]]) d.l(x0, y0 + b, x1, y1, '#1f8a4c', 3, 1, { glow: 1 }); d.g(24, 40 + b, 3, 1, A).g(24, 42 + b, 2, 1, '#1f8a4c').g(32, 41 + b, 3, 1, A);
  d.dith = .06; d.poly([9, 24 + b, 9, 12 + b, 16, 4 + b, 26, 0 + b, 36, 2 + b, 42, 9 + b, 43, 26 + b, 38, 33 + b, 16, 33 + b, 11, 31 + b], H, { b: 5, t: -1.1 }); face(d, 21, 14 + b, { iris: ['#0f5a2c', '#2fd66b', '#d4ffb8'], lip: '#6b3a5a', blush: '#e0b0ae', map: FACE[p.mood] });
  d.poly([9, 29 + b, 9, 12 + b, 15, 4 + b, 26, 0 + b, 36, 2 + b, 42, 9 + b, 44, 28 + b, 41, 36 + b, 40, 20 + b, 38, 16 + b, 33, 16 + b, 27, 17 + b, 21, 16 + b, 19, 22 + b, 20, 38 + b, 15, 42 + b, 13, 34 + b], H, { b: 3, c: .3, t: .1 });        // blunt fringe, straight sides
  for (const [x0, y0, x1, y1, t] of [[16, 7, 22, 4, 4.6], [14, 10, 24, 6, 3.8], [28, 3, 34, 4, 4.6], [15, 20, 15, 34, 4], [17, 24, 17, 36, 4.5], [42, 16, 42, 28, 3.8], [22, 10, 22, 14, 1.4], [26, 9, 26, 15, 1.4], [31, 9, 31, 14, 1.4], [36, 10, 36, 14, 1.4], [20, 12, 24, 11, 4.4], [28, 11, 34, 12, 4.4]]) d.l(x0, y0 + b, x1, y1 + b, H, t);
  d.g(18, 9 + b, 1, 1, A).g(20, 11 + b, 1, 1, A).g(19, 10 + b, 1, 1, '#e4ffd8').g(20, 9 + b, 1, 1, A).g(18, 11 + b, 1, 1, A);                                    // hair clip
  d.poly([17, 31 + b, 25, 33 + b, 35, 33 + b, 40, 31 + b, 40, 37 + b, 34, 39 + b, 24, 39 + b, 17, 37 + b], M.black, { b: 2, t: 1.1 }).l(19, 37 + b, 25, 39 + b, '#1f8a4c', 3, 1, { glow: 1 }).l(33, 39 + b, 39, 37 + b, '#1f8a4c', 3, 1, { glow: 1 }).k(28, 34 + b, 28, 38 + b, -1.4).dith = .22;      // high collar
  if (p.s) { const [x, y0, w, H2] = p.s, y = y0 + b; for (let j = 0; j < H2; j++) for (let i = 0; i < w; i++) { const e = !i || !j || i === w - 1 || j === H2 - 1; if (e ? (i + j) % 7 : (j % 2 && i > 1 && i < 2 + (hash2(j, (q.f >> 1) + y0) * (w - 4) | 0))) d.g(x + i, y + j, 1, 1, e ? '#1f8a4c' : hash2(i, j + q.f) > .5 ? A : '#2fae60'); } }
  arm(d, on(p.n), M.black, { t: .8, cuff: M.green, ct: -.5 }); if (p.k) { const [x, y] = [p.k[0], p.k[1] + b]; d.g(x - 2, y - 1, 5, 3, '#2fd66b').g(x - 1, y - 2, 3, 5, '#2fd66b').g(x - 1, y - 1, 3, 3, '#d4ffb8'); }
}, { rim: '#2a7a52', pad: 26, up: 16 });

/* who fights in what pose when nothing is happening, and where the head sits for portraits */
const HERO_IDS = ['tavi', 'brickell', 'ansel', 'rook', 'juno', 'sable'];
