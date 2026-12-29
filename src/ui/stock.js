// While the game moves in: the page people see on the first visit, when everything this device needs for all heroes and cities is fetched to stay (core/store.js), and what of that goes on behind the game.
// It begins as soon as the page is open, while a hero is still being chosen. The chosen city goes first, is built behind this page, and once it is here there is a button to play right away.
// set.stock remembers what somebody wants: 'now' plays while the rest arrives, 'one' fetches only what a city needs when it is needed, 'all' fetches everything even on a slow line.
import { again, bring, clips, everything, haul, lanes, missing, older, shelved, thin, web, weigh } from '../core/util.js'; import { PLACES } from '../game/cast.js'; import { ROLES } from '../game/roles.js'; import { picture } from './pick.js';
const WHO = Object.keys(ROLES), WHERE = WHO.map(h => ROLES[h].land), MB = b => Math.max(1, Math.round(b / 1e6)), TEST = /[?&]test\b/.test(location.search);
// less than this comes along behind the loading screen without a page of its own
const LITTLE = 8e6;
// Can the graphics chip pack pictures? Then this computer takes the large ones (materials() in world/textures.js)
const packs = () => {
  const gl = document.createElement('canvas').getContext('webgl2'), ok = !!(gl?.getExtension('EXT_texture_compression_bptc') ?? gl?.getExtension('WEBGL_compressed_texture_astc'));
  gl?.getExtension('WEBGL_lose_context')?.loseContext(); return ok;
};
// Firefox would ask people whether that is all right, so there it is only wanted when they press a button for it
const stay = asked => { if (asked || !/Firefox/.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => { }); };
const about = s => s < 8 ? 'a few seconds' : s < 55 ? `about ${Math.ceil(s / 10) * 10} seconds` : s < 90 ? 'about a minute' : `about ${Math.ceil(s / 60)} minutes`;

export class Stock {
  constructor(ui) { this.ui = ui; this.all = []; this.need = []; this.up = this.ready = false; this.pace = []; }
  get set() { return this.ui.G.set; }
  // is there anything to fetch ahead of time at all
  get on() { return web && shelved() && !TEST && this.set.stock !== 'one' && !haul.full; }
  get here() { return weigh(this.all) - weigh(missing(this.all)) + (haul.left ? haul.part : 0); }

