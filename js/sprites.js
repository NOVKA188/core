'use strict';
/* Every character is sculpted facing right; the engine flips them. Coordinates are fine pixels.
   Pose q = {f: frame, b: 0-2 breathing or step bounce, run: 0-1 through a step, or -1 standing}. */
const TAU = Math.PI * 2;
/* one leg: hip x,y to a boot on the ground line, swinging while running */
function leg(d, q, x, y, gy, side, m, boot, r = 3.2, o = {}) {
  const run = q.run >= 0, a = run ? q.run * TAU + (side ? Math.PI : 0) : 0, sw = run ? Math.sin(a) * 5 : 0, up = run ? Math.max(0, Math.cos(a)) * 4 : 0, fx = x + sw, fy = gy - up, kx = (x + fx) / 2 + (run ? 1.5 : .4), ky = (y + fy) / 2;
  d.cap(x, y, kx, ky, r, r * .92, m, { t: side ? -.7 : 0 }).cap(kx, ky, fx, fy - 4, r * .92, r * .82, m, { t: side ? -.7 : 0, seam: 0 });
  d.box(Math.round(fx - r - .5), Math.round(fy - 5), Math.round(r * 2 + 4), 6, boot, { r: 2, b: 2, t: side ? -.6 : 0 }).k(Math.round(fx - r), Math.round(fy), Math.round(fx + r + 3), Math.round(fy), -1.6); if (o.trim) d.r(Math.round(fx - r + 1), Math.round(fy - 5), Math.round(r * 2), 1, o.trim, 3);
}

/* ---------- Faces ----------
   Humans only: machines and monsters keep their own looks. Every human shares this one, placed pixel by pixel: a heavy black lash line over a pale iris,
   soft flat skin, warm shadow under the fringe and a one-pixel nose. 18 x 16, looking right.
   Skin: H h s S from deep shadow to light, b blush, n nose, m mouth, u lower lip.
   Eyes: K lash, W V white, D I L iris dark to light, C glint, k soft lower lash, B brow. */
const flat = c => [0, 0, 0, 0, 0, 0].map(() => hexRGB(c)), INK = flat('#0b0509');
const SKIN = { pale: mat('3a1a22 b0644f dca083 f5cbb5 fddccc fff4ea'), brown: mat('1c0c10 4a2219 74402c a56645 bd7d58 dda67f'), tan: mat('241014 7a3f2c a9694a cd9169 e0ab82 f6d2ab') };
const FACE = {
  cool: ['.HHHHHHHHHHHHHHHH.', 'HHhhhhhhhhhhhhhhHH', 'Hhhhhhsssssshhhhhh', 'hssssssssssssssssh', 'ssKKKKKssssKKKKsss', 'sKKKKKKKssKKKKKKss', 'KKWDDDDKsssKWDDDKs', 'KVWDCDIKsssKWDCIKs', 'ssWWILIVsSssWILVss', 'sskVLVkssSssskkkss', 'ssbbssssssnsssbbs.', 'ssssssssssssssssh.', '.sssssssmmmmssssh.', '..sssssssuusssh...', '...hssssssssshh...', '.....hhhhhhhh.....'],
};
FACE.grin = FACE.cool.map((r, i) => ({ 11: 'sssssKKKKKKKKssssh', 12: '.ssssKWWKWWKKsssh.', 13: '..ssssKKKKKKsssh..' })[i] || r);
/* the same eyes for the giants */
const EYE_L = ['..KKKKKKK..', '.KKKKKKKKK.', 'KKKWDDDDKKK', 'K.WWDDDDDWK', '..WCCDDDIW.', '..WCCDDIIV.', '..VWIIILVV.', '...VLLLVk..', '....kkkk...'], EYE_R = ['.KKKKKK.', 'KKKKKKKK', 'KKWDDDKK', '.WDDDDDK', '.WCCDDI.', '.WCCDII.', '.VIIILV.', '..VLLV..', '...kkk..'];
function stamp(d, map, x, y, o = {}) {
  const sk = o.skin || SKIN.pale, ir = (o.iris || ['#2c3352', '#6a7aa8', '#c4d0ea']).map(flat), W = flat(o.white || '#fff8f2'), V = flat(o.shade || '#c9bcc6'), at = { H: [sk, 1], h: [sk, 2], s: [sk, 4], S: [sk, 5], n: [sk, 2], b: [flat(o.blush || '#f2b3a2'), 3], m: [flat(o.lip || '#9c4a48'), 3], u: [sk, 5], K: [INK, 3], k: [flat(o.under || '#a8706a'), 3], W: [W, 3], V: [V, 3], D: [ir[0], 3], I: [ir[1], 3], L: [ir[2], 3], C: [flat('#ffffff'), 3] };
  map.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const q = at[r[i]]; if (q) d.r(x + i, y + j, 1, 1, q[0], q[1] + .45, { on: 0 }); } });
}
function face(d, x, y, o = {}) { stamp(d, o.map || FACE.cool, x, y, o); }
/* steel plate and lens laid over the near eye; the lash line stays */
const CYBORG = ['..PPPPp...', '.pPPPPPPp.', '.pKKKKKKp.', 'pKKKKKKKKp', 'PKdcccdKPp', 'PpKcCCcKPp', 'PpKcCCcKpx', '.PpdccdPpx', '.xpPPPPpx.', '..xppPpx..', '...xxxx...'];
function lens(d, x, y, c = ['#0d5f7c', '#2fd0ee', '#efffff']) { CYBORG.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const k = r[i], X = x + i, Y = y + j; if (k === 'd' || k === 'c' || k === 'C') d.g(X, Y, 1, 1, c['dcC'.indexOf(k)]); else if (k !== '.') d.r(X, Y, 1, 1, k === 'K' ? INK : M.steel, { K: 3, P: 4.45, p: 3.4, x: 1.4 }[k], { on: 0 }); } }); }
/* a lock of hair: a tapering stroke through three points with a hard highlight */
function lock(d, m, x0, y0, x1, y1, x2, y2, r = 3, t = 0, hi = 1) { d.cap(x0, y0, x1, y1, r, r * .9, m, { t }).cap(x1, y1, x2, y2, r * .9, .5, m, { t, seam: 0 }); if (hi) d.k(Math.round(x0 - r * .3), Math.round(y0 + 1), Math.round(x1 - r * .3), Math.round(y1 - 1), 1.3 * hi); return d; }

/* ---------- Heroes ---------- */
M.navy = mat('060814 0b1130 121d49 1c2f6c 3156a6 86b4f4', .1);
defSprite('tavi', 56, 63, (d, q) => {
  const b = q.b, wag = Math.round(Math.sin(q.f / 2 * Math.PI) * 1.5), run = q.run >= 0, fl = run ? -4 : 0; d.dith = .06;
  // hair and scarf streaming behind
  d.poly([15, 9 + b, 7, 19 + b, 9, 22 + b, 4, 31 + b, 7, 32 + b, 1 + wag, 43 + b + fl, 8 + wag, 41 + b + fl, 6 + wag, 49 + b + fl, 14 + wag, 45 + b + fl, 17, 50 + b, 22, 40 + b, 24, 14 + b], M.navy, { b: 3, t: -.9 });
  d.l(9, 25 + b, 5 + wag, 38 + b + fl, M.navy, 1).l(14, 26 + b, 10 + wag, 43 + b + fl, M.navy, 1).l(11, 23 + b, 7 + wag, 38 + b + fl, M.navy, 3.4).l(16, 30 + b, 14, 42 + b, M.navy, 3.2);
  leg(d, q, 31, 47, 61, 1, M.black, M.iron, 3.3); leg(d, q, 23, 47, 61, 0, M.black, M.iron, 3.3, { trim: M.orange });
  d.cap(36, 38 + b, 39, 43 + b, 2.5, 2.3, M.black, { t: .3 });                                     // far arm
  d.poly([19, 34 + b, 36, 34 + b, 38, 45, 38, 51, 31, 49, 28, 52, 24, 49, 17, 51, 16, 44], M.black, { b: 4, c: .5, t: .9 });             // courier coat
  d.gap(29, 37 + b, 29, 50).k(20, 40 + b, 23, 46, -1).k(36, 39 + b, 33, 46, -1).r(18, 47, 20, 1, M.orange, 3).r(31, 40 + b, 5, 3, M.gun, 2).g(32, 41 + b, 2, 1, '#46e6f5');
  d.l(18, 36 + b, 33, 46, M.orange, 2.6, 2).r(24, 40 + b, 3, 3, M.brass, 3.5);                       // strap
  d.box(8, 36 + b, 10, 12, M.hazard, { r: 2, b: 2, t: -.5 }).wear(3, .14).k(8, 41 + b, 17, 41 + b, -2).r(11, 43 + b, 3, 3, M.black, 1.4);   // parcel
  d.cap(18, 39 + b, 16, 45 + b, 3, 2.8, M.black, { t: .9 }).r(14, 43 + b, 5, 1, M.orange, 3).ball(16.5, 47 + b, 2.6, 2.6, M.gun);
  // head
  d.poly([9, 22 + b, 9, 12 + b, 15, 4 + b, 25, 0 + b, 35, 1 + b, 42, 7 + b, 45, 17 + b, 43, 29 + b, 38, 34 + b, 16, 34 + b, 11, 30 + b], M.navy, { b: 5, t: -1.1 }); face(d, 21, 14 + b, { iris: ['#3a1f1a', '#b5652a', '#ffd08a'] }); lens(d, 20, 15 + b);
  d.poly([17, 31 + b, 23, 32 + b, 30, 30 + b, 38, 30 + b, 41, 34 + b, 35, 37 + b, 22, 38 + b, 15, 35 + b, 5, 37 + b + wag, 1, 34 + b + wag, 8, 32 + b + wag], M.wine, { b: 2, t: .5 }).k(22, 35 + b, 36, 33 + b, -1.2).k(6, 35 + b + wag, 15, 33 + b, -1);           // scarf
  // crown, fringe and side locks
  d.poly([10, 24 + b, 9, 13 + b, 15, 4 + b, 25, 0 + b, 35, 1 + b, 42, 7 + b, 45, 17 + b, 43, 26 + b, 41, 17 + b, 38, 12 + b, 37, 17 + b, 34, 11 + b, 32, 16 + b, 30, 20 + b, 29, 13 + b, 25, 16 + b, 23, 12 + b, 19, 18 + b, 17, 27 + b, 14, 24 + b], M.navy, { b: 3, c: .35, t: -.1 });
  lock(d, M.navy, 41, 15 + b, 42, 26 + b, 39, 38 + b, 2.2, -.2, 0); lock(d, M.navy, 18, 20 + b, 18, 29 + b, 21, 40 + b, 2.2, .1, 0);
  for (const [x0, y0, x1, y1, t] of [[17, 9, 21, 5, 4.4], [18, 11, 24, 5, 4.4], [27, 3, 31, 3, 4.4], [29, 5, 35, 5, 4.4], [37, 7, 40, 10, 4.4], [20, 8, 22, 6, 5], [31, 4, 33, 4, 5], [42, 19, 42, 24, 4.4], [18, 24, 18, 28, 4.4], [12, 14, 13, 11, 3.4]]) d.l(x0, y0 + b, x1, y1 + b, M.navy, t);
  for (const [x0, y0, x1, y1] of [[25, 2, 21, 12], [29, 1, 29, 11], [34, 3, 36, 12], [15, 8, 13, 20], [39, 8, 42, 16]]) d.l(x0, y0 + b, x1, y1 + b, M.navy, 1);
  d.ball(13, 22 + b, 4, 5, M.iron, { t: .6 }).ball(13, 22 + b, 2.2, 3, M.black).g(12, 21 + b, 2, 3, '#2fd0ee').cap(11, 18 + b, 8, 9 + b, 1, .7, M.steel).g(7, 7 + b, 2, 2, q.f % 2 ? '#46e6f5' : '#14606e');       // ear unit
}, { rim: '#2a62a8' });
M.umber = mat('0c0608 1f0f12 3b1d1c 633226 995638 dd9a5e', .1);
defSprite('brickell', 60, 60, (d, q) => {
  const b = q.b;
  leg(d, q, 31, 43, 58, 1, M.denim, M.black, 4.2); leg(d, q, 20, 43, 58, 0, M.denim, M.black, 4.2, { trim: M.steel });
  d.cap(12, 32 + b, 8, 43 + b, 4.6, 3.8, M.hazard, { t: -.4 }).ball(8, 46 + b, 3.6, 3.4, SKIN.brown, { t: .6 }).k(6, 47 + b, 10, 48 + b, -1);
  d.poly([10, 27 + b, 37, 26 + b, 41, 36 + b, 40, 47, 33, 45, 25, 48, 17, 45, 9, 49, 8, 38 + b], M.hazard, { b: 5, c: .4 }).wear(4, .08);     // heavy coat
  d.poly([24, 28 + b, 34, 28 + b, 32, 47, 26, 47], M.black, { b: 2, t: .8 }).r(25, 39, 9, 3, M.iron, 3).r(28, 39, 3, 3, M.brass, 4).k(27, 32 + b, 32, 33 + b, .9).k(27, 35 + b, 32, 36 + b, .9);
  d.gap(23, 30 + b, 24, 46).k(35, 30 + b, 34, 45, -1.8).k(14, 38 + b, 19, 43, -1).k(12, 41, 16, 46, -1).r(11, 43, 12, 2, M.white, 3.6).r(35, 42, 5, 2, M.white, 3.6);
  d.k(13, 32 + b, 20, 33 + b, -1.2).r(14, 34 + b, 6, 4, M.black, 1.6).p(15, 35 + b, M.hazard, 4).p(18, 35 + b, M.hazard, 4).r(15, 37 + b, 4, 1, M.hazard, 4);
  d.dith = .06;
  d.ball(8, 10 + b, 6.5, 6.5, M.umber, { t: .2 }).l(5, 7 + b, 9, 5 + b, M.umber, 4).l(4, 11 + b, 8, 15 + b, M.umber, 1).l(8, 9 + b, 12, 14 + b, M.umber, 1);          // bun
  d.poly([9, 18 + b, 11, 7 + b, 18, 1 + b, 28, 0 + b, 37, 4 + b, 41, 13 + b, 40, 25 + b, 36, 29 + b, 16, 29 + b, 11, 26 + b], M.umber, { b: 5, t: -.9 }); face(d, 20, 12 + b, { skin: SKIN.brown, iris: ['#4a2a0c', '#c98a24', '#ffe08a'], blush: '#b5623f', lip: '#5a1f1c', under: '#5c2a1c' });
  d.r(21, 24 + b, 4, 3, M.white, 4.4, { on: 0 }).r(22, 25 + b, 2, 1, M.white, 3);                                                       // plaster on the cheek
  d.poly([9, 24 + b, 9, 11 + b, 15, 3 + b, 26, 0 + b, 36, 3 + b, 41, 11 + b, 41, 22 + b, 38, 14 + b, 36, 17 + b, 33, 12 + b, 28, 16 + b, 24, 13 + b, 20, 18 + b, 18, 28 + b, 13, 27 + b], M.umber, { b: 3, c: .35 });
  for (const [x0, y0, x1, y1, t] of [[17, 5, 21, 3, 4.3], [25, 2, 30, 2, 4.3], [33, 4, 36, 6, 4.3], [13, 17, 14, 23, 3.6], [17, 19, 17, 25, 4.3], [40, 14, 40, 19, 3.8]]) d.l(x0, y0 + b, x1, y1 + b, M.umber, t); d.l(16, 15 + b, 15, 25 + b, M.umber, 1).l(24, 1 + b, 21, 6 + b, M.umber, 1).l(31, 2 + b, 32, 6 + b, M.umber, 1);
  d.poly([10, 8 + b, 24, 6 + b, 40, 7 + b, 40, 11 + b, 25, 10 + b, 10, 13 + b], M.teal, { b: 1.5, t: .3 }).poly([10, 10 + b, 1, 14 + b, 3, 19 + b, 7, 15 + b, 10, 14 + b], M.teal, { t: -.3 }).g(31, 8 + b, 4, 2, '#5ff0ff');
  d.ball(14.5, 21 + b, 2.2, 3, M.steel).p(14, 20 + b, M.steel, 5).dith = .22;
  d.cap(38, 32 + b, 45, 35 + b, 5.4, 5, M.gun).k(41, 29 + b, 40, 38 + b, -2).ball(37, 31 + b, 5.6, 5.6, M.hazard).rivets(35, 29 + b, 39, 33 + b);   // breaker arm
  d.box(42, 32 + b, 18, 19, M.gun, { r: 4, b: 4 }).wear(7, .08).box(41, 36 + b, 7, 12, M.steel, { r: 2, b: 2 }).box(49, 33 + b, 11, 5, M.steel, { r: 2, b: 2 }).box(49, 38 + b, 11, 5, M.steel, { r: 2, b: 2 }).box(49, 43 + b, 11, 5, M.steel, { r: 2, b: 2 });
  d.r(42, 39 + b, 4, 6, M.black, 0).g(43, 40 + b, 2, 4, q.f % 2 ? '#ff8a3a' : '#ff5a22').rivets(45, 34 + b, 47, 49 + b);
}, { rim: '#c23a5e' });
defSprite('ansel', 56, 62, (d, q) => {
  const b = q.b, fl = [0, -2, -3, -1, -1, -2][q.f] || 0, run = q.run >= 0, sw = run ? Math.round(Math.sin(q.run * TAU) * 2) : 0;
  leg(d, q, 27, 47, 60, 1, M.black, M.iron, 3.2, { trim: M.purple }); leg(d, q, 19, 47, 60, 0, M.black, M.iron, 3.2, { trim: M.purple });
  d.poly([12, 28 + b, 35, 28 + b, 38, 42, 36 + sw, 52, 32, 49, 28 + sw, 54, 23, 50, 18 + sw, 55, 14, 50, 7 + sw, 54, 8, 42], M.purple, { b: 5, c: .55 });    // torn cloak
  for (const [x, y, u, v] of [[15, 34, 12, 52], [21, 36, 19, 51], [32, 35, 33, 49]]) d.k(x, y + b, u + sw, v, -1.3).k(x + 1, y + b, u + 1 + sw, v, .7);
  d.poly([22, 32 + b, 31, 32 + b, 32, 50, 25, 50], M.black, { b: 2, t: .8 }).r(23, 39 + b, 9, 2, M.iron, 3).r(26, 39 + b, 3, 2, M.brass, 4).k(27, 34 + b, 28, 38 + b, .8);
  for (let i = 0; i < 3; i++) d.g(25 + i, 43 + i * 2, 2, 1, i % 2 ? '#1e8fa3' : '#33d6e6');
  d.cap(35, 34 + b, 41, 37 + b, 3.4, 3, M.purple).ball(43, 37 + b, 2.6, 2.4, SKIN.pale, { t: .8 });
  d.dith = .08; d.poly([12, 6 + b, 3, 9 + b, 0, 18 + b, 5, 21 + b, 8, 17 + b, 12, 17 + b], M.purple, { t: -.7 });                    // hood, with its tail hanging behind
  d.poly([4, 24 + b, 5, 12 + b, 11, 4 + b, 20, 0 + b, 31, 0 + b, 38, 4 + b, 43, 13 + b, 42, 26 + b, 36, 33 + b, 24, 35 + b, 11, 33 + b], M.purple, { b: 7, c: .4, t: -.4 });
  d.k(9, 10 + b, 8, 24 + b, -1).k(14, 4 + b, 10, 16 + b, 1.2).k(20, 2 + b, 13, 11 + b, -1).k(28, 2 + b, 20, 5 + b, 1.2).l(17, 3 + b, 13, 8 + b, M.purple, 4.4).l(24, 1 + b, 29, 1 + b, M.purple, 4.4);
  d.poly([16, 12 + b, 23, 5 + b, 34, 5 + b, 40, 12 + b, 40, 27 + b, 34, 32 + b, 22, 32 + b, 16, 26 + b], M.black, { b: 3, t: -1 });
  face(d, 20, 13 + b, { iris: ['#4a2f6b', '#8f78c4', '#e0d4ff'], lip: '#8c4358' });
  d.r(30, 17 + b, 7, 2, INK, 3).r(31, 19 + b, 6, 4, M.iron, 2, { on: 0 }).r(30, 23 + b, 6, 1, M.steel, 3.6).g(32, 19 + b, 3, 4, '#1fa7b8').g(32, 20 + b, 2, 2, '#e4ffff').r(36, 18 + b, 2, 6, M.steel, 3.8);          // the counting eye
  d.poly([16, 27 + b, 15, 17 + b, 19, 9 + b, 27, 5 + b, 35, 6 + b, 40, 12 + b, 40, 17 + b, 37, 12 + b, 35, 16 + b, 32, 12 + b, 28, 17 + b, 26, 12 + b, 22, 18 + b, 20, 23 + b, 21, 34 + b, 17, 31 + b], M.white, { b: 2, c: .3, t: .4 });   // white hair
  d.l(24, 8 + b, 20, 15 + b, M.white, 2).l(29, 7 + b, 28, 13 + b, M.white, 2).l(34, 8 + b, 35, 13 + b, M.white, 2).l(18, 17 + b, 18, 28 + b, M.white, 2.2).l(21, 9 + b, 18, 14 + b, M.white, 5).l(27, 7 + b, 25, 10 + b, M.white, 5).l(32, 7 + b, 32, 10 + b, M.white, 5);
  lock(d, M.white, 38, 16 + b, 39, 24 + b, 37, 33 + b, 1.6, .1, 0);
  d.box(18, 29 + b, 20, 6, M.black, { r: 2, b: 2, t: .9 }).k(20, 32 + b, 36, 32 + b, -1).dith = .22;              // collar
  d.poly([41, 24 + fl, 48, 20 + fl, 55, 24 + fl, 55, 32 + fl, 48, 36 + fl, 41, 32 + fl], M.bone, { b: 1, c: .3 }).poly([41, 24 + fl, 48, 20 + fl, 55, 24 + fl, 48, 28 + fl], M.bone, { b: 1, t: 1.4, seam: 0 }).poly([41, 25 + fl, 48, 28 + fl, 48, 36 + fl, 41, 32 + fl], M.bone, { b: 1, t: -1, seam: 0 });   // floating die
  d.g(47, 23 + fl, 3, 2, '#ff3355').g(43, 28 + fl, 2, 2, '#c81f42').g(45, 31 + fl, 2, 2, '#c81f42').g(51, 29 + fl, 2, 2, '#ff3355');
}, { rim: '#c02c74' });

