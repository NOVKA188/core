'use strict';
/* The Dealer and his staff, and everyone who lives in Lantern Row, the Chrome Ward and Halo Heights.
   Same rules as js/sprites.js: drawn facing right, in fine pixels. Human faces use face(); machines do not. */

/* pips of a die face, as offsets on a 3 x 3 grid */
const PIPS = [[], [[1, 1]], [[0, 0], [2, 2]], [[0, 0], [1, 1], [2, 2]], [[0, 0], [2, 0], [0, 2], [2, 2]], [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]];
/* a small casino die seen from a corner */
function cornerDie(d, x, y, m, pip, t = 0) { d.poly([x, y + 5, x + 8, y, x + 16, y + 5, x + 16, y + 14, x + 8, y + 19, x, y + 14], m, { b: 1, t }).poly([x, y + 5, x + 8, y, x + 16, y + 5, x + 8, y + 10], m, { b: 1, t: 1.2 + t, seam: 0 }).poly([x, y + 6, x + 8, y + 10, x + 8, y + 19, x, y + 14], m, { b: 1, t: -.8 + t, seam: 0 }).g(x + 7, y + 4, 3, 2, pip).g(x + 2, y + 9, 2, 2, pip).g(x + 4, y + 13, 2, 2, pip).g(x + 11, y + 11, 2, 2, pip); }
/* jointed chrome arm: shoulder, elbow, wrist */
function chromeArm(d, x0, y0, x1, y1, x2, y2, t = 0, r = 4) { d.cap(x0, y0, x1, y1, r, r * .8, M.iron, { t }).cap(x1, y1, x2, y2, r * .85, r * .7, M.steel, { t: t - .5 }).k((x1 + x2) / 2 - 2, (y1 + y2) / 2, (x1 + x2) / 2 + 2, (y1 + y2) / 2, -1.8).ball(x1, y1, r * 1.15, r * 1.1, M.brass, { t }).ball(x1, y1, r * .5, r * .5, M.black).cap(x2, y2, x2, y2, r * .9, r * .9, M.brass, { t }); }
const stack = (d, x, y, n, m, w = 9) => { for (let i = 0; i < n; i++) d.box(x, y - i * 3, w, 4, m, { r: 1, b: 1, t: i === n - 1 ? .9 : 0 }).r(x + 2, y + 1 - i * 3, 2, 1, M.white, 4.4).r(x + w - 4, y + 1 - i * 3, 2, 1, M.white, 4.4); };

/* ---------- The Dealer ---------- */
defSprite('house', 198, 148, (d, q) => {
  const b = q.b, f = q.f, X = 99, Y = 55;
  // the wheel turns behind him
  d.ball(X, Y, 55, 55, M.brass, { t: -.6 }).ball(X, Y, 51, 51, M.iron, { t: -.6 });
  for (let y = 5; y < 106; y++) for (let x = 48; x < 151; x++) { const u = x - X, v = y - Y, r = Math.hypot(u, v); if (r < 32 || r > 49) continue; const a = ((Math.atan2(v, u) / TAU + 1) * 24 + f * .5) % 24, n = Math.floor(a), w = a % 1, m = n === 0 ? M.green : n % 2 ? M.red : M.black, sh = 2.3 - v / 50 * 1.3 + (n % 2 ? 0 : .6); d.r(x, y, 1, 1, w < .07 ? M.brass : m, w < .07 ? 3.4 : r > 46 ? sh - 1.2 : r < 34 ? sh - 1 : sh); }
  for (let i = 0; i < 12; i++) { const t = (i * 2 + f * .5) / 24 * TAU; d.g(Math.round(X + Math.cos(t) * 52), Math.round(Y + Math.sin(t) * 52), 2, 2, (i + f) % 3 ? '#a8751f' : '#ffe9a0'); }
  d.ball(X, Y, 31, 31, M.brass, { t: -.5 }).ball(X, Y, 28.5, 28.5, M.black, { t: -.7 });
  // four chrome arms: cards, a stick, a cup, and one that only counts
  chromeArm(d, 74, 82, 38, 72 + b, 24, 44 - b, -.3, 5); chromeArm(d, 124, 82, 160, 70 + b, 176, 46 + b, -.6, 5); chromeArm(d, 70, 94, 30, 98, 14, 80 + b, -.2, 4.4); chromeArm(d, 128, 94, 168, 98, 184, 82 - b, -.6, 4.4);
  for (let i = 0; i < 5; i++) { const a = -2.25 + i * .34, cx = 24 + Math.cos(a) * 17, cy = 42 - b + Math.sin(a) * 19, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux, p = (s, t) => [cx + ux * s + px * t, cy + uy * s + py * t]; d.poly([...p(-12, -6), ...p(10, -6), ...p(10, 6), ...p(-12, 6)], M.bone, { b: 1, c: .1, t: .5 - (i === 4 ? 0 : .3) }).k(...p(7, -4).map(Math.round), ...p(7, -3).map(Math.round), -2); const [sx, sy] = p(5, 1).map(Math.round); d.r(sx, sy, 2, 2, i % 2 ? M.black : M.red, i % 2 ? 1 : 3.2); }
  d.box(18, 40 - b, 12, 8, M.steel, { r: 3, b: 3 }).k(22, 41 - b, 22, 46 - b, -1.6).k(26, 41 - b, 26, 46 - b, -1.6);
  d.cap(190, 3 + b, 160, 101, 1.5, 1.5, M.umber, { t: .7 }).cap(160, 101, 149, 101, 1.6, 1.4, M.umber, { t: .7 }).ball(190, 4 + b, 2.4, 2.4, M.brass).box(170, 42 + b, 13, 8, M.steel, { r: 3, b: 3, t: -.2 }).k(174, 43 + b, 174, 48 + b, -1.6).k(178, 43 + b, 178, 48 + b, -1.6);                                                             // the stick
  d.poly([4, 62 + b, 24, 62 + b, 21, 80 + b, 7, 80 + b], M.rust, { b: 3, t: -.5 }).box(3, 60 + b, 22, 4, M.brass, { r: 1, b: 1 }).k(5, 70 + b, 22, 70 + b, -1).box(8, 78 + b, 12, 6, M.steel, { r: 2, b: 2 });                                      // the cup
  cornerDie(d, 176, 58 - b + (f % 2) * 2, M.red, '#ffe9d8'); cornerDie(d, 5, 44 + b - (f % 2) * 2, M.red, '#ffe9d8'); d.box(178, 80 - b, 12, 6, M.steel, { r: 2, b: 2, t: -.2 });
  // waistcoat, shirt sleeves held up with garters, bow tie
  d.poly([66, 82, 82, 74, 116, 74, 132, 82, 138, 108, 60, 108], M.bone, { b: 6, c: .5, t: -.6 }); for (const [x, u] of [[70, 65], [76, 70], [122, 128], [128, 133]]) d.k(x, 84, u, 104, -1.1);
  d.poly([76, 78, 90, 76, 99, 96, 108, 76, 122, 78, 126, 108, 72, 108], M.wine, { b: 5, c: .5, t: .1 }).poly([88, 74, 110, 74, 99, 95], M.bone, { b: 2, t: .1 }).k(99, 84, 99, 93, -1); for (let i = 0; i < 3; i++) { d.k(80 + i * 5, 82, 77 + i * 5, 106, -.8).k(118 - i * 5, 82, 121 - i * 5, 106, -.8); d.ball(99, 98 + i * 4, 1.4, 1.4, M.brass); } d.k(76, 79, 90, 77, 1.6).k(108, 77, 122, 79, 1.6);
  d.poly([85, 73, 97, 76, 97, 81, 85, 85], M.black, { b: 2, t: 1.1 }).poly([113, 73, 101, 76, 101, 81, 113, 85], M.black, { b: 2, t: .9 }).ball(99, 79, 3.4, 3.4, M.brass).g(98, 78, 2, 2, '#ff3344').ball(114, 92, 3.6, 3.6, M.brass).r(112, 91, 4, 1, M.black, .6).l(114, 95, 122, 100, M.brass, 3.6);
  // the head
  d.mv(31, 23 + b); d.box(58, 42, 17, 9, SKIN.pale, { t: -1.4 }); d.ball(49, 31, 5, 7, SKIN.pale, { t: .2 }).k(48, 29, 48, 33, -1.4);
  d.dith = .06; d.ball(67, 27, 21, 18, M.black, { t: .6 }); d.poly([51, 24, 56, 18, 80, 18, 85, 25, 85, 37, 80, 46, 71, 51, 60, 47, 53, 39], SKIN.pale, { b: 2, t: 1.35, c: .05 }); d.r(54, 19, 30, 7, SKIN.pale, 2.3).r(56, 26, 27, 1, SKIN.pale, 3.4);
  { const o = { iris: ['#4a1006', '#b8481c', '#f0a04a'], white: '#fff8ee', under: '#b07a78' }; stamp(d, EYE_R, 74, 26, o); }
  d.poly([72, 24, 85, 21, 85, 24, 73, 27], M.black, { b: 1, t: .4, seam: 0 }).poly([54, 21, 69, 24, 69, 27, 54, 24], M.black, { b: 1, t: .4, seam: 0 });
  // one eye was a bad bet: there is a die in the socket now, and it keeps rolling
  d.box(54, 25, 16, 15, M.brass, { r: 3, b: 2, t: -.2 }).box(56, 27, 12, 11, M.black, { r: 2, b: 1, t: -.4 }).g(57, 28, 10, 9, '#a01020').g(57, 28, 10, 1, '#ff4a5a').g(57, 28, 1, 9, '#ff4a5a'); for (const [i, j] of PIPS[[1, 6, 3, 5][f]]) d.g(58 + i * 3, 29 + j * 3, 2, 2, '#fff4e8');
  d.p(72, 37, SKIN.pale, 2.2).p(73, 38, SKIN.pale, 2.2).l(65, 41, 71, 40, M.black, 2, 1, { on: 0 }).l(71, 40, 79, 41, M.black, 2, 1, { on: 0 });                                                                     // nose, pencil moustache
  d.r(64, 43, 15, 1, INK, 3).r(65, 44, 13, 2, flat('#fff4e2'), 3).r(66, 46, 11, 1, INK, 3).r(68, 44, 1, 2, flat('#c9b8a8'), 3).r(75, 44, 1, 2, flat('#c9b8a8'), 3).r(71, 44, 2, 2, M.brass, 4.6).r(63, 42, 1, 1, INK, 3).r(79, 42, 1, 1, INK, 3).r(69, 48, 4, 1, SKIN.pale, 3.2);                       // one gold tooth
  d.poly([47, 34, 45, 22, 50, 12, 62, 5, 78, 6, 87, 14, 88, 26, 84, 20, 74, 17, 60, 19, 54, 24, 53, 34, 50, 38], M.black, { b: 4, c: .4, t: 1 }); for (const [x0, y0, x1, y1] of [[56, 9, 49, 20], [62, 7, 54, 18], [69, 6, 62, 16], [76, 7, 70, 15], [82, 11, 78, 16]]) d.l(x0, y0, x1, y1, M.black, 4.3); d.poly([66, 5, 73, 5, 66, 17, 60, 18], M.bone, { b: 1, t: .4, seam: 0 }).l(69, 6, 63, 16, M.bone, 4.8);
  // green eyeshade
  d.poly([46, 19, 88, 17, 89, 22, 46, 24], M.black, { b: 2, t: .9 }).poly([50, 23, 88, 21, 98, 28, 92, 30, 78, 27, 60, 27, 50, 28], M.green, { b: 2, t: .6 }).l(51, 24, 88, 22, flat('#8dffb8'), 3).g(60, 28, 18, 1, '#2f9a5a').g(78, 28, 14, 1, '#58ff9a').g(92, 29, 5, 1, '#58ff9a').dith = .22; d.box(63, 17, 8, 6, M.brass, { r: 1, b: 1 }).g(66, 19, 2, 2, '#ff3344'); d.mv(0, 0);
  // the table: rail, felt, chips
  d.poly([4, 113, 20, 104, 178, 104, 194, 113, 188, 122, 10, 122], M.umber, { b: 4, t: .2 }).poly([12, 113, 24, 107, 174, 107, 186, 113, 180, 118, 18, 118], M.green, { b: 1, c: .1, t: -.4 }); d.l(26, 110, 172, 110, flat('#3f9a62'), 3).l(22, 114, 176, 114, flat('#3f9a62'), 3); for (let i = 0; i < 9; i++) d.l(36 + i * 16, 110, 34 + i * 16 + (i - 4), 114, flat('#3f9a62'), 3); d.k(8, 119, 190, 119, 1.2);
  d.poly([10, 121, 188, 121, 178, 146, 20, 146], G1.lacq, { b: 4, c: .5, t: .2 }); for (const x of [30, 62, 136, 168]) d.k(x, 124, x + (x < 99 ? 2 : -2), 143, -1.6).k(x + 1, 124, x + 1 + (x < 99 ? 2 : -2), 143, .9); d.l(12, 123, 186, 123, M.brass, 3.8).l(19, 143, 179, 143, M.brass, 3.2, 2); d.box(68, 126, 62, 15, M.black, { r: 3, b: 2, t: .3 }).g(70, 127, 58, 1, '#8a1224').g(70, 139, 58, 1, '#8a1224').g(69, 128, 1, 11, '#8a1224').g(128, 128, 1, 11, '#8a1224'); word(d, 'HOUSE', 85, 130, f === 3 ? '#a8203a' : '#ff5a6e');
  for (let i = 0; i < 4; i++) d.box(34 + i * 7, 127, 6, 11, M.brass, { r: 1, b: 1, t: -1 }).box(138 + i * 7, 127, 6, 11, M.brass, { r: 1, b: 1, t: -1 });
  stack(d, 22, 109, 5, M.red); stack(d, 33, 111, 3, M.hazard); stack(d, 166, 109, 6, M.teal); stack(d, 155, 111, 3, M.purple); stack(d, 58, 111, 2, M.hazard); stack(d, 134, 112, 2, M.red);
  // his own two hands, flat on the felt
  for (const s of [-1, 1]) { const x = 99 + s * 30; d.cap(99 + s * 36, 84, 99 + s * 44, 98, 6.5, 5.6, M.bone, { t: s < 0 ? .1 : -.5 }).cap(99 + s * 44, 98, x + s * 4, 108, 5, 4.2, M.bone, { t: s < 0 ? 0 : -.5 }).cap(99 + s * 38, 88, 99 + s * 45, 91, 1.8, 1.8, M.black, { t: 1, seam: 0 }).box(x - 6, 105, 13, 7, M.white, { r: 3, b: 3, t: -.3 }); for (let i = 0; i < 4; i++) d.cap(x - 4 + i * 3, 110, x - 5 + i * 3.6, 114, 1.5, 1.3, M.white, { t: -.2 }); }
  cornerDie(d, 86, 100, M.bone, '#c4142c', -.1); cornerDie(d, 102, 102, M.bone, '#c4142c', -.2);
}, { txt: [83, 129, 33, 9], rim: '#8d2f52', still: 1, ao: .35 });

