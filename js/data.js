'use strict';
/* All game content. Numbers here are tuned with tools/sim.js. */

/* clash and speed constants: damage lost per broken clash die, the least that can be left, Speed an enemy loses with a clash, Speed from Haste and Slow, mod = clash bonus from Wired and Jammed */
const RULE = { cut: .25, cutMin: .25, knock: 3, spd: 3, coil: 1, mod: 1, table: 2, point: 12, guard: .6 };

const STATUS = {
  virus:   { n: 'Virus',      col: '#2fd66b', t: 'At the end of the round, lose this much HP (ignores Block), then it drops by 1.' },
  burn:    { n: 'Burn',       col: '#ff7a2e', t: 'At the end of the round, lose this much HP (ignores Block), then it drops by 1.' },
  breach:  { n: 'Breach',     col: '#ff6b7a', dur: 1, t: 'Takes 50% more attack damage. Lasts this many rounds.' },
  jammed:  { n: 'Jammed',     col: '#7c82ad', dur: 1, t: '−1 to every clash roll. Lasts this many rounds.' },
  wired:   { n: 'Wired',      col: '#1fc8e8', dur: 1, t: '+1 to every clash roll. Lasts this many rounds.' },
  haste:   { n: 'Haste',      col: '#7df2a0', dur: 1, t: '+3 Speed. Lasts this many rounds.' },
  slow:    { n: 'Slow',       col: '#c99a6a', dur: 1, t: '−3 Speed. Lasts this many rounds.' },
  brownout:{ n: 'Brownout',   col: '#b57d12', dur: 1, t: '−3 to every damage roll. Lasts this many rounds.' },
  corrupt: { n: 'Corrupt',    col: '#a24bff', t: 'That many of its next clash rolls use dice one size smaller (d8 becomes d6).' },
  aim:     { n: 'Aim-Assist', col: '#9cf6ff', t: 'That many of the next clash rolls are made twice, keeping the higher.' },
  edge:    { n: 'Edge',       col: '#ff2fa0', t: '+1 damage per point for every damage die rolled. Lasts all battle.' },
  volt:    { n: 'Overvolt',   col: '#ffc928', t: '+1 to every damage roll per point. Lasts all battle.' },
  tuned:   { n: 'Tuned',      col: '#4c8dff', t: '+1 to every clash roll per point. Lasts all battle.' },
  rigged:  { n: 'Rigged',     col: '#ffd36a', dur: 1, t: 'Its clash dice cannot roll below half their size. Lasts this many rounds.' },
  palmed:  { n: 'Palmed',     col: '#e0b48a', t: 'That many of your next clashes start with one clash die fewer. Cards with a single clash die are safe.' },
  spark:   { n: 'Spark',      col: '#ffb066', t: 'Each Spark adds 4 damage to Throw.' },
  bleed:   { n: 'Bleed',      col: '#ff4a5e', t: 'After each time it clashes or attacks, it loses this much HP (ignores Block), then Bleed drops by 1.' },
  iai:     { n: 'Iai',        col: '#cfe2ff', t: 'Your next katana Attack spends all of it: +1 to its clash rolls and +3 damage per point. You can hold 4.' },
  interest:{ n: 'Interest',   col: '#ffc928', t: 'Added to both the clash and the damage of Collect. Beat Collect in a clash to reset it.' },
};
const TAGS = {
  pierce: { n: 'Pierce', t: 'Ignores Block. Clash it instead.' },
  locked: { n: 'Locked', t: 'Cannot be clashed. Block it instead.' },
  low:    { n: 'Inverted', t: 'The LOWEST clash total wins.' },
  mirror: { n: 'Mirror', t: 'Its clash dice copy the card you play into it, +1. Weak cards work best.' },
  hidden: { n: 'Hidden', t: 'Its clash dice are concealed this turn.' },
  stack:  { n: 'All in', t: 'Losing to it does not trigger it. Dice you break stay broken, and it loses one more each time. Gang up on it.' },
};

/* fx: [trigger, op, ...args]
   triggers: on = unopposed play or clash win, win, lose, crit
   cl = clash dice: each die is one life in the clash. sp = Speed range rolled every turn.
   ops: st(target,status,n) draw en sync hp dmg(target,dice) blk(dice) mult(status) inst(id,n) */