/* ---------- Floor 1: Gutter Market ---------- */
defSprite('skitter', 38, 30, (d, q) => {
  const k = q.run >= 0 ? q.run * TAU : q.f / 4 * TAU * .5, b = q.run >= 0 ? 0 : q.b >> 1;
  const L = (x, kx, fx, ph, t) => { const u = Math.max(0, Math.sin(k + ph)) * (q.run >= 0 ? 4 : .8), sx = q.run >= 0 ? Math.cos(k + ph) * 3 : 0; d.cap(x, 15 + b, kx + sx, 11 - u + b, 1.9, 1.5, M.steel, { t }).cap(kx + sx, 11 - u + b, fx + sx, 28 - u, 1.5, .8, M.iron, { t: t + .6 }).ball(kx + sx, 11 - u + b, 2, 2, M.rust, { t }); };
  L(12, 6, 3, 0, -1); L(23, 28, 32, 2, -1);
  d.l(6, 13 + b, 1, 6 + b, M.iron, 3, 1, { on: 0 }).l(1, 6 + b, 3, 2 + b, M.iron, 3, 1, { on: 0 }).g(3, 1 + b, 1, 1, '#ffb23e');
  d.ball(16, 14 + b, 13, 8.5, M.rust).wear(3, .12).poly([5, 11 + b, 12, 5 + b, 24, 5 + b, 28, 10 + b, 20, 12 + b, 10, 13 + b], M.steel, { b: 3 }).wear(5, .1, M.rust);
  d.gap(16, 6 + b, 15, 12 + b).rivets(9, 9 + b, 21, 7 + b).k(6, 17 + b, 22, 18 + b, -1.5).r(8, 18 + b, 9, 2, M.black, 1.2).r(9, 18 + b, 1, 2, M.brass, 4).r(12, 18 + b, 1, 2, M.brass, 4).r(15, 18 + b, 1, 2, M.brass, 4);
  d.ball(26, 14 + b, 7, 6.6, M.gun).ball(27, 14 + b, 5, 5, M.black, { t: -.4 }).g(25, 12 + b, 5, 5, '#c4142c').g(26, 12 + b, 4, 4, '#ff3b46').g(27, 13 + b, 2, 2, '#ffe1d2');
  d.cap(31, 19 + b, 36, 22 + b, 1.5, .8, M.steel).cap(29, 20 + b, 33, 25 + b, 1.5, .8, M.steel, { t: -.6 });
  L(9, 3, 1, 3.1, .3); L(20, 24, 25, 5, .3);
}, { rim: '#38707a' });
defSprite('bruiser', 68, 62, (d, q) => {
  const b = q.b;
  leg(d, q, 35, 46, 60, 1, M.black, M.iron, 5); leg(d, q, 22, 46, 60, 0, M.black, M.iron, 5, { trim: M.iron });
  d.poly([9, 25 + b, 20, 20 + b, 38, 20 + b, 48, 26 + b, 47, 47, 38, 51, 14, 51, 8, 46], M.black, { b: 6, c: .5, t: 1 });     // bulk
  d.poly([14, 25 + b, 42, 25 + b, 40, 44, 16, 44], M.iron, { b: 3, c: .4, t: .5 }).wear(3, .07).gap(28, 26 + b, 28, 43).gap(16, 34 + b, 41, 34 + b).rivets(18, 28 + b, 38, 28 + b, 18, 41, 38, 41);
  d.r(12, 45, 33, 4, M.black, 1.6).box(25, 44, 8, 6, M.brass, { r: 1, b: 2 }).r(28, 46, 2, 2, M.black, 0).r(14, 46, 5, 5, M.olive, 2.6).r(38, 46, 5, 5, M.olive, 2);
  d.ball(12, 28 + b, 8.5, 8, M.gun).k(6, 30 + b, 18, 31 + b, -1.4).r(8, 25 + b, 7, 1, M.red, 3).r(8, 27 + b, 5, 1, M.red, 3).cap(9, 34 + b, 10, 43 + b, 5, 4.6, M.black, { t: 1 }).ball(11, 47 + b, 4.4, 4, M.iron);
  d.box(20, 16 + b, 18, 7, M.black, { t: .4 });
  d.ball(29, 11 + b, 11.5, 11, M.gun).box(19, 11 + b, 21, 11, M.gun, { r: 5, b: 4, c: .4, seam: 0 }).wear(8, .05).poly([25, 0 + b, 32, 0 + b, 33, 9 + b, 26, 9 + b], M.red, { b: 2, seam: 0, on: 1 }).wear(2, .2);
  d.poly([25, 9 + b, 41, 8 + b, 42, 14 + b, 25, 15 + b], M.black, { b: 1, t: -.3 }).g(27, 11 + b, 13, 2, '#b4122a').g(33, 11 + b, 7, 2, q.f === 3 ? '#b4122a' : '#ff4254').k(28, 17 + b, 38, 17 + b, -1.6).k(28, 19 + b, 38, 19 + b, -1.6);
  // toll-gate shield
  d.cap(43, 30 + b, 50, 36 + b, 4.6, 4, M.black, { t: 1 });
  d.box(48, 13 + b, 19, 42, M.hazard, { r: 3, b: 3, c: .2 }); for (let i = 0; i < 6; i++) d.poly([48, 23 + i * 9 + b, 67, 12 + i * 9 + b, 67, 16 + i * 9 + b, 48, 27 + i * 9 + b], M.black, { b: 1, t: .5, seam: 0, on: 1 }); d.wear(4, .1);
  d.k(48, 13 + b, 48, 54 + b, -1).box(47, 11 + b, 21, 5, M.steel, { r: 2, b: 2 }).box(47, 51 + b, 21, 5, M.steel, { r: 2, b: 2 }).box(50, 27 + b, 15, 11, M.iron, { r: 2, b: 2 }).g(52, 30 + b, 11, 5, q.f % 2 ? '#8c0f22' : '#e3203a').r(54, 32 + b, 7, 1, M.white, 5).k(52, 20 + b, 57, 25 + b, -2).k(60, 42 + b, 55, 48 + b, -2).k(61, 42 + b, 56, 48 + b, 1);
}, { rim: '#8d2f52' });
defSprite('fusekid', 44, 46, (d, q) => {
  const b = q.b, on = q.f % 2 === 0;
  leg(d, q, 26, 36, 44, 1, M.denim, M.orange, 3); leg(d, q, 18, 36, 44, 0, M.denim, M.orange, 3);
  d.box(1, 16 + b, 15, 20, M.olive, { r: 4, b: 4 }).wear(6, .1).k(2, 24 + b, 14, 24 + b, -1.8).k(2, 30 + b, 14, 30 + b, -1.8).box(3, 19 + b, 9, 8, M.black, { r: 1, b: 1, t: .6 }).g(4, 21 + b, 3, 3, on ? '#ff3a2e' : '#6d1018').g(8, 21 + b, 3, 1, '#ffb23e').g(8, 23 + b, 2, 1, '#ffb23e');   // charge pack
  d.cap(8, 16 + b, 6, 9 + b, 1.2, 1, M.bone).cap(6, 9 + b, 9, 5 + b, 1, .8, M.bone).g(8, 2 + b, 3, 3, on ? '#fff2a8' : '#ff9a2e').g(7, 0 + b, 1, 1, '#ff7a2e').g(12, 1 + (q.f & 1), 1, 1, '#ffd36a').g(11, 5 + b, 1, 1, '#ff7a2e');
  d.box(14, 25 + b, 17, 14 - b, M.mag, { r: 4, b: 4, t: -.5 }).k(22, 27 + b, 22, 37, -1.8).k(16, 32 + b, 20, 36, -1).r(24, 31 + b, 5, 3, M.black, 1.4).l(15, 26 + b, 28, 36, M.black, 3, 2);
  d.cap(28, 29 + b, 33, 33 + b, 2.8, 2.4, M.mag, { t: -.4 }).ball(35, 33 + b, 3, 3, M.black, { t: .8 }).ball(37, 30 + b, 3.6, 3.6, M.iron).g(37, 29 + b, 1, 1, on ? '#ff3a2e' : '#6d1018');
  d.dith = .08; d.poly([11, 20 + b, 12, 8 + b, 20, 3 + b, 30, 3 + b, 37, 9 + b, 38, 20 + b, 34, 26 + b, 15, 26 + b], M.orange, { b: 4, t: -1.2 }); face(d, 18, 11 + b, { map: FACE.grin, iris: ['#5a2408', '#d9742a', '#ffd36a'], under: '#8a5a50' });
  d.r(20, 21 + b, 2, 1, flat('#8f7f86'), 3).r(20, 22 + b, 3, 1, flat('#8f7f86'), 3).r(33, 21 + b, 2, 1, flat('#8f7f86'), 3);                                                              // soot
  d.poly([12, 20 + b, 12, 11 + b, 37, 9 + b, 38, 18 + b, 36, 13 + b, 33, 15 + b, 30, 11 + b, 27, 15 + b, 23, 11 + b, 19, 16 + b, 17, 24 + b], M.orange, { b: 2, c: .3 }).l(16, 14 + b, 15, 20 + b, M.orange, 1.4).l(27, 11 + b, 26, 14 + b, M.orange, 4.6);
  d.poly([11, 13 + b, 11, 7 + b, 17, 2 + b, 27, 0 + b, 35, 3 + b, 39, 9 + b, 28, 9 + b, 18, 11 + b], M.green, { b: 4 }).k(20, 2 + b, 17, 8 + b, -1.2).k(27, 1 + b, 26, 6 + b, -1.2).k(23, 2 + b, 21, 7 + b, .9);
  d.r(12, 8 + b, 27, 2, M.black, 1.4).ball(25, 7 + b, 4.4, 4.2, M.brass).ball(25, 7 + b, 2.8, 2.6, M.glass).g(25, 6 + b, 2, 2, '#ffb23e').ball(35, 6 + b, 3.8, 4.2, M.brass).ball(35, 6 + b, 2.4, 2.6, M.glass).g(35, 5 + b, 2, 2, '#ffb23e').dith = .22;     // goggles pushed up
}, { rim: '#3d8f55' });
defSprite('leech', 46, 54, (d, q) => {
  const s = [0, 1.5, 0, -1.5][q.f % 4], w = [0, .6, 1, .6][q.f % 4];
  for (let i = 0; i < 4; i++) d.cap(18 + i * 3, 48, 2 + i * 13, 52, 2, 1, M.black, { t: .6 });                             // cables along the floor
  d.ball(21, 47, 15, 6.5, M.wine).k(8, 47, 34, 48, -1.2);
  const seg = [[20, 41, 11], [18 - s, 35, 9.6], [16 - s, 29, 8.8], [17 - s * .5, 23, 8.4]]; seg.forEach(([x, y, r], i) => { d.ball(x, y, r + w * .4, 5.6, M.flesh, { t: -.5 + i * .12 }).k(x - r * .7, y + 3, x + r * .7, y + 3, -1.5); d.g(Math.round(x + r * .2), y - 2, 3, 3, ['#8f1a5e', '#d62a86', '#ff5fb0', '#d62a86'][(i + q.f) % 4]); });
  for (let i = 0; i < 3; i++) d.cap(12 - s, 40 - i * 7, 5 - s + i, 37 - i * 7, 1.6, .7, M.iron, { t: .5 });
  d.ball(25 + s, 14, 15.5, 12.5, M.flesh).k(12 + s, 10, 20 + s, 3, .8).k(11 + s, 16, 16 + s, 22, -1.2).k(15 + s, 13, 18 + s, 19, -1).ball(14 + s, 8, 2.4, 2, M.wine).ball(17 + s, 20, 2, 1.6, M.wine);
  d.ball(31 + s, 14, 10.5, 9.6, M.wine, { t: -1 }).ball(32 + s, 14, 8.2, 7.6, M.black, { t: -.8 });                          // ring of teeth
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .2, x = 32 + s + Math.cos(a) * 7.8, y = 14 + Math.sin(a) * 7; d.cap(x, y, 32 + s + Math.cos(a) * 4.6, 14 + Math.sin(a) * 4, 1.4, .5, M.bone, { seam: 0, t: .4 }); }
  d.g(31 + s, 12, 3, 3, '#ff2f7e').g(32 + s, 13, 1, 1, '#ffe0ef').g(18 + s, 7, 4, 3, '#2ad4e8').g(19 + s, 7, 1, 1, '#e4ffff').g(23 + s, 4, 2, 2, '#1a8ba0').g(15 + s, 12, 2, 2, '#1a8ba0');
}, { rim: '#1c8a94', still: 1 });

