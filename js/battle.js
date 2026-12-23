'use strict';
/* Battle rules. No drawing here: every visible beat goes through this.io(type, data),
   which the screen animates and the simulator ignores. */
class Battle {
  /* run: {hp,max,deck,relics,floor,stakes,drinks}; opt: {group, start, io, rng, prep: [{cut, fx}] per enemy} */
  constructor(run, opt) {
    this.run = run; this.rng = opt.rng; this._io = opt.io || (async () => {}); this.turn = 0; this.over = null; this.busy = false;
    this.p = { hp: run.hp, max: run.max, block: 0, st: {}, energy: 0, sync: 0, inst: {}, spd: 0 };
    this.stakes = STAKES[run.stakes || 'std'];
    this.foes = []; opt.group.forEach((id, i) => this.addFoe(id, (opt.prep || [])[i]));   // prep: what the shootout on the floor did to it
    this.start = opt.start || 'normal'; this.foeClash = opt.foeClash || 0;
    this.draw = this.rng.shuffle(run.deck.map((c, i) => ({ ...c, src: i }))); this.hand = []; this.discard = []; this.exhaust = [];
    this.played = []; this.lastPlayed = []; this.clashesTurn = 0; this.winsTurn = 0; this.stats = { clash: 0, win: 0, dealt: 0 };
    this.table = null; this.house = null; this.bag = [];
  }
  addFoe(id, q = {}) {
    const d = ENEMIES[id], i = this.foes.length, max = Math.round(this.rng.int(d.hp[0], d.hp[1]) * this.stakes.hp), e = { id, d, uid: i, slot: i, hp: max - Math.round(max * (q.cut || 0)), max, block: 0, st: q.fx ? { [q.fx[0]]: q.fx[1] } : {}, t: 0, intents: [], phase: 1, flag: null, spd: 0, knock: 0 };
    this.foes.push(e); return e;
  }
  has(r) { return this.run.relics.includes(r); }
  sip(d) { return !!(this.run.drinks && this.run.drinks[d]); }
  io(t, d) { return this._io(t, d || {}, this); }
  alive() { return this.foes.filter(f => f.hp > 0); }
  /* the fight is over once everyone who started it is down; whoever they called in runs for it */
  won() { return !this.foes.some(f => f.hp > 0 && !f.called); }
  /* ----- reinforcements: a boss calls enemies in, up to three standing at once. They cannot act on the turn they arrive. ----- */
  space() { return 3 - this.alive().length; }
  goons(id) { return this.alive().filter(f => f.called && (!id || f.id === id)); }
  async summon(ids, by) {
    let n = 0; for (const id of ids) { if (this.space() < 1 || this.won()) break; const e = this.addFoe(id); e.called = 1; e.spd = this.rng.int(...this.spdRange(e)); n++; await this.io('summon', { foe: e, by, first: n === 1 }); }
    return n;
  }
  /* ----- speed: rolled for everyone each turn. You can only attack an enemy directly while you are faster. ----- */
  spdRange(t) { const r = t === this.p ? (HEROES[this.run.hero] || HEROES.tavi).sp : t.d.sp, x = t === this.p ? (this.has('heels') ? 1 : 0) + (this.sip('cola') ? 1 : 0) : 0; return [r[0] + x, r[1] + x]; }
  spd(t) { const m = (t.st.haste ? RULE.spd : 0) - (t.st.slow ? RULE.spd : 0); return t === this.p ? Math.max(1, t.spd + m) : Math.max(0, (t.d.echo ? this.spd(this.p) : t.spd) + m - t.knock); }
  canOpen(e) { return e.hp > 0 && this.spd(this.p) > this.spd(e); }
  rollSpeed() { this.p.spd = this.rng.int(...this.spdRange(this.p)); for (const e of this.foes) { e.spd = this.rng.int(...this.spdRange(e)); e.knock = 0; } }

