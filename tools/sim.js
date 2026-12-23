/* Plays full runs without a screen to check balance: node tools/sim.js [runs] [mix|all|never] [low|std|high] [hero] [0|1|2 = how well the shootouts go] [districts, like 4,5,6; default: a random route] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['util', 'data', 'districts', 'battle'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8').replace("'use strict';", '')).join('\n');
const ctx = { console, setTimeout, Math, Promise }; vm.createContext(ctx);
vm.runInContext(src + '\nthis.G={RNG,Battle,CARDS,ENEMIES,GROUPS,ZONES,zonesAt,HEROES,RELICS,FIELD,GUNS,DRINKS,OWN,cardDef,dAvg,D,clamp};', ctx);
const { RNG, Battle, CARDS, ENEMIES, GROUPS, ZONES, zonesAt, HEROES, RELICS, FIELD, GUNS, DRINKS, OWN, cardDef, dAvg } = ctx.G;
const N = +process.argv[2] || 200, POLICY = process.argv[3] || 'mix';
const mid = r => r ? (r[0] + r[1]) / 2 : 0;

/* Greedy one-step bot: scores each legal play and takes the best. */
function best(b) {
  let bs = 0.6, bp = null; const inc = b.incoming(), need = (inc.lo + inc.hi) / 2, low = b.p.hp / b.p.max;
  const V = 1 + (low < 0.4 ? 0.8 : 0);
  for (const c of b.hand) {
    if (!b.canPlay(c)) continue; const d = cardDef(c), cost = d.c;
    let fxv = 0; for (const f of d.fx || []) { const e = b.alive()[0], w = f[0] === 'win' ? 0.6 : f[0] === 'crit' ? 0.15 : f[0] === 'lose' ? 0.35 : 1; const [, op, a, s, n] = f;
      if (op === 'st') fxv += w * n * ({ iai: b.hand.some(h => cardDef(h).bl) ? 3.4 : 2.6, bleed: 2, volt: 3.5, virus: 2.2, breach: 2.5, jammed: 2, wired: 3, corrupt: 1.2, aim: 1.4, slow: b.hand.some(h => cardDef(h).ty === 'atk') && e && !b.canOpen(e) ? 2 : .6, haste: b.alive().some(t => !b.canOpen(t)) && b.hand.some(h => cardDef(h).ty === 'atk') ? 3 : .5, edge: 4, brownout: 2.5 }[s] || 1) * (a === 'all' ? b.alive().length : 1);
      if (op === 'draw') fxv += w * 3 * a; if (op === 'en') fxv += w * 4 * a; if (op === 'hp') fxv += w * a * V; if (op === 'dmg') fxv += w * 5; if (op === 'inst') fxv += b.turn < 4 ? 9 : 2; if (op === 'mult') fxv += 1.5; if (op === 'sync') fxv += w * 2; }
    if (b.hand.some(h => h !== c && cardDef(h).per === 'combo' && cardDef(h).c + cost <= b.p.energy)) fxv += 2;
    const val = (e, it) => { const p = b.preview(c, e, it); if (p.slow) return -1; const kp = it ? p.keep : 1; let s = 0; const dealt = kp * (e ? Math.min(mid(p.deal), e.hp + 4) * (d.all ? b.alive().length * .9 : 1) + (mid(p.deal) * kp >= e.hp + e.block ? 6 + e.intents.length * 4 : 0) : 0);
      if (it) { const take = mid(p.take) || 5, open = !b.canOpen(e) && b.hand.some(h => h !== c && cardDef(h).ty === 'atk' && cardDef(h).c <= b.p.energy - cost) ? 2 : 0; s = p.win * (dealt + take * V + 2.5 + fxv + open) + p.lose * ((1 - p.takeKeep) * take * V - (d.ty === 'atk' ? 1.5 : 0)); if (d.ty === 'def') s += p.win * Math.min(mid(p.block) * kp, Math.max(0, need - take)) * V + p.lose * mid(p.block) / 2 * V; }
      else if (d.ty === 'atk') s = dealt + fxv; else if (d.ty === 'def') s = Math.min(mid(p.block), need + 1) * V + fxv; else s = fxv;
      return s / (cost + 0.6) * 1.6; };
    for (const e of b.alive()) { if (d.cl && POLICY !== 'never') for (const it of e.intents) if (!b.tagged(it, 'locked')) { const s = val(e, it) * (POLICY === 'all' ? 5 : 1); if (s > bs) { bs = s; bp = [c, { foe: e, intent: it }]; } }
      if (d.ty !== 'def') { const s = val(e, null); if (s > bs) { bs = s; bp = [c, { foe: e }]; } } }
    if (d.ty === 'def') { const s = val(null, null); if (s > bs) { bs = s; bp = [c, null]; } }
  }
  return bp;
}
/* The floor, as numbers. PREP says how well the shootout goes: 0 = walk straight in, 1 = a decent player, 2 = nearly everything Staggered. */
const PREP = process.argv[6] == null ? 1 : +process.argv[6];
function shootout(run, r, g, rng) {
  if (!PREP) return { prep: null, start: rng.chance(.4) ? 'strike' : 'normal' };
  const hits = { easy: .8, norm: 1.5, elite: 2.2, boss: 3 }[r] * (PREP > 1 ? .6 : 1), dmg = Math.max(1, FIELD.hit[run.floor] + ({ low: -1, high: 1 }[run.stakes] || 0)); run.hp = Math.max(1, run.hp - dmg * Math.round(hits * 2 * rng.next()));
  return { start: rng.chance(PREP > 1 ? .9 : .65) ? 'strike' : 'normal', prep: g.map(id => { const big = ENEMIES[id].elite || ENEMIES[id].boss, w = PREP > 1 ? 1 : Math.min(1, .35 + rng.next()); return { cut: w * (big ? FIELD.wearBig : FIELD.wear), fx: w >= 1 ? GUNS[run.gun].fx : null }; }) };
}
async function fight(run, group, rng, start, st, prep) {
  const b = new Battle(run, { group, rng, start, prep, io: async (t, d) => t === 'askReroll' ? (d.odds > 0.35) : undefined });
  await b.begin(); let n = 0;
  while (!b.over && b.turn < 40) { if (b.p.sync >= 5 || (b.p.sync >= 3 && b.p.energy === 0 && b.hand.length)) await b.overclock(); const m = best(b); if (m) { if (!await b.play(m[0], m[1])) throw new Error('illegal ' + m[0].id); } else await b.endTurn(); if (++n > 600) break; }
  if (!b.over) b.over = 'lose';
  run.hp = b.p.hp; st.turns.push(b.turn); st.cl += b.stats.clash; st.w += b.stats.win; return b.over === 'win';
}
const POOL = (r, h) => Object.keys(CARDS).filter(k => CARDS[k].ra === r && (!CARDS[k].h || CARDS[k].h === h));
const NICE = ['syncstr', 'double', 'slip', 'baton', 'parry', 'trip'];
function pickCard(run, rng, hero, elite) {
  const o = []; while (o.length < 3) { const r = +rng.weighted(elite ? { 1: 40, 2: 45, 3: 15 } : { 1: 62, 2: 31, 3: 7 }), P = POOL(r, hero), own = P.filter(x => CARDS[x].h), k = rng.pick(own.length && rng.chance(OWN) ? own : P); if (!o.includes(k)) o.push(k); }
  const sc = k => (CARDS[k].h ? 5 : NICE.includes(k) ? 1.5 : 0) + CARDS[k].ra + (CARDS[k].ty === 'prog' ? -1.5 : 0) + rng.next() * 2;
  o.sort((a, b) => sc(b) - sc(a)); if (run.deck.length < 20 && sc(o[0]) > 2) run.deck.push({ id: o[0] });
}
const ROUTE = process.argv[7] ? process.argv[7].split(',').map(Number) : null;
async function oneRun(hero, seed, stakes) {
  const rng = new RNG(seed), H = HEROES[hero], run = { hero, hp: H.hp, max: H.hp, deck: H.deck.map(id => ({ id })), relics: [H.relic], floor: 1, stakes, gun: 'side', drinks: {} }, st = { turns: [], cl: 0, w: 0 };
  const relic = boss => { const p = Object.keys(RELICS).filter(k => !RELICS[k].hero && !!RELICS[k].boss === !!boss && !run.relics.includes(k)); const k = rng.pick(p); run.relics.push(k); if (k === 'marrow') { run.max += 20; run.hp += 20; } };
  const upg = () => { const c = run.deck.filter(x => !x.up); c.sort((a, b) => (CARDS[b.id].ra - CARDS[a.id].ra)); if (c[0]) c[0].up = 1; };
  const heal = n => run.hp = Math.min(run.max, run.hp + n);
  for (let f = 1; f <= 3; f++) {
    run.floor = f; const z = ROUTE ? ROUTE[f - 1] : rng.pick(zonesAt(f)); run.zone = z; const G = GROUPS[z]; const rooms = PREP ? ['drink', 'easy', 'norm', 'gun', 'event', 'chest', 'norm', 'vault', 'shop', 'range', 'norm', 'elite', 'rest', 'boss'] : ['easy', 'norm', 'event', 'chest', 'norm', 'shop', 'norm', 'elite', 'rest', 'boss'];
    const job = PREP && rng.chance(PREP > 1 ? .9 : .6) ? rng.pick(['up', 'up', 'implant', 'rare', 'chits']) : 0;
    for (const r of rooms) {
      if (r === 'drink') { const k = rng.pick(['cola', 'broth', 'fizz', 'mint', 'gum']); if (DRINKS[k].fights) run.drinks[k] = 3; }
      else if (r === 'gun') run.gun = rng.pick(Object.keys(GUNS));
      else if (r === 'vault') { const n = PREP > 1 ? 3 : rng.pick([3, 3, 2, 2, 1, 0]); run.hp = Math.max(1, run.hp - (3 - n) * FIELD.hit[f]); if (n === 3) relic(); else if (n === 2) { pickCard(run, rng, hero, true); run.deck[run.deck.length - 1].up = 1; } if (job === 'up') upg(); if (job === 'implant') relic(); if (job === 'rare') run.deck.push({ id: rng.pick(Object.keys(CARDS).filter(k => CARDS[k].h === hero && CARDS[k].ra > 1)) }); }
      else if (r === 'range') { if (rng.chance(PREP > 1 ? .8 : .4)) pickCard(run, rng, hero, true); if (rng.chance(.5)) pickCard(run, rng, hero, true); }
      else if (r === 'event') { rng.chance(.5) ? upg() : heal(8); } else if (r === 'chest') relic(); else if (r === 'shop') { if (f > 1) { rng.chance(.5) ? relic() : 0; } heal(12); const i = run.deck.findIndex(c => CARDS[c.id].ra === 0 && CARDS[c.id].c === 1 && CARDS[c.id].ty === 'atk' && !c.up); if (i >= 0) run.deck.splice(i, 1); pickCard(run, rng, hero, true); }
      else if (r === 'rest') { run.hp < run.max * .6 ? heal(Math.round(run.max * .35)) : upg(); }
      else { const g = r === 'elite' || r === 'boss' ? [rng.pick(G[r])] : rng.pick(G[r]); const h0 = run.hp, S = shootout(run, r, g, rng);
        if (!await fight(run, g, rng, S.start, st, S.prep)) return { win: 0, f: z, r, g: g.join('+'), st };
        for (const k in run.drinks) if (--run.drinks[k] <= 0) delete run.drinks[k]; (st.loss = st.loss || {})[z + r] = [...(st.loss[z + r] || []), h0 - run.hp];
        if (run.relics.includes('kidney')) heal(4); heal(r === 'boss' ? Math.round((run.max - run.hp) * .7) : 4); pickCard(run, rng, hero, r !== 'easy' && r !== 'norm'); if (r === 'elite') relic(); if (r === 'boss') { relic(true); upg(); } }
    }
  }
  return { win: 1, st };
}
(async () => {
  for (const stakes of process.argv[4] ? [process.argv[4]] : ['low', 'std', 'high']) for (const hero of process.argv[5] ? [process.argv[5]] : Object.keys(HEROES)) {
    let w = 0, cl = 0, cw = 0, t = 0, tn = 0; const die = {}, loss = {};
    for (let i = 0; i < N; i++) { const r = await oneRun(hero, 1000 + i * 77, stakes); w += r.win; cl += r.st.cl; cw += r.st.w; for (const x of r.st.turns) { t += x; tn++; } if (!r.win) { const k = r.f + r.r; die[k] = (die[k] || 0) + 1; } for (const k in r.st.loss) (loss[k] = loss[k] || []).push(...r.st.loss[k]); }
    console.log(stakes.padEnd(5), hero.padEnd(9), 'win', (100 * w / N).toFixed(0) + '%', 'clash win', (100 * cw / cl).toFixed(0) + '%', 'turns', (t / tn).toFixed(1), 'deaths', JSON.stringify(die));
    if (stakes === 'std') console.log('      hp lost:', Object.entries(loss).map(([k, a]) => k + ' ' + (a.reduce((x, y) => x + y, 0) / a.length).toFixed(0)).join('  '));
  }
})().catch(e => { console.error(e); process.exit(1); });