const CARDS = {
  jab:      { n: 'Street Jab', h: 'rook', ty: 'atk', ra: 0, c: 1, cl: '2d6', p: '1d6+3', up: { cl: '2d6+1', p: '1d6+5' }, art: 'fist' },
  duck:     { n: 'Kevlar Duck', h: 'rook', ty: 'def', ra: 0, c: 1, cl: '2d6+1', p: '1d6+3', up: { cl: '2d6+2', p: '1d6+6' }, art: 'vest' },
  pipe:     { n: 'Pipe Swing', h: 'brickell', ty: 'atk', ra: 0, c: 2, cl: '1d12+4', p: '2d8+2', fx: [['win', 'st', 'foe', 'breach', 2]], up: { cl: '1d12+6', p: '2d8+6' }, art: 'pipe' },
  marker:   { n: 'Marker', junk: 1, ty: 'prog', ra: 0, c: 1, fx: [], ex: 1, up: { c: 0 }, art: 'marker' },
  ping:     { n: 'Ping', ty: 'prog', ra: 0, c: 0, fx: [['on', 'st', 'foe', 'jammed', 1]], up: { fx: [['on', 'st', 'foe', 'jammed', 1], ['on', 'draw', 1]] }, art: 'ping' },

  parry:    { n: 'Reflex Parry', ty: 'def', ra: 1, c: 0, cl: '1d8+2', p: '1d4+1', fx: [['win', 'draw', 1]], up: { cl: '1d8+4', p: '1d4+3' }, art: 'blade' },
  riot:     { n: 'Riot Shield', h: 'brickell', ty: 'def', ra: 1, c: 2, cl: '3d6', p: '2d8+4', up: { cl: '3d6+1', p: '2d8+8' }, art: 'shield' },
  baton:    { n: 'Arc Baton', ty: 'atk', ra: 1, c: 1, cl: '2d6+1', p: '1d8+2', fx: [['on', 'st', 'foe', 'brownout', 1]], up: { cl: '2d6+2', p: '1d8+4', fx: [['on', 'st', 'foe', 'brownout', 2]] }, art: 'bolt' },
  charge:   { n: 'Breach Charge', ty: 'atk', ra: 1, c: 2, cl: '2d6+3', p: '2d6+3', fx: [['on', 'st', 'foe', 'breach', 2]], up: { p: '2d6+7' }, art: 'bomb' },
  adrenal:  { n: 'Adrenal Shot', ty: 'prog', ra: 1, c: 0, fx: [['on', 'hp', -2], ['on', 'en', 1], ['on', 'draw', 1]], up: { fx: [['on', 'hp', -1], ['on', 'en', 1], ['on', 'draw', 1]] }, art: 'syringe' },
  cutdeck:  { n: 'Cut the Deck', ty: 'def', ra: 1, c: 1, cl: '1d10+3', p: '1d8+2', fx: [['on', 'draw', 1]], up: { cl: '1d10+5', p: '1d8+5' }, art: 'cards' },
  emp:      { n: 'EMP Pulse', ty: 'prog', ra: 2, c: 1, fx: [['on', 'st', 'all', 'jammed', 2], ['on', 'st', 'all', 'corrupt', 2]], ex: 1, up: { ex: 0 }, art: 'ring' },
  decoy:    { n: 'Decoy Hologram', ty: 'def', ra: 2, c: 1, cl: '3d6+1', p: '1d8', ex: 1, up: { ex: 0, p: '1d8+3' }, art: 'ghost' },
  syncstr:  { n: 'Sync Strike', ty: 'atk', ra: 2, c: 1, cl: '2d8', p: '1d8', fx: [['win', 'sync', 1]], up: { cl: '2d8+1', p: '1d8+2' }, art: 'sync' },
  stim:     { n: 'Combat Stim', ty: 'prog', ra: 2, c: 1, fx: [['on', 'st', 'self', 'wired', 3], ['on', 'draw', 1]], up: { c: 0 }, art: 'syringe' },
  timeskip: { n: 'Time Skip', ty: 'prog', ra: 3, c: 0, fx: [['on', 'en', 1], ['on', 'draw', 2]], ex: 1, up: { fx: [['on', 'en', 1], ['on', 'draw', 3]] }, art: 'clock' },
  double:   { n: 'Double or Nothing', ty: 'atk', ra: 3, c: 1, cl: '1d20+1', p: '2d10', fx: [['win', 'draw', 1], ['lose', 'hp', -5]], up: { cl: '1d20+4', p: '2d10+4' }, art: 'coin' },

  burner:   { n: 'Afterburner', ty: 'prog', ra: 1, c: 0, fx: [['on', 'st', 'self', 'haste', 2]], up: { fx: [['on', 'st', 'self', 'haste', 2], ['on', 'draw', 1]] }, art: 'boot' },
  trip:     { n: 'Tripwire', ty: 'def', ra: 1, c: 1, cl: '2d6+2', p: '1d6+2', fx: [['win', 'st', 'foe', 'slow', 2]], up: { cl: '2d6+3', p: '1d6+5' }, art: 'whip' },
  slip:     { n: 'Slipstream Kick', ty: 'atk', ra: 2, c: 1, cl: '3d4+1', p: '1d4+1', per: 'speed', up: { cl: '3d4+2', p: '1d4+4' }, art: 'boot' },
  static:   { n: 'Static Field', ty: 'prog', ra: 2, c: 1, fx: [['on', 'st', 'all', 'slow', 2], ['on', 'draw', 1]], up: { c: 0 }, art: 'ring' },

  rail:     { n: 'Railshot', h: 'ansel', ty: 'atk', ra: 1, c: 1, cl: '1d10+4', p: '1d12+2', up: { cl: '1d10+6', p: '1d12+4' }, art: 'gun' },
  snap:     { n: 'Snap Shot', h: 'ansel', ty: 'atk', ra: 1, c: 0, cl: '1d8+3', p: '1d6', up: { cl: '1d8+5', p: '1d6+2' }, art: 'gun' },
  loaded:   { n: 'Loaded Chamber', h: 'ansel', ty: 'prog', ra: 1, c: 1, fx: [['on', 'st', 'self', 'aim', 4]], up: { c: 0 }, art: 'bullet' },
  gyro:     { n: 'Gyro Stance', h: 'ansel', ty: 'def', ra: 2, c: 1, cl: '1d12+2', p: '1d10+1', fx: [['win', 'st', 'self', 'aim', 1]], up: { cl: '1d12+4', p: '1d10+4' }, art: 'ring' },
  magnum:   { n: 'Chrome Magnum', h: 'ansel', ty: 'atk', ra: 2, c: 2, cl: '1d20+4', p: '1d20+6', up: { cl: '1d20+6', p: '1d20+10' }, art: 'gun' },
  deadeye:  { n: 'Deadeye OS', h: 'ansel', ty: 'prog', ra: 3, c: 1, fx: [['on', 'inst', 'deadeye', 2], ['on', 'draw', 1]], pow: 1, up: { c: 0 }, art: 'eye' },
  killshot: { n: 'Kill Shot', h: 'ansel', ty: 'atk', ra: 3, c: 3, cl: '1d20+8', p: '3d12+4', fx: [['crit', 'en', 3]], up: { p: '4d12+4' }, art: 'skull' },

  needle:   { n: 'Needle Burst', h: 'juno', ty: 'atk', ra: 1, c: 1, cl: '3d4', p: '3d4', up: { cl: '3d4+1', p: '4d4' }, art: 'needles' },
  lash:     { n: 'Wire Lash', h: 'juno', ty: 'atk', ra: 1, c: 1, cl: '2d6+2', p: '2d4+2', fx: [['win', 'st', 'self', 'edge', 1]], up: { p: '3d4+3' }, art: 'whip' },
  shrapnel: { n: 'Shrapnel Coat', h: 'juno', ty: 'def', ra: 1, c: 1, cl: '2d6+1', p: '2d4+1', fx: [['win', 'dmg', 'foe', '2d4']], up: { cl: '2d6+2', p: '2d4+4' }, art: 'vest' },
  sharpen:  { n: 'Sharpen.exe', h: 'juno', ty: 'prog', ra: 2, c: 1, fx: [['on', 'st', 'self', 'edge', 1]], pow: 1, up: { c: 0 }, art: 'blade' },
  nanite:   { n: 'Nanite Wall', h: 'juno', ty: 'def', ra: 2, c: 2, cl: '3d6', p: '4d4+2', fx: [['on', 'st', 'self', 'edge', 1]], up: { p: '4d4+5' }, art: 'shield' },
  drones:   { n: 'Drone Swarm', h: 'juno', ty: 'atk', ra: 2, c: 2, cl: '4d4', p: '5d4+2', all: 1, up: { cl: '4d4+1', p: '6d4+3' }, art: 'drone' },
  storm:    { n: 'Flechette Storm', h: 'juno', ty: 'atk', ra: 3, c: 3, cl: '6d4', p: '10d4', up: { p: '12d4' }, art: 'needles' },
  hive:     { n: 'Hive Protocol', h: 'juno', ty: 'prog', ra: 3, c: 1, fx: [['on', 'inst', 'hive', 2]], pow: 1, up: { fx: [['on', 'inst', 'hive', 3]] }, art: 'drone' },

  viral:    { n: 'Viral Jab', h: 'sable', ty: 'atk', ra: 1, c: 1, cl: '2d6+1', p: '1d4+2', fx: [['on', 'st', 'foe', 'virus', 3]], up: { cl: '2d6+2', fx: [['on', 'st', 'foe', 'virus', 5]] }, art: 'syringe' },
  drip:     { n: 'Malware Drip', h: 'sable', ty: 'prog', ra: 1, c: 1, fx: [['on', 'st', 'foe', 'virus', 5]], up: { fx: [['on', 'st', 'foe', 'virus', 7]] }, art: 'drip' },
  firewall: { n: 'Firewall', h: 'sable', ty: 'def', ra: 1, c: 1, cl: '2d6+1', p: '1d6+4', fx: [['win', 'st', 'foe', 'virus', 3]], up: { cl: '2d6+3', p: '1d6+6', fx: [['win', 'st', 'foe', 'virus', 4]] }, art: 'flame' },
  worm:     { n: 'Worm Broadcast', h: 'sable', ty: 'prog', ra: 2, c: 1, fx: [['on', 'st', 'all', 'virus', 4]], up: { fx: [['on', 'st', 'all', 'virus', 6]] }, art: 'worm' },
  rootkit:  { n: 'Rootkit', h: 'sable', ty: 'prog', ra: 2, c: 0, fx: [['on', 'inst', 'rootkit', 2]], pow: 1, up: { fx: [['on', 'inst', 'rootkit', 4]] }, art: 'eye' },
  detonate: { n: 'Detonate', h: 'sable', ty: 'atk', ra: 2, c: 1, cl: '2d6+1', p: '1d4', per: 'virus', up: { cl: '2d6+3', p: '1d4+3' }, art: 'bomb' },
  zeroday:  { n: 'Zero-Day', h: 'sable', ty: 'prog', ra: 3, c: 1, fx: [['on', 'mult', 'virus']], ex: 1, up: { c: 0 }, art: 'skull' },

  counter:  { n: 'Counterweight', h: 'brickell', ty: 'atk', ra: 2, c: 1, cl: '2d8', p: '1d4', per: 'block', up: { cl: '2d8+2', p: '1d4+3' }, art: 'fist' },
  riposte:  { n: 'Riposte Plate', h: 'brickell', ty: 'def', ra: 1, c: 1, cl: '2d6+2', p: '1d6+2', fx: [['win', 'dmg', 'foe', '1d8+2']], up: { cl: '2d6+3', p: '1d6+4', fx: [['win', 'dmg', 'foe', '1d8+5']] }, art: 'shield' },
  bunker:   { n: 'Bunker Mode', h: 'brickell', ty: 'prog', ra: 3, c: 2, fx: [['on', 'inst', 'bunker', 1]], pow: 1, up: { c: 1 }, art: 'wall' },
  holdline: { n: 'Hold the Line', h: 'brickell', ty: 'def', ra: 3, c: 2, cl: '3d8', p: '3d8', fx: [['win', 'en', 1]], up: { cl: '3d8+1', p: '3d8+5' }, art: 'wall' },
  /* Tavi: katana. bl = a katana Attack, which spends Iai */
  cut:      { n: 'Quick Cut', h: 'tavi', bl: 1, ty: 'atk', ra: 0, c: 1, cl: '2d6', p: '1d6+3', up: { cl: '2d6+1', p: '1d6+5' }, art: 'cut' },
  guard:    { n: 'Blade Guard', h: 'tavi', ty: 'def', ra: 0, c: 1, cl: '2d6+1', p: '1d6+3', fx: [['win', 'st', 'self', 'iai', 1]], up: { cl: '2d6+2', p: '1d6+6' }, art: 'guard' },
  iaido:    { n: 'Draw Cut', h: 'tavi', bl: 1, ty: 'atk', ra: 0, c: 1, cl: '2d6+1', p: '1d8+4', up: { cl: '2d6+2', p: '1d8+7' }, art: 'iai' },
  noto:     { n: 'Sheathe', h: 'tavi', ty: 'prog', ra: 0, c: 0, fx: [['on', 'st', 'self', 'iai', 1]], up: { fx: [['on', 'st', 'self', 'iai', 1], ['on', 'draw', 1]] }, art: 'saya' },
  rising:   { n: 'Rising Cut', h: 'tavi', bl: 1, ty: 'atk', ra: 1, c: 1, cl: '2d6+1', p: '1d6+3', fx: [['on', 'st', 'foe', 'bleed', 2]], up: { cl: '2d6+2', p: '1d6+5', fx: [['on', 'st', 'foe', 'bleed', 3]] }, art: 'rise' },
  kesa:     { n: 'Shoulder Cut', h: 'tavi', bl: 1, ty: 'atk', ra: 1, c: 2, cl: '2d8+2', p: '2d8+2', fx: [['win', 'st', 'foe', 'bleed', 3]], up: { cl: '2d8+3', p: '2d8+6' }, art: 'kesa' },
  passing:  { n: 'Passing Cut', h: 'tavi', bl: 1, ty: 'atk', ra: 1, c: 1, cl: '2d6+1', p: '1d8+2', fx: [['on', 'st', 'self', 'haste', 1]], up: { cl: '2d6+2', p: '1d8+5' }, art: 'dash' },
  deflect:  { n: 'Deflect', h: 'tavi', ty: 'def', ra: 1, c: 1, cl: '2d8', p: '1d6+2', fx: [['win', 'st', 'self', 'iai', 2]], up: { cl: '2d8+1', p: '1d6+5' }, art: 'guard2' },
  petals:   { n: 'Falling Petals', h: 'tavi', bl: 1, ty: 'atk', ra: 2, c: 2, cl: '4d4+1', p: '5d4+2', fx: [['on', 'st', 'foe', 'bleed', 3]], up: { p: '6d4+4', fx: [['on', 'st', 'foe', 'bleed', 4]] }, art: 'petal' },
  crescent: { n: 'Crescent Moon', h: 'tavi', bl: 1, ty: 'atk', ra: 2, c: 2, cl: '2d8+1', p: '2d6+3', all: 1, up: { cl: '2d8+2', p: '2d6+7' }, art: 'moon' },
  still:    { n: 'Still Water', h: 'tavi', ty: 'prog', ra: 2, c: 1, fx: [['on', 'st', 'self', 'iai', 2], ['on', 'draw', 1]], up: { c: 0 }, art: 'water' },
  thread:   { n: 'Red Thread', h: 'tavi', bl: 1, ty: 'atk', ra: 2, c: 1, cl: '2d6+2', p: '1d6+1', per: 'bleed', up: { cl: '2d6+3', p: '1d6+4' }, art: 'thread' },
  onecut:   { n: 'One Cut', h: 'tavi', bl: 2, ty: 'atk', ra: 3, c: 3, cl: '3d8+1', p: '4d8+2', up: { cl: '3d8+2', p: '4d8+8' }, art: 'onecut' },
  moonless: { n: 'Moonless Form', h: 'tavi', ty: 'prog', ra: 3, c: 2, fx: [['on', 'inst', 'moonless', 1]], pow: 1, up: { c: 1 }, art: 'eclipse' },

  /* Rook: boxing. per combo = stronger for each card already played this turn */
  lead:     { n: 'Lead Hand', h: 'rook', ty: 'atk', ra: 0, c: 0, cl: '1d6+3', p: '1d4+1', up: { cl: '1d6+5', p: '1d4+3' }, art: 'lead' },
  cross:    { n: 'Cross', h: 'rook', ty: 'atk', ra: 0, c: 1, cl: '2d6+1', p: '1d6+1', per: 'combo', up: { cl: '2d6+2', p: '1d6+4' }, art: 'cross' },
  hook:     { n: 'Body Hook', h: 'rook', ty: 'atk', ra: 1, c: 1, cl: '2d6+2', p: '1d8+1', fx: [['on', 'st', 'foe', 'brownout', 1]], up: { cl: '2d6+3', p: '1d8+4' }, art: 'hook' },
  weave:    { n: 'Weave', h: 'rook', ty: 'def', ra: 1, c: 0, cl: '1d8+3', p: '1d4+1', fx: [['on', 'st', 'self', 'haste', 1]], up: { cl: '1d8+5', p: '1d4+4' }, art: 'weave' },
  onetwo:   { n: 'One-Two', h: 'rook', ty: 'atk', ra: 1, c: 1, cl: '3d4+1', p: '2d4+2', fx: [['on', 'draw', 1]], up: { cl: '3d4+2', p: '2d4+5' }, art: 'onetwo' },
  clinch:   { n: 'Clinch', h: 'rook', ty: 'def', ra: 1, c: 1, cl: '2d6+2', p: '1d6+3', fx: [['win', 'st', 'foe', 'jammed', 1]], up: { cl: '2d6+3', p: '1d6+6' }, art: 'clinch' },
  uppercut: { n: 'Uppercut', h: 'rook', ty: 'atk', ra: 2, c: 2, cl: '2d8+2', p: '2d8+2', per: 'combo', fx: [['win', 'st', 'foe', 'breach', 2]], up: { cl: '2d8+3', p: '2d8+6' }, art: 'upper' },
  footwork: { n: 'Footwork', h: 'rook', ty: 'prog', ra: 2, c: 1, fx: [['on', 'st', 'self', 'haste', 1], ['on', 'draw', 2]], up: { c: 0 }, art: 'steps' },
  ropes:    { n: 'Rope-a-Dope', h: 'rook', ty: 'def', ra: 2, c: 2, cl: '3d6', p: '2d8+2', fx: [['on', 'st', 'self', 'volt', 2]], up: { cl: '3d6+1', p: '2d8+6' }, art: 'ropes' },
  barrage:  { n: 'Barrage', h: 'rook', ty: 'atk', ra: 3, c: 2, cl: '4d4+1', p: '6d4', per: 'combo', up: { p: '8d4+2' }, art: 'barrage' },
  bell:     { n: 'Final Bell', h: 'rook', ty: 'prog', ra: 3, c: 1, fx: [['on', 'inst', 'bell', 1]], pow: 1, up: { c: 0 }, art: 'bell' },

  /* Juno: more drones */
  nail:     { n: 'Nail Gun', h: 'juno', ty: 'atk', ra: 0, c: 1, cl: '3d4', p: '2d4+2', up: { cl: '3d4+1', p: '2d4+4' }, art: 'nail' },
  screen:   { n: 'Drone Screen', h: 'juno', ty: 'def', ra: 0, c: 1, cl: '3d4', p: '2d4+3', up: { cl: '3d4+1', p: '2d4+6' }, art: 'screen' },
  kamikaze: { n: 'Kamikaze Drone', h: 'juno', ty: 'atk', ra: 1, c: 1, cl: '3d4+2', p: '5d4', ex: 1, up: { p: '7d4' }, art: 'kamikaze' },
  repair:   { n: 'Field Repair', h: 'juno', ty: 'def', ra: 1, c: 1, cl: '3d4+1', p: '2d4+3', fx: [['on', 'draw', 1]], up: { cl: '3d4+2', p: '2d4+6' }, art: 'repair' },
  beacon:   { n: 'Swarm Beacon', h: 'juno', ty: 'prog', ra: 2, c: 1, fx: [['on', 'dmg', 'all', '2d4'], ['on', 'dmg', 'all', '1d4']], up: { fx: [['on', 'dmg', 'all', '3d4'], ['on', 'dmg', 'all', '2d4']] }, art: 'beacon' },

  /* Sable: more code */
  spike:    { n: 'Spike', h: 'sable', ty: 'atk', ra: 0, c: 1, cl: '2d6', p: '1d4+2', fx: [['on', 'st', 'foe', 'virus', 1]], up: { cl: '2d6+1', p: '1d4+4' }, art: 'spike' },
  proxy:    { n: 'Proxy', h: 'sable', ty: 'def', ra: 0, c: 1, cl: '2d6+1', p: '1d6+3', up: { cl: '2d6+2', p: '1d6+6' }, art: 'proxy' },
  phish:    { n: 'Phishing Mail', h: 'sable', ty: 'prog', ra: 0, c: 0, fx: [['on', 'st', 'foe', 'virus', 2]], up: { fx: [['on', 'st', 'foe', 'virus', 2], ['on', 'draw', 1]] }, art: 'mail' },
  honeypot: { n: 'Honeypot', h: 'sable', ty: 'def', ra: 1, c: 1, cl: '2d6+1', p: '1d8+3', fx: [['lose', 'st', 'foe', 'virus', 5]], up: { p: '1d8+7' }, art: 'honey' },
  fork:     { n: 'Fork Bomb', h: 'sable', ty: 'atk', ra: 2, c: 2, cl: '2d8+1', p: '1d6+2', all: 1, fx: [['on', 'st', 'all', 'virus', 3]], up: { cl: '2d8+2', fx: [['on', 'st', 'all', 'virus', 5]] }, art: 'fork' },
  quarant:  { n: 'Quarantine', h: 'sable', ty: 'def', ra: 2, c: 2, cl: '2d6+2', p: '1d6', per: 'allvirus', up: { cl: '2d6+3', p: '1d6+4' }, art: 'quarant' },

  /* Brickell: more weight */
  dock:     { n: 'Loader Fist', h: 'brickell', ty: 'atk', ra: 0, c: 1, cl: '2d6', p: '1d6+3', up: { cl: '2d6+1', p: '1d6+5' }, art: 'loader' },
  brace:    { n: 'Brace', h: 'brickell', ty: 'def', ra: 0, c: 1, cl: '2d6+1', p: '1d6+3', up: { cl: '2d6+2', p: '1d6+6' }, art: 'brace' },
  quake:    { n: 'Floor Slam', h: 'brickell', ty: 'atk', ra: 1, c: 2, cl: '2d6+3', p: '1d12+3', all: 1, fx: [['on', 'st', 'all', 'slow', 1]], up: { cl: '2d6+4', p: '1d12+7' }, art: 'quake' },
  piledrv:  { n: 'Pile Driver', h: 'brickell', ty: 'atk', ra: 2, c: 2, cl: '2d8+2', p: '2d10+1', fx: [['on', 'blk', '1d8']], up: { cl: '2d8+3', p: '2d10+5' }, art: 'piledrv' },
  anchor:   { n: 'Anchor Chain', h: 'brickell', ty: 'def', ra: 2, c: 1, cl: '2d8+1', p: '1d8+2', fx: [['win', 'st', 'foe', 'slow', 2], ['win', 'blk', '1d6']], up: { cl: '2d8+2', p: '1d8+6' }, art: 'anchor' },

  /* Ansel: more nerve */
  cheap:    { n: 'Cheap Shot', h: 'ansel', ty: 'atk', ra: 0, c: 1, cl: '1d12+1', p: '1d8+2', up: { cl: '1d12+3', p: '1d8+4' }, art: 'cheap' },
  sleeve:   { n: 'Up the Sleeve', h: 'ansel', ty: 'def', ra: 0, c: 1, cl: '1d12+2', p: '1d8+2', up: { cl: '1d12+4', p: '1d8+5' }, art: 'sleeve' },
  chamber:  { n: 'Last Round', h: 'ansel', ty: 'atk', ra: 1, c: 1, cl: '1d6+6', p: '1d8+2', fx: [['crit', 'draw', 2], ['crit', 'en', 1]], up: { cl: '1d6+8', p: '1d8+4' }, art: 'chamber' },
  ricochet: { n: 'Ricochet', h: 'ansel', ty: 'atk', ra: 2, c: 2, cl: '1d20+3', p: '1d12+3', all: 1, up: { cl: '1d20+5', p: '1d12+7' }, art: 'ricochet' },
};
const INST = {
  deadeye: () => 'All battle: a lone clash die crits on its top 3 faces.',
  hive: n => `Each turn: ${n}d4 damage to a random enemy (Edge applies).`,
  rootkit: n => `Each clash you win applies Virus ${n}.`,
  bunker: () => 'All battle: your Block no longer expires.',
  moonless: () => `Every turn: gain ${kw('iai')} 1.`,
  bell: () => 'Every turn: your first clash win gives 1 Energy.',
};
function cardDef(card) { const b = CARDS[card.id]; return card.up ? { ...b, ...b.up, up: b.up } : b; }
const cardName = card => CARDS[card.id].n + (card.up ? '+' : '');