  async begin() {
    if (this.has('capacitor')) this.p.sync = 2; const aim = (this.has('primer') ? 3 : 0) + (this.sip('fizz') ? 2 : 0); if (aim) this.p.st.aim = aim; this.p.block = (this.has('plating') ? 8 : 0) + (this.sip('broth') ? 8 : 0);
    if (this.has('antenna')) this.foes.forEach(f => f.st.jammed = (f.st.jammed || 0) + 1);
    if (this.has('saya')) this.p.st.iai = 2; if (this.has('queen')) this.p.inst.hive = 1; if (this.has('zero')) this.foes.forEach(f => f.st.virus = (f.st.virus || 0) + 3);
    if (this.start === 'strike') this.p.st.haste = 1; if (this.start === 'jumped') this.p.st.slow = 1;
    await this.io('begin');
    if (this.start === 'strike') { const n = [0, 6, 9, 12][this.run.floor] || 6; await this.io('banner', { t: 'FIRST STRIKE', col: 'win' }); await this.hurt(this.foes[0], n, { raw: true }); }
    if (this.start === 'jumped') await this.io('banner', { t: 'JUMPED', col: 'lose' });
    await this.startTurn();
  }
  /* ----- the Dealer's own dice: two of them hit the felt every turn and set the rule for it.
     They are loaded: the rules come out of a bag, so each one turns up. ----- */
  dealer() { return this.foes.find(f => f.d.table && f.hp > 0); }
  async throwHouse() {
    const e = this.dealer(), R = this.rng; if (!this.bag.length) this.bag = R.shuffle(e.d.table[Math.min(e.phase, e.d.table.length) - 1].slice()); const rule = this.bag.pop();
    let a = 1, b = 1; if (rule === 'dbl') a = b = 6; if (rule === 'yo') [a, b] = R.shuffle([5, 6]); if (rule === 'seven') { a = R.int(1, 6); b = 7 - a; } if (rule === 'point') { if (R.chance(.3)) a = b = R.int(2, 5); else do { a = R.int(1, 6); b = R.int(1, 6); } while (a === b || a + b === 7 || a + b < 4 || a + b > 10); }
    this.table = rule; this.house = { a, b, sum: a + b, hard: rule === 'point' && a === b, hit: false }; await this.io('house', { foe: e, ...this.house, rule });
  }
  rollIntents() {
    for (const e of this.foes) {
      if (e.hp <= 0) { e.intents = []; continue; }
      let ids = e.d.ai(e, this);
      if (ids[0] === 'copy') {
        const L = this.lastPlayed.filter(c => cardDef(c).cl).slice(-2);
        e.intents = L.length ? L.map(c => { const d = cardDef(c), q = D(d.cl); return { mv: { n: cardName(c), k: d.ty === 'def' ? 'def' : 'atk', c: { n: q.n, s: q.s, k: q.k + 1 }, d: d.ty === 'def' ? null : d.p, fx: d.ty === 'def' ? [['on', 'blk', Math.round(dAvg(d.p))]] : [] }, uid: this.rng.int(1, 1e9) }; }) : [{ mv: e.d.mv.blank, uid: this.rng.int(1, 1e9) }, { mv: e.d.mv.blank, uid: this.rng.int(1, 1e9) }];
      } else e.intents = ids.map(id => ({ id, mv: e.d.mv[id], uid: this.rng.int(1, 1e9) }));
      e.t++;
    }
  }
  async startTurn() {
    if (this.over) return; this.turn++; this.clashesTurn = 0; this.winsTurn = 0; this.ocUsed = false; this.freeRe = this.has('shaved'); this.played = []; this.rang = false;
    if (this.turn > 1 && !this.p.inst.bunker) this.p.block = 0;
    this.p.energy = 3 + (this.has('aux') ? 1 : 0) + (this.turn === 1 && this.has('battery') ? 1 : 0);
    this.table = this.house = null; this.rollIntents(); this.rollSpeed(); await this.io('turn'); if (this.dealer()) await this.throwHouse();
    if (this.p.inst.moonless) await this.addStatus(this.p, 'iai', 1);
    let n = 5 + (this.has('lens') ? 1 : 0) + (this.turn === 1 ? (this.has('cache') ? 2 : 0) + (this.start === 'strike' ? 1 : 0) - (this.start === 'jumped' ? 1 : 0) : 0);
    await this.drawCards(n);
    if (this.p.inst.hive) { const f = this.alive(); if (f.length) { const t = this.rng.pick(f), r = rollDice(this.rng, { n: this.p.inst.hive, s: 4, k: 0 }); await this.hurt(t, r.total + (this.p.st.edge || 0) * r.v.length, { by: 'hive', hits: r.v.length }); } }
  }
  async drawCards(n) {
    for (let i = 0; i < n; i++) {
      if (this.hand.length >= 10) break;
      if (!this.draw.length) { if (!this.discard.length) break; this.draw = this.rng.shuffle(this.discard); this.discard = []; await this.io('shuffle'); }
      const c = this.draw.pop(); this.hand.push(c); await this.io('draw', { card: c });
    }
  }
  cost(card) { return cardDef(card).c; }
  canPlay(card) { return !this.over && this.cost(card) <= this.p.energy; }
  /* playable, and there is something it may be aimed at right now */
  usable(card) { return this.canPlay(card) && (cardDef(card).ty !== 'atk' || this.alive().some(e => this.canOpen(e) || e.intents.some(it => !this.tagged(it, 'locked')))); }