/* ---------- Floor 2: The Kilnworks ---------- */
defSprite('hound', 68, 46, (d, q) => {
  const run = q.run >= 0, a = run ? q.run * TAU : 0, b = q.b >> 1, L = (x, ph, t) => { const s = run ? Math.sin(a + ph) * 6 : 0, u = run ? Math.max(0, Math.cos(a + ph)) * 4 : 0; d.cap(x, 26 + b, x - 3 + s * .5, 34 - u, 4, 2.6, M.iron, { t }).cap(x - 3 + s * .5, 34 - u, x + 1 + s, 42 - u, 2.3, 1.8, M.steel, { t: t - .4 }).box(Math.round(x - 2 + s), Math.round(41 - u), 8, 4, M.gun, { r: 1, b: 2, t }); };
  L(20, 1, -1.1); L(46, 4, -1.1);
  d.cap(9, 20 + b, 3, 12 + b + (q.f & 1), 2, 1.2, M.iron).cap(3, 12 + b + (q.f & 1), 5, 7 + b, 1.2, .8, M.iron).g(4, 4 + b, 3, 3, '#ff8a2e').g(5, 3 + b, 1, 1, '#ffe08a');
  d.ball(16, 21 + b, 10, 9, M.iron).ball(44, 20 + b, 12, 10, M.iron, { t: .2 }).box(14, 13 + b, 34, 15, M.black, { r: 5, b: 4, t: .5, seam: 0 });    // body with a molten core
  for (let i = 0; i < 5; i++) { d.g(17 + i * 6, 17 + b, 3, 8, ['#d8421a', '#ff7a22', '#ffb43c', '#ff7a22'][(i + q.f) % 4]); d.g(18 + i * 6, 19 + b, 1, 4, '#ffe9a0'); }
  for (let i = 0; i < 5; i++) d.poly([13 + i * 7, 14 + b, 18 + i * 7, 7 + b + (i % 2) * 2, 21 + i * 7, 13 + b, 20 + i * 7, 18 + b], M.rust, { b: 2 });    // spine plates
  d.r(15, 27 + b, 32, 2, M.steel, 2).wear(3, .1);
  L(15, 3.6, .2); L(41, .4, .2);
  d.ball(43, 20 + b, 6.5, 6.5, M.rust).rivets(41, 18 + b, 45, 22 + b);
  d.poly([44, 8 + b, 52, 5 + b, 61, 9 + b, 67, 14 + b, 66, 18 + b, 54, 20 + b, 46, 19 + b], M.steel, { b: 4 }).wear(4, .08).poly([47, 9 + b, 46, 0 + b, 53, 6 + b], M.iron, { b: 2 }).poly([52, 7 + b, 53, 0 + b, 58, 8 + b], M.steel, { b: 2 });   // head
  d.poly([50, 20 + b, 65, 19 + b, 63, 25 + b, 52, 26 + b], M.iron, { b: 2, t: .3 }).g(53, 19 + b, 12, 2, '#ff6a1e'); for (let i = 0; i < 5; i++) d.poly([53 + i * 3, 17 + b, 55 + i * 3, 17 + b, 54 + i * 3, 21 + b], M.bone, { b: 1, t: .4, seam: 0 });
  d.r(55, 11 + b, 6, 3, M.black, 0).g(56, 11 + b, 4, 2, '#ffc23a').g(58, 11 + b, 2, 1, '#fff5c4');
}, { rim: '#a6401c' });
defSprite('turret', 68, 54, (d, q) => {
  const o = q.f === 1 ? -2 : q.f === 2 ? -1 : 0, hot = q.f === 1;
  d.cap(26, 29, 40, 51, 2.6, 2, M.iron, { t: -.8 }).cap(25, 29, 10, 51, 2.8, 2, M.steel).cap(26, 30, 27, 52, 2.8, 2.2, M.gun); for (const x of [6, 23, 37]) d.box(x, 49, 9, 4, M.iron, { r: 1, b: 2 });
  d.ball(26, 29, 6, 5, M.brass).cap(18, 41, 34, 41, 1.2, 1.2, M.iron);
  for (let i = 0; i < 8; i++) d.box(4 + i * 2 - (i > 4 ? (i - 4) * 2 : 0), 24 + i * 2, 5, 2, M.brass, { r: 0, b: 1, t: i % 2 ? -.4 : .5 });        // rivet belt
  d.box(7 + o, 7, 36, 21, M.rust, { r: 5, b: 5 }).wear(3, .1).gap(20 + o, 8, 20 + o, 27).gap(8 + o, 19, 42 + o, 19).rivets(11 + o, 10, 39 + o, 10, 11 + o, 25, 39 + o, 25);
  d.r(24 + o, 11, 14, 5, M.black, .6); for (let i = 0; i < 4; i++) d.g(25 + o + i * 3, 12, 2, 3, hot ? '#ffd05a' : ['#7a2412', '#b5401a', '#7a2412', '#54170e'][(i + q.f) % 4]);
  d.poly([9 + o, 21, 17 + o, 21, 13 + o, 26], M.hazard, { b: 1 }).p(13 + o, 23, M.black, 0);
  d.box(41 + o, 10, 11, 14, M.gun, { r: 2, b: 3 }).cap(52 + o, 14, 63 + o, 14, 3, 2.8, M.steel).cap(52 + o, 20, 60 + o, 20, 2, 2, M.iron).box(59 + o, 10, 8, 9, M.gun, { r: 2, b: 2 }); for (let i = 0; i < 3; i++) d.k(53 + o + i * 3, 11, 53 + o + i * 3, 17, -1.8);
  d.g(66 + o, 13, 1, 3, hot ? '#fff0b0' : '#b5401a'); if (hot) d.g(65, 11, 3, 6, '#ffb43c').g(65, 13, 3, 2, '#fff8d8');
  d.box(18 + o, 0, 17, 9, M.iron, { r: 3, b: 3 }).ball(30 + o, 4, 4, 3.8, M.black).g(29 + o, 3, 4, 3, '#e8243a').g(31 + o, 3, 1, 1, '#ffd9d0').l(20 + o, 2, 24 + o, 2, M.steel, 4);
}, { rim: '#a6401c', still: 1 });
defSprite('crane', 92, 74, (d, q) => {
  const b = q.b, run = q.run >= 0, a = run ? q.run * TAU : 0, foot = (x, ph, t) => { const s = run ? Math.sin(a + ph) * 5 : 0, u = run ? Math.max(0, Math.cos(a + ph)) * 4 : 0; d.cap(x, 48 + b, x + s, 62 - u, 5.6, 5, M.gun, { t }).k(x - 4, 55, x + 5 + s, 55, -1.8).box(Math.round(x - 8 + s), Math.round(63 - u), 19, 10, M.brass, { r: 3, b: 3, t: t - .2 }).box(Math.round(x + 3 + s), Math.round(65 - u), 8, 7, M.iron, { r: 1, b: 2, t }).g(Math.round(x + 5 + s), Math.round(67 - u), 4, 3, '#8c1420'); };
  foot(54, 3.14, -.7);
  // far claw
  d.cap(62, 28 + b, 74, 34 + b, 5, 5, M.gun, { t: -.6 }).box(70, 28 + b, 21, 17, M.brass, { r: 4, b: 4, t: -.3 }).wear(6, .08).box(80, 31 + b, 11, 12, M.steel, { r: 2, b: 2 }).r(83, 34 + b, 6, 6, M.black, 0).g(84, 35 + b, 4, 4, '#c41a28').cap(84, 45 + b, 88, 52 + b, 2.4, 1.2, M.steel).cap(76, 45 + b, 75, 53 + b, 2.4, 1.2, M.steel, { t: -.5 });
  d.ball(44, 42 + b, 18, 13, M.steel, { t: -.3 }); for (const x of [32, 40, 49, 57]) d.k(x, 32 + b, x + (x - 44) * .1, 52 + b, -1.8); d.rivets(36, 38 + b, 44, 38 + b, 53, 38 + b).k(28, 46 + b, 60, 46 + b, -1.4);   // ribbed belly
  foot(34, 0, .2);
  d.box(14, 6 + b, 17, 26, M.iron, { r: 3, b: 3 }).r(16, 10 + b, 12, 2, M.black, .4).r(16, 14 + b, 12, 2, M.black, .4).cap(19, 6 + b, 18, 1 + b, 2.6, 2.6, M.rust).cap(26, 6 + b, 26, 3 + b, 2.6, 2.6, M.rust).g(17, 0 + b, 4, 1, '#ff7a22');   // engine stack
  d.poly([25, 12 + b, 58, 10 + b, 66, 17 + b, 65, 34 + b, 28, 36 + b, 23, 28 + b], M.brass, { b: 6, c: .3 }).wear(3, .07).gap(33, 12 + b, 32, 34 + b).k(26, 24 + b, 40, 24 + b, -1.6).rivets(28, 16 + b, 29, 31 + b, 37, 15 + b);
  d.box(41, 13 + b, 24, 19, M.steel, { r: 4, b: 3 }).box(44, 15 + b, 19, 14, M.black, { r: 3, b: 2 }).box(45, 16 + b, 10, 12, M.glass, { r: 3, b: 3, t: -.2, seam: 0 }).box(53, 17 + b, 9, 10, M.gun, { r: 2, b: 2 }).g(55, 19 + b, 5, 6, '#a81423').g(56, 20 + b, 3, 4, q.f === 3 ? '#a81423' : '#ff4a4a').l(46, 18 + b, 50, 17 + b, M.glass, 5);   // cockpit eye
  for (let i = 0; i < 7; i++) d.r(27 + i * 5, 34 + b, 3, 3, i % 2 ? M.hazard : M.black, i % 2 ? 3.6 : .6);
  // near claw
  d.cap(24, 25 + b, 13, 33 + b, 6, 5.4, M.gun).ball(25, 23 + b, 8, 7.6, M.brass).rivets(22, 20 + b, 28, 25 + b).l(19, 33 + b, 24, 38 + b, M.red, 3, 1, { on: 0 });
  d.box(1, 30 + b, 27, 20, M.brass, { r: 5, b: 5 }).wear(8, .08).gap(9, 31 + b, 9, 48 + b).box(14, 34 + b, 14, 15, M.steel, { r: 2, b: 2 }).r(17, 37 + b, 8, 9, M.black, 0).g(18, 38 + b, 6, 7, '#8c1420').g(19, 39 + b, 4, 4, '#ff4a4a').cap(5, 50 + b, 2, 58 + b, 2.8, 1.3, M.steel).cap(14, 50 + b, 13, 60 + b, 2.8, 1.3, M.steel).cap(23, 50 + b, 25, 58 + b, 2.8, 1.3, M.steel);
}, { rim: '#a6401c' });
defSprite('nurse', 60, 58, (d, q) => {
  const b = q.b, r = q.run >= 0 ? Math.floor(q.run * 6) : 0;
  d.box(6, 46, 34, 12, M.black, { r: 5, b: 3, t: .6 }); for (let i = 0; i < 5; i++) d.ball(11 + i * 6, 52, 2.8, 2.8, M.steel).p(11 + i * 6 + [0, 1, 0, -1][(r + i) % 4], 52 + [-1, 0, 1, 0][(r + i) % 4], M.black, 0); for (let i = 0; i < 9; i++) d.k(8 + i * 4 + r % 4, 46, 8 + i * 4 + r % 4, 47, 1.5);
  d.cap(8, 24 + b, 5, 6 + b, 1.2, 1.2, M.steel).cap(5, 6 + b, 11, 5 + b, 1.2, 1.2, M.steel).box(7, 8 + b, 8, 11, M.slime, { r: 2, b: 2 }).g(8, 12 + b, 6, 5, '#5fd63a').g(9, 13 + b, 2, 1, '#e2ffb0').l(11, 19 + b, 14, 28 + b, M.slime, 2, 1, { on: 0 });   // drip bag
  d.poly([9, 23 + b, 37, 23 + b, 41, 47, 37, 45, 31, 48, 24, 45, 16, 48, 5, 46], M.white, { b: 5, c: .5, t: -.6 }).wear(3, .05).k(15, 28 + b, 12, 45, -1.1).k(32, 28 + b, 35, 44, -1.1);
  d.r(19, 28 + b, 5, 14, M.green, 2.6).r(14, 33 + b, 15, 5, M.green, 2.6).r(19, 28 + b, 5, 1, M.green, 4).r(14, 33 + b, 15, 1, M.green, 4).wear(9, .2);
  for (const [x, y, h] of [[31, 32, 8], [33, 35, 6], [27, 41, 4], [11, 38, 5]]) d.r(x, y + b, 1, h, M.wine, 2.4).p(x - 1, y + b, M.wine, 2.4);   // old stains
  d.box(17, 20 + b, 14, 6, M.iron).ball(24, 12 + b, 14, 11.5, M.white, { t: -.5 }).box(11, 11 + b, 28, 11, M.white, { r: 6, b: 4, t: -.6, seam: 0 }).wear(4, .04);
  d.poly([12, 6 + b, 15, 0 + b, 32, 0 + b, 35, 5 + b, 24, 7 + b], M.white, { b: 2, t: .1 }).r(21, 2 + b, 7, 1, M.green, 3.6).r(24, 0 + b, 1, 5, M.green, 3.6);
  d.box(17, 10 + b, 22, 10, M.black, { r: 4, b: 2, t: .3 }).g(21, 12 + b, 4, 5, '#2fbf4e').g(31, 12 + b, 4, 5, '#2fbf4e').g(22, 13 + b, 2, 2, '#e2ffb0').g(32, 13 + b, 2, 2, '#e2ffb0').k(12, 13 + b, 15, 20 + b, -1.4).k(14, 15 + b, 16, 14 + b, -1.4);
  d.cap(36, 28 + b, 43, 31 + b, 3.2, 3, M.steel).ball(36, 27 + b, 4, 4, M.white, { t: -.5 }).box(41, 25 + b, 13, 11, M.steel, { r: 2, b: 2 }).box(43, 27 + b, 9, 7, M.slime, { r: 1, b: 2 }).g(44, 29 + b, 7, 4, '#5fd63a').g(45, 29 + b, 2, 1, '#e2ffb0').box(38, 28 + b, 4, 5, M.iron, { r: 1, b: 1 }).l(54, 30 + b, 59, 30 + b, M.steel, 4.6, 1, { on: 0 }).g(59, 30 + b, 1, 1, '#e2ffb0');
}, { rim: '#4a8f58', still: 0 });

