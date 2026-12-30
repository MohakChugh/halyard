// node test/monkey.mjs [land or meridian ...] [hero ...]   A child who presses everything: every hero in every city, thrown from one scene into the next, with random keys, a gamepad or thumbs.
// Watched all the time: errors, numbers that are none, falling through the ground, being stuck or locked, a black picture, leaving the map, ways into the next land that do not end, the sound.
// SCENES=24 how many for each pair, SEED=2 other ones, ONLY=17 just that one again (or ONLY=6-11), KIND=ride,edge only such scenes, BY=key|pad|touch one kind of hands, WAY=story|explore, LANES=2 pairs at a time, TRACE=1 where the hero is, four times a second, DEEP=1 names every step more than a metre into a block, not only who stays there, SHOW=1 a picture of every arrival in another land.
// The game runs on a clock of its own, many times faster than life. What went wrong is printed with the last things pressed; pictures go to shots/mk_*.jpg
import { open, serve, loud, port, kind } from './browser.mjs';
import { SEA } from '../src/world/atlas.js';
import fs from 'node:fs';
const LANDS = ['meridian', 'hanlu', 'carillon', 'valdorne', 'ravipura'], HEROES = ['halyard', 'isobar', 'curfew', 'orrery', 'noontide'], BY = ['key', 'pad', 'touch'];
const E = process.env, args = process.argv.slice(2), SEED = +(E.SEED || 1), SCENES = +(E.SCENES || 24), some = l => { const s = args.filter(a => l.includes(a)); return s.length ? s : l; };
const foes = [...fs.readFileSync('src/game/foes.js', 'utf8').matchAll(/\b([a-z]+): \{ hp: [^{}]*/g)].filter(m => !/boss|still/.test(m[0])).map(m => m[1]);
// after three seeds every hero had every kind of hands in every city, after two both ways of playing
const pairs = some(LANDS).flatMap(l => some(HEROES).map(h => { const i = LANDS.indexOf(l) + HEROES.indexOf(h) + SEED; return { hero: h, land: l, by: E.BY || BY[i % 3], roam: E.WAY ? E.WAY === 'explore' : i % 2 > 0 }; }));

// a clock of its own: n frames of the game for every one the browser draws, each so many milliseconds long. each() is called before every frame
const clock = () => {
  const raf = window.requestAnimationFrame.bind(window), C = window.CLK = { t: 0, ms: 1000 / 30, n: 1, last: true, each: null };
  let q = [], on = false;
  const tick = () => {
    if (C.off) return void raf(tick); // another app is in front
    on = false;
    for (let k = 0; k < C.n && q.length; k++) { const l = q; q = []; C.t += C.ms; C.last = k === C.n - 1; C.each?.(); for (const f of l) f(C.t); }
  };
  window.requestAnimationFrame = f => { q.push(f); if (!on) { on = true; raf(tick); } return 0; };
};

// inside the page: plays the scenes from..to and gives back what went wrong in them
const play = async ({ by, seed, from, to, kinds, foes, home, trace, watchful, show, sea }) => {
  const G = window.__game, C = window.CLK, { P, input: I } = G, view = document.getElementById('view'), V = G.S.p.constructor, { sin, cos, abs, min, max, hypot, floor, PI } = Math;
  const bad = [], pics = [], log = [], count = {}, been = {}, how = {}, now = () => performance.now();
  let S, col, land, here, W, wheel, x0, z0, x1, z1, top, RIDE; // of the land that is open: take() reads them anew
  let s = 1, f = 0, n = from, scene = '', over = false, presses = 0, far = 0, time = 0, crossed = 0, long = 12, skip = 0, from_ = new V(), done;
  const take = () => {
    ({ S, col, land, here, world: W, wheel } = G); [x0, z0, x1, z1] = here.edge; top = land ? 1400 : 900;
    RIDE = [...new Set(G.rails.items.map(o => o.ride).filter(Boolean)), 'car', 'car', 'bus', 'taxi'];
  };
  take();
  const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const range = (a, b) => a + R() * (b - a), pick = l => l[floor(R() * l.length)];
  const weigh = o => { let r = R() * Object.values(o).reduce((a, w) => a + w, 0); for (const k in o) if ((r -= o[k]) < 0) return k; };
  const base = (x, z) => land ? land.h(x, z) : col.base(x, z), bore = q => here.ways?.bore(q.x, q.y, q.z), film = () => !!(G.over || G.talk || G.cineOn);
  // on the way into another land: the old one may be gone already
  const away = () => G.busy || G.border?.going || G.mode === 'load';

  // ---- what went wrong
  const state = () => {
    const v = wheel.v?.it, q = v ?? S.p, job = G.quests?.cur, d = G.doings?.cur;
    return [`${S.state} at ${[q.x, q.y, q.z].map(v => v?.toFixed(1))}`, `${(q.y - (v ? 0 : .9) - base(q.x, q.z)).toFixed(1)} m over the ground`, `${S.speed.toFixed(0)} m/s`, v && wheel.kind, here.id !== home && 'in ' + here.id,
      G.mode !== 'play' && G.mode, film() && 'film', S.locked && 'locked', S.act && 'act ' + (S.act.clip ?? ''), job && `job ${job.id} ${job.i}`, d && 'doing ' + d.o.id].filter(Boolean).join(', ');
  };
  let want = 0; const said = new Set(), run = {};
  const fail = (what, more = '') => {
    if (said.has(what)) return; said.add(what); count[what] = (count[what] ?? 0) + 1; if (count[what] > 4) return;
    bad.push({ n, scene, what, more, t: (f * C.ms / 1000).toFixed(1), at: state(), log: log.slice(-16).join(' ') }); want = `${n}_${what.replace(/\W+/g, '-')}`;
  };
  // true once something has been so for that many seconds
  const tick = (what, on, secs, more) => { run[what] = on ? (run[what] ?? 0) + C.ms / 1000 : 0; if (run[what] > secs) { fail(what, more?.()); run[what] = 0; return true; } };
  const ok = (...l) => l.every(Number.isFinite), odd = (o, at = '') => { for (const k in o) { const v = o[k]; if (typeof v === 'number' ? !Number.isFinite(v) : v && typeof v === 'object' && odd(v, k + '.')) return at + k; } };

  // ---- hands. put(action, down), move(right, ahead), look(right, down in pixels)
  const fire = (t, type, more) => t.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), more));
  const key = (c, on) => fire(document.body, on ? 'keydown' : 'keyup', { code: c, key: c, repeat: false });
  const KEY = { swing: 'ShiftLeft', jump: 'Space', point: 'KeyE', zip: 'KeyQ', dive: 'KeyC', sail: 'KeyV', trick: 'KeyR', use: 'KeyF', gadget: 'KeyG', heal: 'KeyX', scan: 'KeyH', hint: 'KeyT', photo: 'KeyP', map: 'KeyM', pause: 'Escape' };
  const PAD = { swing: 7, jump: 0, attack: 2, dive: 1, zip: 5, point: 6, sail: 4, trick: 3, use: 3, pause: 9, map: 8, scan: 11, gadget: 12, heal: 13, hint: 15, photo: 10 };
  const gp = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }, T = {};
  const thumb = (type, i, x, y) => {
    const el = type === 'touchstart' ? T[i] = document.elementFromPoint(x, y) : T[i]; if (!el) return;
    const q = { identifier: i, clientX: x, clientY: y, target: el }; fire(el, type, { changedTouches: [q], targetTouches: type === 'touchend' ? [] : [q] }); if (type === 'touchend') delete T[i];
  };
  const glass = () => [...document.querySelectorAll('#pad .pl button:not(.off)')].filter(e => e.offsetParent), mid = e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const glassy = by === 'touch' || by === 'child', HANDS = {
    key: {
      put: (a, on) => a === 'attack' ? on ? fire(view, 'mousedown', { button: 0 }) : fire(window, 'mouseup', { button: 0 }) : key(KEY[a], on),
      look: (x, y) => { I.loose = true; fire(window, 'mousemove', { movementX: x, movementY: y }); },
      move: (x, y) => { for (const [c, on] of [['KeyW', y > .3], ['KeyS', y < -.3], ['KeyD', x > .3], ['KeyA', x < -.3]]) if (on !== I.k.has(c)) key(c, on); } },
    pad: {
      put: (a, on) => { gp.buttons[PAD[a]] = { pressed: on, value: +on }; },
      look: (x, y) => { gp.axes[2] = max(-1, min(1, x / 30)); gp.axes[3] = max(-1, min(1, y / 30)); },
      move: (x, y) => { gp.axes[0] = x; gp.axes[1] = -y; } },
    touch: {
      put: (a, on) => { const i = 10 + Object.keys(PAD).indexOf(a); if (!on) return thumb('touchend', i, 0, 0); const e = glass().find(e => e.dataset.a === a); if (e) thumb('touchstart', i, ...mid(e)); },
      look: (x, y) => {
        const l = T.eye, end = () => { if (l) thumb('touchend', 2, l[0], l[1]); T.eye = null; }; if (!x && !y) return end();
        if (!l || l[0] < innerWidth * .5 || l[0] > innerWidth - 8 || l[1] < 60 || l[1] > innerHeight - 8) { end(); T.eye = [innerWidth * .62, innerHeight * .4]; return thumb('touchstart', 2, ...T.eye); }
        l[0] += x; l[1] += y; thumb('touchmove', 2, ...l); },
      move: (x, y) => { const c = [110, innerHeight - 110]; if (!x && !y) return T[1] && thumb('touchend', 1, ...c); if (!T[1]) thumb('touchstart', 1, ...c); thumb('touchmove', 1, c[0] + x * 50, c[1] - y * 50); } } }[by === 'child' ? 'touch' : by];
  if (by === 'pad') navigator.getGamepads = () => [gp];
  const down = new Map(), lift = a => { HANDS.put(a, false); down.delete(a); };
  const press = (a, k) => { if (down.has(a)) return; HANDS.put(a, true); down.set(a, k); presses++; log.push(`${f}:${a}${k > 3 ? '*' + k : ''}`); };
  let mx = 0, my = 0, lx = 0, ly = 0, mt = 0, lt = 0, wish = {}, ahead = .55;
  const go = (x, y) => { if (x !== mx || y !== my) log.push(`${f}:(${x.toFixed(1)},${y.toFixed(1)})`); mx = x; my = y; HANDS.move(x, y); };
  const rest = () => { for (const a of [...down.keys()]) lift(a); go(0, 0); HANDS.look(0, 0); lx = ly = 0; }, let_ = () => { for (const [a, k] of down) k > 1 ? down.set(a, k - 1) : lift(a); };
  const LIKE = { swing: 5, jump: 5, attack: 4, point: 3, zip: 3, dive: 2, sail: 2.5, trick: 1, use: 1.5, gadget: 1, heal: .5, scan: .3, hint: .05, photo: .06, map: .05, pause: .05 };
  // some time with random hands
  const fumble = () => {
    let_();
    if (--mt < 0) { mt = range(4, 90); const r = R(), a = range(0, 2 * PI), l = pick([1, 1, 1, .5]); r < .12 ? go(0, 0) : r < .12 + ahead ? go(0, 1) : go(sin(a) * l, cos(a) * l); }
    if (--lt < 0) { lt = range(4, 50); const k = pick([0, 0, 4, 12, 40]); lx = range(-k, k); ly = range(-k, k) * .5; }
    HANDS.look(lx, ly);
    if (R() < .12) press(weigh({ ...LIKE, ...wish }), pick([1, 1, 2, 3, 8, 20, floor(range(20, 90))]));
    if (glassy && R() < .012) { const x = range(0, innerWidth), y = range(0, innerHeight); log.push(`${f}:tap ${x | 0} ${y | 0}`); thumb('touchstart', 5, x, y); thumb('touchend', 5, x, y); }
  };
  // a menu is open: a few things in it, never those that lead out of the game, and back again
  let inMenu = 0, chosen = 0; const told = e => { chosen = f; if (e) log.push(`${f}:menu "${(e.innerText || e.id).trim().slice(0, 24)}"`); return e; }, safe = e => !e.dataset.x && !e.dataset.z && e.id !== 'code' && !e.closest('#pick');
  const menu = () => {
    if (++inMenu === 1) rest();
    if (inMenu > 200) { fail('a menu that does not close', G.mode); G.setMode('play'); return; }
    if (inMenu % 4) { if (by === 'pad') for (const b of gp.buttons) b.pressed = b.value = 0; return; }
    const out = inMenu > 60, photo = G.mode === 'photo', a = document.activeElement;
    if (by === 'pad') { const i = out ? 1 : pick([12, 13, 14, 15, 4, 5, ...!photo && a && safe(a) ? [0] : []]); if (!i) told(a); gp.buttons[i] = { pressed: true, value: 1 }; return; }
    if (glassy) {
      if (out && !photo) return document.querySelector('#bk')?.click();
      const l = [...document.querySelectorAll(photo ? '#pad .ph button:not(.off)' : '[data-f],[data-t]')].filter(e => e.offsetParent && safe(e) && e.contains(document.elementFromPoint(...mid(e)))); // only what lies on top
      if (!photo) return told(pick(l))?.click();
      const e = out ? l.find(e => e.dataset.p === 'leave') : pick(l); if (e) { const [x, y] = mid(e); thumb('touchstart', 6, x, y); thumb('touchend', 6, x, y); }
      return;
    }
    const c = out ? 'Escape' : pick(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', ...photo ? ['KeyF', 'KeyB', 'KeyH', 'Enter'] : [], ...a && a !== document.body && safe(a) ? ['Enter'] : []]); if (c === 'Enter') told(a);
    key(c, true); key(c, false);
  };

  // ---- a small child with a phone (BY=child): fingers everywhere, notices pushed off the picture, the phone turned, another app in front and back again, a mission begun and left alone
  const child = by === 'child', hold = new Map(), acts = new Set(), CARD = '#notes .nt:not(.out),#toast>div'; let hid = false, upright = 0, turning = false, sized = 0, off = 0, wander = 0, tried = null;
  // what a browser makes of a finger: a pointer event and a touch event. The touch stays with what it began on, the pointer goes to what lies there once that is gone; a short tap ends with a click
  const finger = (type, i, x, y) => {
    let o = hold.get(i); const at = () => document.elementFromPoint(x, y) ?? document.body; if (type === 'start') hold.set(i, o = { el: at(), x0: x, y0: y, first: !hold.size }); if (!o) return;
    x ??= o.x; y ??= o.y; o.x = x; o.y = y; o.far ||= hypot(x - o.x0, y - o.y0) > 10; if (type === 'end' || type === 'cancel') hold.delete(i);
    const more = { clientX: x, clientY: y, bubbles: true, cancelable: true }, q = { identifier: 30 + i, clientX: x, clientY: y, target: o.el }, all = [...hold].map(([k, h]) => ({ identifier: 30 + k, clientX: h.x, clientY: h.y, target: h.el }));
    (o.el.isConnected ? o.el : at()).dispatchEvent(new PointerEvent('pointer' + { start: 'down', move: 'move', end: 'up', cancel: 'cancel' }[type], { ...more, pointerId: 50 + i, pointerType: 'touch', isPrimary: o.first }));
    const free = fire(o.el, 'touch' + type, { changedTouches: [q], targetTouches: all.filter(t => t.target === o.el), touches: [...all, ...Object.keys(T).filter(k => +k && T[k]).map(k => ({ identifier: +k }))] }), b = o.el.closest('button,[data-f],[data-t]'); o.free = (o.free ?? true) && free; if (type === 'end' && !o.far && o.free && b?.isConnected && safe(b)) b.click(); };
  function* touchAt(x, y, k) { const i = [0, 1, 2, 3, 4, 5].find(i => !hold.has(i)); if (i === undefined) return; finger('start', i, x, y); while (k-- > 0) yield; finger('end', i); }
  function* wipe(a, b, k, stay = 0) { const i = [0, 1, 2, 3, 4, 5].find(i => !hold.has(i)); if (i === undefined) return; finger('start', i, ...a); while (stay-- > 0) yield; for (let n = 1; n <= k; n++) { finger('move', i, a[0] + (b[0] - a[0]) * n / k, a[1] + (b[1] - a[1]) * n / k); yield; } finger('end', i); }
  const spot = () => [range(2, innerWidth - 2), range(2, innerHeight - 2)], mash = () => { const b = pick(glass()); return b && R() < .8 ? mid(b).map(v => v + range(-14, 14)) : spot(); };
  const GEST = {
    mash: [5, () => { for (let k = range(3, 12); k > 0; k--) acts.add(function* () { for (let w = range(0, 40); w > 0; w--) yield; yield* touchAt(...mash(), range(1, 9)); }()); }],
    slide: [2, () => acts.add(wipe(mash(), mash(), range(3, 20), range(0, 12)))],
    wipe: [1, () => acts.add(wipe(spot(), spot(), range(2, 12)))],
    palm: [1, () => { const [x, y] = spot(); for (let k = 0; k < 4; k++) acts.add(touchAt(min(innerWidth - 2, x + range(0, 90)), min(innerHeight - 2, y + range(0, 90)), range(20, 90))); }],
    card: [4, () => { const e = pick([...document.querySelectorAll(CARD)]); if (!e) return; const [x, y] = mid(e), a = [x + range(-60, 60), y + range(-8, 8)]; acts.add(R() < .3 ? touchAt(...a, range(1, 200)) : wipe(a, R() < .7 ? [a[0] + pick([-1, 1]) * range(20, 200), a[1]] : [a[0], a[1] - range(10, 60)], range(2, 14), pick([0, 0, 0, 30, 150]))); }] };
  // no finger is left, and nothing in the game may think there is one. Half of the time nobody told the page: fingers that left the glass while it was away
  const lift_ = told => { acts.clear(); tried = null; for (const i of [...hold.keys()]) told ? finger('cancel', i) : hold.delete(i); for (const i in T) if (T[i]) { const el = i === 'eye' ? 0 : T[i]; if (el && told) fire(el, 'touchcancel', { changedTouches: [{ identifier: +i, clientX: 0, clientY: 0, target: el }] }); delete T[i]; } down.clear(); mx = my = lx = ly = 0; mt = lt = 0; };
  const other = ms => {
    hid = true; log.push(`${f}:another app${away() ? ', on the way over' : ''}`); lift_(R() < .5); if (trip?.f) trip = null; fire(document, 'visibilitychange'); if (R() < .3) fire(window, 'pagehide', { persisted: true }); C.off = true;
    setTimeout(() => { hid = C.off = false; fire(window, 'pageshow', { persisted: true }); fire(document, 'visibilitychange'); log.push(`${f}:and back`); off = 40; }, ms); };
  const turn = (w, h, ms) => { log.push(`${f}:turned to ${w} x ${h}${away() ? ', on the way over' : ''}`); if (trip?.f) trip = null; turning = true; upright = now() + ms; window.turnPhone(w, h).then(() => { turning = false; sized = now(); }); };
  // every frame, whatever is on. True: nothing else happens in this one
  const kid = () => {
    for (const g of acts) if (g.next().done) acts.delete(g); const over = away(), r = R(), { touch, ui } = G, tall = innerHeight > innerWidth;
    if (free) { if (hold.size || acts.size) lift_(true); return false; }
    if (turning); else if (tall) { if (now() > upright) { off = 40; turn(...pick([[667, 375], [667, 375], [667, 331]])); } else if (R() < .1) acts.add(touchAt(...spot(), 2)); }
    else if (r < (over ? .03 : .0012)) other(range(60, over ? 2500 : 900)); else if (r < (over ? .06 : .0025)) turn(...pick([[375, 667], [375, 667], [375, 553], [667, 331], [667, 375]]), range(200, 2500));
    if (over) return true; const lone = !hold.size && !Object.values(T).some(Boolean) && !down.size && !mx && !my, quiet = !turning && now() - sized > 1000;
    if (quiet) { const c = P.camera.aspect, w = innerWidth / innerHeight, b = view.getBoundingClientRect(); tick('the picture has the wrong shape', abs(c - w) > .01 || abs(b.width - innerWidth) > 1 || abs(b.height - innerHeight) > 1, .5, () => `${c.toFixed(3)}, the window ${w.toFixed(3)}, on the page ${b.width.toFixed(0)} x ${b.height.toFixed(0)}`); }
    tick('goes on although the phone is upright', G.mode === 'play' && tall && quiet, .5);
    if (lone) { const on = Object.keys(I.now).filter(k => I.now[k]); tick('a finger that is not there any more', G.mode === 'play' && (touch.f.size || on.length && !touch.latch || I.mx || I.my || document.querySelector('#pad .pl .hit')), .4, () => `${touch.f.size} fingers, ${on}, stick ${I.mx.toFixed(1)},${I.my.toFixed(1)}, pressed: ${[...document.querySelectorAll('#pad .pl .hit')].map(e => (e.dataset.s ?? '') + ' ' + e.dataset.a)}`); tick('a notice held by nobody', ui.notes.l.some(c => c.held), .4); }
    if (G.mode !== 'play') return tall || turning; if (G.roam && R() < .004) R() < .5 ? G.explore.next = 0 : ui.note({ who: 'Test', text: 'Something has happened somewhere, and it takes two lines to say what it was. ' + f, ms: 5000, ...R() < .4 && { yes: ['Go on', () => { }], no: ['Not now', () => { }] } });
    // hands off for a moment. After that a notice has to go when it is pushed
    if (off > 0) { if (off-- === 40) { rest(); lift_(true); } if (off === 20 && G.roam && !film() && !G.hop) { tried = ui.notes.add({ who: 'Test', text: 'Push me ' + f, ms: 9000 }); } if (off === 14 && tried) { const [x, y] = mid(tried.e); if (tried.e.contains(document.elementFromPoint(x, y))) acts.add(wipe([x, y], [x + 150, y], 5)); else tried = null; }
      if (off === 0 && tried) { if (ui.notes.l.includes(tried)) fail('a notice that cannot be pushed away'); tried = null; } return true; }
    if (R() < .0015) off = 40; if (R() < .035) GEST[weigh(Object.fromEntries(Object.entries(GEST).map(([k, [w]]) => [k, w])))][1]();
    if (wander && f > wander) { wander = 0; const l = ['far', 'ride', 'leave', ...here.gates?.length ? ['tunnel'] : [], 'job', 'map'], k = pick(l); log.push(`${f}:off: ${k}`); if (G.over || G.talk) G.cut();
      if (k === 'far') put(high(wild(), range(0, 80))); else if (k === 'ride') SCENES.ride[1](); else if (k === 'leave') leaving(); else if (k === 'tunnel') tunnel(pick(here.gates)); else if (k === 'job') G.quests.start(pick(G.quests.jobs).id); else { G.ui.tab = 0; G.setMode('pause'); } long = f * C.ms / 1000 + 20; } };
  if (child) for (const [k, v] of [['hidden', () => hid], ['visibilityState', () => hid ? 'hidden' : 'visible']]) Object.defineProperty(document, k, { configurable: true, get: v });

  // ---- places to start from
  const road = () => { const r = pick(G.plan.roads), t = R(); return [r.ax + (r.bx - r.ax) * t, r.az + (r.bz - r.az) * t]; }, wild = () => [range(x0 + 150, x1 - 150), range(z0 + 150, z1 - 150)];
  // where the road is free: in the turned quarters of New Meridian the list of roads knows some that end earlier
  const street = () => { for (let i = 0; ; i++) { const [x, z] = road(), y = col.floor(x, z, base(x, z) + 1.5).y; if (i > 40 || col.clear(x, y, z, 2)) return [x, y + .1, z]; } };
  const put = (p, yaw = range(-PI, PI)) => G.place(p, yaw);
  const high = ([x, z], up = .1) => [x, max(col.floor(x, z, 3e3).y + up, col.water(x, z) + max(up, 5)), z];
  const moving = f => G.rails.items.filter(o => !o.hid && !o.ext && f(o));
  const onto = o => { const [m, , , , y] = o.shape[0]; put([o.x + sin(o.yaw) * m, o.y + y + .1, o.z + cos(o.yaw) * m], o.yaw); S.v.set(o.vx || 0, 0, o.vz || 0); };

  // ---- into the next land and back again. trip: who is on the way there and how; been there: how often each way has led over
  let trip = null; const led = {};
  const drive = (type, o, v) => {
    put([o.x, o.y + .1, o.z], o.yaw); wheel.enter(['car', wheel.park({ type, x: o.x, y: o.y + .02, z: o.z, yaw: o.yaw, tint: 0x8a5a3a })]);
    const w = wheel.v; if (w) { w.vx = sin(o.yaw) * v; w.vz = cos(o.yaw) * v; w.f = v; } };
  // u metres before the mouth of a tunnel, on the right-hand side, looking in
  const before = (g, u) => {
    const q = g.h * .5; if (g.l) return here.ways.pose(g.l, g.s + g.d * u, 1.4, -g.d * q, -g.d, {});
    return { x: g.x + g.tx * u + g.tz * q, y: g.y, z: g.z + g.tz * u - g.tx * q, yaw: Math.atan2(-g.tx, -g.tz) }; };
  // a train of that line on its way in, so many metres before the mouth
  const pull = (g, u) => {
    const t = pick(G.rails.trains.filter(t => t.l === g.l)); t.dir = -g.d; if (t.loop) t.off = abs(t.off) * t.dir;
    t.s = max(t.lo, min(t.hi, g.s + g.d * (u + t.H))); t.v = min(t.vmax, range(8, 40)); t.wait = 0; t.last = null; G.rails.pull(t); return t; };
  const INTO = {
    foot: g => { const o = before(g, range(2, 40)); put([o.x, o.y + .1, o.z], o.yaw); },
    air: g => { const o = before(g, range(30, 120)); put([o.x, o.y + range(2, 6), o.z], o.yaw); S.v.set(sin(o.yaw) * 30, 2, cos(o.yaw) * 30); },
    chased: g => { INTO.foot(g); for (let i = 0; i < 3; i++) G.combat.spawn(pick(foes), S.p.x + range(-2, 2), S.p.z + range(-2, 2), S.p.y + 1, { aware: true, own: true }); },
    car: g => drive(pick(Object.keys(G.traffic.dyn)), before(g, range(20, 140)), range(4, 30)),
    train: g => { const h = wheel.head(pull(g, range(20, 200))); put([h.x, h.y + 1, h.z], h.yaw); wheel.enter(['train', h]); },
    // on the roof of whatever drives in there by itself
    top: g => {
      const { yaw } = before(g, 0), up = (c, y, v) => { put([c.x, c.y + y + .05, c.z], yaw); S.set('ground'); S.v.set(sin(yaw) * v, 0, cos(yaw) * v); };
      if (g.l && g.l.kind !== 'road') { const t = pull(g, range(60, 160)), c = pick(t.cars); return up(c, c.shape[0][4], t.v); }
      if (!g.l) { up({ x: g.x + g.tx * 15, y: g.y, z: g.z }, 9, 0); const c = G.traffic.put('bus', S.p.x, S.p.z, -g.tx, -g.tz, { v: 9, v0: 12 }); G.traffic.cars.push(c); return S.reset(c.x, c.y + (c.H ?? 3) + .3, c.z); }
      const c = G.rails.lanes.find(q => q.l === g.l && q.dir === -g.d)?.cars.find(c => c.turn === undefined); if (!c) return INTO.foot(g);
      c.s = g.s + g.d * range(30, 100); here.ways.pose(g.l, c.s, 1.35, c.off, -g.d, c); up(c, c.shape[0][4], c.v); } };
  const tunnel = (g, how) => {
    const rail = !!g.l && g.l.kind !== 'road'; how ??= pick(rail ? ['train', 'train', 'top', 'foot'] : ['car', 'car', 'car', 'foot', 'air', 'top', 'chased']);
    INTO[how](g); trip = { ...trip, how, rail, g: true, gate: g.to, left: trip?.left ?? pick([0, 1, 1, 2]), still: how === 'top' && R() < .7 ? f + 9000 / C.ms : 0 }; log.push(`${f}:${how} into ${g.way}`); };
  // at the wheel of something that flies or floats, or in a car, on the way out of the land
  const leaving = how => {
    how ??= pick(['car', 'boat', 'boat', 'heli', 'jet', 'airliner'].filter(k => k === 'car' || RIDE.includes(k))); let i = floor(R() * 4), t = R(), x, z;
    if (how === 'boat') { const [a, b, c, d] = pick(sea[here.id]); x = a + (c - a) * t; z = b + (d - b) * t; const l = [x - x0, z - z0, x1 - x, z1 - z]; i = l.indexOf(min(...l)); }
    else { const u = { car: 90, heli: range(150, 500), jet: range(400, 1200), airliner: range(400, 1000) }[how]; x = i & 1 ? x0 + (x1 - x0) * t : i ? x1 - u : x0 + u; z = i & 1 ? i > 1 ? z1 - u : z0 + u : z0 + (z1 - z0) * t; }
    const [dx, dz] = [[-1, 0], [0, -1], [1, 0], [0, 1]][i], yaw = Math.atan2(dx, dz); trip = { ...trip, how, g: false, gate: null, left: trip?.left ?? pick([0, 1, 1, 2]) }; log.push(`${f}:${how} to the ${['west', 'north', 'east', 'south'][i]}`);
    if (how === 'car') { const p = G.border.firm(x, z); return drive(pick(Object.keys(G.traffic.dyn)), { x: p[0], y: p[1], z: p[2], yaw }, 15); }
    const it = pick(moving(o => o.ride === how)); if (!it) return put(street()); put([it.x + 3, it.y + 1, it.z], yaw); wheel.enter([how, it]); const v = wheel.v, sp = { boat: 12, heli: 45, jet: 100, airliner: 85 }[how]; if (!v) return;
    Object.assign(it, { x, z, yaw, y: how === 'boat' ? wheel.sea(x, z) : max(120, min(1250, G.border.ridge(x, z, dx, dz, 1500) + range(60, 300))) }); G.cam.yaw = yaw; v.vx = dx * sp; v.vz = dz * sp; v.f = sp;
    if (how === 'boat') it.level = it.y; else { Object.assign(v, { air: true, t1: 9, cl: 0, thr: .8 }); it.up = true; it.rev = 1; } };
  // what is under way now, to compare it with what arrives
  const what = () => { const v = wheel.v; return v ? `${wheel.kind} ${v.it.type ?? v.it.p ?? v.it.k}` : S.on?.k === 'train' ? 'on a train' : 'on foot'; };
  // hands still for a moment after the arrival: it is the land that was named, they are still in what they came in, and it goes on from there. Then they turn round, or go back to the tunnel
  const landed = () => {
    const t = trip, v = wheel.v, p = v ? v.it : S.p, s = (f - t.f) * C.ms / 1000; if (!t.rest) { t.rest = true; rest(); if (t.who !== 'on a train') go(0, 1); t.p = null; } if (s < .2) return true;
    if (!t.p) { t.p = [p.x, p.z]; t.v = v ? hypot(v.vx, v.vz) || abs(v.f ?? 0) : hypot(S.v.x, S.v.z); } if (s < 1.7) return true;
    const m = hypot(p.x - t.p[0], p.z - t.p[1]), q = what(), more = `${t.who} at ${t.v0.toFixed(0)} m/s from ${t.from}: ${q} at ${t.v.toFixed(0)} m/s, ${m.toFixed(1)} m in 1.5 s`; t.f = t.rest = 0; led[t.how] = (led[t.how] ?? 0) + 1; if (show) want = `${n}_${t.how}_${t.from}_${here.id}_${f}`;
    if (t.to && ![t.to, t.gate /* flung past its mouth: no time to name it */, t.from /* given up: another app came in front */].includes(here.id)) fail('another land than the one that was named', `${t.to}, ${more}`); if (q !== t.who) fail('not in what they came in', more); if (m < min(3, .5 * t.v)) fail('no way on after the border', more);
    if (!t.g && (v ? /heli|jet|liner/.test(wheel.kind) : /air|fly|sail|coat/.test(S.state))) { const h = p.y - G.border.top(p.x, p.z); if (h < 30) fail('close to the ground right after the border', `${h.toFixed(0)} m, ${more}`); }
    if (t.left-- > 0) t.turn = f + range(0, 3000) / C.ms; long = f * C.ms / 1000 + 14; };
  const travel = () => {
    const t = trip; if (t.f) return landed(); const v = wheel.v; t.who = what(); t.v0 = v ? hypot(v.vx, v.vz) || abs(v.f ?? 0) : S.speed; t.to = G.border.next?.to; t.from = here.id; t.open = here.open; t.roam = G.roam; mt = 99; go(0, t.how === 'top' ? 0 : 1); if (!v) { lt = 99; lx = ly = 0; }
    if (t.turn && f > t.turn) { t.turn = 0; if (t.how !== 'top' && R() < .6 || !here.gates?.length && t.g) { G.border.turn(); log.push(`${f}:turned round`); } else if (t.g) {
        const rail = g => !!g.l && g.l.kind !== 'road', l = here.gates.filter(g => rail(g) === t.rail), g = l.find(g => g.to === t.back) ?? pick(l.length ? l : here.gates); tunnel(g, rail(g) === t.rail ? t.how : undefined); }
      else leaving(RIDE.includes(t.how) || t.how === 'car' ? t.how : 'car'); }
    return f < t.still; };
  // how often, or a function that says so, and what it does
  const SCENES = {
    street: [4, () => put(street())],
    roof: [3, () => { const [x, z] = road(); put(high([x + range(-40, 40), z + range(-40, 40)])); }],
    air: [2, () => put(high(wild(), range(20, 300)))],
    wild: [4, () => put(high(wild()))],
    // on a road, a railway or a bridge out in the country, rather often in a tunnel
    way: [3, () => {
      const w = here.ways; if (!w) return put(street());
      const l = pick(w.list), i = pick([...Array(l.n).keys()].filter(i => l.p[i * 4 + 3]).concat(floor(R() * l.n))), q = w.pos(l, l.L[i], range(-2, 2), {}); put([q.x, q.y + .1, q.z]); }],
    // over the border, or against the wall that is there during a job
    edge: [2, () => {
      const side = pick([0, 1, 2, 3]), t = R(), x = side < 2 ? (side ? x1 - 25 : x0 + 25) : x0 + (x1 - x0) * t, z = side < 2 ? z0 + (z1 - z0) * t : side === 2 ? z0 + 25 : z1 - 25;
      ahead = .95; put(high([x, z], pick([.1, 60])), [-PI / 2, PI / 2, PI, 0][side]); }],
    // into another land and back: through a tunnel, or in what flies and floats
    tunnel: [() => here.gates?.length ? 4 : 0, () => {
      wish = { use: .1, trick: .1 /* the same button of a gamepad */, map: 0, hint: 0 }; long = 16; if (R() < .25) wish.pause = wish.photo = wish.map = .6; const r = R();
      if (G.roam && r < .3) { const m = pick(G.explore.list); G.explore.goal(m.id, 'way'); log.push('way: ' + m.id); }
      if (!G.roam && r < .2 && G.quests.jobs.length) { const j = pick(G.quests.jobs); put(street()); G.quests.start(j.id); if (G.over || G.talk) G.cut(); log.push('job ' + j.id); }
      tunnel(pick(here.gates)); }],
    over: [3, () => { wish = { use: .1, trick: .1, map: 0, hint: 0 }; long = 18; leaving(); }],
    top: [1, () => { const [x, z] = wild(); ahead = .7; put([x, top - 20, z]); G.cam.pitch = .5; }],
    // at the wheel of anything
    ride: [6, () => {
      const k = pick(RIDE), road = ['car', 'bus', 'taxi'].includes(k); wish = { use: .15, map: 0, photo: .02, hint: 0 }; ahead = .75; put(street());
      const it = road ? G.traffic.put(k === 'car' ? 'sedan' : k, S.p.x, S.p.z, 0, 1, { v: 0, v0: .01 }) : pick(moving(o => o.ride === k)); if (!it) return;
      if (it.t) { it.t.wait = 9; it.t.v = 0; }
      put([it.x + cos(it.yaw) * 3, it.y + .1, it.z - sin(it.yaw) * 3], it.yaw); wheel.enter([road ? 'car' : k, it]); const v = wheel.v; if (!v) return; log.push('in: ' + wheel.kind);
      if (/heli|jet/.test(k) && R() < .6) { it.y = max(base(it.x, it.z), 0) + range(60, 400); it.rev = 1; v.air = it.up = true; v.vx = sin(it.yaw) * 60; v.vz = cos(it.yaw) * 60; } }],
    // beside something that can be driven, where the map puts people
    parked: [() => G.rides ? 4 : 0, () => { const r = pick(G.rides.list()), p = r && G.rides.there(r); wish = { use: 5, map: 0, hint: 0 }; ahead = .75; if (!p) return put(street()); put(p, p[3]); log.push(`beside: ${r.kind} ${r.id}`); }],
    carried: [2, () => { const o = pick(moving(o => hypot(o.vx || 0, o.vz || 0) > 1 && o.shape)); o ? onto(o) : put(street()); }],
    fight: [4, () => {
      put(street()); wish = { attack: 12, gadget: 3, zip: 5, heal: 1 }; const k = 1 + floor(R() * 5);
      for (let i = 0; i < k; i++) { const a = R() * 6.28, d = range(3, 22); G.combat.spawn(pick(foes), S.p.x + sin(a) * d, S.p.z + cos(a) * d, S.p.y + 3, { aware: R() < .8, own: R() < .5 }); } }],
    lift: [2, () => {
      put(street()); wish = { point: 12, attack: 6 }; const o = pick(G.traffic.cars.filter(c => hypot(c.x - S.p.x, c.z - S.p.z) < 200));
      if (o) put([o.x + cos(o.yaw) * (o.W + 1.2), o.y + .1, o.z - sin(o.yaw) * (o.W + 1.2)], o.yaw - PI / 2); }],
    job: [() => G.quests.jobs.length && !G.roam ? 4 : 0, () => { const j = pick(G.quests.jobs); put(street()); G.quests.start(j.id); wish = { use: 8, attack: 6 }; long = 45; skip = pick([0, 4, 7]); log.push('job ' + j.id); }],
    trouble: [() => G.roam ? 0 : 3, () => {
      put(street()); W.trouble(pick(['roof', 'street', 'car', 'ledge', 'blaze'])); wish = { attack: 8, use: 5 }; long = 20; const c = W.crime; if (c && Number.isFinite(c.x)) put(high([c.x + 4, c.z + 4])); }],
    // a mission is begun, and then comes something else altogether
    wander: [() => child && G.quests.jobs.length && !G.roam ? 9 : 0, () => { const j = pick(G.quests.jobs); put(street()); G.quests.start(j.id); wish = { use: 6 }; long = 45; skip = pick([0, 0, 5]); wander = range(60, 700); log.push('job ' + j.id); }],
    race: [() => W.trials.length && !G.roam ? 2 : 0, () => { const t = pick(W.trials); put(street()); W.race(t, 1); long = 20; ahead = .8; log.push('race ' + t.id); }],
    // a thing to do, or a hidden place
    doing: [() => G.doings?.list.length ? 4 : 0, () => { const l = [...G.doings.list, ...G.doings.secrets], o = pick(l); put([o.x, o.y + .1, o.z]); wish = { use: 12, trick: 4 }; long = 20; log.push('at ' + o.id); }],
    // Explore takes them somewhere, or puts a marker on it
    guide: [() => G.roam ? 5 : 0, () => { const m = pick(G.explore.list), h = pick(['go', 'go', 'way']); put(street()); G.explore.goal(m.id, h); wish = { use: 5 }; long = 16; log.push(`${h}: ${m.id}`); }],
  };

  // ---- watching. The first is for every frame, the rest now and then
  let box = null, still = 0, free = 0, an = null, buf, mute = 0;
  const grow = () => { const p = S.p; box ??= [p.x, p.x, p.y, p.y, p.z, p.z]; box = [min(box[0], p.x), max(box[1], p.x), min(box[2], p.y), max(box[3], p.y), min(box[4], p.z), max(box[5], p.z)]; };
  const size = () => box ? max(box[1] - box[0], box[3] - box[2], box[5] - box[4]) : 9, calm = () => { box = null; still = 0; };
  // the house or wall somebody is in, more than 40 cm deep
  const inside = (o, y) => {
    let k = ''; const c = P.camera.position;
    col.near(o.x, o.z, .1, i => {
      const d = col.dist(i, o.x, o.z), t = min(col.top(i, o.x, o.z), col.Y[i * 3 + 2]);
      if (d < -.4 && col.Y[i * 3] < y - .1 && t > y + .5) k = `${-d.toFixed(1)} m deep, it stands from ${col.Y[i * 3].toFixed(1)} to ${t.toFixed(1)}, camera ${c.distanceTo(S.p).toFixed(1)} m away at ${c.toArray().map(v => v.toFixed(1))}`; });
    return k; };
  // the very step that took the hero more than a metre into a block, or whatever else set them there between two steps
  const HS = Object.getPrototypeOf(S), step = HS.step; let deep = false, was = '', entry = '';
  const enter = (S, who) => {
    let d = 0; const p = S.p, c = S.col; c.near(p.x, p.z, .1, i => { if (c.Y[i * 3] < p.y - .1 && min(c.top(i, p.x, p.z), c.Y[i * 3 + 2]) > p.y + .5) d = max(d, -c.dist(i, p.x, p.z)); });
    const is = `${S.state} ${p.toArray().map(v => v.toFixed(2))} at ${S.v.toArray().map(v => v.toFixed(0))}`; if (d > 1 && !deep) { entry = `${who}: ${was} -> ${is}, ${d.toFixed(1)} m deep${S.point ? ', pulled to ' + S.point.at.toArray().map(v => v.toFixed(1)) : ''}${G.loads.held ? ', carrying' : ''}`; if (watchful && S.state !== 'launch') fail('deep in a wall', entry); } deep = d > 1; was = is; };
  HS.step = function (i, dt) { const on = S === this && !G.doings?.on && !wheel.on; if (on) enter(this, 'something else'); step.call(this, i, dt); if (on) enter(this, 'the step'); };
  // everything that has a place, what is saved, and the sound
  const numbers = () => {
    const l = { cars: G.traffic.cars, rails: G.rails.items, people: G.walkers.w.map(w => w.p), foes: G.combat.foes, loads: G.loads.list.map(l => ({ p: l.p, v: l.v })) }, w = odd(G.save.d);
    for (const k in l) for (const o of l[k]) if (o && (!ok(o.x ?? 0, o.y ?? 0, o.z ?? 0, o.yaw ?? 0) || o.p?.isVector3 && !ok(...o.p.toArray()))) { fail('a number that is none', `${k}: ${o.k ?? o.type ?? o.kind ?? ''}`); break; }
    if (w) fail('a number that is none', 'saved: ' + w); if (!ok(G.sky.tod, G.combat.hp, G.pow?.g ?? 0)) fail('a number that is none', 'time, health or power');
    const { ctx, main } = G.audio; if (!an && ctx && main) { an = ctx.createAnalyser(); an.fftSize = 2048; main.connect(an); buf = new Float32Array(2048); }
    if (!an || ctx.state !== 'running') return;
    an.getFloatTimeDomainData(buf); let m = 0; for (const x of buf) m = x === x ? max(m, abs(x)) : NaN;
    if (m !== m) fail('sound: a number that is none'); if (m > 4) fail('sound: far too loud', m.toFixed(1)); mute = m > 1e-5 ? 0 : mute + 1; if (mute > 60) { fail('silence'); mute = 0; } };
  const watch = () => {
    const p = S.p, c = P.camera.position, v = wheel.v?.it, q = v ?? { x: p.x, y: S.feet, z: p.z }, busy = G.doings?.on, m = here.open ? 330 : 60, out = () => { over = true; };
    if (!ok(p.x, p.y, p.z, S.v.x, S.v.y, S.v.z, S.f.x, S.f.y, S.f.z, c.x, c.y, c.z, G.cam.yaw, G.cam.pitch, q.x, q.y, q.z, v?.yaw ?? 0)) {
      fail('a number that is none', `p ${p.toArray()} v ${S.v.toArray()} f ${S.f.toArray()} camera ${c.toArray()}`); S.reset(0, 200, 0); put(street()); return out(); }
    if (trace && f % (15 * 1000 / 60 / C.ms | 0) === 1) console.log(`TRACE ${(f * C.ms / 1000).toFixed(2)} ${S.state} ${p.toArray().map(v => v.toFixed(1))} ${S.speed.toFixed(0)} m/s ${v ? `${wheel.kind} at ${[q.x, q.y, q.z, v.yaw].map(v => v.toFixed(1))}` : ''} ${inside(p, p.y)} ${log.at(-1) ?? ''}`);
    been[S.state] = (been[S.state] ?? 0) + 1; far = max(far, hypot(p.x - from_.x, p.z - from_.z)); if (G.mode !== 'play') return;
    if (tick('under the ground', base(q.x, q.z) - q.y > 1.3 && !bore(q) && !v?.sea && !G.hop && !busy, .6, () => `${(base(q.x, q.z) - q.y).toFixed(1)} m`)) return out();
    if (tick('off the map', q.x < x0 - m || q.x > x1 + m || q.z < z0 - m || q.z > z1 + m || q.y > max(top, base(q.x, q.z) + 500) + 150 || q.y < -90, .5)) return out();
    tick('the camera is under the ground', base(c.x, c.z) - c.y > .5 && !bore(c), .8, () => `${(base(c.x, c.z) - c.y).toFixed(1)} m${film() ? ', film' : ''}`);
    if (f % 6 === 0) for (const [what, o, y] of [['the hero is in a wall', p, p.y], ['the camera is in a house', c, c.y]]) { const on = !film() && !busy && inside(o, y); for (let k = 0; k < 6; k++) tick(what, on, 1.2, () => on + (o === p ? '\n         got there by ' + entry : '')); }
    tick('nobody to be seen', !v && !busy && !film() && G.view.m.meshes?.every(m => !m.visible), 6); tick('locked for ever', (S.locked || G.hop) && !film(), 15);
    tick('a film that never ends', film(), 100); tick('dark for ever', G.ui.fd.classList.contains('on') && !film(), 12);
    if (f % 30 === 0) numbers();
    // nobody gets anywhere: then all buttons are let go and every way is tried, with jumps
    if (free) {
      const k = --free >> 4, a = k * PI / 4; go(sin(a), cos(a)); if (free % 16 === 8) press('jump', 3); let_(); grow();
      if (size() > 1.1) free = 0; else if (!free) { fail('stuck', `${size().toFixed(2)} m in ${still.toFixed(0)} s`); return out(); }
      if (!free) calm(); return 'busy'; }
    if (v || busy || film() || S.locked || G.hop) return calm();
    grow(); still += C.ms / 1000; if (size() > 1.2) calm(); else if (still > 6) { rest(); free = 128; }
  };
  // the picture: a few points of what was just drawn
  const draw = P.render, gl = P.r.getContext(), px = new Uint8Array(4); let drawn = 0, dull = 0;
  P.render = function (...a) {
    if (!C.last && !away()) return;
    const k = P.frame; draw.apply(this, a); if (P.frame === k) return; /* left out: with PICS=10 (browser.mjs) not every picture is drawn */
    if (want) { pics.push([want, view.toDataURL('image/jpeg', .85)]); want = 0; } if (++drawn % 8) return;
    const was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, lo = [255, 255, 255], hi = [0, 0, 0]; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    for (let y = .1; y < 1; y += .2) for (let x = .08; x < 1; x += .14) { gl.readPixels(x * w | 0, y * h | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], px[k]); hi[k] = max(hi[k], px[k]); } }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, was); if (P.hid || away()) return;
    dull = max(...hi.map((v, k) => v - lo[k])) < 3 ? dull + 1 : 0; if (dull > 2) { fail(max(...hi) < 6 ? 'a black picture' : 'a picture of one colour', hi.join()); dull = 0; }
  };

  // ---- one scene after the other
  const tidy = () => { rest(); trip = null; if (G.mode !== 'play') G.setMode('play'); if (G.over || G.talk) G.cut(); G.quests.stop(); G.combat.clear(); G.loads.clear(); W.crime = null; W.next = 1e9; };
  const begin = () => {
    s = Math.imul(seed * 7919 + n, 2654435761) | 0; f = 0; log.length = 0; said.clear(); for (const k in run) run[k] = 0;
    wish = {}; ahead = .55; long = 12; wander = skip = free = inMenu = mt = lt = 0; chosen = -99; calm(); over = false; C.ms = pick([1000 / 60, 1000 / 30]); W.next = 1e9; const j = G.quests.jobs[0]; if (j) (G.save.d.done ??= {})[j.id] = 1;
    scene = weigh(Object.fromEntries(Object.entries(SCENES).filter(([k]) => !kinds || kinds.includes(k)).map(([k, [w]]) => [k, w.call ? w() : w]))) ?? 'street';
    how[scene] = (how[scene] ?? 0) + 1; SCENES[scene][1](); from_.copy(S.p); if (child && innerHeight > innerWidth) G.setMode('pause'); };
  const next = () => { if (n >= to) { C.each = null; done(); } else begin(); };
  // whoever ended up in another land goes home the way the menu does it
  let leave = 0, gone = 0, back = false;
  const end = () => { time += f * C.ms / 1000; tidy(); n++; if (here.id === home) return next(); back = true; G.cross(home); };
  C.each = () => {
    try {
      if (away()) { gone ||= now(); if (now() - gone > 120000) { fail('no end to the way into another land', G.mode); C.each = null; done(); } if (child) kid(); return; }
      if (gone) { gone = 0; take(); if (back) { back = false; tidy(); return next(); } crossed++; log.push(`${f}:now in ${here.id}`); calm(); free = 0; from_.copy(S.p); long = f * C.ms / 1000 + 10; if ((f - chosen) * C.ms < 3000 || !trip?.from || trip.roam !== G.roam) trip = null; /* that was the menu: a journey by the map ends in the dark for a second, and so does the change between Story and Explore. Or one that the scene before had begun */ if (trip) { trip.f = f; trip.back = trip.from; if (!trip.open) fail('into another land during a job'); } }
      f++; const m = watch();
      // out of a vehicle anybody gets, at any time, and away from every thing to do
      if (leave) {
        const on = wheel.on ? 'the ' + wheel.kind : G.doings?.on && G.doings.cur.o.id; let_();
        if (!on || --leave === 0) { if (on) fail('no way out of ' + on, glassy ? `fingers on ${[...G.touch.f.values()].map(o => o.a ?? (o.stick ? 'the stick' : 'the picture'))}` : ''); leave = 0; end(); } else if (leave % 12 === 6) press(leave % 24 > 12 || wheel.on ? 'use' : 'zip', 2);
        return; }
      if (over || f * C.ms / 1000 > long && !free) { if (over || !wheel.on && !G.doings?.on || G.mode !== 'play') return end(); rest(); if (child) lift_(true); /* a palm left on the button would hold it down */ leave = 200; return; }
      if (child && kid()) return; if (m === 'busy' || trip && G.mode === 'play' && travel()) return;
      if (!['play', 'pause', 'photo'].includes(G.mode)) { fail('left the game', G.mode); G.setMode('play'); }
      if (G.mode !== 'play') return menu();
      inMenu = 0; fumble(); if (skip && f % floor(skip * 1000 / C.ms) === 0) { log.push(`${f}:NEXTSTEP`); G.ui.cheat('NEXTSTEP'); }
    } catch (e) { fail('the test itself: ' + e.message, e.stack.slice(0, 300)); C.each = null; done(); }
  };
  const oops = e => fail('an error', e.message + ' ' + (e.error?.stack ?? '').split('\n').slice(1, 5).map(l => l.trim()).join(' ')); addEventListener('error', oops);
  addEventListener('pagehide', () => { sessionStorage.monkey = `ONLY=${n} (${scene}) ${log.slice(-16).join(' ')}`; });
  C.n = 5; await new Promise(r => { done = r; begin(); }); C.n = 1; P.render = draw; HS.step = step; removeEventListener('error', oops);
  return { bad, pics, presses, time, been, how, far, crossed, led };
};