  /* ----- modifiers -----
     Both return one side of a clash (see clashWar); o repeats what the next roll looks like, for display */
  pClash(card) {
    const d = cardDef(card), st = this.p.st; let mod = (st.wired ? RULE.mod : 0) - (st.jammed ? RULE.mod : 0) + (st.tuned || 0);
    if (this.has('coil') && this.clashesTurn === 0) mod += RULE.coil;
    if (d.bl) mod += (st.iai || 0) * d.bl; if (this.warm(card)) mod += 1;
    if (this.run.curse && this.stats.clash === 0) mod -= 1; if (this.table === 'yo') mod += RULE.table;
    let q = D(d.cl); if (st.palmed && q.n > 1) q = { n: q.n - 1, s: q.s, k: q.k };
    const aim = st.aim || 0, cor = st.corrupt || 0; return { d: q, mod, aim, cor, re1: this.has('knuckles'), low: this.has('rail') ? 4 : 0, band: this.p.inst.deadeye ? 2 : 0, o: { mod, down: cor > 0, adv: aim > 0 } };
  }
  /* cards already played this turn, not counting this one */
  combo(card) { return this.played.filter(c => c !== card).length; }
  warm(card) { return this.has('wraps') && cardDef(card).ty === 'atk' && this.played.some(c => c !== card && cardDef(c).ty === 'atk'); }
  foeBonus(e, mv) { let x = 0; if (mv.bonus === 'pack') x = this.alive().filter(f => f.id === e.id && f !== e).length; if (mv.bonus === 'goons') x = 2 * this.goons().length; if (mv.bonus === 'spark') x = 4 * (e.st.spark || 0); if (mv.bonus === 'interest') x = e.st.interest || 0; return x; }
  eClash(e, it, card) {
    const st = e.st, mv = it.mv; let d = D(mv.c || '0'), mod = (st.wired ? RULE.mod : 0) - (st.jammed ? RULE.mod : 0) + (st.tuned || 0) + this.stakes.cl + this.foeClash + (this.has('aux') ? 1 : 0);
    if (mv.bonus === 'interest') mod += st.interest || 0; if (this.table === 'seven') mod += RULE.table;
    if (mv.tags && mv.tags.includes('mirror') && card) { const q = D(cardDef(card).cl); d = { n: q.n, s: q.s, k: q.k + 1 }; }
    if (it.left) d = { n: it.left, s: d.s, k: d.k };
    const aim = st.aim || 0, cor = st.corrupt || 0; return { d, mod, aim, cor, floor: st.rigged ? cor ? sizeDown(d.s) >> 1 : d.s >> 1 : 0, o: { mod, down: cor > 0, adv: aim > 0 } };
  }
  /* what is left of a hit after n of its clash dice broke */
  cut(n, mine) { return Math.max(RULE.cutMin, 1 - (mine && this.has('temper') ? .1 : RULE.cut) * n); }
  foeCut(it) { return it.left ? this.cut(lives(it.mv.c) - it.left) : 1; }
  /* who ties go to: 1 you, -1 the enemy, 0 nobody (roll again) */
  ties(e) { const me = this.has('tie'), it = !!(e && e.d.ties && e.phase >= e.d.ties); return me === it ? 0 : me ? 1 : -1; }
  war(a, b, it, e) { return clashWar(a, b, { na: lives(a.d), nb: lives(b.d), inv: this.inverted(it), tie: this.ties(e) }); }
  eDmgExtra(e, mv) { return this.foeBonus(e, mv) + (e.st.volt || 0) - (e.st.brownout ? 3 : 0); }
  inverted(it) { return (it.mv.tags || []).includes('low') !== (this.table === 'low'); }
  tagged(it, t) { return (it.mv.tags || []).includes(t); }
  pDmgExtra(card, e, open) {
    const d = cardDef(card), q = D(d.p), n = q.n + (this.has('swarm') && q.n >= 3 ? 1 : 0); let x = (this.p.st.edge || 0) * n + (this.p.st.volt || 0) - (this.p.st.brownout ? 3 : 0) + (open ? (this.has('optics') ? 4 : 2) : 0);
    if (d.per === 'virus' && e) x += e.st.virus || 0; if (d.per === 'block') x += this.p.block; if (d.per === 'speed') x += this.spd(this.p); if (d.per === 'bleed' && e) x += e.st.bleed || 0; if (d.per === 'combo') x += 2 * this.combo(card);
    if (d.bl) x += 3 * (this.p.st.iai || 0) * d.bl; if (this.warm(card)) x += 1;
    return { q: { n, s: q.s, k: q.k }, x };
  }
  blkExtra(d) { return (this.has('marrow') ? 1 : 0) + (d.per === 'allvirus' ? this.alive().reduce((n, e) => n + (e.st.virus || 0), 0) : 0); }
  guarded(e) { return e !== this.p && !!e.d.guarded && this.goons().length > 0; }
  dmgMul(e) { return (e === this.p ? (this.p.st.breach ? 1.5 : 1) : (e.st.breach || (e.d.quota && e.phase === 2) ? 1.5 : 1) * (this.guarded(e) ? RULE.guard : 1)) * (this.table === 'dbl' ? 2 : 1); }
  /* exact numbers for the hover preview */
  preview(card, e, it) {
    const d = cardDef(card), out = {}, m = e ? this.dmgMul(e) : 1, R = (q, x, mm) => [Math.floor(dMin(q, x) * mm), Math.floor(dMax(q, x) * mm)];
    if (it) {
      const a = this.pClash(card), b = this.eClash(e, it, card), w = this.war(a, b, it, e), avg = (v, all, mine) => { const t = v.reduce((x, y) => x + y, 0); return t ? v.reduce((x, y, i) => x + y * this.cut(all - i, mine), 0) / t : 1; }, full = it.left ? lives(it.mv.c) : lives(b.d);
      Object.assign(out, { win: w.win, lose: w.lose, na: lives(a.d), nb: lives(b.d), keep: avg(w.keep, lives(a.d), true), takeKeep: avg(w.hurt, full), clean: w.keep[lives(a.d)] }); out.hidden = this.tagged(it, 'hidden'); out.a = a; out.b = b;
      if (it.mv.d) out.take = R(it.mv.d, this.eDmgExtra(e, it.mv), this.dmgMul(this.p));
    } else if (e && d.ty === 'atk') out.slow = !(d.all ? this.alive().some(t => this.canOpen(t)) : this.canOpen(e));
    if (d.ty === 'atk') { const { q, x } = this.pDmgExtra(card, e, !it); out.deal = R(q, x, m); }
    if (d.ty === 'def') { const q = D(d.p), x = this.blkExtra(d); out.block = [dMin(q, x), dMax(q, x)]; }
    return out;
  }
  incoming() {
    let lo = 0, hi = 0, plo = 0, phi = 0; for (const e of this.alive()) for (const it of e.intents) if (it.mv.d) { const x = this.eDmgExtra(e, it.mv), m = this.dmgMul(this.p) * this.foeCut(it), a = Math.floor(dMin(it.mv.d, x) * m), b = Math.floor(dMax(it.mv.d, x) * m); if (this.tagged(it, 'pierce')) { plo += a; phi += b; } else { lo += a; hi += b; } }
    return { lo: Math.max(0, lo - this.p.block) + plo, hi: Math.max(0, hi - this.p.block) + phi, raw: hi + phi };
  }

