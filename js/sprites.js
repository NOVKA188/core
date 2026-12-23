'use strict';
/* Every character is drawn facing right; the engine flips them. Pose q = {f, bob, run}. */
const LEG = [[2, -1], [0, 0], [-1, 2], [0, 0]];
function legs(p, x1, x2, y, h, col, shoe, q, w = 3) {
  const a = q.run >= 0 ? LEG[q.run] : [0, 0], up = q.run >= 0 ? [q.run === 0 ? 1 : 0, q.run === 2 ? 1 : 0] : [0, 0];
  p.r(x1 + a[0], y, w, h - up[0], col).r(x1 + a[0], y + h - 1 - up[0], w + 1, 1, shoe);
  p.r(x2 + a[1], y, w, h - up[1], col).r(x2 + a[1], y + h - 1 - up[1], w + 1, 1, shoe);
}

/* ---------- Heroes ---------- */
defSprite('tavi', 22, 22, (p, q) => {
  const b = q.bob, wag = [0, 1, 1, 0][q.f];
  legs(p, 7, 11, 18, 4, '#2b2f52', C.n6, q);
  // scarf tail
  p.r(1, 13 + wag, 5, 2, C.mg).r(0, 14 + wag - (q.run >= 0 ? 2 : 0), 3, 2, C.mg1).p(2, 13 + wag, C.mg3);
  p.b(6, 12 + b, 10, 7 - b, '#1a7a86', '#35b3b6', '#0f4a57');            // jacket
  p.r(12, 14 + b, 1, 4 - b, C.yel);                                       // zip
  p.r(5, 12 + b, 11, 2, C.mg).r(6, 12 + b, 6, 1, C.mg3);                  // scarf
  p.b(4, 1 + b, 14, 11, C.org, C.org3, C.org1, 2);                        // helmet
  p.r(5, 1 + b, 0, 0, C.org).r(8, 1 + b, 2, 11, C.white).r(8, 11 + b, 2, 1, C.n6);
  p.b(10, 4 + b, 8, 6, C.n1, null, null).r(11, 5 + b, 6, 1, C.cy1).r(12, 6 + b, 2, 2, C.cy).r(15, 6 + b, 2, 2, C.cy).p(12, 6 + b, C.cy3).p(15, 6 + b, C.cy3);
  p.r(4, 5 + b, 2, 3, C.n3).p(4, 5 + b, C.n5);                            // ear cup
  p.r(6, 0 + b, 1, 2, C.n4).p(6, b, q.f === 3 ? C.red3 : C.red2);
});
defSprite('brickell', 26, 23, (p, q) => {
  const b = q.bob;
  legs(p, 7, 13, 19, 4, '#3b3554', C.n1, q, 4);
  p.b(4, 10 + b, 15, 10 - b, C.yel, C.yel3, C.yel1);                      // coat
  p.r(5, 17, 13, 1, C.n6).r(11, 11 + b, 1, 8 - b, C.yel1).p(9, 13 + b, C.yel1).p(9, 15 + b, C.yel1);
  p.b(5, 0 + b, 13, 11, C.sk2, C.sk3, C.sk1, 2);                          // face
  p.r(5, 1 + b, 12, 4, '#2d1b2b').r(4, 2 + b, 3, 6, '#2d1b2b').r(7, 0 + b, 9, 1, '#4b2c44').b(1, 1 + b, 4, 4, '#2d1b2b', '#4b2c44', null);
  p.r(6, 4 + b, 12, 1, C.cy);                                             // headband
  p.r(11, 6 + b, 2, 3, C.ink).r(15, 6 + b, 2, 3, C.ink).p(11, 6 + b, C.white).p(15, 6 + b, C.white);
  p.r(13, 10 + b, 3, 1, C.sk1);
  p.b(17, 10 + b, 8, 5, C.n5, C.n6, C.n4).b(18, 14 + b, 8, 7, C.n4, C.n5, C.n3).r(19, 15 + b, 2, 2, C.org).p(19, 15 + b, C.yel3).r(20, 20 + b, 5, 1, C.n2).r(23, 16 + b, 1, 4, C.n2);
});
defSprite('ansel', 24, 25, (p, q) => {
  const b = q.bob, d = [0, -1, -1, 0][q.f];
  legs(p, 7, 11, 21, 4, '#241a3d', C.n1, q, 3);
  p.r(5, 12 + b, 11, 11 - b, C.pu1).r(5, 12 + b, 2, 10 - b, C.pu).r(14, 12 + b, 2, 11 - b, '#331468').r(4, 20, 2, 3, C.pu1).r(15, 20, 2, 3, '#331468');
  p.r(9, 13 + b, 1, 9 - b, C.cy1).r(6, 16 + b, 9, 1, '#331468');
  p.b(4, 3 + b, 14, 10, C.pu1, C.pu, '#331468', 2).r(6, 1 + b, 9, 2, C.pu1).r(4, 0 + b, 5, 2, C.pu1).r(4, 0 + b, 4, 1, C.pu).r(7, 2 + b, 7, 1, C.pu);
  p.b(9, 5 + b, 8, 7, C.ink, null, null).r(12, 7 + b, 3, 3, C.cy).r(13, 7 + b, 1, 3, C.cy3);
  p.b(18, 10 + d, 6, 6, C.white, null, C.n6, 0).p(19, 11 + d, C.red2).p(22, 14 + d, C.red2).p(20, 12 + d, C.red2).p(21, 13 + d, C.red2); // die
});

