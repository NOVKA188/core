'use strict';
/* The game itself: screens, input, runs, saving. */
const SAVE = 'loaded-city-save', OPT = 'loaded-city-options';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
class Game {
  constructor() {
    this.cv = $('#view'); this.c = this.cv.getContext('2d'); this.opt = { sfx: true, music: true, fast: false, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches, tut: {}, ...(store.get(OPT) || {}) }; this.applyOpt();
    this.touch = matchMedia('(pointer: coarse)').matches; this.scene = 'title'; this.t = 0; this.halt(); this.mouse = null; this.stick = { x: 0, y: 0 }; this.trans = null; this.run = null; this.world = null; this.battle = null; this.rng = new RNG(Date.now());
    this.ui = new UI(this); this.bv = new BattleView(this, $('#battle')); this.bind(); this.resize(); addEventListener('resize', () => this.resize()); this.toTitle(); this.last = performance.now(); requestAnimationFrame(t => this.loop(t));
  }
  applyOpt() { SFX.on = this.opt.sfx; SFX.setMusic(this.opt.music); }
  saveOpt() { store.set(OPT, this.opt); this.applyOpt(); }
  audio() { SFX.init(); }
  resize() {
    const W = innerWidth || 800, H = innerHeight || 500, dpr = Math.min(4, window.devicePixelRatio || 1), dw = W * dpr, dh = H * dpr, por = H > W * 1.05, bat = this.scene === 'battle';
    this.por = por; const fit = (v, k) => HD * Math.max(1, Math.floor(v / HD + k)); let s = bat ? fit(Math.min(dw / (por ? 190 : 236), dh / (por ? 330 : 150)), .2) : this.scene === 'title' ? fit(Math.min(dw / 200, dh / 190), .4) : por ? fit(dw / 205, .5) : fit(Math.min(dw / 220, dh / 215), .4); if (!por && dh / s > 290) s += HD;   // one fine pixel is always a whole number of screen pixels
    this.vw = Math.ceil(dw / s); this.vh = Math.ceil(dh / s); this.px = s / dpr; this.cv.width = this.vw * HD; this.cv.height = this.vh * HD; this.c._q = HD; this.cv.style.width = this.vw * this.px + 'px'; this.cv.style.height = this.vh * this.px + 'px'; this.c.imageSmoothingEnabled = false;
    this.u = por ? Math.min(W / 440, H / 800) : Math.min(W / 960, H / 540); this.u = clamp(this.u, .55, 2.6); const R = document.documentElement.style; R.setProperty('--u', this.u + 'px'); this.top = (por ? 92 : 46) * this.u; R.setProperty('--top', this.top + 'px'); document.body.classList.toggle('por', por); document.body.classList.toggle('touch', this.touch); this.sky = null;
    if (bat && this.bv.live) this.bv.layout();
  }
  setScene(s) { $('#banner').hidden = true; this.scene = s; document.body.dataset.scene = s; this.resize(); }

