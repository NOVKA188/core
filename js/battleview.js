'use strict';
/* Draws a Battle: canvas for fighters, dice and hits; DOM for cards, intents and bars. */
const $ = (s, r = document) => r.querySelector(s);
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const ease = { out: t => 1 - (1 - t) ** 3, in: t => t * t * t, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, lin: t => t };

function diceChip(kind, str, range, cls = '') { const ic = kind === 'clash' ? icon('clash', C.cy3) : kind === 'blk' ? icon('blk', '#8db8ff') : icon('dmg', '#ff9a52'); return `<span class="dc ${kind} ${cls}">${ic}<b>${str}</b>${range ? `<em>${range}</em>` : ''}</span>`; }
/* one card as HTML; live = battle, to show current modifiers */
function cardHTML(card, live) {
  const d = cardDef(card), R = ['Starter', 'Common', 'Uncommon', 'Rare'][d.ra]; let cl = '', pw = '';
  if (d.cl) { const a = live ? live.pClash(card) : { d: D(d.cl), o: {} }, q = a.o.down ? { ...a.d, s: sizeDown(a.d.s) } : a.d, m = a.o.mod || 0; cl = diceChip('clash', dStr(q, m), dMin(q, m) + '–' + dMax(q, m), m > 0 || a.o.adv ? 'good' : m < 0 || a.o.down || q.n < D(d.cl).n ? 'bad' : ''); }
  if (d.p) { if (d.ty === 'atk') { const a = live ? live.pDmgExtra(card, null, false) : { q: D(d.p), x: 0 }; const x = a.x; pw = diceChip('dmg', dStr(a.q, x), dMin(a.q, x) + '–' + dMax(a.q, x), x > 0 ? 'good' : x < 0 ? 'bad' : ''); } else pw = diceChip('blk', d.p, dMin(d.p) + '–' + dMax(d.p)); }
  return `<div class="card ${d.ty} r${d.ra}${card.up ? ' up' : ''}"><span class="cost">${d.c}</span><span class="nm${cardName(card).length > 13 ? ' sm' : ''}">${cardName(card)}</span><img class="art" alt="" src="${artURL(d.art, d.ty)}">${cl}${pw}<p>${cardText(card)}</p><span class="ty">${{ atk: 'Attack', def: 'Defence', prog: 'Program' }[d.ty]}<s>${R}</s></span></div>`;
}
function keywordsFor(card) {
  const d = cardDef(card), ids = new Set(); (d.fx || []).forEach(f => { if (f[1] === 'st') ids.add(f[3]); if (f[1] === 'mult') ids.add(f[2]); if (f[1] === 'inst' && f[2] === 'rootkit') ids.add('virus'); if (f[1] === 'inst' && f[2] === 'hive') ids.add('edge'); }); if (d.per === 'virus' || d.per === 'allvirus') ids.add('virus'); if (d.per === 'bleed') ids.add('bleed'); if (d.bl || (d.fx || []).some(f => f[1] === 'inst' && f[2] === 'moonless')) ids.add('iai');
  let h = [...ids].map(i => `<div>${statusIcon(i)}<b>${STATUS[i].n}</b> ${STATUS[i].t}</div>`).join('');
  if ((d.fx || []).some(f => f[1] === 'sync')) h += `<div>${icon('sync', C.cy)}<b>SYNC</b> Win clashes to earn it. Spend 2 to reroll your last clash die, or 3 to Overclock.</div>`;
  if ((d.fx || []).some(f => f[0] === 'crit')) h += `<div>${icon('dmg', C.yel)}<b>Crit</b> Win a clash with every clash die you have left on its highest face. Damage is rolled twice.</div>`;
  if (d.per === 'combo') h += '<div><b class="k-combo">Combo</b> The cards you already played this turn. It goes back to 0 when the turn ends.</div>';
  if (d.ex) h += '<div><b>Exhaust</b> Leaves your deck until the battle ends.</div>'; if (d.pow) h += '<div><b>Install</b> Lasts all battle. The card is used up until the battle ends.</div>';
  return h;
}

/* a casino die, flat on: v pips, s wide, turned by rot; hot = the colour it glows once it has landed */
function pipDie(g, x, y, s, v, rot = 0, hot = null) {
  const k = s / 9; g.save(); g.translate(x, y); if (rot) g.rotate(rot); const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a * k, b * k, w * k, h * k); };
  if (hot) { r(-5.4, -4.4, 10.8, 8.8, hot); r(-4.4, -5.4, 8.8, 10.8, hot); } r(-5, -4, 10, 8, '#07060b'); r(-4, -5, 8, 10, '#07060b'); r(-4.4, -4, 8.8, 8, '#c4142c'); r(-4, -4.4, 8, 8.8, '#c4142c'); r(-4, -4.4, 8, .9, '#ff5a6e'); r(-4.4, -4, .9, 8, '#e8354c'); r(-4, 3.6, 8, .8, '#7a0a1c');
  for (const [i, j] of PIPS[v]) { r(-3 + i * 2.2, -3 + j * 2.2, 1.7, 1.7, '#fff4e8'); } g.restore();
}
const _pip = {};
function pipURL(v) { if (_pip[v]) return _pip[v]; const c = newCanvas(24, 24), g = c.getContext('2d'); pipDie(g, 12, 12, 18, v); return _pip[v] = c.toDataURL(); }

class BattleView {
  constructor(game, root) { this.g = game; this.root = root; this.live = false; }
  open(b, floor) {
    this.b = b; this.floor = floor; this.live = true; this.t = 0; this.skip = false; this.pops = []; this.dice = []; this.big = []; this.sparks = []; this.dim = 0; this.dimT = 0; this.shake = 0; this.arm = null; this.cards = new Map(); this.flash = 0; this.banner = null;
    this.h = this.mk('p'); this.f = b.foes.map(e => this.mk(e)); this.root.hidden = false; this.root.className = 'battle';
    this.root.innerHTML = `<div id="stage"><div id="foes"></div><div id="me" class="fighter"></div></div><div id="table" hidden></div>
      <button id="orb" title="Energy"></button><div id="sync"><div class="pips"></div><button id="oc" class="btn small">Overclock</button></div>
      <button id="drawp" class="pile" title="Draw pile"></button><button id="discp" class="pile" title="Discard pile"></button>
      <button id="end" class="btn big">End turn</button><div id="hand"></div><div id="bstims"></div><div id="inc"></div><div id="tipbar"></div>`;
    $('#end').onclick = () => this.endTurn(); $('#oc').onclick = () => this.overclock(); $('#orb').onclick = () => {};
    $('#drawp').onclick = () => this.g.ui.deck(b.draw.slice().sort((x, y) => x.id < y.id ? -1 : 1), 'Draw pile (sorted)'); $('#discp').onclick = () => this.g.ui.deck(b.discard, 'Discard pile');
    b.foes.forEach(e => this.addFoe(e));
    this.root.onpointerdown = ev => { if (this.g.cine) return; if (this.b.busy) this.skip = true; else if (this.arm && ev.target === this.root) this.selfOrCancel(); };
    this.layout(); this.fxReset(); this.home(); this.sync(true);
  }
  /* the buttons, plate and intents of one enemy */
  addFoe(e) { const w = el(`<div class="foe" data-u="${e.uid}"><div class="intents"></div><button class="body" aria-label="${ENEMIES[e.id].n}"></button><div class="plate"></div></div>`), n = $('.body', w); $('#foes').appendChild(w); n.onclick = () => this.tapFoe(e); n.onpointerenter = ev => { if (ev.pointerType === 'mouse' && !this.arm) this.tipFoe(e, n); }; n.onpointerleave = () => this.g.ui.tip(null); }
  mk(e) { return { e, x: 0, hx: 0, oy: 0, fl: 0, sq: 1, sx: 1, a: 1, dead: false, face: e !== 'p', act: null, rx: 0, rv: 0, ln: 0, lv: 0, q: 0, qv: 0, up: 0, vy: 0, hurt: 0 }; }
  close() { this.live = false; this.g.cv.style.transform = this.ct = ''; this.root.hidden = true; this.root.innerHTML = ''; this.g.ui.tip(null); }