/* ---------- Floor 1: Gutter Market ---------- */
defSprite('skitter', 17, 13, (p, q) => {
  const k = q.f % 2;
  for (const [x, s] of [[2, 0], [6, 1], [10, 0], [14, 1]]) p.l(x, 8, x + (s ^ k ? 1 : -1), 12, C.n5);
  p.b(1, 2, 14, 8, C.n4, C.n6, C.n3, 3).r(4, 1, 8, 1, C.n5).r(3, 5, 4, 1, C.org1).r(4, 8, 6, 1, C.n2).p(5, 3, C.yel);
  p.b(9, 4, 6, 4, C.red1, null, null).r(10, 5, 4, 2, C.red2).p(12, 5, C.white);
  p.l(13, 2, 16, 0, C.n5);
});
defSprite('bruiser', 30, 27, (p, q) => {
  const b = q.bob;
  legs(p, 7, 13, 22, 5, '#3a2a48', C.n1, q, 5);
  p.b(3, 9 + b, 19, 14 - b, '#6a4a7c', '#9470a6', '#432c56', 2).r(6, 19, 14, 2, C.n1).r(12, 19, 3, 2, C.yel);
  p.b(8, 1 + b, 12, 10, C.sk2, C.sk3, C.sk1, 2).r(8, 1 + b, 12, 3, C.n2).r(9, 0 + b, 4, 1, C.mg).r(8, 1 + b, 3, 2, C.mg);
  p.r(13, 5 + b, 6, 2, C.ink).r(14, 5 + b, 1, 1, C.red3).r(17, 5 + b, 1, 1, C.red3).r(13, 8 + b, 5, 1, C.sk1);
  p.b(20, 7 + b, 9, 17, C.yel, C.yel3, C.yel1);                            // barrier
  for (let i = 0; i < 5; i++) p.l(21, 11 + i * 4 + b, 27, 5 + i * 4 + b + 3, C.n1, 1);
  p.r(20, 7 + b, 9, 1, C.n5).r(20, 23 + b, 9, 1, C.n4).r(22, 14 + b, 5, 3, C.white).r(23, 15 + b, 3, 1, C.red2);
});
defSprite('fusekid', 18, 19, (p, q) => {
  const b = q.bob, on = q.f === 0 || q.f === 2;
  legs(p, 7, 11, 16, 3, '#2c3a5c', C.org, q, 3);
  p.b(0, 7 + b, 7, 9, '#5b6b2f', '#8ea04a', '#3b461d').r(1, 10 + b, 5, 1, C.n1).r(2, 5 + b, 2, 2, C.n5).p(3, 4 + b, on ? C.yel3 : C.red2).p(3, 3 + b, on ? C.org : null || C.red1).r(2, 12 + b, 3, 2, on ? C.red3 : C.red1);
  p.b(6, 11 + b, 9, 6 - b, C.mg1, C.mg, '#5c0b42');
  p.b(5, 2 + b, 12, 10, C.sk3, null, C.sk2, 2).b(4, 0 + b, 13, 5, C.grn, C.grn3, C.grn1, 2).r(14, 4 + b, 4, 1, C.grn1);
  p.r(10, 6 + b, 2, 3, C.ink).r(14, 6 + b, 2, 3, C.ink).p(10, 6 + b, C.white).p(14, 6 + b, C.white).r(11, 10 + b, 4, 1, C.red1);
});
defSprite('leech', 20, 24, (p, q) => {
  const s = [0, 1, 0, -1][q.f];
  p.b(3, 19, 13, 5, C.mg1, C.mg, '#5c0b42', 2).b(6 + s, 12, 9, 8, C.mg1, C.mg, '#5c0b42', 1).b(4 - s, 6, 11, 8, C.mg1, C.mg, '#5c0b42', 1);
  p.r(6, 21, 8, 1, C.mg3).r(9 + s, 14, 2, 5, C.mg3).r(7 - s, 8, 2, 5, C.mg3);
  p.b(5 + s, 0, 13, 9, C.mg, C.mg3, C.mg1, 2).b(10 + s, 2, 8, 6, C.ink, null, null, 1);
  p.p(11 + s, 2, C.white).p(13 + s, 2, C.white).p(15 + s, 2, C.white).p(12 + s, 7, C.white).p(14 + s, 7, C.white).r(12 + s, 4, 4, 2, C.red2);
  p.r(6 + s, 3, 2, 2, C.cy3).p(6 + s, 3, C.white);
});

