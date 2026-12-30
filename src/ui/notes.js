// The cards of Explore mode: a call from the city, something ticked off, something found. They lie at the edge of the picture and the game goes on.
// Every one leaves by itself, and at once with its X: a tap or a click, the X key, down on the D-pad, or a swipe to the side.
import { clamp } from '../core/util.js';
const put = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; };
const pic = (d, w = 2.4) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
export const ICON = {
  x: pic('M6 6l12 12M18 6 6 18'), tick: pic('M4.5 12.8l4.9 4.9L19.5 6.8', 3),
  call: pic('M5.2 3.6h3.4l1.7 4.6-2.3 1.8a12.4 12.4 0 0 0 6 6l1.8-2.3 4.6 1.7v3.4a1.7 1.7 0 0 1-1.9 1.7C10.6 19.8 4.2 13.4 3.5 5.5a1.7 1.7 0 0 1 1.7-1.9Z', 2) };
// what answers a card: the words on the key, or the side of the D-pad
const KEY = { yes: '1', no: '2', x: 'X' }, SIDE = { yes: 'M3.6 9.4H9v5.2H3.6Z', no: 'M15 9.4h5.4v5.2H15Z', x: 'M9.4 15h5.2v5.4H9.4Z' };
const dpad = a => `<svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="${SIDE[a]}" fill="currentColor"/></svg>`;