const kw = id => `<b class="k-${id}">${STATUS[id].n}</b>`;
function fxLine(f) {
  const [tr, op, a, b, c] = f, pre = { win: '<i>Win:</i> ', lose: '<i>Lose:</i> ', crit: '<i>Crit:</i> ', on: '' }[tr]; let t = '';
  if (op === 'st') t = a === 'self' ? `gain ${kw(b)} ${c}` : a === 'all' ? `ALL enemies: ${kw(b)} ${c}` : `apply ${kw(b)} ${c}`;
  else if (op === 'draw') t = `draw ${a}`; else if (op === 'en') t = `+${a} Energy`; else if (op === 'sync') t = `+${a} extra <b class="k-sync">SYNC</b>`;
  else if (op === 'hp') t = a < 0 ? `lose ${-a} HP` : `heal ${a}`; else if (op === 'dmg') t = `deal ${b}`; else if (op === 'blk') t = `gain ${a} Block`;
  else if (op === 'mult') t = `double the target's ${kw(a)}`; else if (op === 'inst') t = INST[a](b);
  return pre + (pre ? t : t[0].toUpperCase() + t.slice(1));
}
function cardText(card) {
  const d = cardDef(card), L = (d.fx || []).map(fxLine);
  if (d.all) L.unshift('Hits ALL enemies'); if (d.per === 'virus') L.unshift(`+ damage equal to the target's ${kw('virus')}`); if (d.per === 'block') L.unshift('+ damage equal to your Block'); if (d.per === 'speed') L.unshift('+ damage equal to your Speed'); if (d.per === 'bleed') L.unshift(`+ damage equal to the target's ${kw('bleed')}`); if (d.per === 'combo') L.unshift(`<b class="k-combo">Combo</b>: +2 damage per card played this turn`); if (d.per === 'allvirus') L.unshift(`+ Block equal to all ${kw('virus')} on enemies`); if (d.bl) L.unshift(d.bl > 1 ? `Spends ${kw('iai')}, and counts it twice` : `Spends ${kw('iai')}`);
  if (d.junk) L.unshift('You owe the House. Pay to be rid of it');
  if (d.pow) L.push('<u>Install</u>'); if (d.ex) L.push('<u>Exhaust</u>');
  return L.map(s => s.replace(/\.$/, '')).join('. ') + (L.length ? '.' : '');
}

