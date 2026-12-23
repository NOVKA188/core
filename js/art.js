'use strict';
/* Icons, card art, implant icons and the painted backdrops. */
const ICON = {
  clash: ['X.......X', 'XX.....XX', '.XX...XX.', '..XX.XX..', '...XXX...', '..XX.XX..', 'XXX...XXX', '.XX...XX.', 'X.X...X.X'],
  dmg: ['....X....', '.X..X..X.', '..XXXXX..', '..XXXXX..', 'XXXXXXXXX', '..XXXXX..', '..XXXXX..', '.X..X..X.', '....X....'],
  blk: ['XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '.XXXXXXX.', '..XXXXX..', '...XXX...'],
  en: ['.....XXX.', '....XXX..', '...XXX...', '..XXXXXX.', '....XXX..', '...XXX...', '..XXX....', '..XX.....', '.XX......'],
  sync: ['...XXXX..', '..X....X.', '.X...X.XX', '.X....XX.', '.X.......', '.......X.', '.XX....X.', 'XX.X...X.', '.X..XXX..'],
  chit: ['..XXXXX..', '.X.....X.', 'X..XXX..X', 'X.X...X.X', 'X.X.X.X.X', 'X.X...X.X', 'X..XXX..X', '.X.....X.', '..XXXXX..'],
  up: ['....X....', '...XXX...', '..XXXXX..', '.XXXXXXX.', '...XXX...', '...XXX...', '...XXX...', '.........', '.XXXXXXX.'],
  virus: ['X...X...X', '.X.XXX.X.', '..XXXXX..', '.XX.X.XX.', 'XXXXXXXXX', '.XX.X.XX.', '..XXXXX..', '.X.XXX.X.', 'X...X...X'],
  burn: ['....X....', '...XX....', '...XXX...', '..XXXX.X.', '.XXXXXXX.', '.XXX.XXX.', '.XX...XX.', '.XX...XX.', '..XXXXX..'],
  breach: ['XXXX.XXXX', 'XXX.XXXXX', 'XXXX.XXXX', 'XXX...XXX', 'XX.XX.XXX', '.XXXX.XX.', '.XXX.XXX.', '..XX.XX..', '....X....'],
  jammed: ['X..XXX...', '.X.....X.', '..X.XX..X', '...X..X..', '..X.X....', '....XX...', '...XXXX..', '...XXX.X.', '...XXX..X'],
  wired: ['..X...X..', '..X...X..', '.XXXXXXX.', '.XXXXXXX.', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....', '....XXXX.'],
  brownout: ['...XXX...', '.XXXXXXX.', '.X.....X.', '.X.....X.', '.X.....X.', '.X.....X.', '.XXX...X.', '.XXXX..X.', '.XXXXXXX.'],
  corrupt: ['XXXXXXX..', 'X.....X..', 'X.X.X.X..', 'X.....X..', 'X.X.X....', 'X.....X..', 'XXXX..X..', '....XXXXX', '.....XXX.'],
  aim: ['....X....', '..XXXXX..', '.X..X..X.', '.X.....X.', 'XXX.X.XXX', '.X.....X.', '.X..X..X.', '..XXXXX..', '....X....'],
  edge: ['.......XX', '......XXX', '.....XXX.', '....XXX..', '...XXX...', 'X.XXX....', '.XXX.....', '.XX......', 'X..X.....'],
  volt: ['..X...X..', '.XX..XX..', 'XX..XX...', 'XXXXXXXX.', '..XX..XX.', '.XX..XX..', 'XX..XX...', 'X...X....', '.........'],
  tuned: ['...X.X...', '.XXXXXXX.', '.XX...XX.', 'XX..X..XX', '.X.XXX.X.', 'XX..X..XX', '.XX...XX.', '.XXXXXXX.', '...X.X...'],
  spark: ['X...X...X', '.X.....X.', '...XXX...', '..XXXXX..', 'X.XXXXX.X', '..XXXXX..', '...XXX...', '.X.....X.', 'X...X...X'],
  interest: ['......XXX', '.......XX', '..X...X.X', '.XXX.X...', 'X.X.X....', '..X......', '.XXX.....', '..X......', '.XXX.....'],
  deck: ['..XXXXXXX', '..X.....X', 'XXXXXXX.X', 'X.....X.X', 'X..X..X.X', 'X.XXX.X.X', 'X..X..XXX', 'X.....X..', 'XXXXXXX..'],
  map: ['XXX...XXX', 'X.X...X.X', 'XXXXXXXXX', '.X.......', '.X....XXX', 'XXX...X.X', 'X.X...XXX', 'XXXXXXX..', '.........'],
  gear: ['XXXXXXXXX', '.........', '.........', 'XXXXXXXXX', '.........', '.........', 'XXXXXXXXX', '.........', '.........'],
  heart: ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'],
  prog: ['XXXXXXXXX', 'X.......X', 'X.X.....X', 'X..X....X', 'X...X...X', 'X..X....X', 'X.X..XX.X', 'X.......X', 'XXXXXXXXX'],
  dash: ['X..X.....', '.X..X....', '..X..X...', '...X..X..', '....X..X.', '...X..X..', '..X..X...', '.X..X....', 'X..X.....'],
};
const _ic = {};
function iconURL(id, col) { const k = id + col; if (_ic[k]) return _ic[k]; const c = newCanvas(9, 9); new Pen(c.getContext('2d')).m(0, 0, ICON[id] || ICON.dmg, { X: col }); return _ic[k] = c.toDataURL(); }
const icon = (id, col = C.ink, cls = '') => `<i class="ic ${cls}" style="background-image:url(${iconURL(id, col)})"></i>`;
const statusIcon = id => icon(id, STATUS[id].col);

/* card pictures, 60 x 26 */
const ART = {
  fist: (p, a) => { p.b(24, 7, 15, 13, a.sk, a.hi, a.lo, 2); for (let i = 0; i < 4; i++) p.r(25 + i * 4, 6, 3, 6, a.sk).r(25 + i * 4, 11, 3, 1, a.lo); p.r(38, 12, 4, 5, a.sk).r(14, 10, 10, 7, a.m).r(14, 10, 10, 2, a.hi); for (let i = 0; i < 4; i++) p.r(45 + (i % 2) * 3, 5 + i * 5, 8, 1, C.white); },
  vest: (p, a) => { p.b(20, 3, 20, 20, a.m, a.hi, a.lo, 2).r(26, 3, 8, 5, a.bg).r(29, 8, 2, 15, a.lo).r(22, 11, 6, 3, a.hi).r(32, 11, 6, 3, a.hi).r(22, 17, 6, 3, a.hi).r(32, 17, 6, 3, a.hi); },
  pipe: (p, a) => { p.l(12, 21, 44, 4, C.n5, 4).l(12, 21, 44, 4, C.n6, 1).b(41, 1, 8, 8, C.n4, C.n6, C.n2).r(10, 19, 7, 6, a.lo); for (let i = 0; i < 3; i++) p.l(24 + i * 6, 24, 34 + i * 6, 18, a.hi); },
  ping: (p, a) => { for (const [r, c] of [[12, a.lo], [9, a.m], [5, a.hi]]) { p.e(30, 13, r * 1.6, r, c).e(30, 13, r * 1.6 - 2, r - 1.4, a.bg); } p.b(28, 11, 5, 5, C.white, null, null, 1); },
  blade: (p, a) => { p.l(18, 20, 42, 4, C.white, 3).l(19, 22, 43, 6, C.n5, 1).l(14, 16, 22, 24, a.m, 2).l(12, 24, 17, 20, a.lo, 3); },
  shield: (p, a) => { p.b(20, 2, 20, 16, a.m, a.hi, a.lo, 1).r(22, 18, 16, 2, a.m).r(24, 20, 12, 2, a.m).r(27, 22, 6, 2, a.lo).b(26, 6, 8, 9, a.hi, null, a.m, 2).r(29, 8, 2, 5, C.white); },
  bolt: (p, a) => { p.r(12, 11, 16, 4, C.n4).r(12, 11, 16, 1, C.n6).l(29, 13, 36, 5, C.yel, 2).l(36, 5, 38, 14, C.yel, 2).l(38, 14, 48, 8, C.yel, 2).l(29, 14, 38, 21, a.hi, 1).l(38, 21, 47, 17, a.hi, 1); },
  bomb: (p, a) => { p.b(22, 7, 16, 14, a.lo, a.hi, C.ink, 2).r(24, 10, 12, 4, C.ink).r(25, 11, 2, 2, C.red2).r(29, 11, 2, 2, C.red2).r(33, 11, 2, 2, C.red2).r(29, 3, 2, 4, C.n5).l(31, 3, 38, 1, C.n5).r(38, 0, 3, 3, C.yel); },
  syringe: (p, a) => { p.l(14, 13, 20, 13, C.n6, 1).b(20, 9, 20, 8, C.white, null, C.n6, 0).r(22, 11, 13, 4, a.m).r(22, 11, 13, 1, a.hi).r(40, 7, 2, 12, C.n5).r(42, 12, 6, 2, C.n5).r(47, 9, 2, 8, C.n5); },
  cards: (p, a) => { p.b(16, 6, 12, 17, C.white, null, C.n6, 1).r(18, 8, 3, 3, C.red2).b(25, 3, 12, 17, C.white, null, C.n6, 1).r(27, 5, 3, 3, C.ink).b(34, 6, 12, 17, C.white, null, C.n6, 1).r(36, 8, 3, 3, a.m).r(38, 14, 4, 4, a.m); },
  ring: (p, a) => { p.e(30, 13, 18, 10, a.hi).e(30, 13, 16, 8, a.bg).e(30, 13, 12, 7, a.m).e(30, 13, 10, 5, a.bg).b(27, 9, 7, 8, a.hi, C.white, a.lo, 2); },
  ghost: (p, a) => { for (let i = 0; i < 3; i++) p.b(17 + i * 8, 4, 11, 12, [a.lo, a.m, a.hi][i], null, null, 3).r(17 + i * 8, 14, 11, 9, [a.lo, a.m, a.hi][i]); p.r(36, 8, 2, 3, C.ink).r(40, 8, 2, 3, C.ink); for (let i = 0; i < 6; i++) p.r(16, 4 + i * 4, 30, 1, a.bg); },
  sync: (p, a) => { p.l(14, 6, 28, 13, a.hi, 3).l(14, 20, 28, 13, a.m, 3).r(28, 12, 14, 4, C.white).l(42, 8, 47, 13, C.white, 2).l(42, 19, 47, 14, C.white, 2); },
  clock: (p, a) => { p.e(30, 13, 11, 11, C.n6).e(30, 13, 9, 9, C.ink).r(29, 6, 2, 8, a.hi).r(30, 12, 7, 2, a.hi); for (const [x, y] of [[29, 4], [29, 21], [21, 12], [38, 12]]) p.r(x, y, 2, 2, C.white); p.l(46, 6, 52, 13, a.m, 2).l(46, 20, 52, 13, a.m, 2); },
  coin: (p, a) => { p.e(21, 13, 9, 9, C.yel1).e(21, 13, 8, 8, C.yel).r(17, 9, 3, 3, C.ink).r(23, 9, 3, 3, C.ink).r(18, 16, 7, 1, C.ink).e(41, 13, 9, 9, C.red1).e(41, 13, 8, 8, C.red2).l(37, 9, 45, 17, C.white, 2).l(45, 9, 37, 17, C.white, 2); },
  gun: (p, a) => { p.b(15, 6, 28, 7, C.n5, C.n6, C.n3, 0).r(43, 8, 4, 3, C.n4).b(17, 12, 7, 11, a.lo, a.m, C.ink, 0).r(24, 13, 6, 5, C.n3).r(26, 14, 3, 3, a.bg).r(30, 7, 8, 2, a.hi).r(48, 5, 4, 9, C.yel).r(51, 7, 5, 5, C.yel3); },
  bullet: (p, a) => { for (let i = 0; i < 3; i++) { const x = 16 + i * 11; p.r(x, 10, 7, 13, C.yel).r(x, 10, 2, 13, C.yel3).r(x + 5, 10, 2, 13, C.yel1).b(x, 3, 7, 8, a.m, a.hi, a.lo, 2).r(x, 21, 7, 1, C.yel1); } },
  eye: (p, a) => { p.e(30, 13, 18, 8, C.white).e(30, 13, 7, 7, a.m).e(30, 13, 5, 5, a.lo).r(28, 11, 5, 5, C.ink).r(28, 10, 2, 2, C.white); p.l(9, 13, 15, 13, a.hi).l(45, 13, 51, 13, a.hi); },
  skull: (p, a) => { p.b(20, 2, 20, 15, C.white, null, C.n6, 4).b(24, 15, 12, 8, C.white, null, C.n6, 0).r(23, 8, 5, 5, C.ink).r(32, 8, 5, 5, C.ink).r(25, 9, 2, 2, a.m).r(34, 9, 2, 2, a.m).r(29, 13, 2, 3, C.ink); for (let i = 0; i < 3; i++) p.r(26 + i * 4, 18, 1, 5, C.ink); },
  needles: (p, a) => { for (let i = 0; i < 7; i++) { const x = 8 + (i * 13) % 32, y = 3 + i * 3; p.r(x, y, 12, 1, C.white).r(x + 12, y, 3, 1, a.hi).r(x - 5, y, 4, 1, a.lo); } },
  whip: (p, a) => { let y0 = 13; for (let x = 10; x < 50; x++) { const y = Math.round(13 + Math.sin(x / 4.5) * (x - 6) / 5); p.l(x - 1, y0, x, y, a.hi, 2); y0 = y; } p.r(6, 11, 7, 5, C.n4); },
  drone: (p, a) => { for (const [x, y] of [[14, 4], [34, 2], [24, 14], [42, 14]]) p.r(x - 2, y, 14, 1, C.n6).b(x + 1, y + 2, 9, 6, C.n4, C.n5, C.n2).r(x + 4, y + 4, 3, 2, a.hi); },
  drip: (p, a) => { for (const [x, y, s] of [[18, 3, 4], [29, 7, 6], [41, 2, 4]]) { p.e(x, y + s + 3, s, s, C.grn).r(x - 1, y, 3, s, C.grn).p(x, y - 1, C.grn).r(x - 2, y + s + 1, 2, 2, C.grn3); } p.r(8, 24, 44, 2, C.grn1); },
  flame: (p, a) => { for (let i = 0; i < 9; i++) { const h = [8, 14, 10, 18, 22, 17, 12, 15, 7][i]; p.r(12 + i * 4, 26 - h, 4, h, C.red2).r(12 + i * 4, 26 - h * .7, 4, h * .7, C.org).r(13 + i * 4, 26 - h * .4, 2, h * .4, C.yel); } },
  worm: (p, a) => { for (let i = 0; i < 6; i++) p.b(9 + i * 6, 10 + Math.round(Math.sin(i * 1.3) * 5), 8, 8, i % 2 ? C.grn : C.grn1, C.grn3, null, 2); p.b(44, 6, 9, 10, C.grn, C.grn3, null, 2).r(49, 9, 2, 2, C.ink); },
  wall: (p, a) => { for (let j = 0; j < 4; j++) for (let i = -1; i < 5; i++) p.b(11 + i * 9 + (j % 2) * 4, 2 + j * 6, 8, 5, a.m, a.hi, a.lo, 0); p.r(0, 0, 11, 26, a.bg).r(49, 0, 11, 26, a.bg); },
};
const TYPE_COL = {
  atk: { bg: '#5c0b42', bg2: '#74105a', m: C.mg, hi: C.mg3, lo: C.mg1, sk: C.sk3 }, def: { bg: '#15296e', bg2: '#1c3690', m: C.bl, hi: C.cy3, lo: C.bl1, sk: C.sk3 }, prog: { bg: '#33156a', bg2: '#421c86', m: C.pu, hi: C.pu3, lo: C.pu1, sk: C.sk3 },
};
const _art = {};
function artURL(id, ty) {
  const k = id + ty; if (_art[k]) return _art[k]; const c = newCanvas(60, 26), p = new Pen(c.getContext('2d')), a = TYPE_COL[ty]; p.r(0, 0, 60, 26, a.bg);
  for (let i = 0; i < 9; i++) p.l(i * 9 - 12, 26, i * 9 + 14, 0, a.bg2, 2);
  const f = newCanvas(60, 26); (ART[id] || ART.eye)(new Pen(f.getContext('2d')), { ...a, bg: 'rgba(0,0,0,0)' }); outline(f); c.getContext('2d').drawImage(f, 0, 0); return _art[k] = c.toDataURL();
}

const RIC = {
  coil: (p, c) => { for (let i = 0; i < 4; i++) p.b(3, 1 + i * 3, 10, 3, i % 2 ? C.n6 : c, null, null, 1); p.r(7, 0, 2, 15, C.n3); }, arm: (p, c) => p.b(1, 2, 7, 6, c, C.white, null).l(7, 5, 12, 9, C.n5, 3).b(9, 9, 6, 6, C.n4, C.n6, C.n2),
  die: (p, c) => { p.b(2, 2, 12, 12, c, C.white, C.n5, 1); for (const [x, y] of [[4, 4], [10, 4], [7, 7], [4, 10], [10, 10]]) p.r(x, y, 2, 2, C.ink); }, fist: (p, c) => { p.b(3, 5, 11, 9, c, C.white, C.n4, 1); for (let i = 0; i < 4; i++) p.r(3 + i * 3, 2, 2, 5, C.yel); },
  rail: (p, c) => p.r(1, 4, 14, 3, c).r(1, 9, 14, 3, c).r(3, 2, 2, 12, C.n6).r(11, 2, 2, 12, C.n6), chip: (p, c) => { p.b(3, 3, 10, 10, C.n3, C.n5, C.n2).r(5, 5, 6, 6, c); for (let i = 0; i < 4; i++) p.r(4 + i * 2, 1, 1, 2, C.yel).r(4 + i * 2, 13, 1, 2, C.yel); },
  fang: (p, c) => { p.r(3, 2, 10, 3, C.red2); for (let i = 0; i < 8; i++) p.r(4, 5 + i, Math.max(1, 4 - i / 2), 1, c).r(12 - Math.max(1, 4 - i / 2), 5 + i, Math.max(1, 4 - i / 2), 1, c); }, eye: (p, c) => p.e(7.5, 8, 7, 5, C.white).e(7.5, 8, 3, 3, c).r(7, 7, 2, 2, C.ink),
  cell: (p, c) => p.b(3, 3, 10, 12, c, C.white, C.yel1, 1).r(6, 1, 4, 2, C.n5).r(7, 5, 2, 7, C.ink).r(5, 8, 6, 2, C.ink), plate: (p, c) => p.b(2, 2, 12, 12, c, C.white, C.n4, 3).r(5, 5, 6, 2, C.n6).r(5, 9, 6, 2, C.n6), drop: (p, c) => p.e(7.5, 10, 5, 4, c).r(6, 3, 4, 5, c).r(7, 1, 2, 3, c).r(5, 8, 2, 3, C.white),
};
const _rel = {};
function relicURL(id) { if (_rel[id]) return _rel[id]; const c = newCanvas(18, 18), r = RELICS[id]; RIC[r.ic[1]](new Pen(c.getContext('2d'), 1, 1), r.ic[0]); return _rel[id] = outline(c).toDataURL(); }
function stimURL(id) { const k = 's' + id; if (_rel[k]) return _rel[k]; const c = newCanvas(14, 18), s = STIMS[id]; new Pen(c.getContext('2d'), 1, 1).r(4, 0, 4, 3, C.n6).b(1, 3, 10, 13, s.col, C.white, C.ink, 1).r(1, 8, 10, 4, C.white).r(3, 9, 6, 2, s.col); return _rel[k] = outline(c).toDataURL(); }
function spriteURL(id, left) { const s = sprite(id); return (left ? s.idle[0].l : s.idle[0].r).toDataURL(); }

/* ---------- Battle backdrops, painted once per screen size ---------- */
function paintBackdrop(f, W, H, gy) {
  const cv = newCanvas(W, H), p = new Pen(cv.getContext('2d')), th = THEME[f], h = (a, b) => hash2(a, b), hz = gy - 16;
  if (f === 1) {
    p.r(0, 0, W, H, '#16283a').r(0, 0, W, hz * .3, '#101d2c'); for (let i = 0; i < W / 22; i++) { const x = i * 22, t = hz * (.12 + h(i, 1) * .3); p.r(x, t, 21, hz - t, i % 2 ? '#1c3448' : '#21405a').r(x, t, 21, 1, '#3d6480'); for (let j = 0; j < 14; j++) for (let k = 0; k < 4; k++) if (h(i * 9 + k, j) > .72 && t + 5 + j * 6 < hz) p.r(x + 3 + k * 5, t + 5 + j * 6, 2, 3, h(j, i + k) > .5 ? th.trim : '#4f9fae'); }
    for (let i = 0; i < W / 58 + 1; i++) { const x = i * 58 - 8, y = hz - 38; p.r(x, y, 50, 38, '#152433').r(x + 2, y + 10, 46, 28, '#2a4a5c'); for (let k = 0; k < 7; k++) p.r(x + 2, y + 12 + k * 4, 46, 1, '#1c3444'); for (let k = 0; k < 10; k++) p.r(x + k * 5, y + 4, 5, 6 + (k % 2), k % 2 ? (i % 2 ? C.mg : th.neon2) : C.white); p.b(x + 8, y - 12, 34, 13, C.ink, i % 2 ? th.neon2 : th.neon, i % 2 ? th.neon2 : th.neon, 1); const c = i % 2 ? th.neon2 : th.neon; for (let k = 0; k < 4; k++) { const q = Math.floor(h(i, k + 5) * 4); p.r(x + 12 + k * 7, y - 9, 5, 1, c); if (q > 0) p.r(x + 12 + k * 7, y - 9, 1, 7, c); if (q > 1) p.r(x + 12 + k * 7, y - 6, 5, 1, C.white); if (q !== 2) p.r(x + 16 + k * 7, y - 9, 1, 7, c); p.r(x + 12 + k * 7, y - 3, 5, 1, c); } }
    for (let i = 0; i < 3; i++) { let y0 = 4 + i * 6; for (let x = 0; x < W; x += 2) p.r(x, y0 + Math.sin(x / W * Math.PI * (2 + i)) * 8 + 6, 2, 1, C.ink); }
  } else if (f === 2) {
    p.r(0, 0, W, H, '#2c161d').r(0, 0, W, 12, '#1c0e13'); for (let i = 0; i < W / 30 + 1; i++) { const x = i * 30; p.r(x, 10, 28, hz - 10, i % 2 ? '#3a1e27' : '#432430').r(x, 10, 1, hz, '#5e3540'); for (let k = 0; k < 4; k++) p.r(x + 3, 16 + k * 20, 2, 2, '#6e4048').r(x + 23, 16 + k * 20, 2, 2, '#6e4048'); }
    for (let i = 0; i < W / 74 + 1; i++) { const x = i * 74 + 10, y = hz - 44; p.b(x, y, 44, 44, '#5a2a22', '#8a4a34', '#2c1210', 4).b(x + 8, y + 14, 28, 24, C.ink, null, null, 5); for (let k = 0; k < 11; k++) { const q = 6 + h(i, k) * 12; p.r(x + 11 + k * 2, y + 37 - q, 2, q, C.red2).r(x + 11 + k * 2, y + 37 - q * .6, 2, q * .6, C.org).r(x + 11 + k * 2, y + 37 - q * .3, 2, q * .3, C.yel); } p.r(x + 18, 0, 8, y, '#4a2630').r(x + 18, 0, 2, y, '#6e3c46').r(x + 16, y - 6, 12, 4, th.trim); }
    p.r(0, 18, W, 5, '#573541').r(0, 18, W, 1, '#8a5a60'); for (let x = 0; x < W; x += 8) p.r(x, hz - 4, 4, 4, th.trim).r(x + 4, hz - 4, 4, 4, C.ink);
  } else {
    p.r(0, 0, W, H, '#5d5290').r(0, 0, W, 10, '#453b72').r(0, 10, W, 2, th.trim); for (let i = 0; i < W / 44 + 1; i++) { const x = i * 44; p.r(x + 16, 14, 26, hz - 22, '#6d62a3').b(x + 20, 20, 18, hz - 36, i % 2 ? '#8b2f6b' : '#3c3272', null, null, 3).r(x + 28, 26, 2, hz - 50, th.trim).e(x + 29, hz * .42, 5, 5, th.trim).e(x + 29, hz * .42, 3, 3, i % 2 ? '#8b2f6b' : '#3c3272'); p.r(x, 12, 13, hz - 12, '#d8d2ea').r(x, 12, 3, hz, C.white).r(x + 10, 12, 3, hz, '#a79dc6').r(x - 2, 12, 17, 5, th.trim).r(x - 2, hz - 7, 17, 7, th.trim).r(x - 2, hz - 7, 17, 1, C.yel3); }
  }
  // floor with simple perspective rows
  let y = hz, step = 5, row = 0; while (y < H) { const c = f === 3 ? (row % 2 ? '#b4abd0' : '#c8c0dd') : row % 2 ? th.fl3 : th.fl; p.r(0, y, W, step, c).r(0, y, W, 1, f === 3 ? '#958bb8' : th.line); const sp = 20 + row * 5; for (let k = -12; k < 13; k++) { const x = W / 2 + k * sp + (row % 2 ? sp / 2 : 0); if (x > -2 && x < W) p.r(x, y, 1, step, f === 3 ? '#a79dc6' : th.line); } y += step; step += 3; row++; }
  const g = p.c; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x = (i + .5) * W / 4; [[40, 9], [26, 6], [13, 3]].forEach(([a, b]) => { g.globalAlpha = f === 3 ? .05 : .1; p.e(x, gy + 6, a, b, i % 2 ? th.neon2 : th.neon); }); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = C.ink; for (let yy = gy + 14; yy < H; yy++) { g.globalAlpha = Math.min(.75, (yy - gy - 14) / (H - gy) * .95); g.fillRect(0, yy, W, 1); } g.globalAlpha = 1;
  return cv;
}

/* ---------- Title skyline ---------- */
const h2 = hash2;
function paintSkyline(W, H, layer) {
  const cv = newCanvas(W, H), p = new Pen(cv.getContext('2d')), base = H * .8;
  if (layer === 0) { const bands = ['#1b1440', '#2a1a55', '#45206a', '#6d2877', '#a1357c', '#d94f78', '#f7806b', '#ffb066']; bands.forEach((c, i) => { const y = Math.round(base * i / bands.length); p.r(0, y, W, Math.ceil(base / bands.length) + 1, c); if (i) for (let x = 0; x < W; x += 2) p.p(x + (i % 2), y - 1, c).p(x + (i % 2 ? 0 : 1), y - 2, x % 4 ? bands[i - 1] : c); }); p.r(0, base, W, H - base, '#1b1440'); for (let i = 0; i < 50; i++) p.p(h2(i, 1) * W, h2(i, 2) * base * .4, i % 3 ? '#8a6bb0' : C.white); }
  if (layer === 1) for (let i = 0, x = -6; x < W; i++) { const w = 14 + h2(i, 3) * 20, t = base * (.42 + h2(i, 4) * .3); p.r(x, t, w, H - t, '#5a2a72').r(x, t, 1, H - t, '#8a3f86'); if (h2(i, 8) > .6) p.r(x + w / 2, t - 10, 1, 10, '#5a2a72'); for (let y = t + 4; y < base; y += 5) for (let k = x + 3; k < x + w - 3; k += 4) if (h2(k, y) > .7) p.r(k, y, 2, 2, '#ffb066'); x += w + 1; }
  if (layer === 2) for (let i = 0, x = -10; x < W; i++) { const w = 22 + h2(i, 13) * 30, t = base * (.58 + h2(i, 14) * .28); p.r(x, t, w, H - t, '#241748').r(x, t, w, 1, '#4d2f7a').r(x, t, 1, H - t, '#3b2468'); for (let y = t + 5; y < H; y += 6) for (let k = x + 3; k < x + w - 4; k += 5) { const q = h2(k + 3, y); if (q > .62) p.r(k, y, 3, 3, q > .9 ? C.cy : q > .8 ? C.mg : C.yel); } if (h2(i, 18) > .45) { const c = [C.mg, C.cy, C.yel][i % 3]; p.b(x + w * .3, t + 6, 9, 26, C.ink, c, c, 1); for (let k = 0; k < 3; k++) p.r(x + w * .3 + 3, t + 10 + k * 7, 3, 4, c); } x += w + 2; }
  if (layer === 3) { const y = Math.round(H * .86); p.r(0, y, W, H - y, '#151030').r(0, y, W, 2, '#54327f').r(0, y + 2, W, 1, C.ink); for (let x = 0; x < W; x += 26) p.r(x, y + 6, 24, 1, '#241a48').r(x + 12, y + 12, 24, 1, '#241a48'); p.b(W * .06, y - 13, 26, 13, '#241a48', '#54327f', null).r(W * .06 + 4, y - 9, 18, 1, C.ink).r(W * .06 + 4, y - 6, 18, 1, C.ink).r(W * .9, y - 40, 2, 40, '#241a48').r(W * .9 - 8, y - 38, 18, 1, '#241a48').r(W * .9 - 5, y - 32, 12, 1, '#241a48'); }
  return cv;
}