  /* ----- playing cards ----- */
  async play(card, target) {
    if (this.busy || this.over || !this.canPlay(card)) return false;
    const d = cardDef(card), e = target && target.foe, it = target && target.intent;
    if (it && (!d.cl || this.tagged(it, 'locked'))) return false;
    if (!it && !e && this.needsFoe(card)) return false;
    if (!it && d.ty === 'atk' && !(d.all ? this.alive().some(t => this.canOpen(t)) : this.canOpen(e))) return false;
    this.busy = true;
    this.p.energy -= this.cost(card); this.hand.splice(this.hand.indexOf(card), 1); this.played.push(card); let eaten = false;
    await this.io('play', { card, foe: e, intent: it });
    if (it) eaten = await this.clash(card, e, it); else await this.resolveCard(card, e, { open: true });
    if (d.bl && this.p.st.iai) this.p.st.iai = 0;                                                       // the blade is out
    if (it && this.house && this.house.hit && !this.house.paid) await this.payPoint();
    if (it && e.hp > 0 && !this.over) await this.bleed(e);
    if (!d.pow) { if (d.ex || eaten) { this.exhaust.push(card); await this.io('exhaust', { card }); } else this.discard.push(card); }
    await this.checkEnd(); this.busy = false; await this.io('idle');
    return true;
  }
  /* you rolled the Point: the Dealer has to pay */
  async payPoint() { const h = this.house, e = this.dealer(); h.paid = true; if (!e || this.over) return; this.p.sync = Math.min(6, this.p.sync + 2); await this.hurt(e, RULE.point * (h.hard ? 2 : 1), { by: 'point' }); }
  needsFoe(card) { const d = cardDef(card); return (d.ty === 'atk' && !d.all) || (d.ty === 'prog' && (d.fx || []).some(f => f[2] === 'foe' || f[1] === 'mult')); }