/* ---------- Floor 3: The Count Room ---------- */
defSprite('valet', 58, 66, (d, q) => {
  const b = q.b;
  d.poly([12, 32 + b, 24, 32 + b, 20, 58, 14, 62, 8, 56], M.wine, { t: -.6 });                                          // tails
  leg(d, q, 27, 46, 64, 1, M.black, M.black, 3); leg(d, q, 20, 46, 64, 0, M.black, M.black, 3); d.k(20, 48, 20, 58, .9);
  d.box(12, 28 + b, 22, 20 - b, M.wine, { r: 5, b: 4, c: .5, t: .5 }).poly([20, 29 + b, 32, 29 + b, 30, 45, 23, 45], M.bone, { b: 2, t: -.4 }).k(26, 31 + b, 26, 44, -1).p(27, 34 + b, M.black, 0).p(27, 38 + b, M.black, 0).p(27, 42, M.black, 0).poly([22, 28 + b, 26, 30 + b, 31, 28 + b, 31, 33 + b, 26, 31 + b, 22, 33 + b], M.black, { b: 1, t: .6 });
  d.k(14, 33 + b, 17, 45, -1.1).p(16, 34 + b, M.brass, 5).p(16, 38 + b, M.brass, 5).l(13, 30 + b, 17, 30 + b, M.brass, 4);
  d.cap(13, 33 + b, 10, 42 + b, 3.2, 2.8, M.wine, { t: .4 }).ball(10, 45 + b, 2.8, 2.6, M.white);
  d.box(19, 24 + b, 9, 6, M.iron).ball(24, 13 + b, 12.5, 12, M.bone, { t: .2 }).box(13, 12 + b, 24, 12, M.bone, { r: 7, b: 4, t: .1, seam: 0 });                 // cracked porcelain face
  d.poly([11, 13 + b, 12, 5 + b, 19, 0 + b, 30, 0 + b, 37, 5 + b, 29, 5 + b, 20, 7 + b, 16, 16 + b], M.black, { b: 3, t: 1 }).k(16, 3 + b, 13, 10 + b, 1.4).k(24, 1 + b, 18, 5 + b, 1.4);
  d.r(22, 12 + b, 5, 6, M.black, .3).r(31, 12 + b, 5, 6, M.black, .3).g(23, 13 + b, 3, 4, '#8b2fe0').g(32, 13 + b, 3, 4, '#8b2fe0').g(24, 14 + b, 1, 2, '#f0d4ff').g(33, 14 + b, 1, 2, '#f0d4ff');
  d.k(28, 6 + b, 30, 9 + b, -2.4).k(30, 9 + b, 28, 13 + b, -2.4).k(28, 13 + b, 29, 16 + b, -2.4).k(18, 17 + b, 21, 22 + b, -1.8).g(24, 20 + b, 11, 1, '#e0284f').k(24, 21 + b, 35, 21 + b, -1.4).k(26, 19 + b, 26, 21 + b, -2).k(29, 19 + b, 29, 21 + b, -2).k(32, 19 + b, 32, 21 + b, -2);
  d.cap(33, 32 + b, 40, 35 + b, 3, 2.8, M.wine, { t: .2 }).ball(42, 34 + b, 2.8, 2.6, M.white).poly([34, 28 + b, 57, 28 + b, 54, 32 + b, 37, 32 + b], M.brass, { b: 2 }).k(35, 28 + b, 56, 28 + b, 1.2);   // tray
  for (const [x, n, m] of [[37, 4, M.red], [43, 6, M.teal], [49, 3, M.hazard]]) for (let i = 0; i < n; i++) d.box(x, 25 - i * 3 + b, 6, 3, m, { r: 1, b: 1, t: i === n - 1 ? .8 : 0 }).r(x + 2, 26 - i * 3 + b, 2, 1, M.white, 4.6);
}, { rim: '#7a35b8' });
defSprite('auditor', 54, 68, (d, q) => {
  const b = q.b, s = q.f;
  leg(d, q, 29, 50, 66, 1, M.black, M.black, 3.2); leg(d, q, 20, 50, 66, 0, M.black, M.black, 3.2);
  d.poly([10, 34 + b, 39, 34 + b, 41, 56, 33, 54, 25, 58, 16, 54, 8, 57], M.black, { b: 5, c: .5, t: .9 }).k(15, 38 + b, 13, 54, -.8).k(35, 38 + b, 37, 53, -.9);
  d.poly([21, 34 + b, 31, 34 + b, 27, 48], M.white, { b: 2, t: -.4 }).poly([25, 35 + b, 28, 35 + b, 29, 46, 27, 49, 25, 46], M.wine, { b: 1, t: .5 }).k(14, 34 + b, 22, 47, 1).k(38, 34 + b, 29, 48, 1).p(24, 50, M.brass, 5).p(24, 54, M.brass, 5);
  d.cap(11, 38 + b, 9, 47 + b, 3.4, 3, M.black, { t: .9 }).ball(9, 50 + b, 2.6, 2.6, M.wine);
  d.box(19, 30 + b, 12, 6, M.brass, { r: 1, b: 2 });
  d.box(2, 0 + b, 46, 31, M.brass, { r: 4, b: 3 }).wear(3, .04).box(5, 3 + b, 40, 25, M.black, { r: 2, b: 1 }); for (const [x, y] of [[2, 0], [43, 0], [2, 26], [43, 26]]) d.box(x, y + b, 5, 5, M.brass, { r: 1, b: 2, t: .6 });    // mirror for a head
  d.box(6, 4 + b, 38, 23, M.glass, { r: 1, b: 5, t: .6 }); d.poly([8, 26 + b, 20, 4 + b, 26, 4 + b, 14, 26 + b], M.glass, { b: 1, t: 1.3, seam: 0, on: 1 });
  d.ball(29, 16 + b, 9, 8, M.black, { seam: 0, t: .4 }).g(25, 13 + b, 3, 5, '#7ef0ff').g(32, 13 + b, 3, 5, '#7ef0ff').g(26, 14 + b, 1, 2, '#ffffff').g(33, 14 + b, 1, 2, '#ffffff').k(26, 21 + b, 33, 21 + b, 2);                     // your own silhouette
  for (const [x0, y0, x1, y1] of [[38, 4, 34, 12], [34, 12, 41, 18], [34, 12, 27, 9], [41, 18, 43, 25]]) d.l(x0, y0 + b, x1, y1 + b, M.glass, 5); const sy = 5 + (s * 5) % 20; d.k(7, sy + b, 42, sy + b, 1);
  d.cap(38, 38 + b, 42, 45 + b, 3.2, 2.8, M.black, { t: .8 }).poly([39, 41 + b, 53, 38 + b, 53, 56 + b, 41, 58 + b], M.bone, { b: 1, t: .3 }); for (let i = 0; i < 4; i++) d.k(42, 45 + i * 3 + b, 50 - (i % 2) * 3, 44 + i * 3 + b, -2); d.r(47, 53 + b, 4, 3, M.red, 3); d.ball(41, 48 + b, 2.6, 2.4, M.wine);
}, { rim: '#4a7f9a' });
defSprite('choir', 72, 66, (d, q) => {
  const f = q.f;
  d.poly([12, 28, 60, 28, 66, 46, 70, 64, 60, 62, 50, 65, 40, 62, 30, 65, 20, 62, 10, 65, 2, 63, 6, 46], M.wine, { b: 6, c: .45, t: .4 });
  for (const [x, u] of [[16, 10], [24, 20], [32, 31], [41, 42], [50, 53], [58, 63]]) d.k(x, 34, u, 62, -1.4).k(x + 1, 34, u + 1, 62, .7);
  d.poly([30, 30, 42, 30, 44, 63, 36, 61, 28, 63], M.black, { b: 2, t: .6 }).poly([36, 36, 41, 45, 39, 52, 36, 54, 33, 52, 31, 45], M.brass, { b: 2 }).poly([36, 43, 38, 48, 36, 51, 34, 48], M.black, { b: 1, t: -.5, seam: 0 }).g(35, 47, 2, 3, '#ff7a22'); for (let i = 0; i < 6; i++) d.p(6 + i * 11, 61, M.brass, 4);
  const head = (x, y, i, t) => {
    const o = [0, 1, 2, 1][(f + i) % 4], op = (f + i) % 3; d.mv(x, y + o); d.box(8, 18, 9, 7, M.iron, { t }).poly([0, 14, 2, 5, 9, 0, 17, 0, 23, 5, 25, 14, 21, 22, 12, 25, 4, 22], M.wine, { b: 5, t: t + .2 }).box(5, 5, 18, 17, M.bone, { r: 7, b: 4, t: t + .1 });
    d.r(10, 11, 4, 4, M.black, 0).r(17, 11, 4, 4, M.black, 0).g(11, 12, 2, 2, '#ff7a22').g(18, 12, 2, 2, '#ff7a22').l(11, 15, 10, 20, M.black, 1).l(19, 15, 20, 20, M.black, 1).r(13, 18, 5, 1 + op, M.black, 0); if (op) d.g(14, 18, 3, op, '#ffb43c'); d.k(7, 7, 11, 9, -1.6);
    d.box(9, -5, 7, 7, M.bone, { r: 1, b: 2, t: t - .2 }).k(10, -2, 10, 1, 1).g(11, -10 + (f + i) % 2, 3, 5, '#ff7a22').g(12, -8 + (f + i) % 2, 1, 3, '#fff2b0').g(12, -12 + ((f + i) % 3), 1, 2, '#d8421a'); d.mv(0, 0);
  };
  head(2, 17, 0, -.5); head(45, 16, 2, -.5); head(23, 12, 1, .2);
}, { rim: '#a6401c', still: 1 });
defSprite('golem', 88, 80, (d, q) => {
  const b = q.b, run = q.run >= 0, a = run ? q.run * TAU : 0;
  const bars = (x, y, w, h, t) => { for (let j = 0; j < h; j += 6) for (let i = -((j / 6) % 2) * 6; i < w; i += 12) { const x0 = Math.max(0, i), x1 = Math.min(w, i + 12); if (x1 - x0 > 2) d.box(x + x0, y + j, x1 - x0, 6, M.brass, { r: 1, b: 2, t: t + (hash2(x + i, y * .5 + j) - .5) * .9, seam: 0 }).k(x + x0, y + j + 5, x + x1 - 1, y + j + 5, -1.4).k(x + x1 - 1, y + j, x + x1 - 1, y + j + 5, -1.4); } };
  const foot = (x, ph, t) => { const s = Math.round(run ? Math.sin(a + ph) * 4 : 0), u = Math.round(run ? Math.max(0, Math.cos(a + ph)) * 4 : 0); d.box(x + 2 + s, 56 - u, 14, 12, M.iron, { t: t - .3 }); bars(x + s, 66 - u, 19, 12, t); }; foot(48, 3.1, -.6); foot(20, 0, 0);
  bars(66, 30 + b, 18, 30, -.7); d.box(66, 57 + b, 20, 13, M.iron, { r: 4, b: 4, t: -.2 }).k(72, 58 + b, 72, 69 + b, -1.6).k(79, 58 + b, 79, 69 + b, -1.6);
  bars(14, 26 + b, 60, 33, 0); d.k(14, 26 + b, 73, 26 + b, .6);
  d.ball(44, 42 + b, 15, 15, M.gun).ball(44, 42 + b, 12, 12, M.steel).ball(44, 42 + b, 8, 8, M.iron); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU + q.f * .16; d.cap(44, 42 + b, 44 + Math.cos(t) * 9.5, 42 + b + Math.sin(t) * 9.5, 1.3, 1.3, M.brass); } d.ball(44, 42 + b, 3.4, 3.4, M.black).g(43, 41 + b, 3, 3, '#ff3344');    // vault heart
  bars(1, 28 + b, 19, 30, .2); d.box(0, 55 + b, 21, 15, M.iron, { r: 4, b: 4 }).k(6, 56 + b, 6, 69 + b, -1.6).k(13, 56 + b, 13, 69 + b, -1.6).ball(9, 29 + b, 9, 6, M.gun).ball(76, 30 + b, 9, 6, M.gun, { t: -.4 });
  d.box(29, 3 + b, 33, 24, M.gun, { r: 5, b: 5 }).wear(3, .05).box(33, 9 + b, 28, 9, M.black, { r: 2, b: 2 }).g(37, 11 + b, 7, 5, '#a81423').g(50, 11 + b, 7, 5, '#a81423').g(39, 12 + b, 4, 3, '#ff4a4a').g(52, 12 + b, 4, 3, '#ff4a4a').r(37, 21 + b, 19, 3, M.black, .4); for (let i = 0; i < 6; i++) d.r(38 + i * 3, 21 + b, 2, 3, M.brass, 3.6);
  d.r(33, 5 + b, 24, 2, M.brass, 3).rivets(31, 7 + b, 31, 23 + b).l(18, 27 + b, 28, 20 + b, M.iron, 3, 2, { on: 0 }); for (let i = 0; i < 6; i++) d.ball(22 + i * 3, 58 + b + (i % 2), 2.2, 1.6, M.steel);  // chain
}, { rim: '#7a35b8' });