/* ---------- Floor 2: The Kilnworks ---------- */
defSprite('hound', 31, 20, (p, q) => {
  const k = q.run >= 0 ? q.run : (q.f % 2 ? 0 : -1), a = k === 0 ? 1 : k === 2 ? -1 : 0;
  for (const [x, s] of [[5, 1], [9, -1], [18, 1], [22, -1]]) p.r(x + a * s, 13, 3, 7, x % 2 ? C.n3 : C.n4).r(x + a * s, 19, 4, 1, C.n6);
  p.b(3, 6, 22, 9, C.n3, C.n5, C.n2, 2).r(1, 5, 3, 2, C.n4).p(0, 4, C.org);
  for (let i = 0; i < 5; i++) p.r(5 + i * 4, 4 + (i + q.f) % 2, 2, 3, i % 2 ? C.org : C.yel).p(5 + i * 4, 3 + (i + q.f) % 2, C.org3);
  p.r(7, 9, 14, 1, C.org1).r(8, 9, 3, 1, C.org);
  p.b(20, 3, 11, 8, C.n4, C.n6, C.n3, 2).r(21, 1, 2, 3, C.n4).r(24, 0, 2, 4, C.n4).r(25, 5, 3, 2, C.yel).p(26, 5, C.white).r(24, 9, 7, 2, C.n2).p(26, 9, C.white).p(28, 9, C.white).p(30, 9, C.white);
});
defSprite('turret', 32, 24, (p, q) => {
  const o = q.f === 1 ? -1 : 0;
  p.l(12, 13, 4, 23, C.n5, 2).l(13, 13, 21, 23, C.n4, 2).l(13, 13, 13, 22, C.n3, 2).r(2, 23, 5, 1, C.n6).r(19, 23, 5, 1, C.n6).r(12, 23, 4, 1, C.n6);
  p.b(4 + o, 4, 16, 11, '#8a3d22', C.org, C.org1, 2).r(6 + o, 7, 8, 1, C.yel).r(6 + o, 9, 8, 1, C.yel).p(6 + o, 5, C.n1).p(16 + o, 12, C.n1);
  p.b(19 + o, 6, 13, 5, C.n4, C.n6, C.n3, 0).r(29 + o, 5, 3, 7, C.n5).r(31 + o, 7, 1, 3, q.f === 1 ? C.yel3 : C.ink);
  p.b(9 + o, 0, 7, 5, C.n3, C.n5, C.n2).r(12 + o, 1, 3, 2, C.red2).p(13 + o, 1, C.white);
});
defSprite('crane', 42, 33, (p, q) => {
  const b = q.bob;
  legs(p, 13, 21, 26, 7, C.n3, C.n1, q, 6);
  p.b(10, 9 + b, 20, 18 - b, '#a8781f', C.yel, '#6e4a10', 3).r(13, 14 + b, 14, 3, C.n1); for (let i = 0; i < 5; i++) p.r(14 + i * 3, 14 + b, 1, 3, C.yel);
  p.r(14, 21 + b, 12, 2, '#6e4a10');
  p.b(17, 2 + b, 9, 8, C.n4, C.n6, C.n3, 2).r(20, 5 + b, 6, 2, C.red2).p(24, 5 + b, C.white).r(18, 0 + b, 2, 3, C.org);
  const claw = (x, y, s) => { p.b(x, y, 9, 8, C.n4, C.n5, C.n2, 2); p.r(x + (s > 0 ? 5 : 0), y + 7, 4, 6, C.n5).r(x + (s > 0 ? 0 : 5), y + 7, 3, 5, C.n5).r(x + (s > 0 ? 4 : 1), y + 12, 3, 2, C.n6); };
  p.l(11, 12 + b, 5, 15 + b, C.n5, 3).l(29, 12 + b, 34, 14 + b, C.n5, 3);
  claw(0, 14 + b, -1); claw(33, 13 + b, 1);
});
defSprite('nurse', 27, 25, (p, q) => {
  const b = q.bob;
  p.r(5, 21, 4, 4, C.n4).r(13, 21, 4, 4, C.n4).r(4, 24, 6, 1, C.n6).r(12, 24, 6, 1, C.n6);
  p.b(2, 9 + b, 17, 13 - b, C.white, null, C.n6, 1).r(3, 19, 15, 1, C.n6);
  p.r(8, 11 + b, 3, 8, C.red2).r(5, 13 + b, 9, 3, C.red2).r(8, 11 + b, 2, 1, C.red3);
  p.b(4, 0 + b, 14, 10, C.n6, C.white, C.n5, 2).b(7, 3 + b, 11, 5, C.n1, null, null).r(9, 4 + b, 2, 2, C.grn).r(14, 4 + b, 2, 2, C.grn).r(9, 1 + b, 4, 1, C.red2);
  p.r(18, 12 + b, 3, 3, C.n5).b(20, 11 + b, 5, 5, C.cy3, null, C.cy, 0).r(21, 12 + b, 3, 3, C.grn).r(25, 13 + b, 2, 1, C.white);
});