// one hero in one city, in a page of their own
let wrong = 0; const add = (a, b) => { for (const k in b) a[k] = (a[k] ?? 0) + b[k]; };
const one = async ({ hero, land, by, roam }) => {
  const t0 = Date.now(), touch = by === 'touch' || by === 'child', err = new Map(), only = E.ONLY?.split('-'), last = only ? +only.at(-1) + 1 : SCENES, seed = SEED * 100 + HEROES.indexOf(hero) * 10 + LANDS.indexOf(land);
  const cx = await b.newContext(touch ? { viewport: { width: 667, height: 375 }, hasTouch: true, ...(kind !== 'firefox' && { isMobile: true }) } : { viewport: { width: 640, height: 360 } }), p = await cx.newPage();
  let scene = 'loading'; const oops = t => { err.set(t, err.get(t) ?? scene); };
  p.on('pageerror', e => oops(e.stack?.slice(0, 700) || e.message)); p.on('console', m => { if (/^TRACE/.test(m.text())) return console.log(m.text().slice(6)); if (loud(m) && !/404/.test(m.text())) oops(m.text().slice(0, 400)); }); p.on('crash', () => oops('the page has crashed'));
  await p.addInitScript(clock); await p.exposeFunction('turnPhone', (width, height) => p.setViewportSize({ width, height })); await p.goto(`http://127.0.0.1:${port}/?test=1&ui${land === 'meridian' ? '' : '&land=' + land}${hero === 'halyard' ? '' : '&hero=' + hero}${touch ? '&touch' : ''}`);
  await p.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  if (roam) await p.evaluate(() => { const G = window.__game; G.set.play = 'explore'; return G.begin(false); });
  const r = { bad: [], pics: [], been: {}, how: {}, led: {}, sum: { presses: 0, time: 0, crossed: 0 }, far: 0 };
  // a handful of scenes at a time, so an error in the console can be told where it came from
  for (let i = only ? +only[0] : 0; i < last; i += 6) {
    const to = Math.min(last, i + 6); scene = `scenes ${i} to ${to - 1}`; let q, w;
    try { q = await Promise.race([p.evaluate(play, { by, seed, from: i, to, kinds: E.KIND?.split(','), foes, home: land, trace: E.TRACE, watchful: E.DEEP, show: E.SHOW, sea: SEA }), new Promise((_, no) => { w = setTimeout(() => no(Error('no answer for seven minutes')), 420000); })]); }
    catch (e) { oops(e.message.slice(0, 600) + ' ' + await p.evaluate(() => sessionStorage.monkey ?? '').catch(() => '')); break; } finally { clearTimeout(w); }
    r.bad.push(...q.bad); r.pics.push(...q.pics); r.far = Math.max(r.far, q.far); add(r.been, q.been); add(r.how, q.how); add(r.led, q.led); add(r.sum, { presses: q.presses, time: q.time, crossed: q.crossed });
  }
  for (const [n, d] of r.pics) fs.writeFileSync(`shots/mk_${hero.slice(0, 3)}_${land.slice(0, 3)}_${n}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
  await cx.close(); const all = Object.values(r.been).reduce((a, v) => a + v, 0), sick = r.bad.length + err.size, { presses, time, crossed } = r.sum; wrong += sick;
  const share = Object.entries(r.been).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / all * 100).toFixed(0)}%`).join(' '), kinds = Object.entries(r.how).map(([k, v]) => `${v} ${k}`).join(', ');
  console.log(`${sick ? 'BAD ' : 'ok  '} ${hero} in ${land}, ${by}, ${roam ? 'explore' : 'story'}: ${kinds}; ${(time / 60).toFixed(1)} min, ${presses} presses, up to ${r.far.toFixed(0)} m, ${crossed} times into another land${Object.keys(r.led).length ? ` (${Object.entries(r.led).map(([k, v]) => `${v} ${k}`).join(', ')})` : ''}; ${share} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  for (const [t, s] of err) console.log(`     error in ${s}: ${t}`);
  for (const q of r.bad) console.log(`     ONLY=${q.n} (${q.scene}) after ${q.t} s: ${q.what} ${q.more}\n         ${q.at}\n         ${q.log}`);
};
fs.mkdirSync('shots', { recursive: true });
const srv = await serve(port, '--dev'), b = await open({ free: true, sound: true });
await Promise.all(Array.from({ length: +(E.LANES || (kind === 'firefox' ? 1 : 2)) }, async () => { for (let q; (q = pairs.shift());) await one(q).catch(e => { wrong++; console.log(`BAD  ${q.hero} in ${q.land}: ${e.message.slice(0, 400)}`); }); }));
await b.close(); srv.kill(); console.log(wrong ? `${wrong} problems` : 'no problems'); process.exit(wrong ? 1 : 0);