  layout() {
    const VW = this.VW = this.g.vw, VH = this.VH = this.g.vh, por = this.por = VH > VW * 1.05; this.gy = Math.round(VH * (por ? .47 : .585)); this.bg = paintBackdrop(this.floor, VW, VH, this.gy);
    this.h.hx = Math.round(VW * (por ? .17 : .18)); this.spread();
    if (this.b && !this.b.busy) this.home(); this.place();
  }
  /* where the enemies stand. Whoever was called in lines up in front of whoever called them, and a boss keeps the wider spot. */
  spread() {
    const VW = this.VW, a = this.por ? .33 : .36, w = .985 - a, up = this.f.filter(f => !f.dead), L = up.some(f => f.e.called) ? [...up.filter(f => f.e.called), ...up.filter(f => !f.e.called)] : this.f, W = L.map(f => L === this.f ? 1 : Math.max(sprite(f.e.id).w, 44) + 14), T = W.reduce((x, y) => x + y, 0); let x = a, min = 1;
    L.forEach((f, i) => { const q = w * W[i] / T; f.hx = Math.round(VW * (x + q / 2)); f.colw = VW * q; x += q; min = Math.min(min, q); }); this.root.classList.toggle('narrow', VW * min * this.g.px < 112 * this.g.u);
  }
  home() { this.h.x = this.h.hx; this.f.forEach(f => { if (!f.dead) f.x = f.hx; }); }
  place() {
    const k = this.g.px, gy = this.gy * k; for (const f of this.f) { const n = $(`.foe[data-u="${f.e.uid}"]`); if (!n) continue; const s = sprite(f.e.id), h = s.h * k; n.style.left = f.hx * k + 'px'; n.style.top = gy + 'px'; n.style.setProperty('--h', h + 'px'); n.style.setProperty('--w', Math.max(s.w * k, 50) + 'px'); n.style.setProperty('--col', f.colw * k + 'px'); const top = parseFloat(getComputedStyle(this.root).getPropertyValue('--top')) || 0; f.mvUp = Math.min(h + 4 * k, gy - top - this.g.u * 62); this.fitMoves(f); }
    const m = $('#me'); if (m) { m.style.left = this.h.hx * k + 'px'; m.style.top = gy + 'px'; }
    this.layHand();
  }

  /* keep an enemy's moves on the screen: three in a row for bosses, never past the top or the edge */
  fitMoves(f) {
    const n = $(`.foe[data-u="${f.e.uid}"]`), box = n && $('.intents', n); if (!box || f.mvUp == null) return; const K = [...box.children], u = this.g.u, k = this.g.px; box.classList.toggle('many', !this.por && K.length > 2 && !!f.e.d.boss); box.style.marginLeft = 0;
    n.style.setProperty('--up', Math.max(20, Math.min(f.mvUp, this.gy * k - box.offsetHeight - 5 * u)) + 'px'); if (!K.length) return;
    const x0 = f.hx * k + box.offsetLeft, lo = x0 + Math.min(...K.map(x => x.offsetLeft)), hi = x0 + Math.max(...K.map(x => x.offsetLeft + x.offsetWidth)), W = this.VW * k - 6 * u; if (hi > W) box.style.marginLeft = -Math.min(hi - W, lo - 6 * u) + 'px';
  }

  /* ----- DOM state ----- */
  spdHTML(t) { const b = this.b, me = t === b.p, op = !me && b.canOpen(t); return `<span class="spd ${me ? 'me' : op ? 'open' : 'fast'}" data-sp="${me ? 'p' : t.uid}">${icon('dash', me ? C.cy3 : op ? '#a5f5b4' : '#ffb3bc')}<b>${b.spd(t)}</b>${op ? icon('aim', '#a5f5b4') : ''}</span>`; }
  spdTip(t, n) { const b = this.b, me = t === b.p, r = b.spdRange(t); this.g.ui.tip(n, `<b>Speed ${b.spd(t)}</b><p>${t.d && t.d.echo ? 'Always matches yours.' : `Rolled every turn, from ${r[0]} to ${r[1]}.`}${t.knock ? ` Slowed by ${t.knock} this turn: it lost a clash.` : ''}</p><p>${me ? 'You can attack an enemy directly only while your Speed is higher than its Speed. Clashing works at any Speed.' : b.canOpen(t) ? 'You are faster: you can attack it directly.' : 'You are not faster: clash with its move first. Winning a clash slows it by ' + RULE.knock + '.'}</p>`); }
  statuses(st) { return Object.keys(st).filter(k => st[k] > 0).map(k => `<span class="st" data-st="${k}" style="--c:${STATUS[k].col}">${statusIcon(k)}${st[k]}</span>`).join(''); }
  bar(e) { const p = clamp(e.hp / e.max * 100, 0, 100); return `<div class="hp${e.block ? ' blocked' : ''}"><i class="lag" style="width:${p}%"></i><i style="width:${p}%"></i><b>${e.hp}/${e.max}</b>${e.block ? `<span class="bk">${e.block}</span>` : ''}</div><div class="sts">${this.spdHTML(e)}${this.statuses(e.st)}${e !== this.b.p && this.b.guarded(e) ? `<span class="gst">${icon('blk', '#7ff0dc')}−${Math.round(100 - RULE.guard * 100)}%</span>` : ''}</div>`; }
  intentHTML(e, it) {
    const b = this.b, mv = it.mv, tg = mv.tags || [], c = b.eClash(e, it, null), lock = tg.includes('locked'), hid = tg.includes('hidden'), mir = tg.includes('mirror');
    const q = c.o.down ? { ...c.d, s: sizeDown(c.d.s) } : c.d; const cs = lock ? 'No clash' : hid ? '??' : mir ? 'Yours+' + (1 + c.o.mod) : dStr(q, c.o.mod), cut = b.foeCut(it);
    const x = b.eDmgExtra(e, mv), dd = mv.d ? dStr(mv.d, x) : ''; const fx = []; for (const f of mv.fx || []) { if (f[1] === 'st') fx.push(`${statusIcon(f[3])}<u>${f[4]}</u>`); if (f[1] === 'blk') fx.push(`${icon('blk', C.bl)}<u>${f[2]}</u>`); if (f[1] === 'heal' || f[1] === 'healally') fx.push(`${icon('heart', C.grn)}<u>${f[2]}</u>`); if (f[1] === 'healper') fx.push(`${icon('heart', C.grn)}<u>${f[2]} each</u>`); if (f[1] === 'cover') fx.push(`${icon('blk', C.bl)}<u>${f[2]}</u>`); if (f[1] === 'call') fx.push(`${icon('call', C.red3)}<u>${Math.max(0, Math.min(f[2].length, b.space())) || 0}</u>`); if (f[1] === 'rake') fx.push(`${icon('sync', C.red3)}<u>−${f[2]}</u>`); if (f[1] === 'junk') fx.push(`${icon('deck', C.red3)}<u>+${f[3]}</u>`); if (f[1] === 'eat') fx.push(icon('deck', C.red3)); if (f[1] === 'flag') fx.push(icon('aim', C.red3)); }
    const tags = tg.filter(t => t !== 'hidden' && t !== 'locked').map(t => `<span class="tg">${TAGS[t].n}</span>`).join('');
    return `<button class="intent ${mv.k || 'atk'}${lock ? ' lock' : ''}${c.o.adv ? ' adv' : ''}" data-i="${it.uid}"><span class="in">${esc(mv.n)}</span><span class="row">${diceChip('clash', cs, '', it.left ? 'hurt' : '')}${dd ? diceChip('dmg', dd, cut < 1 ? '−' + Math.round(100 - cut * 100) + '%' : '') : ''}</span>${fx.length || tags ? `<span class="fx">${fx.join('')}${tags}</span>` : ''}</button>`;
  }
  sync(full) {
    const b = this.b; if (!this.live || !$('#me')) return;
    $('#me').innerHTML = this.bar(b.p) + `<div class="inst">${Object.keys(b.p.inst).map(k => `<span>${{ deadeye: 'Deadeye', hive: 'Hive', rootkit: 'Rootkit', bunker: 'Bunker', moonless: 'Moonless', bell: 'Final Bell' }[k]}</span>`).join('')}</div>`;
    for (const e of b.foes) { const n = $(`.foe[data-u="${e.uid}"]`); if (!n) continue; n.classList.toggle('dead', e.hp <= 0 || !!e.fled); n.classList.toggle('fast', !b.canOpen(e)); $('.plate', n).innerHTML = `<div class="en">${ENEMIES[e.id].n}</div>` + this.bar(e); const key = e.intents.map(i => i.uid + '|' + this.intentHTML(e, i)).join(); if (n._k !== key) { n._k = key; const box = $('.intents', n); box.innerHTML = e.intents.map(i => this.intentHTML(e, i)).join(''); [...box.children].forEach((x, i) => { const it = e.intents[i]; x.onclick = ev => { ev.stopPropagation(); this.tapIntent(e, it, x); }; x.onpointerenter = ev => { if (ev.pointerType === 'mouse') { if (this.arm && !this.drag) this.aimAt({ foe: e, intent: it, el: x }); else if (!this.arm) this.tipIntent(e, it, x); } }; x.onpointerleave = ev => { if (ev.pointerType === 'mouse') { this.g.ui.tip(null); if (!this.drag) this.aimAt(null); } }; }); const f = this.f.find(q => q.e === e); if (f) this.fitMoves(f); } }
    this.root.querySelectorAll('.st').forEach(s => { s.onpointerenter = () => this.g.ui.tip(s, `<b>${STATUS[s.dataset.st].n}</b><p>${STATUS[s.dataset.st].t}</p>`); s.onpointerleave = () => this.g.ui.tip(null); });
    this.root.querySelectorAll('.spd').forEach(s => { const t = s.dataset.sp === 'p' ? b.p : b.foes[+s.dataset.sp]; s.onpointerenter = () => this.spdTip(t, s); s.onpointerleave = () => this.g.ui.tip(null); });
    $('#orb').innerHTML = `<b>${b.p.energy}</b>`; $('#orb').classList.toggle('empty', b.p.energy <= 0);
    $('#sync .pips').innerHTML = `<span>SYNC</span>` + [0, 1, 2, 3, 4, 5].map(i => `<i class="${i < b.p.sync ? 'on' : ''}"></i>`).join(''); $('#oc').disabled = b.busy || b.ocUsed || b.p.sync < 3; $('#oc').innerHTML = b.ocUsed ? 'Used' : 'Overclock <s>3</s>';
    $('#drawp').innerHTML = icon('deck', C.n6) + `<b>${b.draw.length}</b><span>Draw</span>`; $('#discp').innerHTML = icon('deck', C.n5) + `<b>${b.discard.length}</b><span>Discard</span>`;
    const inc = b.incoming(); $('#inc').innerHTML = inc.raw ? `<b>Incoming ${inc.lo === inc.hi ? inc.hi : inc.lo + '–' + inc.hi}</b>` : ''; $('#inc').classList.toggle('dead', inc.hi >= b.p.hp);
    const tb = $('#table'); tb.hidden = !b.table; if (b.table) { const q = b.house, e = b.dealer(); tb.classList.toggle('paid', !!q.paid); tb.innerHTML = `<span class="pd"><img alt="${q.a}" src="${pipURL(q.a)}"><img alt="${q.b}" src="${pipURL(q.b)}"></span><span><b>${this.rule()}</b> ${TABLE[b.table].t(q)}${e && b.ties(e) < 0 ? ' <em>Ties go to the Dealer.</em>' : ''}</span>`; }
    $('#end').classList.toggle('glow', !b.busy && !b.over && !b.hand.some(c => b.usable(c))); $('#end').disabled = b.busy;
    $('#bstims').innerHTML = this.g.run.stims.map((s, i) => `<button class="stim" data-i="${i}" title="${STIMS[s].n}: ${STIMS[s].t}"><img alt="" src="${stimURL(s)}"></button>`).join('');
    $('#bstims').querySelectorAll('button').forEach(x => { const s = this.g.run.stims[x.dataset.i]; x.onclick = async () => { if (b.busy || b.over) return; this.g.run.stims.splice(+x.dataset.i, 1); this.g.ui.tip(null); await b.useStim(s); }; x.onpointerenter = () => this.g.ui.tip(x, `<b>${STIMS[s].n}</b><p>${STIMS[s].t}</p>`); x.onpointerleave = () => this.g.ui.tip(null); });
    this.hand();
    for (const f of this.f) f.hpLag = f.e.hp;
  }
  rule() { const b = this.b; return TABLE[b.table].n + (b.table === 'point' ? ' ' + b.house.sum : ''); }
  hand() {
    const b = this.b, box = $('#hand'); if (!box) return; const keep = new Set(b.hand);
    for (const [c, n] of this.cards) if (!keep.has(c)) { n.remove(); this.cards.delete(c); }
    b.hand.forEach(c => { let n = this.cards.get(c); const h = cardHTML(c, b); if (!n) { n = document.createElement('div'); n.className = 'slot fresh'; n.tabIndex = 0; box.appendChild(n); this.cards.set(c, n); this.bindCard(n, c); requestAnimationFrame(() => requestAnimationFrame(() => n.classList.remove('fresh'))); } if (n._h !== h) { n.innerHTML = h; n._h = h; } n.classList.toggle('no', !b.usable(c)); n.classList.toggle('sel', this.arm === c); n.setAttribute('aria-label', cardName(c)); });
    this.layHand();
  }
  layHand() {
    const b = this.b, n = b ? b.hand.length : 0; if (!n || !$('#hand')) return; const u = this.g.u, W = this.root.clientWidth / u, cw = 144, sp = Math.min(this.por ? 112 : 128, (W - (this.por ? 24 : 292) - cw) / Math.max(1, n - 1));
    b.hand.forEach((c, i) => { const s = this.cards.get(c); if (!s) return; const o = i - (n - 1) / 2; s.style.setProperty('--x', o * sp * u + 'px'); s.style.setProperty('--y', Math.abs(o) ** 1.6 * 2.6 * u + 'px'); s.style.setProperty('--r', o * (this.por ? 2.4 : 1.8) + 'deg'); s.style.zIndex = 10 + i; });
  }