/* ---------- Floor 3: The Count Room ---------- */
defSprite('valet', 25, 29, (p, q) => {
  const b = q.bob;
  legs(p, 6, 10, 22, 7, C.n1, C.n5, q, 3);
  p.r(3, 18 + b, 3, 6, C.red1).r(4, 11 + b, 11, 9, C.red1).r(4, 11 + b, 1, 12, C.red2).r(9, 11 + b, 4, 7, C.white).r(10, 12 + b, 2, 2, C.ink).p(10, 15 + b, C.yel).p(10, 17 + b, C.yel);
  p.b(4, 1 + b, 12, 11, C.n6, C.white, C.n5, 2).r(4, 0 + b, 11, 3, C.n1).r(4, 2 + b, 3, 4, C.n1).r(10, 5 + b, 2, 2, C.pu).r(14, 5 + b, 2, 2, C.pu).r(10, 9 + b, 5, 1, C.n4);
  p.r(14, 13 + b, 4, 2, C.red1).r(15, 12 + b, 10, 1, C.yel).r(16, 13 + b, 8, 1, C.yel1);
  p.r(17, 9 + b, 3, 1, C.red2).r(17, 10 + b, 3, 1, C.white).r(17, 11 + b, 3, 1, C.red2).r(21, 10 + b, 3, 1, C.cy).r(21, 11 + b, 3, 1, C.white).r(21, 8 + b, 3, 2, C.cy1);
});
defSprite('auditor', 24, 30, (p, q) => {
  const b = q.bob, s = q.f;
  legs(p, 7, 12, 24, 6, C.n2, C.n5, q, 3);
  p.b(5, 14 + b, 13, 11 - b, C.n2, C.n4, C.n1, 1).r(11, 14 + b, 2, 9, C.white).r(11, 15 + b, 1, 6, C.yel).r(4, 16 + b, 2, 8, C.n2).r(17, 16 + b, 2, 7, C.n2).b(17, 20 + b, 6, 7, C.sk3, C.white, C.sk2, 0).r(18, 22 + b, 4, 1, C.sk1).r(18, 24 + b, 3, 1, C.red2);
  p.b(2, 0 + b, 19, 14, C.yel, C.yel3, C.yel1, 0).r(4, 2 + b, 15, 10, C.cy).r(4, 2 + b, 15, 3, C.cy3);
  for (let i = 0; i < 8; i++) { const x = 5 + ((i + s * 2) % 13); p.p(x, 10 - i + b, C.white); if (x < 17) p.p(x + 1, 10 - i + b, C.white); }
});
defSprite('choir', 32, 29, (p, q) => {
  const b = q.f;
  p.b(4, 12, 24, 17, '#7a1230', C.red2, '#4a0a20', 2).r(2, 22, 28, 7, '#7a1230').r(2, 22, 1, 7, C.red2).r(2, 28, 28, 1, C.yel).r(15, 14, 2, 14, C.yel).r(8, 18, 1, 10, '#4a0a20').r(23, 18, 1, 10, '#4a0a20');
  [[1, 7, 0], [11, 1, 1], [21, 6, 2]].forEach(([x, y, i]) => { const o = (b + i) % 4 === 1 ? 1 : 0; p.b(x, y + o, 10, 9, C.sk3, C.white, C.sk2, 2).r(x, y + o, 10, 3, '#4a0a20').r(x + 5, y + 4 + o, 1, 2, C.ink).r(x + 8, y + 4 + o, 1, 2, C.ink).r(x + 5, y + 7 + o, 3, (b + i) % 3 ? 1 : 2, C.red1); const f = (b + i) % 2; p.r(x + 3, y - 2 + o, 3, 2, C.org).p(x + 3 + f, y - 3 + o, C.yel); });
});
defSprite('golem', 40, 36, (p, q) => {
  const b = q.bob, brick = (x, y, w, h) => { p.r(x, y, w, h, C.yel); for (let j = 0; j < h; j += 4) { p.r(x, y + j, w, 1, C.yel3); p.r(x, y + j + 3, w, 1, C.yel1); for (let i = (j / 4 % 2) * 3; i < w; i += 6) p.r(x + i, y + j + 1, 1, 2, C.yel1); } };
  brick(9, 28, 8, 8); brick(22, 28, 8, 8); brick(6, 12 + b, 28, 16); brick(0, 14 + b, 8, 16); brick(32, 13 + b, 8, 16);
  p.b(13, 1 + b, 15, 12, C.yel1, C.yel, '#6e4a10', 2).r(18, 5 + b, 10, 3, C.ink).r(19, 5 + b, 2, 2, C.red2).r(25, 5 + b, 2, 2, C.red2).r(18, 10 + b, 8, 1, C.ink);
  p.b(15, 16 + b, 10, 8, C.red1, C.red2, null, 1).r(19, 17 + b, 2, 6, C.white).r(17, 18 + b, 6, 1, C.white).r(17, 21 + b, 6, 1, C.white);
});

