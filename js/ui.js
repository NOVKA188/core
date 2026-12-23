'use strict';
/* Menus and overlays. Each one-shot screen returns a Promise with the player's choice. */
/* a postcard of a district: its battle backdrop with some of the people who live there */
const _zu = {};
function zoneURL(z) {
  if (_zu[z]) return _zu[z]; const W = 210, H = 112, gy = 84, c = newCanvas(W * HD, H * HD), g = c.getContext('2d'); g.scale(HD, HD); g.imageSmoothingEnabled = false; const bg = paintBackdrop(z, W, H, gy); g.drawImage(bg, 0, 0, W, H);
  const who = [GROUPS[z].elite[0], ...new Set(GROUPS[z].norm.flat())].slice(0, 4), P = new Pen(g); who.forEach((id, i) => { const x = Math.round(W * (.72 - i * .2)), y = gy + (i % 2) * 6; shadow(g, x, y + 1, sprite(id).w / 2.6); drawSprite(g, id, x, y, { frame: i }); }); drawFog(g, W, H, z * 90, 0, 0, THEME[z].fog, .12); if (ZONE_ART[z]) ZONE_ART[z].air(P, g, W, H, 0, 0, 3, .4); vignette(g, W, H, .5); return _zu[z] = c.toDataURL();
}

class UI {
  constructor(game) { this.g = game; this.m = $('#modal'); this.m2 = $('#modal2'); this.tipEl = $('#tip'); }
  open(html, cls = '', layer = 1) { const m = layer === 2 ? this.m2 : this.m; m.innerHTML = `<div class="panel ${cls}">${html}</div>`; m.hidden = false; this.tip(null); const f = $('button:not([disabled])', m); if (f && !this.g.touch) f.focus({ preventScroll: true }); return m.firstChild; }
  close(layer = 1) { const m = layer === 2 ? this.m2 : this.m; m.hidden = true; m.innerHTML = ''; this.tip(null); }
  get busy() { return !this.m.hidden || !this.m2.hidden; }
  tip(n, html, cls = '') {
    const t = this.tipEl; if (!n || !html) { t.hidden = true; return; } t.className = cls; t.innerHTML = html; t.hidden = false; const r = n.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight, W = innerWidth, H = innerHeight;
    let x = r.right + 10, y = r.top; if (cls === 'kw') { x = r.right + 34 * this.g.u; y = r.top - 90 * this.g.u; if (x + w > W - 8) x = r.left - w - 34 * this.g.u; } else if (x + w > W - 8) x = r.left - w - 10; if (x < 8) { x = clamp(r.left, 8, W - w - 8); y = r.bottom + 10; if (y + h > H - 8) y = r.top - h - 10; } t.style.left = clamp(x, 8, W - w - 8) + 'px'; t.style.top = clamp(y, 8, Math.max(8, H - h - 8)) + 'px';
  }
  toast(t, col) { const n = el(`<div class="toast"${col ? ` style="--c:${col}"` : ''}>${t}</div>`); $('#toasts').appendChild(n); setTimeout(() => n.remove(), 2600); }
  relicHTML(id) { return `<span class="relic" data-r="${id}" tabindex="0"><img alt="${RELICS[id].n}" src="${relicURL(id)}"></span>`; }
  bindRelics(root) { root.querySelectorAll('.relic').forEach(n => { const r = RELICS[n.dataset.r], f = () => this.tip(n, `<b>${r.n}</b><p>${r.t}</p>`); n.onpointerenter = f; n.onfocus = f; n.onclick = f; n.onpointerleave = n.onblur = () => this.tip(null); }); }
  bindKw(root) { root.querySelectorAll('[data-c]').forEach(n => { const c = this._cards[n.dataset.c], k = keywordsFor(c); n.onpointerenter = e => { if (k && e.pointerType === 'mouse') this.tip(n, k); }; n.onpointerleave = () => this.tip(null); }); }
  cardsHTML(cards, tag = 'button', extra = () => '') { this._cards = cards; return `<div class="cards">${cards.map((c, i) => `<${tag} class="cbox" data-c="${i}">${cardHTML(c)}${extra(c, i)}</${tag}>`).join('')}</div>`; }