/* ---------- Heroes ---------- */
/* how often a card offer is forced to be one of the hero's own */
const OWN = .5;
/* con = the idea the hero's own cards are built on */
const HEROES = {
  tavi: { n: 'Tavi Quill', role: 'Street swordswoman', con: 'Katana', hp: 84, sp: [4, 8], relic: 'saya', sig: ['iaido', 'petals', 'onecut'], deck: ['cut', 'cut', 'cut', 'cut', 'guard', 'guard', 'guard', 'guard', 'iaido', 'noto'], q: '“Late is just another word for cut.”', style: 'Sheathe, wait, then spend it all in one draw. Cuts leave Bleed.', side: { n: 'Katana', t: 'Every swing throws a cutting wave.' } },
  brickell: { n: 'Brickell Ode', role: 'Dock loader', con: 'Wall', hp: 86, sp: [2, 6], relic: 'ballast', sig: ['holdline', 'anchor', 'piledrv'], deck: ['dock', 'dock', 'dock', 'brace', 'brace', 'brace', 'riposte', 'riot', 'pipe', 'ping'], q: '“Go ahead. Lean on me.”', style: 'Slow and heavy. Defends into attacks and hits back when the block holds.' },
  ansel: { n: 'Ansel Naught', role: 'Odds cheat', con: 'One big die', hp: 68, sp: [3, 7], relic: 'shaved', sig: ['deadeye', 'ricochet', 'killshot'], deck: ['cheap', 'cheap', 'cheap', 'sleeve', 'sleeve', 'sleeve', 'sleeve', 'snap', 'rail', 'ping'], q: '“It’s not luck if you’ve met the dice.”', style: 'A gun and one big die per shot. A free save every turn, and huge crits.' },
  rook: { n: 'Rook Adair', role: 'Ring boxer', con: 'Combo', hp: 70, sp: [4, 7], relic: 'wraps', sig: ['onetwo', 'uppercut', 'barrage'], deck: ['jab', 'jab', 'jab', 'duck', 'duck', 'duck', 'duck', 'cross', 'lead', 'lead'], q: '“Bell hasn’t gone yet.”', style: 'Cheap punches in a row. Every card you play makes the next one hurt more.', side: { n: 'Spring Glove', t: 'Every punch throws a pressure wave.' } },
  juno: { n: 'Juno Marsh', role: 'Drone keeper', con: 'Swarm', hp: 72, sp: [3, 7], relic: 'queen', sig: ['drones', 'hive', 'storm'], deck: ['nail', 'nail', 'nail', 'nail', 'screen', 'screen', 'screen', 'screen', 'needle', 'ping'], q: '“They only bite people I don’t like.”', style: 'Fistfuls of small dice, needles and drones. Edge sharpens every one of them.' },
  sable: { n: 'Sable Voss', role: 'Virus writer', con: 'Virus', hp: 66, sp: [3, 7], relic: 'zero', sig: ['worm', 'detonate', 'zeroday'], deck: ['spike', 'spike', 'spike', 'spike', 'proxy', 'proxy', 'proxy', 'proxy', 'viral', 'phish'], q: '“You opened the attachment.”', style: 'Infect, stall, and let the numbers climb. Then double them.' },
};

