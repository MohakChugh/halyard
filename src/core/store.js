// The files of the game: embedded in the single-file build, plain downloads on the development server, and in the published game kept on this device for good.
// The published game knows the fingerprint and size of each of its files (FILES, written by tools/build.mjs) and asks for them by that fingerprint, so an update never mixes old and new.
// What has arrived stays in the browser's storage: a file crosses the network once, and again only when it has changed. What takes long to work out is kept there too (made).
// A worker does the fetching (carrier), so nobody who plays meanwhile feels it. ui/stock.js is the page people see while everything arrives, sw.js starts the game without a connection.
const LIST = typeof FILES === 'undefined' ? null : FILES, SITE = 'https://mohakchugh.github.io/halyard/', ME = globalThis.document?.currentScript?.src;
const CODE = LIST ? new URL(ME).searchParams.get('v') : '', inside = n => document.getElementById('asset:' + n);
if (LIST) LIST['game.js'] = [CODE, 0];
// the single file has everything inside except the walkthrough clips, which are too large to embed. It asks the published copy for them
export const web = !!LIST, solo = () => !!inside('hero.bin');
// For up to ten minutes after a release the network can still hand out the page, the code or a file of the version before. A page takes no code but its own (integrity, tools/build.mjs), and only files with the right fingerprint are used.
// So nothing gets mixed, but it cannot begin either: the page is loaded anew, at once, and if that was no help every quarter of a minute. Gives what to say meanwhile. index.html does the same when its code does not fit
export const anew = () => { setTimeout(() => location.reload(), performance.getEntriesByType('navigation')[0]?.type === 'reload' ? 15000 : 0); return 'A new version is just being put up. It begins by itself in a moment.'; };
// this code has come to a page of a version that did not look yet what it gets
export const stale = web && !document.currentScript.integrity;
const at = new Map(), full = n => { let u = at.get(n); if (!u) at.set(n, u = new URL(n + (LIST?.[n] ? '?v=' + LIST[n][0] : ''), solo() ? SITE : document.baseURI).href); return u; };
const size = n => LIST?.[n]?.[1] ?? 0;
export const weigh = l => l.reduce((s, n) => s + size(n), 0);
// A slow line, or one that is paid by the megabyte. Found out once, before anything is fetched: later our own downloads make every line look slow to the browser.
// So does a busy device, therefore how fast this program itself has come in counts for more than what the browser believes: from half a megabyte a second on the line is good
let slow; export const thin = () => slow ??= (() => {
  const n = globalThis.navigator?.connection, e = ME && performance.getEntriesByName(ME)[0], v = e?.transferSize > e?.encodedBodySize ? e.encodedBodySize / (e.responseEnd - e.responseStart) : 0;
  return !!n && (n.saveData || /[23]g/.test(n.effectiveType) && v < 500);
})();

// ---- the shelf: what the browser keeps for us. S stays null in a browser without storage, or one that will not give any to a private window. S.has: the addresses of all that is on it
// To ask the browser for those takes a phone seconds, so they are noted down for the next visit. S.sure: they have been counted. Until then there may be more here than the note says, or less
let S = null, tally = null, pen = 0;
const urls = async c => (await c.keys()).map(q => q.url);
const open = async () => {
  const c = await caches.open('halyard'), l = learnt('shelf'), there = l?.length && await c.match(full(l[0])); // a browser that clears up takes everything
  S = there ? { c, has: new Set([...l.map(full), ...Object.keys(learnt('made') ?? {})]), sure: false } : { c, has: new Set(await urls(c)), sure: true };
};
// Storage that never answers counts as none. A device that has been here before gives it a minute: after an update everything is counted anew, a busy one takes long for that, and longer still to fetch it all again
const before = () => { try { return ['halyard.device', 'halyard.save'].some(k => localStorage.getItem(k)); } catch { return false; } };
const shelf = LIST && globalThis.caches ? Promise.race([open().catch(() => { }), new Promise(r => setTimeout(r, before() ? 6e4 : 2e4))]) : Promise.resolve();
const note = () => { pen ||= setTimeout(() => { pen = 0; learnt('shelf', ['./', ...Object.keys(LIST)].filter(n => S.has.has(full(n)))); }, 700); };
const count = async () => {
  if (S.sure) return; const said = [...S.has];
  await (tally ??= urls(S.c).then(l => { const is = new Set(l); for (const u of said) if (!is.has(u)) S.has.delete(u); for (const u of l) S.has.add(u); }, () => { }).then(() => { S.sure = true; note(); }));
};
export const kept = async n => { await shelf; return !!S?.has.has(full(n)); };
// Good once the first file has arrived: is there a shelf at all, and what of these is not on it yet
export const shelved = () => !!S, missing = l => S ? l.filter(n => !S.has.has(full(n))) : l;
// an older version has been here, and this one has not started from here yet
export const older = () => !!S?.has.has(full('./')) && !S.has.has(full('game.js'));
// null as well when the browser has thrown it away in the meantime
const take = async u => {
  if (!S || S.sure && !S.has.has(u)) return null;
  try { const r = await S.c.match(u); if (r) { const d = await r.arrayBuffer(); S.has.add(u); return d; } } catch { /* as good as gone */ }
  if (S.has.delete(u)) note(); return null;
};
const lay = async (u, body, type) => { await S.c.put(u, new Response(body, { headers: { 'content-type': type } })); S.has.add(u); note(); };