defSprite('bouncer', 62, 66, (d, q) => {
  const b = q.b; leg(d, q, 34, 44, 64, 1, M.black, M.black, 4.4); leg(d, q, 23, 44, 64, 0, M.black, M.black, 4.4);
  d.cap(44, 30 + b, 52, 40 + b, 6.4, 6, M.black, { t: .5 }).box(45, 38 + b, 16, 15, M.steel, { r: 5, b: 4 }).k(50, 40 + b, 50, 50 + b, -1.8).k(55, 40 + b, 55, 50 + b, -1.8).box(44, 46 + b, 7, 6, M.steel, { r: 2, b: 2, t: -.4 }).g(47, 40 + b, 2, 2, '#ffb23e');
  d.poly([12, 27 + b, 24, 23 + b, 40, 23 + b, 51, 28 + b, 50, 47, 43, 51, 17, 51, 11, 44], M.black, { b: 7, c: .55, t: .9 }).poly([25, 24 + b, 40, 24 + b, 33, 42], M.bone, { b: 2, t: -.4 }).poly([31, 27 + b, 35, 27 + b, 36, 38, 33, 42, 30, 38], M.wine, { b: 1, t: .7 }).k(33, 43, 33, 50, -1.6).k(17, 32 + b, 20, 48, -1.2).p(37, 45, M.brass, 5).r(40, 33 + b, 5, 2, M.red, 3);
  d.cap(14, 32 + b, 9, 43 + b, 6.4, 5.8, M.black, { t: .8 }).ball(9, 49 + b, 4.6, 4.4, SKIN.brown, { t: .4 }).k(7, 50 + b, 11, 50 + b, -1);
  d.box(25, 19 + b, 14, 7, SKIN.brown, { t: -.8 }); d.dith = .06; d.poly([20, 7 + b, 25, 2 + b, 40, 2 + b, 44, 8 + b, 44, 20 + b, 39, 24 + b, 26, 24 + b, 20, 19 + b], SKIN.brown, { b: 3, t: .4 }); face(d, 25, 8 + b, { skin: SKIN.brown, iris: ['#3a2410', '#9a6a2a', '#ffd890'], blush: '#a65a40', lip: '#5a241c', under: '#5a2c20' });
  d.poly([20, 12 + b, 21, 4 + b, 27, 0 + b, 38, 0 + b, 44, 5 + b, 44, 9 + b, 38, 6 + b, 28, 6 + b, 24, 10 + b, 23, 15 + b], M.black, { b: 2, t: .6 }).l(27, 2 + b, 25, 6 + b, M.black, 4).l(33, 1 + b, 32, 5 + b, M.black, 4); d.r(25, 11 + b, 7, 2, M.black, 1.2, { on: 0 }).r(35, 11 + b, 6, 2, M.black, 1.2, { on: 0 }).l(29, 21 + b, 37, 21 + b, SKIN.brown, 1.4).dith = .22;
  d.ball(21, 15 + b, 2, 3, SKIN.brown).g(20, 14 + b, 2, 2, '#ff3b46').l(20, 17 + b, 22, 24 + b, M.white, 3);
}, { rim: '#8d2f52' });
defSprite('crook', 38, 42, (d, q) => {
  const k = q.run >= 0 ? q.run * TAU : 0, hop = q.run >= 0 ? Math.max(0, Math.sin(k)) * 5 : q.b, y = -Math.round(hop) + (q.run >= 0 ? 4 : 1);
  for (const [x, p, t] of [[24, 2, -.8], [12, 0, 0]]) { const s = q.run >= 0 ? Math.sin(k + p) * 4 : 0; d.cap(x, 26 + y * .3, x + s, 38, 2, 1.6, M.iron, { t: t + 1 }).box(Math.round(x + s - 3), 37, 8, 4, M.black, { r: 1, b: 1, t: t + .5 }); }
  d.poly([1, 9 + y, 14, 1 + y, 35, 4 + y, 36, 22 + y, 24, 31 + y, 3, 26 + y], M.red, { b: 2, t: -.2 }).poly([1, 9 + y, 14, 1 + y, 35, 4 + y, 24, 12 + y], M.red, { b: 1, t: 1.1, seam: 0 }).poly([24, 12 + y, 35, 4 + y, 36, 22 + y, 24, 31 + y], M.red, { b: 1, t: -1, seam: 0 }).k(1, 9 + y, 24, 12 + y, 1).k(24, 13 + y, 24, 30 + y, -.8);
  d.ball(18, 6 + y, 3, 1.8, M.white, { t: .6 }).ball(30, 14 + y, 1.8, 3, M.white, { t: -.3 });
  d.ball(11, 15 + y, 5, 4.6, M.white, { t: .8 }).g(11, 13 + y, 4, 4, '#1a0508').g(12, 14 + y, 2, 2, '#ffd36a').l(5, 9 + y, 15, 12 + y, M.black, .8, 2);
  d.poly([3, 20 + y, 23, 22 + y, 23, 28 + y, 4, 25 + y], M.black, { b: 1, t: -.6 }); for (let i = 0; i < 6; i++) d.poly([4 + i * 3.2, 20 + y + i * .3, 7 + i * 3.2, 20.4 + y + i * .3, 5.6 + i * 3.2, 24 + y + i * .3], M.bone, { b: 1, t: .6 }); for (let i = 0; i < 5; i++) d.poly([6 + i * 3.2, 25.6 + y + i * .4, 9 + i * 3.2, 26 + y + i * .4, 7.6 + i * 3.2, 22.6 + y + i * .4], M.bone, { b: 1, t: 0 });
}, { rim: '#ff6a7a' });