/* ---------- Elites ---------- */
defSprite('marla', 36, 36, (p, q) => {
  const b = q.bob;
  legs(p, 11, 16, 28, 8, '#2b2f52', C.sk2, q, 4);
  p.r(7, 15 + b, 16, 14 - b, '#5a2e35').r(7, 15 + b, 2, 16 - b, C.sk2).r(5, 24 + b, 4, 8 - b, '#5a2e35').r(20, 24 + b, 4, 8 - b, '#3d1c24').r(13, 16 + b, 5, 10, '#d9c9a8').r(10, 24 + b, 12, 2, C.n1).r(15, 24 + b, 3, 2, C.yel);
  p.b(9, 6 + b, 13, 10, C.sk3, null, C.sk2, 2).r(9, 7 + b, 4, 9, C.red2).r(7, 10 + b, 3, 8, C.red2).r(14, 9 + b, 8, 2, C.ink).r(18, 9 + b, 2, 1, C.red3).r(16, 13 + b, 4, 1, C.red1);
  p.b(2, 5 + b, 27, 3, '#3d1c24', C.sk2, null, 1).b(9, 0 + b, 13, 6, '#5a2e35', C.sk2, null, 1).r(9, 4 + b, 13, 1, C.yel);
  p.l(24, 34, 32, 2, C.n5, 2).l(26, 34, 34, 2, C.n4, 2).r(22, 26 + b, 5, 8, C.sk1).b(21, 20 + b, 6, 4, C.sk3, null, C.sk2);
});
defSprite('switchman', 30, 40, (p, q) => {
  const b = q.bob, g = q.f < 2;
  legs(p, 9, 15, 30, 10, C.n3, C.n6, q, 4);
  p.b(6, 16 + b, 17, 16 - b, C.org, C.org3, C.org1, 1).r(6, 21 + b, 17, 2, C.yel3).r(6, 27 + b, 17, 2, C.yel3).r(13, 17 + b, 2, 14, C.org1);
  p.r(3, 18 + b, 4, 12, C.n4).r(22, 18 + b, 4, 11, C.n4).r(25, 6 + b, 2, 26, C.n5).b(22, 2 + b, 8, 6, C.red2, C.red3, C.red1, 0).r(23, 4 + b, 6, 2, C.white);
  p.r(12, 14 + b, 5, 3, C.n4).b(8, 0 + b, 13, 15, C.n1, C.n4, C.n2, 1);
  p.e(14, 4 + b, 3, 3, g ? C.red1 : C.red2).e(14, 11 + b, 3, 3, g ? C.grn : C.grn1).p(13, g ? 10 + b : 3 + b, C.white);
});
defSprite('under', 24, 25, (p, q) => {
  const b = q.bob; const k = '#171226';
  legs(p, 7, 12, 20, 5, k, k, q, 4);
  p.b(5, 12 + b, 13, 9 - b, k, '#2f2550', null).b(3, 1 + b, 17, 12, k, '#2f2550', null, 3).r(11, 6 + b, 2, 3, C.white).r(16, 6 + b, 2, 3, C.white).r(11, 10 + b, 7, 1, C.red2).p(10, 9 + b, C.red2).p(18, 9 + b, C.red2);
  p.b(19, 14 + b, 5, 5, C.white, null, null, 0).p(21, 16 + b, C.ink);
}, { outline: '#f2f6ff' });