/* ---------- Elites ---------- */
defSprite('marla', 82, 78, (d, q) => {
  const b = q.b;
  leg(d, q, 38, 56, 76, 1, M.black, M.wine, 3.8); leg(d, q, 28, 56, 76, 0, M.black, M.wine, 3.8, { trim: M.brass });
  d.poly([18, 34 + b, 44, 34 + b, 49, 52, 50, 68, 43, 63, 38, 69, 32, 62, 25, 70, 19, 64, 9, 69, 12, 50], M.rust, { b: 6, c: .5, t: -.7 }).wear(3, .06);   // duster
  for (const [x, u] of [[21, 14], [27, 25], [44, 45]]) d.k(x, 40 + b, u, 65, -1.4).k(x + 1, 40 + b, u + 1, 65, .7);
  d.poly([30, 34 + b, 42, 34 + b, 43, 58, 33, 58], M.black, { b: 2, t: .9 }).r(30, 50, 15, 4, M.wine, 2.4).box(36, 49, 5, 6, M.brass, { r: 1, b: 1 }); for (let i = 0; i < 4; i++) d.r(31 + i * 3, 40 + i * 2 + b, 2, 4, M.brass, 3.8);
  d.box(24, 28 + b, 18, 9, M.wine, { r: 4, b: 3, t: .4 }).k(27, 33 + b, 38, 34 + b, -1.2).poly([24, 31 + b, 12, 34 + b, 9, 42 + b, 16, 41 + b, 25, 37 + b], M.wine, { t: 0 });
  d.dith = .06; d.poly([20, 12 + b, 46, 12 + b, 48, 24 + b, 44, 31 + b, 22, 31 + b, 18, 24 + b], M.red, { b: 3, t: -1.4 }); face(d, 26, 15 + b, { iris: ['#12402e', '#3fa06a', '#c8ffd8'], lip: '#a01f35' });
  d.l(29, 25 + b, 32, 28 + b, flat('#c05a55'), 3).p(31, 25 + b, flat('#c05a55'), 3).p(30, 27 + b, flat('#c05a55'), 3);                                                        // old scar
  d.poly([20, 12 + b, 47, 12 + b, 48, 26 + b, 45, 18 + b, 42, 17 + b, 38, 18 + b, 34, 16 + b, 29, 18 + b, 26, 18 + b, 25, 28 + b, 24, 38 + b, 19, 43 + b, 17, 30 + b], M.red, { b: 3, c: .35, t: -.2 }); lock(d, M.red, 46, 18 + b, 47, 27 + b, 44, 35 + b, 1.8, -.4, 0);
  d.l(21, 18 + b, 20, 34 + b, M.red, 4.4).l(23, 17 + b, 22, 33 + b, M.red, 1).l(31, 16 + b, 29, 18 + b, M.red, 4.4).l(25, 19 + b, 24, 30 + b, M.red, 3.8);
  d.box(36, 18 + b, 12, 8, M.iron, { r: 2, b: 2 }).g(39, 19 + b, 6, 5, '#a81423').g(41, 20 + b, 3, 3, '#ff5a4a').g(42, 21 + b, 1, 1, '#ffe9d8').dith = .22;
  d.poly([4, 14 + b, 14, 10 + b, 34, 8 + b, 54, 10 + b, 61, 14 + b, 52, 16 + b, 32, 14 + b, 14, 17 + b], M.black, { b: 2, t: 1 }).poly([18, 11 + b, 20, 1 + b, 28, 3 + b, 33, 0 + b, 43, 1 + b, 46, 11 + b, 32, 12 + b], M.black, { b: 4, t: 1.1 }).r(18, 8 + b, 28, 3, M.wine, 2.8).r(40, 7 + b, 4, 5, M.brass, 4).k(28, 3 + b, 27, 7 + b, -1.2);
  // the long barrel
  d.cap(20, 40 + b, 34, 49 + b, 4, 3.4, M.rust, { t: -.4 }).l(22, 58 + b, 34, 48 + b, M.rust, 3, 4, { on: 0 }).cap(34, 48 + b, 48, 34 + b, 3.6, 3, M.gun).cap(48, 34 + b, 74, 8 + b, 2.3, 1.8, M.gun).cap(73, 9 + b, 79, 3 + b, 3, 2.8, M.iron).cap(41, 34 + b, 50, 25 + b, 2, 2, M.iron).g(51, 23 + b, 2, 2, '#ff3b46').cap(54, 32 + b, 58, 42 + b, 1.2, 1, M.steel); for (let i = 0; i < 4; i++) d.k(54 + i * 4, 26 - i * 4 + b, 57 + i * 4, 29 - i * 4 + b, -2);
  d.ball(36, 48 + b, 3.4, 3.2, M.black, { t: 1 }).ball(48, 36 + b, 3.2, 3, M.black, { t: 1 });
}, { rim: '#b8324a' });
defSprite('switchman', 66, 86, (d, q) => {
  const b = q.b, g = q.f < 2;
  leg(d, q, 35, 60, 84, 1, M.iron, M.gun, 4.4); leg(d, q, 23, 60, 84, 0, M.iron, M.gun, 4.4, { trim: M.orange });
  d.cap(48, 40 + b, 53, 50 + b, 4, 3.6, M.gun, { t: -.6 });
  d.poly([12, 37 + b, 47, 37 + b, 50, 48, 48, 66, 40, 63, 30, 67, 21, 63, 12, 66, 10, 48], M.orange, { b: 5, c: .45, t: -.3 }).wear(5, .08).gap(30, 39 + b, 30, 63);   // hi-vis coat
  for (const y of [45, 56]) d.r(10, y + b, 41, 4, M.crt, 4.2).r(10, y + 1 + b, 41, 1, M.white, 5); d.k(16, 40 + b, 14, 62, -1).k(43, 40 + b, 45, 60, -1).r(34, 50 + b, 8, 5, M.black, 1.4).g(36, 52 + b, 4, 1, '#ffb23e');
  d.cap(12, 42 + b, 7, 53 + b, 5, 4.2, M.orange, { t: -.5 }).r(4, 48 + b, 9, 2, M.white, 4).cap(7, 54 + b, 8, 61 + b, 3.6, 3, M.gun).ball(8, 63 + b, 3.4, 3.2, M.iron);
  d.cap(30, 38 + b, 30, 31 + b, 4, 4, M.iron); d.box(15, 0 + b, 30, 34, M.black, { r: 5, b: 4, t: 1 }).wear(3, .05).gap(16, 17 + b, 44, 17 + b).rivets(18, 3 + b, 41, 3 + b, 18, 30 + b, 41, 30 + b);   // signal head
  const lamp = (y, on, c, c2, m) => { d.box(19, y - 8 + b, 23, 4, M.iron, { r: 2, b: 2 }).ball(30, y + b, 7, 6.6, M.black, { t: -.4 }).ball(30, y + b, 5.4, 5.2, m, { t: -1.6 }); if (on) d.g(26, y - 3 + b, 9, 7, c).g(27, y - 4 + b, 7, 9, c).g(28, y - 3 + b, 4, 4, c2); }; lamp(9, !g, '#e8203a', '#ffd9d0', M.red); lamp(25, g, '#2fbf4e', '#eaffd0', M.green);
  d.cap(54, 70 + b, 56, 8 + b, 1.6, 1.6, M.steel).ball(54, 51 + b, 3.4, 3.2, M.iron).box(45, 1 + b, 20, 14, M.red, { r: 1, b: 2 }).wear(6, .1).r(48, 6 + b, 14, 4, M.white, 4.4).k(48, 9 + b, 61, 9 + b, -1);     // stop sign
}, { rim: '#a6401c' });
defSprite('under', 50, 58, (d, q) => {
  const b = q.b, j = q.f === 2 ? 2 : 0;
  leg(d, q, 27, 42, 56, 1, M.black, M.black, 3.6); leg(d, q, 19, 42, 56, 0, M.black, M.black, 3.6);
  d.poly([10, 27 + b, 36, 27 + b, 38, 46, 30, 43, 24, 48, 17, 43, 8, 47], M.black, { b: 5, c: .5, t: .3 }).cap(12, 32 + b, 10, 41 + b, 3, 2.6, M.black, { t: .3 }).cap(34, 33 + b, 40, 38 + b, 3, 2.6, M.black, { t: .3 });
  d.ball(23, 14 + b, 17, 13.8, M.black, { t: .3 }).box(7, 13 + b, 32, 14, M.black, { r: 7, b: 5, t: .3, seam: 0 }).k(12, 5 + b, 8, 18 + b, .9);
  d.g(23, 12 + b, 5, 8, '#e8f4ff').g(32, 12 + b, 5, 8, '#e8f4ff').r(25, 14 + b, 2, 5, '#0a0912', 3, { glow: 1 }).r(34, 14 + b, 2, 5, '#0a0912', 3, { glow: 1 }); d.g(22, 23 + b, 15, 1, '#e0284f').g(21, 22 + b, 1, 1, '#e0284f').g(37, 22 + b, 1, 1, '#e0284f'); for (let i = 0; i < 5; i++) d.g(24 + i * 3, 24 + b, 1, 1 + (i + q.f) % 2, '#8c1430');
  for (const [y, w] of [[8, 22], [20, 14], [34, 24], [40, 10]]) d.k(8 + j * 3, y + j, 8 + j * 3 + w, y + j, 1.6);                                       // scan tearing
  for (let i = 0; i < 9; i++) d.g(Math.round(6 + hash2(i, q.f) * 34), Math.round(28 + hash2(i, q.f + 9) * 18), 2, 1, i % 3 ? '#54607a' : '#c81f42');
  d.box(38, 33 + b, 11, 11, M.white, { r: 1, b: 2 }).p(41, 36 + b, M.black, 0).p(45, 40 + b, M.black, 0).p(43, 38 + b, M.black, 0);
}, { rim: '#dfe8f5', ink: '#4c566e' });