/* ---------- Lantern Row ---------- */
defSprite('koi', 46, 38, (d, q) => {
  const k = q.run >= 0 ? q.run * TAU : q.f / 4 * TAU, w = Math.sin(k), y = 1 + q.b;
  for (let i = 0; i < 7; i++) d.g(21 - (i >> 1), 24 + i * 2, 1 + (i & ~1), 1, i % 2 ? '#1c5a68' : '#2fa8bc'); d.box(15, 34, 14, 4, M.iron, { r: 1, b: 1 }).g(19, 34, 6, 1, '#8ff4ff');                       // the projector it swims above
  d.poly([12, 12 + y, 1, 3 + y + w * 3, 4, 12 + y + w, 0, 21 + y + w * 3, 13, 16 + y], M.orange, { b: 2, t: .2 }).k(4, 7 + y, 11, 13 + y, -1).k(3, 18 + y, 11, 15 + y, -1);
  d.poly([20, 7 + y, 26, 0 + y, 32, 7 + y], M.white, { b: 1, t: -.3 }).poly([20, 18 + y, 14, 25 + y - w * 2, 26, 20 + y], M.orange, { b: 1, t: -.2 }).poly([32, 18 + y, 29, 25 + y + w * 2, 36, 19 + y], M.white, { b: 1, t: -.8 });
  d.ball(26, 13 + y, 16, 8, M.white, { t: .2 }).ball(19, 10 + y, 6, 5, M.orange, { t: .5, on: 1 }).ball(32, 9 + y, 5, 4, M.orange, { t: .6, on: 1 }).ball(25, 17 + y, 4, 3, M.orange, { t: -.2, on: 1 }); for (let i = 0; i < 4; i++) d.k(15 + i * 5, 10 + y, 17 + i * 5, 13 + y, -.8).k(17 + i * 5, 14 + y, 15 + i * 5, 17 + y, -.8);
  d.ball(36, 11 + y, 2.8, 2.8, M.black).g(36, 10 + y, 2, 2, '#46e6f5').k(40, 14 + y, 42, 13 + y, -2).l(39, 17 + y, 44, 21 + y, M.white, 4, 1, { on: 0 }).g(11, 13 + y, 1, 3, '#8ff4ff').g(22, 6 + y, 6, 1, '#8ff4ff').g(28, 21 + y, 5, 1, '#46e6f5');
}, { rim: '#46e6f5' });
defSprite('claw', 60, 76, (d, q) => {
  const b = q.b, k = q.run >= 0 ? Math.sin(q.run * TAU) * 3 : 0, sw = [0, 1, 0, -1][q.f % 4];
  d.box(9, 66 - Math.max(0, k), 14, 10, M.iron, { r: 3, b: 3 }).box(35, 66 - Math.max(0, -k), 14, 10, M.iron, { r: 3, b: 3, t: -.5 });
  d.box(2, 14, 54, 55 - b, M.mag, { r: 4, b: 5, t: -.3 }).wear(3, .06).box(0, 4 + b, 58, 13, M.purple, { r: 3, b: 3 }).g(3, 6 + b, 52, 1, '#ff5fb0').g(3, 14 + b, 52, 1, '#ff5fb0'); word(d, 'LUCKY', 14, 7 + b, '#ffe28a');
  d.box(6, 19 + b, 42, 27, M.black, { r: 2, b: 2, t: -.4 }).g(8, 21 + b, 38, 23, '#24103a').g(8, 21 + b, 38, 5, '#3c1a5c');
  for (const [x, y, m, t] of [[12, 40, M.teal, 0], [21, 41, M.hazard, .2], [31, 40, M.white, 0], [41, 41, M.red, .2], [16, 36, M.orange, -.4], [36, 36, M.purple, -.2]]) { d.ball(x, y + b, 5, 4.6, m, { t }).ball(x - 3, y - 4 + b, 1.8, 2, m, { t }).ball(x + 3, y - 4 + b, 1.8, 2, m, { t }).p(x - 1, y - 1 + b, M.black, 0).p(x + 2, y - 1 + b, M.black, 0); }
  d.cap(26 + sw, 20 + b, 26 + sw, 28 + b, 1, 1, M.steel).ball(26 + sw, 29 + b, 3, 2.4, M.steel).l(23 + sw, 30 + b, 21 + sw, 35 + b, M.steel, 4).l(29 + sw, 30 + b, 31 + sw, 35 + b, M.steel, 4).l(26 + sw, 31 + b, 26 + sw, 35 + b, M.steel, 3); d.l(10, 42 + b, 20, 22 + b, M.glass, 4.6, 1, { on: 1 }).l(13, 42 + b, 23, 22 + b, M.glass, 4.2, 1, { on: 1 });
  d.g(14, 24 + b, 6, 3, '#ff2f5e').g(34, 24 + b, 6, 3, '#ff2f5e').g(17, 24 + b, 2, 2, '#fff0f3').g(37, 24 + b, 2, 2, '#fff0f3').l(12, 21 + b, 20, 24 + b, M.black, .6, 2).l(42, 21 + b, 34, 24 + b, M.black, .6, 2);                    // something behind the glass is annoyed
  d.box(8, 50, 24, 14, M.black, { r: 2, b: 2, t: .2 }).box(36, 50, 14, 14, M.gun, { r: 2, b: 2 }).g(41, 53, 4, 6, '#ffb23e').g(42, 54, 2, 4, '#fff0b8'); for (let i = 0; i < 5; i++) d.poly([10 + i * 4, 50, 14 + i * 4, 50, 12 + i * 4, 56], M.steel, { b: 1 }).poly([10 + i * 4, 64, 14 + i * 4, 64, 12 + i * 4, 59], M.steel, { b: 1, t: -.6 });
  d.cap(54, 26 + b, 58, 40 + b, 2.2, 2, M.iron).ball(57, 42 + b, 3, 3, M.red).cap(1, 30 + b, -1, 44 + b, 3, 3, M.steel);
}, { txt: [12, 6, 34, 11], rim: '#ff5fb0' });
defSprite('tout', 56, 70, (d, q) => {
  const b = q.b; leg(d, q, 29, 48, 68, 1, M.denim, M.white, 3); leg(d, q, 22, 48, 68, 0, M.denim, M.white, 3);
  d.box(12, 30 + b, 27, 23 - b, M.black, { r: 5, b: 4, c: .5, t: .8 }).poly([23, 31 + b, 35, 31 + b, 33, 50, 25, 50], M.mag, { b: 2, t: -.2 }).g(13, 34 + b, 1, 15, '#46e6f5').g(37, 34 + b, 1, 15, '#46e6f5').g(14, 50, 8, 1, '#ff5fb0').g(30, 50, 8, 1, '#ff5fb0').ball(29, 38 + b, 2.6, 2.6, M.brass).l(25, 32 + b, 29, 36 + b, M.brass, 4).l(33, 32 + b, 29, 36 + b, M.brass, 3.6);
  d.cap(14, 34 + b, 8, 43 + b, 3.4, 3, M.black, { t: .7 }).ball(8, 46 + b, 2.8, 2.6, SKIN.tan); d.box(1, 44 + b, 13, 16, M.white, { r: 1, b: 1, t: .2 }).r(3, 47 + b, 8, 2, M.red, 3).r(3, 51 + b, 6, 1, M.black, 1.4).r(3, 54 + b, 8, 1, M.black, 1.4);                                   // flyers
  d.box(21, 26 + b, 11, 7, SKIN.tan, { t: -1 }); d.dith = .06; d.poly([14, 11 + b, 40, 11 + b, 41, 24 + b, 37, 30 + b, 18, 30 + b, 14, 24 + b], M.hazard, { b: 3, t: -1.4 }); face(d, 20, 14 + b, { map: FACE.grin, skin: SKIN.tan, iris: ['#0a4a52', '#2ab4c4', '#c8ffff'], blush: '#e08a70', lip: '#9c4a38' });
  d.poly([13, 25 + b, 12, 12 + b, 16, 4 + b, 24, 0 + b, 36, 1 + b, 42, 8 + b, 43, 17 + b, 39, 15 + b, 35, 18 + b, 31, 14 + b, 26, 18 + b, 21, 15 + b, 19, 22 + b, 17, 29 + b], M.hazard, { b: 3, c: .35, t: .3 }); for (const [x0, y0, x1, y1] of [[20, 3, 15, 14], [26, 2, 22, 13], [32, 2, 31, 11], [37, 4, 39, 12]]) d.l(x0, y0 + b, x1, y1 + b, M.hazard, 5); d.poly([24, 0 + b, 30, 0 + b, 26, 9 + b, 21, 10 + b], M.mag, { b: 1, t: .6, seam: 0 }).dith = .22;
  d.g(16, 21 + b, 2, 3, '#ff5fb0');
  // an arrow the size of a person
  d.cap(36, 35 + b, 44, 44 + b, 3.2, 2.8, M.black, { t: .5 }).cap(45, 62, 45, 8 + b, 1.2, 1.2, M.steel).ball(45, 45 + b, 2.8, 2.6, SKIN.tan); d.poly([36, 4 + b, 54, 4 + b, 54, 16 + b, 45, 25 + b, 36, 16 + b], M.black, { b: 2, t: .6 }).l(38, 6 + b, 52, 6 + b, flat('#ff5fb0'), 3).g(38, 6 + b, 14, 1, '#ff5fb0').g(38, 6 + b, 1, 10, '#ff5fb0').g(52, 6 + b, 1, 10, '#ff5fb0'); for (let i = 0; i < 7; i++) d.g(38 + i, 16 + i + b, 1, 1, '#ff5fb0').g(52 - i, 16 + i + b, 1, 1, '#ff5fb0'); d.g(43, 9 + b, 4, 6, '#ffe28a').g(41, 15 + b, 8, 1, '#ffe28a').g(43, 16 + b, 4, 1, '#ffe28a').g(44, 17 + b, 2, 1, '#ffe28a');
}, { rim: '#ff5fb0' });
defSprite('idol', 84, 88, (d, q) => {
  const b = q.b, f = q.f, H = M.mag, sw = q.run >= 0 ? Math.sin(q.run * TAU) * 3 : [0, 1, 0, -1][f];
  // ring light
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; d.r(Math.round(41 + Math.cos(a) * 36), Math.round(38 + Math.sin(a) * 36), 3, 3, M.white, 3.4, { on: 0 }).g(Math.round(42 + Math.cos(a) * 36), Math.round(39 + Math.sin(a) * 36), 1, 1, (i + f * 5) % 10 < 5 ? '#ff8ad0' : '#8ff4ff'); }
  leg(d, q, 45, 64, 86, 1, M.white, M.mag, 2.8); leg(d, q, 38, 64, 86, 0, M.white, M.mag, 2.8, { trim: M.white });
  // twin tails down to the knees
  for (const [x, s, t] of [[60, 1, -.4], [22, -1, .1]]) { lock(d, H, x, 22 + b, x + s * 11, 42 + b, x + s * (8 + sw), 70, 7, t); lock(d, H, x - s, 24 + b, x + s * 5, 44 + b, x + s * (2 + sw), 62, 5, t + .3); d.l(Math.round(x + s * 9), 50 + b, Math.round(x + s * 9 + sw), 64, M.glass, 4.6, 2); }
  d.poly([30, 50 + b, 52, 50 + b, 62, 66, 56, 70, 48, 66, 41, 71, 34, 66, 26, 70, 20, 66], M.white, { b: 3, t: -.2 }).poly([30, 50 + b, 52, 50 + b, 58, 62, 41, 66, 24, 62], M.mag, { b: 3, t: .3 }); for (let i = 0; i < 5; i++) d.k(32 + i * 5, 52 + b, 27 + i * 7, 64, -1);
  d.box(31, 36 + b, 20, 16, M.black, { r: 4, b: 3, t: .7 }).g(33, 47 + b, 16, 1, '#8ff4ff').g(33, 50 + b, 16, 1, '#ff8ad0').poly([36, 37 + b, 47, 37 + b, 42, 44 + b], M.white, { b: 1, t: .2 }).ball(42, 41 + b, 2, 2, M.brass).g(41, 40 + b, 2, 2, '#ff5fb0');
  d.cap(32, 39 + b, 22, 47 + b, 2.6, 2.4, SKIN.pale, { t: .2 }).ball(21, 48 + b, 2.6, 2.4, M.white).cap(50, 39 + b, 58, 44 + b, 2.6, 2.4, SKIN.pale, { t: -.2 }).cap(58, 44 + b, 55, 35 + b, 2.4, 2.2, M.white, { t: -.2 });
  d.box(37, 32 + b, 9, 6, SKIN.pale, { t: -1 }); d.dith = .06; d.poly([28, 14 + b, 56, 14 + b, 58, 27 + b, 53, 34 + b, 32, 34 + b, 27, 27 + b], H, { b: 3, t: -1.4 }); face(d, 35, 18 + b, { iris: ['#6a0f52', '#ff5fb0', '#ffe0f2'], blush: '#ff9ab8', lip: '#d0305a' });
  d.poly([27, 30 + b, 25, 16 + b, 30, 7 + b, 40, 3 + b, 52, 5 + b, 58, 13 + b, 59, 28 + b, 56, 33 + b, 55, 21 + b, 51, 18 + b, 47, 21 + b, 43, 17 + b, 38, 21 + b, 35, 18 + b, 33, 26 + b, 32, 35 + b], H, { b: 3, c: .35, t: .4 }); for (const [x0, y0, x1, y1] of [[32, 8, 29, 18], [38, 5, 35, 16], [45, 5, 45, 15], [52, 8, 53, 17], [30, 20, 29, 29]]) d.l(x0, y0 + b, x1, y1 + b, H, 5); d.l(40, 7 + b, 38, 18 + b, M.glass, 4.8, 2);
  d.box(24, 14 + b, 7, 9, M.black, { r: 2, b: 2, t: .6 }).g(26, 16 + b, 3, 5, '#8ff4ff').box(55, 14 + b, 5, 8, M.black, { r: 2, b: 2, t: .4 }).g(57, 16 + b, 2, 4, '#8ff4ff').cap(28, 13 + b, 24, 3 + b, 1.8, 1, M.white).cap(54, 12 + b, 60, 3 + b, 1.8, 1, M.white).dith = .22;          // cat-ear headset
  d.cap(56, 34 + b, 52, 28 + b, 1.4, 1.4, M.iron).ball(51, 27 + b, 2.6, 2.6, M.black, { t: .8 }).g(50, 26 + b, 1, 1, '#ffffff');
  if (f === 3) for (const [y, n] of [[24, 3], [44, -3], [58, 2]]) for (let x = 0; x < 84; x++) { const i = y * 84 + x, j = y * 84 + clamp(x + n, 0, 83); if (d.m[j] && d.m[i]) d.t[i] = clamp(d.t[j] + 1, 0, 5.4); }
}, { rim: '#8ff4ff' });
defSprite('lampling', 30, 42, (d, q) => {
  const y = q.b, f = q.f; d.l(15, 0, 15, 5 + y, M.iron, 3).box(9, 4 + y, 13, 4, M.black, { r: 1, b: 1, t: .7 }).ball(15, 17 + y, 13, 11, M.red, { t: .1 }); for (const u of [-8, -4, 0, 4, 8]) d.k(15 + u, 8 + y, 15 + u * 1.35, 17 + y, -.9).k(15 + u * 1.35, 17 + y, 15 + u, 26 + y, -.9);
  d.g(8, 12 + y, 15, 11, '#c8361a').g(10, 11 + y, 11, 13, '#ff7a2e').g(12, 13 + y, 8, 9, '#ffb84a').r(9, 14 + y, 5, 4, M.black, .3, { glow: 1, on: 0 }).r(17, 14 + y, 5, 4, M.black, .3, { glow: 1, on: 0 }).g(11, 15 + y, 2, 2, '#fff6d8').g(19, 15 + y, 2, 2, '#fff6d8').r(11, 20 + y, 9, 2, M.black, .3, { glow: 1, on: 0 }); for (const x of [12, 15, 18]) d.g(x, 20 + y, 1, 1, '#fff6d8');
  d.box(9, 26 + y, 13, 4, M.black, { r: 1, b: 1, t: .5 }); for (let i = 0; i < 4; i++) d.l(11 + i * 3, 30 + y, 11 + i * 3 + ((f + i) % 3 - 1), 39 + y, i % 2 ? M.red : M.brass, 3.4, 1, { on: 0 }); d.g(14 + (f % 2), 38 + y, 2, 3, '#ffb84a');
}, { rim: '#ff8a4a' });
defSprite('dragon', 212, 142, (d, q) => {
  const b = q.b, f = q.f, N = 9, seg = i => { const u = i / (N - 1); return [16 + u * 116, 74 + Math.sin(u * 7.2 + f * .35) * 25 - u * 12 + (i === N - 1 ? b : 0)]; };
  // poles and wheels: it was built to be carried, then it learned to carry itself
  for (let i = 0; i < N; i++) { const [x, y] = seg(i), t = i % 2 ? -.8 : 0; d.cap(x, y, x + (i % 2 ? 4 : -3), 132, 1.6, 1.8, M.umber, { t: t + .6 }).ball(x + (i % 2 ? 4 : -3), 135, 6, 6, M.iron, { t }).ball(x + (i % 2 ? 4 : -3), 135, 2.4, 2.4, M.brass, { t }); }
  // tail
  { const [x, y] = seg(0); d.poly([x, y - 10, x - 15, y - 24, x - 10, y - 8, x - 16, y + 2, x - 8, y + 4, x - 12, y + 16, x + 2, y + 10], M.hazard, { b: 3, t: .1 }); }
  // paper body over hoops, lit from inside
  for (let i = 0; i < N - 1; i++) { const [x0, y0] = seg(i), [x1, y1] = seg(i + 1), n = 4; for (let k = 0; k < n; k++) { const u = k / n, x = lerp(x0, x1, u), y = lerp(y0, y1, u), r = 14 + i * .7; d.ball(x, y, 9, r, k % 4 ? M.red : M.brass, { t: k % 4 ? .1 : -.1, seam: k % 4 ? 0 : 1 }); } }
  for (let i = 0; i < N; i++) { const [x, y] = seg(i), r = 14 + i * .7; d.poly([x - 7, y - r + 2, x, y - r - 9, x + 7, y - r + 2], M.teal, { b: 2, t: .3 }); if (i % 2) { d.g(x - 5, y - 5, 10, 11, '#a83a18').g(x - 4, y - 4, 8, 9, '#ff7a2e').g(x - 2, y - 2, 5, 5, '#ffd36a'); } else for (let j = -1; j < 2; j++) d.k(x - 5, y + j * 7, x + 5, y + j * 7 - 2, 1.2); for (const [u, n, t] of [[-6, 6, 4], [0, 8, 3.4], [6, 6, 4]]) d.l(x + u, y + r - 2, x + u * 1.15, y + r + n, M.hazard, t, 2, { on: 0 }); }
  // the head
  d.mv(0, b); const F = M.hazard;
  d.poly([118, 60, 106, 46, 114, 44, 104, 30, 116, 32, 112, 16, 126, 26, 130, 12, 138, 28, 126, 84, 112, 96, 116, 82, 104, 84, 112, 72, 102, 66], F, { b: 4, t: -.4 });       // mane
  d.cap(146, 30, 134, 10, 4, 2.6, M.brass).cap(134, 10, 140, 2, 2.4, 1.2, M.brass).cap(138, 17, 126, 10, 2, 1, M.brass).cap(162, 28, 160, 9, 4, 2.6, M.brass, { t: -.3 }).cap(160, 9, 169, 2, 2.4, 1.2, M.brass, { t: -.3 }).cap(161, 16, 152, 6, 2, 1, M.brass, { t: -.3 });
  d.poly([124, 80, 132, 74, 190, 82, 200, 90, 196, 98, 176, 106, 146, 104, 128, 94], M.red, { b: 5, t: -.6 }).poly([140, 76, 196, 80, 192, 92, 172, 96, 148, 92], M.black, { b: 3, t: -.6 });                                                                                                             // jaw
  d.g(150, 82, 30, 7, '#a82a12').g(156, 83, 22, 5, '#ff7a2e').g(162, 84, 12, 3, '#ffe28a').poly([152, 88, 184, 86, 198, 92, 186, 95, 158, 94], M.mag, { b: 2, t: .3 });
  d.poly([120, 62, 124, 42, 140, 28, 164, 26, 178, 36, 184, 50, 202, 56, 209, 66, 204, 78, 184, 82, 148, 80, 128, 80], M.red, { b: 9, c: .45, t: .3 }).wear(3, .03);
  d.ball(200, 62, 9, 8, M.brass, { t: .2 }).ball(204, 60, 2.6, 2.4, M.black).ball(196, 58, 2, 2, M.black).cap(188, 54, 172, 44, 3, 2, M.brass);                                                                  // snout
  for (let i = 0; i < 8; i++) d.poly([146 + i * 7, 78 + (i > 4 ? 1 : 0), 152 + i * 7, 78 + (i > 4 ? 1 : 0), 149.5 + i * 7, 87], M.bone, { b: 1, t: .5 }).poly([150 + i * 6, 97 - (i > 4 ? 2 : 0), 155 + i * 6, 97 - (i > 4 ? 2 : 0), 152.5 + i * 6, 90], M.bone, { b: 1, t: -.2 });
  for (const [x, y, s, t] of [[152, 46, 1, .1], [177, 46, .82, -.3]]) { d.ball(x, y, 11 * s, 10.4 * s, M.brass, { t }).ball(x, y, 8.6 * s, 8 * s, M.white, { t: .6 + t }).g(x - 3, y - 4, 8, 8, '#8a1020').g(x - 2, y - 3, 6, 6, '#ff3b46').g(x, y - 2, 3, 3, '#ffe9d8').poly([x - 12 * s, y - 13 * s, x + 11 * s, y - 7 * s, x + 11 * s, y - 3 * s, x - 11 * s, y - 7 * s], M.teal, { b: 2, t: .2 }); }
  d.poly([128, 58, 142, 54, 148, 66, 138, 76, 128, 74], M.teal, { b: 3, t: .1 }).k(132, 60, 142, 60, -1).k(132, 66, 143, 66, -1).k(132, 71, 140, 71, -1).ball(164, 32, 5, 4.6, M.brass).ball(164, 32, 2.6, 2.4, M.black).g(163, 31, 2, 2, '#46e6f5');
  for (const [x, y, s] of [[202, 70, 1], [192, 74, -1]]) { let X = x, Y = y; for (let k = 0; k < 14; k++) { const nx = X + (s > 0 ? .7 - k * .16 : -.4 - k * .1), ny = Y + 2.4; d.l(Math.round(X), Math.round(Y), Math.round(nx + Math.sin(k * .8 + f) * .8), Math.round(ny), M.hazard, 4, 2, { on: 0 }); X = nx; Y = ny; } }
  for (let i = 0; i < 6; i++) d.cap(134 + i * 8, 102 + (i % 2), 131 + i * 8, 112 + (i % 3) * 3, 3, .8, F, { t: -.2 }); d.mv(0, 0);
}, { rim: '#ff8a4a', still: 1, ao: .4 });