/* ---------- Bosses ---------- */
defSprite('ampere', 66, 60, (p, q) => {
  const b = q.bob, k = q.f % 2;
  for (const [x0, x1, x2] of [[26, 12, 4], [30, 22, 18], [38, 44, 48], [42, 54, 62]]) { p.l(x0, 38 + b, x1, 46 + (k ? 1 : 0), C.n4, 2).l(x1, 46 + (k ? 1 : 0), x2, 58, C.n5, 2).r(x2 - 2, 58, 6, 2, C.yel); p.p(x1, 46, C.cy3); }
  p.b(24, 24 + b, 20, 17, '#1a7a86', '#35b3b6', '#0f4a57', 3).r(26, 34 + b, 16, 2, C.yel).r(33, 25 + b, 2, 15, '#0f4a57').r(28, 37 + b, 3, 3, C.cy).r(37, 37 + b, 3, 3, C.cy);
  p.b(26, 14 + b, 17, 13, C.sk3, C.white, C.sk2, 3).b(24, 12 + b, 20, 6, C.n6, C.white, C.n5, 2).b(22, 13 + b, 6, 6, C.n6, C.white, C.n5, 2);
  p.r(33, 19 + b, 4, 3, C.ink).r(39, 19 + b, 4, 3, C.ink).r(34, 20 + b, 2, 1, C.cy).r(40, 20 + b, 2, 1, C.cy).r(37, 20 + b, 2, 1, C.ink).r(35, 24 + b, 6, 1, C.red2);
  // parasol
  p.r(47, 8 + b, 2, 30, C.n5).b(44, 27 + b, 7, 6, C.sk3, null, C.sk2);
  for (let i = 0; i < 11; i++) { const w = [6, 18, 28, 36, 42, 48, 52, 56, 58, 60, 60][i]; p.r(34 - w / 2, i + b, w, 1, C.mg); for (let s = 0; s < 4; s++) p.r(34 - w / 2 + (s * 2 + 1) * w / 8, i + b, Math.ceil(w / 8), 1, C.mg3); }
  for (let i = 0; i < 6; i++) { p.r(5 + i * 10, 11 + b, 5, 2, i % 2 ? C.mg : C.mg3); p.r(6 + i * 10, 13 + b, 2, 2, (i + q.f) % 3 ? C.cy : C.yel3); }
});
defSprite('kiln', 72, 62, (p, q) => {
  const b = q.bob, fl = q.f;
  p.b(20, 50, 12, 12, C.n3, C.n5, C.n2).b(40, 50, 12, 12, C.n3, C.n5, C.n2).r(18, 60, 15, 2, C.n5).r(39, 60, 15, 2, C.n5);
  p.r(22, 0 + b, 6, 14, C.n3).r(44, 2 + b, 6, 12, C.n3).r(21, 0 + b, 8, 2, C.org).r(43, 2 + b, 8, 2, C.org).r(23, 0, 3, 1, C.yel);
  p.b(15, 12 + b, 42, 40, '#8a3d22', C.org, '#4a1c14', 5).r(17, 18 + b, 38, 2, '#4a1c14').r(17, 46 + b, 38, 2, '#4a1c14');
  for (const [x, y] of [[19, 15], [51, 15], [19, 48], [51, 48]]) p.r(x, y + b, 2, 2, C.yel);
  p.b(24, 27 + b, 25, 18, C.ink, null, null, 3); // furnace mouth
  for (let i = 0; i < 11; i++) { const h = 4 + ((i * 7 + fl * 5) % 9); p.r(26 + i * 2, 44 - h + b, 2, h, C.red2).r(26 + i * 2, 45 - Math.floor(h * 0.7) + b, 2, Math.floor(h * 0.7) - 1, C.org).r(26 + i * 2, 45 - Math.floor(h * 0.35) + b, 2, Math.floor(h * 0.35), C.yel); }
  for (let i = 0; i < 5; i++) p.r(26 + i * 5, 27 + b, 2, 18, C.n3);
  p.r(27, 21 + b, 7, 4, C.yel3).r(39, 21 + b, 7, 4, C.yel3).r(31, 22 + b, 3, 3, C.red2).r(43, 22 + b, 3, 3, C.red2).l(25, 18 + b, 34, 20 + b, C.ink, 2).l(48, 18 + b, 39, 20 + b, C.ink, 2);
  const arm = (x0, y0, x1, y1, hc) => { p.l(x0, y0 + b, x1, y1 + b, C.n4, 4).b(x1 - 5, y1 + b - 3, 11, 9, C.n4, C.n6, C.n3, 2).b(x1 - 5, y1 + b - 7, 11, 5, hc, C.white, null, 2).r(x1 - 6, y1 + b - 3, 13, 1, hc); };
  arm(16, 24, 7, 18, C.yel); arm(17, 38, 7, 44, C.cy); arm(55, 28, 64, 24, C.red2);
});
defSprite('house', 80, 68, (p, q) => {
  const b = q.bob, a = q.f;
  p.e(40, 27, 27, 27, C.yel1).e(40, 27, 25, 25, C.yel).e(40, 27, 23, 23, C.ink);
  for (let i = 0; i < 48; i++) { const t = (i + a * 0.75) / 48 * Math.PI * 2, seg = Math.floor(i / 3) % 2; for (let r = 16; r < 23; r++) p.r(40 + Math.cos(t) * r, 27 + Math.sin(t) * r, 2, 2, i === 0 || i === 1 ? C.grn : seg ? C.red2 : C.n1); }
  p.e(40, 27, 15, 15, C.yel1).e(40, 27, 14, 14, C.pu1);
  p.b(22, 40, 37, 28, C.n1, C.n4, null, 6).r(37, 42, 7, 26, C.white).r(33, 41, 6, 10, C.n2).r(43, 41, 6, 10, C.n2).r(38, 44 + 0, 5, 4, C.red2).r(40, 48, 1, 14, C.red1).r(28, 50, 3, 3, C.yel);
  p.b(29, 14 + b, 23, 27, C.white, null, C.n6, 7).r(33, 25 + b, 6, 1, C.n5).r(43, 25 + b, 6, 1, C.n5).r(34, 26 + b, 4, 3, a === 3 ? C.white : C.ink).r(44, 26 + b, 4, 3, a === 3 ? C.white : C.ink).r(35, 26 + b, 2, 2, C.red2).r(45, 26 + b, 2, 2, C.red2).r(37, 35 + b, 8, 1, C.n4);
  const glove = (x, y, s) => { p.b(x, y, 12, 10, C.white, null, C.n6, 2); for (let i = 0; i < 3; i++) p.r(x + (s > 0 ? 9 : -3), y + 1 + i * 3, 6, 2, C.white); p.r(x + 3, y - 3, 3, 4, C.white).r(x + (s > 0 ? 0 : 10), y + 2, 2, 6, C.yel); };
  glove(4, 44 + (a % 2), -1); glove(64, 42 - (a % 2) + 1, 1);
  p.r(0, 40 + (a % 2), 5, 5, C.red2).p(2, 42 + (a % 2), C.white).r(74, 38, 5, 5, C.red2).p(75, 39, C.white).p(77, 41, C.white);
});