  async clash(card, e, it) {
    const d = cardDef(card), P = this.p.st, F = e.st, inv = this.inverted(it), a = this.pClash(card), b = this.eClash(e, it, card), NA = lives(a.d), NB = it.left ? lives(it.mv.c) : lives(b.d); let na = NA, nb = lives(b.d), r = 0, ties = 0, asked = false, A, B, res;
    this.stats.clash++; await this.io('clashStart', { card, foe: e, intent: it, na, nb, a, b, inv });
    const roll = (c, n) => rollDice(this.rng, sideDice(c, n), sideOpt(c, n, r)), TT = this.ties(e), judge = () => { const q = A.total === B.total ? 'tie' : (A.total > B.total) !== inv ? 'win' : 'lose'; return q === 'tie' && (TT || ties > 30) ? (TT > 0 ? 'win' : 'lose') : q; }, point = async () => { const h = this.house; if (this.table === 'point' && !h.hit && A.total === h.sum) { h.hit = true; await this.io('point', { sum: h.sum, hard: h.hard }); } }, info = o => ({ card, foe: e, intent: it, A, B, res, inv, na, nb, NA, NB, r, ...o });
    while (na && nb) {
      A = roll(a, na); B = roll(b, nb); res = judge(); await this.io('clashRoll', info()); await point();
      if (res === 'lose' && na === 1 && !asked && (this.freeRe || this.p.sync >= 2)) {                     // last die: one chance to save it
        asked = true; const free = this.freeRe, yes = await this.io('askReroll', info({ free, odds: this.rerollOdds(a, b, na, nb, r, B.total, inv, TT) }));
        if (yes) { if (free) this.freeRe = false; else this.p.sync -= 2; A = roll(a, na); res = judge(); await this.io('clashRoll', info({ re: true })); await point(); }
      }
      r++; for (const st of [P, F]) for (const k of ['corrupt', 'aim']) if (st[k]) st[k]--;
      if (res === 'tie') { ties++; continue; } ties = 0; if (res === 'win') nb--; else na--; await this.io('clashBreak', info({ who: res === 'win' ? 'e' : 'p' }));
    }
    this.clashesTurn++; if (P.palmed) P.palmed--; const drop = () => { const i = e.intents.indexOf(it); if (i >= 0) e.intents.splice(i, 1); };
    if (na) {
      drop(); this.winsTurn++; this.stats.win++; const crit = A.max && !inv, mul = this.cut(NA - na, true); this.p.sync = Math.min(6, this.p.sync + 1); e.knock += RULE.knock;
      if (e.d.grudge) F.tuned = (F.tuned || 0) + 1; if (it.mv.bonus === 'interest') F.interest = 0;
      await this.io('clashEnd', { res: 'win', crit, foe: e, intent: it, card, broke: NA - na, mul });
      await this.resolveCard(card, e, { win: true, crit, mul });
      if (this.p.inst.bell && !this.rang) { this.rang = true; await this.op(['on', 'en', 1], e); }
      if (this.p.inst.rootkit && e.hp > 0) await this.addStatus(e, 'virus', this.p.inst.rootkit);
      if (d.ty === 'def' && this.has('ballast') && e.hp > 0) await this.hurt(e, 6, { by: 'ballast' });
      return false;
    }
    await this.io('clashEnd', { res: 'lose', foe: e, intent: it, card, broke: NB - nb, mul: this.cut(NB - nb) });
    if (this.has('skin')) await this.gainBlock(5); if (e.d.fame) await this.addStatus(e, 'tuned', 1);
    if (d.ty === 'def') { const q = rollDice(this.rng, d.p, { mod: this.blkExtra(d) }); await this.io('powRoll', { r: q, kind: 'blk', who: 'p', half: true, card }); await this.gainBlock(Math.floor(q.total / 2)); }
    let eaten = false;
    if (this.tagged(it, 'stack')) { it.left = nb - 1; if (it.left < 1) drop(); await this.io('note', { t: it.left < 1 ? 'CALLED' : it.left + ' DICE LEFT', foe: e }); }
    else { drop(); eaten = await this.foeAct(e, it, true, this.cut(NB - nb)); }
    if (!this.over) for (const f of d.fx || []) if (f[0] === 'lose') await this.op(f, e);
    return eaten;
  }
  /* chance to win the whole clash if this last-die roll is taken again */
  rerollOdds(a, b, na, nb, r, foe, inv, T) {
    const q = clashOdds(distOf(sideDice(a, na), sideOpt(a, na, r)), new Map([[foe, 1]]), inv), on = (x, y) => y < 1 ? 1 : clashWar(a, b, { na: x, nb: y, r: r + 1, inv, tie: T }).win;
    return (q.win + (T > 0 ? q.tie : 0)) * on(na, nb - 1) + (T ? 0 : q.tie * on(na, nb));
  }