// ---- the carrier: fetches files, checks that each is what the list means, and puts it on the shelf. It is sent into a worker as text, so it may use nothing from around it.
// It is told { add: [name, address, fingerprint, bytes], now: somebody waits for it, so it goes first, next: it comes right after those, again: it was here once and is gone }, { lanes: how many at a time },
// { stop: 1 } for all nobody waits for. It says { at: [[name, bytes so far]...] }, { name, data } if somebody waits, then { name, ok: it is on the shelf, bad: why it did not come, said: by the server }
// (somebody who waits is told after three tries, the others wait for the line), { lost: the line is gone, or back } and { full: there is no more room }, and to that it wants an answer: { room: has something been cleared away? }
// What the game has worked out itself it packs small before it puts it away, { wrap: [address, blob] }, answered by { laid: address, k: bytes }, and unpacks again, { open: address }, answered by { opened: address, data: or null }.
// { flat: [number, packed bytes, box] } unpacks a file that is here already, answered by { opened: number, data: bytes, or what was in the box }. While it packs or unpacks it says { busy: 1 } now and then. unpack: the function further down
function carrier(tell, unpack) {
  const nap = ms => new Promise(r => setTimeout(r, ms)), list = [], busy = new Set(), done = new Set();
  let shelf = null, lanes = 6, full = false, lost = false, told = 0, room = null, freed = null;
  const count = () => { const t = performance.now(); if (t - told > 150) { told = t; tell({ at: [...busy].map(f => [f.name, f.k]) }); } };
  const hash = async d => [...new Uint8Array(await crypto.subtle.digest('SHA-256', d), 0, 5)].map(x => x.toString(16).padStart(2, '0')).join('');
  // one file, whole and right, or an error. A line on which nothing comes for 20 seconds counts as broken. What our own shelf holds need not lie in the browser's cache as well
  const load = async (f, again) => {
    const stop = f.stop = new AbortController(), parts = []; let dog; f.k = 0;
    const bark = () => { clearTimeout(dog); dog = setTimeout(() => stop.abort(), 20000); };
    try {
      const cache = again ? 'reload' : full || !f.size ? 'default' : 'no-store';
      bark(); const r = await fetch(f.url, { signal: stop.signal, cache, priority: f.now ? 'auto' : 'low' });
      if (!r.ok) throw new Error(r.status);
      for (let q, rd = r.body.getReader(); !(q = await rd.read()).done;) { bark(); parts.push(q.value); f.k += q.value.length; count(); }
      const d = new Uint8Array(f.k); let i = 0; for (const c of parts) { d.set(c, i); i += c.length; }
      if (await hash(d) !== f.hash) throw new Error('old'); // the network can still be handing out the copy from before an update
      return [d, r.headers.get('content-type') || 'application/octet-stream'];
    } finally { clearTimeout(dog); }
  };
  const put = async (f, d, type) => {
    while (!full) {
      try { shelf ??= await caches.open('halyard'); await shelf.put(f.url, new Response(d, { headers: { 'content-type': type } })); done.add(f.name); return true; }
      catch (e) { await (room ??= new Promise(r => { freed = r; tell({ full: e.name || 'Error' }); })); }
    }
    return false;
  };
  const line = gone => { if (lost !== gone) tell({ lost: lost = gone }); };
  const bring = async f => {
    const { name } = f;
    for (let n = 0; ; n++) {
      try {
        const [d, type] = await load(f, n); line(false);
        if (!f.now) return tell({ name, ok: await put(f, d, type) });
        const p = put(f, d.slice(), type); tell({ name, data: d.buffer }, [d.buffer]); return tell({ name, ok: await p });
      } catch (e) {
        const said = /^\d+$|^old$/.test(e.message); f.k = 0; // the server has answered, only not with this file; or nobody has
        if (!f.off) line(!said);
        if (!f.off && n > 1 && (said || f.now)) return tell({ name, ok: false, bad: e.message || 'Error', said });
        if (!f.off) await Promise.race([nap(said ? 900 : Math.min(8000, 700 * 2 ** n)), new Promise(r => addEventListener('online', r, { once: true }))]);
        if (f.off) return tell({ name, ok: false });
      }
    }
  };
  // what somebody waits for need not wait for a free lane, and nothing else starts beside it: the line is all theirs
  const next = () => {
    while (list.length && (list[0].now ? busy.size < lanes + 4 : busy.size < lanes && ![...busy].some(f => f.now))) {
      const f = list.shift(); if (full && !f.now) { tell({ name: f.name, ok: false }); continue; }
      busy.add(f); bring(f).finally(() => { busy.delete(f); next(); });
    }
  };
  const rack = async () => shelf ??= await caches.open('halyard');
  // packs or unpacks, a piece at a time: Safari gives up on a large one that is read faster than it can be packed
  const flow = async (b, How) => {
    const z = new How('deflate'), w = z.writable.getWriter(), n = b.size ?? b.byteLength;
    const feed = async () => { for (let i = 0; i < n; i += 4e6) { const q = b.slice(i, i + 4e6); await w.write(new Uint8Array(q.arrayBuffer ? await q.arrayBuffer() : q)); tell({ busy: 1 }); } await w.close(); };
    return (await Promise.all([new Response(z.readable).arrayBuffer(), feed()]))[0];
  };
  const wrap = async ([url, b]) => { try { const d = await flow(b, CompressionStream); await (await rack()).put(url, new Response(d)); tell({ laid: url, k: d.byteLength }); } catch { /* worked out again next time */ } };
  // everything is handed over, nothing copied
  const give = (opened, data) => tell({ opened, data }, !data ? [] : data.byteLength ? [data] : Object.values(data).flatMap(a => a.buffer ?? []));
  const sign = v => { tell({ busy: 1 }); return v; }, unwrap = async url => { let data = null; try { sign(); const b = await sign(await (await rack()).match(url)).arrayBuffer(); sign(); data = unpack(await flow(b, DecompressionStream)); } catch { /* as good as gone */ } give(url, data); };
  const flat = async ([i, b, box]) => { let data = null; try { data = await flow(b, DecompressionStream); if (box) data = unpack(data); } catch { /* the page tries it itself */ } give(i, data); };
  return m => {
    if (m.wrap) return wrap(m.wrap); if (m.open) return unwrap(m.open); if (m.flat) return flat(m.flat);
    if (m.lanes) lanes = m.lanes;
    if ('room' in m) { full = !m.room; freed?.(); room = freed = null; }
    if (m.stop) {
      for (const f of busy) if (!f.now) { f.off = true; f.stop?.abort(); }
      for (const f of list.splice(0)) if (f.now) list.push(f); else tell({ name: f.name, ok: false });
    }
    if (m.add) {
      const [name, url, h, z] = m.add; if (done.has(name) && !m.again) return tell({ name, ok: true }); // it came while the page was busy and had not heard yet
      const f = [...busy, ...list].find(f => f.name === name && !f.off) ?? { name, url, hash: h, size: z, k: 0 };
      if (!busy.has(f) && !list.includes(f)) list.push(f);
      if (m.now) f.now = true; if (m.next) f.next = true;
      if (m.now || m.next) { const turn = f => f.now ? 0 : f.next ? 1 : 2; list.sort((a, b) => turn(a) - turn(b)); }
    }
    next();
  };
}

