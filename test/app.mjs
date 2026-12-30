// node test/app.mjs [part...]   Builds dist/web and comes to it the way players do, each part with a browser of its own that remembers. BROWSER=webkit: Safari's engine. KEEP=1: dist/web is taken as it is.
// computer: everything arrives once, the second start asks for nothing, the third has no connection and goes through all five cities, an update fetches only what changed, and one that breaks off leaves the old version working.
// line: it breaks off and comes back, the page is loaded again in the middle, "Play now" with a gamepad. slow: a slow line is asked about first, then the settings fetch everything and give the room back.
// home: a phone, from the home screen, with every city, hero and clip on board. room: a device that is full, and browsers that keep nothing or lose it. app: the buttons that install it.
// busy: a device with far too much to do, which needs long to look at what it has. That is waited for, and nothing is fetched or worked out a second time.
// release: from the published version (what is on origin/main, or OLD=<a revision, or the folder of a dist/web>) to this one, with a line that breaks in the middle, and with a network that still hands out parts of the version before.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { kind, loud, open, visitor } from './browser.mjs';
const only = process.argv.slice(2), nap = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));
if (!process.env.KEEP) execFileSync('node', ['tools/build.mjs']);
fs.mkdirSync('shots', { recursive: true });

// ---- dist/web as a server on this computer. rate: how many MB a second the line carries, 0: as many as it can. gone: a file that does not come. log: what was asked for
// odd: what comes in place of a file, and how many times
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.mp4': 'video/mp4', '.txt': 'text/plain' };
const folder = d => new Map(fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => { const p = path.join(f.parentPath, f.name); return ['/' + path.relative(d, p).replaceAll('\\', '/'), fs.readFileSync(p)]; }));
const fresh = folder('dist/web'), site = new Map(fresh), net = { up: true, rate: 0, gone: null, log: [], free: 0, odd: new Map() }, become = m => { site.clear(); for (const [n, d] of m) site.set(n, d); };
// the version before, built from what is in the repository. null: there is none
const before = () => {
  const old = process.env.OLD || 'origin/main'; if (fs.existsSync(path.join(old, 'index.html'))) return folder(old);
  const to = fs.mkdtempSync(path.join(os.tmpdir(), 'halyard-old-')), run = (c, l, o) => execFileSync(c, l, { stdio: ['ignore', 'pipe', 'ignore'], ...o });
  try { const tar = path.join(to, 'all.tar'); run('git', ['archive', '-o', tar, old]); run('tar', ['-xf', tar, '-C', to]); fs.symlinkSync(path.resolve('node_modules'), path.join(to, 'node_modules')); run('node', ['tools/build.mjs'], { cwd: to }); return folder(path.join(to, 'dist/web')); }
  catch { return null; } finally { fs.rmSync(to, { recursive: true, force: true }); }
};
const srv = http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x').pathname, n = u === '/' ? '/index.html' : u, o = net.odd.get(n), d = o && o[1]-- > 0 ? o[0] : site.get(n);
  if (!net.up || n === net.gone) return q.socket.destroy();
  net.log.push(n);
  // as on GitHub Pages the browser may use the code it just got a second time. Nothing else may come from its own cache here, or that would hide a mistake
  s.writeHead(d ? 200 : 404, { 'content-type': TYPE[path.extname(n)] ?? 'application/octet-stream', 'content-length': d?.length ?? 0, 'cache-control': n === '/game.js' ? 'max-age=600' : 'no-store' });
  if (!d || !net.rate) return s.end(d);
  for (let i = 0; i < d.length && !s.destroyed; i += 65536) {
    const c = d.subarray(i, i + 65536); s.write(c); if (net.rate) { net.free = Math.max(net.free, Date.now()) + c.length / net.rate / 1000; await nap(net.free - Date.now()); }
  }
  s.end();
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}/`, cut = () => { net.up = false; srv.closeAllConnections(); };
const files = () => net.log.filter(n => /^\/(assets|clips)\//.test(n) && !/\/icon/.test(n)), twice = l => l.filter((n, i) => l.indexOf(n) !== i), mb = l => l.reduce((s, n) => s + site.get(n).length, 0) / 1e6;
// a new version in which these files are different. Pictures only: a byte more at their end does them no harm
const sum = d => createHash('sha256').update(d).digest('hex').slice(0, 10), full = d => createHash('sha256').update(d).digest('base64'), update = (...l) => {
  const was = site.get('/game.js'); let js = was.toString();
  for (const n of l) { const a = site.get(n), b = Buffer.concat([a, Buffer.from(' ')]); js = js.replace(sum(a), sum(b)); site.set(n, b); }
  site.set('/index.html', Buffer.from(site.get('/index.html').toString().replace(sum(was), sum(js)).replace(full(was), full(js)))); site.set('/game.js', Buffer.from(js));
};

// ---- somebody who comes to it
let bad = 0; const ok = (v, t) => { if (!v) bad++; console.log(`  ${v ? 'ok  ' : 'FAIL'} ${t}`); return v; }, b = await open();
const PC = { viewport: { width: 1280, height: 720 } }, PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };
// line: what the browser says about its connection. home: opened from the home screen of an iPhone, or not. app: installed on a computer. js: something else to do before the page begins. fine: what the page may complain about
const guests = new Set(), visit = async (o, { line, home, app, js, fine } = {}) => {
  const c = await visitor(b, o), p = await c.newPage(); guests.add(c); Object.assign(net, { up: true, rate: 0, gone: null, log: [], free: 0, odd: new Map() });
  line ??= kind === 'chrome' ? { effectiveType: '4g', saveData: false } : null; // a computer that has much to do looks to Chrome like a slow line, and then the game asks and nobody answers
  if (line) await c.addInitScript(v => { Object.defineProperty(Navigator.prototype, 'connection', { get: () => v, configurable: true }); }, line);
  await c.addInitScript(() => { const W = window.Worker; window.Worker = class extends W { postMessage(m, l) { if (m?.wrap) (window.__made ??= []).push(m.wrap[0].replace(/.*made.|[?].*/g, '')); super.postMessage(m, l ?? []); } }; }); // what has been worked out and is put away
  if (home !== undefined) await c.addInitScript(v => { Object.defineProperty(Navigator.prototype, 'standalone', { get: () => v }); }, home);
  if (app) await c.addInitScript(() => { const m = matchMedia.bind(window); window.matchMedia = q => /standalone/.test(q) ? { matches: true, addEventListener() { } } : m(q); });
  if (js) await c.addInitScript(js);
  p.on('pageerror', e => ok(false, 'error on the page: ' + e.message)); p.on('console', m => { if (loud(m) && !/Failed to load resource|due to access control|net::|ServiceWorker|service worker|Context is stopped|I\/O read operation failed/i.test(m.text()) /* the last two: Safari's engine, when a page is loaded anew while the storage is still at work */ && !fine?.test(m.text())) ok(false, 'said: ' + m.text().slice(0, 300)); });
  const G = s => p.evaluate(`(()=>{ const G=window.__game; return (${s}); })()`), until = (s, ms = 90000) => p.waitForFunction(`(()=>{ const G=window.__game; return !!(${s}); })()`, null, { timeout: ms, polling: 60 });
  const press = s => o.hasTouch ? p.tap(s) : p.click(s), shot = n => p.screenshot({ path: `shots/app_${kind}_${n}.jpg`, type: 'jpeg', quality: 85 }), says = () => G(`G.ui.stock.el?.querySelector('.txt').innerText.replace(/\\n+/g,' | ')`);
  const me = { c, p, G, until, press, shot, says,
    // the first page: who to be. n: which of the five
    pick: async (n = 0) => { await until(`G?.ui?.m==='pick'`, 20000); await nap(400); if (n) { await G(`G.ui.pick.to(${n})`); await nap(200); } await press('#pick [data-a=go]'); },
    title: async t => { const t0 = Date.now(); await until(`G?.mode==='title' || /^(?!A new version)/.test(document.querySelector('#load.bad p')?.textContent ?? 'A new version')`).catch(async () => { throw new Error(`${t}: no title after ${((Date.now() - t0) / 1000).toFixed(0)} s, it stands at "${await p.textContent('#load p')}", ${await says()}`); }); const good = await G(`G.mode==='title'`); ok(good, `${t}: title after ${((Date.now() - t0) / 1000).toFixed(1)} s`); if (!good) throw new Error(await p.textContent('#load p')); },
    // everything there is for this device has arrived, films too. Gives how many MB
    whole: async (ms = 60000) => { await until(`G.ui.app.size>0 && !G.ui.stock.up && G.ui.app.room.fetch===null`, ms).catch(() => { }); return G('G.ui.app.size/1e6'); },
    // what the game asks for on this device, and what of it is not kept
    short: () => p.evaluate(async () => { const G = window.__game, has = new Set((await (await caches.open('halyard')).keys()).map(q => new URL(q.url).pathname.slice(1))); return G.files().map(n => 'assets/' + n).filter(n => !has.has(n)); }),
    kept: () => p.evaluate(async () => (await (await caches.open('halyard')).keys()).map(q => q.url.slice(location.href.length))) };
  return me;
};
const parts = {
  async computer() {
    net.rate = 40; const { c, p, G, until, title, pick, whole, short, kept, shot, says, press } = await visit(PC); net.rate = 40;
    await p.goto(url); await until(`G?.ui?.m==='pick'`, 20000); await nap(700); ok(/Fetching everything, once: \d+ of \d+ MB/.test(await G(`document.querySelector('#pick .got')?.textContent`)), 'it begins to arrive while a hero is chosen');
    await pick(); await until(`G.ui.stock.up`, 9000).catch(() => { }); await nap(900); const t = await says(); ok(/NEW MERIDIAN.*\d+ of \d+ MB.*Only once/i.test(t ?? ''), `the page says how far it is: ${t?.split(' | ').slice(1, 4).join(' | ')}`); await shot('page');
    await title('first visit'); ok(!(await short()).length || await G('G.ui.stock.up'), 'before the game begins every city and hero is here'); const n = files().filter(f => !/clips/.test(f));
    const small = n.filter(f => /\.webp$/.test(f) && site.has(f.replace('.webp', '2.webp')) && !/grass|bark|dirt|gravel/.test(f)) /* those are layers of the ground, a stack of smaller pictures */; ok(!twice(n).length && !small.length, `${n.length} files, ${mb(n).toFixed(0)} MB, each once, the large pictures only ${[...twice(n), ...small].join(' ')}`);
    net.rate = 0; const z = await whole(); ok(z > 100 && !twice(files()).length, `then the films arrive: ${await G('G.ui.app.note')}`);
    net.log = []; await p.reload(); await title('second visit'); await nap(1500); ok(!files().length && !net.log.includes('/game.js'), 'nothing is downloaded again, only ' + [...new Set(net.log)].join(' ')); await p.reload(); await title('third visit'); await nap(1500); const anew = await p.evaluate(() => window.__made ?? []); ok(!anew.length, 'and nothing is worked out again ' + anew.join(' '));
    cut(); await p.reload(); await title('without a connection'); await until('G.ui.app.size>0', 15000).catch(() => { }); ok(await G('G.ui.app.size') > 100e6, 'and it knows that it can'); await p.keyboard.press('Enter'); await until(`G.mode==='play' && !G.busy`); ok(true, 'it plays');
    for (const [who, where] of [['isobar', 'hanlu'], ['curfew', 'carillon'], ['orrery', 'valdorne'], ['noontide', 'ravipura'], ['halyard', 'meridian']]) { const t0 = Date.now(), there = await G(`G.cross('${where}',{hero:'${who}'})`); ok(there && await G(`G.here.id==='${where}' && G.mode==='play'`), `on to ${where} without a connection, ${((Date.now() - t0) / 1000).toFixed(1)} s`); }
    net.up = true; update('/assets/leaves.webp'); net.log = []; await p.reload(); await title('after a small update'); await until(`G.ui.app.size>0`); await nap(600); const l = await kept();
    ok([...new Set(files())].join() === '/assets/leaves.webp', 'only what changed is fetched: ' + files().join(' ')); ok(l.filter(u => /leaves|^game\.js/.test(u)).length === 2 && l.includes(''), `what is old is gone, ${l.length} things are kept`); ok(!await G('G.ui.stock.el'), 'without a page of its own');
    const big = [...site.keys()].filter(f => /_[cn]2\.webp$/.test(f)).slice(0, 14); update(...big); net.rate = 12; net.gone = big[9]; net.log = []; await p.reload(); await until('G?.ui?.stock?.up', 20000); await nap(1200); ok(/What is new since the last time/.test(await says()), `a large one says what it is: ${(await says()).split(' | ').slice(3, 5).join(' | ')}`); await shot('new');
    cut(); await until(`/No connection/.test(document.querySelector('#stock .mb').textContent)`, 30000); ok(true, 'it notices that the line is gone'); await p.reload(); await title('and the version before it still starts'); await nap(500);
    net.up = true; net.rate = 0; net.gone = null; const had = new Set(await kept()); net.log = []; await p.reload(); await title('with the line back, the new one'); await until(`G.ui.app.size>0`); await nap(900); ok(files().length < big.length && !twice(files()).length, `goes on where it stopped: ${files().length} of ${big.length} files were missing, ${had.size} things were here`); await c.close();
  },
  async line() {
    const { c, p, G, until, title, pick, short, shot, says, whole } = await visit(PC, { js: () => { const g = window.GP = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [g]; } });
    net.rate = 14; await p.goto(url); await pick(1); await until('G.ui.stock.up', 9000); await nap(1500); cut(); await until(`/No connection/.test(document.querySelector('#stock .mb').textContent)`, 40000); await nap(300); await shot('lost'); ok(await p.isVisible('#stock [data-a=back]'), `the line is gone: ${(await says()).split(' | ').slice(3).join(' | ')}`);
    net.up = true; await until(`/ of \\d+ MB/.test(document.querySelector('#stock .mb').textContent)`, 20000); ok(true, 'it goes on by itself when the line is back'); await nap(1500); const had = new Set(files()); await p.reload(); await until('G?.ui?.stock?.up', 20000); await nap(300); const again = twice(files()).filter(n => had.has(n));
    ok(again.length < 14, `loaded again in the middle it goes on where it was: ${had.size} files had been asked for, ${again.length} of them are asked for once more`);
    await until(`document.querySelector('#stock [data-a=now]')`); await shot('ready'); ok(/HANLU|Hanlu/.test(await G(`document.querySelector('#stock .say').textContent`)), `the chosen city is ready first: ${(await says()).split(' | ')[3]}`);
    await G(`void (window.GP.buttons[0]={pressed:true,value:1})`); await nap(120); await G(`void (window.GP.buttons[0]={pressed:false,value:0})`); const left = (await short()).length; await title('"Play now" with the gamepad'); ok(left > 0, `it starts while ${left} files are still to come`);
    await p.keyboard.press('Enter'); await until(`G.mode==='play' && !G.busy`); net.rate = 0; await whole(); ok(!(await short()).length, 'they arrive behind the game'); ok(await G('G.set.stock===undefined'), 'and the next time nobody is asked anything'); await c.close();
  },
  async slow() {
    const { c, p, G, until, title, pick, press, shot, says, whole, short, kept } = await visit(PHONE, { line: { effectiveType: '3g', saveData: false } });
    net.rate = .45; /* the code itself has to come in slowly, too */ await p.goto(url); await until(`G?.ui?.m==='pick'`, 20000); await nap(1200); ok(!files().some(f => !/pick_|map_|woff2/.test(f)), 'on a slow line nothing of a city comes before it has been chosen'); net.rate = 0; await pick(2); await until(`document.querySelector('#stock [data-a=one]')`, 30000); await nap(400); await shot('ask'); ok(/slow, or paid by the megabyte/.test(await says()), `it asks once: ${(await says()).split(' | ').slice(3).join(' | ')}`);
    await press('#stock [data-a=one]'); await title('"Only Carillon"'); await nap(1500); const one = mb(files()); ok(!files().some(f => /land_(hanlu|valdorne|ravipura)|h_(isobar|orrery|noontide)|clips/.test(f)), `only what Carillon needs: ${one.toFixed(0)} MB`);
    net.log = []; await p.reload(); await title('second visit'); await nap(1200); ok(!files().length && !await G('G.ui.stock.el'), 'it does not ask again, and nothing is fetched again');
    await press('#title [data-a=set]'); await until(`document.querySelector('[data-z=fetch]')`, 9000); await nap(600); await p.locator('[data-z=fetch]').scrollIntoViewIfNeeded(); await shot('set1'); ok(/\d+ of \d+ MB/.test(await p.textContent('[data-z=fetch]')), 'the settings say what is here: ' + await p.textContent('[data-z=fetch]')); await press('[data-z=fetch]');
    { const z = await whole(120000), miss = await short(), two = twice(files()); ok(z > 80 && !miss.length && !two.length, `and fetch the rest: ${await G('G.ui.app.note')} ${miss.length ? 'missing: ' + miss.slice(0, 5).join(' ') : ''} ${two.length ? two.length + ' came twice: ' + two.slice(0, 5).join(' ') : ''}`); } await nap(700); ok(!await p.isVisible('[data-z=fetch]'), 'then that row is gone'); await shot('set2');
    await press('[data-z=free]'); await nap(200); ok(/Press again/.test(await p.textContent('[data-z=free]')), 'giving the room back asks once more'); await press('[data-z=free]'); let l; for (let i = 0; i < 40 && (l = await kept()).length; i++) await nap(500); ok(!l.length, `everything is off the device again, ${l.length} things are left`);
    net.log = []; await p.reload(); await title('the next visit'); await nap(1500); ok(Math.abs(mb(files()) - one) < 8, `fetches what this city needs and no more: ${mb(files()).toFixed(0)} MB`); await c.close();
    { const { c, p, G, until, pick } = await visit(PC, { line: { effectiveType: '3g', saveData: false } }); await p.goto(url); await pick(1); await until('G.ui.stock.up', 9000); await nap(500); ok(!await G('G.ui.stock.ask'), 'a fast line that the browser takes for a slow one is not asked about'); await c.close(); }
  },
  async home() {
    const { c, p, G, until, title, pick, press, shot, whole, short } = await visit(PHONE, { home: true }); net.rate = 25;
    await p.goto(url); await pick(4); await until('G.ui.stock.up', 9000).catch(() => { }); await nap(800); await shot('phone'); ok(!await p.isVisible('#max'), 'no button for full screen'); await title('first start'); ok(!(await short()).length && !files().some(f => /2\.webp/.test(f)), `everything is here before it begins, the small pictures only: ${mb(files().filter(f => !/clips/.test(f))).toFixed(0)} MB`); net.rate = 0;
    ok(!await p.isVisible('#title [data-a=install]'), 'no button to install it'); await press('#title [data-a=set]'); await nap(300); ok(!await p.isVisible('[data-z=install]') && await p.isVisible('[data-z=paste]'), 'nor in the settings, but the one that takes over progress'); await press('#bk'); await nap(400);
    const n = [...site.keys()].filter(f => /clips.*mp4/.test(f)).length; await whole(120000); ok(files().filter(f => /clips/.test(f)).length === n && !twice(files()).length, `every city, hero and clip is on board: ${await G('G.ui.app.note')}`);
    cut(); await p.reload(); await title('without a connection'); await press('#title [data-a=tips]'); await nap(300); await press('.go[data-v]'); await until('G.ui.tips.v.currentTime>.3', 45000); ok(true, 'a clip plays'); await c.close();
  },
  async room() {
    if (kind === 'chrome') {
      const { c, p, G, until, title, pick, shot, press } = await visit(PC); const t = await c.newCDPSession(p); await t.send('Storage.overrideQuotaForOrigin', { origin: url.slice(0, -1), quotaSize: 24e6 }); net.rate = 40;
      await p.goto(url); await pick(3); await until(`/no room/.test(document.querySelector('#stock .mb')?.textContent) || G.mode==='title'`); await shot('full'); if (await G(`G.mode!=='title'`)) ok(await G(`/no room for everything/.test(document.querySelector('#stock .mb')?.textContent)`), 'a full device is told so'); /* the city may be ready before that */ await title('and plays all the same'); net.rate = 0;
      await p.keyboard.press('Enter'); await until(`G.mode==='play' && !G.busy`); await G(`G.setMode('pause')`); await G('G.ui.open(G.ui.tabs?.length?G.ui.tabs.length-1:0)').catch(() => { }); ok(await G(`G.cross('hanlu')`), 'another city is fetched when somebody goes there'); net.log = []; await p.reload(); await title('second visit'); ok(true, `${files().length} files had to come again`); await c.close();
    }
    { const { c, p, title, pick, G } = await visit(PC, { js: () => { delete window.caches; Object.defineProperty(window, 'caches', { get: () => undefined }); } }); await p.goto(url); await pick(); await title('a browser that keeps nothing'); ok(!await G('G.ui.stock.el') && !twice(files()).length && !await G('G.ui.app.size'), 'starts like before, with what the city needs: ' + mb(files()).toFixed(0) + ' MB'); await c.close(); }
    { const { c, p, title, pick, G, until, whole, short } = await visit(PC); await p.goto(url); await pick(); await title('a browser that clears up'); await whole(); await p.evaluate(() => caches.delete('halyard')); net.log = []; await p.reload(); await title('the next visit'); await whole(); ok(!(await short()).length, `fetches it anew: ${mb(files()).toFixed(0)} MB`); await c.close(); }
  },
  async busy() {
    // once the test says so, counting the storage takes 25 s, and what was worked out before comes 9 s late, with a sign of life every second
    const { c, p, G, until, title, pick, whole } = await visit(PC, { js: () => {
      if (!localStorage.getItem('test.late')) return; const { keys } = Cache.prototype, W = window.Worker; Cache.prototype.keys = async function () { await new Promise(r => setTimeout(r, 25000)); return keys.call(this); };
      window.Worker = class extends W { set onmessage(f) { super.onmessage = e => { if (typeof e.data?.opened !== 'string') return f(e); let n = 9; const t = setInterval(() => { if (n--) return f({ data: { busy: 1 } }); clearInterval(t); f(e); }, 1000); }; } };
    } });
    const away = () => until(`window.__made?.length && Object.keys(JSON.parse(localStorage.getItem('halyard.device')).made ?? {}).length>=window.__made.length`, 120000); // all that was worked out is on the shelf
    await p.goto(url); await pick(); await title('first visit'); await whole(); await away(); await G(`localStorage.setItem('test.late','1')`);
    update('/assets/leaves.webp'); net.log = []; await p.reload(); await title('after an update, and the storage takes 25 s to count'); ok([...new Set(files())].join() === '/assets/leaves.webp', `only what changed is fetched: ${files().length} file(s)`);
    await whole(); await away(); net.log = []; await p.reload(); await title('the next visit, and everything kept comes 9 s late'); await nap(1500); const made = await p.evaluate(() => window.__made ?? []); ok(!made.length && !files().length, 'nothing is worked out or fetched again ' + made.join(' ')); await c.close();
  },
  async release() {
    const was = before(); if (!was || sum(was.get('/game.js')) === sum(fresh.get('/game.js'))) return ok(true, 'there is no other version to come from'); const mine = sum(fresh.get('/game.js')), theirs = sum(was.get('/game.js'));
    const { c, p, G, until, title, pick, whole, kept, says, shot } = await visit(PC), code = p => p.evaluate(() => document.querySelector('script[src*="game.js"]').src.split('?v=')[1]);
    become(was); await p.goto(url); await pick(); await title('the version before'); for (let n = -1; n !== net.log.length;) { n = net.log.length; await nap(2500); } await p.keyboard.press('Enter'); await until(`G.mode==='play' && !G.busy`); await G('void G.save.gain(77)'); const there = new Set(await kept());
    become(fresh); net.log = []; net.rate = 12; await p.goto(url); await until('G?.ui?.stock?.up', 20000); await nap(3500); ok(/What is new since the last time/.test(await says()), `then this one is there: ${(await says()).split(' | ').slice(3, 5).join(' | ')}`); await shot('release');
    cut(); await p.reload(); await title('the line breaks in the middle of it, and the version before starts'); ok(await code(p) === theirs, 'its own code in its own page');
    net.up = true; net.rate = 0; await nap(300); await p.reload(); await title('with the line back, this version'); ok(await code(p) === mine, 'its own code in its own page'); await whole(); await nap(500); const l = await kept(), all = [...new Set(files())], again = all.filter(n => there.has(n.slice(1) + '?v=' + sum(site.get(n))));
    ok(!again.length, `only what has changed was fetched: ${all.length} files, ${mb(all).toFixed(0)} MB, ${again.length} of them had been here`); const old = l.filter(u => { const [n, v] = u.split('?v='); return n && v !== (n.startsWith('made/') ? mine : sum(fresh.get('/' + n) ?? '')); }); ok(!old.length && l.includes(''), `nothing of the version before is left, ${l.length} things are kept ${old.slice(0, 5).join(' ')}`); ok(await G('G.save.all.xp') === 77, 'progress is where it was');
    cut(); await p.reload(); await title('without a connection'); ok(await code(p) === mine, 'its own code in its own page'); await c.close();
    for (const [n, d, k, t] of [['/index.html', was.get('/index.html'), 1, 'the page'], ['/game.js', was.get('/game.js'), 1, 'the code'], ['/assets/leaves.webp', Buffer.from('something else'), 7 /* asked for three times ahead, then three times by the game */, 'a picture']]) {
      const { c, p, title, pick } = await visit(PC, { fine: /digest|integrity|did not arrive/i }); net.odd.set(n, [d, k]); await p.goto(url); await nap(600); await pick().catch(() => { }) /* chosen before it begins anew */; await title(`somebody new, and the network still has ${t} of the version before`); ok(await code(p) === mine && net.odd.get(n)[1] < 0, 'its own code in its own page'); await c.close();
    }
  },
  async app() {
    { const { c, p, G, title, pick, whole } = await visit(PC); await p.goto(url); await pick(); await title('computer'); await whole();
      await G(`(()=>{ const e=new Event('beforeinstallprompt',{cancelable:true}); e.prompt=()=>{ window.asked=1; }; e.userChoice=Promise.resolve({outcome:'accepted'}); window.dispatchEvent(e); window.held=e.defaultPrevented; })()`); ok(await p.isVisible('#title [data-a=install]') && await G('window.held'), 'when the browser offers to install it, the title has a button for that');
      await p.click('#title [data-a=install]'); await nap(100); ok(await G('window.asked===1') && !await p.isVisible('#title [data-a=install]'), 'which asks the browser and goes away'); await c.close(); }
    { const { c, p, G, title, pick, press, shot } = await visit(PHONE, { home: false }); await p.goto(url); await pick(); await title('iPhone, in the browser'); await press('#title [data-a=install]'); await nap(300); ok(await p.isVisible('#add') && /Share menu/.test(await p.textContent('#add')), 'the button explains the Share menu'); await shot('sheet'); await p.tap('#add button:last-child'); await nap(300); ok(!await p.isVisible('#add'), 'and closes'); await c.close(); }
  } };
for (const [n, f] of Object.entries(parts)) { if (only.length && !only.includes(n)) continue; const t0 = Date.now(); console.log(`${n} (${kind})`); become(fresh); try { await f(); } catch (e) { ok(false, e.message.slice(0, 900)); } for (const c of guests) await c.close().catch(() => { }); guests.clear(); /* whoever is still there after a mistake would go on fetching */ console.log(`  ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
await b.close(); srv.close(); srv.closeAllConnections(); console.log(bad ? `${bad} problem(s)` : 'no problems'); process.exit(bad ? 1 : 0);