/* ---------- Chrome Ward ---------- */
defSprite('scalpel', 52, 48, (d, q) => {
  const f = q.f, y = q.b + (q.run >= 0 ? Math.round(Math.sin(q.run * TAU)) : 0);
  d.cap(26, 14 + y, 8, 6 + y, 2, 1.6, M.white, { t: .2 }).cap(26, 14 + y, 44, 6 + y, 2, 1.6, M.white, { t: -.5 }); for (const x of [8, 44]) { d.box(x - 2, 3 + y, 5, 5, M.steel, { r: 2, b: 2 }); d.l(x - 8 + (f % 2) * 4, 2 + y, x + 8 - (f % 2) * 4, 2 + y, M.glass, 4.4, 1, { on: 0 }); }
  d.ball(26, 19 + y, 14, 11, M.white, { t: .4 }).k(14, 22 + y, 38, 22 + y, -1.4).r(24, 9 + y, 4, 8, M.red, 3).r(22, 11 + y, 8, 4, M.red, 3); d.ball(34, 20 + y, 6, 5.6, M.black, { t: .3 }).ball(35, 20 + y, 3.6, 3.4, M.teal).g(34, 19 + y, 3, 3, '#7ff0dc').g(35, 19 + y, 1, 1, '#ffffff');
  for (const [x, u, v, t] of [[17, 8, 38, 0], [24, 22, 44, -.3], [32, 40, 40, -.6]]) { d.cap(x, 28 + y, (x + u) / 2 - 2, 33 + y, 1.6, 1.4, M.steel, { t }).cap((x + u) / 2 - 2, 33 + y, u, v - 5 + y, 1.4, 1.2, M.steel, { t }).ball((x + u) / 2 - 2, 33 + y, 2, 2, M.teal, { t }); d.poly([u - 2, v - 6 + y, u + 3, v - 6 + y, u + 6, v + 3 + y, u + 1, v + 1 + y], M.glass, { b: 1, t: 1 + t }); }
  d.g(18, 28 + y, 14, 1, '#7ff0dc');
}, { rim: '#7ff0dc' });
defSprite('vat', 62, 76, (d, q) => {
  const b = q.b, f = q.f, k = q.run >= 0 ? Math.sin(q.run * TAU) * 3 : 0;
  for (const [x, s, t] of [[14, 1, 0], [42, -1, -.6]]) { const u = Math.max(0, k * s); d.cap(x + 4, 58, x + 4, 68 - u, 4, 3.4, M.iron, { t }).box(x - 3, 68 - u, 16, 8, M.steel, { r: 3, b: 3, t }); }
  d.box(6, 52 + b, 49, 10, M.white, { r: 4, b: 4, t: .2 }).g(10, 56 + b, 41, 1, '#7ff0dc').box(9, 1 + b, 43, 9, M.white, { r: 4, b: 3, t: .2 }).box(24, -1 + b, 14, 4, M.steel, { r: 1, b: 1 });
  d.box(10, 9 + b, 41, 44, M.teal, { r: 4, b: 3, t: -.9 }); for (let y = 12; y < 50; y++) for (let x = 13; x < 48; x++) if (hash2(x, y, 3) < .1) d.r(x, y + b, 1, 1, M.teal, 1.8 + hash2(x, y, 4));
  // what is growing in it: not a person yet
  d.poly([22, 52 + b, 20, 36 + b, 26, 31 + b, 36, 31 + b, 42, 36 + b, 41, 52 + b], M.flesh, { b: 4, t: -.5 }).cap(22, 38 + b, 16, 47 + b, 3, 2.4, M.flesh, { t: -.4 }).cap(40, 38 + b, 47, 44 + b, 3, 2.4, M.flesh, { t: -.8 }).ball(31, 22 + b, 11, 10, M.flesh, { t: 0 }).k(24, 16 + b, 30, 14 + b, 1).k(33, 32 + b, 33, 50 + b, -.8);
  d.ball(27, 22 + b, 3, 3.4, M.black).ball(37, 22 + b, 3, 3.4, M.black).g(27, 22 + b, 2, 2, '#c8ffe0').g(37, 22 + b, 2, 2, '#c8ffe0').l(28, 28 + b, 36, 28 + b, M.black, .6).l(31, 12 + b, 31, 9 + b, M.black, 1.4, 3);
  d.l(14, 12 + b, 14, 48 + b, M.glass, 4.9, 2).l(18, 12 + b, 18, 30 + b, M.glass, 4, 1).l(48, 14 + b, 48, 48 + b, M.glass, 3.6, 1); for (const [x, s] of [[17, 0], [45, 9], [22, 17], [41, 25]]) { const u = (s + f * 7) % 34; d.g(x, 48 - u + b, 2, 2, '#a8ffe8'); }
  d.box(2, 22 + b, 8, 20, M.steel, { r: 2, b: 2 }).g(4, 25 + b, 3, 2, '#ff5a6e').g(4, 29 + b, 3, 2, '#7ff0dc').g(4, 33 + b, 3, 2, '#7ff0dc').cap(52, 14 + b, 59, 26 + b, 1.8, 1.8, M.black, { t: 1 }).cap(59, 26 + b, 55, 53 + b, 1.8, 1.8, M.black, { t: 1 });
}, { rim: '#7ff0dc' });
defSprite('runner', 58, 68, (d, q) => {
  const b = q.b; leg(d, q, 32, 46, 66, 1, M.olive, M.black, 3.2); leg(d, q, 24, 46, 66, 0, M.olive, M.black, 3.2);
  d.box(1, 22 + b, 17, 27, M.white, { r: 3, b: 3, t: -.2 }).r(7, 29 + b, 4, 12, M.red, 3).r(3, 33 + b, 12, 4, M.red, 3).g(3, 45 + b, 12, 1, '#8ff4ff').box(3, 19 + b, 13, 4, M.steel, { r: 1, b: 1 });                                                      // the cooler
  d.box(15, 30 + b, 27, 21 - b, M.olive, { r: 5, b: 4, c: .5, t: .5 }).k(29, 32 + b, 29, 50, -1.6).l(18, 31 + b, 24, 48, M.black, 1.6, 3, { on: 1 }).box(17, 47, 23, 4, M.black, { r: 1, b: 1, t: .6 }).p(29, 48, M.brass, 5).r(33, 37 + b, 6, 4, M.olive, 1.4);
  d.box(24, 26 + b, 10, 7, SKIN.pale, { t: -1.2 }); d.dith = .06; d.poly([17, 11 + b, 42, 11 + b, 43, 24 + b, 39, 30 + b, 21, 30 + b, 17, 24 + b], M.olive, { b: 3, t: -.8 }); face(d, 23, 14 + b, { iris: ['#1e3a1a', '#5a9a3a', '#d8ffb0'] });
  d.poly([22, 24 + b, 41, 24 + b, 40, 30 + b, 34, 33 + b, 25, 31 + b], M.black, { b: 2, t: .9 }).l(24, 26 + b, 39, 26 + b, M.black, 3).k(31, 27 + b, 31, 32 + b, -1);                                                                        // mask
  d.poly([15, 26 + b, 14, 12 + b, 19, 3 + b, 30, 0 + b, 41, 4 + b, 46, 13 + b, 44, 27 + b, 41, 15 + b, 36, 11 + b, 25, 11 + b, 20, 16 + b, 19, 30 + b], M.olive, { b: 4, c: .5, t: .6 }).k(19, 6 + b, 17, 24 + b, -1.2).l(24, 12 + b, 22, 17 + b, M.black, 2.6, 2).l(28, 11 + b, 27, 16 + b, M.black, 2.6, 2).l(37, 12 + b, 39, 17 + b, M.black, 2.6, 2).dith = .22;
  d.cap(38, 34 + b, 47, 41 + b, 3.4, 3, M.olive, { t: .2 }).ball(48, 41 + b, 3, 2.8, M.black, { t: .8 }).box(49, 37 + b, 3, 6, M.steel, { r: 1, b: 1 }).poly([51, 34 + b, 57, 30 + b, 56, 35 + b, 51, 41 + b], M.steel, { b: 1, t: .8 }).cap(17, 34 + b, 14, 44 + b, 3.2, 2.8, M.olive).ball(14, 46 + b, 2.6, 2.6, M.black, { t: .8 });
}, { rim: '#7ff0dc' });
defSprite('surgeon', 92, 92, (d, q) => {
  const b = q.b, f = q.f, H = mat('0a0d12 262c36 4a5462 7c8896 b4bfca eef4f8', .5), C = M.white;
  // four spare hands
  chromeArm(d, 40, 48 + b, 20, 34 + b, 8, 16 - b, 0, 3); chromeArm(d, 54, 48 + b, 72, 32 + b, 84, 12 + b, -.4, 3); chromeArm(d, 40, 54 + b, 18, 58, 5, 46 + b, -.1, 2.8); chromeArm(d, 54, 54 + b, 74, 56, 87, 44 - b, -.5, 2.8);
  d.poly([6, 15 - b, 10, 15 - b, 12, 1 - b, 8, 4 - b], M.glass, { b: 1, t: 1 }).cap(84, 11 + b, 88, 4 + b, 1, 1, M.steel).cap(84, 11 + b, 80, 3 + b, 1, 1, M.steel).ball(88, 3 + b, 1.8, 1.8, M.steel).ball(80, 2 + b, 1.8, 1.8, M.steel);
  d.box(1, 34 + b, 7, 12, M.glass, { r: 1, b: 1, t: .4 }).g(3, 38 + b, 3, 7, '#5dff9a').l(4, 34 + b, 4, 28 + b, M.steel, 5, 1, { on: 0 }).box(2, 27 + b, 5, 2, M.steel, { r: 1, b: 1 }); { const a = f / 8 * TAU, c = Math.cos(a) * 6, s = Math.sin(a) * 6; d.ball(87, 40 - b, 6.4, 6.4, M.steel, { t: .3 }).l(Math.round(87 - c), Math.round(40 - b - s), Math.round(87 + c), Math.round(40 - b + s), M.black, 1).l(Math.round(87 + s), Math.round(40 - b - c), Math.round(87 - s), Math.round(40 - b + c), M.black, 1).ball(87, 40 - b, 2, 2, M.red); }      // bone saw
  leg(d, q, 50, 72, 90, 1, M.teal, M.white, 3); leg(d, q, 43, 72, 90, 0, M.teal, M.white, 3);
  d.poly([34, 44 + b, 60, 44 + b, 67, 82, 60, 86, 52, 80, 47, 86, 41, 80, 32, 86, 26, 82], C, { b: 5, c: .5, t: .1 }).poly([40, 44 + b, 54, 44 + b, 52, 72, 42, 72], M.teal, { b: 2, t: -.2 }).k(33, 50 + b, 30, 80, -1.2).k(60, 50 + b, 63, 80, -1).box(38, 64, 18, 3, M.black, { r: 1, b: 1, t: .8 }).r(57, 54 + b, 5, 2, M.red, 3).l(37, 72, 34, 81, M.red, 2.4, 1, { on: 1 }).p(39, 77, M.red, 2.6).p(58, 76, M.red, 2.6);
  d.cap(36, 48 + b, 30, 60, 3.6, 3, C, { t: .1 }).cap(30, 60, 39, 62 + b, 3, 2.6, C, { t: .1 }).ball(41, 62 + b, 2.8, 2.6, M.teal, { t: .8 }).cap(58, 48 + b, 62, 59, 3.6, 3, C, { t: -.4 }).cap(62, 59, 53, 60 + b, 3, 2.6, C, { t: -.4 }).ball(51, 60 + b, 2.8, 2.6, M.teal, { t: .4 });
  d.box(42, 40 + b, 10, 6, SKIN.pale, { t: -1 }); lock(d, H, 36, 26 + b, 28, 40 + b, 33, 56 + b, 4.4, -.2); d.dith = .06; d.poly([32, 22 + b, 61, 22 + b, 63, 35 + b, 57, 42 + b, 37, 42 + b, 31, 35 + b], H, { b: 3, t: -1.2 }); face(d, 39, 26 + b, { iris: ['#0a4a4a', '#2ac4b4', '#d0fff4'], lip: '#a03048' });
  d.poly([30, 38 + b, 28, 23 + b, 33, 13 + b, 44, 9 + b, 56, 11 + b, 63, 20 + b, 63, 36 + b, 60, 26 + b, 55, 23 + b, 48, 27 + b, 41, 24 + b, 37, 30 + b, 35, 41 + b], H, { b: 3, c: .35, t: .4 }); for (const [x0, y0, x1, y1] of [[36, 14, 32, 26], [42, 11, 38, 23], [49, 11, 49, 23], [56, 13, 58, 23]]) d.l(x0, y0 + b, x1, y1 + b, H, 5); d.ball(36, 12 + b, 5, 5, H, { t: .3 }).l(31, 9 + b, 41, 15 + b, M.steel, 5);
  d.k(56, 37 + b, 60, 33 + b, -1.5).dith = .22; d.ball(43, 18 + b, 3.4, 3.4, M.steel).ball(43, 18 + b, 2, 2, M.glass).ball(53, 18 + b, 3.4, 3.4, M.steel, { t: -.3 }).ball(53, 18 + b, 2, 2, M.glass).l(33, 18 + b, 60, 18 + b, M.black, 2, 1, { on: 0 }).g(43, 17 + b, 1, 1, '#ffffff').g(53, 17 + b, 1, 1, '#ffffff');                                 // loupes pushed up
}, { rim: '#7ff0dc' });
defSprite('clone', 50, 66, (d, q) => {
  const b = q.b, W = mat('16181c 3a3f46 666d76 969ea8 c4ccd4 f2f6fa', .3); leg(d, q, 28, 46, 64, 1, SKIN.pale, SKIN.pale, 2.6); leg(d, q, 21, 46, 64, 0, SKIN.pale, SKIN.pale, 2.6);
  d.poly([15, 30 + b, 35, 30 + b, 41, 55, 34, 53, 28, 57, 21, 53, 10, 55], M.teal, { b: 4, c: .5, t: 1.1 }).k(25, 32 + b, 25, 54, -1); for (const [x, y] of [[18, 37], [31, 38], [20, 46], [32, 47]]) d.p(x, y + b, M.white, 5).p(x + 1, y + 1 + b, M.white, 4);
  d.cap(34, 34 + b, 45, 36 + b, 2.8, 2.4, SKIN.pale, { t: .1 }).cap(33, 37 + b, 41, 43 + b, 2.6, 2.2, SKIN.pale, { t: -.3 }).cap(16, 34 + b, 10, 45 + b, 2.8, 2.4, SKIN.pale).r(43, 34 + b, 2, 5, M.white, 4.6).r(9, 42 + b, 4, 2, M.white, 4.6).l(45, 38 + b, 49, 48 + b, M.red, 3, 1, { on: 0 });
  d.box(21, 27 + b, 9, 6, SKIN.pale, { t: -1.2 }); d.dith = .06; d.poly([13, 10 + b, 38, 10 + b, 40, 23 + b, 35, 30 + b, 17, 30 + b, 13, 23 + b], SKIN.pale, { b: 3, t: .1 }); face(d, 20, 13 + b, { iris: ['#4a5560', '#a8b4c0', '#f4faff'], blush: '#d8b0a8', lip: '#8a7078', under: '#9a7a88' });
  d.poly([12, 20 + b, 13, 9 + b, 19, 3 + b, 32, 2 + b, 39, 8 + b, 40, 15 + b, 34, 10 + b, 20, 11 + b, 16, 15 + b], W, { b: 2, t: -.6 }).l(16, 9 + b, 14, 16 + b, W, 3.4).l(22, 5 + b, 20, 9 + b, W, 3.8).l(30, 4 + b, 31, 8 + b, W, 3.8);
  d.r(12, 12 + b, 28, 3, M.white, 4).r(12, 14 + b, 28, 1, M.white, 2.6).r(15, 8 + b, 3, 2, M.black, 1).g(14, 21 + b, 1, 2, '#ff5a6e').dith = .22;                                                                                               // bandage, barcode
}, { rim: '#7ff0dc' });
defSprite('triage', 198, 152, (d, q) => {
  const b = q.b, f = q.f, X = 99;
  // halo: an operating lamp
  d.ball(X, 40, 38, 37, M.steel, { t: -.4 }).ball(X, 40, 34, 33, M.iron, { t: -.8 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + f * .04, x = X + Math.cos(a) * 29, y = 40 + Math.sin(a) * 28; d.ball(x, y, 5.6, 5.6, M.white, { t: -.4 }).ball(x, y, 4, 4, M.teal).g(Math.round(x) - 1, Math.round(y) - 1, 4, 4, (i + f) % 5 ? '#7ff0dc' : '#ffffff'); }
  // wings of steel hands and blades
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const t = s < 0 ? -.1 * i : -.5 - .1 * i, y0 = 62 + i * 6, x1 = X + s * (44 + i * 5), y1 = 44 + i * 17 + (i % 2 ? b : -b), x2 = X + s * (74 + (i % 2) * 10 - i * 2), y2 = 18 + i * 28 + (i % 2 ? -b : b); chromeArm(d, X + s * 18, y0, x1, y1, x2, y2, t, 4);
    if (i === 0) d.poly([x2 - 3, y2, x2 + 3, y2, x2 + s * 8 + 2, y2 - 18, x2 + s * 6 - 3, y2 - 12], M.glass, { b: 1, t: .9 }); if (i === 1) { d.box(x2 - 6, y2 - 20, 13, 20, M.glass, { r: 3, b: 3, t: .2 }).g(x2 - 3, y2 - 13, 7, 11, s < 0 ? '#c4142c' : '#2ac4b4').g(x2 - 3, y2 - 13, 7, 1, s < 0 ? '#ff5a6e' : '#a8ffe8'); }
    if (i === 2) d.box(x2 - 8, y2 - 5, 16, 11, M.black, { r: 3, b: 3, t: .5 }).box(x2 - 6 + s * 4, y2 - 3, 9, 7, M.steel, { r: 1, b: 1 }).g(x2 - 5, y2 - 2, 2, 2, (f + (s > 0)) % 2 ? '#ffe28a' : '#6a4a10'); if (i === 3) { d.cap(x2, y2, x2 + s * 8, y2 + 9, 1.4, 1.4, M.steel).cap(x2, y2, x2 - s * 3, y2 + 10, 1.4, 1.4, M.steel); } }
  // the gown is a cabinet full of drawers
  d.poly([72, 84, 126, 84, 146, 148, 52, 148], M.white, { b: 7, c: .5, t: -.2 }).wear(5, .02); for (let r = 0; r < 4; r++) for (let c = 0; c < 4 + (r > 1); c++) { const w = 13, n = 4 + (r > 1), x = X - n * (w + 1) / 2 + c * (w + 1), y = 91 + r * 14; if (r === 1 && c === 2) { d.box(x, y, w, 12, M.black, { r: 1, b: 1, t: -.4 }).ball(x + 6, y + 7, 3.4, 3.6, SKIN.pale, { t: -.8 }).p(x + 5, y + 7, M.black, 0).p(x + 8, y + 7, M.black, 0); continue; } d.box(x, y, w, 12, M.steel, { r: 1, b: 1, t: .2 - c * .15 }).box(x + 4, y + 4, 5, 3, M.black, { r: 1, b: 1 }).g(x + 1, y + 9, 2, 1, (r + c + f) % 4 ? '#2a8a80' : '#7ff0dc'); }
  d.box(48, 144, 102, 8, M.iron, { r: 3, b: 3 }).g(56, 147, 86, 1, '#7ff0dc');
  // shoulders, chest cross, nurse capelet
  d.poly([68, 84, 74, 66, 88, 60, 110, 60, 124, 66, 130, 84, 114, 90, 99, 86, 84, 90], M.white, { b: 7, c: .55, t: .2 }).r(95, 66 + b, 8, 18, M.red, 3).r(90, 71 + b, 18, 8, M.red, 3).g(97, 68 + b, 4, 14, '#ff5a6e').g(92, 73 + b, 14, 4, '#ff5a6e').k(74, 82, 84, 87, -1.4).k(124, 82, 114, 87, -1.4);
  // porcelain head: a mask that opens in four
  d.mv(0, b); d.box(92, 52, 15, 11, M.black, { r: 2, b: 2, t: .4 }).k(95, 53, 95, 61, 1.4).k(99, 53, 99, 61, 1.4).k(103, 53, 103, 61, 1.4).ball(X, 36, 19, 21, M.white, { t: .5 }); d.k(X, 40, X, 56, -1.4).k(82, 42, X, 46, -1.1).k(117, 42, X, 46, -1.1);
  d.poly([80, 26, 84, 12, 99, 8, 115, 12, 119, 26, 109, 22, 99, 21, 89, 22], M.white, { b: 3, t: .2 }).r(97, 11, 5, 9, M.red, 3).r(95, 13, 9, 5, M.red, 3);
  d.g(87, 32, 9, 2, '#0a5a54').g(87, 34, 9, 3, '#7ff0dc').g(104, 32, 9, 2, '#0a5a54').g(104, 34, 9, 3, '#7ff0dc').g(89, 34, 4, 2, '#ffffff').g(106, 34, 4, 2, '#ffffff'); d.l(90, 39, 90, 48, M.black, 1, 1, { on: 0 }).l(109, 39, 109, 48, M.black, 1, 1, { on: 0 }).g(90, 47, 1, 3, '#c4142c').g(109, 47, 1, 3, '#c4142c').r(95, 50, 9, 1, M.black, .6); d.mv(0, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) d.cap(X + s * (12 + i * 5), 50 + b, X + s * (24 + i * 7), 72 + i * 4, 1.5, 1.5, i ? M.red : M.black, { t: i ? 0 : 1 });
}, { rim: '#7ff0dc', still: 1, ao: .4 });

