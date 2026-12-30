// The map page of the menu: the chart of the whole city with everything on it. Whatever can be driven is picked here, marked or travelled to: by mouse, finger, keyboard and gamepad.
import { svg } from './map.js'; import { AROUND } from '../game/around.js'; import { here } from '../world/here.js'; import { clamp } from '../core/util.js';
const { hypot, min, max, exp, abs, round } = Math;
// scales in pixels per metre: the largest one, the one from which on cars at the kerb are shown everywhere, and the one below which there is more than one land on the screen and no vehicles
const NEAR = 3.2, CARS = 1.5;
// one of each kind, in words
export const ONE = {
  car: 'car', bus: 'bus', tuk: 'rickshaw', metro: 'metro', rail: 'train', boat: 'speedboat', sail: 'sailing boat', ship: 'ship',
  longboat: 'longboat', matboat: 'covered boat', dragonboat: 'dragon boat', heli: 'helicopter', jet: 'jet', airliner: 'airliner', cabin: 'cable car' };
const some = (n, k) => `${n} ${n < 2 ? ONE[k] : k === 'bus' ? 'buses' : ONE[k] + 's'}`;
// what else the legend explains, as far as it is on the map
const ELSE = {
  story: 'Story', job: 'Side job', mast: 'Signal mast', trial: 'Race', crime: 'Trouble', token: '', photo: 'View',
  mile: 'To discover', do: 'To do', secret: 'Hidden', city: 'City', goal: 'Goal', way: 'Your marker' };