/* ---------- Bosses ---------- */
defSprite('ampere', 136, 124, (d, q) => {
  const b = q.b, k = q.f, z = [0, 1, 1, 0][k];
  const limb = (x0, y0, x1, y1, x2, t) => { d.cap(x0, y0 + b, x1, y1 + z, 4, 3, M.iron, { t }).cap(x1, y1 + z, x2, 119, 3, 1.2, M.steel, { t }).ball(x1, y1 + z, 4.4, 4.2, M.brass, { t }).g(x1 - 1, y1 + z - 1, 2, 2, (k + x1) % 3 ? '#2ad4e8' : '#e4ffff').k((x1 + x2) / 2, (y1 + 119) / 2, (x1 + x2) / 2 + 3, (y1 + 119) / 2, -1.6); };
  limb(56, 78, 34, 70, 20, -1.2); limb(76, 78, 98, 70, 112, -1.2); limb(54, 82, 20, 86, 6, 0); limb(80, 82, 114, 86, 128, 0); limb(60, 84, 44, 92, 38, .3); limb(74, 84, 90, 92, 96, .3);
  d.poly([44, 60 + b, 88, 60 + b, 96, 84 + b, 88, 98 + b, 66, 104 + b, 44, 98 + b, 37, 84 + b], M.black, { b: 8, c: .6, t: 1 });                                // generator skirt
  for (let i = 0; i < 6; i++) d.k(46 + i * 8, 66 + b, 41 + i * 10, 97 + b, -1.3).k(47 + i * 8, 66 + b, 42 + i * 10, 97 + b, .6); d.poly([38, 82 + b, 95, 82 + b, 94, 87 + b, 40, 87 + b], M.brass, { b: 2 }); for (let i = 0; i < 6; i++) d.ball(46 + i * 9, 92 + b, 3, 3, M.glass).g(45 + i * 9, 91 + b, 2, 2, (i + k) % 3 ? '#1fa7b8' : '#e4ffff');
  d.poly([48, 48 + b, 84, 48 + b, 88, 70 + b, 80, 80 + b, 52, 80 + b, 44, 70 + b], M.teal, { b: 6, c: .5, t: -.1 }).gap(66, 50 + b, 66, 80 + b).k(54, 54 + b, 50, 76 + b, -1.2).k(78, 54 + b, 82, 76 + b, -1.2);
  d.poly([56, 47 + b, 76, 47 + b, 70, 64 + b, 62, 64 + b], M.bone, { b: 2, t: -.5 }).ball(66, 56 + b, 4.6, 4.6, M.brass).g(64, 54 + b, 4, 4, '#2ad4e8').g(65, 55 + b, 2, 2, '#ffffff').r(50, 71 + b, 33, 3, M.brass, 3.4);
  d.cap(48, 54 + b, 34, 66 + b, 5, 4, M.teal, { t: -.4 }).cap(34, 66 + b, 42, 76 + b, 4, 3, M.iron).ball(44, 78 + b, 3.6, 3.4, SKIN.pale, { t: .9 });
  // face
  d.box(58, 40 + b, 17, 10, M.iron).ball(48, 24 + b, 9, 9, M.white, { t: -.8 }).k(44, 20 + b, 52, 28 + b, -1.2).cap(36, 18 + b, 56, 28 + b, 1.1, 1.1, M.brass);
  d.dith = .06; d.ball(66, 28 + b, 20, 17, M.white, { t: -1 }); d.poly([51, 24 + b, 56, 18 + b, 80, 18 + b, 84, 25 + b, 84, 36 + b, 78, 44 + b, 70, 47 + b, 61, 45 + b, 53, 38 + b], SKIN.pale, { b: 2, t: 1.35, c: .05 });
  d.r(54, 20 + b, 29, 6, SKIN.pale, 2.45).r(56, 26 + b, 26, 1, SKIN.pale, 3.4);
  { const o = { iris: ['#0b5566', '#2fc4d6', '#d8ffff'], white: '#f6fbff', under: '#b07a78' }; stamp(d, EYE_L, 56, 26 + b, o); stamp(d, EYE_R, 74, 26 + b, o); }
  d.g(60, 30 + b, 2, 2, '#8ff4ff').g(77, 30 + b, 2, 2, '#8ff4ff').p(71, 37 + b, SKIN.pale, 2.4).p(72, 37 + b, SKIN.pale, 2.4).r(67, 41 + b, 9, 1, flat('#a81f3c'), 3).r(68, 42 + b, 7, 1, flat('#d9425c'), 3).r(70, 43 + b, 3, 1, SKIN.pale, 3.4).r(66, 40 + b, 1, 1, flat('#a81f3c'), 3).r(76, 40 + b, 1, 1, flat('#a81f3c'), 3);
  d.r(56, 37 + b, 4, 1, flat('#f2b3a2'), 3).r(79, 37 + b, 3, 1, flat('#f2b3a2'), 3).l(57, 40 + b, 60, 42 + b, SKIN.pale, 3).p(79, 42 + b, SKIN.pale, 3);
  d.poly([45, 34 + b, 47, 18 + b, 58, 10 + b, 76, 10 + b, 87, 19 + b, 87, 34 + b, 83, 25 + b, 79, 21 + b, 75, 26 + b, 70, 20 + b, 64, 27 + b, 60, 22 + b, 55, 30 + b, 53, 44 + b, 48, 42 + b], M.white, { b: 3, c: .3, t: .2 });
  for (const [x0, y0, x1, y1, t] of [[56, 14, 50, 28, 2], [66, 12, 60, 21, 2], [74, 12, 75, 22, 2], [81, 17, 84, 25, 2], [52, 18, 49, 28, 5], [62, 13, 57, 20, 5], [71, 13, 69, 18, 5], [51, 30, 50, 40, 4.6]]) d.l(x0, y0 + b, x1, y1 + b, M.white, t);
  d.l(48, 20 + b, 86, 18 + b, M.black, 2, 2).ball(62, 17 + b, 6, 5.4, M.brass).ball(62, 17 + b, 4.4, 3.8, M.glass).g(60, 15 + b, 4, 4, '#2ad4e8').g(60, 15 + b, 2, 2, '#eaffff').ball(77, 17 + b, 5.4, 5.4, M.brass).ball(77, 17 + b, 3.8, 3.8, M.glass).g(75, 15 + b, 4, 4, '#2ad4e8').g(75, 15 + b, 2, 2, '#eaffff');                  // goggles pushed up
  d.ball(51, 43 + b, 2, 3, M.brass).g(51, 43 + b, 1, 2, '#2ad4e8').dith = .22;
  // storm parasol
  d.cap(86, 56 + b, 98, 60 + b, 4.6, 4, M.teal, { t: -.2 }).cap(98, 82 + b, 96, 8 + b, 1.6, 1.6, M.brass).ball(98, 60 + b, 4.6, 4.2, SKIN.pale, { t: .9 }).k(95, 60 + b, 100, 60 + b, -1.2).k(95, 62 + b, 100, 62 + b, -1.2);
  d.poly([20, 24 + b, 30, 13 + b, 48, 5 + b, 70, 1 + b, 94, 4 + b, 112, 12 + b, 124, 24 + b, 112, 21 + b, 102, 25 + b, 90, 20 + b, 78, 24 + b, 66, 19 + b, 54, 24 + b, 42, 20 + b, 31, 25 + b], M.mag, { b: 5, c: .4, t: -.3 });
  for (const [x, u] of [[62, 31], [66, 54], [72, 78], [78, 102], [70, 42], [74, 90]]) d.k(x, 2 + b, u, 22 + b, -1.7); d.poly([42, 8 + b, 60, 2 + b, 50, 14 + b, 36, 18 + b], M.mag, { b: 2, t: .6, seam: 0, on: 1 }).ball(72, 1 + b, 3, 2, M.brass);
  for (const [x, y, i] of [[21, 26, 0], [36, 24, 1], [90, 23, 3], [112, 24, 4], [123, 26, 5]]) { d.cap(x, y - 2 + b, x, y + 4 + b, 1, 1, M.brass).g(x - 1, y + 4 + b, 3, 4, (i + k) % 3 ? '#1fa7b8' : '#eaffff'); }
  let lx = 21, ly = 34 + b; for (let i = 0; i < 6; i++) { const nx = 21 + (hash2(i, k) - .5) * 12 + i * .6, ny = ly + 5; const n = 5; for (let j = 0; j < n; j++) d.g(Math.round(lx + (nx - lx) * j / n), Math.round(ly + j), 1, 1, i % 2 ? '#7ef0ff' : '#e4ffff'); lx = nx; ly = ny; }     // stray arc
}, { rim: '#1c8a94', still: 1 });
defSprite('kiln', 150, 130, (d, q) => {
  const b = q.b, fl = q.f;
  for (const [x, t] of [[88, -.8], [44, .1]]) { d.box(x, 92, 20, 24, M.gun, { r: 4, b: 5, t }).k(x + 1, 100, x + 18, 100, -1.8).k(x + 1, 107, x + 18, 107, -1.8).box(x - 6, 113, 34, 16, M.iron, { r: 4, b: 4, t: t + .3 }).r(x - 5, 121, 32, 2, M.black, .6).rivets(x - 2, 116, x + 22, 116); for (let i = 0; i < 4; i++) d.r(x - 4 + i * 8, 125, 4, 2, i % 2 ? M.hazard : M.hazard, 3); }
  // stacks
  for (const [x, y] of [[46, 2], [94, 6], [70, 8]]) { d.cap(x, y + 4 + b, x, 32 + b, 7, 8, M.rust, { t: -.3 }).k(x - 6, y + 14 + b, x + 6, y + 14 + b, -1.6).box(x - 9, y + b, 19, 6, M.iron, { r: 2, b: 2 }).g(x - 6, y + b, 12, 2, (fl + x) % 2 ? '#ff7a22' : '#d8421a').g(x - 3, y + b, 6, 1, '#ffd05a'); }
  // right arm, hammer
  d.cap(112, 58 + b, 132, 50 + b, 8, 7, M.gun, { t: -.4 }).ball(113, 58 + b, 11, 10, M.rust, { t: -.2 }).cap(133, 52 + b, 134, 26 + b, 4, 4, M.steel).box(118, 8 + b, 31, 22, M.iron, { r: 4, b: 4 }).wear(5, .08).box(116, 11 + b, 7, 16, M.steel, { r: 2, b: 2 }).box(143, 11 + b, 7, 16, M.steel, { r: 2, b: 2 }).g(127, 16 + b, 13, 5, '#d8421a').g(129, 17 + b, 9, 3, '#ffb43c').box(127, 48 + b, 14, 12, M.gun, { r: 3, b: 3 });
  // boiler
  d.poly([30, 34 + b, 44, 24 + b, 100, 24 + b, 114, 34 + b, 120, 60 + b, 116, 88 + b, 102, 102 + b, 42, 102 + b, 28, 88 + b, 24, 60 + b], M.rust, { b: 12, c: .4, t: .1 }).wear(3, .09);
  for (const y of [38, 92]) d.poly([28, y + b, 116, y + b, 116, y + 6 + b, 28, y + 6 + b], M.iron, { b: 2, t: .3, on: 1 }); for (let i = 0; i < 11; i++) d.rivets(32 + i * 8, 40 + b, 32 + i * 8, 94 + b); d.gap(36, 46 + b, 34, 90 + b).gap(108, 46 + b, 110, 90 + b);
  // furnace mouth
  d.poly([44, 62 + b, 52, 54 + b, 92, 54 + b, 100, 62 + b, 98, 84 + b, 90, 92 + b, 54, 92 + b, 46, 84 + b], M.iron, { b: 4, t: .6 }).poly([48, 63 + b, 54, 58 + b, 90, 58 + b, 96, 63 + b, 94, 83 + b, 88, 88 + b, 56, 88 + b, 50, 83 + b], M.black, { b: 3, t: -.6 });
  for (let i = 0; i < 21; i++) { const h = 7 + ((i * 7 + fl * 5) % 13) + (i > 5 && i < 15 ? 6 : 0), x = 52 + i * 2; d.g(x, 86 - h + b, 2, h, '#b32a14').g(x, 87 - Math.floor(h * .75) + b, 2, Math.floor(h * .75) - 1, '#ff6a1e').g(x, 87 - Math.floor(h * .42) + b, 2, Math.floor(h * .42), '#ffc23a'); if (h > 17) d.g(x, 86 - Math.floor(h * .2) + b, 2, Math.floor(h * .2), '#fff5c4'); }
  for (let i = 0; i < 6; i++) d.poly([53 + i * 7, 57 + b, 58 + i * 7, 57 + b, 55.5 + i * 7, 66 + b], M.steel, { b: 1 }).poly([53 + i * 7, 89 + b, 58 + i * 7, 89 + b, 55.5 + i * 7, 80 + b], M.steel, { b: 1, t: -.5 });     // teeth
  // brow and eyes
  d.poly([46, 42 + b, 70, 48 + b, 70, 54 + b, 48, 53 + b], M.black, { b: 2, t: -.3 }).poly([74, 48 + b, 98, 42 + b, 96, 53 + b, 74, 54 + b], M.black, { b: 2, t: -.3 }).g(52, 46 + b, 13, 5, '#ff8a2e').g(79, 46 + b, 13, 5, '#ff8a2e').g(57, 46 + b, 5, 5, '#fff2b0').g(83, 46 + b, 5, 5, '#fff2b0');
  d.poly([42, 36 + b, 72, 45 + b, 72, 49 + b, 42, 43 + b], M.gun, { b: 2 }).poly([102, 36 + b, 72, 45 + b, 72, 49 + b, 102, 43 + b], M.gun, { b: 2 }).ball(72, 34 + b, 6, 5, M.brass).cap(72, 34 + b, 75 + fl % 2, 31 + b, .8, .8, M.black);
  // left arms, claw and ladle
  d.cap(32, 50 + b, 16, 38 + b, 7, 6, M.gun).cap(16, 38 + b, 12, 28 + b, 6, 5, M.iron).box(1, 12 + b, 24, 18, M.hazard, { r: 4, b: 4 }).wear(6, .1).cap(5, 13 + b, 2, 3 + b, 2.6, 1.3, M.steel).cap(13, 12 + b, 13, 1 + b, 2.6, 1.3, M.steel).cap(21, 13 + b, 24, 3 + b, 2.6, 1.3, M.steel).g(9, 18 + b, 8, 5, '#a81423').g(11, 19 + b, 4, 3, '#ff4a4a').ball(33, 50 + b, 10, 9.4, M.rust).rivets(29, 47 + b, 37, 47 + b, 29, 54 + b, 37, 54 + b);
  d.cap(32, 76 + b, 14, 84 + b, 6, 5.4, M.gun, { t: .2 }).ball(33, 76 + b, 8, 7.6, M.rust).cap(14, 84 + b, 12, 92 + b, 5, 4.4, M.iron).poly([0, 92 + b, 26, 92 + b, 23, 108 + b, 17, 112 + b, 8, 112 + b, 3, 107 + b], M.iron, { b: 4, t: .4 }).g(3, 92 + b, 20, 3, '#ff7a22').g(6, 92 + b, 13, 2, '#ffd05a').g(20, 95 + b, 2, 5 + fl * 2, '#ff7a22').g(20, 97 + b, 1, 3 + fl * 2, '#ffd05a');
}, { rim: '#c04a1a', still: 1 });
defSprite('house', 168, 142, (d, q) => {
  const b = q.b, a = q.f, X = 84, Y = 56;
  for (const [x0, x1, y1] of [[30, 6, 118], [44, 28, 130], [124, 142, 130], [138, 162, 118]]) d.cap(x0, 84, x1, y1, 2.4, 1.6, M.black, { t: .8 });                             // cables
  d.ball(X, Y, 56, 56, M.brass, { t: -.6 }).ball(X, Y, 52, 52, M.iron, { t: -.4 });
  for (let y = 4; y < 109; y++) for (let x = 30; x < 138; x++) { const u = x - X, v = y - Y, r = Math.hypot(u, v); if (r < 34 || r > 50) continue; const n = Math.floor(((Math.atan2(v, u) / TAU + 1) * 24 + a * .5) % 24), w = ((Math.atan2(v, u) / TAU + 1) * 24 + a * .5) % 1; const m = n === 0 ? M.green : n % 2 ? M.red : M.black, sh = 2.4 - v / 50 * 1.3 + (n % 2 ? 0 : .6); d.r(x, y, 1, 1, w < .07 ? M.brass : m, w < .07 ? 3.4 : r > 47 ? sh - 1.2 : r < 36 ? sh - 1 : sh); }
  for (let i = 0; i < 24; i++) { const t = (i + a * .5) / 24 * TAU; if (i % 2 === 0) d.g(Math.round(X + Math.cos(t) * 53), Math.round(Y + Math.sin(t) * 53), 2, 2, (i / 2 + a) % 3 ? '#a8751f' : '#ffe9a0'); }
  d.ball(X, Y, 33, 33, M.brass, { t: -.4 }).ball(X, Y, 30.5, 30.5, M.black, { t: -.5 }); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU + a * .06; d.k(X + Math.cos(t) * 20, Y + Math.sin(t) * 20, X + Math.cos(t) * 30, Y + Math.sin(t) * 30, 1.1); }
  // shoulders and suit
  d.poly([46, 90, 62, 82, 106, 82, 122, 90, 130, 112, 128, 141, 40, 141, 38, 112], M.black, { b: 10, c: .5, t: .9 }); for (const [x, u] of [[54, 46], [62, 56], [106, 112], [114, 122]]) d.k(x, 92, u, 140, -.9); d.poly([66, 83, 102, 83, 92, 141, 76, 141], M.bone, { b: 3, t: -.6 }).poly([62, 82, 72, 84, 80, 118, 70, 130, 58, 98], M.black, { b: 3, t: 1.3 }).poly([106, 82, 96, 84, 88, 118, 98, 130, 110, 98], M.black, { b: 3, t: 1 });
  d.poly([80, 90, 88, 90, 91, 122, 84, 130, 77, 122], M.wine, { b: 2, t: .6 }).box(78, 86, 12, 8, M.wine, { r: 2, b: 2, t: .9 }).ball(84, 104, 3, 3, M.brass).g(83, 103, 2, 2, '#ff3344').ball(58, 108, 4.6, 4.6, M.brass).r(56, 107, 5, 2, M.black, .6).r(57, 105, 2, 6, M.black, .6);
  // the mask
  d.mv(0, b); d.poly([58, 48, 60, 32, 70, 23, 84, 20, 98, 23, 108, 32, 110, 48, 106, 68, 97, 80, 84, 85, 71, 80, 62, 68], M.bone, { b: 13, c: .35, t: .15 });
  for (const e of [73, 95]) { d.poly([e - 9, 47, e - 4, 42, e + 5, 42, e + 9, 47, e + 6, 54, e - 5, 54], M.black, { b: 2, t: -.6 }); if (a === 3) d.g(e - 6, 48, 12, 1, '#a81423'); else d.g(e - 4, 44, 8, 8, '#a81423').g(e - 3, 45, 6, 6, '#ff3344').g(e - 1, 46, 3, 3, '#ffe1d2'); }
  d.k(64, 40, 80, 37, -1.8, 2).k(104, 40, 88, 37, -1.8, 2).k(84, 50, 82, 62, -.9).k(82, 62, 87, 63, -1.3).poly([68, 68, 84, 71, 101, 67, 96, 76, 84, 79, 73, 76], M.black, { b: 1, t: -.5 }); for (let i = 0; i < 9; i++) d.r(71 + i * 3.1, 69 + [1, 2, 2, 3, 3, 3, 2, 2, 1][i], 2, 5, M.brass, 3.6 + (i % 2) * .5);
  for (const [x0, y0, x1, y1] of [[98, 24, 94, 32], [94, 32, 100, 38], [94, 32, 89, 35], [62, 60, 67, 63], [67, 63, 66, 70], [104, 58, 100, 64]]) d.k(x0, y0, x1, y1, -2.6); d.r(73, 57, 1, 9, M.red, 2.6).r(72, 60, 1, 4, M.red, 2.2).r(95, 57, 1, 7, M.red, 2.6);
  d.mv(0, 0); d.poly([56, 25 + b, 60, 22 + b, 108, 22 + b, 112, 25 + b, 108, 29 + b, 60, 29 + b], M.black, { b: 2, t: 1 }).poly([66, 23 + b, 68, 3 + b, 100, 3 + b, 102, 23 + b], M.black, { b: 4, t: 1.1 }).poly([66, 17 + b, 102, 17 + b, 102, 23 + b, 66, 23 + b], M.wine, { b: 2, t: .6 }).ball(84, 20 + b, 4, 4, M.brass).g(83, 19 + b, 2, 2, '#ff3344');   // hat
  // gloves
  const glove = (x, y, s) => { const m = M.bone; d.cap(x, y + 14, x - s * 4, y + 26, 6, 7, M.black, { t: 1 }).box(x - 8, y + 9, 16, 6, M.brass, { r: 2, b: 2 }); d.box(x - 10, y - 6, 20, 17, m, { r: 6, b: 5, t: .2 }); for (let i = 0; i < 4; i++) d.cap(x - 7.5 + i * 5, y - 4, x - 9 + i * 6 + s * 2, y - 13 - (i === 1 || i === 2 ? 3 : 0), 2.4, 2, m, { t: .1 }); d.cap(x + s * 9, y + 2, x + s * 15, y - 4, 2.6, 2.2, m).k(x - 4, y - 2, x - 4, y + 6, -1).k(x + 1, y - 2, x + 1, y + 6, -1); };
  const die = (x, y) => { d.poly([x, y + 5, x + 8, y, x + 16, y + 5, x + 16, y + 14, x + 8, y + 19, x, y + 14], M.red, { b: 1 }).poly([x, y + 5, x + 8, y, x + 16, y + 5, x + 8, y + 10], M.red, { b: 1, t: 1.2, seam: 0 }).poly([x, y + 6, x + 8, y + 10, x + 8, y + 19, x, y + 14], M.red, { b: 1, t: -.8, seam: 0 }).g(x + 7, y + 4, 3, 2, '#ffe9d8').g(x + 2, y + 9, 2, 2, '#ffe9d8').g(x + 4, y + 13, 2, 2, '#ffe9d8').g(x + 11, y + 11, 2, 2, '#ffe9d8'); };
  glove(24, 94 + (a % 2) * 2, 1); glove(144, 92 - (a % 2) * 2, -1); die(12, 58 - (a % 2) * 3); die(138, 56 + (a % 2) * 3);
}, { rim: '#8d2f52', still: 1, ao: .5 });