// ---- the other end of it. jobs: what is on its way. z: its size, k: how much of it is here, home: becomes true once it is on the shelf, false if it never will be, data: its contents, for whoever waits
const jobs = new Map(), waits = new Map() /* number or address: [who is told, what was asked] */, was = new Set(), late = (n, bad) => Object.assign(new Error(`${n.split('/').pop()} did not arrive. Check the connection and reload.`), { old: bad === 'old' });
let post = null, wide = 6;
// how it is going, for whoever shows it. lost: no line. full: no room. left: files still to come. part: bytes that are here of files that are not complete yet
export const haul = { lost: false, full: '', get left() { return jobs.size; }, get part() { let n = 0; for (const j of jobs.values()) n += Math.min(j.k, j.z); return n; } };
const order = (n, j) => ({ add: [n, full(n), LIST[n][0], j.z], now: !!j.data, next: !!j.next, again: was.has(n) });
// no worker, or one that finds no storage: the same on this page
const alone = () => { post = carrier(heard, unpack); post({ lanes: wide }); for (const [n, j] of jobs) post(order(n, j)); for (const [, m] of waits.values()) post(m); };
const tell = m => {
  if (!post) try {
    const text = `const on=globalThis.caches&&crypto.subtle?(${carrier})((m,l)=>postMessage(m,l??[]),${unpack}):null;if(!on)postMessage({no:1});onmessage=e=>on?.(e.data)`;
    const w = new Worker(URL.createObjectURL(new Blob([text], { type: 'text/javascript' }))); post = m => w.postMessage(m); post({ lanes: wide });
    w.onmessage = e => e.data.no ? alone() : heard(e.data); w.onerror = e => { e.preventDefault(); w.terminate(); alone(); };
  } catch { return alone(); }
  post(m);
};
function heard(m) {
  sign = performance.now(); if (m.busy) return;
  if (m.laid) { S.has.add(m.laid); return learnt('made', { ...learnt('made'), [m.laid]: m.k }); }
  if (m.opened) { mute = false; waits.get(m.opened)?.[0](m.data); return waits.delete(m.opened); }
  if (m.at) for (const [n, k] of m.at) { const j = jobs.get(n); if (j) { j.k = k; j.tick?.(k); } }
  if ('lost' in m) haul.lost = m.lost;
  if (m.full) shed().then(n => { if (!n) haul.full = m.full; post({ room: n }); }); // what an older version left goes first
  const j = jobs.get(m.name); if (!j) return;
  if (m.data) { j.k = j.z; j.tick?.(j.z); j.given = true; return j.give(m.data); }
  if (m.bad && !m.said && j.data && !j.given && j.calm?.()) { j.k = 0; return post(order(m.name, j)); }
  jobs.delete(m.name); if (m.ok) { S.has.add(full(m.name)); was.add(m.name); note(); } j.end(m.ok);
  if (j.data && !j.given) m.bad ? j.fail(late(m.name, m.bad)) : get(m.name, j).then(j.give, j.fail); // it was here before anybody waited, or could not be kept
}
// one file from the network. how, if somebody waits for it: { calm: asked when the line is gone, do they know and go on waiting?; tick: told how many bytes are here }
const ask = (n, how, next) => {
  let j = jobs.get(n); const is = !!j, up = next && !j?.next;
  if (!j) { j = { z: size(n), k: 0 }; j.home = new Promise(r => { j.end = r; }); jobs.set(n, j); }
  if (how) { j.calm = how.calm; j.tick ??= how.tick; j.data ??= new Promise((give, fail) => { j.give = give; j.fail = fail; }); }
  if (up) j.next = true;
  if (!is || up || how && !j.given) tell(order(n, j));
  return j;
};
// Fetches whatever of these is not here yet, to keep it. True once all of it is. next: before everything else that nobody waits for, because somebody may want it soon
export const bring = async (l, next) => {
  await shelf; if (!S) return false; l = [...new Set(l)].filter(n => LIST[n]); if (missing(l).length) await count();
  return !(await Promise.all(missing(l).map(n => ask(n, null, next).home))).includes(false);
};
export const lanes = n => { wide = n; post?.({ lanes: n }); };
// somebody asks for it although there was no room before
export const again = () => { haul.full = ''; post?.({ room: 1 }); };