  hud() {
    const r = this.g.run, h = $('#hud'); if (!r) { h.hidden = true; return; } h.hidden = false; const b = this.g.battle, hp = b ? b.p.hp : r.hp, mx = b ? b.p.max : r.max;
    $('#who').innerHTML = `<img alt="" src="${faceURL(r.hero)}"><div><b>${HEROES[r.hero].n}</b><div class="hp"><i style="width:${hp / mx * 100}%"></i><b>${hp}/${mx}</b></div></div>`;
    $('#chits').innerHTML = icon('chit', C.yel) + r.chits; $('#relics').innerHTML = r.relics.map(x => this.relicHTML(x)).join(''); this.bindRelics($('#relics'));
    $('#stims').innerHTML = [0, 1, 2].map(i => r.stims[i] ? `<button class="stim" data-i="${i}"><img alt="${STIMS[r.stims[i]].n}" src="${stimURL(r.stims[i])}"></button>` : '<span class="stim nil"></span>').join('');
    $('#stims').querySelectorAll('button').forEach(n => { const s = STIMS[r.stims[n.dataset.i]]; n.onpointerenter = () => this.tip(n, `<b>${s.n}</b><p>${s.t}${s.field ? ' Click to use now.' : ' Use it in battle.'}</p>`); n.onpointerleave = () => this.tip(null); n.onclick = () => { if (b || !s.field) return this.tip(n, `<b>${s.n}</b><p>${s.t} Use it in battle.</p>`); r.stims.splice(+n.dataset.i, 1); this.g.heal(14); this.hud(); }; });
    const g = $('#gun'), G = r.gun === 'side' || !GUNS[r.gun] ? { ...GUNS.side, ...HEROES[r.hero].side } : GUNS[r.gun], j = r.job, J = j && JOBS[j.id]; g.innerHTML = `<img alt="${G.n}" src="${spriteURL(gunSprite(r.gun, r.hero))}">`; g.onpointerenter = g.onclick = () => this.tip(g, `<b>${G.n}</b><p>${G.t} Staggered enemies start the battle with ${this.g.gunFx()}.</p>`); g.onpointerleave = () => this.tip(null);
    $('#job').innerHTML = (J ? `<span class="${j.done ? 'ok' : ''}"><b>${J.t}</b> ${j.done ? 'done' : `${j.n}/${J.goal}`}</span>` : '') + Object.keys(r.drinks || {}).map(k => `<span style="--c:${DRINKS[k].col}"><b>${DRINKS[k].n}</b>${DRINKS[k].fights ? ` ${r.drinks[k]} fight${r.drinks[k] > 1 ? 's' : ''}` : ''}</span>`).join('');
    $('#floor').textContent = `Floor ${r.floor}: ${ZONES[r.zone].n}`; $('#bdeck').innerHTML = icon('deck', C.n6) + `<b>${r.deck.length}</b>`;
  }