/* ---------- Implants ---------- */
const RELICS = {
  saya:     { n: 'Old Saya', hero: 1, t: 'Start each battle with Iai 2.', ic: ['#7f9fe0', 'saya'] },
  wraps:    { n: 'Old Hand Wraps', hero: 1, t: 'After your first Attack each turn, your Attacks get +1 to clash rolls and +1 damage.', ic: ['#e8d9c0', 'fist'] },
  queen:    { n: 'Pocket Queen', hero: 1, t: 'A drone hits a random enemy for 1d4 at the start of every turn.', ic: ['#ffb43c', 'chip'] },
  zero:     { n: 'Patient Zero', hero: 1, t: 'Enemies start each battle with Virus 3. When an infected enemy dies, its Virus jumps to another.', ic: ['#2fd66b', 'drop'] },
  coil:     { n: 'Quickdraw Coil', t: 'Every roll in your first clash each turn gets +1.', ic: ['#ff7a2e', 'coil'] },
  ballast:  { n: 'Ballast Arm', hero: 1, t: 'When a Defence card wins a clash, deal 6 damage to that enemy.', ic: ['#ffc928', 'arm'] },
  shaved:   { n: 'Shaved Die', hero: 1, t: 'Once per turn, saving your last clash die costs no SYNC.', ic: ['#f2f6ff', 'die'] },
  knuckles: { n: 'Weighted Knuckles', t: 'Your clash dice that land on 1 are rerolled once.', ic: ['#7c82ad', 'fist'] },
  rail:     { n: 'Rail Stabiliser', t: 'When you are down to one clash die, it counts as at least 4.', ic: ['#4c8dff', 'rail'] },
  swarm:    { n: 'Swarm Chipset', t: 'Attacks with 3 or more damage dice roll one extra die.', ic: ['#ff2fa0', 'chip'] },
  fang:     { n: 'Chrome Fang', t: 'Critical clashes roll damage three times instead of twice.', ic: ['#b4bcd8', 'fang'] },
  tie:      { n: 'Tiebreaker Daemon', t: 'Tied clash rolls break the enemy’s die.', ic: ['#a24bff', 'eye'] },
  primer:   { n: 'Neural Primer', t: 'Start each battle with Aim-Assist 3.', ic: ['#9cf6ff', 'chip'] },
  capacitor:{ n: 'Sync Capacitor', t: 'Start each battle with 2 SYNC.', ic: ['#1fc8e8', 'coil'] },
  heatsink: { n: 'Overclock Heatsink', t: 'Overclock also draws 1 card.', ic: ['#ff6b7a', 'rail'] },
  battery:  { n: 'Backup Battery', t: '+1 Energy on the first turn of each battle.', ic: ['#ffc928', 'cell'] },
  cache:    { n: 'Cache Expander', t: 'Draw 2 extra cards on the first turn.', ic: ['#2fd66b', 'chip'] },
  plating:  { n: 'Subdermal Plating', t: 'Start each battle with 8 Block.', ic: ['#4c8dff', 'plate'] },
  skin:     { n: 'Reactive Skin', t: 'When you lose a clash, gain 5 Block before the hit lands.', ic: ['#f0b088', 'plate'] },
  antenna:  { n: 'Jam Antenna', t: 'Enemies start each battle Jammed 1.', ic: ['#7c82ad', 'rail'] },
  optics:   { n: 'Sniper Optics', t: 'Direct attacks deal +4 instead of +2.', ic: ['#e0284f', 'eye'] },
  heels:    { n: 'Spring Heels', t: '+1 Speed every turn.', ic: ['#2fd66b', 'coil'] },
  temper:   { n: 'Tempered Dice', t: 'Each clash die you lose weakens your hit by 10% instead of 25%.', ic: ['#f0b088', 'die'] },
  toxic:    { n: 'Toxic Reservoir', t: 'Virus you apply is increased by 1.', ic: ['#2fd66b', 'drop'] },
  kidney:   { n: 'Black-Market Kidney', t: 'Heal 4 after every battle.', ic: ['#e0284f', 'drop'] },
  skimmer:  { n: 'Credit Skimmer', t: 'Earn 25% more chits.', ic: ['#ffc928', 'die'] },
  aux:      { n: 'Auxiliary Core', boss: 1, t: '+1 Energy every turn. Enemies roll +1 on clashes.', ic: ['#ffc928', 'cell'] },
  lens:     { n: 'Loaded Lens', boss: 1, t: 'You draw 1 extra card every turn.', ic: ['#1fc8e8', 'eye'] },
  marrow:   { n: 'Titanium Marrow', boss: 1, t: '+20 max HP. All your Block rolls +1.', ic: ['#f2f6ff', 'plate'] },
};
/* ---------- Stims (single-use) ---------- */
const STIMS = {
  patch: { n: 'Patch Kit', t: 'Heal 14 HP.', col: '#e0284f', fx: [['on', 'hp', 14]], field: 1 },
  volt:  { n: 'Volt Can', t: '+2 Energy.', col: '#ffc928', fx: [['on', 'en', 2]] },
  sync:  { n: 'Sync Shot', t: '+3 SYNC.', col: '#1fc8e8', fx: [['on', 'sync', 3]] },
  bomb:  { n: 'Logic Bomb', t: '3d6 damage to ALL enemies.', col: '#ff7a2e', fx: [['on', 'dmg', 'all', '3d6']] },
  dice:  { n: 'Loaded Dice', t: 'Aim-Assist 5.', col: '#f2f6ff', fx: [['on', 'st', 'self', 'aim', 5]] },
  foam:  { n: 'Riot Foam', t: 'Gain 14 Block.', col: '#4c8dff', fx: [['on', 'blk', '14']] },
};

