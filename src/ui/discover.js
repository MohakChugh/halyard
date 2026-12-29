// The Explore page of the menu: everything there is to discover for this hero in this city. The list on the left, ticked off as it goes; on the right whatever is picked, and the way there.
import { GROUPS } from '../game/milestones.js'; import { tally } from '../game/explore.js'; import { ROLES } from '../game/roles.js'; import { PLACES } from '../game/cast.js'; import { here } from '../world/here.js';
import { ICON } from './notes.js';
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; };
export class Discover {
  constructor(ui) { this.ui = ui; this.id = null; }
  get G() { return this.ui.G; }
  // what it is called here. A hidden place keeps its name to itself until somebody has found it
  name(m) { return m.hide && !this.G.explore.has(m) ? `Secret ${this.G.explore.list.filter(o => o.hide).indexOf(m) + 1}` : m.n; }
  // draws the page, with the goal picked if there is one, else what was picked last, else the first thing that is still open
  open() {
    const { G, ui } = this, e = G.explore, page = el('div'), roll = el('div', 'dl'), list = el('div'), card = this.card = el('div', 'hc');
    page.id = 'dc'; roll.append(list); page.append(roll, card);
    for (const g in GROUPS) {
      const l = e.list.filter(m => m.g === g); if (!l.length) continue;
      const s = el('section'), h = el('h2', 'sec hd', GROUPS[g]); h.append(el('em', '', `${l.filter(m => e.has(m)).length} of ${l.length}`)); s.append(h);
      for (const m of l) s.append(this.row(m));
      list.append(s);
    }
    list.append(this.others()); ui.pg[1].replaceChildren(page);
    this.pick((e.aim?.m ?? e.by[this.id] ?? e.list.find(m => !e.has(m)) ?? e.list[0]).id); ui.keep = this.id;
  }
  // one line of the list: a tick and a name
  row(m) {
    const e = this.G.explore, on = e.has(m), b = el('button', `job tk${on ? ' dn' : ''}`), i = el('i'); if (on) i.innerHTML = ICON.tick;
    b.dataset.f = ''; b.dataset.k = b.dataset.m = m.id; b.append(i, el('b', '', this.name(m))); if (on) b.append(el('span', 'vh', ', done'));
    // with the arrow keys or the gamepad the card follows along. A mouse on its way to the card must not change it
    b.onfocus = () => { if (!this.ui.mouse && this.id !== m.id) this.pick(m.id); }; return b;
  }
  // the other cities, with what this hero has found there so far
  others() {
    const { G } = this, s = el('section'); s.append(el('h2', 'sec hd', 'Other cities'));
    for (const { land } of Object.values(ROLES)) {
      if (land === here.id) continue; const b = el('button', 'job tk'), [n, of] = tally(G.save, land, G.who);
      b.dataset.f = ''; b.dataset.k = b.dataset.w = land; b.append(el('b', '', PLACES[land].name), el('em', '', `${n} of ${of}`)); s.append(b);
    }
    return s;
  }
  // shows one of them on the right
  pick(id) {
    const { G, card } = this, e = G.explore, m = e.by[id], on = e.has(m), aim = e.aim?.m === m, w = e.where(m), at = w && (w.ride ?? w.p), nav = el('nav'), p = el('p', 'tx'); this.id = id;
    if (!(m.hide && !on)) p.append(el('b', '', m.who ?? e.voice)); p.append(m.hide ? on ? m.say : m.hide : m.call ?? '');
    const o = aim ? [['Take me there', 'go'], ['Never mind', 'stop']].slice(m.hide && !on || !at || w.tok !== undefined ? 1 : 0) : e.offer(m, w);
    o.forEach(([t, g], i) => { const b = el('button', i ? 'sk1' : 'go', t); b.dataset.f = ''; b.dataset.g = g; nav.append(b); });
    card.replaceChildren(el('p', 'gr', on ? 'Discovered' : aim ? 'On your way there' : GROUPS[m.g]), el('h2', 'hd', this.name(m)), p, el('p', 'at', at ? m.hide && !on ? 'Somewhere in this city' : e.line(at) : ''), nav); card.classList.toggle('dn', on); card.scrollTop = 0;
    for (const b of this.ui.pg[1].querySelectorAll('[data-m]')) b.classList.toggle('on', b.dataset.m === id);
  }
  // a line of the list or a button of the card. by: the arrow keys or the gamepad, for which the card is the next stop
  async press({ m, w, g }, by) {
    const { G, ui } = this, e = G.explore, a = G.audio;
    if (m) { a.play('tick', { ui: 1 }); this.pick(m); if (by) this.card.querySelector('[data-f]')?.focus({ preventScroll: true }); return; }
    if (w) { a.play('ok', { ui: 1 }); ui.pick.visit(w); return; }
    if (g === 'stop') { e.stop(); this.open(); this.ui.pg[1].querySelector(`[data-m="${this.id}"]`).focus({ preventScroll: true }); return; }
    const { id } = this, { when } = e.by[id]; a.play('ok', { ui: 1 }); if (when === 'suit' || when === 'map') return ui.open(when === 'suit' ? 3 : 0);
    // the way of playing may have been changed a moment ago, and then Explore begins first
    ui.tab = 0; await G.setMode('play'); G.explore.goal(id, g);
  }
}