  title() {
    const s = this.g.peek(); $('#title').hidden = false; $('#title').innerHTML = `<h1>Loaded City</h1><p class="lede">The House rolls dice for everything, and every chip is rigged. Pick your way up through its districts, break the odds, and roll for yourself.</p>
      <div class="menu">${s ? `<button class="btn big" id="cont">Continue <s>${HEROES[s.hero].n}, floor ${s.floor}</s></button>` : ''}<button class="btn big${s ? ' dim' : ''}" id="new">New run</button><button class="btn dim" id="help">How to play</button><button class="btn dim" id="sets">Settings</button></div>`;
    if (s) $('#cont').onclick = () => { this.g.audio(); this.g.load(); }; $('#new').onclick = () => { this.g.audio(); this.heroes(); }; $('#help').onclick = () => { this.g.audio(); this.help(); }; $('#sets').onclick = () => { this.g.audio(); this.settings(); };
  }
  heroes() {
    let h = this.g.opt.hero || 'tavi', st = this.g.opt.stakes || 'std'; const draw = () => {
      const H = HEROES[h], own = Object.keys(CARDS).filter(k => CARDS[k].h === h).length; const p = this.open(`<h2>Who is rolling?</h2><div class="heroes">${HERO_IDS.map(id => `<button class="hero${id === h ? ' on' : ''}" data-h="${id}" aria-pressed="${id === h}"><img alt="" src="${faceURL(id)}"><b>${HEROES[id].n.split(' ')[0]}</b><span>${HEROES[id].con}</span></button>`).join('')}</div>
        <div class="who"><div class="stand"><img alt="" src="${spriteURL(h, 0, 'rest')}"></div><div class="bio"><h3>${H.n} <span>${H.con}</span></h3><p class="ro">${H.role}. ${H.hp} HP, Speed ${H.sp[0]}–${H.sp[1]}, ${own} unique cards.</p><p>${H.style}</p><div class="rl"><img alt="" src="${relicURL(H.relic)}"><span><b>${RELICS[H.relic].n}</b> ${RELICS[H.relic].t}</span></div></div>${this.cardsHTML(H.sig.map(id => ({ id })), 'div')}</div>
        <div class="stakes">${Object.keys(STAKES).map(k => `<button class="btn small${k === st ? '' : ' dim'}" data-s="${k}">${STAKES[k].n}</button>`).join('')}<p>${STAKES[st].t}</p></div><div class="row"><button class="btn dim" id="back">Back</button><button class="btn big" id="go">Start run</button></div>`, 'wide pickhero'); this.bindKw(p);
      p.querySelectorAll('[data-h]').forEach(n => n.onclick = () => { h = n.dataset.h; SFX.play('ui'); draw(); }); p.querySelectorAll('[data-s]').forEach(n => n.onclick = () => { st = n.dataset.s; SFX.play('ui'); draw(); });
      $('#back').onclick = () => this.close(); $('#go').onclick = async () => { this.g.opt.hero = h; this.g.opt.stakes = st; this.g.saveOpt(); const z = await this.route(1); if (z) this.g.newRun(h, st, 0, z); else this.heroes(); };
    }; draw();
  }
  /* where to next: two districts, each with a view of the place and who runs it. Resolves to 0 if you turn back. */
  route(floor) {
    return new Promise(res => {
      const Z = zonesAt(floor), p = this.open(`<h2>${floor === 1 ? 'Where do you start?' : 'The lift goes two ways'}</h2><p class="hint">Floor ${floor} of 3. ${floor === 3 ? 'The Dealer is waiting at the end of both.' : 'Each district has its own enemies and its own boss.'}</p><div class="routes">${Z.map(z => `<button class="route" data-z="${z}" style="--c:${ZONES[z].col}"><img alt="" src="${zoneURL(z)}"><b>${ZONES[z].n}</b><span>${ZONES[z].t}</span><em>${GROUPS[z].elite.concat(GROUPS[z].boss).map(e => ENEMIES[e].n).join(' and ')}</em></button>`).join('')}</div><div class="row"><button class="btn dim" id="back">${floor === 1 ? 'Back' : 'Stay here'}</button></div>`, 'wide pickzone');
      const end = z => { this.close(); SFX.play(z ? 'gate' : 'ui'); res(z); }; p.querySelectorAll('[data-z]').forEach(n => n.onclick = () => end(+n.dataset.z)); $('#back', p).onclick = () => end(0);
    });
  }
  help(layer = 1) {
    const it = `<div class="intent atk demo"><span class="in">Haymaker</span><span class="row">${diceChip('clash', '2d6')}${diceChip('dmg', '2d4+5')}</span></div>`;
    const p = this.open(`<h2>How to play</h2><div class="help">
      <section><h3>Read the intent</h3><div class="demo-row">${it}</div><p>Every enemy shows its next move. Blue dice decide the <b>clash</b>. Orange dice are the <b>damage</b> it deals if it lands.</p></section>
      <section><h3>Clash with it</h3><div class="demo-row">${cardHTML({ id: 'cut' })}</div><p>Drop an Attack or Defence card <b>on that move</b>. Both sides roll all their clash dice. The lower total loses its <b>rightmost die</b>. Keep rolling until one side has no dice.</p><p>The winner acts and the loser is cancelled. Each die the winner lost takes ${RULE.cut * 100}% off its hit.</p></section>
      <section><h3>Speed</h3><p>Everyone rolls <b>Speed</b> each turn. You can drop an Attack <b>straight on an enemy</b> only if you are faster than it. It always hits for +2 damage, but its moves still come.</p><p>Winning a clash slows that enemy by ${RULE.knock} for the turn. You can clash at any Speed.</p><p>Defence cards also work <b>on the arena</b> for plain Block. If one loses a clash, you still get half.</p></section>
      <section><h3>SYNC and crits</h3><p>Winning a clash gives 1 <b class="k-sync">SYNC</b>. Spend 2 to reroll your last die when it is about to break, or 3 to <b>Overclock</b> for +1 Energy, Aim-Assist and Haste.</p><p>Win with every die you have left on its top face and it is a <b>crit</b>: damage is rolled twice.</p></section>
      <section><h3>Your concept</h3><p>Each hero has cards nobody else can find, and about half of what you are offered comes from them.</p><p><b class="k-iai">Iai</b> (Tavi): your next katana Attack spends it all for clash and damage. <b class="k-combo">Combo</b> (Rook): hits harder for each card you already played this turn. <b class="k-bleed">Bleed</b>: an enemy loses that much HP each time it clashes or attacks, then Bleed drops by 1.</p></section>
      <section><h3>Before the cards</h3><p>Enemies on the floor shoot back. Your shots <b>wear them down</b>: up to ${FIELD.wear * 100}% less HP in the battle, ${FIELD.wearBig * 100}% for elites and bosses. Fill the bar and they are <b>Staggered</b> for a few seconds, and start the battle with your gun’s effect.</p><p>Dash into an enemy that is Staggered or has not noticed you for a <b>First Strike</b>: extra damage, one more card and Haste. If one pounces on you, you are <b>Jumped</b>: one card fewer, and Slow.</p><p>Dashing goes through shots. Crates stop them. Barrels and humming floor plates hurt everyone.</p></section>
      <section><h3>Six districts, five bosses</h3><p>You climb three floors, and before each one you choose between two districts with their own streets, enemies and boss. The Dealer waits at the top of both.</p><p>Bosses can <b>call in goons</b>. Win by beating the boss: the goons run when it falls.</p><p>The Dealer throws <b>two dice every turn</b>, and where they land is the rule for that turn, shown on the table. If he sets a <b>Point</b>, roll exactly that total in a clash and he pays: ${RULE.point} damage and 2 SYNC.</p></section>
      <section><h3>Around the floor</h3><p>Take a <b>contract</b> and a <b>drink</b> in the first room. Swap guns at <b>gun cases</b>. Try the <b>laser vault</b> and the <b>shooting range</b>, chase the <b>courier drone</b>, and shoot cracked walls.</p><p><b>WASD</b> or arrows to move, <b>mouse</b> or <b>J</b> to shoot, <b>Space</b> to dash, <b>E</b> to use, <b>C</b> for your deck. <b>M</b> opens the map, where you can pick a cleared room to travel there. On a phone, use the stick and buttons.</p></section>
      <section><h3>Battle keys</h3><p><b>1–9</b> pick a card, <b>arrows</b> change target, <b>Enter</b> play, <b>E</b> end turn, <b>Q</b> Overclock, <b>Space</b> skip an animation.</p></section>
      </div><div class="row"><button class="btn big" id="ok">Got it</button></div>`, 'wide long', layer); $('#ok', p).onclick = () => this.close(layer);
  }
  settings(inRun) {
    const o = this.g.opt, tg = (k, t) => `<label class="tog"><input type="checkbox" id="o-${k}" ${o[k] ? 'checked' : ''}><span></span>${t}</label>`;
    const p = this.open(`<h2>${inRun ? 'Paused' : 'Settings'}</h2>${tg('sfx', 'Sound effects')}${tg('music', 'Music')}${tg('fast', 'Fast battles (half-length animations)')}${tg('shake', 'Screen shake')}<div class="col">${inRun ? '<button class="btn big" id="res">Resume</button><button class="btn dim" id="hp">How to play</button><button class="btn dim" id="quit">Save and quit to title</button><button class="btn dim red" id="aband">Abandon run</button>' : '<button class="btn big" id="res">Done</button>'}</div>`, 'narrow', 2);
    ['sfx', 'music', 'fast', 'shake'].forEach(k => $('#o-' + k).onchange = e => { o[k] = e.target.checked; this.g.saveOpt(); SFX.play('ui'); }); $('#res').onclick = () => this.close(2);
    if (inRun) { $('#hp').onclick = () => this.help(2); $('#quit').onclick = () => { this.close(2); this.close(); this.g.toTitle(); }; $('#aband').onclick = async () => { const n = $('#aband'); if (!n.dataset.s) { n.dataset.s = 1; n.textContent = 'Press again to abandon'; return; } this.close(2); this.close(); this.g.clearSave(); this.g.toTitle(); }; }
  }
  deck(cards, t = 'Your deck') { const L = cards.slice(); const p = this.open(`<h2>${t} <s>${L.length}</s></h2>${L.length ? this.cardsHTML(L, 'div') : '<p>Empty.</p>'}<div class="row"><button class="btn big" id="ok">Close</button></div>`, 'wide', 2); this.bindKw(p); $('#ok', p).onclick = () => this.close(2); }
  map() {
    const g = this.g, w = g.world, L = [['Elite', C.org], ['Boss', C.red2], ['Shop', C.pu], ['Terminal or stranger', C.mg], ['Implant', C.yel], ['Laser vault', C.red3], ['Shooting range', C.bl], ['Med station', C.grn], ...(w.cour ? [['Courier drone', C.cy]] : [])], p = this.open(`<h2>${ZONES[g.run.zone].n}</h2><canvas id="bigmap"></canvas><p class="hint">${w.locked || w.rg ? 'You cannot travel right now.' : 'Pick a cleared room to go straight there.'}</p><div class="legend">${L.map(([a, c]) => `<span><i style="background:${c}"></i>${a}</span>`).join('')}</div><div class="row"><button class="btn big" id="ok">Close</button></div>`, 'narrow', 2), cv = $('#bigmap');
    w.minimap(cv, true); const at = e => { const b = cv.getBoundingClientRect(), x = Math.floor(((e.clientX - b.left) / b.width * cv.width - 2) / 22), y = Math.floor(((e.clientY - b.top) / b.height * cv.height - 2) / 15), r = w.rooms.find(q => q.gx === x && q.gy === y); return w.canTravel(r) && r !== w.room ? r : null; };
    cv.onpointermove = e => { cv.style.cursor = at(e) ? 'pointer' : 'default'; }; cv.onclick = e => { const r = at(e); if (!r || g.trans) { SFX.play('bad'); return; } this.close(2); SFX.play('dash'); g.wipe(() => w.travel(r)); }; $('#ok', p).onclick = () => this.close(2);
  }

