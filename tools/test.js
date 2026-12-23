/* Quick checks: node tools/test.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = ['util', 'data', 'battle'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8').replace("'use strict';", '')).join('\n');
const ctx = { console, setTimeout, Math, Promise }; vm.createContext(ctx);
vm.runInContext(src + '\nthis.G={RNG,Battle,CARDS,ENEMIES,GROUPS,HEROES,RELICS,STATUS,TAGS,cardDef,cardText,dMin,dMax,dAvg};', ctx);
const { RNG, Battle, CARDS, ENEMIES, GROUPS, HEROES, RELICS, STATUS, cardDef, cardText, dMin, dMax } = ctx.G;
const mk = hero => ({ hp: HEROES[hero].hp, max: HEROES[hero].hp, deck: HEROES[hero].deck.map(id => ({ id })), relics: [HEROES[hero].relic], floor: 1, stakes: 'std' });

// every card, base and upgraded, has valid dice and readable text
for (const id in CARDS) for (const up of [0, 1]) { const c = { id, up }, d = cardDef(c); assert(d.n, id); if (d.ty !== 'prog') assert(d.cl && dMin(d.cl) <= dMax(d.cl), id + ' clash dice'); assert(!/undefined|NaN/.test(cardText(c)), id + ': ' + cardText(c)); }
// every enemy named in a group exists, and every starting deck and implant is real
for (const f in GROUPS) for (const k in GROUPS[f]) for (const g of GROUPS[f][k]) for (const id of [].concat(g)) assert(ENEMIES[id], id);
for (const h in HEROES) { assert(RELICS[HEROES[h].relic]); HEROES[h].deck.forEach(id => assert(CARDS[id], id)); }

(async () => {
  // the odds shown before a clash match what the dice then do
  let worst = 0, pairs = 0;
  for (const hero of Object.keys(HEROES)) for (const g of [['bruiser'], ['crane'], ['choir']]) {
    let win = 0, tie = 0, n = 6000, shown = null;
    for (let i = 0; i < n; i++) {
      let res = null; const b = new Battle(mk(hero), { group: g, start: 'normal', rng: new RNG(99), io: async (t, d) => { if (t === 'clashRoll') res = d.res; return false; } }); await b.begin();
      const c = b.hand.find(c => cardDef(c).cl && b.canPlay(c)), foe = b.foes[0], it = foe.intents.find(x => !b.tagged(x, 'locked')); if (!c || !it) { shown = null; break; }
      shown = b.preview(c, foe, it); b.rng = new RNG(i * 7919 + 13); await b.play(c, { foe, intent: it }); if (res === 'win') win++; if (res === 'tie') tie++;
    }
    if (!shown) continue; pairs++; worst = Math.max(worst, Math.abs(win / n - shown.win), Math.abs(tie / n - shown.tie));
  }
  assert(pairs >= 5, 'too few pairs compared'); assert(worst < .025, 'odds are off by ' + worst);
  console.log(`ok: ${Object.keys(CARDS).length} cards, ${Object.keys(ENEMIES).length} enemies, shown odds within ${(worst * 100).toFixed(1)} points of 6,000 real rolls (${pairs} match-ups)`);
})().catch(e => { console.error(e.message); process.exit(1); });