  /* ----- input ----- */
  bind() {
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const k = this.keyOf(e); this.audio();
      if (this.ui.busy) { if (k === 'Escape' && !this.ui.m2.hidden && $('#res', this.ui.m2)) this.ui.close(2); return; }
      if (this.scene === 'battle') { if (this.bv.key(k)) e.preventDefault(); else if (k === 'Escape') this.ui.settings(true); else if (k === 'c') this.ui.deck(this.run.deck); return; }
      if (this.scene === 'world') { if (this.hold && (k === 'Enter' || k === ' ' || k === 'e')) { const n = $('#coach button'); if (n) n.click(); e.preventDefault(); return; } if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(k)) e.preventDefault(); if (!e.repeat) { if (k === 'e' || k === 'Enter') this.use(); if (k === 'm' || k === 'Tab') this.ui.map(); if (k === 'c') this.ui.deck(this.run.deck); if (k === 'Escape' || k === 'p') this.ui.settings(true); if (k === 'j') { this.mouse = null; this.fireQ = true; } if (k === ' ' || k === 'Shift') this.dashQ = true; } this.keys[k] = true; this.codes[e.code] = k; }
    });
    // a key is let go by its place on the board, so a change of language or Shift in between cannot leave it held
    addEventListener('keyup', e => { this.keys[this.keyOf(e)] = false; if (this.codes[e.code]) this.keys[this.codes[e.code]] = false; if (e.key === 'Meta') this.halt(); }); addEventListener('blur', () => this.halt()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.halt(); });
    addEventListener('pointerdown', e => { this.audio(); if (e.pointerType === 'touch' && !this.touch) { this.touch = true; document.body.classList.add('touch'); } else if (e.pointerType === 'mouse' && this.touch && !matchMedia('(pointer: coarse)').matches) { this.touch = false; document.body.classList.remove('touch'); } }, true);
    // While one mouse button is down, browsers report the others as moves, so every mouse event is checked for what is really held
    const press = e => { if (this.scene !== 'world') return; if (e.button === 0) this.fire = this.fireQ = true; if (e.button === 2) this.dashQ = true; }, held = e => { if (e.pointerType === 'mouse' && !(e.buttons & 1)) this.fire = false; };
    this.cv.onpointermove = e => { if (e.pointerType !== 'mouse') return; this.mouse = { x: e.clientX, y: e.clientY }; if (e.button >= 0 && e.buttons & (e.button === 0 ? 1 : 2)) press(e); }; this.cv.onpointerdown = e => { if (e.pointerType === 'mouse') { this.mouse = { x: e.clientX, y: e.clientY }; press(e); } else this.stickStart(e); };
    for (const k of ['pointermove', 'pointerup']) addEventListener(k, held, true); addEventListener('pointercancel', e => { if (e.pointerType === 'mouse') this.fire = false; }, true); this.cv.oncontextmenu = e => e.preventDefault();
    const hold = (id, d, u) => { const n = $(id); n.onpointerdown = e => { e.preventDefault(); n.setPointerCapture(e.pointerId); n.classList.add('on'); d(); }; n.onpointerup = n.onpointercancel = n.onlostpointercapture = () => { n.classList.remove('on'); if (u) u(); }; }; hold('#tfire', () => this.fire = this.fireQ = true, () => this.fire = false); hold('#tdash', () => this.dashQ = true); hold('#tuse', () => this.use());
    $('#bmenu').onclick = () => this.ui.settings(true); $('#bdeck').onclick = () => this.ui.deck(this.run.deck); $('#mini').onclick = () => { if (this.scene === 'world') this.ui.map(); }; $('#prompt').onclick = () => this.use();
  }
  stickStart(e) { const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, s = $('#stick'), R = 52; if (this.scene !== 'world') return; s.hidden = false; s.style.left = x0 + 'px'; s.style.top = y0 + 'px'; const k = $('i', s); const mv = q => { if (q.pointerId !== id) return; let x = q.clientX - x0, y = q.clientY - y0; const l = Math.hypot(x, y); if (l > R) { x *= R / l; y *= R / l; } k.style.transform = `translate(${x}px,${y}px)`; this.stick = { x: x / R, y: y / R }; }, up = q => { if (q.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); this.stick = { x: 0, y: 0 }; s.hidden = true; k.style.transform = ''; }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); }
  keyOf(e) { const k = e.key || ''; return /^Key[A-Z]$/.test(e.code) && !/^[a-z]$/i.test(k) ? e.code[3].toLowerCase() : k.length === 1 ? k.toLowerCase() : k; }
  /* let go of everything */
  halt() { this.keys = {}; this.codes = {}; this.fire = this.fireQ = this.dashQ = false; }
  input() { const k = this.keys, w = this.world, i = { x: (k.d || k.ArrowRight ? 1 : 0) - (k.a || k.ArrowLeft ? 1 : 0) + this.stick.x, y: (k.s || k.ArrowDown ? 1 : 0) - (k.w || k.ArrowUp ? 1 : 0) + this.stick.y, fire: this.fire || this.fireQ || k.j, dash: this.dashQ, aim: null }; this.dashQ = false; if (this.mouse && !this.touch) i.aim = { x: this.mouse.x / this.px + (w.ox || 0), y: this.mouse.y / this.px + (w.oy || 0) }; return i; }

  /* ----- main loop ----- */
  loop(now) {
    const dt = clamp((now - this.last) / 1000, 0, .05); this.last = now; this.t += dt; const g = this.c; g.setTransform(HD, 0, 0, HD, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false;
    try {
      if (this.scene === 'title') this.drawTitle(g, dt); else if (this.scene === 'world' && this.world) { if (!this.ui.busy && !this.trans && !this.world.busy && !this.hold) this.world.update(dt, this.input()); this.world.draw(g, this.vw, this.vh, this.touch); this.prompt(); this.mt = (this.mt || 0) - dt; if (this.mt <= 0) { this.mt = .25; this.world.minimap($('#mini')); } } else if (this.scene === 'battle' && this.bv.live) this.bv.draw(g, dt);
      if (this.trans) this.drawTrans(g, now);
    } catch (e) { console.error(e); }
    requestAnimationFrame(t => this.loop(t));
  }
  prompt() { const n = this.world.near, p = $('#prompt'), on = n && !this.ui.busy; p.hidden = !on; $('#tuse').classList.toggle('ready', !!on); if (on) { p.innerHTML = this.touch ? n.label : `<b>E</b> ${n.label}`; p.style.left = (n.x - this.world.ox) * this.px + 'px'; p.style.top = (n.y - sprite(n.k).h - 12 - this.world.oy) * this.px + 'px'; } }
  drawTitle(g) {
    const W = this.vw, H = this.vh, t = this.t, por = this.por; if (!this.sky || this.sky.W !== W || this.sky.H !== H) this.sky = { W, H, L: [0, 1, 2, 3].map(i => paintSkyline(W + (i && i < 3 ? 30 : 0), H, i)) }; const L = this.sky.L, img = (c, x, y) => g.drawImage(c, Math.round(x * HD) / HD, Math.round(y * HD) / HD, c.width / HD, c.height / HD), P = new Pen(g); img(L[0], 0, 0);
    // the House watches from the smog
    const hx = W * (por ? .5 : .7), hy = H * (por ? .47 : .47), s = sprite('house'), k = s.fr(0, t * 2.4), sc = Math.min(2, H * (por ? .42 : .86) / s.h), w = s.w * sc, h = s.h * sc, y0 = hy - h / 2 + Math.sin(t * .8) * 1.5; if (!k.scan) { const c = k.scan = newCanvas(k.r.width, k.r.height), q = c.getContext('2d'); q.drawImage(k.r, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(8,2,10,.42)'; for (let y = 0; y < c.height; y += 3) q.fillRect(0, y, c.width, 1); q.fillStyle = 'rgba(70,8,24,.3)'; q.fillRect(0, 0, c.width, c.height); } g.globalAlpha = .88; g.drawImage(k.scan, hx - w / 2, y0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 + hash2(Math.floor(t * 9), 4) * .2; g.drawImage(k.gr, hx - w / 2, y0, w, h); g.imageSmoothingEnabled = true; g.globalAlpha = .34; g.drawImage(lightDisc('#ff2438'), hx - w * .55, y0 - h * .15, w * 1.1, h * .95); g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'source-over';  drawFog(g, W, H, t * 6, 0, t, '#7a2a30', .22);
    // searchlights
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const bx = W * [.18, .52, .9][i], a = -Math.PI / 2 + Math.sin(t * (.21 + i * .07) + i * 2) * .5, ln = H * 1.1; for (const [wd, al] of [[.075, .05], [.035, .06]]) { g.globalAlpha = al; g.fillStyle = '#c8d8e8'; g.beginPath(); g.moveTo(bx, H * .8); g.lineTo(bx + Math.cos(a - wd) * ln, H * .8 + Math.sin(a - wd) * ln); g.lineTo(bx + Math.cos(a + wd) * ln, H * .8 + Math.sin(a + wd) * ln); g.fill(); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    img(L[1], -8 + Math.sin(t * .1) * 6, 0); for (let i = 0; i < 7; i++) { const d = i % 2 ? 1 : -1, x = ((hash2(i, 5) * W + t * d * (9 + i * 3)) % (W + 40) + W + 40) % (W + 40) - 20, y = H * (.2 + hash2(i, 6) * .36); P.r(x, y, 4, 1, '#0a0810').r(x + (d > 0 ? 3.5 : 0), y, .5, 1, '#ffd9a0').r(x + (d > 0 ? 0 : 3.5), y, .5, 1, '#ff3a4a'); if (Math.floor(t * 2 + i) % 2) P.r(x + 2, y - .5, .5, .5, '#ff3a4a'); } drawFog(g, W, H, t * 4 + 90, 40, t, '#3a2030', .2); img(L[2], -14 + Math.sin(t * .1) * 12, 0); g.globalCompositeOperation = 'lighter'; for (const q of L[2].lamps) { const c = fit(q.k).gr; g.globalAlpha = flick(t, q.ph) * .9; g.drawImage(c, q.x / HD - 14 + Math.sin(t * .1) * 12, q.y / HD, c.width / HD, c.height / HD); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; img(L[3], 0, 0);
    const y = Math.round(H * .86) + 1; if (!por) HERO_IDS.forEach((id, i) => { const x = Math.round(W * .7) + (i - 1) * 38; shadow(g, x, y, 9); drawSprite(g, id, x, y, { frame: t * 5 + i, left: i === 2 }); });
    for (let i = 0; i < 110; i++) { const a = hash2(i, 3), x = (a * W * 1.2 - t * 60 + W * 90) % W, yy = (hash2(i, 5) * H + t * (300 + i * 2)) % (H + 10) - 8; g.globalAlpha = .1 + a * .2; P.r(x, yy, .5, 5 + a * 5, '#d8b8c0'); } g.globalAlpha = 1; vignette(g, W, H, .75);
  }
  /* band-shear wipe into and out of battle */
  wipe(mid, col = C.ink) { return new Promise(res => { this.trans = { t0: performance.now(), snap: (() => { const c = newCanvas(this.cv.width, this.cv.height); c.getContext('2d').drawImage(this.cv, 0, 0); return c; })(), mid, done: res, col, half: false }; }); }
  drawTrans(g, now) {
    const T0 = this.trans, t = (now - T0.t0) / (this.opt.fast ? 260 : 420), W = this.vw, H = this.vh, n = 12;
    if (t < 1) { g.fillStyle = T0.col; g.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) { const y = Math.round(i * H / n), h = Math.ceil(H / n), d = Math.round((i % 2 ? 1 : -1) * ease.in(clamp(t * 1.25 - i * .02, 0, 1)) * W * 1.05); g.drawImage(T0.snap, 0, y * HD, W * HD, h * HD, d, y, W, h); if (t > .1) { g.fillStyle = i % 2 ? C.mg : C.cy; g.fillRect(d + (i % 2 ? -3 : W), y, 3, h); } } }
    else if (!T0.half) { T0.half = true; Promise.resolve(T0.mid && T0.mid()).then(() => { T0.t1 = performance.now(); }); g.fillStyle = T0.col; g.fillRect(0, 0, this.vw, this.vh); }
    else { const q = T0.t1 ? (now - T0.t1) / 260 : 0; g.fillStyle = T0.col; for (let i = 0; i < n; i++) { const y = Math.round(i * H / n), w = Math.round(W * (1 - ease.out(clamp(q, 0, 1)))); g.fillRect(i % 2 ? 0 : W - w, y, w, Math.ceil(H / n)); } if (q >= 1) { this.trans = null; T0.done(); } }
  }

  /* ----- runs ----- */
  toTitle() { this.hold = false; if (this.bv.live) this.bv.close(); this.battle = null; this.run = null; this.world = null; this.setScene('title'); this.ui.coach(null); this.ui.hud(); this.ui.title(); SFX.setMode('explore'); }
  newRun(hero, stakes, seed, zone = 1) { const H = HEROES[hero]; this.run = { v: 1, seed: seed || Math.floor(Math.random() * 1e9) + 1, hero, stakes, hp: H.hp, max: H.hp, deck: H.deck.map(id => ({ id })), relics: [H.relic], stims: ['patch'], chits: 40, floor: 1, zone, rooms: {}, at: 0, mv: 2, gun: 'side', drinks: {}, job: null, cour: 0, remCost: 55, ev: [], stats: { fights: 0, clash: 0, win: 0, dealt: 0 } }; this.rng = new RNG(this.run.seed ^ 0x5bd1e995); this.enterFloor(); }
  peek() { const s = store.get(SAVE); return s && s.v === 1 && HEROES[s.hero] && s.floor >= 1 && s.floor <= 3 && (!s.zone || ZONES[s.zone]) && Array.isArray(s.deck) && s.deck.every(c => CARDS[c.id]) ? s : null; }
  load() { const s = this.peek(); if (!s) return; this.run = s; if (!s.zone) s.zone = s.floor; /* runs from before the city had districts */ if (s.mv !== 2) Object.assign(s, { mv: 2, rooms: {}, at: 0, gun: 'side', drinks: {}, job: null, cour: 0 }); /* floors gained rooms: older runs restart their floor */ this.rng = new RNG(1); this.rng.s = s.rs || s.seed; this.enterFloor(true); }
  saveRng() { if (this.run) this.run.rs = this.rng.s; }
  save() { const r = this.run, w = this.world; if (!r || !w) return; this.saveRng(); for (const q of w.rooms) if (q.seen || Object.keys(q.used).length) r.rooms[q.i] = { seen: q.seen, clear: q.clear, used: q.used }; if (w.room && w.room.clear) r.at = w.room.i; store.set(SAVE, r); }
  clearSave() { store.del(SAVE); }
  enterFloor(loaded) { $('#title').hidden = true; if (!loaded) { this.run.rooms = {}; this.run.at = 0; if (this.run.curse !== this.run.floor) this.run.curse = 0; this.run.job = null; for (const k in this.run.drinks) if (!DRINKS[k].fights) delete this.run.drinks[k]; } this.world = new World(this); this.setScene('world'); this.ui.hud(); this.save(); SFX.setMode('explore'); SFX.zone = this.run.zone; this.banner(`Floor ${this.run.floor}: ${ZONES[this.run.zone].n}`, ZONES[this.run.zone].sub); if (!this.opt.tut.move) { this.opt.tut.move = 1; this.saveOpt(); this.ui.coach(this.touch ? 'Drag anywhere to walk. The <b>board</b> has a contract for this floor and the <b>machine</b> sells drinks.' : '<b>WASD</b> to walk, <b>mouse</b> to shoot, <b>Space</b> to dash, <b>E</b> to use. The <b>board</b> has a contract for this floor and the <b>machine</b> sells drinks.'); } }
  banner(a, b) { const n = $('#banner'); n.innerHTML = `<b>${a}</b><span>${b || ''}</span>`; n.hidden = false; n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; clearTimeout(this.bt); this.bt = setTimeout(() => n.hidden = true, 2600); }
  toast(t, c) { this.ui.toast(t, c); }
  roomSeen(r) { const B = { shop: ['Mags Halfprice', 'Buy, sell, haggle'], rest: ['Med station', 'Heal up or tune a card'], secret: ['Hidden room', 'Nobody has dusted here in years'], vault: ['Laser vault', 'Step on three pads, then open the case. Every shock breaks a seal'], range: ['Shooting range', 'Twenty seconds, real prizes'] }[r.type]; if (B) this.banner(...B); if (r.type === 'secret') this.job('secret'); if (r.clear) this.save(); }
  roomLocked(r) { if (r.type === 'elite' || r.type === 'boss') this.banner(ENEMIES[r.group[0]].n, r.type === 'boss' ? 'Boss' : 'Elite'); else this.floorTip('fight'); }
  /* one-time hints on the floor; the room waits until you have read them */
  floorTip(k) { const T1 = this.opt.tut, id = 'f_' + k; if (T1.done || T1[id]) return; T1[id] = 1; this.saveOpt(); this.hold = true; this.halt(); this.ui.coach({
    fight: `They have not seen you yet. Keep out of the <b>searchlight</b> and <b>dash into one</b> for a First Strike. Or <b>shoot</b> to wear them down, and dodge what comes back: dashing goes straight through shots.`,
    down: `<b>Staggered!</b> It starts the battle with less HP and <b>${this.gunFx()}</b>. Dash into it now for a First Strike, or work on the others first.`,
    cour: `Follow the <b>blue arrow</b>. The drone only crosses rooms you have cleared, and it leaves after a while. Bring it down for its parcel.` }[k], () => { this.hold = false; }); }
  gunFx(id = this.run.gun) { const [k, n] = (GUNS[id] || GUNS.side).fx; return `${STATUS[k].n} ${n}`; }
  chits(n, quiet) { if (this.run.relics.includes('skimmer')) n = Math.round(n * 1.25); this.run.chits += n; SFX.play('coin'); if (!quiet) this.toast(`+${n} chits`, C.yel); this.ui.hud(); return n; }
  heal(n) { const r = this.run, d = Math.min(n, r.max - r.hp); r.hp += d; if (d > 0) { SFX.play('heal'); this.ui.hud(); } return d; }
  fieldHurt(n, quiet) { const r = this.run; r.hp = Math.max(1, r.hp - n); SFX.play('hit'); if (!quiet) this.toast(`−${n} HP`, C.red3); this.ui.hud(); if (this.world) this.world.shakeT = .2; }
  relicPool(boss) { return this.rng.shuffle(Object.keys(RELICS).filter(k => !RELICS[k].hero && !!RELICS[k].boss === !!boss && !this.run.relics.includes(k))); }
  addRelic(id) { if (!id) { this.chits(80); return; } this.run.relics.push(id); if (id === 'marrow') { this.run.max += 20; this.run.hp += 20; } SFX.play('loot'); this.toast(`Implant: ${RELICS[id].n}`, C.yel); this.ui.hud(); }
  addStim() { const id = this.rng.pick(Object.keys(STIMS)); if (this.run.stims.length < 3) { this.run.stims.push(id); this.toast(`Stim: ${STIMS[id].n}`); SFX.play('loot'); this.ui.hud(); } }
  addCard(c) { this.run.deck.push(c); this.toast(`${cardName(c)} added`); SFX.play('loot'); this.ui.hud(); }
  async upgrade() { const c = await this.ui.pickCard(this.run.deck, { t: 'Upgrade a card', ok: 'Upgrade', up: true, filter: c => !c.up }); if (c) { c.up = 1; SFX.play('crit'); this.toast(`${cardName(c)} upgraded`, C.grn); } return c; }
  /* cards on offer: your hero's own and the neutral ones, never another hero's */
  offer(n, good, only) {
    const o = [], H = this.run.hero; for (let g = 0; o.length < n && g < 200; g++) {
      const ra = only || +this.rng.weighted(good ? { 1: 42, 2: 42, 3: 16 } : { 1: 62, 2: 31, 3: 7 }), all = Object.keys(CARDS).filter(k => CARDS[k].ra === ra && (!CARDS[k].h || CARDS[k].h === H) && !o.some(x => x.id === k)), own = all.filter(k => CARDS[k].h), p = own.length && this.rng.chance(OWN) ? own : all;
      if (p.length) { const c = { id: this.rng.pick(p) }; if (this.rng.chance([0, 0, .12, .25][this.run.floor])) c.up = 1; o.push(c); }
    } return o;
  }

  /* ----- contracts: one per floor, paid as soon as you are somewhere safe ----- */
  job(k, n = 1) { const j = this.run && this.run.job; if (!j || j.id !== k || j.done) return; j.n = Math.min(JOBS[k].goal, j.n + n); if (j.n >= JOBS[k].goal) { j.done = 1; SFX.play('win'); this.toast('Contract complete', C.grn3); } this.ui.hud(); }
  jobPay(id) { const J = JOBS[id]; return J.rw === 'chits' ? `${J.v} chits` : JOB_PAY[J.rw]; }
  async payJob() {
    const j = this.run.job, w = this.world; if (!j || !j.done || j.paid || w.locked || w.rg || this.using || this.ui.busy || this.scene !== 'world' || this.trans) return; j.paid = 1; this.using = true; this.halt(); const J = JOBS[j.id];
    try { if (J.rw === 'chits') this.chits(J.v); if (J.rw === 'up') await this.upgrade(); const o = { title: 'Contract paid', sub: `${J.n}. Somebody up there is pleased.` }; if (J.rw === 'implant') await this.ui.reward({ ...o, relics: this.relicPool().slice(0, 2) }); if (J.rw === 'rare') await this.ui.reward({ ...o, cards: this.offer(3, true, 3) }); if (this.run) { this.ui.hud(); this.save(); } } finally { this.using = false; }
  }
  async takeJob(r) {
    const run = this.run, O = r.used.jobs || (r.used.jobs = this.rng.shuffle(Object.keys(JOBS)).slice(0, 3)); this.saveRng();
    const i = await this.ui.choose({ t: 'Contract board', img: spriteURL('board'), p: 'One contract per floor. You are paid the moment the job is done.', o: [...O.map(k => ({ l: `${JOBS[k].n}: ${this.jobPay(k)}`, s: JOBS[k].t + '.' })), { l: 'Not now' }] });
    if (i < 3) { r.used.board = 1; run.job = { id: O[i], n: 0 }; if (O[i] === 'secret' && this.world.rooms.some(q => q.type === 'secret' && q.seen)) this.job('secret'); if (O[i] === 'courier' && run.cour === run.floor) run.cour = 0; SFX.play('loot'); this.ui.hud(); }
  }
  async drinks(r) {
    const run = this.run, S = r.used.stock || (r.used.stock = this.rng.shuffle(Object.keys(DRINKS)).slice(0, 3)); this.saveRng();
    for (;;) { const i = await this.ui.choose({ t: 'Drinks machine', img: spriteURL('vend'), p: `Everything is ${FIELD.drink} chits and nothing is in date. You have <b>${run.chits}</b> chits.`, o: [...S.map(k => ({ l: DRINKS[k].n, s: DRINKS[k].t + (run.drinks[k] ? ' You already have one going.' : ''), off: run.chits < FIELD.drink || !!run.drinks[k] })), { l: 'Leave' }] }); if (i >= S.length) return; run.chits -= FIELD.drink; run.drinks[S[i]] = DRINKS[S[i]].fights || 1; SFX.play('coin'); this.ui.hud(); }
  }
  async guns(e) {
    const run = this.run, u = e.room.used, all = Object.keys(GUNS).filter(k => k !== 'side'); if (!u.gunId) { const L = new RNG(run.seed + run.floor * 71).shuffle(all.slice()).filter(k => k !== run.gun); u.gunId = L[e.slot || 0]; } const line = k => `${GUNS[k].t} Staggered enemies start the battle with ${this.gunFx(k)}.`;
    const gname = k => k === 'side' && HEROES[run.hero].side ? HEROES[run.hero].side.n : GUNS[k].n, i = await this.ui.choose({ t: 'Gun case', img: spriteURL(gunSprite(u.gunId, run.hero)), cls: 'guns', p: `You are carrying the <b>${gname(run.gun)}</b>. ${line(run.gun)}`, o: [{ l: `Take the ${GUNS[u.gunId].n}`, s: line(u.gunId) }, { l: `Keep the ${gname(run.gun)}` }] }); if (i === 0) { [run.gun, u.gunId] = [u.gunId, run.gun]; SFX.play('loot'); this.toast(GUNS[run.gun].n, GUNS[run.gun].col); this.ui.hud(); }
  }
  /* what the case holds depends on how many seals you kept */
  async openVault(r) {
    const n = this.world.seals(r); r.used.vault = 1; SFX.play('crate'); if (n >= 2) this.job('vault');
    if (n === 3) await this.ui.reward({ title: 'Vault case', sub: 'Three seals intact. Take the implant you like best.', relics: this.relicPool().slice(0, 3) }); else if (n === 2) await this.ui.reward({ title: 'Vault case', sub: 'Two seals held. The good shelf is still open.', cards: this.offer(3, true).map(c => ({ ...c, up: 1 })) }); else { this.chits(n ? 35 : 12); if (n) this.addStim(); else this.toast('The lock melted most of it'); }
  }
  async rangeDone(r, score) {
    this.using = true; this.halt(); try {
      const t = RANGE.tiers.filter(v => score >= v).length, N = ['No prize', 'Bronze', 'Silver', 'Gold'][t], u = r.used; if (t > 1) this.job('range'); u.tries = (u.tries || 0) + 1; const more = t < 3 && u.tries < 3, i = await this.ui.choose({ t: `${score} points: ${N}`, img: spriteURL(t > 2 ? 'target_gold' : 'target'), p: `Bronze ${RANGE.tiers[0]}, silver ${RANGE.tiers[1]}, gold ${RANGE.tiers[2]}.`, o: [{ l: t ? 'Take the prize' : 'Walk away', s: ['', '20 chits.', '30 chits and a stim.', 'Choose one of three better cards, and 30 chits.'][t] }, ...(more ? [{ l: 'Go again', s: `15 chits.${t ? ' You give this prize back.' : ''}`, off: this.run.chits < 15 }] : [])] });
      if (i === 1) { this.run.chits -= 15; this.ui.hud(); this.world.startRange(r); return; } u.range = 1; if (t) this.chits([0, 20, 30, 30][t]); if (t === 2) this.addStim(); if (t === 3) await this.ui.reward({ title: 'Gold at the range', sub: 'The booth hands you the case it keeps under the counter.', cards: this.offer(3, true) }); this.save();
    } finally { this.using = false; }
  }
  async courierDown() { this.using = true; this.halt(); try { await sleep(700); while (this.ui.busy) await sleep(100); if (!this.run || this.scene !== 'world') return; await this.ui.reward({ title: 'Undelivered parcel', sub: 'Addressed to the House. Finders keepers.', cards: this.offer(3, true) }); this.save(); } finally { this.using = false; } }

  async use() {
    const w = this.world, e = w && w.near; if (!e || this.ui.busy || this.using || this.scene !== 'world') return; this.using = true; const r = e.room, mark = () => { r.used[e.use] = 1; }; this.halt();
    try {
      if (e.use === 'vault' && w.padsOn(r) < 3) { SFX.play('bad'); this.toast(`Step on all three pads first (${w.padsOn(r)}/3)`); return; }
      if (e.use === 'implant') { mark(); SFX.play('crate'); const o = this.relicPool().slice(0, 2); await this.ui.reward({ title: 'Implant case', sub: 'Cold storage, still sealed. Take one.', relics: o.length ? o : null }); }
      else if (e.use === 'secret') { mark(); SFX.play('crate'); this.chits(45); if (this.rng.chance(.3)) this.addRelic(this.relicPool()[0]); else this.addStim(); }
      else if (e.use === 'event') { let id = r.used.id; if (!id) { const p = Object.keys(EVENTS).filter(k => !this.run.ev.includes(k)); id = r.used.id = this.rng.pick(p); this.run.ev.push(id); } mark(); await EVENTS[id].run(this, spriteURL('eventbox')); }
      else if (e.use === 'terminal') { if (await runTerminal(this, r, spriteURL('terminal'))) mark(); }
      else if (e.use === 'rest') { const n = Math.round(this.run.max * .35), i = await this.ui.choose({ t: 'Med station', img: spriteURL('station'), p: 'One charge left. The boss is close.', o: [{ l: 'Patch up', s: `Heal ${n} HP (now ${this.run.hp}/${this.run.max}).` }, { l: 'Tune a card', s: 'Upgrade one card for good.', off: !this.run.deck.some(c => !c.up) }, { l: 'Not yet' }] }); if (i === 0) { this.heal(n); mark(); } if (i === 1 && await this.upgrade()) mark(); }
      else if (e.use === 'shop') await this.ui.shop(r);
      else if (e.use === 'board') await this.takeJob(r); else if (e.use === 'vend') await this.drinks(r); else if (e.use === 'gun') await this.guns(e); else if (e.use === 'vault') await this.openVault(r);
      else if (e.use === 'range') { if (w.rg) return; const i = await this.ui.choose({ t: 'Shooting range', img: spriteURL('booth'), p: 'Targets pop up all round the room for twenty seconds.', o: [{ l: 'Play', s: `Red is 1 point, gold is 3. Hitting a crossed-out sign costs 2. Silver needs ${RANGE.tiers[1]}, gold needs ${RANGE.tiers[2]}.` }, { l: 'Not now' }] }); if (i === 0) w.startRange(r); }
      else if (e.use === 'lift') { const z = await this.ui.route(this.run.floor + 1); if (!z || !this.run) return; const m = Math.round((this.run.max - this.run.hp) * .7); this.saveRng(); w.grab(); await this.wipe(() => { this.run.floor++; this.run.zone = z; this.run.hp += m; this.enterFloor(); }); if (m) this.toast(`Rested in the lift: +${m} HP`, C.grn); }
      if (this.run) { this.ui.hud(); this.save(); }
    } finally { this.using = false; }
  }

  /* ----- battles ----- */
  startFight(room, foe, how) { const w = this.world, L = w.foes.filter(f => f.room === room).sort((a, b) => (b === foe) - (a === foe)); this.saveRng(); this.halt(); SFX.play('enc'); w.text(foe.x, foe.y - 34, '!', C.red3); if (how === 'strike') this.job('strike'); this.fight(L.map(f => f.id), how, room, 0, L.map(f => w.prep(f))).catch(e => console.error(e)); }
  async sideFight(group, foeClash) { const ok = await this.fight(group, 'normal', null, foeClash); return ok; }
  async fight(group, how, room, foeClash = 0, prep = null) {
    const r = this.run, type = room ? room.type : 'norm', boss = type === 'boss', hack = r.hack > 0; let b; if (hack) r.hack--;
    await this.wipe(() => { b = this.battle = new Battle(r, { group, start: how, rng: new RNG(this.rng.int(1, 2e9)), io: (t, d) => this.bv.live && this.battle === b ? this.bv.on(t, d) : Promise.resolve(false), foeClash: foeClash - (hack ? 1 : 0), prep }); this.ui.coach(null); this.setScene('battle'); this.bv.open(b, r.zone); this.ui.hud(); SFX.setMode(boss ? 'boss' : 'battle'); });
    const end = new Promise(res => { const iv = setInterval(() => { if (this.battle !== b) { clearInterval(iv); res(null); } else if (b.over && !this.bv.ending) { clearInterval(iv); setTimeout(() => res(b.over), b.over === 'win' ? 1300 : 1200); } }, 60); }); b.busy = true; await b.begin(); b.busy = false; if (this.battle !== b) return false; await b.io('idle');
    const res = await end; if (!res || this.battle !== b) return false; r.hp = Math.max(0, b.p.hp); r.stats.clash += b.stats.clash; r.stats.win += b.stats.win; r.stats.dealt += b.stats.dealt; this.ui.coach(null);
    if (res === 'lose') { this.clearSave(); SFX.setMode(null); this.ui.end(false); return false; }
    r.stats.fights++; const last = boss && r.floor === 3; await this.wipe(() => { this.bv.close(); this.battle = null; this.setScene('world'); for (const k in r.drinks) if (DRINKS[k].fights && --r.drinks[k] <= 0) delete r.drinks[k]; if (room) this.world.cleared(room); else this.world.p.safe = 1; this.ui.hud(); SFX.setMode('explore'); });
    if (last) { this.clearSave(); SFX.play('crit'); this.ui.end(true); return true; }
    const el8 = type === 'elite', sweep = room && room.sweep ? FIELD.sweep : 0, n = this.chits((boss ? 60 : el8 ? 35 : this.rng.int(13, 19)) + sweep, true), h = this.heal(4 + (r.relics.includes('kidney') ? 4 : 0)); if (!boss && this.rng.chance(el8 ? .6 : .28)) this.addStim();
    const w = b.stats, sub = `+${n} chits${sweep ? ' (all enemies Staggered)' : ''}${h ? `, +${h} HP` : ''}. You won ${w.win} of ${w.clash} clash${w.clash === 1 ? '' : 'es'}.`;
    await this.ui.reward({ title: boss ? `${ENEMIES[group[0]].n} is out` : el8 ? `${ENEMIES[group[0]].n} folds` : 'Room cleared', sub, cards: this.offer(3, boss || el8, boss ? 3 : 0), relics: boss ? [...this.relicPool(true).slice(0, 2), ...this.relicPool().slice(0, 1)] : el8 ? this.relicPool().slice(0, 2) : null });
    if (boss) { await this.upgrade(); this.toast('The lift is open'); } if (room && !boss && this.world.rooms.filter(q => q.fight && q.clear).length > 1) this.world.callCourier(); this.save(); return true;
  }
  /* first-battle hints */
  tut(k, b) {
    const T1 = this.opt.tut; if (T1.done) return; const once = (id, h, next) => { if (T1[id]) return false; T1[id] = 1; this.saveOpt(); this.ui.coach(h, next); return true; };
    if (k === 'idle' && b.turn === 1 && !T1.a2) once('a2', `The box above each enemy is its <b>next attack</b>. ${icon('clash', C.cy3)} blue dice are for the clash, ${icon('dmg', C.org)} orange dice are the damage.`, () => once('b2', `Drag a card <b>onto that box</b> to clash. Each roll, the lower total loses its <b>rightmost die</b>. You keep rolling until one side has none left. The more dice the winner lost, the weaker its hit.`, () => once('s', `${icon('dash', C.cy3)} is <b>Speed</b>, rolled every turn. You can attack an enemy <b>directly</b> only if you are faster: look for the green ${icon('aim', '#a5f5b4')}. Winning a clash slows it by ${RULE.knock}.`)));
    if (k === 'win') once('w2', `Clash won: its attack is gone and yours landed. You also earned ${icon('sync', C.cy)} <b>SYNC</b>, which can save your last die or buy Overclock.`);
    if (k === 'summon') once('sm', 'Bosses can call for help. New enemies cannot act on the turn they arrive, and they run once the boss is down. Win the clash against a calling move and nobody comes.');
    if (k === 'house') once('hs', 'The Dealer throws <b>two dice every turn</b>. Where they land is the rule for that turn, shown beside the two dice. When there is a <b>Point</b>, roll exactly that total in a clash and he has to pay you.');
    if (k === 'lose') once('l2', 'You ran out of clash dice, so its move went through at once. Defence cards are safer: even when they lose you keep half the Block.');
  }
}
let game; const boot = () => { game = new Game(); window.game = game; };
(document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('16px "Jersey 15"'), document.fonts.load('700 16px "Pixelify Sans"')]), sleep(1500)]) : Promise.resolve()).then(boot, boot);