  /* pick a card from a list; opts: {t, sub, up, skip, filter} */
  pickCard(cards, o) {
    return new Promise(res => {
      const L = cards.filter(o.filter || (() => true)); let sel = null; const p = this.open(`<h2>${o.t}</h2>${o.sub ? `<p>${o.sub}</p>` : ''}${L.length ? this.cardsHTML(L) : '<p>No card qualifies.</p>'}<div class="row foot"><div id="after"></div>${o.skip === false ? '' : `<button class="btn dim" id="no">${o.skip || 'Cancel'}</button>`}<button class="btn big" id="yes" disabled>${o.ok || 'Choose'}</button></div>`, 'wide', 2); this.bindKw(p);
      p.querySelectorAll('.cbox').forEach(n => n.onclick = () => { p.querySelectorAll('.cbox').forEach(x => x.classList.toggle('on', x === n)); sel = L[n.dataset.c]; $('#yes').disabled = false; SFX.play('ui'); if (o.up) $('#after').innerHTML = `<span>Becomes</span>${cardHTML({ ...sel, up: 1 })}`; });
      $('#yes').onclick = () => { this.close(2); res(sel); }; const no = $('#no'); if (no) no.onclick = () => { this.close(2); res(null); };
    });
  }
  /* animated d20 check, resolves with the number rolled */
  async d20(dc, label) {
    const p = this.open(`<h2>${label || 'Roll the d20'}</h2><canvas id="dv" width="80" height="80"></canvas><p class="dcheck">${dc ? 'Needs ' + dc + ' or more' : 'Every face means something'}</p><div class="row"><button class="btn big" id="ok" disabled>Continue</button></div>`, 'narrow center', 2), g = $('#dv').getContext('2d'), r = this.g.rng.int(1, 20); g.imageSmoothingEnabled = false; g.scale(2, 2);
    const draw = (v, o) => { g.clearRect(0, 0, 40, 40); drawDie(g, 20, v, 20, 20, { sc: 2, ...o }); }; for (let i = 0; i < 16; i++) { draw(null, { turn: i === 15 ? 0 : 1 + i % 7, col: '#5a6478' }); pxText(g, 1 + Math.floor(Math.random() * 20), 20.5, 17, C.white); SFX.play('d20'); await sleep(40 + i * 5); }
    const ok = !dc || r >= dc; draw(null, dc ? { col: ok ? C.grn : C.red2, hi: ok ? C.grn3 : C.red3, lo: ok ? C.grn1 : C.red1 } : { col: C.yel, hi: C.yel3, lo: C.yel1 }); pxText(g, r, 20.5, 13, C.white, 2); SFX.play(ok ? 'win' : 'lose'); $('.dcheck', p).textContent = dc ? `Rolled ${r}. ${ok ? 'Success' : 'Failed'}` : `Rolled ${r}`; $('.dcheck', p).classList.add(ok ? 'good' : 'bad');
    const b = $('#ok', p); b.disabled = false; b.focus(); await new Promise(q => b.onclick = q); this.close(2); this.g.saveRng(); return r;
  }