// without a shelf: straight from the network, and once more if that fails
const fetched = async (n, tick, left = 3) => {
  try {
    const r = await fetch(full(n)), l = []; if (!r.ok) throw new Error(r.status); let k = 0;
    for (let q, rd = r.body.getReader(); !(q = await rd.read()).done;) { l.push(q.value); tick?.(k += q.value.length, +r.headers.get('content-length')); }
    return await new Blob(l).arrayBuffer();
  } catch { if (!--left) throw late(n); await new Promise(r => setTimeout(r, 900)); return fetched(n, tick, left); }
};
const used = new Set();
async function get(n, how = {}) { await shelf; used.add(n); return S && LIST[n] ? await take(full(n)) ?? ask(n, how).data : fetched(n, how.tick); }

// ---- for the rest of the game
const soon = new Map();
// Asks for every file at once and counts the bytes in, so a slow line shows one honest wait instead of a stop at every step. asset() finds them afterwards.
// tick: how far, and if anything has to come over the network, how much of it is here and how much it is. calm: see ask()
export async function fetchAll(names, tick, calm) {
  if (solo()) return; const got = {}; let k = 0, all = 0; names = names.map(n => 'assets/' + n);
  const say = () => { const b = Object.values(got).reduce((s, v) => s + v, 0); tick(all ? Math.min(1, b / all) : k / names.length, b, all); };
  const l = names.map(n => { const p = get(n, { calm, tick: b => { got[n] = b; say(); } }); soon.set(n, p); return p.then(() => { k++; say(); }); });
  await shelf; all = weigh(missing(names)); await Promise.all(l);
}
const b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
export async function asset(name) {
  const el = inside(name); if (el) return b64(el.textContent.trim());
  const n = 'assets/' + name, p = soon.get(n) ?? get(n); soon.delete(n); return p;
}
const look = (flip, size) => ({ premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: flip ? 'flipY' : 'from-image', ...size && { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'high' } });
export async function assetImage(name, flip, size) { return createImageBitmap(new Blob([await asset(name)]), look(flip, size)); }
// Safari unpacks pictures on the page's own thread and then needs long to hand them to the graphics chip. There workers turn them into plain numbers, which it takes at once.
// Sent into a worker as text like the carrier. Told { i, b: the file, how }, it says { i, data, width, height }, or only i if it cannot. Numbers that have been used come back to be thrown away here, where that holds up nobody
function unroll(tell) {
  let c = null;
  return async ({ i, b, how }) => {
    if (b) try {
      const m = await createImageBitmap(b, how), { width, height } = m;
      if (c?.canvas.width !== width || c.canvas.height !== height) { c = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true }); c.globalCompositeOperation = 'copy'; }
      c.drawImage(m, 0, 0); m.close(); const { data } = c.getImageData(0, 0, width, height); tell({ i, data, width, height }, [data.buffer]);
    } catch { tell({ i }); }
  };
}
export const APPLE = /^Apple/.test(globalThis.navigator?.vendor);
const crew = { l: [], on: new Map(), n: 0, rest: 0 };
// a picture without holes for the graphics chip: the bitmap, or in Safari { data, width, height }. Either has to be close()d. One with holes needs assetImage(): a canvas forgets the colour of what cannot be seen
export async function assetPixels(name, flip, size) {
  const b = new Blob([await asset(name)]), how = look(flip, size); if (!APPLE || solo()) return createImageBitmap(b, how); // (a worker of a page opened from the disk may not read a Blob in Safari)
  try {
    if (!crew.l.length) crew.l = Array.from({ length: Math.min(4, Math.max(2, (navigator.hardwareConcurrency || 4) - 1)) }, () => {
      const w = new Worker(URL.createObjectURL(new Blob([`const on=(${unroll})((m,l)=>postMessage(m,l??[]));onmessage=e=>on(e.data)`], { type: 'text/javascript' })));
      w.onmessage = e => { const { i } = e.data; crew.on.get(i)?.(e.data); crew.on.delete(i); }; w.onerror = e => { e.preventDefault(); for (const [i, f] of crew.on) f({ i }); crew.on.clear(); }; return w;
    });
    const i = crew.n++, w = crew.l[i % crew.l.length], m = await new Promise(r => { crew.on.set(i, r); w.postMessage({ i, b, how }); });
    clearTimeout(crew.rest); crew.rest = setTimeout(() => { if (!crew.on.size) for (const w of crew.l.splice(0)) w.terminate(); }, 8000); // until the next city
    if (m.data) return { ...m, close: () => w.postMessage({}, [m.data.buffer]) };
  } catch { /* no such workers here */ }
  return createImageBitmap(b, how);
}
// the worker opens it: something on the shelf, or a file that is here already. As long as it says anything it is waited for: a slow or busy device takes long for a whole city, and working that out anew takes longer still.
// But nobody waits for ever for what can be done on this page as well: six seconds without a word are enough, and once that has happened hardly anybody waits (mute)
// Where the page itself was busy all that time the answer is at the door already: it is let in first
let mute = false, sign = 0; const nap = ms => new Promise(r => setTimeout(r, ms));
const silent = async key => {
  while (waits.has(key)) {
    const left = sign + (mute ? 200 : 6000) - performance.now(), s = sign; await nap(Math.max(left, 100));
    if (left <= 0 && s === sign && waits.has(key)) return void (mute = true);
  }
};
const opened = (key, m) => Promise.race([new Promise(r => { waits.set(key, [r, m]); sign = performance.now(); tell(m); }), silent(key)]);
let files = 0; const flat = (buf, box) => { const i = ++files; return web ? opened(i, { flat: [i, buf, box] }) : null; };
const loose = buf => new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
export const inflate = async buf => await flat(buf) ?? loose(buf);
// a box of arrays: [length of the note][the note: what is where, and meta][the arrays], as tools/pack.mjs writes it. Goes into the worker as text, so it uses nothing from around it
const unpack = buf => {
  const TA = { Float32Array, Int8Array, Uint8Array, Int16Array, Uint16Array, Uint32Array };
  const n = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), out = { meta };
  for (const [k, d] of Object.entries(meta.arrays)) out[k] = new TA[d.t](buf.slice(4 + n + d.o, 4 + n + d.o + d.n * TA[d.t].BYTES_PER_ELEMENT));
  return out;
};
const packed = ({ meta, ...l }) => {
  const arrays = {}, parts = []; let o = 0; for (const k in l) { const b = l[k].byteLength, gap = -b & 3; arrays[k] = { t: l[k].constructor.name, o, n: l[k].length }; parts.push(l[k], new Uint8Array(gap)); o += b + gap; }
  const t = new TextEncoder().encode(JSON.stringify({ ...meta, arrays })), n = t.length + 3 & ~3, h = new Uint8Array(4 + n).fill(32); new DataView(h.buffer).setUint32(0, n, true); h.set(t, 4); return new Blob([h, ...parts]);
};
export async function assetPack(name) { const b = await asset(name); return await flat(b, true) ?? unpack(await loose(b)); }
// what takes long to work out, as this device kept it, or null. The key says what it depends on, the release is added here
const spot = key => full('made/' + key) + '?v=' + CODE;
export async function had(key) {
  await shelf; const u = spot(key); if (!S || S.sure && !S.has.has(u)) return null;
  const d = await opened(u, { open: u }); if (!d) S.has.delete(u); return d ?? null;
}
// puts it away for the next time: { meta, name: typed array, ... }
export const keep = (key, o) => { if (S) tell({ wrap: [spot(key), packed(o)] }); };
// how many bytes that takes
export const extra = () => Object.values(learnt('made') ?? {}).reduce((a, b) => a + b, 0);
// how many bytes of everything are kept here
export const holds = () => { const l = Object.keys(LIST); return weigh(l) - weigh(missing(l)) + extra(); };
// both in one: read, or worked out now and kept
export async function made(key, make) { let o = await had(key); if (!o) keep(key, o = await make()); return o; }
// Small things this version of the game has found out about this device: read with one argument (null if there is nothing yet), noted with two
export const learnt = (key, v) => {
  let all = null; if (LIST) try { all = JSON.parse(localStorage.getItem('halyard.device')); } catch { /* found out anew every time */ }
  if (all?.code !== CODE) all = { code: CODE };
  if (v === undefined) return all[key] ?? null;
  all[key] = v; if (LIST) try { localStorage.setItem('halyard.device', JSON.stringify(all)); } catch { /* the same */ }
  return v;
};
// a walkthrough clip as something a <video> can play
export async function clip(name, tick) {
  const n = `clips/${name}.mp4`; return URL.createObjectURL(new Blob([await get(n, { tick: (k, all = size(n)) => all && tick(Math.min(1, k / all)) })], { type: 'video/mp4' }));
}

