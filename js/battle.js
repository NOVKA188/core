'use strict';
/* Battle rules. No drawing here: every visible beat goes through this.io(type, data),
   which the screen animates and the simulator ignores. */
class Battle {
  /* run: {hp,max,deck,relics,floor,stakes,firstPenalty}; opt: {group, start, io, rng} */
  constructor(run, opt) {
    this.run = run; this.rng = opt.rng; this._io = opt.io || (async () => {}); this.turn = 0; this.over = null; this.busy = false;
    this.p = { hp: run.hp, max: run.max, block: 0, st: {}, energy: 0, sync: 0, inst: {} };
    this.stakes = STAKES[run.stakes || 'std'];
    this.foes = opt.group.map((id, i) => {
      const d = ENEMIES[id], max = Math.round(this.rng.int(d.hp[0], d.hp[1]) * this.stakes.hp * (opt.hpMul || 1));
      return { id, d, uid: i, slot: i, hp: max, max, block: 0, st: {}, t: 0, intents: [], phase: 1, flag: null };
    });
    this.start = opt.start || 'normal'; this.foeClash = opt.foeClash || 0;
    this.draw = this.rng.shuffle(run.deck.map((c, i) => ({ ...c, src: i }))); this.hand = []; this.discard = []; this.exhaust = [];
    this.played = []; this.lastPlayed = []; this.clashesTurn = 0; this.winsTurn = 0; this.clashLog = []; this.stats = { clash: 0, win: 0, dealt: 0 };
    this.table = null; this.tableNext = null;
  }
  has(r) { return this.run.relics.includes(r); }
  io(t, d) { return this._io(t, d || {}, this); }
  alive() { return this.foes.filter(f => f.hp > 0); }