  reward(o) {
    return new Promise(res => {
      const r = this.g.run, take = { card: false }; const draw = () => {
        const p = this.open(`<div class="rh"><h2>${o.title}</h2><p>${o.sub}</p></div>${o.relics ? `<h3>Choose an implant</h3><div class="picks">${o.relics.map((id, i) => `<button class="pick" data-r2="${i}"><img alt="" src="${relicURL(id)}"><span><b>${RELICS[id].n}</b>${RELICS[id].t}</span></button>`).join('')}</div>` : ''}${o.cards ? `<h3>Add a card to your deck</h3>${this.cardsHTML(o.cards)}` : ''}<div class="row"><button class="btn big${o.cards || o.relics ? ' dim' : ''}" id="ok">${o.cards || o.relics ? 'Skip the rest' : 'Continue'}</button></div>`, 'wide rew'); if (o.cards) this.bindKw(p);
        p.querySelectorAll('.cbox').forEach(n => n.onclick = () => { r.deck.push({ ...o.cards[n.dataset.c] }); SFX.play('loot'); this.toast(`${cardName(o.cards[n.dataset.c])} added`); o.cards = null; this.hud(); if (!o.relics) { this.close(); res(); } else draw(); });
        p.querySelectorAll('[data-r2]').forEach(n => n.onclick = () => { this.g.addRelic(o.relics[n.dataset.r2]); o.relics = null; if (!o.cards) { this.close(); res(); } else draw(); }); $('#ok').onclick = () => { this.close(); res(); };
      }; draw();
    });
  }
  /* generic choice screen; opts: [{l, s, off}] -> index */
  choose(o) { return new Promise(res => { const p = this.open(`<div class="ev">${o.img ? `<img class="evi" alt="" src="${o.img}">` : ''}<div><h2>${o.t}</h2><p>${o.p}</p></div></div><div class="opts">${o.o.map((x, i) => `<button class="opt" data-i="${i}" ${x.off ? 'disabled' : ''}><b>${x.l}</b>${x.s ? `<span>${x.s}</span>` : ''}</button>`).join('')}</div>`, o.cls || ''); p.querySelectorAll('.opt').forEach(n => n.onclick = () => { SFX.play('ui'); this.close(); res(+n.dataset.i); }); }); }