/* ---------- People and props ---------- */
defSprite('mags', 58, 68, (d, q) => {
  const b = q.b;
  d.poly([8, 34 + b, 20, 28 + b, 38, 28 + b, 49, 34 + b, 54, 52, 52, 67, 5, 67, 4, 52], M.purple, { b: 6, c: .5, t: .1 }); for (const [x, u] of [[17, 11], [26, 24], [42, 46]]) d.k(x, 38 + b, u, 66, -1.2).k(x + 1, 38 + b, u + 1, 66, .6);
  d.box(17, 38 + b, 25, 28, M.olive, { r: 3, b: 3, t: -.5 }).k(17, 48, 41, 48, -1.4).r(20, 51, 8, 7, M.black, 1.4).r(31, 51, 8, 7, M.black, 1.4).cap(23, 53, 24, 47, 1, 1, M.steel).cap(35, 53, 34, 48, 1, 1, M.brass).g(33, 54, 2, 1, '#2ad4e8');
  d.cap(10, 40 + b, 8, 54, 5, 4.4, M.purple).ball(9, 57, 3.4, 3.2, SKIN.tan, { t: .6 }).cap(47, 40 + b, 50, 52, 5, 4.4, M.gun).box(46, 53, 9, 8, M.steel, { r: 2, b: 2 }).g(49, 56, 3, 2, q.f % 2 ? '#2ad4e8' : '#14606e');
  d.dith = .06; d.poly([13, 20 + b, 16, 8 + b, 44, 8 + b, 48, 22 + b, 46, 33 + b, 40, 38 + b, 37, 33 + b, 21, 33 + b, 17, 40 + b, 12, 34 + b], M.green, { b: 4, t: -.9 }); face(d, 21, 15 + b, { skin: SKIN.tan, iris: ['#14403a', '#2f9b7a', '#b5ffd8'], blush: '#d9825e', lip: '#7a2f34', under: '#8a4c34' });
  d.poly([13, 30 + b, 14, 15 + b, 20, 9 + b, 40, 9 + b, 46, 15 + b, 46, 27 + b, 42, 17 + b, 39, 13 + b, 36, 18 + b, 32, 14 + b, 28, 19 + b, 25, 14 + b, 21, 20 + b, 20, 32 + b, 16, 37 + b], M.green, { b: 3, c: .35, t: .1 }); lock(d, M.green, 43, 18 + b, 44, 28 + b, 41, 37 + b, 2, 0, 0);
  for (const [x0, y0, x1, y1, t] of [[17, 17, 16, 27, 4.2], [24, 12, 21, 16, 4.2], [31, 12, 30, 15, 4.2], [44, 18, 44, 25, 4.2], [19, 16, 18, 31, 1], [28, 11, 27, 16, 1], [37, 11, 38, 14, 1]]) d.l(x0, y0 + b, x1, y1 + b, M.green, t);
  d.cap(35, 27 + b, 41, 26 + b, .8, .8, M.bone).g(42, 25 + b, 1, 2, '#ff7a22').dith = .22;
  d.poly([15, 9 + b, 19, 2 + b, 40, 2 + b, 45, 9 + b, 44, 13 + b, 16, 13 + b], M.gun, { b: 3 }).wear(3, .08).ball(25, 8 + b, 5, 4.6, M.brass).ball(25, 8 + b, 3.4, 3, M.glass).g(24, 7 + b, 2, 2, '#2ad4e8').ball(37, 8 + b, 5, 4.6, M.brass).ball(37, 8 + b, 3.4, 3, M.glass).g(36, 7 + b, 2, 2, '#2ad4e8').l(17, 4 + b, 11, -2 + b + (q.f % 2) * 2, M.steel, 3, 1, { on: 0 });
}, { rim: '#1c8a94' });
defSprite('chest', 38, 32, d => { d.box(0, 9, 38, 22, M.gun, { r: 3, b: 4 }).wear(3, .1).box(0, 3, 38, 14, M.gun, { r: 5, b: 5, t: .3 }).wear(4, .08).k(1, 16, 36, 16, -2.4).box(4, 2, 5, 29, M.rust, { r: 1, b: 2 }).box(29, 2, 5, 29, M.rust, { r: 1, b: 2 }).rivets(6, 6, 6, 26, 31, 6, 31, 26).box(14, 12, 10, 11, M.brass, { r: 2, b: 2 }).g(17, 15, 4, 4, '#ff7a22').g(18, 16, 2, 2, '#ffe9a0'); }, { rim: '#38707a' });
defSprite('chestopen', 38, 36, d => { d.box(0, 1, 38, 13, M.gun, { r: 4, b: 4, t: -.8 }).box(4, 0, 5, 14, M.rust, { r: 1, b: 2, t: -.6 }).box(29, 0, 5, 14, M.rust, { r: 1, b: 2, t: -.6 }).r(2, 11, 34, 8, M.black, 0, { on: 0 }).box(0, 17, 38, 18, M.gun, { r: 3, b: 4 }).wear(3, .1).box(4, 17, 5, 18, M.rust, { r: 1, b: 2 }).box(29, 17, 5, 18, M.rust, { r: 1, b: 2 }).rivets(6, 30, 31, 30); }, { rim: '#38707a' });
defSprite('goldchest', 42, 38, (d, q) => { d.box(0, 6, 42, 31, M.iron, { r: 4, b: 4, t: .4 }).wear(3, .07).gap(1, 19, 40, 19).box(4, 5, 6, 32, M.gun, { r: 1, b: 2 }).box(32, 5, 6, 32, M.gun, { r: 1, b: 2 }); for (const x of [6, 34]) for (let i = 0; i < 4; i++) d.g(x, 9 + i * 7, 2, 4, (i + q.f) % 4 ? '#14606e' : '#7ef0ff'); d.ball(21, 20, 8, 8, M.brass).ball(21, 20, 5.6, 5.6, M.black).g(18, 17, 6, 6, '#1fa7b8').g(20, 18, 3, 3, '#e4ffff').box(15, 1, 12, 5, M.gun, { r: 1, b: 2 }).g(17, 2, 8, 2, q.f % 2 ? '#7ef0ff' : '#1fa7b8'); }, { rim: '#1c8a94' });
defSprite('crate', 34, 36, d => { d.box(0, 0, 34, 14, M.crt, { r: 1, b: 2, t: .3 }).wear(6, .08).box(0, 12, 34, 24, M.crt, { r: 1, b: 3, t: -.5 }).wear(3, .12).gap(11, 13, 11, 35).gap(22, 13, 22, 35).poly([0, 12, 34, 12, 34, 16, 0, 16], M.rust, { b: 1 }).poly([0, 31, 34, 31, 34, 35, 0, 35], M.rust, { b: 1, t: -.4 }).rivets(3, 13, 30, 13, 3, 32, 30, 32).r(7, 20, 12, 7, M.black, 1.2).r(8, 21, 4, 1, M.hazard, 3.4).r(8, 23, 9, 1, M.hazard, 2.6).r(8, 25, 6, 1, M.hazard, 2.6).k(4, 4, 28, 10, -1).k(4, 10, 20, 3, -.8); }, { rim: '#4c4a56' });
defSprite('barrel', 30, 38, (d, q) => { d.box(0, 3, 30, 35, M.red, { r: 5, b: 3, c: .85, t: -.7 }).wear(3, .14, M.rust).poly([0, 12, 30, 12, 30, 15, 0, 15], M.rust, { b: 1, t: .4 }).poly([0, 26, 30, 26, 30, 29, 0, 29], M.rust, { b: 1, t: .2 }).ball(14.5, 5, 14, 4.6, M.rust, { t: .2 }).ball(14.5, 5, 11.5, 3.2, M.iron, { t: -.3 }).ball(19, 5, 2, 1.2, M.brass).poly([15, 15, 23, 25, 7, 25], M.hazard, { b: 1, t: .3 }).r(14, 18, 2, 4, M.black, 0).r(14, 23, 2, 1, M.black, 0).g(4, 9, 2, 2, q.f % 2 ? '#ff4a3a' : '#6d1018'); }, { rim: '#6b2a2e' });
defSprite('firebarrel', 32, 56, (d, q) => { const f = q.f; d.box(2, 22, 28, 34, M.rust, { r: 4, b: 3, c: .85, t: -.7 }).wear(3, .16, M.black).k(2, 32, 29, 32, -1.6).k(2, 44, 29, 44, -1.6).ball(15.5, 23, 13.5, 4.4, M.iron).ball(15.5, 23, 11, 3, M.black); for (const [x, y] of [[8, 37], [15, 40], [22, 36], [11, 48], [19, 50]]) d.g(x, y, 3, 2, (x + f) % 2 ? '#ff7a22' : '#c93a14'); for (let i = 0; i < 11; i++) { const h = [6, 11, 15, 13, 19, 22, 17, 20, 12, 10, 5][(i + f * 3) % 11] * (1 - Math.abs(i - 5) / 9), x = 5 + i * 2; d.g(x, Math.round(24 - h), 2, Math.round(h), '#b32a14').g(x, Math.round(24 - h * .72), 2, Math.round(h * .72), '#ff6a1e').g(x, Math.round(24 - h * .36), 2, Math.round(h * .36), '#ffd05a'); } d.g(9 + f * 4, 3 + f % 2 * 3, 1, 1, '#ffb43c').g(21 - f * 3, 1 + f, 1, 1, '#ff6a1e'); }, { rim: '#a6401c' });
defSprite('wreck', 52, 28, (d, q) => { d.cap(8, 20, 1, 25, 2, 1.4, M.iron).cap(40, 20, 50, 25, 2.2, 1.4, M.steel).cap(34, 14, 44, 6, 2, 1.2, M.iron).poly([5, 22, 9, 12, 20, 7, 34, 9, 42, 17, 42, 25, 24, 27, 8, 26], M.crt, { b: 5, t: -.5 }).wear(3, .16, M.rust).gap(18, 8, 16, 26).gap(30, 9, 33, 26).ball(24, 17, 6.6, 6, M.iron).ball(24, 17, 4.4, 4, M.black, { t: -.4 }).g(23, 16, 2, 2, q.f === 1 ? '#a81423' : '#3d0a10').k(28, 13, 21, 21, 1.6).l(12, 13, 4, 8, M.red, 3, 1, { on: 0 }).l(4, 8, 2, 11, M.red, 3, 1, { on: 0 }).l(14, 12, 9, 6, M.teal, 3, 1, { on: 0 }); if (q.f === 2) d.g(3, 11, 2, 2, '#e4ffff').g(1, 13, 1, 1, '#2ad4e8'); d.r(8, 20, 5, 1, M.white, 3).r(8, 22, 3, 1, M.white, 3); }, { rim: '#38707a' });
defSprite('terminal', 42, 54, (d, q) => { d.box(6, 28, 30, 26, M.gun, { r: 3, b: 4 }).wear(3, .08).r(10, 34, 22, 2, M.black, .4).r(10, 39, 22, 2, M.black, .4).r(10, 44, 22, 2, M.black, .4).poly([4, 26, 38, 26, 41, 33, 1, 33], M.iron, { b: 2, t: .6 }); for (let i = 0; i < 9; i++) d.p(6 + i * 3 + 1, 29, M.steel, 4).p(6 + i * 3, 31, M.steel, 3.4); d.box(0, 0, 42, 28, M.crt, { r: 4, b: 4, t: -.4 }).wear(4, .08).box(4, 4, 34, 20, M.black, { r: 3, b: 2, t: -.5 }); for (let i = 0; i < 6; i++) { const w = 6 + ((i * 11 + q.f * 7) % 22); d.g(6, 6 + i * 3, w, 1, i % 3 ? '#2a9a46' : '#8dff9c'); } d.g(6 + (q.f * 7) % 26, 21, 3, 2, '#c8ffce').g(35, 25, 2, 1, q.f % 2 ? '#ff4a3a' : '#5a1016').l(36, 48, 41, 53, M.black, 2, 2, { on: 0 }); }, { rim: '#38707a' });
defSprite('eventbox', 46, 66, (d, q) => { const y = 25 + q.f % 2; d.box(1, 11, 44, 55, M.purple, { r: 5, b: 5, t: -.5 }).wear(3, .1).box(4, 17, 36, 28, M.black, { r: 3, b: 2, t: -.3 }).g(17, y, 9, 2, '#ffd36a').g(24, y + 2, 3, 4, '#ffd36a').g(20, y + 6, 5, 2, '#ffd36a').g(20, y + 8, 2, 3, '#ffd36a').g(20, y + 13, 2, 2, '#ffd36a').k(5, 19, 16, 32, 1).l(33, 18, 30, 25, M.black, 3).l(30, 25, 35, 31, M.black, 3).box(6, 49, 14, 8, M.brass, { r: 1, b: 2 }).r(8, 52, 10, 1, M.black, 0).box(24, 49, 15, 9, M.iron, { r: 1, b: 2 }).r(26, 52, 11, 3, M.black, 0); d.box(6, 0, 34, 14, M.black, { r: 3, b: 3, t: .6 }).g(9, 3, 28, 8, q.f % 2 ? '#c81f7a' : '#6e1246').g(12, 5, 4, 4, '#ffd9ec').g(18, 5, 4, 4, '#ffd9ec').g(24, 5, 4, 4, '#ffd9ec').g(30, 5, 4, 4, '#ffd9ec').r(3, 62, 38, 2, M.black, .6); }, { rim: '#c02c74' });
defSprite('station', 50, 60, (d, q) => { d.box(3, 0, 44, 60, M.gun, { r: 6, b: 5 }).wear(3, .08).box(9, 6, 32, 42, M.black, { r: 4, b: 2, t: -.4 }).box(11, 8, 28, 38, M.green, { r: 3, b: 3, t: -1.6 }); const y = 9 + (q.f * 9) % 34; d.g(11, y, 28, 2, '#4fd66a').g(21, 17, 8, 20, '#2a9a46').g(15, 23, 20, 8, '#2a9a46').g(23, 19, 4, 16, '#8dff9c').g(17, 25, 16, 4, '#8dff9c').r(8, 52, 34, 4, M.black, .5).g(10, 53, 20, 2, '#2a9a46').rivets(6, 4, 43, 4, 6, 55, 43, 55).cap(4, 20, 0, 34, 1.6, 1.6, M.black, { t: 1.2 }).cap(0, 34, 4, 48, 1.6, 1.6, M.black, { t: 1.2 }); }, { rim: '#3d8f55' });
defSprite('stand', 72, 54, (d, q) => { d.box(1, 26, 70, 28, M.rust, { r: 2, b: 3, t: -.5 }).wear(3, .12); for (let i = 0; i < 4; i++) d.gap(1 + 17.5 * i | 0, 34, 1 + 17.5 * i | 0, 53); d.poly([0, 24, 72, 24, 70, 32, 2, 32], M.crt, { b: 2, t: .2 }).box(6, 37, 14, 11, M.black, { r: 1, b: 1 }).g(9, 40, 8, 1, '#2ad4e8').g(9, 43, 5, 1, '#1fa7b8').box(29, 37, 14, 11, M.black, { r: 1, b: 1 }).g(32, 40, 8, 5, q.f % 2 ? '#ffb23e' : '#a8751f').box(52, 37, 14, 11, M.black, { r: 1, b: 1 }).g(55, 41, 8, 2, '#c81f7a'); d.box(4, 12, 13, 14, M.gun, { r: 2, b: 3 }).g(7, 15, 7, 4, '#2ad4e8').cap(23, 24, 24, 12, 2, 1.6, M.steel).cap(27, 24, 31, 13, 2, 1.6, M.brass).ball(39, 20, 5.6, 5.4, M.red).g(37, 18, 2, 2, '#ffd9d0').box(47, 10, 7, 15, M.slime, { r: 2, b: 2 }).g(48, 15, 5, 7, '#5fd63a').box(57, 16, 12, 9, M.hazard, { r: 2, b: 2 }).r(60, 19, 6, 2, M.black, 0); }, { rim: '#c02c74' });
defSprite('lift', 74, 74, (d, q) => { d.box(0, 0, 74, 74, M.gun, { r: 5, b: 5 }).wear(3, .07).box(7, 13, 60, 61, M.black, { r: 1, b: 2 }).box(9, 15, 28, 59, M.steel, { r: 0, b: 3, t: -.5 }).wear(5, .06).box(37, 15, 28, 59, M.steel, { r: 0, b: 3, t: -.7 }).wear(6, .06); for (const x of [13, 41]) d.box(x, 24, 20, 26, M.iron, { r: 2, b: 3 }).k(x + 3, 30, x + 16, 30, -1.6).k(x + 3, 37, x + 16, 37, -1.6).k(x + 3, 44, x + 16, 44, -1.6); d.g(36, 15, 2, 59, '#ffb23e').g(36, 30 + (q.f * 9) % 30, 2, 8, '#fff2b0').box(26, 2, 22, 9, M.black, { r: 1, b: 1 }).g(34, 4, 6, 1, '#7dff8c').g(33, 5, 8, 1, q.f % 2 ? '#7dff8c' : '#2a9a46').g(36, 3, 2, 6, '#7dff8c'); for (let i = 0; i < 8; i++) d.r(9 + i * 7, 71, 4, 3, i % 2 ? M.hazard : M.black, i % 2 ? 3.4 : .8); }, { rim: '#38707a' });
defSprite('cart', 74, 66, (d, q) => { d.cap(8, 14, 8, 46, 1.6, 1.6, M.iron).cap(66, 12, 65, 46, 1.6, 1.6, M.iron); d.poly([2, 6, 14, 2, 70, 0, 74, 10, 72, 18, 62, 14, 54, 20, 44, 15, 34, 21, 22, 16, 12, 22, 1, 18], M.wine, { b: 3, t: .4 }); for (let i = 0; i < 4; i++) d.poly([12 + i * 16, 2, 19 + i * 16, 1, 21 + i * 16, 18, 13 + i * 16, 20], M.crt, { b: 1, t: .2, seam: 0, on: 1 }); d.wear(3, .1); d.box(3, 38, 68, 22, M.rust, { r: 3, b: 4, t: -.3 }).wear(4, .12).gap(26, 40, 26, 58).gap(48, 40, 48, 58).poly([0, 36, 74, 36, 72, 42, 2, 42], M.crt, { b: 2 }).ball(16, 61, 5, 5, M.black, { t: .7 }).ball(16, 61, 2, 2, M.steel).ball(58, 61, 5, 5, M.black, { t: .7 }).ball(58, 61, 2, 2, M.steel); d.box(10, 27, 18, 11, M.iron, { r: 3, b: 3 }).g(12, 27, 14, 1, '#c93a14').ball(44, 34, 7, 4, M.bone, { t: -.4 }).ball(44, 32, 5, 2, M.wine).box(54, 26, 9, 12, M.gun, { r: 1, b: 2 }).g(56, 29, 5, 3, q.f % 2 ? '#ffb23e' : '#7a4a14').r(31, 46, 13, 9, M.black, 1).g(33, 48, 9, 1, '#c81f7a').g(33, 51, 6, 1, '#6e1246'); for (let i = 0; i < 5; i++) d.r(15 + Math.round(Math.sin(i + q.f * 1.5) * 2), 24 - i * 3, 2, 2, M.crt, 3 - i * .4, { on: 0 }); }, { rim: '#38707a' });
defSprite('rack', 40, 60, (d, q) => { d.box(0, 0, 40, 60, M.iron, { r: 3, b: 4, t: .3 }).wear(3, .08); for (let i = 0; i < 6; i++) { d.box(4, 4 + i * 9, 32, 7, M.black, { r: 1, b: 1, t: .4 }); for (let k = 0; k < 6; k++) { const s = (i * 3 + k * 5 + q.f * (k % 3 + 1)) % 5; d.g(7 + k * 3, 6 + i * 9, 2, 1, s === 0 ? '#ff4a3a' : s < 3 ? '#1fa7b8' : '#0f3a44'); } d.r(27, 6 + i * 9, 7, 1, M.brass, 3).r(27, 8 + i * 9, 7, 1, M.iron, 3); } d.l(12, 14, 6, 34, M.red, 2.6, 1).l(6, 34, 14, 50, M.red, 2.6, 1).l(20, 23, 30, 41, M.teal, 2.6, 1); }, { rim: '#38707a' });
defSprite('table', 66, 40, (d, q) => { d.box(8, 20, 8, 20, M.iron, { r: 2, b: 2 }).box(50, 20, 8, 20, M.iron, { r: 2, b: 2 }).poly([10, 4, 18, 0, 48, 0, 57, 4, 65, 14, 65, 22, 56, 27, 10, 27, 1, 22, 1, 14], M.wine, { b: 3, t: -.2 }).poly([13, 5, 19, 3, 47, 3, 54, 5, 61, 13, 54, 19, 12, 19, 5, 13], M.green, { b: 3, t: -1 }).wear(3, .06).k(20, 8, 46, 8, .8).k(16, 15, 50, 15, .8); for (const [x, y] of [[18, 9], [25, 11], [32, 8]]) d.box(x, y, 6, 5, M.white, { r: 1, b: 1 }).p(x + 2, y + 2, M.red, 3); for (let i = 0; i < 3; i++) d.box(43, 11 - i * 2, 6, 3, [M.red, M.teal, M.hazard][i], { r: 1, b: 1 }); d.g(8, 21, 50, 1, q.f % 2 ? '#a8751f' : '#6b4218').box(38, 12, 4, 4, M.bone, { r: 0, b: 1 }).k(27, 1, 22, 24, -1.8).k(52, 2, 50, 10, -1.4); }, { rim: '#7a35b8' });
defSprite('plant', 30, 44, d => { d.box(6, 28, 19, 16, M.iron, { r: 2, b: 3, t: .4 }).k(12, 29, 15, 42, -1.8).poly([5, 27, 26, 27, 25, 31, 6, 31], M.brass, { b: 1, t: -.6 }); d.cap(15, 28, 13, 14, 1.3, 1, M.rust, { t: -.5 }).cap(13, 16, 5, 8, 1, .6, M.rust, { t: -.5 }).cap(14, 20, 23, 10, 1, .6, M.rust, { t: -.5 }).cap(14, 18, 15, 3, 1, .6, M.rust, { t: -.5 }).cap(14, 24, 4, 20, .9, .6, M.rust, { t: -.5 }); for (const [x, y, t] of [[4, 8, 0], [22, 10, -.5], [15, 3, .2], [3, 21, -.4], [25, 13, -.8], [9, 11, -.3]]) d.ball(x, y, 2.6, 1.8, M.olive, { t: t - .4 }); d.ball(4, 42, 2, 1.2, M.olive, { t: -.8 }).ball(28, 42, 2, 1.2, M.olive, { t: -.9 }); }, { rim: '#4c4a56' });
defSprite('guncase', 46, 34, (d, q) => { d.box(0, 1, 46, 14, M.gun, { r: 3, b: 3, t: -.9 }).box(3, 4, 40, 9, M.black, { r: 1, b: 1, t: .2 }).r(6, 7, 26, 2, M.steel, 3).r(6, 6, 9, 4, M.iron, 2.6).r(20, 9, 3, 3, M.iron, 2).box(0, 15, 46, 19, M.gun, { r: 3, b: 4 }).wear(3, .1).box(5, 15, 6, 19, M.hazard, { r: 1, b: 2 }).box(35, 15, 6, 19, M.hazard, { r: 1, b: 2 }).box(17, 21, 12, 7, M.black, { r: 1, b: 1 }).g(19, 23, 8, 3, q.f % 2 ? '#ffb23e' : '#a8751f').g(21, 24, 3, 1, '#fff2b0'); }, { rim: '#a8751f' });
defSprite('vend', 46, 66, (d, q) => { d.box(0, 0, 46, 66, M.teal, { r: 4, b: 5, t: -1 }).wear(3, .1).box(4, 9, 27, 41, M.black, { r: 2, b: 2, t: -.2 }).box(4, 1, 38, 7, M.black, { r: 1, b: 1 }).g(7, 3, 32, 3, q.f % 2 ? '#2fd6c4' : '#1b8f86').g(9, 4, 6, 1, '#e4fffb').g(18, 4, 9, 1, '#e4fffb').g(30, 4, 5, 1, '#e4fffb'); const c = ['#ffc928', '#4c8dff', '#9cf6ff', '#2fd66b', '#ff2fa0']; for (let j = 0; j < 4; j++) { for (let i = 0; i < 4; i++) d.g(7 + i * 6, 12 + j * 9, 4, 6, c[(i * 2 + j * 3) % 5]).g(8 + i * 6, 13 + j * 9, 1, 3, '#ffffff'); d.r(5, 19 + j * 9, 25, 1, M.steel, 2.6); } d.box(34, 12, 8, 14, M.iron, { r: 1, b: 1 }).g(35, 14, 6, 3, '#ffb23e').r(36, 20, 4, 1, M.black, 0).r(35, 23, 6, 1, M.steel, 3).box(6, 53, 28, 9, M.black, { r: 1, b: 2, t: -.4 }).r(8, 55, 24, 2, M.iron, 1.6); if (q.f === 2) d.g(35, 14, 6, 3, '#5a3a10'); }, { rim: '#1c8a94' });
defSprite('board', 58, 60, (d, q) => { d.box(6, 40, 5, 20, M.iron, { r: 1, b: 2 }).box(46, 40, 5, 20, M.iron, { r: 1, b: 2 }).box(0, 6, 58, 40, M.rust, { r: 2, b: 4, t: -.3 }).wear(3, .12).box(4, 10, 50, 32, M.crt, { r: 1, b: 2, t: -.9 }); d.box(12, 0, 34, 10, M.black, { r: 2, b: 2 }).g(15, 3, 28, 4, q.f % 2 ? '#ffb23e' : '#c98a26').g(17, 4, 5, 2, '#fff2b0').g(24, 4, 8, 2, '#fff2b0').g(34, 4, 6, 2, '#fff2b0'); for (const [x, y, w, h, m, k] of [[7, 13, 12, 14, M.bone, 0], [21, 12, 13, 11, M.hazard, 1], [36, 14, 14, 13, M.bone, 2], [9, 30, 13, 10, M.hazard, 3], [25, 26, 12, 14, M.bone, 4], [40, 30, 11, 10, M.bone, 5]]) { d.box(x, y, w, h, m, { r: 0, b: 1, t: -.5 }).r(x + 2, y + 3, w - 5, 1, M.black, .8).r(x + 2, y + 5, w - 4, 1, M.black, 1.2).r(x + 2, y + 7, w - 7, 1, M.black, 1.2).g(x + (w >> 1), y, 2, 2, k % 2 ? '#ff4a3a' : '#2fd6c4'); } }, { rim: '#a8751f' });
defSprite('booth', 54, 50, (d, q) => { d.box(1, 22, 52, 28, M.wine, { r: 3, b: 4 }).wear(3, .1).poly([0, 20, 54, 20, 52, 27, 2, 27], M.brass, { b: 2, t: -.3 }).box(8, 31, 38, 12, M.black, { r: 1, b: 2 }); for (let i = 0; i < 5; i++) d.g(11 + i * 7, 34, 4, 5, (i + q.f) % 3 ? '#7a1230' : '#ff5a7a'); d.box(13, 0, 28, 19, M.black, { r: 2, b: 3, t: .4 }).ball(27, 9, 7.6, 7.6, M.white, { t: -.6 }).ball(27, 9, 5.4, 5.4, M.red).ball(27, 9, 3, 3, M.white).g(26, 8, 2, 2, '#ff2f5e').cap(48, 20, 50, 8, 1.4, 1.4, M.iron).ball(50, 7, 3, 3, M.red).g(49, 6, 2, 1, q.f % 2 ? '#ffb3c4' : '#ff2f5e'); }, { rim: '#c02c74' });
const bullseye = (a, b, glow) => d => { d.box(11, 24, 6, 14, M.iron, { r: 1, b: 2 }).box(5, 35, 18, 5, M.gun, { r: 2, b: 2 }).ball(14, 13, 13, 13, a).ball(14, 13, 9.6, 9.6, b).ball(14, 13, 6, 6, a).g(12, 11, 4, 4, glow); };
defSprite('target', 28, 40, bullseye(M.red, M.white, '#ffd9d0'), { rim: '#ff6a7a' }); defSprite('target_gold', 28, 40, bullseye(M.brass, M.hazard, '#fff6c8'), { rim: '#ffd36a' });
defSprite('target_no', 28, 40, d => { d.box(11, 24, 6, 14, M.iron, { r: 1, b: 2 }).box(5, 35, 18, 5, M.gun, { r: 2, b: 2 }).box(1, 1, 26, 25, M.teal, { r: 5, b: 3 }).l(8, 8, 19, 19, M.white, 4, 3).l(19, 8, 8, 19, M.white, 4, 3).g(2, 23, 24, 1, '#2fd6c4'); }, { rim: '#2fd6c4' });
defSprite('courier', 48, 34, (d, q) => { const s = q.f % 2; d.cap(7, 9, 41, 9, 1.6, 1.6, M.iron); for (const x of [6, 42]) d.box(x - 3, 6, 6, 7, M.gun, { r: 1, b: 2 }).r(x - (s ? 9 : 5), 4, s ? 18 : 10, 1, M.steel, 3.6, { on: 0 }).r(x - (s ? 5 : 9), 3, s ? 10 : 18, 1, M.steel, 2, { on: 0 }); d.ball(24, 11, 11, 8, M.hazard).wear(3, .08).box(14, 9, 20, 5, M.black, { r: 2, b: 1 }).g(17, 10, 5, 3, '#46e6f5').g(26, 10, 5, 3, '#46e6f5').g(18, 10, 2, 1, '#eaffff').g(27, 10, 2, 1, '#eaffff').g(23, 3, 2, 2, s ? '#ff4a3a' : '#6d1018').cap(16, 18, 15, 22, 1, 1, M.iron).cap(32, 18, 33, 22, 1, 1, M.iron).box(12, 20, 24, 14, M.crt, { r: 1, b: 2, t: .5 }).r(22, 20, 4, 14, M.red, 2.8).r(15, 24, 5, 3, M.white, 3.4); }, { rim: '#2fb6c9', still: 1 });

const HERO_IDS = ['tavi', 'brickell', 'ansel'];