/* ---------- People and props ---------- */
defSprite('mags', 26, 31, (p, q) => {
  const b = q.bob;
  p.b(3, 16 + b, 19, 15 - b, '#7b3fa0', C.pu3, C.pu1, 2).r(12, 17 + b, 2, 13, C.pu1).r(7, 20 + b, 3, 3, C.yel).r(16, 22 + b, 3, 3, C.cy).r(2, 24, 21, 1, C.pu1);
  p.b(6, 8 + b, 14, 11, C.sk2, C.sk3, C.sk1, 2).r(6, 8 + b, 13, 3, C.grn).r(5, 10 + b, 3, 7, C.grn).r(12, 12 + b, 2, 3, C.ink).r(16, 12 + b, 2, 3, C.ink).p(12, 12 + b, C.white).p(16, 12 + b, C.white).r(12, 16 + b, 4, 1, C.red1);
  p.b(7, 2 + b, 12, 7, C.n5, C.n6, C.n3, 1).r(7, 0 + b, 3, 3, C.n5).r(16, 0 + b, 3, 3, C.n5).r(12, 4 + b, 2, 2, C.cy).r(16, 4 + b, 2, 2, C.cy).l(5, 7 + b, 3, 3 + (q.f % 2) + b, C.n5);
});
defSprite('chest', 18, 15, (p, q) => { p.b(0, 3, 18, 12, '#a65b45', C.sk3, C.sk1, 1).r(0, 7, 18, 2, C.sk1).r(2, 3, 2, 12, C.yel).r(14, 3, 2, 12, C.yel).b(7, 6, 4, 5, C.yel3, null, C.yel1, 0).p(9, 8, C.ink); });
defSprite('chestopen', 18, 17, (p) => { p.b(0, 0, 18, 6, '#a65b45', C.sk3, C.sk1, 1).r(2, 0, 2, 6, C.yel).r(14, 0, 2, 6, C.yel).r(1, 6, 16, 3, C.ink).r(3, 7, 12, 1, C.yel).b(0, 8, 18, 9, '#a65b45', C.sk3, C.sk1, 1).r(2, 8, 2, 9, C.yel).r(14, 8, 2, 9, C.yel); });
defSprite('goldchest', 20, 17, (p, q) => { p.b(0, 2, 20, 15, C.n3, C.n5, C.n2, 2).r(0, 8, 20, 2, C.n1).r(2, 2, 3, 15, C.cy).r(15, 2, 3, 15, C.cy).b(7, 6, 6, 7, C.yel, C.yel3, C.yel1).r(9, 8, 2, 3, C.ink).r(8, 0, 4, 2, q.f % 2 ? C.cy3 : C.cy); });
defSprite('crate', 16, 17, (p) => { p.b(0, 0, 16, 7, '#c98a4b', '#eab576', null, 0).r(1, 3, 14, 1, '#8a5a2c').r(0, 7, 16, 10, '#a56a35').r(0, 7, 16, 1, '#6e431f').r(2, 9, 12, 6, '#8a5a2c').l(3, 14, 12, 9, '#c98a4b').r(0, 16, 16, 1, '#6e431f').r(0, 7, 2, 10, '#c98a4b').r(14, 7, 2, 10, '#6e431f'); });
defSprite('barrel', 14, 17, (p, q) => { p.b(0, 1, 14, 16, C.red2, C.red3, C.red1, 2).r(1, 5, 12, 1, C.red1).r(1, 12, 12, 1, C.red1).e(6.5, 2, 5, 1.6, C.red1).b(4, 7, 6, 5, C.yel, null, null, 1).r(6, 8, 2, 2, C.ink).p(6, 11, C.ink); });
defSprite('terminal', 20, 25, (p, q) => { p.b(3, 14, 14, 11, C.n3, C.n5, C.n2).r(5, 17, 10, 1, C.n1).r(5, 20, 10, 1, C.n1).b(0, 0, 20, 14, C.n4, C.n6, C.n3, 1).r(2, 2, 16, 9, C.ink); const s = q.f; for (let i = 0; i < 4; i++) p.r(3, 3 + i * 2, 3 + ((i * 5 + s * 3) % 11), 1, i % 2 ? C.grn : C.grn3); p.r(15, 12, 2, 1, s % 2 ? C.grn : C.grn1); });
defSprite('eventbox', 22, 30, (p, q) => { p.b(1, 6, 20, 24, C.pu1, C.pu, '#2b1058', 2).b(3, 9, 16, 12, C.ink, null, null, 1).r(4, 24, 5, 3, C.yel).r(12, 24, 6, 1, C.pu).r(12, 26, 6, 1, C.pu); p.b(4, 0, 14, 7, q.f % 2 ? C.mg : C.mg1, C.mg3, null, 1); const y = 11 + (q.f % 2); p.r(9, y, 4, 1, C.yel3).r(12, y + 1, 2, 2, C.yel3).r(10, y + 3, 2, 2, C.yel3).r(10, y + 6, 2, 2, C.yel3); });
defSprite('station', 24, 27, (p, q) => { p.b(2, 0, 20, 27, C.n2, C.n4, C.n1, 3).r(5, 3, 14, 19, C.grn1).r(5, 3 + ((q.f * 5) % 19), 14, 2, C.grn).r(10, 8, 4, 9, C.grn3).r(7, 11, 10, 3, C.grn3).r(4, 24, 16, 1, C.grn); });
defSprite('stand', 34, 26, (p, q) => { p.r(1, 14, 32, 12, '#7b3fa0').r(1, 14, 32, 2, C.pu3).r(1, 25, 32, 1, C.pu1).r(4, 18, 6, 5, C.pu1).r(13, 18, 8, 5, C.pu1).r(24, 18, 6, 5, C.pu1).p(6, 20, C.cy).p(16, 20, C.yel).p(26, 20, C.mg); p.b(3, 9, 6, 5, C.cy, C.cy3, null, 1).b(12, 10, 5, 4, C.red2, C.red3, null, 1).b(20, 8, 4, 6, C.grn, C.grn3, null, 1).b(26, 9, 5, 5, C.yel, C.yel3, null, 1); });
defSprite('lift', 34, 34, (p, q) => { p.b(0, 0, 34, 34, C.n3, C.n5, C.n2, 2).r(3, 6, 28, 28, C.ink).r(4, 7, 12, 27, C.n5).r(18, 7, 12, 27, C.n5).r(4, 7, 1, 27, C.n6).r(18, 7, 1, 27, C.n6).r(16, 7, 2, 27, C.yel).r(7, 14, 6, 9, C.n4).r(21, 14, 6, 9, C.n4); p.r(14, 2, 6, 3, q.f % 2 ? C.grn : C.grn3); });
defSprite('cart', 34, 30, (p, q) => { p.r(3, 6, 2, 16, C.n5).r(29, 6, 2, 16, C.n5); for (let i = 0; i < 8; i++) p.r(1 + i * 4, 0, 4, 7, i % 2 ? C.white : C.red2).r(1 + i * 4, 7, 4, 1, i % 2 ? C.n6 : C.red1); p.b(1, 17, 32, 10, '#a65b45', C.sk3, C.sk1, 1).e(8, 28, 2, 2, C.n1).e(26, 28, 2, 2, C.n1).b(5, 13, 8, 5, C.n4, C.n6, null).b(18, 14, 7, 4, C.white, null, C.n6).p(8 + (q.f % 2), 11, C.white).p(9 - (q.f % 2), 9, C.n6); });
defSprite('rack', 18, 28, (p, q) => { p.b(0, 0, 18, 28, C.n2, C.n4, C.n1, 1); for (let i = 0; i < 6; i++) { p.r(2, 3 + i * 4, 14, 3, C.n1); for (let k = 0; k < 4; k++) p.p(3 + k * 2, 4 + i * 4, (i * 3 + k + q.f) % 4 ? (k % 2 ? C.cy : C.grn) : C.n3); p.r(12, 4 + i * 4, 3, 1, C.org); } });
defSprite('table', 30, 18, (p, q) => { p.r(4, 10, 3, 8, C.sk1).r(23, 10, 3, 8, C.sk1).b(0, 0, 30, 12, C.yel1, C.yel, null, 3).b(2, 1, 26, 9, C.grn1, C.grn, null, 3).r(7, 3, 3, 2, C.white).r(12, 4, 3, 2, C.white).r(19, 3, 3, 3, C.red2).r(23, 4, 2, 2, C.cy); });
defSprite('plant', 14, 20, (p) => { p.b(3, 13, 9, 7, C.white, null, C.n6).l(7, 13, 2, 4, C.grn1, 2).l(7, 13, 11, 3, C.grn, 2).l(7, 13, 7, 0, C.grn, 2).l(7, 12, 0, 9, C.grn1, 2).l(7, 12, 12, 8, C.grn1, 2); });

const HERO_IDS = ['tavi', 'brickell', 'ansel'];