  /* ----- targeting ----- */
  bindCard(n, c) {
    n.onpointerenter = ev => { if (ev.pointerType !== 'mouse' || this.drag) return; const k = keywordsFor(c); if (k && !this.arm) this.g.ui.tip(n, k, 'kw'); };
    n.onpointerleave = () => { if (!this.arm) this.g.ui.tip(null); };
    n.onpointerdown = ev => {
      if (ev.button > 0) return; ev.stopPropagation(); if (this.b.busy) { this.skip = true; return; } this.g.ui.tip(null);
      if (!this.b.usable(c)) { SFX.play('bad'); n.classList.remove('nope'); void n.offsetWidth; n.classList.add('nope'); this.hint(this.whyNot(c)); return; }
      const was = this.arm === c, x0 = ev.clientX, y0 = ev.clientY; let mv = false; this.pick(c); try { n.setPointerCapture(ev.pointerId); } catch (e) {}
      n.onpointermove = e => { if (!mv && Math.hypot(e.clientX - x0, e.clientY - y0) > 9) { mv = true; this.drag = true; n.classList.add('drag'); } if (mv) { this.mx = e.clientX; this.my = e.clientY; this.aimAt(this.hit(e.clientX, e.clientY, c)); } };
      const up = e => { n.onpointermove = n.onpointerup = n.onpointercancel = null; n.classList.remove('drag'); this.drag = false; if (mv) { const t = e.type === 'pointerup' && this.hit(e.clientX, e.clientY, c); if (t) this.commit(t); else this.pick(null); } else if (was) { if (this.canSelf(c)) this.commit({ self: true }); else this.pick(null); } };
      n.onpointerup = up; n.onpointercancel = up;
    };
  }
  whyNot(c) { return this.b.canPlay(c) ? 'No enemy is slower than you, and there is no move left to clash.' : 'Not enough Energy.'; }
  tooSlow(t) { return !!(t.foe && !t.intent && this.arm && this.b.preview(this.arm, t.foe, null).slow); }
  canSelf(c) { const d = cardDef(c); return d.ty === 'def' || (d.ty === 'prog' && !this.b.needsFoe(c)) || (d.ty === 'atk' && d.all); }
  pick(c) {
    this.arm = c; this.aimAt(null); this.root.classList.toggle('arming', !!c); for (const [k, n] of this.cards) n.classList.toggle('sel', k === c); this.root.classList.remove('t-int', 't-foe', 't-self', 't-dir');
    if (c) { SFX.play('ui'); const d = cardDef(c); if (d.cl) this.root.classList.add('t-int'); if (d.ty !== 'def' && (this.b.needsFoe(c) || d.all)) this.root.classList.add('t-foe'); if (d.ty === 'atk') this.root.classList.add('t-dir'); if (this.canSelf(c)) this.root.classList.add('t-self'); this.hint(d.cl ? (d.ty === 'atk' ? (this.b.alive().some(e => this.b.canOpen(e)) ? 'Drop on a move to clash, or on a slower enemy to attack it directly.' : 'Drop on a move to clash. Every enemy is too fast to attack directly.') : 'Drop on a move to clash, or on the arena to just Block.') : this.b.needsFoe(c) ? 'Choose an enemy.' : 'Drop on the arena, or tap the card again.'); } else this.hint('');
  }
  hint(t) { const n = $('#tipbar'); if (n) { n.textContent = t; n.classList.toggle('on', !!t); } }
  hit(x, y, c) {
    const d = cardDef(c), k = 14; let best = null, bd = 1e9;
    if (d.cl) this.root.querySelectorAll('.intent:not(.lock)').forEach(n => { const r = n.getBoundingClientRect(); if (x > r.left - k && x < r.right + k && y > r.top - k && y < r.bottom + k) { const q = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2); if (q < bd) { bd = q; const t = this.byIntent(+n.dataset.i); if (t) best = { ...t, el: n }; } } });
    if (best) return best;
    if (this.b.needsFoe(c) || (d.ty === 'atk' && d.all)) { this.root.querySelectorAll('.foe:not(.dead) .body').forEach(n => { const r = n.getBoundingClientRect(); if (x > r.left - k && x < r.right + k && y > r.top - k * 2 && y < r.bottom + k * 4) { const q = Math.abs(x - (r.left + r.right) / 2); if (q < bd) { bd = q; best = { foe: this.b.foes[+n.parentNode.dataset.u], el: n }; } } }); if (best) return best; }
    if (this.canSelf(c) && y < $('#hand').getBoundingClientRect().top - 6) return { self: true, el: $('#me') };
    return null;
  }
  byIntent(uid) { for (const e of this.b.foes) for (const it of e.intents) if (it.uid === uid) return { foe: e, intent: it }; }
  tapIntent(e, it, n) { if (this.b.busy) { this.skip = true; return; } if (!this.arm) return this.tipIntent(e, it, n); if (!cardDef(this.arm).cl || this.b.tagged(it, 'locked')) { SFX.play('bad'); this.hint(cardDef(this.arm).cl ? 'Locked: this attack cannot be clashed. Block it.' : 'Programs cannot clash.'); return; } if (this.g.touch && !(this.aim && this.aim.intent === it)) { this.aimAt({ foe: e, intent: it, el: n }); this.hint('Tap the intent again to clash.'); return; } this.commit({ foe: e, intent: it }); }
  tapFoe(e) { if (this.b.busy) { this.skip = true; return; } if (!this.arm) return this.tipFoe(e, $(`.foe[data-u="${e.uid}"] .body`)); const d = cardDef(this.arm); if (d.ty === 'def') { this.selfOrCancel(); return; } this.commit(this.b.needsFoe(this.arm) || d.all ? { foe: e } : { self: true }); }
  selfOrCancel() { if (this.arm && this.canSelf(this.arm)) this.commit({ self: true }); else this.pick(null); }
  async commit(t) { const c = this.arm; if (!c) return; if (this.tooSlow(t)) { SFX.play('bad'); this.aimAt(null); this.hint(`Too slow: your Speed is ${this.b.spd(this.b.p)}, its Speed is ${this.b.spd(t.foe)}. Win a clash with it first.`); return; } this.pick(null); this.g.ui.tip(null); this.skip = false; const ok = await this.b.play(c, t.self ? null : t); if (!ok && !this.b.over) SFX.play('bad'); }
  async endTurn() { const b = this.b; if (b.busy || b.over) { this.skip = true; return; } const inc = b.incoming(); if (inc.lo >= b.p.hp && !this.sure && b.hand.some(c => b.usable(c))) { this.sure = true; SFX.play('alert'); this.hint('This will defeat you. Press End turn again if you are sure.'); setTimeout(() => this.sure = false, 3000); return; } this.sure = false; this.pick(null); this.skip = false; await b.endTurn(); }
  async overclock() { if (await this.b.overclock()) this.sync(); }
  aimAt(t) {
    this.root.querySelectorAll('.aimed').forEach(n => n.classList.remove('aimed')); this.aim = t; let pv = $('#pv'); if (!t || !this.arm) { if (pv) pv.remove(); return; } if (t.el) t.el.classList.add('aimed');
    const c = this.arm, d = cardDef(c), p = this.b.preview(c, t.foe, t.intent); let h = ''; const pc = x => Math.round(x * 100), rg = a => a[0] === a[1] ? a[0] : a[0] + '–' + a[1];
    if (t.intent) { const w = pc(p.win), l = 100 - w; h = p.hidden ? `<div class="odds"><b>?? %</b> Its dice are hidden</div>` : `<div class="odds ${w >= 60 ? 'g' : w >= 40 ? 'y' : 'r'}"><b>${w}%</b> win<span>${l}% lose</span></div><div class="ob"><i style="width:${w}%"></i><i style="width:${l}%"></i></div>`; const me = Math.round(100 - this.b.cut(1, true) * 100), it = Math.round(RULE.cut * 100); h += `<div class="w">Win: ${d.ty === 'atk' ? `deal ${rg(p.deal)}` : `gain ${rg(p.block)} Block`}, cancel it${p.na > 1 ? `<s>−${me}% for each die you lose</s>` : ''}</div><div class="l">Lose: ${this.b.tagged(t.intent, 'stack') ? 'dice you broke stay broken' : t.intent.mv.d ? `take ${rg(p.take)}${d.ty === 'def' ? ', half Block' : ''}${!p.hidden && p.nb > 1 ? `<s>−${it}% for each die you break</s>` : ''}` : 'it takes effect now'}</div>`; if (this.b.inverted(t.intent)) h += '<div class="inv">Inverted: lowest total wins</div>'; if (!p.hidden && t.intent.mv.d && p.take && p.take[1] >= this.b.p.hp) h += '<div class="inv">Losing could defeat you</div>'; }
    else if (d.ty === 'atk' && p.slow) h = `<div class="l">Too fast to attack directly</div><div>Your Speed ${this.b.spd(this.b.p)}, its Speed ${this.b.spd(t.foe || this.b.alive()[0])}. You must be higher.</div><div class="inv">Win a clash to slow it by ${RULE.knock}</div>`;
    else if (d.ty === 'atk') { const al = this.b.alive(), k = al.filter(e => this.b.canOpen(e)).length; h = `<div class="w">Direct attack: deal ${rg(p.deal)}</div><div>${d.all && k < al.length ? `Hits ${k} of ${al.length}. The rest are too fast.` : d.all ? 'You are faster than all of them.' : 'You are faster, so it always hits.'} ${d.all ? 'Their' : 'Its'} moves still come.</div>`; } else if (d.ty === 'def') h = `<div class="w">Gain ${rg(p.block)} Block</div>`; else h = `<div class="w">${cardText(c)}</div>`;
    if (!pv) { pv = el('<div id="pv"></div>'); this.root.appendChild(pv); } pv.innerHTML = h; const r = (t.el || $('#me')).getBoundingClientRect(), o = this.root.getBoundingClientRect(), w = pv.offsetWidth, ph = pv.offsetHeight; let x = r.left - o.left + r.width / 2 - w / 2, y = r.bottom - o.top + 8 * this.g.u; if (t.self || !t.intent) y = r.top - o.top - ph - 8 * this.g.u; pv.style.left = clamp(x, 6, o.width - w - 6) + 'px'; pv.style.top = clamp(y, 6, o.height - ph - 6) + 'px';
  }
  tipIntent(e, it, n) {
    const mv = it.mv, b = this.b, c = b.eClash(e, it, null), x = b.eDmgExtra(e, mv), tg = mv.tags || []; let h = `<b>${esc(mv.n)}</b>`;
    if (!tg.includes('locked')) h += `<p>${tg.includes('hidden') ? 'Clash dice hidden.' : tg.includes('mirror') ? 'Clash: copies your card, +' + (1 + c.o.mod) + '.' : `Clash ${dStr(c.d, c.o.mod)} (${dMin(c.d, c.o.mod)}–${dMax(c.d, c.o.mod)}).`} ${c.floor && c.d.n ? ` Rigged: no die can roll below ${c.floor}.` : ''} Play an Attack or Defence card on this to clash.</p>${!tg.includes('hidden') && !tg.includes('mirror') && lives(c.d) > 1 ? `<p>You must break ${lives(c.d)} dice to stop it.</p>` : ''}`; if (mv.d) h += `<p>Damage ${dStr(mv.d, x)} (${dMin(mv.d, x)}–${dMax(mv.d, x)}).</p>`;
    for (const f of mv.fx || []) { const wc = f[0] === 'winc' ? 'If it beats your card: ' : ''; if (f[1] === 'st') h += `<p>${wc}${f[2] === 'you' ? 'You get' : f[2] === 'me' ? 'It gains' : 'All enemies gain'} <b>${STATUS[f[3]].n} ${f[4]}</b>. ${STATUS[f[3]].t}</p>`; if (f[1] === 'blk') h += `<p>Gains ${f[2]} Block.</p>`; if (f[1] === 'heal') h += `<p>${wc}heals ${f[2]}.</p>`; if (f[1] === 'healally') h += `<p>Heals its most wounded ally by ${f[2]}.</p>`; if (f[1] === 'eat') h += `<p>${wc}that card is Exhausted.</p>`; if (f[1] === 'flag') { const L = e.d.mv[e.d.load]; h += `<p>Loads ${L.n} for next turn: ${L.d} damage that cannot be clashed. Win this clash to stop it.</p>`; }
      if (f[1] === 'call') h += `<p>${b.space() > 0 ? `Calls in ${[...new Set(f[2])].map(k => (f[2].length > 1 ? Math.min(f[2].length, b.space()) + ' x ' : 'a ') + ENEMIES[k].n).join(', ')}. They act from next turn.` : 'There is no room for more enemies, so it gains 8 Block.'} Win this clash to stop it.</p>`; if (f[1] === 'cover') h += `<p>Gives ${b.foes.find(q => q.hp > 0 && !q.called) ? ENEMIES[b.foes.find(q => q.hp > 0 && !q.called).id].n : 'itself'} ${f[2]} Block.</p>`; if (f[1] === 'healper') h += `<p>Heals ${f[2]} for each ally it called that is still standing.</p>`; if (f[1] === 'rake') h += `<p>Takes up to ${f[2]} of your SYNC, and gains ${f[3]} Block for each.</p>`; if (f[1] === 'junk') h += `<p>Shuffles ${f[3]} ${CARDS[f[2]].n} cards into your draw pile. They do nothing, and cost 1 Energy to throw away.</p>`; }
    if (mv.bonus) h += `<p>${{ pack: `+1 damage for each other ${ENEMIES[e.id].n} alive.`, goons: '+2 damage for each ally it called that is still standing.', spark: '+4 damage for each Spark.', interest: 'Interest adds to clash and damage.' }[mv.bonus]}</p>`; tg.forEach(t => h += `<p><b>${TAGS[t].n}</b>: ${TAGS[t].t}</p>`); this.g.ui.tip(n, h);
  }
  tipFoe(e, n) { const b = this.b; this.g.ui.tip(n, `<b>${ENEMIES[e.id].n}</b><p>${ENEMIES[e.id].tip}</p><p>Speed ${b.spd(e)}, yours ${b.spd(b.p)}. ${b.canOpen(e) ? 'You can attack it directly.' : 'Too fast to attack directly.'}</p>`); }

  /* ----- animation ----- */
  async W(ms) { const t0 = performance.now(), d = ms * (this.g.opt.fast ? .5 : 1); while (performance.now() - t0 < d && !this.skip) await new Promise(r => requestAnimationFrame(r)); }
  async tw(o, to, ms, e = ease.out) { const from = {}; for (const k in to) from[k] = o[k]; const t0 = performance.now(), d = ms * (this.g.opt.fast ? .5 : 1); for (;;) { const t = this.skip ? 1 : Math.min(1, (performance.now() - t0) / d); for (const k in to) o[k] = lerp(from[k], to[k], e(t)); if (t >= 1) break; await new Promise(r => requestAnimationFrame(r)); } }
  act(e) { return e === this.b.p || e === 'p' ? this.h : this.f[e.uid]; }
  top(a) { return this.gy - (a === this.h ? 32 : sprite(a.e.id).h); }
  pop(a, t, c, sc = 2, dy = 0, dx = 0) { this.pops.push({ x: a.x + dx + (Math.random() * 8 - 4), y: this.top(a) - (typeof t === 'number' ? 7 * sc - 5 : -4) + dy, t: 0, m: sc < 2 && typeof t === 'number' ? .6 : .95, s: t, c, sc }); }
  spark(x, y, cols, n = 12, sp = 90) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (.3 + Math.random()); this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: .3 + Math.random() * .3, c: cols[i % cols.length] }); } }
  say(t, col, ms = 700) { this.banner = { t, col, t0: this.t, ms: ms / 1000 }; }
  /* everyone's Speed spins, then lands */
  async rollSpd() { for (let i = 0; i < 7 && !this.skip; i++) { this.root.querySelectorAll('.spd b').forEach(n => n.textContent = 1 + Math.floor(Math.random() * 8)); SFX.play('tick'); await this.W(42); } this.sync(); this.root.querySelectorAll('.spd').forEach(n => n.classList.add('new')); SFX.play('settle', 3); await this.W(80); }
  async rollGroup(vals, sides, mod, cx, y, o) {
    const per = 6, sp = 20, D1 = vals.map((v, i) => { const row = Math.floor(i / per), inr = Math.min(per, vals.length - row * per), k = i % per; return { n: sides, v, x: cx + (k - (inr - 1) / 2) * sp, y: y - row * 19, set: false, t0: performance.now() + i * 20, max: v >= sides, ...o }; }); this.dice.push(...D1); return { D1, mod };
  }
  async settle(groups, tumble) { const t0 = performance.now(); let n = 0; await this.W(tumble); const m = Math.max(...groups.map(g => g.D1.length)); for (let i = 0; i < m; i++) { groups.forEach(g => { if (g.D1[i]) g.D1[i].set = true; }); SFX.play('settle', Math.min(8, i)); if (i < 6) await this.W(m > 4 ? 32 : 55); } }

  async on(type, d) {
    const b = this.b, h = this.h, g = this.g; if (!this.live) return;
    switch (type) {
      case 'begin': this.sync(true); { const bs = b.foes.find(f => f.d.boss || f.d.elite); if (bs) { SFX.play('boss'); this.say(bs.d.n.toUpperCase().replace(/[^A-Z0-9 !]/g, ' '), C.red3, 1300); await this.W(1100); } else await this.W(250); } break;
      case 'turn': this.sync(); g.tut('turn', b); await this.rollSpd(); break;
      case 'banner': this.say(d.t, d.col === 'win' ? C.grn : C.red3, 800); SFX.play(d.col === 'win' ? 'win' : 'lose'); await this.W(650); break;
      case 'draw': this.hand(); SFX.play('draw', b.hand.length); await this.W(45); break;
      case 'shuffle': SFX.play('dash'); this.sync(); break;
      case 'play': this.sync(); SFX.play('card'); if (d.intent) { this.root.classList.add('cine'); this.dimT = .55; this.focus(.12, d.foe ? (h.x + this.act(d.foe).x) / 2 : this.VW / 2); } await this.W(60); break;
      case 'clashStart': {
        const a = this.act(d.foe), cx = Math.round(this.VW / 2), gap = 10, fw = sprite(d.foe.id).w / 2; this.big = []; this.dice = []; h.lead = a.lead = 1;
        const dy = Math.round(this.por ? this.gy - 118 : Math.max(48, this.gy - 74)), wd = this.VW * (this.por ? .25 : .24), col = [{ col: C.cy, hi: C.cy3, lo: C.cy1 }, { col: C.red2, hi: C.red3, lo: C.red1 }];
        const side = (x, n, s, o, name, c) => { const q = { x, dy, n, D1: s.n ? Array.from({ length: n }, (_, i) => { const row = Math.floor(i / 6), inr = Math.min(6, n - row * 6), k = i % 6; return { n: s.s, v: s.s, x: x + (k - (inr - 1) / 2) * 20, y: dy - row * 19, set: true, max: false, alpha: .55, t0: 0, ...o }; }) : [], col: [o.col, o.hi, C.white] }; q.name = { x, y: dy - 20 - 19 * Math.floor((Math.max(1, n) - 1) / 6), s: name, c, sc: 1 }; this.dice.push(...q.D1); this.big.push(q.name); return q; };
        this.C = { cx, dy, L: side(Math.round(cx - wd), d.na, d.a.d, col[0], cardName(d.card), C.cy3), R: side(Math.round(cx + wd), d.nb, d.b.d, col[1], d.intent.mv.n, C.red3) };
        this.pose('wind'); h.ln -= 5; a.ln += 7; await this.W(80); this.pose('hit'); this.dust(h.x, 6); this.dust(a.x, 6); SFX.play('dash'); await Promise.all([this.rush(h, cx - gap - 13, 130, '#4f7fd8'), this.rush(a, cx + gap + fw - 2, 130, '#a82038')]); this.star((h.x + a.x) / 2, this.gy - 17, 17, FC.gold); this.ring((h.x + a.x) / 2, this.gy - 17, 30, '#ffffff', { m: .22 }); this.chunks(cx, this.gy - 17, 14, ['#ffffff', '#ffe28a', '#9cf6ff'], { k: 'shard', sp: 210, up: 40 }); SFX.play('clang'); SFX.play('thud'); this.shake = 4; await this.stop(60); h.rv -= 110; a.rv += 110; await Promise.all([this.tw(h, { x: cx - gap - 22 }, 100), this.tw(a, { x: cx + gap + fw + 10 }, 100)]); break;
      }
      /* one roll of the clash: everything still whole is thrown again */
      case 'clashRoll': {
        const { L, R, cx, dy } = this.C, a = this.act(d.foe), now = performance.now(), win = d.res === 'win', tie = d.res === 'tie', first = !d.r && !d.re; const thrown = d.re ? [L] : [L, R];
        for (const [q, r] of [[L, d.A], [R, d.B]]) if (thrown.includes(q)) q.D1.slice(0, r.v.length).forEach((x, i) => Object.assign(x, { n: r.s, v: r.v[i], max: r.v[i] >= r.s, set: false, alpha: 1, t0: now + i * 20 }));
        this.big = [L.name, R.name]; if (d.A.alt) this.big.push({ x: L.x, y: L.name.y - 11, s: 'BEST OF 2', c: C.yel, sc: 1 }); if (d.B.alt) this.big.push({ x: R.x, y: R.name.y - 11, s: 'BEST OF 2', c: C.yel, sc: 1 }); if (d.inv) this.big.push({ x: cx, y: dy + 8, s: 'LOW WINS', c: C.pu3, sc: 1 });
        await this.settle(thrown.map((q, k) => ({ D1: q.D1.slice(0, (k ? d.B : d.A).v.length) })), first ? 260 : 170); const T = (q, r) => { const o = { x: q.x, y: dy + 13, s: String(r.total), c: C.white, sc: 2, m: r.v.length ? r.mod : 0 }; this.big.push(o); return o; }, la = T(L, d.A), lb = T(R, d.B); await this.W(first ? 190 : 130);
        if (tie) { la.c = lb.c = C.yel; SFX.play('tie'); this.big.push({ x: cx, y: dy - 4, s: 'TIE', c: C.yel, sc: 1 }); await this.clashSwing(d.foe, d.r, false, true); await this.W(110); break; }
        const W1 = win ? la : lb, L1 = win ? lb : la; W1.c = win ? C.grn : C.red3; W1.sc = 3; W1.y -= 3; L1.c = C.n5; await this.clashSwing(d.foe, d.r, win); break;
      }
      /* the loser's rightmost die shatters and stays on the table as an empty shape */
      case 'clashBreak': {
        const mine = d.who === 'p', q = mine ? this.C.L : this.C.R, left = mine ? d.na : d.nb, x = q.D1[left], px = x ? x.x : q.x, py = x ? x.y : this.C.dy + 18; if (x) x.gone = performance.now() + (this.skip ? 0 : 90); await this.W(90); SFX.play('shatter'); this.shake = 3; this.spark(px, py, q.col, 18, 120);
        await this.W(left ? 190 : 130); break;
      }
      case 'askReroll': return this.ask(d);
      case 'clashEnd': {
        const a = this.act(d.foe); if (d.res === 'win') { SFX.play(d.crit ? 'crit' : 'win'); if (d.crit) { this.say('CRITICAL', C.yel, 700); this.shake = 4; this.flash = .15; } g.tut('win', b); } else { SFX.play('lose'); g.tut('lose', b); }
        const { L, R, cx, dy } = this.C, q = d.res === 'win' ? L : R, c = d.res === 'win' ? C.grn : C.red3; this.big = this.big.filter(o => o.s !== 'BEST OF 2'); this.big.push({ x: cx, y: this.por ? L.name.y - 36 : dy - 6, s: d.res === 'win' ? 'WIN' : 'LOSE', c, sc: 2 }); if (d.mul < 1) this.big.push({ x: q.x, y: q.name.y - 13, s: (d.res === 'win' ? 'YOUR HIT -' : 'ITS HIT -') + Math.round(100 - d.mul * 100) + '%', c: C.org3, sc: 1 });
        await this.W(d.crit ? 380 : d.mul < 1 ? 420 : 260); this.dice = []; this.big = []; this.sync(); break;
      }
      case 'powRoll': {
        const all = d.targets && d.targets.length > 1, blk = d.kind === 'blk', t = blk || d.who === 'e' ? h : d.foe ? this.act(d.foe) : this.act(d.targets[0]), src = d.who === 'e' ? this.act(d.foe) : h;
        if (d.solo) { this.dimT = .3; this.say(d.intent.mv.n, C.red3, 700); } if (blk) this.pose((ANIM[d.card.id] || {}).w || 'guard'); else this.windUp({ ...d, card: d.who === 'e' ? null : d.card });
        const x = clamp(all ? this.VW * .66 : t.x, 48, this.VW - 48), y = Math.max(26, this.top(t) - 22); this.dice = []; const G = await this.rollGroup(d.r.v, d.r.s, d.r.mod, x, y, blk ? { col: C.bl, hi: C.cy3, lo: C.bl1 } : { col: C.org, hi: C.org3, lo: C.org1 }); await this.settle([G], d.solo ? 130 : 170);
        this.big = [{ x, y: y + 11, s: (blk ? '+' : '') + (d.half ? Math.floor(d.r.total / 2) : d.r.total), c: blk ? C.cy3 : C.yel, sc: 2, tag: d.mul < 1 ? '-' + Math.round(100 - d.mul * 100) + '%' : 0 }]; await this.W(150);
        if (blk) { h.lead = 1; await this.guard(d); } src.lead = 1; setTimeout(() => { this.dice = []; this.big = []; }, this.skip ? 0 : 200); break;
      }
      case 'strike': await this.strike(d); break;
      case 'cast': h.lead = 1; await this.cast(d); break;
      case 'die': { const a = this.act(d.who); SFX.play('die'); a.dead = true; this.sync(); this.breakUp(a, d.last); await this.W(d.last ? 420 : 220); break; }
      case 'block': { const a = this.act(d.who); SFX.play('block'); a.sh = .4; this.pop(a, '+' + d.n, C.cy3, 2); this.sync(); await this.W(130); break; }
      case 'heal': { SFX.play('heal'); this.pop(this.act(d.who), '+' + d.n, C.grn, 2); this.sync(); await this.W(160); break; }
      case 'status': { const a = this.act(d.who); SFX.play('status'); this.pop(a, STATUS[d.id].n.replace(/[^A-Za-z ]/g, ' ') + ' ' + d.n, STATUS[d.id].col, 1, -8); this.sync(); await this.W(150); break; }
      case 'note': { const a = d.foe ? this.act(d.foe) : h; this.pop(a, d.t, { en: C.yel, sync: C.cy, prog: C.pu3, lose: C.red3 }[d.col] || C.white, 1, -8); this.sync(); await this.W(160); break; }
      case 'foeBuff': { const a = this.act(d.foe); SFX.play('buff'); this.say(d.intent.mv.n, C.pu3, 650); a.qv -= 4; await this.W(90); a.vy = 110; this.aura(a, d.intent.mv.k === 'def' ? FC.cyan : FC.purple, 16); await this.W(300); break; }
      case 'phase': { SFX.play('boss'); this.flash = .25; this.shake = 6; this.say('PHASE ' + d.foe.phase, C.red3, 1000); this.sync(); this.hint(d.t); await this.W(1000); break; }
      /* reinforcements walk on from the right, and everyone makes room */
      case 'summon': { const a = this.mk(d.foe); a.x = this.VW + 40; this.f[d.foe.uid] = a; this.addFoe(d.foe); this.spread(); this.place(); this.sync(); if (d.first) g.tut('summon', b); SFX.play('dash'); a.trail = FOE_GLOW[d.foe.id]; a.tx = a.x; await Promise.all(this.f.filter(f => !f.dead).map(f => this.tw(f, { x: f.hx }, f === a ? 300 : 220))); a.trail = null; a.vy = 90; this.ring(a.x, this.gy + 1, 30, FOE_GLOW[d.foe.id], { flat: 1, z: 0 }); await this.W(150); break; }
      case 'flee': for (const e of d.list) { const a = this.act(e); a.face = false; a.trail = '#5a6070'; a.tx = a.x; } this.sync(); SFX.play('dash'); await Promise.all(d.list.map(e => this.tw(this.act(e), { x: this.VW + 60 }, 420, ease.in))); d.list.forEach(e => { this.act(e).dead = true; this.act(e).a = 0; }); break;
      case 'house': await this.houseThrow(d); break;
      case 'point': SFX.play('crit'); SFX.play('coin'); this.say('POINT ' + d.sum + (d.hard ? ' THE HARD WAY' : ''), C.yel, 700); this.chunks(this.C.L.x, this.C.dy + 18, 22, ['#ffe28a', '#ffb43c', '#ffffff'], { up: 120, sp: 130 }); await this.W(280); break;
      case 'junk': { const a = this.act(d.foe); for (let i = 0; i < d.n; i++) { SFX.play('draw', i); this.fly({ x0: a.x - this.half(a) * .5, y0: this.mid(a), x1: 14, y1: this.VH - 6, ms: 380, arc: 34, spr: 'fx_marker', spin: 9, face: 0 }); await this.W(110); } await this.W(260); this.pop(h, d.n + ' ' + CARDS[d.id].n.toUpperCase() + 'S', C.red3, 1, -8); this.sync(); await this.W(150); break; }
      case 'dot': case 'inst': break;
      case 'overclock': SFX.play('buff'); SFX.play('power'); this.aura(h, FC.gold, 24, .6); this.bolt(h.x - 12, this.gy - 50, h.x + 6, this.gy, FC.cyan, .3); this.ring(h.x, this.mid(h), 46, '#ffe28a'); this.pop(h, 'OVERCLOCK', C.yel, 1); this.sync(); break;
      case 'stim': SFX.play('loot'); this.pop(h, STIMS[d.id].n, C.white, 1); break;
      case 'endTurn': this.pick(null); this.sync(); await this.W(140); break;
      case 'exhaust': this.pop(h, 'EXHAUSTED', C.n6, 1, -4); break;
      case 'idle': this.focus(0); this.dimT = 0; this.dice = []; this.big = []; this.root.classList.remove('cine'); h.lead = 0; h.act = null; h.trail = null; h.a = 1; this.darkT = 0; this.f.forEach(f => { f.lead = 0; f.trail = null; f.sx = 1; }); this.skip = false; Promise.all([this.tw(h, { x: h.hx, oy: 0 }, 130), ...this.f.map(f => this.tw(f, { x: f.hx, oy: 0 }, 130))]); this.sync(); g.tut('idle', b); break;
      case 'end': this.focus(0); this.sync(); this.root.classList.remove('cine'); this.dimT = 0; if (d.r === 'win') { await this.W(350); this.say('CLEARED', C.grn, 900); SFX.play('crit'); this.skip = false; await this.W(700); } else { this.h.dead = true; SFX.play('die'); h.act = 'hurt'; h.lead = 1; this.dimT = .8; this.impactFrame(120); await this.W(200); this.breakUp(h, true); await this.W(420); await sleep(500); } break;
    }
    if (b.phase === 'foe' && type === 'strike') this.f.forEach(f => { if (f.x !== f.hx && !f.dead) this.tw(f, { x: f.hx }, 100); });
  }
  /* the Dealer throws his two dice across the floor; where they stop is the rule for the turn */
  async houseThrow(d) {
    const a = this.act(d.foe), x0 = a.x - this.half(a) * .3, y0 = this.mid(a), cx = Math.round(this.VW * (this.por ? .5 : .43)), y1 = this.gy + 12, m = 1.55, hot = { low: '#d9b3ff', dbl: '#ffe28a', seven: '#ff8a96', yo: '#a5f5b4', point: '#ffd36a' }[d.rule]; a.ln -= 9; SFX.play('d20');
    [d.a, d.b].forEach((v, i) => this.add({ m, d: (g, P, u, t) => { const q = clamp(t / (.5 + i * .09), 0, 1), x1 = cx + (i ? 13 : -13), x = lerp(x0, x1, ease.out(q)), h = Math.abs(Math.cos(q * Math.PI * 2.5)) * (1 - q) * 34, y = lerp(y0, y1, Math.min(1, q * 2.2)) - (q < .45 ? 0 : h), s = 18 * (t > 1.35 ? 1 - (t - 1.35) * 5 : 1); if (s <= 0) return; g.globalAlpha = .5; P.e(x, y1 + 1, 9, 2.4, '#050509'); g.globalAlpha = 1; pipDie(g, x, y - s / 2, s, q < 1 ? 1 + Math.floor(hash2(Math.floor(t * 26), i) * 6) : v, q < 1 ? (1 - q) * 11 * (i ? 1 : -1) : 0, q >= 1 ? hot : null); } }));
    await this.W(500); SFX.play('settle', 2); this.dust(cx - 13, 3); await this.W(90); SFX.play('settle', 5); this.dust(cx + 13, 3); this.shake = 2; this.say(this.rule(), hot, 850); this.sync(); this.g.tut('house', this.b); const T = $('#table'); T.classList.remove('new'); void T.offsetWidth; T.classList.add('new'); if (d.rule === 'dbl') { this.flash = .12; SFX.play('crit'); } else SFX.play(d.rule === 'yo' ? 'win' : 'status'); await this.W(620);
  }
  ask(d) {
    if (this.skip) this.skip = false; const n = el(`<div id="ask"><b>Your last die loses, ${d.A.total} to ${d.B.total}</b><div><button class="btn yes">${d.free ? 'Reroll free' : 'Reroll it <s>2 SYNC</s>'}</button><button class="btn dim no">Let it break</button></div><p>${Math.round(d.odds * 100)}% to win the clash if you do</p></div>`); this.root.appendChild(n); this.g.cine = true; this.g.tut('ask', this.b);
    return new Promise(r => { const done = v => { n.remove(); this.g.cine = false; this.askKey = null; if (v) SFX.play('d20'); r(v); }; $('.yes', n).onclick = e => { e.stopPropagation(); done(true); }; $('.no', n).onclick = e => { e.stopPropagation(); done(false); }; this.askKey = done; });
  }
  key(k) {
    if (this.askKey) { if (k === 'r' || k === 'Enter') this.askKey(true); else if (k === ' ' || k === 'Escape') this.askKey(false); return true; } const b = this.b;
    if (b.busy) { if (k === ' ' || k === 'Enter') this.skip = true; return true; }
    if (/^[0-9]$/.test(k)) { const c = b.hand[(+k + 9) % 10]; if (c) { if (!b.usable(c)) { SFX.play('bad'); this.hint(this.whyNot(c)); } else { this.pick(this.arm === c ? null : c); if (this.arm) this.cycle(1); } } return true; }
    if ((k === 'ArrowRight' || k === 'ArrowLeft' || k === 'Tab') && this.arm) { this.cycle(k === 'ArrowLeft' ? -1 : 1); return true; }
    if ((k === 'Enter' || k === ' ') && this.arm && this.aim) { this.commit(this.aim); return true; } if (k === 'e') { this.endTurn(); return true; } if (k === 'q') { this.overclock(); return true; } if (k === 'Escape' && this.arm) { this.pick(null); return true; } return false;
  }
  cycle(dir) { const c = this.arm, d = cardDef(c), L = []; if (d.cl) this.root.querySelectorAll('.intent:not(.lock)').forEach(n => { const t = this.byIntent(+n.dataset.i); if (t) L.push({ ...t, el: n }); }); if (this.b.needsFoe(c) || (d.ty === 'atk' && d.all)) this.b.alive().filter(e => d.ty !== 'atk' || this.b.canOpen(e)).forEach(e => L.push({ foe: e, el: $(`.foe[data-u="${e.uid}"] .body`) })); if (this.canSelf(c) && d.ty !== 'atk') L.push({ self: true, el: $('#me') }); if (!L.length) return; const i = this.aim ? L.findIndex(t => t.el === this.aim.el) : (dir > 0 ? -1 : 0); this.aimAt(L[(i + dir + L.length) % L.length]); }

  draw(g, dt) {
    this.t += dt; const VW = this.VW, VH = this.VH, t = this.t, P = new Pen(g), S = this.g.opt.shake, sh = S ? this.shake : 0, fz = this.stopT > 0 && !this.skip, fd = fz ? 0 : dt * (this.g.opt.fast ? 2 : 1); this.stopT = this.skip ? 0 : Math.max(0, this.stopT - dt);
    this.shake = Math.max(0, this.shake - dt * 26); this.dim = lerp(this.dim, this.dimT, 1 - Math.pow(.0001, dt)); this.dark = lerp(this.dark, this.darkT, 1 - Math.pow(.00001, dt)); this.flash = Math.abs(this.flash) < .01 ? 0 : this.flash * Math.pow(.0005, dt); this.zoom *= Math.pow(.002, dt); if (this.zoom < .002) this.zoom = 0; this.kt += dt; const kk = S ? Math.exp(-this.kt * 15) * Math.cos(this.kt * 44) : 0, inv = this.inv > 0; this.inv = Math.max(0, this.inv - dt);
    this.camera(dt); g.save(); if (this.zoom) { const z = 1 + this.zoom; g.translate(this.zx, this.zy); g.scale(z, z); g.translate(-this.zx, -this.zy); } g.translate(Math.round((Math.random() - .5) * sh + this.kx * kk), Math.round((Math.random() - .5) * sh + this.ky * kk)); if (inv) { g.fillStyle = '#0c0814'; g.fillRect(-20, -20, VW + 40, VH + 40); } else { g.drawImage(this.bg, 0, 0, VW, VH); this.back(g, P, t); if (this.dark > .02) { g.globalAlpha = this.dark * .82; g.fillStyle = '#04040a'; g.fillRect(-20, -20, VW + 40, VH + 40); g.globalAlpha = 1; } }
    if (this.lines > 0) { const q = this.lines / .22; this.lines = Math.max(0, this.lines - dt); g.globalAlpha = q * .8; for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + hash2(i, 3) * .1, r0 = VW * (.16 + hash2(i, 5) * .12), n = 16; for (let k = 0; k < n; k++) { const r = r0 + k * VW * .035, w = .5 + k * .16; P.r(this.zx + Math.cos(a) * r - w / 2, this.zy + Math.sin(a) * r * .8 - w / 2, w, w, inv ? '#ffffff' : '#cfd6e6'); } } g.globalAlpha = 1; }
    const who = [this.h, ...this.f].sort((a, b) => (a.lead | 0) - (b.lead | 0)); let dimmed = false; const dimNow = () => { if (this.dim > .02 && !inv) { g.globalAlpha = this.dim; g.fillStyle = C.ink; g.fillRect(-20, -20, VW + 40, VH + 40); g.globalAlpha = 1; } dimmed = true; this.drawFx(g, P, 0, fd); this.drawGhosts(g, fd); };
    for (const a of who) {
      if (a.lead && !dimmed) dimNow(); this.springs(a, fd); if (a.a <= 0) { a.fl = 0; continue; } a.fl = Math.max(0, a.fl - fd); a.sh = Math.max(0, (a.sh || 0) - dt); const me = a === this.h, id = me ? this.g.run.hero : a.e.id, s = sprite(id), jig = fz && a.hurt > 0 ? (Math.floor(t * 60) % 2 ? 1.5 : -1.5) : 0, x = Math.round((a.x + a.rx + jig) * HD) / HD, y = this.gy + Math.round(a.oy - a.up);
      shadow(g, x, this.gy + 1, s.w / 2.6 * (1 - Math.min(.5, a.up / 90))); if (a.a > .9 && !inv) { g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.globalAlpha = .2; g.drawImage(lightDisc(me ? '#7fb8d0' : FOE_GLOW[id] || '#ffffff'), x - s.w * .9, this.gy - 5, s.w * 1.8, 14); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'source-over'; }
      const lean = a.ln * (a.face ? -1 : 1), so = { left: a.face, act: me ? (a.hurt > 0 ? 'hurt' : a.act || 'rest') : undefined, frame: t * 5 + (me ? 0 : a.e.uid * 1.3), flash: a.fl > 0, col: inv ? (a.lead || a.hurt > 0 ? '#ffffff' : '#2b2336') : undefined, alpha: a.a, sy: a.sq * (1 + a.q), sx: a.sx * (1 - a.q * .8), lean: Math.abs(lean) > .4 ? lean : 0 }; drawSprite(g, id, x, y, so); if (!so.flash && !inv) { g.globalCompositeOperation = 'lighter'; drawSprite(g, id, x, y, { ...so, glow: 1, alpha: a.a * (.45 + Math.sin(t * 5 + x) * .1) }); g.globalCompositeOperation = 'source-over'; }
      const bl = me ? this.b.p.block : a.e.block; if ((bl > 0 || a.sh > 0) && !inv) { g.globalAlpha = a.sh > 0 ? .75 : .32; const w = Math.round(s.w / 2) + 4, H = s.h + 2, d = a.face ? -1 : 1; for (let i = 0; i < H; i += 1) { const k = Math.round(Math.sin(i / H * Math.PI) * 4); P.r(x + d * (w - 3 + k), y - H + i, 2, 1, a.sh > .25 ? C.white : i % 4 ? C.bl : C.cy3); } g.globalAlpha = 1; }
      if (!me && a.e.phase > 1 && Math.random() < .25) this.sparks.push({ x: x + (Math.random() - .5) * s.w * .7, y: y - Math.random() * s.h, vx: 0, vy: -26, t: .5, c: C.red3 });
      if (me && this.b.p.st.iai > 0 && !inv) for (let i = 0; i < this.b.p.st.iai; i++) { const q = t * 2.2 + i / this.b.p.st.iai * TAU, f = Math.sin(q); const X = x + Math.cos(q) * 20, Y = this.gy - 15 + f * 4; g.globalAlpha = f > 0 ? 1 : .55; P.r(X - 1, Y - 4, 2, 7, '#4f7fd8').r(X - .5, Y - 5, 1, 8, '#ffffff').r(X - 1.5, Y + 2, 3, 1, '#ffe28a'); g.globalAlpha = 1; }
    }
    if (!dimmed) dimNow(); this.drawFx(g, P, 1, fd); this.sweepFx();
    if (this.arm && this.drag && this.mx != null) { const k = this.g.px, r = this.root.getBoundingClientRect(), n = this.cards.get(this.arm), q = n && n.getBoundingClientRect(); if (q) { const x0 = (q.left + q.width / 2 - r.left) / k, y0 = (q.top - r.top) / k, x1 = (this.mx - r.left) / k, y1 = (this.my - r.top) / k, cx = x0, cy = Math.min(y0, y1) - 24, col = this.aim ? C.yel : C.n6; for (let i = 0; i <= 14; i++) { const u = i / 14, X = (1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x1, Y = (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y1, z = i === 14 ? 5 : 3; P.r(X - z / 2 - 1, Y - z / 2 - 1, z + 2, z + 2, C.ink).r(X - z / 2, Y - z / 2, z, z, (i + Math.floor(t * 12)) % 3 ? col : C.white); } } }
    for (const s of this.sparks) { s.t -= fd; s.x += s.vx * fd; s.y += s.vy * fd; s.vy += 160 * fd; P.r(s.x, s.y, s.t > .3 ? 2 : 1, s.t > .3 ? 2 : 1, s.c); } this.sparks = this.sparks.filter(s => s.t > 0);
    const now = performance.now(); for (const d of this.dice) { if (d.gone) { const q = d.gone > now ? 1 - (d.gone - now) / 90 : 0; if (d.gone > now) drawDie(g, d.n, d.v, d.x + (Math.random() - .5) * 4, d.y, { ...d, sc: 1 + q * .25 }); else drawDie(g, d.n, null, d.x, d.y, { col: C.n4, turn: 0, alpha: .5, sc: .8 }); } else if (!d.set) { const f = Math.floor((now - d.t0) / 50); if (f !== d.f) { d.f = f; d.rv = 1 + Math.floor(Math.random() * d.n); if (Math.random() < .3) SFX.play('tick'); } drawDie(g, d.n, d.rv, d.x + Math.sin(now / 40 + d.x) * 1.5, d.y - Math.abs(Math.sin(now / 90 + d.x)) * 7, { ...d, turn: 1 + f % 7 }); } else drawDie(g, d.n, d.v, d.x, d.y, d); }
    for (const b of this.big) { pxText(g, b.s, b.x, b.y, b.c, b.sc); if (b.m) pxText(g, (b.m > 0 ? '+' : '') + b.m, b.x + txtW(b.s, b.sc) / 2 + 4, b.y + (b.sc > 2 ? 9 : 4), C.n6, 1, 0); if (b.tag) pxText(g, b.tag, b.x + txtW(b.s, b.sc) / 2 + 5, b.y + 4, C.red3, 1, 0); }
    for (const p of this.pops) { p.t += dt; const u = p.t / p.m; g.globalAlpha = u > .75 ? (1 - u) * 4 : 1; const sc = p.sc + (typeof p.s === 'number' && p.t < .07 ? 1 : 0); pxText(g, p.s, clamp(p.x, txtW(p.s, sc) / 2 + 2, VW - txtW(p.s, sc) / 2 - 2), p.y - (sc - p.sc) * 3 - ease.out(Math.min(1, u * 1.6)) * 16, p.t < .05 ? C.white : p.c, sc); g.globalAlpha = 1; } this.pops = this.pops.filter(p => p.t < p.m);
    if (this.banner) { const u = (t - this.banner.t0) / this.banner.ms; if (u >= 1) this.banner = null; else { const s = String(this.banner.t).replace(/[^A-Za-z0-9 !+?-]/g, ' '), sc = txtW(s, 3) < VW - 20 ? 3 : txtW(s, 2) < VW - 12 ? 2 : 1, y = Math.round(this.por ? VH * .13 : VH * .2), a = u < .12 ? u / .12 : u > .85 ? (1 - u) / .15 : 1; g.globalAlpha = a * .8; P.r(0, y - 7 * sc / 2 - 5, VW, 7 * sc + 10, C.ink).r(0, y - 7 * sc / 2 - 5, VW, 1, this.banner.col).r(0, y + 7 * sc / 2 + 4, VW, 1, this.banner.col); g.globalAlpha = a; pxText(g, s, VW / 2, y - 7 * sc / 2, this.banner.col, sc); g.globalAlpha = 1; } }
    if (this.flash) { g.globalAlpha = Math.min(.7, Math.abs(this.flash) * 3); g.fillStyle = this.flash > 0 ? C.white : C.red2; g.fillRect(-9, -9, VW + 18, VH + 18); g.globalAlpha = 1; }
    g.restore();
  }
  /* the living parts of the street: signs, fires, rain, smog */
  back(g, P, t) {
    const VW = this.VW, H = this.gy + 24, f = this.floor, bg = this.bg; for (const q of bg.lamps) { const c = fit(q.k).gr; if (!c) continue; g.globalAlpha = flick(t, q.ph); g.drawImage(c, q.x / HD, q.y / HD, c.width / HD, c.height / HD); }
    g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; for (const [x, y] of bg.fires || []) { g.globalAlpha = .22 + hash2(Math.floor(t * 9), x | 0) * .14; g.drawImage(lightDisc('#ff6a1e'), x / HD - 40, y / HD - 30, 80, 60); }
    if (f !== 2) { const bx = VW * (.5 + Math.sin(t * .23) * .5), a = Math.sin(t * .31) * .3; g.globalAlpha = .055; g.fillStyle = THEME[f].spot; g.beginPath(); g.moveTo(bx, -4); g.lineTo(bx + Math.sin(a - .1) * 200, 200); g.lineTo(bx + Math.sin(a + .1) * 200, 200); g.fill(); } g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'source-over';
    drawFog(g, VW, H + 6, t * 5, 0, t, THEME[f].fog, .13);
    if (ZONE_ART[f]) ZONE_ART[f].air(P, g, VW, H, 0, 0, t, .7);
    else if (f === 1) for (let i = 0; i < 64; i++) { const a = hash2(i, 3), x = (a * VW * 1.2 - t * 50 + VW * 90) % VW, y = (hash2(i, 5) * H + t * (280 + i * 3)) % H; g.globalAlpha = .1 + a * .2; P.r(x, y, .5, 5 + a * 5, '#a8cfe0'); }
    else for (let i = 0; i < 34; i++) { const a = hash2(i, 3), x = (a * VW + Math.sin(t + i) * 7 + VW) % VW, y = f === 2 ? (hash2(i, 5) * H - t * (14 + i) + H * 99) % H : (hash2(i, 5) * H + t * (4 + i / 4)) % H; g.globalAlpha = f === 2 ? .5 + Math.sin(t * 6 + i * 3) * .4 : .1 + .22 * Math.max(0, Math.sin(t * 2 + i * 2)); P.r(x, y, i % 5 ? .5 : 1, i % 5 ? .5 : 1, f === 2 ? (i % 3 ? '#ff8a2e' : '#ffd05a') : i % 3 ? '#8d86a6' : '#d9a441'); } g.globalAlpha = 1;
  }
}