  // somebody is new here and chooses a hero. On a slow line, or one paid by the megabyte, nothing starts before they have been asked
  begin() {
    if (!this.on || thin() && this.set.stock !== 'all') return; const lean = !!this.ui.G.touch;
    this.all = everything(lean || !packs(), lean); lanes(8); bring(this.all); stay();
    const p = this.line = this.ui.pick.el.appendChild(document.createElement('p')); p.className = 'got';
    const tick = () => { if (!this.line) return; const all = weigh(this.all), k = this.here; p.textContent = haul.lost ? 'No connection right now' : k < all * .995 ? `Fetching everything, once: ${MB(k)} of ${MB(all)} MB` : ''; setTimeout(tick, 250); }; tick();
  }
  // Hero and city are known. want: { need: the files these two take, all: what is needed for everybody everywhere, small: the pictures this device takes, part: what a hero needs in a land, quiet: without a page }. The first call comes before that has been worked out
  show(land, want) {
    this.line?.remove(); this.line = null; this.land = land;
    if (want) { const f = n => 'assets/' + n; this.need = want.need.map(f); this.all = [...new Set([...everything(want.small, !!this.ui.G.touch), ...want.all.map(f)])]; this.part = Object.fromEntries(WHERE.map((l, i) => [l, want.part(l, WHO[i]).map(f)])); }
    const gone = missing(this.all); if (!this.on || !gone.length) return;
    this.ask = !!want && !want.quiet && thin() && !this.set.stock && weigh(gone) - weigh(missing(this.need)) > 1e6;
    if (!this.ask && (want || this.up)) { lanes(8); bring(gone); stay(); }
    if (!this.up && !want?.quiet && (this.ask || weigh(gone) > LITTLE && this.set.stock !== 'now')) return this.open();
  }
  // Gives a promise: the chosen city is in the picture. The chip is about to be busy with the real one, and then new pictures come late and in pieces. So all five are handed to it now
  open() {
    this.up = true; this.old = older(); this.from = this.old ? this.here : 0; const e = this.el ??= this.build(); this.i = WHERE.indexOf(this.land) - 1; this.turn(); requestAnimationFrame(() => e.classList.add('on'));
    this.ui.max.b.classList.add('see'); this.slide = setInterval(() => this.turn(), 7000); navigator.wakeLock?.request('screen').then(l => { this.up ? this.lock = l : l.release(); }, () => { }); this.look(); this.pad();
    const put = (c, i) => picture(`pick_${WHERE[i]}.webp`).then(fetch).then(r => r.blob()).then(b => createImageBitmap(b)).then(m => { c.width = m.width; c.height = m.height; c.getContext('bitmaprenderer').transferFromImageBitmap(m); }, () => { });
    const l = this.arts.map(put); return Promise.race([Promise.all(l).then(() => new Promise(r => setTimeout(r, 180))), new Promise(r => setTimeout(r, 1200))]);
  }
  build() {
    const e = document.createElement('div'); e.id = 'stock'; e.className = 'scr';
    e.innerHTML = `<div class="art">${WHERE.map(() => '<canvas></canvas>').join('')}</div><div class="txt"><h2 class="hd">HALYARD</h2><h1 class="hd"></h1><p class="ln"></p><p class="mb"></p><p class="why"></p><nav></nav><p class="say" role="status"></p></div>
      <div class="rope" role="progressbar" aria-label="Downloading the game" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"><path d="M0 4Q50 24 100 4"/></svg><svg class="p" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"><path d="M0 4Q50 24 100 4"/></svg><u></u>
      ${WHERE.map((l, i) => { const x = .1 + i * .2; return `<div class="fl" style="left:${x * 100}%;top:${4 + 40 * x * (1 - x)}%"><span><img alt=""><img alt=""></span><b class="hd">${PLACES[l].name}</b></div>`; }).join('')}</div>`;
    const q = s => e.querySelector(s); this.arts = [...e.querySelectorAll('canvas')]; this.t = Object.fromEntries(['h1', '.ln', '.mb', '.why', 'nav', '.say', '.rope', '.p', 'u'].map(s => [s.replace('.', ''), q(s)])); this.flags = [...e.querySelectorAll('.fl')];
    this.flags.forEach((f, i) => picture(`pick_${WHERE[i]}_s.webp`).then(u => { for (const m of f.querySelectorAll('img')) m.src = u; }, () => { }));
    e.onclick = v => { const a = v.target.closest('button')?.dataset.a; if (a) { this.ui.G.audio.start(); this.ui.G.audio.play('ok', { ui: 1 }); this[a](); } };
    this.ui.r.insertBefore(e, this.ui.max.b); return e;
  }
  // the next city in the picture. The first is the chosen one
  turn() {
    const l = WHERE[this.i = (this.i + 1) % WHERE.length]; for (const c of this.arts) c.classList.toggle('on', c === this.arts[this.i]); this.t.h1.textContent = PLACES[l].name; this.t.ln.textContent = PLACES[l].line; this.flags.forEach((f, i) => f.classList.toggle('on', i === this.i));
  }
  // how far it is, four times a second. The time left comes from what arrived in the last eight seconds
  look() {
    if (!this.up) return; clearTimeout(this.next); const { t } = this, all = weigh(this.all), here = Math.min(all, this.here), P = PLACES[this.land], now = performance.now(), pc = this.pace, put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
    pc.push([now, here]); while (pc.length > 2 && now - pc[0][0] > 8000) pc.shift(); const v = (here - pc[0][1]) / (now - pc[0][0]) * 1000, k = here / all;
    t.p.style.clipPath = `inset(-9px ${(100 - k * 100).toFixed(2)}% -99px 0)`; t.u.style.left = `${k * 100}%`; t.u.style.top = `${4 + 40 * k * (1 - k)}%`; t.rope.setAttribute('aria-valuenow', Math.round(k * 100));
    this.flags.forEach((f, i) => { const l = this.part?.[WHERE[i]], n = l ? 1 - weigh(missing(l)) / weigh(l) : k; f.style.setProperty('--k', `${(100 - n * 100).toFixed(1)}%`); });
    if (this.ask) { put(t.mb, 'This connection is slow, or paid by the megabyte.'); put(t.why, `Everything is ${MB(weigh(missing(this.all)))} MB, once and for good. ${P.name} alone is ${MB(weigh(missing(this.need)))} MB.`); this.nav([['whole', 'Fetch everything'], ['one', `Only ${P.name}`]]); }
    else if (haul.full) { if (this.ready) return this.close(); put(t.mb, 'This device has no room for everything.'); put(t.why, `${P.name} is on its way. The other cities are fetched when you go there.`); this.nav([]); }
    else {
      if (this.need.length && !haul.left && (this.ready || !missing(this.need).length)) return this.close();
      const s = v > 2e4 && now - pc[0][0] > 1500 ? (all - here) / v : 0; put(t.mb, haul.lost ? 'No connection. It goes on by itself as soon as there is one.' : `${MB(here - this.from)} of ${MB(all - this.from)} MB${s ? `, ${about(s)} to go` : ''}`);
      put(t.why, this.old ? 'What is new since the last time.' : `Only once. Then the game starts from this device, even without a connection.${thin() ? '' : ` The help films follow while you play, ${MB(weigh(clips()))} MB.`}`);
      this.nav(this.ready ? [['now', 'Play now']] : haul.lost ? [['back', 'Another hero or city']] : []); put(t.say, this.ready ? `${P.name} is ready. The rest arrives while you play.` : '');
    }
    this.next = setTimeout(() => this.look(), 250);
  }
  nav(l) { const k = l.join(); if (k === this.k) return; this.k = k; this.t.nav.innerHTML = l.map(([a, s], i) => `<button data-a="${a}" class="${i || a === 'now' || a === 'back' ? '' : 'go'}">${s}</button>`).join(''); this.t.nav.firstChild?.focus({ preventScroll: true }); }
  // a gamepad: the lower button presses what is marked, left and right mark the other one. Nothing else reads it before the game runs
  pad() {
    if (!this.up) return; requestAnimationFrame(() => this.pad()); const g = [...navigator.getGamepads?.() ?? []].find(p => p?.connected && p.mapping === 'standard'); if (!g) return;
    const x = g.buttons[15].pressed || g.axes[0] > .55 ? 1 : g.buttons[14].pressed || g.axes[0] < -.55 ? -1 : 0, a = g.buttons[0].pressed, w = this.was ?? { a: true }, b = [...this.t.nav.children]; this.was = { a, x };
    if (x && x !== w.x) b[(b.indexOf(document.activeElement) + x + b.length) % b.length]?.focus(); if (a && !w.a) (b.includes(document.activeElement) ? document.activeElement : b[0])?.click();
  }
  keep(v) { v ? this.set.stock = v : delete this.set.stock; this.ui.G.save.opt(); }
  now() { this.keep('now'); this.close(); }
  whole() { this.keep('all'); this.ask = false; lanes(8); bring(this.all); stay(); this.look(); }
  one() { this.keep('one'); this.close(); }
  back() { const { save } = this.ui.G; save.all.who = ''; save.put(); this.ui.pick.away(); }
  // the page goes. Whoever waited for it (the title, in main.js) goes on
  close() { if (!this.up) return; this.up = this.ask = false; clearInterval(this.slide); clearTimeout(this.next); this.lock?.release().catch(() => { }); this.el.classList.remove('on'); this.ui.max.b.classList.remove('see'); lanes(4); document.activeElement?.blur?.(); this.then?.(); this.then = null; }

  // the loading screen has something to say
  drop() { this.then = null; this.close(); }

  // The title is up: what is still missing arrives while somebody plays, in two lanes. False if something would not come, null if no more is wanted
  async rest() {
    if (!this.on || thin() && this.set.stock !== 'all') return null; lanes(2); if (!await bring(this.all)) return haul.full ? null : false; if (this.set.stock === 'now') this.keep(); return true;
  }
  // and the walkthrough films after it, one at a time
  async films() { if (this.on && !thin()) { lanes(1); await bring(clips()); } }
  // the settings: all of it now, the films as well, whatever was said before. True once it is here
  async fill() { this.keep('all'); stay(true); again(); lanes(6); return await bring(this.all) && await bring(clips()); }
}
