/* Quick checks: node tools/test.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = ['util', 'data', 'battle'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8').replace("'use strict';", '')).join('\n');
const ctx = { console, setTimeout, Math, Promise }; vm.createContext(ctx);
vm.runInContext(src + '\nthis.G={RNG,Battle,CARDS,ENEMIES,GROUPS,HEROES,RELICS,STATUS,TAGS,GUNS,DRINKS,JOBS,FIELD,cardDef,cardText,dMin,dMax,dAvg};', ctx);
const { RNG, Battle, CARDS, ENEMIES, GROUPS, HEROES, RELICS, STATUS, GUNS, DRINKS, JOBS, FIELD, cardDef, cardText, dMin, dMax } = ctx.G;
const mk = hero => ({ hp: HEROES[hero].hp, max: HEROES[hero].hp, deck: HEROES[hero].deck.map(id => ({ id })), relics: [HEROES[hero].relic], floor: 1, stakes: 'std' });

// every card, base and upgraded, has valid dice and readable text
for (const id in CARDS) for (const up of [0, 1]) { const c = { id, up }, d = cardDef(c); assert(d.n, id); if (d.ty !== 'prog') assert(d.cl && dMin(d.cl) <= dMax(d.cl), id + ' clash dice'); assert(!/undefined|NaN/.test(cardText(c)), id + ': ' + cardText(c)); }
// every enemy named in a group exists, and every starting deck and implant is real
for (const f in GROUPS) for (const k in GROUPS[f]) for (const g of GROUPS[f][k]) for (const id of [].concat(g)) assert(ENEMIES[id], id);
for (const h in HEROES) { assert(RELICS[HEROES[h].relic]); HEROES[h].deck.forEach(id => assert(CARDS[id], id)); }

// every card has a picture and an animation of its own, and every enemy that attacks has one too
{ const rd = f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), art = rd('art') + rd('cardart'), mv = rd('moves'), g = {}; vm.createContext(g); vm.runInContext('class BattleView {} const FxView = {}, rnd = () => 0, sprite = () => ({});' + mv.replace("'use strict';", '') + ';this.M={ANIM,ACTS,GUARDS,CASTS,FOE_ANIM,BY_ANIM}', g); const { ANIM, ACTS, GUARDS, CASTS, FOE_ANIM, BY_ANIM } = g.M;
  for (const id in CARDS) { const d = CARDS[id], a = ANIM[id], hits = (d.fx || []).some(f => f[1] === 'dmg'); assert(new RegExp('^ +' + d.art + ': d =>', 'm').test(art), id + ' has no picture'); assert(a, id + ' has no animation'); assert(({ atk: ACTS, def: GUARDS, prog: hits ? ACTS : CASTS })[d.ty][a.k], id + ': no routine ' + a.k); }
  for (const e in ENEMIES) for (const m in ENEMIES[e].mv) if (ENEMIES[e].mv[m].d) { const T = FOE_ANIM[e], a = T && (T[m] || T._); assert(a && ACTS[a.k], e + '.' + m + ' has no animation'); } for (const k in BY_ANIM) assert(ACTS[BY_ANIM[k].k], k); }
// each hero owns enough cards to build a run on, and shows three of them when picked
for (const h in HEROES) { const own = Object.keys(CARDS).filter(k => CARDS[k].h === h); assert(own.length >= 10 && [1, 2, 3].every(r => own.some(k => CARDS[k].ra === r)), h + ' pool'); assert(HEROES[h].sig.length === 3 && HEROES[h].sig.every(k => CARDS[k].h === h), h + ' sig'); }

// every gun leaves a real effect, every drink and contract has text, and every enemy has a shootout pattern
for (const k in GUNS) { const f = GUNS[k].fx; assert(GUNS[k].n && GUNS[k].t && STATUS[f[0]] && f[1] > 0, k + ' gun'); } for (const k in DRINKS) assert(DRINKS[k].n && DRINKS[k].t, k); for (const k in JOBS) assert(JOBS[k].t && JOBS[k].n, k);
{ const s = fs.readFileSync(path.join(__dirname, '../js/field.js'), 'utf8'), m = s.slice(s.indexOf('const FOE_MAP'), s.indexOf('};', s.indexOf('const FOE_MAP'))); for (const e in ENEMIES) assert(new RegExp('\\b' + e + ':').test(m), e + ' has no entry in FOE_MAP'); }

// speed ranges are sane, and a stopped enemy can always be reached by someone slower than it was
for (const h in HEROES) assert(HEROES[h].sp[0] <= HEROES[h].sp[1], h + ' speed'); for (const e in ENEMIES) assert(ENEMIES[e].sp && ENEMIES[e].sp[0] <= ENEMIES[e].sp[1], e + ' speed');
const start = async (hero, g, io, seed = 99) => { const b = new Battle(mk(hero), { group: g, start: 'normal', rng: new RNG(seed), io }); await b.begin(); return b; };
const card = (b, id) => { const c = { id }; b.hand.push(c); b.p.energy = 9; return c; };

(async () => {
  // the odds and the expected penalty shown before a clash match what the dice then do
  let worst = 0, off = 0, pairs = 0; const n = 4000;
  const match = async (hero, g, id, prep) => {
    let win = 0, keep = 0, take = 0, shown = null;
    for (let i = 0; i < n; i++) {
      let r = null; const b = await start(hero, g, async (t, d) => { if (t === 'clashEnd') r = d; return false; }); prep && prep(b);
      const c = card(b, id), foe = b.foes[0], it = foe.intents.find(x => !b.tagged(x, 'locked')); shown = b.preview(c, foe, it); b.rng = new RNG(i * 7919 + 13); await b.play(c, { foe, intent: it }); if (r.res === 'win') { win++; keep += r.mul; } else take += r.mul;
    }
    pairs++; worst = Math.max(worst, Math.abs(win / n - shown.win)); assert(Math.abs(shown.win + shown.lose - 1) < 1e-6, 'odds do not add up'); if (win > 400) off = Math.max(off, Math.abs(keep / win - shown.keep)); if (n - win > 400) off = Math.max(off, Math.abs(take / (n - win) - shown.takeKeep));
  };
  for (const [hero, g, id, prep] of [['tavi', ['bruiser'], 'jab'], ['tavi', ['crane'], 'needle'], ['tavi', ['choir'], 'storm'], ['brickell', ['crane'], 'riot'], ['brickell', ['golem'], 'holdline', b => { b.foes[0].st.interest = 2; }], ['ansel', ['leech'], 'rail'], ['ansel', ['valet'], 'magnum', b => { b.p.st.aim = 2; }],
    ['tavi', ['auditor'], 'drones'], ['tavi', ['house'], 'needle', b => { b.table = 'low'; }], ['brickell', ['valet'], 'duck', b => { b.p.st.corrupt = 2; b.foes[0].st.aim = 1; b.run.relics.push('knuckles', 'rail', 'temper'); }], ['ansel', ['house'], 'jab', b => { b.run.relics.push('tie'); }]]) await match(hero, g, id, prep);
  assert(worst < .03, 'odds are off by ' + worst); assert(off < .03, 'penalty is off by ' + off);

  // one die breaks per decided roll, always the loser's; the clash ends at zero; the winner's hit shrinks by what it lost
  for (let i = 0; i < 3000; i++) {
    let last = null, end = null, pow = null, block = 0, roll = 0; const b = await start('tavi', ['valet'], async (t, d) => {
      if (t === 'clashRoll') { assert(!last || last.na === d.na && last.nb === d.nb, 'dice changed without a break'); assert.strictEqual(d.A.v.length, d.na); assert.strictEqual(d.B.v.length, d.nb); roll++; last = { na: d.na, nb: d.nb }; }
      if (t === 'clashBreak') { const w = d.who === 'p'; assert.strictEqual(d.na, last.na - w); assert.strictEqual(d.nb, last.nb - !w); assert((d.A.total > d.B.total) === !w); last = { na: d.na, nb: d.nb }; }
      if (t === 'clashEnd') { end = d; assert(!last.na !== !last.nb, 'both or neither side out of dice'); } if (t === 'powRoll') pow = d; return false; }, i + 1);
    await b.play(card(b, 'needle'), { foe: b.foes[0], intent: b.foes[0].intents[0] }); assert(end && roll <= 40); if (end.res === 'win') { assert.strictEqual(end.mul, Math.max(.25, 1 - .25 * end.broke)); const raw = (pow.r.v.reduce((x, y) => x + y, 0) + pow.r.mod); assert.strictEqual(pow.r.total, Math.floor(raw * end.mul)); }
  }

  // speed: no direct attack unless you are strictly faster; clashing is always allowed; winning a clash slows the enemy
  let ok = 0, no = 0; for (let i = 0; i < 400; i++) {
    const b = await start('brickell', ['hound'], async () => false, i + 1), e = b.foes[0], c = card(b, 'jab'), fast = b.spd(b.p) > b.spd(e), hp = e.hp; assert.strictEqual(!!b.preview(c, e, null).slow, !fast);
    const did = await b.play(c, { foe: e }); assert.strictEqual(did, fast); fast ? ok++ : no++; if (!fast) { assert.strictEqual(e.hp, hp); assert(b.hand.includes(c)); assert(await b.play(c, { foe: e, intent: e.intents[0] })); }
  }
  assert(ok > 40 && no > 40, 'speed never mattered'); { const b = await start('brickell', ['hound'], async () => false); b.p.spd = 4; b.foes[0].spd = 4; assert(!b.canOpen(b.foes[0]), 'a tie is not faster'); b.foes[0].knock = 1; assert(b.canOpen(b.foes[0])); }
  // Iai is spent by the next katana Attack and only by that; Bleed bites after a hit and fades; Combo counts cards
  { const b = await start('tavi', ['bruiser'], async () => false); b.p.spd = 20; b.p.st = { iai: 3 }; const at = c => b.pDmgExtra(c, null, false).x, cut = card(b, 'cut'), bat = card(b, 'baton'); assert.strictEqual(at(cut) - at(bat), 9, 'Iai adds 3 a point'); await b.play(bat, { foe: b.foes[0] }); assert.strictEqual(b.p.st.iai, 3, 'other Attacks keep Iai'); await b.play(cut, { foe: b.foes[0] }); assert(!b.p.st.iai, 'Iai was not spent'); }
  { const b = await start('tavi', ['bruiser'], async () => false), f = b.foes[0]; b.p.spd = 20; f.hp = f.max = 500; await b.addStatus(f, 'bleed', 4, true); const h0 = f.hp, L = []; b.io = async (t, d) => { if (t === 'strike') L.push(d); return false; }; await b.play(card(b, 'baton'), { foe: f, intent: f.intents[0] }); assert(L.some(d => d.dot === 'bleed' && d.list[0].n === 4), 'Bleed did not bite'); assert.strictEqual(f.st.bleed, 3); assert(f.hp <= h0 - 4); }
  { const b = await start('rook', ['bruiser'], async () => false); b.p.spd = 20; const x = card(b, 'cross'), n0 = b.pDmgExtra(x, null, false).x; b.foes[0].hp = b.foes[0].max = 500; await b.play(card(b, 'lead'), { foe: b.foes[0] }); assert(b.pDmgExtra(x, null, false).x > n0, 'Combo did not grow'); }
  // what the shootout did carries into the battle
  { const go = async prep => { const b = new Battle(mk('tavi'), { group: ['bruiser'], start: 'normal', rng: new RNG(5), io: async () => false, prep }); await b.begin(); return b.foes[0]; }, a = await go(null), w = await go([{ cut: FIELD.wear, fx: ['burn', 5] }]); assert.strictEqual(a.max, w.max); assert(Math.abs(w.hp - a.hp * (1 - FIELD.wear)) <= 1, 'wear'); assert.strictEqual(w.st.burn, 5); }
  console.log(`ok: ${Object.keys(CARDS).length} cards, ${Object.keys(ENEMIES).length} enemies. Shown odds within ${(worst * 100).toFixed(1)} points and shown penalty within ${(off * 100).toFixed(1)} points of ${n} real clashes (${pairs} match-ups). Breaking dice and speed rules hold.`);
})().catch(e => { console.error(e.stack); process.exit(1); });