/* ---------- Halo Heights ---------- */
defSprite('cherub', 54, 52, (d, q) => {
  const f = q.f, y = q.b + 6 + (q.run >= 0 ? Math.round(Math.sin(q.run * TAU)) : 0), w = [0, 3, 5, 3][f];
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; d.g(Math.round(27 + Math.cos(a) * 11), Math.round(y - 4 + Math.sin(a) * 2.6), 2, 1, i % 11 < 5 ? '#fff0b8' : '#ffd36a'); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) d.poly([27 + s * 10, 16 + y + i * 3, 27 + s * (25 - i * 4), 7 + y + i * 7 + w - 3, 27 + s * (24 - i * 4), 13 + y + i * 7 + w - 3, 27 + s * 10, 21 + y + i * 3], M.white, { b: 2, t: (s < 0 ? .3 : -.3) - i * .2 });
  d.ball(27, 20 + y, 13, 12.6, M.white, { t: .5 }).k(27, 8 + y, 27, 13 + y, -1).box(18, 30 + y, 18, 5, M.brass, { r: 2, b: 2 }).ball(30, 20 + y, 8.6, 8.4, M.brass, { t: .1 }).ball(30, 20 + y, 7, 6.8, M.black, { t: -.2 }).ball(30, 20 + y, 4.6, 4.4, M.glass).g(28, 18 + y, 5, 5, '#8fc0ff').g(29, 19 + y, 3, 3, '#e8f4ff').g(30, 20 + y, 1, 1, '#0a1020').r(27, 16 + y, 2, 2, M.white, 5).g(19, 14 + y, 2, 2, '#ff3b46');
  d.cap(24, 34 + y, 22, 41 + y, 1.6, 1, M.brass).cap(31, 34 + y, 33, 41 + y, 1.6, 1, M.brass);
}, { rim: '#ffd36a' });
defSprite('lobby', 76, 82, (d, q) => {
  const b = q.b; leg(d, q, 40, 56, 80, 1, M.black, M.brass, 4.2); leg(d, q, 28, 56, 80, 0, M.black, M.brass, 4.2, { trim: M.brass });
  for (let i = 0; i < 4; i++) d.poly([19 + i * 8, 53, 28 + i * 8, 53, 29 + i * 8 + (i - 1.5) * 2, 68, 18 + i * 8 + (i - 1.5) * 2, 68], M.white, { b: 2, t: .2 - i * .2 }).k(20 + i * 8 + (i - 1.5), 58, 27 + i * 8 + (i - 1.5), 58, -1.4).k(20 + i * 8 + (i - 1.5) * 1.6, 63, 27 + i * 8 + (i - 1.5) * 1.6, 63, -1.4);
  d.poly([18, 30 + b, 27, 25 + b, 45, 25 + b, 54, 30 + b, 50, 54, 22, 54], M.white, { b: 6, c: .5, t: .3 }).poly([28, 26 + b, 44, 26 + b, 41, 36 + b, 31, 36 + b], M.black, { b: 1, t: .5 }).ball(36, 42 + b, 4.4, 4.4, M.brass).g(35, 41 + b, 3, 3, '#8fc0ff'); for (const y of [38, 43, 48]) d.k(23, y + b, 30, y + 1 + b, -1.2).k(42, y + 1 + b, 49, y + b, -1.2); d.box(20, 51, 32, 4, M.brass, { r: 1, b: 1 });
  for (const [x, t] of [[7, .2], [47, -.3]]) for (let i = 0; i < 3; i++) d.poly([x + i, 26 + i * 6 + b, x + 18 - i, 26 + i * 6 + b, x + 17 - i, 34 + i * 6 + b, x + 1 + i, 34 + i * 6 + b], M.white, { b: 2, t: t - i * .25 });
  d.cap(14, 43 + b, 18, 53 + b, 3.6, 3.2, M.black, { t: .7 }).ball(20, 54 + b, 3.2, 3, M.brass);
  // helmet: no face, only the building's logo
  d.box(30, 20 + b, 12, 7, M.black, { r: 1, b: 1, t: .4 }).poly([20, 20 + b, 23, 9 + b, 31, 3 + b, 42, 3 + b, 50, 9 + b, 53, 20 + b, 57, 26 + b, 49, 24 + b, 24, 24 + b, 16, 26 + b], M.white, { b: 5, t: .3 }).box(27, 11 + b, 21, 13, M.black, { r: 3, b: 3, t: -.2 }).g(31, 15 + b, 13, 1, '#8fc0ff').g(33, 17 + b, 9, 1, '#5a86d8').g(35, 19 + b, 5, 1, '#8fc0ff').cap(35, 5 + b, 24, -1 + b, 1.6, .8, M.brass, { t: .3 }).cap(38, 5 + b, 49, -1 + b, 1.6, .8, M.brass).ball(36, 6 + b, 3, 2.6, M.brass).k(23, 10 + b, 22, 20 + b, -.8);
  // glaive with a light edge
  d.cap(61, 78, 61, 14 + b, 1.6, 1.6, M.black, { t: 1 }).cap(53, 41 + b, 61, 47 + b, 3.6, 3.2, M.black, { t: .4 }).ball(61, 48 + b, 3.2, 3, M.brass).box(57, 13 + b, 9, 4, M.brass, { r: 1, b: 1 }).poly([59, 14 + b, 64, 14 + b, 71, 3 + b, 66, -1 + b, 60, 4 + b], M.steel, { b: 1, t: .7 }); for (let i = 0; i < 10; i++) d.g(Math.round(65 + i * .6), 13 - i + b, 2, 1, '#c8e0ff'); d.box(59, 76, 5, 4, M.brass, { r: 1, b: 1 });
}, { rim: '#8fc0ff' });
defSprite('broker', 56, 70, (d, q) => {
  const b = q.b, S = mat('0a0c14 1a2036 2c3658 445482 6a7cb0 a0b0dc', .4), H = M.hazard; leg(d, q, 31, 48, 68, 1, S, M.black, 3); leg(d, q, 24, 48, 68, 0, S, M.black, 3);
  d.poly([16, 32 + b, 24, 29 + b, 34, 29 + b, 42, 32 + b, 42, 50, 45, 58, 36, 55, 30, 50, 22, 56, 13, 57], S, { b: 5, c: .5, t: .3 }).poly([24, 30 + b, 35, 30 + b, 30, 43 + b], M.white, { b: 1, t: .2 }).poly([28, 31 + b, 32, 31 + b, 33, 42 + b, 30, 46 + b, 27, 42 + b], M.brass, { b: 1, t: .5 }).k(30, 46, 30, 52, -1.4).r(36, 38 + b, 4, 1, M.white, 5).l(20, 32 + b, 27, 44 + b, S, 4).l(39, 32 + b, 33, 44 + b, S, 4);
  d.cap(18, 35 + b, 11, 45 + b, 3.4, 3, S, { t: .2 }).ball(11, 48 + b, 2.6, 2.6, SKIN.brown).box(3, 49 + b, 18, 13, M.black, { r: 2, b: 2, t: .7 }).box(9, 46 + b, 6, 4, M.brass, { r: 1, b: 1 }).p(8, 54 + b, M.brass, 5).p(15, 54 + b, M.brass, 5);
  d.cap(40, 35 + b, 47, 42 + b, 3.4, 3, S, { t: -.1 }).cap(47, 42 + b, 49, 34 + b, 2.8, 2.6, S, { t: -.1 }).ball(49, 32 + b, 2.8, 2.6, SKIN.brown); d.g(41, 14 + b, 14, 15, '#0c1a30').g(41, 14 + b, 14, 1, '#8fc0ff').g(41, 28 + b, 14, 1, '#8fc0ff'); for (let i = 0; i < 6; i++) { const v = [3, 6, 4, 8, 5, 9][(i + q.f) % 6]; d.g(42 + i * 2, 27 - v + b, 1, v, v > 5 ? '#5dff9a' : '#ff5a6e'); }                      // the market, in one palm
  d.box(24, 26 + b, 10, 6, SKIN.brown, { t: -1 }); d.dith = .06; d.poly([17, 10 + b, 41, 10 + b, 42, 23 + b, 37, 30 + b, 21, 30 + b, 17, 23 + b], H, { b: 3, t: -1.6 }); face(d, 22, 14 + b, { map: FACE.grin, skin: SKIN.brown, iris: ['#1a3a7a', '#5a9aff', '#e0f0ff'], blush: '#a65a40', lip: '#6a2c24' });
  d.poly([16, 26 + b, 15, 11 + b, 20, 3 + b, 31, 0 + b, 41, 4 + b, 44, 12 + b, 43, 24 + b, 40, 15 + b, 33, 12 + b, 26, 15 + b, 22, 13 + b, 21, 22 + b, 20, 30 + b], H, { b: 3, c: .4, t: -.1 }); for (const [x0, y0, x1, y1] of [[21, 4, 18, 15], [27, 2, 24, 12], [34, 2, 36, 11], [39, 5, 41, 14]]) d.l(x0, y0 + b, x1, y1 + b, H, 4.6);
  d.l(24, 18 + b, 41, 18 + b, M.brass, 3.8, 1, { on: 0 }).g(17, 22 + b, 2, 3, '#8fc0ff').dith = .22;
}, { rim: '#8fc0ff' });
defSprite('magpie', 150, 104, (d, q) => {
  const b = q.b, f = q.f;
  for (const [x, y, w] of [[42, 10, 40], [112, 8, 36]]) { d.cap(x, y + 14 + b, x, y + 4 + b, 2.4, 2, M.iron).box(x - 5, y + b, 11, 5, M.steel, { r: 2, b: 2 }); const u = w * [1, .55, .15, .7][f]; d.l(Math.round(x - u), y + b, Math.round(x + u), y + b, M.glass, 4.2, 1, { on: 0 }).l(Math.round(x - u * .8), y + 1 + b, Math.round(x + u * .8), y + 1 + b, M.steel, 2.6, 2, { on: 0 }); }
  d.poly([2, 26 + b, 14, 34 + b, 48, 38 + b, 50, 58 + b, 30, 54 + b, 8, 40 + b], M.black, { b: 4, t: .5 }).poly([0, 14 + b, 9, 14 + b, 18, 36 + b, 7, 38 + b], M.white, { b: 2, t: 0 }).g(2, 17 + b, 5, 1, '#8fc0ff').poly([4, 40 + b, 20, 46 + b, 12, 54 + b], M.black, { b: 2, t: .2 });
  d.cap(42, 26 + b, 54, 36 + b, 4, 4, M.iron).cap(112, 24 + b, 100, 34 + b, 4, 4, M.iron, { t: -.4 });
  d.poly([38, 42 + b, 52, 30 + b, 96, 26 + b, 122, 36 + b, 140, 52 + b, 143, 62 + b, 128, 72 + b, 78, 78 + b, 46, 70 + b, 36, 56 + b], M.black, { b: 11, c: .5, t: .7 }).wear(7, .04);
  d.poly([46, 60 + b, 128, 58 + b, 140, 62 + b, 126, 72 + b, 78, 78 + b, 48, 70 + b], M.white, { b: 5, c: .4, t: -.1 }).poly([52, 42 + b, 74, 37 + b, 86, 56 + b, 58, 58 + b], M.white, { b: 3, t: .3 }).k(62, 40 + b, 70, 57 + b, -1.2).l(56, 54 + b, 82, 52 + b, flat('#5a86d8'), 3, 2);
  // the eye it steals with, and the beak that takes it
  d.ball(116, 50 + b, 14, 13, M.brass, { t: .1 }).ball(116, 50 + b, 11, 10.4, M.black, { t: -.3 }).ball(116, 50 + b, 7, 6.8, M.red).g(113, 47 + b, 7, 7, '#ff3b46').g(115, 49 + b, 3, 3, '#ffe9d8').r(110, 42 + b, 4, 2, M.white, 5).poly([134, 48 + b, 149, 66 + b, 145, 70 + b, 132, 64 + b], M.steel, { b: 3, t: .2 }).k(136, 58 + b, 147, 68 + b, -1.6);
  // guns, rockets, a claw full of other people's jewellery
  d.box(58, 74 + b, 30, 14, M.gun, { r: 3, b: 3 }); for (let i = 0; i < 4; i++) d.ball(86, 78 + (i % 2) * 6 + b, 2.6, 2.6, M.black).ball(79 - (i >> 1) * 8, 78 + (i % 2) * 6 + b, 2, 2, i % 3 ? M.red : M.hazard); d.ball(86, 78 + b, 1.6, 1.6, M.red).ball(86, 84 + b, 1.6, 1.6, M.red);
  d.box(100, 73 + b, 14, 8, M.gun, { r: 2, b: 2 }); for (let i = 0; i < 3; i++) d.cap(112, 75 + i * 2.4 + b, 134, 77 + i * 2.4 + b, 1.2, 1.2, M.steel, { t: (i + f) % 3 * .4 - .4 }); d.box(120, 73 + b, 3, 10, M.iron, { r: 1, b: 1 });
  d.cap(48, 70 + b, 42, 84 + b, 2.4, 2, M.iron).cap(42, 84 + b, 34, 92 + b, 2, 1.4, M.steel).cap(42, 84 + b, 48, 94 + b, 2, 1.4, M.steel).cap(42, 84 + b, 41, 95 + b, 2, 1.4, M.steel); d.l(36, 88 + b, 40, 100 + b, M.brass, 5, 1, { on: 0 }).l(40, 100 + b, 45, 90 + b, M.brass, 4.4, 1, { on: 0 }).g(39, 100 + b, 3, 3, '#8ff4ff').g(48, 32 + b, 2, 2, f % 2 ? '#ff3b46' : '#5a1018').g(128, 40 + b, 2, 2, f % 2 ? '#5a1018' : '#5dff9a');
}, { rim: '#8fc0ff', ao: .4 });