  async resolveCard(card, e, { open, win, crit, mul = 1 }) {
    const d = cardDef(card);
    if (d.ty === 'atk') {
      const { q, x } = this.pDmgExtra(card, e, open), times = crit ? (this.has('fang') ? 3 : 2) : 1; let v = [], tot = 0;
      for (let i = 0; i < times; i++) { const r = rollDice(this.rng, q, { mod: 0 }); v = v.concat(r.v); tot += r.total; }
      const targets = d.all ? this.alive().filter(t => !open || this.canOpen(t)) : [e], sum = Math.max(0, tot + x);
      await this.io('powRoll', { r: { v, s: q.s, mod: q.k * times + x, total: Math.floor(sum * mul) }, kind: 'dmg', who: 'p', crit, foe: e, targets, mul, card, win });
      await this.strike(targets.map(t => [t, Math.floor(sum * mul * this.dmgMul(t))]), { card, crit, hits: v.length });
    }
    if (d.ty === 'def') {
      const times = crit ? (this.has('fang') ? 3 : 2) : 1; let v = [], tot = 0, q = D(d.p); const x = this.blkExtra(d);
      for (let i = 0; i < times; i++) { const r = rollDice(this.rng, q); v = v.concat(r.v); tot += r.total; }
      await this.io('powRoll', { r: { v, s: q.s, mod: q.k * times + x, total: Math.floor((tot + x) * mul) }, kind: 'blk', who: 'p', crit, mul, card, foe: e, win }); await this.gainBlock(Math.floor((tot + x) * mul));
    }
    if (d.ty === 'prog') await this.io('cast', { card, foe: e });
    for (const f of d.fx || []) if (f[0] === 'on' || (f[0] === 'win' && win) || (f[0] === 'crit' && crit)) await this.op(f, e, card);
  }
  async op(f, e, card) {
    const [, op, a, b, c] = f, P = this.p;
    if (op === 'st') { if (a === 'self') await this.addStatus(P, b, c); else if (a === 'all') for (const t of this.alive()) await this.addStatus(t, b, c); else if (e && e.hp > 0) await this.addStatus(e, b, c); }
    else if (op === 'draw') await this.drawCards(a);
    else if (op === 'en') { P.energy += a; await this.io('note', { t: '+' + a + ' ENERGY', who: 'p', col: 'en' }); }
    else if (op === 'sync') { P.sync = Math.min(6, P.sync + a); await this.io('note', { t: '+' + a + ' SYNC', who: 'p', col: 'sync' }); }
    else if (op === 'hp') { if (a < 0) await this.hurtPlayer(-a, { pierce: true, raw: true }); else { P.hp = Math.min(P.max, P.hp + a); await this.io('heal', { who: P, n: a }); } }
    else if (op === 'dmg') { const r = rollDice(this.rng, b), x = (P.st.edge || 0) * r.v.length; await this.strike((a === 'all' ? this.alive() : [e]).filter(t => t && t.hp > 0).map(t => [t, Math.floor((r.total + x) * this.dmgMul(t))]), { hits: r.v.length, ...(card && cardDef(card).ty === 'prog' ? { card } : { by: card ? card.id : 'stim' }) }); }
    else if (op === 'blk') await this.gainBlock(rollDice(this.rng, a).total);
    else if (op === 'mult') { if (e && e.st[a]) await this.addStatus(e, a, e.st[a], true); }
    else if (op === 'inst') { P.inst[a] = a === 'hive' || a === 'rootkit' ? (P.inst[a] || 0) + b : 1; await this.io('inst', { id: a }); await this.io('note', { t: 'INSTALLED', who: 'p', col: 'prog' }); }
  }
  async addStatus(t, id, n, raw) {
    if (id === 'virus' && t !== this.p && !raw && this.has('toxic')) n++;
    t.st[id] = Math.min(id === 'iai' ? 4 : 999, (t.st[id] || 0) + n); await this.io('status', { who: t, id, n });
  }
  async gainBlock(n) { this.p.block += n; await this.io('block', { who: this.p, n }); }
  /* One blow. Everyone it touches is hurt first and shown together, then each deals with it.
     o: card, or by (what else did it), or dot; crit, hits (damage dice), pierce */
  async strike(list, o = {}) {
    const L = []; for (const [e, n] of list) { if (e.hp <= 0) continue; let hp = n; if (!o.pierce) { const b = Math.min(e.block, n); e.block -= b; hp = n - b; } e.hp = Math.max(0, e.hp - hp); this.stats.dealt += hp; L.push({ who: e, n: hp, blocked: n - hp, dead: e.hp <= 0 }); }
    if (!L.length) return; await this.io('strike', { list: L, last: this.won(), ...o });
    for (const { who: e } of L) {
      if (e.hp <= 0) { e.intents = []; await this.io('die', { who: e, last: this.won() && !e.called }); if (this.has('zero') && e.st.virus) { const t = this.alive(); if (t.length) await this.addStatus(this.rng.pick(t), 'virus', e.st.virus, true); } }
      else {
        const P = e.d.ph || (e.d.p2 ? [[.5, e.d.p2]] : []); let q = null; while (e.phase <= P.length && e.hp <= e.max * P[e.phase - 1][0]) { q = P[e.phase - 1]; e.phase++; }
        if (q) { e.t = 0; this.bag = []; await this.io('phase', { foe: e, t: q[1] }); if (q[2] && !this.won()) await this.summon(q[2], e); }
      }
    }
    if (this.won()) await this.checkEnd();
  }
  hurt(e, n, o = {}) { return this.strike([[e, n]], o); }
  async hurtPlayer(n, o = {}) {
    let hp = n; if (!o.pierce) { const b = Math.min(this.p.block, n); this.p.block -= b; hp = n - b; }
    this.p.hp = Math.max(0, this.p.hp - hp); await this.io('strike', { list: [{ who: this.p, n: hp, blocked: n - hp, dead: this.p.hp <= 0 }], dot: o.dot, foe: o.foe, intent: o.intent, hits: o.hits });
    if (this.p.hp <= 0) await this.checkEnd();
  }
  async checkEnd() { if (this.over) return; if (this.p.hp <= 0) { this.over = 'lose'; await this.io('end', { r: 'lose' }); } else if (this.won()) { this.over = 'win'; const g = this.goons(); g.forEach(e => { e.intents = []; e.fled = true; }); if (g.length) await this.io('flee', { list: g }); await this.io('end', { r: 'win' }); } }