// what puts something away, as it is written on it
export const shut = m => m === 'touch' ? ICON.x : `<kbd>${m === 'pad' ? dpad('x') : KEY.x}</kbd>`;
export class Notes {
  constructor(ui) {
    this.G = ui.G; this.l = []; this.m = ''; this.gone = 0; const e = this.el = put('div'); e.id = 'notes'; e.setAttribute('aria-live', 'polite'); ui.hud.after(e); let d = null;
    const on = (t, f) => e.addEventListener(t, f), slide = (c, x, y) => { c.e.style.transform = x || y ? `translate(${x}px,${y}px)` : ''; c.e.style.opacity = x || y ? 1 - clamp(Math.hypot(x, y) / 320, 0, .7) : ''; };
    on('pointerdown', q => {
      const c = this.l.find(c => c.e.contains(q.target)); if (!c || d) return; q.preventDefault(); d = { c, b: q.target.closest('[data-n]'), x: q.clientX, y: q.clientY, t: q.timeStamp, id: q.pointerId, dx: 0, dy: 0 };
      c.held = true; c.e.classList.add('drag'); d.b?.classList.add('hit'); try { c.e.setPointerCapture(q.pointerId); } catch { /* a finger that has gone already */ } });
    on('pointermove', q => { if (!d || q.pointerId !== d.id) return; d.dx = q.clientX - d.x; d.dy = Math.min(0, q.clientY - d.y); if (Math.hypot(d.dx, d.dy) > 9) { d.b?.classList.remove('hit'); d.b = null; d.far = 1; } if (d.far) slide(d.c, d.dx, d.dy); });
    // far enough or fast enough and it is gone, in the direction it was pushed. A finger that has not moved presses what it is on
    const up = q => {
      if (!d || q.pointerId !== d.id) return; const { c, b, dx, dy, far } = d, ms = Math.max(1, q.timeStamp - d.t), w = Math.max(Math.abs(dx), -dy), side = Math.abs(dx) >= -dy; d.b?.classList.remove('hit'); d = null; c.held = false; c.e.classList.remove('drag');
      if (q.type === 'pointercancel' || !this.l.includes(c)) return slide(c, 0, 0); if (!far) { if (b) this.press(c, b.dataset.n); return; }
      /* there is less room above it than beside it */ if (w > (side ? 50 : 30) || w > 16 && w / ms > .35) this.press(c, 'x', side ? Math.sign(dx) * 24 : 0, side ? 0 : -9); else slide(c, 0, 0); };
    // heard wherever it ends: a card can leave from under the finger, and an app can be put away with a finger still on one. Otherwise no card would answer any more
    addEventListener('pointerup', up); addEventListener('pointercancel', up); document.addEventListener('visibilitychange', () => d && up({ type: 'pointercancel', pointerId: d.id }));
  }
  // a card. who: the name on it; tag: a word beside it; text; sub: a small line below; icon: call or tick; yes, no: [the words on the button, what it does];
  // ms: how long it stays; end(how): called when it goes, with x, yes, no or time. The same words again only make it stay longer
  add(o) {
    const s = (o.ms ?? 5000) / 1000, was = this.l.find(c => c.o.who === o.who && c.o.text === o.text); if (was) { was.t = s; return was; }
    const most = this.G.touch ? 2 : 3; for (const c of [...this.l]) if (o.yes && c.o.yes || this.l.length >= most && !c.o.yes) this.out(c, 'time');
    const e = put('div', `nt${o.icon ? ' ' + o.icon : ''}`), c = { o, e, t: s }, h = put('div', 'nh'), x = put('button', 'nx'); if (o.icon) h.innerHTML = ICON[o.icon]; if (o.who) h.append(put('b', 'hd', o.who)); if (o.tag) h.append(put('em', '', o.tag));
    x.dataset.n = 'x'; x.setAttribute('aria-label', 'Close'); x.tabIndex = -1; x.innerHTML = '<kbd data-k="x"></kbd>' + ICON.x; if (h.childNodes.length) e.append(h); if (o.text) e.append(put('p', '', o.text)); e.append(c.s = put('small', '', o.sub));
    if (o.yes) { const n = put('nav'); for (const a of ['yes', 'no']) if (o[a]) { const b = put('button', a); b.dataset.n = a; b.tabIndex = -1; b.innerHTML = `<kbd data-k="${a}"></kbd>`; b.append(put('span', '', o[a][0])); n.append(b); } e.append(n); const t = put('i', 'nl'); t.style.animationDuration = s + 's'; e.append(t); }
    e.append(x); this.el.append(e); this.l.push(c); this.caps(); return c;
  }
  // the small line of a card that is there already, for a distance that changes
  sub(c, t) { if (c.s.textContent !== t) c.s.textContent = t; }
  // a button of a card, or its X
  press(c, a, x, y) { this.out(c, a, x, y); this.G.audio.play(a === 'x' ? 'back' : 'ok', { ui: 1 }); c.o[a]?.[1]?.(); }
  // takes a card away. how: x, yes, no or time. x, y: which way it leaves, in rem
  out(c, how, x = 0, y = 0) {
    const i = this.l.indexOf(c), e = c.e; if (i < 0) return; this.l.splice(i, 1); this.gone = performance.now(); e.style.setProperty('--x', x + 'rem'); e.style.setProperty('--y', (x || y ? y : -.8) + 'rem'); e.classList.add('out'); setTimeout(() => e.remove(), 260); this.caps(); c.o.end?.(how); }
  clear() { for (const c of [...this.l]) this.out(c, 'time'); }
  // which key does what is written on the card, for whatever is being held right now. The X key belongs to the newest card
  caps() { const m = this.m, n = this.l.length - 1; this.l.forEach((c, i) => { for (const k of c.e.querySelectorAll('kbd')) { const a = k.dataset.k; k.hidden = m === 'touch' || !m || a === 'x' && i < n; k.innerHTML = m === 'pad' ? dpad(a) : KEY[a]; } }); }
  // the keys, once a frame before the game gets them. A press that has answered a card does nothing else. Without a card X lets go of the goal, and in a story it puts the last line at the edge away
  keys(I) {
    const { l, G } = this, t = G.ui.toasts; if (!l.length) { if (!I.pressed('heal')) return; if (t.length) G.ui.pop(t[t.length - 1]); if (G.explore.aim && performance.now() - this.gone > 700) { I.eat('heal'); G.explore.stop(); } return; } const q = l.find(c => c.o.yes); if (q && I.pressed('yes')) { I.eat('yes'); return this.press(q, 'yes'); } if (q?.o.no && I.pressed('no')) { I.eat('no'); return this.press(q, 'no'); }
    if (I.pressed('heal')) { I.eat('heal'); this.press(l[l.length - 1], 'x'); } }
  // every frame of play. While a film runs no time passes for them
  tick(dt) {
    const { G } = this, m = G.input.mode; if (this.m !== m) { this.el.dataset.m = this.m = m; this.caps(); } if (!this.l.length || G.cineOn || G.over || G.talk) return;
    for (let i = this.l.length - 1; i >= 0; i--) { const c = this.l[i]; if (!c.held && (c.t -= dt) < 0) this.out(c, 'time'); } }
}