  async begin() {
    if (this.has('capacitor')) this.p.sync = 2; if (this.has('primer')) this.p.st.aim = 2; if (this.has('plating')) this.p.block = 8;
    if (this.has('antenna')) this.foes.forEach(f => f.st.jammed = 1);
    if (this.foes.some(f => f.d.table)) { this.table = 'open'; this.tableNext = 'dbl'; }
    await this.io('begin');
    if (this.start === 'strike') { const n = [0, 6, 9, 12][this.run.floor] || 6; await this.io('banner', { t: 'FIRST STRIKE', col: 'win' }); await this.hurt(this.foes[0], n, { raw: true }); }
    if (this.start === 'tag') await this.hurt(this.foes[0], 3, { raw: true });
    if (this.start === 'jumped') await this.io('banner', { t: 'JUMPED', col: 'lose' });
    await this.startTurn();
  }
  rollIntents() {
    for (const e of this.foes) {
      if (e.hp <= 0) { e.intents = []; continue; }
      let ids = e.d.ai(e, this);
      if (ids[0] === 'copy') {
        const L = this.lastPlayed.filter(c => cardDef(c).cl).slice(-2);
        e.intents = L.length ? L.map(c => { const d = cardDef(c), q = D(d.cl); return { mv: { n: cardName(c), k: d.ty === 'def' ? 'def' : 'atk', c: { n: q.n, s: q.s, k: q.k + 2 }, d: d.ty === 'def' ? null : d.p, fx: d.ty === 'def' ? [['on', 'blk', Math.round(dAvg(d.p))]] : [] }, mod: 0, uid: this.rng.int(1, 1e9) }; }) : [{ mv: e.d.mv.blank, mod: 0, uid: this.rng.int(1, 1e9) }, { mv: e.d.mv.blank, mod: 0, uid: this.rng.int(1, 1e9) }];
      } else e.intents = ids.map(id => ({ id, mv: e.d.mv[id], mod: 0, uid: this.rng.int(1, 1e9) }));
      e.t++;
    }
  }
  async startTurn() {
    if (this.over) return; this.turn++; this.clashesTurn = 0; this.winsTurn = 0; this.ocUsed = false; this.freeRe = this.has('shaved'); this.played = [];
    if (this.turn > 1 && !this.p.inst.bunker) this.p.block = 0;
    if (this.table) { if (this.turn > 1) { this.table = this.tableNext; const o = ['open', 'dbl', 'low']; this.tableNext = o[(o.indexOf(this.table) + 1) % 3]; } if (this.foes.some(f => f.d.table && f.phase === 2)) { this.table = this.tableNext = null; } }
    this.p.energy = 3 + (this.has('aux') ? 1 : 0) + (this.turn === 1 && this.has('battery') ? 1 : 0);
    this.rollIntents(); await this.io('turn');
    let n = 5 + (this.has('lens') ? 1 : 0) + (this.turn === 1 ? (this.has('cache') ? 2 : 0) + (this.start === 'strike' ? 1 : 0) - (this.start === 'jumped' ? 1 : 0) : 0);
    await this.drawCards(n);
    if (this.p.inst.hive) { const f = this.alive(); if (f.length) { const t = this.rng.pick(f), r = rollDice(this.rng, { n: this.p.inst.hive, s: 4, k: 0 }); await this.io('note', { t: 'HIVE', who: 'p' }); await this.hurt(t, r.total + (this.p.st.edge || 0) * r.v.length, {}); } }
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

  /* ----- modifiers ----- */
  pClash(card) {
    const d = cardDef(card), st = this.p.st; let mod = (st.wired ? 2 : 0) - (st.jammed ? 2 : 0) + (st.tuned || 0);
    if (this.has('coil') && this.clashesTurn === 0) mod += 2;
    if (this.run.curse && this.stats.clash === 0) mod -= 2;
    return { d: D(d.cl), o: { mod, down: st.corrupt > 0, adv: st.aim > 0, re1: this.has('knuckles'), low: this.has('rail') && D(d.cl).n === 1 ? 4 : 0, critBand: this.p.inst.deadeye && D(d.cl).n === 1 ? 2 : 0 } };
  }
  foeBonus(e, mv) { let x = 0; if (mv.bonus === 'pack') x = this.alive().filter(f => f.id === e.id && f !== e).length; if (mv.bonus === 'spark') x = 4 * (e.st.spark || 0); if (mv.bonus === 'interest') x = e.st.interest || 0; return x; }
  eClash(e, it, card) {
    const st = e.st, mv = it.mv; let d = D(mv.c || '0'), mod = (st.wired ? 2 : 0) - (st.jammed ? 2 : 0) + (st.tuned || 0) + it.mod + this.stakes.cl + this.foeClash + (this.has('aux') ? 1 : 0);
    if (mv.bonus === 'interest') mod += st.interest || 0;
    if (mv.tags && mv.tags.includes('mirror') && card) { const q = D(cardDef(card).cl); d = { n: q.n, s: q.s, k: q.k + 1 }; }
    return { d, o: { mod, down: st.corrupt > 0, adv: st.aim > 0 } };
  }
  eDmgExtra(e, mv) { return this.foeBonus(e, mv) + (e.st.volt || 0) - (e.st.brownout ? 3 : 0); }
  inverted(it) { return (it.mv.tags || []).includes('low') !== (this.table === 'low'); }
  tagged(it, t) { return (it.mv.tags || []).includes(t); }
  pDmgExtra(card, e, open) {
    const d = cardDef(card), q = D(d.p), n = q.n + (this.has('swarm') && q.n >= 3 ? 1 : 0); let x = (this.p.st.edge || 0) * n + (this.p.st.volt || 0) - (this.p.st.brownout ? 3 : 0) + (open ? (this.has('optics') ? 4 : 2) : 0);
    if (d.per === 'virus' && e) x += e.st.virus || 0; if (d.per === 'block') x += this.p.block;
    return { q: { n, s: q.s, k: q.k }, x };
  }
  dmgMul(e) { return (e === this.p ? (this.p.st.breach ? 1.5 : 1) : (e.st.breach || (e.d.quota && e.phase === 2) ? 1.5 : 1)) * (this.table === 'dbl' ? 2 : 1); }
  /* exact numbers for the hover preview */
  preview(card, e, it) {
    const d = cardDef(card), out = {}, m = e ? this.dmgMul(e) : 1, R = (q, x, mm) => [Math.floor(dMin(q, x) * mm), Math.floor(dMax(q, x) * mm)];
    if (it) {
      const a = this.pClash(card), b = this.eClash(e, it, card), od = clashOdds(distOf(a.d, a.o), distOf(b.d, b.o), this.inverted(it)); if (this.has('tie')) { od.win += od.tie; od.tie = 0; }
      Object.assign(out, od); out.hidden = this.tagged(it, 'hidden'); out.a = a; out.b = b;
      if (it.mv.d) out.take = R(it.mv.d, this.eDmgExtra(e, it.mv), this.dmgMul(this.p));
    }
    if (d.ty === 'atk') { const { q, x } = this.pDmgExtra(card, e, !it); out.deal = R(q, x, m); }
    if (d.ty === 'def') { const q = D(d.p), x = this.has('marrow') ? 1 : 0; out.block = [dMin(q, x), dMax(q, x)]; }
    return out;
  }
  incoming() {
    let lo = 0, hi = 0, plo = 0, phi = 0; for (const e of this.alive()) for (const it of e.intents) if (it.mv.d) { const x = this.eDmgExtra(e, it.mv), m = this.dmgMul(this.p), a = Math.floor(dMin(it.mv.d, x) * m), b = Math.floor(dMax(it.mv.d, x) * m); if (this.tagged(it, 'pierce')) { plo += a; phi += b; } else { lo += a; hi += b; } }
    return { lo: Math.max(0, lo - this.p.block) + plo, hi: Math.max(0, hi - this.p.block) + phi, raw: hi + phi };
  }

  /* ----- playing cards ----- */
  async play(card, target) {
    if (this.busy || this.over || !this.canPlay(card)) return false;
    const d = cardDef(card), e = target && target.foe, it = target && target.intent;
    if (it && (!d.cl || this.tagged(it, 'locked'))) return false;
    if (!it && !e && this.needsFoe(card)) return false;
    this.busy = true;
    this.p.energy -= this.cost(card); this.hand.splice(this.hand.indexOf(card), 1); this.played.push(card); let eaten = false;
    await this.io('play', { card, foe: e, intent: it });
    if (it) eaten = await this.clash(card, e, it); else await this.resolveCard(card, e, { open: true });
    if (!d.pow) { if (d.ex || eaten) { this.exhaust.push(card); await this.io('exhaust', { card }); } else this.discard.push(card); }
    await this.checkEnd(); this.busy = false; await this.io('idle');
    return true;
  }
  needsFoe(card) { const d = cardDef(card); return (d.ty === 'atk' && !d.all) || (d.ty === 'prog' && (d.fx || []).some(f => f[2] === 'foe' || f[1] === 'mult')); }

  async clash(card, e, it) {
    const d = cardDef(card), st = this.p.st, inv = this.inverted(it); let A, B, res, asked = false;
    const a = this.pClash(card), b = this.eClash(e, it, card); this.stats.clash++;
    const judge = () => { let r = A.total === B.total ? 'tie' : (A.total > B.total) !== inv ? 'win' : 'lose'; if (r === 'tie' && this.has('tie')) r = 'win'; return r; };
    A = rollDice(this.rng, a.d, a.o); B = rollDice(this.rng, b.d, b.o); res = judge();
    await this.io('clashRoll', { card, foe: e, intent: it, A, B, res, inv });
    if (res !== 'win' && !asked && (this.freeRe || this.p.sync >= 2)) {
      const free = this.freeRe, yes = await this.io('askReroll', { A, B, res, free, inv, odds: this.rerollOdds(a, B.total, inv) });
      if (yes) { if (free) this.freeRe = false; else this.p.sync -= 2; A = rollDice(this.rng, a.d, a.o); res = judge(); await this.io('clashRoll', { card, foe: e, intent: it, A, B, res, inv, re: true }); }
    }
    this.clashesTurn++; if (st.corrupt) st.corrupt--; if (st.aim) st.aim--; if (e.st.corrupt) e.st.corrupt--; if (e.st.aim) e.st.aim--;
    this.clashLog.unshift({ n: cardName(card), m: it.mv.n, a: A.total, b: B.total, res }); this.clashLog.length = Math.min(5, this.clashLog.length);
    const drop = () => { const i = e.intents.indexOf(it); if (i >= 0) e.intents.splice(i, 1); };
    if (res === 'tie') { drop(); await this.io('clashEnd', { res, foe: e, intent: it }); return false; }
    if (res === 'win') {
      drop(); this.winsTurn++; this.stats.win++; const crit = A.max && !inv; this.p.sync = Math.min(6, this.p.sync + 1);
      if (e.d.grudge) e.st.tuned = (e.st.tuned || 0) + 1; if (it.mv.bonus === 'interest') e.st.interest = 0;
      await this.io('clashEnd', { res, crit, foe: e, intent: it, card });
      await this.resolveCard(card, e, { win: true, crit });
      if (this.p.inst.rootkit && e.hp > 0) await this.addStatus(e, 'virus', this.p.inst.rootkit);
      if (d.ty === 'def' && this.has('ballast') && e.hp > 0) await this.hurt(e, 6, {});
      return false;
    }
    await this.io('clashEnd', { res, foe: e, intent: it, card });
    if (this.has('skin')) await this.gainBlock(5);
    if (d.ty === 'def') { const r = rollDice(this.rng, d.p, { mod: this.has('marrow') ? 1 : 0 }); await this.io('powRoll', { r, kind: 'blk', who: 'p', half: true }); await this.gainBlock(Math.floor(r.total / 2)); }
    let eaten = false;
    if (this.tagged(it, 'stack')) { it.mod -= A.total; await this.io('note', { t: '−' + A.total, foe: e }); }
    else { drop(); eaten = await this.foeAct(e, it, true); }
    if (!this.over) for (const f of d.fx || []) if (f[0] === 'lose') await this.op(f, e);
    return eaten;
  }
  rerollOdds(a, foe, inv) { const o = clashOdds(distOf(a.d, a.o), new Map([[foe, 1]]), inv); return this.has('tie') ? o.win + o.tie : o.win; }

  async resolveCard(card, e, { open, win, crit }) {
    const d = cardDef(card);
    if (d.ty === 'atk') {
      const { q, x } = this.pDmgExtra(card, e, open), times = crit ? (this.has('fang') ? 3 : 2) : 1; let v = [], tot = 0;
      for (let i = 0; i < times; i++) { const r = rollDice(this.rng, q, { mod: 0 }); v = v.concat(r.v); tot += r.total; }
      const targets = d.all ? this.alive() : [e];
      await this.io('powRoll', { r: { v, s: q.s, mod: q.k * times + x, total: Math.max(0, tot + x) }, kind: 'dmg', who: 'p', crit, foe: e, targets });
      for (const t of targets) await this.hurt(t, Math.floor(Math.max(0, tot + x) * this.dmgMul(t)), { crit });
    }
    if (d.ty === 'def') {
      const times = crit ? (this.has('fang') ? 3 : 2) : 1; let v = [], tot = 0, q = D(d.p); const x = this.has('marrow') ? 1 : 0;
      for (let i = 0; i < times; i++) { const r = rollDice(this.rng, q); v = v.concat(r.v); tot += r.total; }
      await this.io('powRoll', { r: { v, s: q.s, mod: q.k * times + x, total: tot + x }, kind: 'blk', who: 'p', crit }); await this.gainBlock(tot + x);
    }
    for (const f of d.fx || []) if (f[0] === 'on' || (f[0] === 'win' && win) || (f[0] === 'crit' && crit)) await this.op(f, e);
  }
  async op(f, e) {
    const [, op, a, b, c] = f, P = this.p;
    if (op === 'st') { if (a === 'self') await this.addStatus(P, b, c); else if (a === 'all') for (const t of this.alive()) await this.addStatus(t, b, c); else if (e && e.hp > 0) await this.addStatus(e, b, c); }
    else if (op === 'draw') await this.drawCards(a);
    else if (op === 'en') { P.energy += a; await this.io('note', { t: '+' + a + ' ENERGY', who: 'p', col: 'en' }); }
    else if (op === 'sync') { P.sync = Math.min(6, P.sync + a); await this.io('note', { t: '+' + a + ' SYNC', who: 'p', col: 'sync' }); }
    else if (op === 'hp') { if (a < 0) await this.hurtPlayer(-a, { pierce: true, raw: true }); else { P.hp = Math.min(P.max, P.hp + a); await this.io('heal', { who: P, n: a }); } }
    else if (op === 'dmg') { const r = rollDice(this.rng, b), x = (P.st.edge || 0) * r.v.length; for (const t of a === 'all' ? this.alive() : [e]) if (t && t.hp > 0) await this.hurt(t, Math.floor((r.total + x) * this.dmgMul(t)), {}); }
    else if (op === 'blk') await this.gainBlock(rollDice(this.rng, a).total);
    else if (op === 'mult') { if (e && e.st[a]) await this.addStatus(e, a, e.st[a], true); }
    else if (op === 'inst') { P.inst[a] = a === 'hive' || a === 'rootkit' ? (P.inst[a] || 0) + b : 1; await this.io('note', { t: 'INSTALLED', who: 'p', col: 'prog' }); }
  }
  async addStatus(t, id, n, raw) {
    if (id === 'virus' && t !== this.p && !raw && this.has('toxic')) n++;
    t.st[id] = (t.st[id] || 0) + n; await this.io('status', { who: t, id, n });
  }
  async gainBlock(n) { this.p.block += n; await this.io('block', { who: this.p, n }); }
  async hurt(e, n, o = {}) {
    if (e.hp <= 0) return; let hp = n; if (!o.pierce) { const b = Math.min(e.block, n); e.block -= b; hp = n - b; }
    e.hp = Math.max(0, e.hp - hp); this.stats.dealt += hp; await this.io('hurt', { who: e, n: hp, blocked: n - hp, crit: o.crit, dot: o.dot });
    if (e.hp <= 0) { e.intents = []; await this.io('die', { who: e }); }
    else if (e.d.p2 && e.phase === 1 && e.hp <= e.max / 2) { e.phase = 2; e.t = 0; await this.io('phase', { foe: e, t: e.d.p2 }); }
    if (!this.alive().length) await this.checkEnd();
  }
  async hurtPlayer(n, o = {}) {
    let hp = n; if (!o.pierce) { const b = Math.min(this.p.block, n); this.p.block -= b; hp = n - b; }
    this.p.hp = Math.max(0, this.p.hp - hp); await this.io('hurt', { who: this.p, n: hp, blocked: n - hp, dot: o.dot });
    if (this.p.hp <= 0) await this.checkEnd();
  }
  async checkEnd() { if (this.over) return; if (this.p.hp <= 0) { this.over = 'lose'; await this.io('end', { r: 'lose' }); } else if (!this.alive().length) { this.over = 'win'; await this.io('end', { r: 'win' }); } }

  /* ----- enemy side ----- */
  async foeAct(e, it, beatCard) {
    const mv = it.mv; let eaten = false; if (this.over || e.hp <= 0) return false;
    if (mv.d) {
      const x = this.eDmgExtra(e, mv), r = rollDice(this.rng, mv.d, { mod: x }), n = Math.floor(r.total * this.dmgMul(this.p));
      await this.io('powRoll', { r: { ...r, total: n }, kind: 'dmg', who: 'e', foe: e, intent: it, solo: !beatCard });
      await this.hurtPlayer(n, { pierce: this.tagged(it, 'pierce') }); if (this.over) return false;
      if (mv.bonus === 'spark') e.st.spark = 0;
    } else await this.io('foeBuff', { foe: e, intent: it });
    for (const f of mv.fx || []) {
      if (f[0] === 'winc' && !beatCard) continue; const [, op, a, b, c] = f;
      if (op === 'st') { if (a === 'you') await this.addStatus(this.p, b, c + (this.phase !== 'foe' && STATUS[b].dur && b !== 'breach' ? 1 : 0)); else if (a === 'me') await this.addStatus(e, b, c); else if (a === 'allies') for (const t of this.alive()) await this.addStatus(t, b, c); }
      else if (op === 'blk') { e.block += a; await this.io('block', { who: e, n: a }); }
      else if (op === 'heal') { e.hp = Math.min(e.max, e.hp + a); await this.io('heal', { who: e, n: a }); }
      else if (op === 'healally') { const t = this.alive().sort((p, q) => p.hp / p.max - q.hp / q.max)[0]; if (t) { t.hp = Math.min(t.max, t.hp + a); await this.io('heal', { who: t, n: a }); } }
      else if (op === 'flag') e.flag = a; else if (op === 'eat') { eaten = true; await this.io('note', { t: 'CARD TAKEN', who: 'p', col: 'lose' }); }
    }
    return eaten;
  }
  tick(t, ids) { for (const id of ids) if (t.st[id] > 0) t.st[id]--; }
  async dot(t) { for (const id of ['virus', 'burn']) if (t.st[id] > 0 && t.hp > 0) { const n = t.st[id]--; await this.io('dot', { who: t, id, n }); if (t === this.p) await this.hurtPlayer(n, { pierce: true, dot: id }); else await this.hurt(t, n, { pierce: true, dot: id }); if (this.over) return; } }
  async endTurn() {
    if (this.busy || this.over) return; this.busy = true; this.phase = 'foe';
    while (this.hand.length) this.discard.push(this.hand.pop());
    await this.io('endTurn'); this.tick(this.p, ['jammed', 'wired', 'brownout']);
    for (const e of this.foes) if (e.d.quota && e.hp > 0 && this.winsTurn < 1) { await this.io('note', { t: 'QUOTA MISSED', foe: e, col: 'lose' }); await this.addStatus(e, 'tuned', 1); }
    this.foes.forEach(e => e.block = 0);
    for (const e of this.foes) { for (const it of e.intents.slice()) { if (e.hp <= 0 || this.over) break; const i = e.intents.indexOf(it); if (i >= 0) e.intents.splice(i, 1); await this.foeAct(e, it, false); } if (this.over) { this.busy = false; return; } }
    for (const e of this.alive()) { this.tick(e, ['jammed', 'wired', 'brownout', 'breach']); await this.dot(e); if (this.over) { this.busy = false; return; } }
    await this.dot(this.p); this.tick(this.p, ['breach']); if (this.over) { this.busy = false; return; }
    this.lastPlayed = this.played; this.phase = 'you';
    await this.startTurn(); this.busy = false; await this.io('idle');
  }
  async overclock() { if (this.busy || this.over || this.ocUsed || this.p.sync < 3) return false; this.ocUsed = true; this.p.sync -= 3; this.p.energy++; await this.addStatus(this.p, 'aim', 1); if (this.has('heatsink')) await this.drawCards(1); await this.io('overclock'); return true; }
  async useStim(id, e) { if (this.busy || this.over) return false; this.busy = true; await this.io('stim', { id }); for (const f of STIMS[id].fx) await this.op(f, e); await this.checkEnd(); this.busy = false; await this.io('idle'); return true; }
}