  /* ----- enemy side ----- */
  async foeAct(e, it, beatCard, mul = 1) {
    const mv = it.mv; let eaten = false; if (this.over || e.hp <= 0) return false;
    if (mv.d) {
      const x = this.eDmgExtra(e, mv), r = rollDice(this.rng, mv.d, { mod: x }), n = Math.floor(r.total * mul * this.dmgMul(this.p));
      await this.io('powRoll', { r: { ...r, total: n }, kind: 'dmg', who: 'e', foe: e, intent: it, solo: !beatCard, mul });
      await this.hurtPlayer(n, { pierce: this.tagged(it, 'pierce'), foe: e, intent: it, hits: r.v.length }); if (this.over) return false;
      if (mv.bonus === 'spark') e.st.spark = 0;
    } else await this.io('foeBuff', { foe: e, intent: it });
    for (const f of mv.fx || []) {
      if (f[0] === 'winc' && !beatCard) continue; const [, op, a, b, c] = f;
      if (op === 'st') { if (a === 'you') await this.addStatus(this.p, b, c + (this.phase !== 'foe' && STATUS[b].dur && b !== 'breach' ? 1 : 0)); else if (a === 'me') await this.addStatus(e, b, c); else if (a === 'allies') for (const t of this.alive()) await this.addStatus(t, b, c); }
      else if (op === 'blk') { e.block += a; await this.io('block', { who: e, n: a }); }
      else if (op === 'heal') { e.hp = Math.min(e.max, e.hp + a); await this.io('heal', { who: e, n: a }); }
      else if (op === 'healally') { const t = this.alive().sort((p, q) => p.hp / p.max - q.hp / q.max)[0]; if (t) { t.hp = Math.min(t.max, t.hp + a); await this.io('heal', { who: t, n: a }); } }
      else if (op === 'call') { if (!await this.summon(a, e)) { e.block += 8; await this.io('block', { who: e, n: 8 }); } }
      else if (op === 'cover') { const t = this.foes.find(q => q.hp > 0 && !q.called) || e; t.block += a; await this.io('block', { who: t, n: a }); }
      else if (op === 'healper') { const n = a * this.goons().length; if (n) { e.hp = Math.min(e.max, e.hp + n); await this.io('heal', { who: e, n }); } }
      else if (op === 'rake') { const n = Math.min(a, this.p.sync); this.p.sync -= n; if (n) { e.block += b * n; await this.io('note', { t: '-' + n + ' SYNC', who: 'p', col: 'lose' }); await this.io('block', { who: e, n: b * n }); } }
      else if (op === 'junk') { for (let i = 0; i < b; i++) this.draw.splice(this.rng.int(0, this.draw.length), 0, { id: a }); await this.io('junk', { id: a, n: b, foe: e }); }
      else if (op === 'flag') e.flag = a; else if (op === 'eat') { eaten = true; await this.io('note', { t: 'CARD TAKEN', who: 'p', col: 'lose' }); }
    }
    return eaten;
  }
  tick(t, ids) { for (const id of ids) if (t.st[id] > 0) t.st[id]--; }
  async bleed(e) { const n = e.st.bleed; if (!n) return; e.st.bleed--; await this.io('dot', { who: e, id: 'bleed', n }); await this.hurt(e, n, { pierce: true, dot: 'bleed' }); }
  async dot(t) { for (const id of ['virus', 'burn']) if (t.st[id] > 0 && t.hp > 0) { const n = t.st[id]--; await this.io('dot', { who: t, id, n }); if (t === this.p) await this.hurtPlayer(n, { pierce: true, dot: id }); else await this.hurt(t, n, { pierce: true, dot: id }); if (this.over) return; } }
  async endTurn() {
    if (this.busy || this.over) return; this.busy = true; this.phase = 'foe';
    while (this.hand.length) this.discard.push(this.hand.pop());
    await this.io('endTurn'); this.tick(this.p, ['jammed', 'wired', 'brownout', 'haste', 'slow']);
    for (const e of this.foes) if (e.d.quota && e.hp > 0 && this.winsTurn < 1) { await this.io('note', { t: 'QUOTA MISSED', foe: e, col: 'lose' }); await this.addStatus(e, 'tuned', 1); }
    this.foes.forEach(e => e.block = 0);
    for (const e of [...this.foes].sort((x, y) => this.spd(y) - this.spd(x))) { for (const it of e.intents.slice()) { if (e.hp <= 0 || this.over) break; const i = e.intents.indexOf(it); if (i >= 0) e.intents.splice(i, 1); await this.foeAct(e, it, false, this.foeCut(it)); if (e.hp > 0 && !this.over) await this.bleed(e); } if (this.over) { this.busy = false; return; } }
    for (const e of this.alive()) { this.tick(e, ['jammed', 'wired', 'brownout', 'breach', 'haste', 'slow', 'rigged']); await this.dot(e); if (this.over) { this.busy = false; return; } }
    await this.dot(this.p); this.tick(this.p, ['breach']); if (this.over) { this.busy = false; return; }
    this.lastPlayed = this.played; this.phase = 'you';
    await this.startTurn(); this.busy = false; await this.io('idle');
  }
  async overclock() { if (this.busy || this.over || this.ocUsed || this.p.sync < 3) return false; this.ocUsed = true; this.p.sync -= 3; this.p.energy++; await this.addStatus(this.p, 'aim', 2); await this.addStatus(this.p, 'haste', 1); if (this.has('heatsink')) await this.drawCards(1); await this.io('overclock'); return true; }
  async useStim(id, e) { if (this.busy || this.over) return false; this.busy = true; await this.io('stim', { id }); for (const f of STIMS[id].fx) await this.op(f, e); await this.checkEnd(); this.busy = false; await this.io('idle'); return true; }
}