const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
const metres = d => d < 15 ? 'Right here' : d < 950 ? `${round(d / 10) * 10} m away` : `${(d / 1000).toFixed(1)} km away`;
const put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export class BigMap {
  // page: the empty page of the menu it lives on
  constructor(ui, page) {
    this.ui = ui; this.G = ui.G; this.map = ui.map; this.page = page; this.off = new AbortController();
    const b = c => `<button class="${c}"><kbd></kbd><span></span></button>`, q = s => page.querySelector(s);
    page.innerHTML = `<canvas></canvas><div id="bmi" class="sh"><h2 class="hd"></h2><p></p><p class="far"></p><p class="no"></p><div>${b('go')}${b('mrk')}</div></div>
      <button id="bml">On the map</button><div id="bmk" class="sh"></div>`;
    this.c = q('canvas'); this.box = q('#bmi'); this.leg = q('#bmk'); [this.h, this.what, this.far, this.no] = this.box.children; this.b = [q('.go'), q('.mrk')];
    // sel: what is picked. held: by a click, so the mouse may move on. aim: the middle of the picture points, for keys and gamepad
    this.sel = null; this.held = this.aim = false; this.said = 0;
    // keys: arrow keys that are down. fly: where the picture glides to. cars: those at the kerb, close up
    this.keys = new Set(); this.fly = null; this.cars = []; this.busy = this.t = this.turn = 0;
    this.b.forEach((b, i) => { b.onclick = () => { b.blur(); this.act(i); }; });
    q('#bml').onclick = () => { this.blip(); page.classList.toggle('leg'); };
    this.mouse(); ui.wm.mount(this);
  }
  get w() { return innerWidth; } get tall() { return this.c.clientHeight; }
  blip() { this.G.audio.play('tick', { ui: 1 }); }
  // the page comes up: the newest list of everything, and the hero in the middle if he or she has moved on
  open() {
    const { G, ui, map: { view: v } } = this, p = G.S.p;
    this.held = this.aim = false; this.sel = this.fly = null; this.keys.clear(); this.said = 0; this.page.classList.remove('leg');
    if (!ui.seen || !this.at || hypot(this.at[0] - p.x, this.at[1] - p.z) > 40) { v.x = p.x; v.z = p.z; this.at = [p.x, p.z]; ui.seen = true; }
    G.world.build(); this.legend(); this.card();
  }
  // ---- mouse: drag to move, the wheel zooms, resting on something tells what it is
  mouse() {
    const { c, G, ui, map: { view: v } } = this, o = { signal: this.off.signal }, at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let d = null;
    c.addEventListener('mousedown', e => { d = [...at(e), 0]; });
    addEventListener('mousemove', e => {
      if (ui.m !== 'pause' || ui.tab || G.input.mode === 'touch') return;
      const [x, y] = at(e); if (this.aim && (e.movementX || e.movementY)) { this.aim = false; this.sel = null; this.card(); }
      if (e.target === c && this.inside) { document.activeElement.blur(); this.page.classList.remove('leg'); }
      if (d) { v.x -= (x - d[0]) / v.k; v.z -= (y - d[1]) / v.k; d = [x, y, d[2] + abs(x - d[0]) + abs(y - d[1])]; } else if (e.target === c && !this.held) this.pick(x, y);
    }, o);
    addEventListener('mouseup', e => { if (d && d[2] < 6 && e.target === c) this.click(...at(e)); d = null; }, o);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(-e.deltaY * .0016, ...at(e)); }, { passive: false });
    addEventListener('keyup', e => this.keys.delete(e.code), o); addEventListener('blur', () => this.keys.clear(), o);
  }
  // larger or smaller, while the place at (px, py) stays where it is
  zoom(d, px = this.w / 2, py = this.tall / 2) {
    const { map: m, w, tall: h } = this, v = m.view, [x, z] = m.toWorld(px, py, w, h); v.k = clamp(v.k * exp(d), m.lim[4], NEAR);
    const [a, b] = m.toWorld(px, py, w, h); v.x += x - a; v.z += z - b;
  }
  // the nearest sign within r pixels: what is drawn is what can be picked. The middle keeps hold of what it points at when something else passes by
  pick(px, py, r = 20) {
    const id = this.aim && this.sel?.id; let b = null, bd = r;
    for (const [p, x, y] of this.map.shown ?? []) { const d = hypot(x - px, y - py) - (p.id === id ? 12 : 0); if (d < bd) { bd = d; b = p; } }
    if (b?.id !== this.sel?.id) { this.sel = b; this.held = false; this.said = 0; this.card(); }
  }
  // a click: a vehicle opens its card, and a second click goes there. The rest happens at once: a mast is travelled to, a place gets the marker
  click(px, py) {
    const was = this.held && this.sel?.id; this.aim = false; this.pick(px, py); const s = this.sel; if (!s) return this.mark(null, px, py);
    if ((s.ride || 'jump' in s) && was !== s.id) { this.held = true; this.blip(); this.card(); } else this.act(0);
  }
  // a finger cannot hover: the first tap shows what is there, a second one (or the button) goes for it. A tap on nothing in particular sets the marker
  tap(px, py) {
    const was = this.sel?.id; this.aim = this.held = false; this.page.classList.remove('leg'); this.pick(px, py, 30); const s = this.sel;
    if (!s) this.mark(null, px, py); else if (s.all || s.id === was) this.act(0); else { this.blip(); this.card(); }
  }
  // ---- what can be done with it. The first one also by a second tap, Enter or A, the second one by F or X
  acts(s) {
    const { G } = this, mine = s.icon === 'way' || s.ride && G.way?.ride === s, mark = [mine ? 'Remove marker' : 'Set marker', () => this.mark(mine ? null : s)];
    if (s.all) return [['Look closer', () => this.closer(s)]];
    const go = s.fast ? () => G.world.travel(s.fast) : s.ride ? () => G.rides.go(s) : s.jump; return go ? [[s.fast ? 'Travel here' : 'Go there', () => this.leave(go)], mark] : [mark];
  }
  act(i) { const l = this.sel ? this.acts(this.sel) : []; l[min(i, l.length - 1)]?.[1](); }
  // away from here, unless a mission is on: then the card says so
  leave(go) { const { G } = this, q = G.quests.cur; if (!q || q.def.free) return go(); G.audio.play('back', { ui: 1 }); this.said = 4; this.card(); }
  // the marker: on what is picked, at the place under the pointer, or away with it
  mark(s, px, py) {
    const { G } = this, off = !s && px === undefined, stay = s?.ride || off && this.sel?.ride;
    if (off) G.way = null; else if (s?.ride) G.rides.mark(s);
    else { const [x, z] = s ? [s.x, s.z] : this.map.toWorld(px, py, this.w, this.tall); G.way = { x, z, y: s ? s.y : G.col.floor(x, z, 600).y }; }
    G.audio.play(off ? 'back' : 'ok', { ui: 1 }); if (!stay) { this.sel = null; this.held = false; } G.world.build(); /* show it at once */ this.card();
  }
  // nearer to a handful of them, until each has a sign of its own. When that is as near as it gets: one after the other
  closer({ all }) {
    const { map: { view: v } } = this, X = all.map(p => p.x), Z = all.map(p => p.z), [a, b, c, d] = [min(...X), max(...X), min(...Z), max(...Z)]; this.blip();
    if (v.k > NEAR * .97) { this.sel = all[this.turn++ % all.length]; this.held = true; return this.card(); }
    const k = min(this.w * .5 / max(b - a, 20), this.tall * .5 / max(d - c, 20)); this.fly = { x: (a + b) / 2, z: (c + d) / 2, k: clamp(k, min(NEAR, v.k * 1.8), NEAR) };
    this.sel = null; this.held = false; this.card();
  }
  // ---- keys. True: it was meant for the map
  key(e) {
    const c = e.code, plus = e.key === '+' || e.key === '=' || c === 'PageUp', minus = e.key === '-' || c === 'PageDown', leg = this.inside;
    if (this.ui.wm.key(e)) return true; /* 1 to 5 and 0: the cities and the world */
    if (KEYS[c]) { if (leg) this.ui.nav(...KEYS[c]); else { this.keys.add(c); this.point(); } } else if (plus || minus) this.zoom(plus ? .3 : -.3);
    else if (e.repeat) return false; else if (c === 'KeyL') this.look(!leg); else if (leg && (c === 'Escape' || c === 'Backspace')) this.look(false);
    else if (c === 'KeyF') { if (this.sel) this.act(1); else this.go(); } else return false;
    e.preventDefault(); return true;
  }
  // Enter or A: for what is picked, or a marker in the middle
  go() { if (this.inside) return this.ui.press(document.activeElement); if (this.sel) return this.act(0); this.point(); this.mark(null, this.w / 2, this.tall / 2); }
  // from now on the middle of the picture points
  point() { this.busy = .15; if (this.aim) return; this.aim = true; this.held = false; this.card(); }
  // gamepad: the left stick moves, the right one zooms, X marks, Y goes into the legend and back. True: the legend wants the stick
  pad(dt, g, X, Y) {
    if (Y) this.look(!this.inside); if (this.inside) return true;
    this.ui.wm.pad(g); const { map: { view: v } } = this, [a, b, , z] = g.axes, s = 620 * dt / v.k;
    if (hypot(a, b) > .18) { v.x += a * s; v.z += b * s; this.point(); } if (abs(z) > .2) { this.zoom(-z * dt * 2); this.point(); }
    if (X) { if (this.sel) this.act(1); else this.go(); } return false;
  }
  // ---- the legend: what the signs mean. The kinds of vehicles can be switched off and on, each or all of them
  legend() {
    const { G, leg } = this, off = G.rides.off, has = new Set(G.rides.list().map(r => r.kind)).add('car');
    const more = new Set(G.world.all.filter(p => !p.ride).map(p => p.icon)).add('way');
    this.kinds = Object.keys(G.rides.KINDS).filter(k => has.has(k)); const all = this.kinds.every(k => off[k]);
    leg.innerHTML = `<div><h3 class="hd">To drive</h3><button data-f data-kind="all">${all ? 'All on' : 'All off'}</button>
      ${this.kinds.map(k => `<button data-f data-kind="${k}" aria-pressed="${!off[k]}">${svg(k)}${G.rides.KINDS[k]}</button>`).join('')}</div>
      <div><h3 class="hd">And more</h3>${Object.keys(ELSE).filter(k => more.has(k)).map(k => `<p>${svg(k)}${ELSE[k] || AROUND[here.id].find.name}</p>`).join('')}</div>`;
  }
  // one kind, or all, off or on again
  flip(k) {
    const { G } = this, off = { ...G.rides.off }, l = k === 'all' ? this.kinds : [k], dark = l.every(k => off[k]); for (const k of l) if (dark) delete off[k]; else off[k] = 1;
    G.save.set.hide = off; G.save.opt(); G.audio.play(dark ? 'ok' : 'back', { ui: 1 }); if (!this.aim) this.sel = null; /* the middle keeps hold of what it points at */ this.held = false; this.cell = null;
    // keys and gamepad stay in it, the mouse needs no focus
    G.world.build(); this.legend(); this.card(); if (this.page.classList.contains('leg')) this.leg.querySelector(`[data-kind=${k}]`).focus({ preventScroll: true });
  }
  // keys and gamepad go into the legend, and come out of it again
  get inside() { return this.leg.contains(document.activeElement); }
  look(on) {
    this.blip(); this.page.classList.toggle('leg', on); this.keys.clear();
    if (on) this.leg.querySelector('[aria-pressed]').focus({ preventScroll: true }); else document.activeElement.blur();
  }
  // ---- the card: what it is, how far it is, and what can be done
  card() {
    const { G, box, sel: s } = this, { mode } = G.input, T = mode === 'touch', key = (this.aim || this.held > 1 /* picked with a key: ui/worldmap.js */) && { key: ['Enter', 'F'], pad: ['A', 'X'] }[mode];
    const open = !!s && (T || this.aim || this.held), l = open ? this.acts(s) : [];
    box.classList.toggle('at', !!s && !T); box.classList.toggle('open', open); if (!s || T) box.style.transform = '';
    // Explore says what there is, and never how it is done
    const { roam } = G; let h = here.city, t = roam ? '' : T ? 'Drag to move, two fingers to zoom. Tap anything to see what it is.' : 'Pick anything to see what it is.', no = '';
    if (!s && this.ui.wm.far) { h = 'The world'; t = `Five cities on one map.${roam ? '' : ` ${T ? 'Tap' : 'Pick'} one to go there.`}`; }
    if (s?.all) {
      const n = {}; for (const p of s.all) n[p.kind] = (n[p.kind] ?? 0) + 1;
      h = `${s.all.length} to drive`; t = Object.keys(n).map(k => some(n[k], k)).join(', '); no = 'Click to look closer.';
    } else if (s) {
      h = s.name || 'Marker'; t = s.sub || ''; no = s.fast ? 'Click to travel here.' : s.ride || s.jump ? 'Click to go there or to mark it.' : 'Click to set your marker here.';
      if (s.icon === 'way') { no = 'Click to remove it.'; if (!s.on) t = ''; }
    }
    put(this.h, h); put(this.what, t); put(this.no, this.said > 0 ? 'Finish or leave the job first' : s && !open && !roam ? no : ''); this.no.classList.toggle('hot', this.said > 0);
    this.b.forEach((b, i) => { b.hidden = !l[i]; if (!l[i]) return; put(b.lastChild, l[i][0]); b.firstChild.hidden = !key; if (key) put(b.firstChild, key[i]); });
    this.way();
  }
  // how far it is
  way() { const { sel: s, G: { S: { p } } } = this; put(this.far, s && !s.all ? metres(hypot(s.x - p.x, s.y - p.y, s.z - p.z)) : ''); }
  // beside its sign, but inside the picture and not on the legend
  beside(x, y) {
    const { box: b, leg: l, w, tall: h } = this, W = b.offsetWidth, H = b.offsetHeight, Y = clamp(y - 30, 10, max(10, h - H - 10));
    const end = (l.offsetHeight && Y + H > l.offsetTop - 10 ? l.offsetLeft : w) - 10, X = x + 26 + W < end ? x + 26 : min(x - 26, end) - W;
    b.style.transform = `translate(${round(max(10, X))}px,${round(Y)}px)`;
  }
  // ---- every frame while the page is open
  tick(dt) {
    const { G, ui, c, map: m } = this, v = m.view, h = c.parentElement.clientHeight; ui.wm.tick(this.w, h, dt); const [x0, z0, x1, z1, least] = m.lim, W = round(innerWidth * ui.dpr), H = round(h * ui.dpr);
    if (c.height !== H || c.width !== W) { c.width = W; c.height = H; m.bg = null; }
    this.glide(dt); G.rides.drift(dt); v.x = clamp(v.x, x0, x1); v.z = clamp(v.z, z0, z1); v.k = max(v.k, least); this.kerbs(); m.aim = this.aim && !this.inside;
    const L = ui.wm.far ? G.world.pois(true).filter(p => !p.ride) : [...this.cars, ...G.world.pois(true)]; m.big(c, G.S, 0, L, L.find(p => p.id === this.sel?.id), ui.dpr);
    if (m.aim && !this.fly) this.pick(this.w / 2, h / 2, 30); if (this.said > 0 && (this.said -= dt) <= 0) this.card();
    let s = this.sel, at = s && m.shown.find(q => q[0].id === s.id); if (s && !at && !ui.wm.trip) { this.sel = s = null; this.held = false; this.card(); } /* out of the picture, or a handful that has come apart */
    if (s && (this.t -= dt) < 0) { this.t = .25; this.way(); if (s.ride) put(this.what, s.sub); }
    if (at && this.box.classList.contains('at')) this.beside(at[1], at[2]); this.box.style.visibility = s && !at && !G.touch ? 'hidden' : ''; /* on the way: beside nothing */
  }
  // where the picture goes by itself: to a handful of signs, with the arrow keys, and after what the middle points at
  glide(dt) {
    if (this.ui.wm.trip && !this.keys.size) return; /* on the way to another city */
    const { map: { view: v }, keys, sel: s, fly: f } = this;
    if (f?.at && (f.at[0] !== v.x || f.at[1] !== v.z || f.at[2] !== v.k)) this.fly = null; /* somebody has taken hold of the map */
    else if (f) { const e = 1 - exp(-9 * dt); v.x += (f.x - v.x) * e; v.z += (f.z - v.z) * e; v.k += (f.k - v.k) * e; f.at = [v.x, v.z, v.k]; if (abs(f.k / v.k - 1) < .004) this.fly = null; }
    let x = 0, z = 0; for (const k of keys) { x += KEYS[k][0]; z += KEYS[k][1]; }
    if (x || z) { const q = 620 * dt / v.k / hypot(x, z); v.x += x * q; v.z += z * q; this.busy = .15; }
    if ((this.busy -= dt) < 0 && this.aim && !this.fly && s && !s.all) {
      const q = this.map.shown.find(q => q[0].id === s.id), e = (1 - exp(-10 * dt)) / v.k; if (q) { v.x += (q[1] - this.w / 2) * e; v.z += (q[2] - this.tall / 2) * e; }
    }
  }
  // close up, one car in every few houses stands on the map
  kerbs() {
    const { G, map: { view: v } } = this; if (v.k < CARS || G.rides.off.car) { this.cars.length = 0; this.cell = null; return; }
    const g = v.k < 2.2 ? 128 : 64, k = [v.x, v.z, g].map(n => round(n / g)).join(); if (k === this.cell) return; this.cell = k;
    const a = this.w / 2 / v.k + g, b = this.tall / 2 / v.k + g, on = new Set(G.world.pois(true)); this.cars = G.rides.squares(v.x - a, v.z - b, v.x + a, v.z + b, g).filter(r => !on.has(r));
  }
}