/* ---------- Enemies ----------
   hp assumes the player shoots first: see FIELD.wear
   mv: name, k(ind) atk/up/def, c(lash), d(amage), fx, tags
   sp: Speed range, echo = always has your Speed.
   enemy fx triggers: on = the action lands, winc = only when it beats your card
   ai(e, b) returns the list of move ids for this turn; e.t counts turns from 0 */
const ENEMIES = {
  skitter: { n: 'Scrap Skitter', hp: [16, 20], sp: [4, 7], mv: { nip: { n: 'Nip', c: '1d6+4', d: '1d4+3' }, swarm: { n: 'Swarm', c: '1d8+3', d: '1d4+3', bonus: 'pack' } }, ai: e => [(e.t + e.slot) % 2 ? 'swarm' : 'nip'] , tip: 'Swarm hits harder for each other Skitter alive.' },
  bruiser: { n: 'Toll Bruiser', hp: [38, 44], sp: [2, 4], mv: { hay: { n: 'Haymaker', c: '1d12+4', d: '2d4+6' }, brace: { n: 'Brace', k: 'def', c: '2d6', fx: [['on', 'blk', 8], ['on', 'st', 'me', 'tuned', 1]] } }, ai: e => [e.t % 3 === 1 ? 'brace' : 'hay'], tip: 'One big die: sometimes huge, sometimes a whiff.' },
  fusekid: { n: 'Fuse Kid', hp: [22, 27], sp: [2, 5], mv: { light: { n: 'Light Fuse', k: 'up', c: '1d6+4', fx: [['on', 'st', 'me', 'spark', 1]] }, toss: { n: 'Throw', c: '2d6+1', d: '1d6+4', bonus: 'spark' } }, ai: e => [e.t % 2 ? 'toss' : 'light'], tip: 'Interrupt the fuse or the Throw gets nasty.' },
  leech: { n: 'Neon Leech', hp: [27, 33], sp: [3, 6], mv: { siphon: { n: 'Siphon', c: '2d6+1', d: '1d6+4', fx: [['winc', 'heal', 5], ['winc', 'st', 'you', 'jammed', 1]] }, flick: { n: 'Flicker', c: '1d6+5', d: '1d4+5' } }, ai: (e, b) => [(e.t % 3 === 2 || b.rng.chance(0.35)) ? 'flick' : 'siphon'], tip: 'Feeds only when it beats your card. Not every fight is worth taking.' },

  hound: { n: 'Slag Hound', hp: [37, 43], sp: [4, 8], mv: { snap: { n: 'Snap', c: '2d6', d: '1d6+4' }, bite: { n: 'Burning Bite', c: '2d6+2', d: '1d6+4', fx: [['on', 'st', 'you', 'burn', 3]] } }, ai: e => e.t % 2 ? ['bite'] : ['snap', 'snap'], tip: 'Attacks twice in one turn.' },
  turret: { n: 'Rivet Turret', load: 'shot', hp: [43, 48], sp: [1, 1], mv: { reload: { n: 'Reload', k: 'up', c: '2d6+1', fx: [['on', 'flag', 'loadedgun']] }, shot: { n: 'Locked Shot', d: '2d6+7', tags: ['locked'] }, jamd: { n: 'Dry Fire', c: '1d8+3', d: '1d4+3' } }, ai: e => { if (e.t % 2 === 0) return ['reload']; const ok = e.flag === 'loadedgun'; e.flag = null; return [ok ? 'shot' : 'jamd']; }, tip: 'Beat Reload in a clash and the big shot never comes.' },
  crane: { n: 'Crane Warden', hp: [66, 73], sp: [1, 4], mv: { press: { n: 'Press', c: '2d8', d: '2d6+2', tags: ['pierce'], fx: [['on', 'st', 'you', 'slow', 1]] }, swing: { n: 'Swing', c: '1d12+4', d: '2d6+5' } }, ai: e => [e.t % 3 ? 'swing' : 'press'], tip: 'Press ignores Block and leaves you Slow.' },
  nurse: { n: 'Patch Nurse', hp: [30, 34], sp: [2, 5], mv: { over: { n: 'Overtighten', k: 'up', c: '1d8+4', fx: [['on', 'st', 'allies', 'tuned', 1]] }, weld: { n: 'Weld', k: 'up', c: '1d6+5', fx: [['on', 'healally', 10]] }, suture: { n: 'Suture Gun', c: '2d6+2', d: '1d8+4' } }, ai: (e, b) => { const al = b.foes.filter(f => f.hp > 0 && f !== e); if (!al.length) return ['suture']; if (al.some(f => f.hp < f.max / 2)) return ['weld']; return [e.t % 2 ? 'suture' : 'over']; }, tip: 'Heals and tunes its friends. Harmless intents still matter.' },

  valet: { n: 'Chip Valet', hp: [52, 57], sp: [3, 6], mv: { palm: { n: 'Palm', c: '2d8+1', d: '1d8+4', fx: [['winc', 'eat']] }, tipm: { n: 'Tip Jar', c: '2d6+3', d: '2d6+3' } }, ai: e => [e.t % 2 ? 'tipm' : 'palm'], tip: 'If Palm beats your card, the card is Exhausted. Do not risk your best one.' },
  auditor: { n: 'Mirror Auditor', hp: [57, 63], sp: [3, 6], mv: { match: { n: 'Match Stakes', c: '0', d: '2d6+5', tags: ['mirror'] }, ink: { n: 'Red Ink', c: '2d8+2', d: '2d6+2', fx: [['on', 'st', 'you', 'breach', 2]] } }, ai: e => [e.t % 3 === 2 ? 'ink' : 'match'], tip: 'Copies your own dice back at you.' },
  choir: { n: 'Cinder Choir', hp: [69, 76], sp: [2, 5], mv: { lo: { n: 'Low Note', c: '1d8+4', d: '1d6+1' }, mid: { n: 'Mid Note', c: '2d6+2', d: '1d8+2' }, hi: { n: 'High Note', c: '3d6', d: '2d6+3' } }, ai: () => ['lo', 'mid', 'hi'], tip: 'Three intents, three energy. Choose which ones hurt.' },
  golem: { n: 'Debt Golem', hp: [86, 94], sp: [1, 3], mv: { collect: { n: 'Collect', c: '2d8+2', d: '2d6+3', bonus: 'interest', fx: [['on', 'st', 'me', 'interest', 2]] } }, ai: () => ['collect'], tip: 'Grows every turn it is left alone. Win a clash to reset its Interest.' },

  marla: { n: 'Long-Barrel Marla', elite: 1, hp: [84, 92], sp: [3, 6], mv: { stare: { n: 'Stare Down', k: 'up', c: '2d6+1', fx: [['on', 'st', 'you', 'jammed', 2]] }, buck: { n: 'Buckshot', c: '1d10+3', d: '1d6+3' }, both: { n: 'Both Barrels', c: '2d8+2', d: '3d4+6' } }, ai: e => [['stare', 'buck'], ['buck', 'buck'], ['both']][e.t % 3], tip: 'Holds a grudge: each clash she loses gives her +1 on every later clash.', grudge: 1 },
  switchman: { n: 'Switchman-9', elite: 1, hp: [120, 129], sp: [3, 6], mv: { green: { n: 'Green Rail', c: '2d8', d: '2d6+3' }, red: { n: 'Red Rail', c: '2d6', d: '2d6+3', tags: ['low'] }, whistle: { n: 'Whistle', c: '2d6+1', d: '1d8+2', fx: [['on', 'st', 'you', 'jammed', 1]] } }, ai: e => e.t % 2 ? ['red', 'whistle'] : ['green', 'whistle'], tip: 'On Red Rail the lowest clash wins. Being Jammed is suddenly useful.' },
  under: { n: 'The Understudy', elite: 1, hp: [150, 161], sp: [1, 1], echo: 1, mv: { blank: { n: 'Blank Stare', c: '2d8+1', d: '2d6' } }, ai: () => ['copy'], tip: 'Replays the last two cards you played last turn, +1. End your turn on weak cards. It always matches your Speed, so beat it in a clash first.' },

  ampere: { n: 'Auntie Ampere', boss: 1, hp: [146, 146], sp: [3, 6], mv: { draw: { n: 'Draw Current', k: 'up', c: '2d6+1', fx: [['on', 'st', 'me', 'volt', 2]] }, lash: { n: 'Cable Lash', c: '2d6+1', d: '1d6+3' }, over: { n: 'Overload', c: '2d8+2', d: '3d4+2', fx: [['on', 'st', 'you', 'burn', 2]] }, veil: { n: 'Veiled Lash', c: '2d6+1', d: '1d6+3', tags: ['hidden'] }, veilo: { n: 'Veiled Overload', c: '2d8+2', d: '3d4+2', tags: ['hidden'], fx: [['on', 'st', 'you', 'burn', 2]] } }, ai: e => e.phase === 2 ? (e.t % 2 ? ['veil', 'veilo'] : ['lash', 'over']) : [['draw', 'lash'], ['lash', 'lash'], ['over']][e.t % 3], p2: 'The parasol snaps shut. Some of her dice go dark.', tip: 'Keep Draw Current from landing: Overvolt lasts all battle.' },
  kiln: { n: 'Foreman Kiln', boss: 1, hp: [184, 184], sp: [1, 5], mv: { rain: { n: 'Rivet Rain', c: '1d8+3', d: '1d6' }, stamp: { n: 'Stamp Press', c: '1d20+3', d: '3d6', tags: ['pierce'] }, inspect: { n: 'Inspection', c: '2d6+1', d: '1d8', fx: [['on', 'st', 'you', 'breach', 2]] }, slag: { n: 'Slag Pour', c: '2d8+1', d: '2d6', fx: [['on', 'st', 'you', 'burn', 3]] } }, ai: e => { const a = [['rain', 'rain', 'rain'], ['stamp'], ['inspect', 'rain']][e.t % 3]; return e.phase === 2 ? [...a.slice(0, 2), 'slag'] : a; }, quota: 1, p2: 'The furnace door opens. He is Breached for good, and the slag is coming.', tip: 'Quota: win a clash every turn, or he gains Tuned 1.' },
  /* ----- the last boss: he deals, he cheats, and he has staff ----- */
  house: { n: 'The Dealer', boss: 1, hp: [220, 220], sp: [4, 7], ties: 2,
    table: [['point', 'low', 'point', 'yo', 'seven'], ['point', 'seven', 'low', 'dbl', 'point', 'yo'], ['dbl', 'seven', 'point', 'dbl', 'low']],
    mv: {
      deal: { n: 'Quick Deal', c: '2d8+2', d: '2d6+1' }, raise: { n: 'Raise', c: '3d6+2', d: '2d8+3' }, stick: { n: 'Stickman', c: '2d6+4', d: '1d8+2', fx: [['on', 'rake', 2, 5]] },
      rig: { n: 'Loaded Dice', k: 'up', c: '2d6+3', fx: [['on', 'st', 'allies', 'rigged', 2]] }, call: { n: 'Call the Pit', k: 'up', c: '2d8+2', fx: [['on', 'call', ['bouncer']]] },
      palm: { n: 'Sleight of Hand', c: '2d8+1', d: '1d8+3', fx: [['on', 'st', 'you', 'palmed', 2]] }, cold: { n: 'Extend Credit', k: 'up', c: '2d8+2', fx: [['on', 'junk', 'marker', 2]] },
      natural: { n: 'Natural Eleven', c: '11', d: '3d6+1' }, allin: { n: 'All In', c: '4d6+2', d: '6d6', tags: ['stack'] }, clear: { n: 'Clear the Felt', c: '3d8', d: '3d6+2', tags: ['pierce'] },
    },
    ai: (e, b) => e.phase === 1 ? [['deal', b.goons().length ? 'stick' : 'call'], ['raise', 'stick'], ['rig', 'deal']][e.t % 3]
      : e.phase === 2 ? [['palm', 'natural'], ['cold', 'raise'], [b.goons('bouncer').length ? 'stick' : 'call', 'natural']][e.t % 3] : [['allin'], ['clear', 'palm'], ['rig', 'natural']][e.t % 3],
    ph: [[.66, 'House rules: ties now go to the Dealer. And he brought friends.', ['crook', 'crook']], [.3, 'He pushes every chip he has onto the felt.']],
    tip: 'He throws two dice every turn, and they set the rule for that turn. Read the table first. Roll the Point and he pays you.' },
  bouncer: { n: 'Pit Bouncer', goon: 1, hp: [24, 28], sp: [2, 4], mv: { shove: { n: 'Body Check', c: '1d10+3', d: '1d8+2' }, cover: { n: 'Stand In', k: 'def', c: '2d6', fx: [['on', 'cover', 9]] } }, ai: e => [e.t % 2 ? 'cover' : 'shove'], tip: 'Stands in front of the Dealer and gives him Block.' },
  crook: { n: 'Crooked Die', goon: 1, hp: [13, 16], sp: [5, 8], mv: { nip: { n: 'Come Out Biting', c: '1d6+4', d: '1d4+2' }, jinx: { n: 'Bad Luck', k: 'up', c: '1d6+3', fx: [['on', 'st', 'you', 'jammed', 1]] } }, ai: e => [(e.t + e.slot) % 2 ? 'jinx' : 'nip'], tip: 'It has six ones. It bites.' },
};
/* what the Dealer's two dice can say. n = the sum on them */
const TABLE = {
  low: { n: 'Snake Eyes', t: () => 'The LOWEST clash total wins.' },
  dbl: { n: 'Boxcars', t: () => 'All damage is doubled, both ways.' },
  seven: { n: 'Seven Out', t: () => `Every enemy gets +${RULE.table} to clash rolls.` },
  yo: { n: 'Yo-leven', t: () => `You get +${RULE.table} to clash rolls.` },
  point: { n: 'The Point is', t: h => h.paid ? 'Paid out.' : `Roll exactly ${h.sum} in a clash: he takes ${RULE.point * (h.hard ? 2 : 1)} damage and you get 2 SYNC.` },
};
const STAKES = {
  low:  { n: 'Low stakes', t: 'Enemies have 20% less HP, roll −1 on clashes and shoot softer. Good for learning.', hp: 0.8, cl: -1 },
  std:  { n: 'Table stakes', t: 'The intended challenge.', hp: 1, cl: 0 },
  high: { n: 'High stakes', t: 'Enemies have 5% more HP, roll +1 on clashes and shoot harder.', hp: 1.05, cl: 1 },
};