// ---- all of it
export const clips = () => Object.keys(LIST ?? {}).filter(n => n.startsWith('clips/'));
// Every file this device can ever need, the clips aside. small: the smaller of the two sizes most pictures come in (materials() in world/textures.js), lean: a phone or tablet.
// First the pictures to choose by, then what all cities share, last what belongs to one of them or to a hero. Some are needed in both sizes: the ground of the four lands takes those small on a computer as well (Land.ground)
export const both = k => /^(grass|bark|dirt|gravel)$/.test(k);
export const everything = (small, lean) => {
  const rank = n => /\/(pick|map)_/.test(n) ? 0 : /\/(land|h)_/.test(n) ? 2 : 1, two = n => LIST[n.replace(/\.webp$/, '2.webp')] && n.endsWith('.webp');
  return Object.keys(LIST ?? {}).filter(n => n.startsWith('assets/') && !(lean ? /land_\w+_c\.webp/ : /land_\w+_cs\.webp/).test(n) && (small ? !n.endsWith('2.webp') : !two(n) || both(n.slice(7).split('_')[0])))
    .sort((a, b) => rank(a) - rank(b));
};
// takes away what this version has no use for, and says how much that was. page: its page is on the shelf as well. The page of an older version would not start without its files
const shed = async page => {
  await count(); const good = new Set([...Object.keys(LIST), ...page ? ['./'] : []].map(full)), old = [...S.has].filter(u => !good.has(u) && !(u.includes('/made/') && u.endsWith('?v=' + CODE)));
  for (const u of old) { S.has.delete(u); await S.c.delete(u).catch(() => { }); } return old.length;
};
// Once the title is up, and again when everything has arrived (all): puts the code and, last of all, the page itself next to the files, and from then on the game starts without a connection (sw.js hands them out).
// An older version that is still here stays the one that starts like that until the new one is complete. Only then does what it left behind go. Gives how many bytes are kept here, 0 if it cannot start from them
export async function settle(all) {
  await shelf; if (!S) return 0; await count(); const here = full('./'), code = full('game.js');
  try {
    if (await bring(['game.js', 'licenses.txt', ...used]) && (all || !S.has.has(here))) {
      const r = await fetch(here, { cache: 'no-cache' }), t = await r.text();
      if (r.ok && t.includes(code.split('/').pop())) {
        await lay(here, t, 'text/html; charset=utf-8'); if (all) await shed(true);
      }
    }
  } catch { /* no connection: what is here stays as it is */ }
  return S.has.has(here) && S.has.has(code) ? holds() : 0;
}
// gives all the room back. What is in use now stays in memory
export async function clear() {
  await shelf; if (!S) return; await count(); post?.({ stop: 1, room: 1 }); haul.full = '';
  for (let l; (l = [...S.has]).length;) { S.has.clear(); await Promise.all(l.map(u => S.c.delete(u).catch(() => { }))); } // again if something has just come in
  learnt('made', {}); note();
}
