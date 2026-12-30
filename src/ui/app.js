// The game as an app of its own: an icon on the home screen or the desktop, no browser around it, and a start that needs no connection. core/util.js keeps the files, sw.js hands out the page.
// Progress stays in the browser it was made in, and to an iPhone its home screen is another browser. A code carries it over, also to another device.
import { clear, clips, extra, haul, holds, missing, settle, shelved, web, weigh } from '../core/util.js'; import { decode } from '../game/save.js';
const on = q => matchMedia(q).matches, THUMB = on('(pointer:coarse)'), APPLE = THUMB && 'standalone' in navigator, WHY = 'An icon of its own, no browser around it, and it starts without a connection.';
// started from its own icon. bare: and there is nothing around it that could be put away
export const bare = THUMB && (!!navigator.standalone || on('(display-mode:fullscreen)')), app = bare || on('(display-mode:standalone)');
export class App {
  constructor(ui) { this.ui = ui; this.size = 0; addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.offer = e; this.look(); }); addEventListener('appinstalled', () => { this.offer = null; this.look(); }); }
  // Chrome and its relatives say when they can do it. On an iPhone or iPad only the player can, from the Share menu
  get can() { return web && !app && !!(this.offer || APPLE); }
  get note() { return this.size ? `${Math.round(holds() / 1e6)} MB are kept on this device: the game starts without a connection.` : ''; }
  look() {
    const r = this.ui.r, n = r.querySelector('#own'); for (const e of r.querySelectorAll('.inst')) e.hidden = !this.can; if (n) n.textContent = this.note;
    for (const [z, l] of Object.entries(this.room)) { const e = r.querySelector(`[data-z=${z}]`); if (!e) continue; e.hidden = !l; if (l && !(z === 'free' && this.sure)) { e.firstChild.textContent = l[0]; e.lastChild.textContent = l[1]; } }
    clearTimeout(this.soon); if (haul.left && web) this.soon = setTimeout(() => this.look(), 500);
  }
  // what of the game is on this device and what is not, as the two rows that change it. null: there is nothing to do
  get room() {
    const { all } = this.ui.stock, films = clips(), mb = n => Math.round(n / 1e6); if (!web || !shelved() || !all.length) return { fetch: null, free: null };
    const z = weigh(all), k = z - weigh(missing(all)) + haul.part, f = weigh(missing(films)), kept = k + weigh(films) - f;
    const say = haul.left ? `${mb(kept)} of ${mb(z + weigh(films))} MB are here.` : k < z * .999 ? `${mb(k)} of ${mb(z)} MB for all heroes and cities are here.` : `All heroes and cities are here. The help films are not, ${mb(f)} MB.`;
    return { fetch: k >= z * .999 && !f ? null : [haul.left ? 'Fetching everything' : 'Fetch everything now', haul.full ? 'This device has no more room for it.' : haul.lost ? 'No connection right now.' : say], free: kept ? ['Free the room', `Takes ${mb(kept + extra())} MB off this device again. Your progress stays.`] : null };
  }
  // the last part of the settings
  rows() {
    const row = (z, t, s, off, c = '') => `<button class="job ${c}" data-f${off ? ' hidden' : ''} data-k="${z}" data-z="${z}"><b>${t}</b><span>${s}</span></button>`, { fetch: a, free: b } = this.room; this.sure = false; setTimeout(() => this.look());
    return `<h2 class="sec hd">This device</h2>${row('install', 'Install the game', WHY, !this.can, 'inst')}${row('fetch', ...a ?? ['', ''], !a)}${row('copy', 'Copy progress', 'As a code, for the app or for another device.')}${row('paste', 'Paste progress', 'Goes on from a code that was copied.')}${row('free', ...b ?? ['', ''], !b)}<p id="own">${this.note}</p>`;
  }
  async fetch() { if (haul.left && this.ui.G.set.stock !== 'one') return; const p = this.ui.stock.fill(); setTimeout(() => this.look(), 100); if (await p) this.size = await settle(true); this.look(); }
  async free(b) {
    if (!this.sure) { this.sure = true; b.lastChild.textContent = 'Press again to take it off. From then on only what a city needs is fetched, when you go there.'; return; }
    this.ui.stock.keep('one'); await clear(); this.size = 0; this.sure = false; this.look();
  }
  async install() { const o = this.offer; if (!o) return this.how(); this.offer = null; o.prompt(); await o.userChoice; this.look(); } // an offer is good for one question. After a no the browser makes a new one when it sees fit
  how() { const s = this.sheet ??= this.ui.r.appendChild(Object.assign(document.createElement('div'), { id: 'add', className: 'sht' })), old = !this.ui.G.save.fresh; s.innerHTML = `<div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M8 6.8 12 3l4 3.8M8 10H5v11h14V10h-3"/></svg><h2 class="hd">Add to Home Screen</h2><p>It is in the Share menu of the browser. From its own icon the game has no bars around it and starts without a connection.</p>${old ? '<p>The app begins with a clean slate. To go on where you are, copy your progress here, and there choose Settings, Paste progress.</p><button class="go">Copy progress</button>' : ''}<button>Done</button></div>`; const b = [...s.querySelectorAll('button')]; b.at(-1).onclick = () => s.classList.remove('on'); if (old) b[0].onclick = () => this.copy(b[0]); s.classList.add('on'); }
  async copy(b) { const t = this.ui.G.save.code, e = b.querySelector('span') ?? b; try { await navigator.clipboard.writeText(t); e.textContent = e === b ? 'Copied' : 'Copied. In the app or on the other device: Settings, Paste progress.'; } catch { prompt('Copy this code:', t); } }
  // replaces what is here, so it says what the code holds and asks once more unless there is nothing to lose
  async paste(b) { const { G } = this.ui, { save } = G, say = s => { b.querySelector('span').textContent = s; }; if (!this.next) { let t; try { t = await navigator.clipboard.readText(); } catch { t = prompt('Paste the code here:') ?? ''; } const d = this.next = decode(t); if (!d) return say('What was copied last is not a progress code.'); if (!save.fresh) return say(`Level ${d.lv}, ${Object.keys(d.done).length} jobs done. It takes the place of the progress here: press again to go on.`); } const { who, where } = save.all; save.all = this.next; Object.assign(save.all, { who, where }); save.put(); G.mode = 'load'; location.reload(); }
  // Once the title is up: from now on it starts without a connection. Then what is still missing arrives behind the game, and what an older version left goes
  async rest() {
    const set = async all => { this.size = await settle(all); this.look(); }, { stock } = this.ui; await set(); if (!shelved()) return; navigator.serviceWorker?.register('sw.js').catch(() => { });
    const all = await stock.rest(); if (all === false) return; await set(true); if (all) { await stock.films(); await set(true); }
  }
}