/* ---------- Out on the floor ----------
   What you do before a battle carries into it. wear/wearBig: the most HP shooting can take off an enemy (big = elites
   and bosses). hit: HP one enemy shot costs you on each floor. stun: seconds an enemy stays Staggered. */
const FIELD = { wear: .25, wearBig: .15, hit: [0, 3, 3, 4], heat: { low: 1, std: 1.4, high: 1.6 }, lead: .8, stun: 4.5, stunBig: 3.2, sweep: 10, drink: 20 };
/* cd seconds between shots, pw wear per hit, v speed, life seconds in the air, fx what a Staggered enemy starts the battle with */
const GUNS = {
  side:    { n: 'Sidearm', t: 'Steady and accurate.', cd: .3, pw: 1, v: 280, life: .8, fx: ['slow', 1], col: '#ffb23e' },
  scatter: { n: 'Scattergun', t: 'Six pellets at once. Brutal up close, useless far away.', cd: .62, pw: .9, v: 270, life: .3, pel: 6, arc: .62, fx: ['breach', 1], col: '#ff7a2e' },
  smg:     { n: 'Rattler', t: 'Very fast, not very straight.', cd: .1, pw: .42, v: 310, life: .55, jit: .17, fx: ['jammed', 1], col: '#ffe08a' },
  rail:    { n: 'Long Rail', t: 'Slow shots that go through everyone in line.', cd: .85, pw: 2.8, v: 520, life: .6, pierce: 1, fx: ['brownout', 1], col: '#8fd8ff' },
  wasp:    { n: 'Wasp Pistol', t: 'Darts that turn towards the nearest enemy.', cd: .42, pw: 1.2, v: 170, life: 1.5, home: 5, fx: ['virus', 4], col: '#7dff8c' },
  thump:   { n: 'Thumper', t: 'Grenades that hit everything near where they land.', cd: .85, pw: 2.5, v: 190, life: .85, blast: 34, fx: ['burn', 5], col: '#ff9a3a' },
};
/* n fights = lasts that many battles, otherwise it lasts the whole floor */
const DRINKS = {
  cola:  { n: 'Volt Cola', t: '+1 Speed for your next 3 battles.', fights: 3, col: '#ffc928' },
  broth: { n: 'Iron Broth', t: 'Start your next 3 battles with 8 Block.', fights: 3, col: '#4c8dff' },
  fizz:  { n: 'Lucky Fizz', t: 'Start your next 3 battles with Aim-Assist 2.', fights: 3, col: '#9cf6ff' },
  mint:  { n: 'Ghost Mint', t: 'Enemies and searchlights on this floor notice you at half the distance.', col: '#2fd66b' },
  gum:   { n: 'Rocket Gum', t: 'Run 20% faster on this floor, and dash twice as often.', col: '#ff2fa0' },
};
/* one contract per floor. rw: what it pays */
const JOBS = {
  stagger: { n: 'Knock them loose', t: 'Stagger 5 enemies', goal: 5, rw: 'up' },
  sweep:   { n: 'Clean sweep', t: 'Stagger every enemy in a room, twice', goal: 2, rw: 'implant' },
  strike:  { n: 'Ask questions never', t: 'Start 3 battles with a First Strike', goal: 3, rw: 'rare' },
  shock:   { n: 'Workplace accident', t: 'Catch 4 enemies in barrel blasts or floor shocks', goal: 4, rw: 'rare' },
  courier: { n: 'Return to sender', t: 'Shoot down the courier drone', goal: 1, rw: 'up' },
  range:   { n: 'Show-off', t: 'Win silver or better at the shooting range', goal: 1, rw: 'chits', v: 60 },
  vault:   { n: 'Quiet hands', t: 'Open the laser vault with 2 seals or more', goal: 1, rw: 'chits', v: 60 },
  secret:  { n: 'Lost and found', t: 'Find the hidden room', goal: 1, rw: 'chits', v: 60 },
};
const JOB_PAY = { up: 'Upgrade a card', implant: 'Choose an implant', rare: 'Choose a rare card' };