  shop(room) {
    return new Promise(res => {
      const g = this.g, r = g.run, rng = g.rng, s = room.used.stock || (room.used.stock = { cards: g.offer(5, true).map(c => ({ ...c, cost: Math.round({ 1: 45, 2: 65, 3: 95 }[CARDS[c.id].ra] * (.9 + rng.next() * .2)) })), rel: g.relicPool().slice(0, 2).map(id => ({ id, cost: 115 + rng.int(0, 35) })), st: [0, 1].map(() => ({ id: rng.pick(Object.keys(STIMS)), cost: 28 + rng.int(0, 8) })), heal: 1, rem: 1, hag: 0 }); g.saveRng(); if (!s.mul) s.mul = 1; const pr = c => Math.round(c * s.mul);
      const buy = c => { if (r.chits < pr(c)) { SFX.play('bad'); return false; } r.chits -= pr(c); SFX.play('coin'); this.hud(); g.save(); return true; };
      const draw = () => {
        const tag = c => `<span class="price${r.chits < pr(c) ? ' poor' : ''}">${icon('chit', C.ink)}${pr(c)}</span>`; const p = this.open(`<div class="ev"><img class="evi" alt="" src="${spriteURL('mags')}"><div><h2>Mags Halfprice</h2><p>“Everything’s half price. Half of what, you don’t ask.” You have <b>${r.chits}</b> chits.</p></div><button class="btn big" id="ok">Leave</button></div>${this.cardsHTML(s.cards.map(c => ({ id: c.id, up: c.up })), 'button', (c, i) => s.cards[i].sold ? '<span class="price sold">Sold</span>' : tag(s.cards[i].cost))}
          <div class="picks">${s.rel.map((x, i) => `<button class="pick" data-b="rel${i}" ${x.sold ? 'disabled' : ''}><img alt="" src="${relicURL(x.id)}"><span><b>${RELICS[x.id].n}</b>${RELICS[x.id].t}</span>${x.sold ? '<span class="price sold">Sold</span>' : tag(x.cost)}</button>`).join('')}${s.st.map((x, i) => `<button class="pick" data-b="sti${i}" ${x.sold || r.stims.length > 2 ? 'disabled' : ''}><img alt="" src="${stimURL(x.id)}"><span><b>${STIMS[x.id].n}</b>${STIMS[x.id].t}</span>${x.sold ? '<span class="price sold">Sold</span>' : tag(x.cost)}</button>`).join('')}
          <button class="pick" data-b="heal" ${s.heal && r.hp < r.max ? '' : 'disabled'}><span><b>Noodles</b>Heal 18 HP.</span>${tag(35)}</button><button class="pick" data-b="rem" ${s.rem ? '' : 'disabled'}><span><b>Shred a card</b>Remove one from your deck.</span>${tag(r.remCost)}</button><button class="pick" data-b="hag" ${s.hag ? 'disabled' : ''}><span><b>Haggle</b>${s.hag ? 'She is done talking.' : 'd20, needs 13. Win: 20% off. Lose: 10% more.'}</span></button></div>`, 'wide shop'); this.bindKw(p);
        p.querySelectorAll('.cbox').forEach(n => { const c = s.cards[n.dataset.c]; n.disabled = !!c.sold; n.onclick = () => { if (buy(c.cost)) { c.sold = 1; r.deck.push({ id: c.id, up: c.up }); this.hud(); g.save(); draw(); } }; });
        p.querySelectorAll('[data-b]').forEach(n => n.onclick = async () => { const k = n.dataset.b; if (k.startsWith('rel')) { const x = s.rel[k[3]]; if (buy(x.cost)) { x.sold = 1; g.addRelic(x.id); draw(); } } else if (k.startsWith('sti')) { const x = s.st[k[3]]; if (buy(x.cost)) { x.sold = 1; r.stims.push(x.id); this.hud(); draw(); } } else if (k === 'heal') { if (buy(35)) { s.heal = 0; g.heal(18); draw(); } } else if (k === 'rem') { if (r.chits < pr(r.remCost)) return SFX.play('bad'); const c = await this.pickCard(r.deck, { t: 'Shred which card?', ok: 'Shred' }); if (c && buy(r.remCost)) { r.deck.splice(r.deck.indexOf(c), 1); s.rem = 0; r.remCost += 25; this.hud(); } draw(); } else { s.hag = 1; const v = await this.d20(13, 'Haggling'); s.mul = v >= 13 ? .8 : 1.1; draw(); } });
        $('#ok').onclick = () => { this.close(); g.save(); res(); };
      }; draw();
    });
  }
  end(win) {
    const r = this.g.run, s = r.stats, pc = s.clash ? Math.round(s.win / s.clash * 100) : 0; const p = this.open(`<h2>${win ? 'You rolled for yourself' : 'The House wins'}</h2><p>${win ? 'The wheel stops. For the first time in Vantry, nobody knows what happens tomorrow.' : `${HEROES[r.hero].n} went down on floor ${r.floor}, ${ZONES[r.zone].n}.`}</p><div class="nums"><div><b>${s.fights}</b>fights won</div><div><b>${s.clash}</b>clashes</div><div><b>${pc}%</b>clashes won</div><div><b>${s.dealt}</b>damage dealt</div><div><b>${r.deck.length}</b>cards</div></div><div class="rlist">${r.relics.map(x => this.relicHTML(x)).join('')}</div><div class="row"><button class="btn dim" id="tt">Title</button><button class="btn big" id="ag">Roll again</button></div>`, 'end ' + (win ? 'won' : 'lost')); this.bindRelics(p); $('#tt').onclick = () => { this.close(); this.g.toTitle(); }; $('#ag').onclick = () => { this.close(); this.g.toTitle(); this.heroes(); };
  }
  coach(html, next) { const c = $('#coach'); if (!html) { c.hidden = true; return; } c.innerHTML = `<p>${html}</p><button class="btn small">Got it</button>`; c.hidden = false; $('button', c).onclick = e => { e.stopPropagation(); SFX.play('ui'); c.hidden = true; if (next) next(); }; }
}
