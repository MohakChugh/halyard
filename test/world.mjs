// node test/world.mjs [touch] [hero ...]   from place to place on one page (G.cross in main.js): every hero through all five of them, a few seconds of play in each.
// No error, no page loaded anew, no land in memory but the one that is open (alive; Safari tidies up when it likes), and at the end everything the graphics chip and the page hold is where it was after the first round (compiled shaders: where it was before the last three). BROWSER=webkit for Safari's engine, SLOW=1 with the times of every step
import { open, serve, loud, port, kind } from './browser.mjs';
const LANDS = ['meridian', 'hanlu', 'carillon', 'valdorne', 'ravipura'], HEROES = ['halyard', 'isobar', 'curfew', 'orrery', 'noontide'], VEILS = ['cloud', 'fog', 'tunnel', 'plain'];
const args = process.argv.slice(2), touch = args.includes('touch'), who = HEROES.filter(h => args.includes(h)), team = who.length ? who : HEROES, srv = await serve(port, '--dev'), b = await open({});
let bad = 0, loads = 0; const err = [], ok = (w, c, x = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${w} ${x}`); };
const p = await (await b.newContext(touch ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, ...(kind !== 'firefox' && { isMobile: true }) } : { viewport: { width: 960, height: 540 } })).newPage();
const cdp = kind === 'chrome' && await p.context().newCDPSession(p), G = js => p.evaluate(js), wait = ms => p.waitForTimeout(ms);
p.on('pageerror', e => err.push(e.stack?.slice(0, 500) || e.message)); p.on('console', m => { if (loud(m) && !/404/.test(m.text())) err.push(m.text().slice(0, 400)); }); p.on('framenavigated', f => { if (f === p.mainFrame()) loads++; });

// what the chip and the page hold. heap: MB, with the code that the browser has made ready. out: MB in lists of plain numbers. things: how many objects there are at all. alive: how many of the places visited so far are still in memory, the present one included. kids: what hangs in the scenes. lost: shapes that main memory has let go of although the chip never got them: no picture at all as soon as one comes into view
const count = async () => {
  if (cdp) for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); else await p.evaluate(async () => { for (let i = 0; i < 6; i++) { try { new ArrayBuffer(2 ** 31); } catch { /* it only has to tidy up */ } await new Promise(r => setTimeout(r, 60)); } });
  const r = await p.evaluate(() => { const G = window.__game, { P } = G, i = P.r.info; let lost = 0, kids = 0; for (const s of [P.scene, P.shadow, P.env, P.fx, P.over]) kids += s.children.length, s.traverse(({ geometry: g }) => { if (g && [...Object.values(g.attributes), g.index].some(a => a?.array === null && !a.up)) lost++; }); return { lost, kids, geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs.length, alive: window.been.filter(w => w.deref()).length, page: document.querySelectorAll('*').length }; });
  if (cdp) {
    const u = await cdp.send('Runtime.getHeapUsage'), objectGroup = 'count', { result } = await cdp.send('Runtime.evaluate', { expression: 'Object.prototype', objectGroup }), { objects } = await cdp.send('Runtime.queryObjects', { prototypeObjectId: result.objectId, objectGroup });
    r.heap = Math.round(u.usedSize / 1e6); r.out = Math.round(u.backingStorageSize / 1e6); r.things = (await cdp.send('Runtime.callFunctionOn', { objectId: objects.objectId, functionDeclaration: 'function () { return this.length; }', returnByValue: true })).result.value; await cdp.send('Runtime.releaseObjectGroup', { objectGroup });
  } return r;
};
// a few seconds with everything the hands have. Nobody has to get anywhere: it must only never fail
const play = async () => {
  const k = p.keyboard; await k.down('KeyW'); await k.press('Space', { delay: 60 }); await k.down('ShiftLeft'); await wait(900); await k.press('KeyQ', { delay: 60 }); await k.press('KeyE', { delay: 60 }); await wait(300); await k.up('ShiftLeft');
  await k.press('KeyR', { delay: 60 }); await k.press('KeyG', { delay: 60 }); await k.down('KeyV'); await wait(700); await k.up('KeyV'); await k.press('KeyH', { delay: 60 }); await wait(300); await k.up('KeyW');
  return G(`(()=>{ const G=window.__game, S=G.S; return Number.isFinite(S.p.x+S.p.y+S.p.z+S.v.x+S.v.y+S.v.z) && G.mode==='play'; })()`);
};
// with a veil as at the border, flying in from the west; without one as from the menu. Every time just as somebody is being moved in the dark (G.warp): the picture has to open again
const go = async (land, hero, veil) => p.evaluate(async ([land, hero, veil]) => {
  const t = performance.now(); let last = t, hang = 0, on = true; const tick = () => { const n = performance.now(); hang = Math.max(hang, n - last); last = n; if (on) setTimeout(tick); }; tick();
  const how = veil ? { hero, veil, at: [-1e5, 260, 200], yaw: Math.PI / 2, turn: 0, pitch: -.1, v: [32, 0, 0], up: 200, state: hero === 'halyard' ? 'air' : window.__game.S.kit?.fly ? 'fly' : 'air', ride: null } : { hero };
  { const G = window.__game, { p } = G.S; G.warp([p.x, p.y, p.z]); } const did = await Promise.race([window.__game.cross(land, how), new Promise(r => setTimeout(() => r('no end: ' + document.querySelector('#load')?.innerText), 24e4))]); on = false; window.been.push(new WeakRef(window.__game.city ?? {})); return { did, ms: Math.round(performance.now() - t), hang: Math.round(hang) };
}, [land, hero, veil]);

await p.goto(`http://127.0.0.1:${port}/?test=1&ui${touch ? '&touch' : ''}`); await p.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 }); if (!await G(`!!window.__game.warp`)) { ok('start', false, err.join(' | ')); process.exit(1); } /* ready is also said when it broke off */ await G(`window.been=[new WeakRef(window.__game.city)]; window.__game.P.waves.drop(window.__game.P.camera.position.x, window.__game.P.camera.position.z, 2, .1); void 0`); await wait(500); /* the two pictures of wakes come with the first wake, and stay */
// three places come again after the first round, when the browser has made ready the code of all five (some 35 MB, which it keeps), and at the end. The same hero comes over the same border, so everything has to be there as often as before. (From the menu one goes on where somebody was last: other houses, other trees.) After the three the next hero takes over in the same city
const tour = team.flatMap((h, t) => { const i = HEROES.indexOf(h); return LANDS.map((_, k) => [LANDS[(i + 1 + k * 2) % 5], h, k ? VEILS[(t * 5 + k) % 4] : null]); }), first = [tour[2], tour[1], tour[3]], way = [...tour.slice(0, 5), ...first, ...tour.slice(5)], seen = [], times = []; let n = 0;
way.push(...way.at(-1)[0] === first[0][0] ? [...first.slice(1), first[0]] : first); // not from a place into itself
for (const [land, hero, veil] of way) {
  const was = err.length, r = await go(land, hero, veil).catch(async e => { await wait(900).catch(() => { }); ok(`${n + 1} ${hero} in ${land}`, false, `the page was left, so the change failed and took the way out: ${err.slice(was).join(' | ') || e.message.slice(0, 200)}`); process.exit(1); }), here = await G(`[__game.here.id,__game.who,__game.mode,__game.busy,__game.veil.on||__game.ui.fd.className==='on'].join()`), c = (await wait(800), await count()) /* before anybody moves: trees and bushes grow around whoever walks */, fine = await play(); n++; seen.push(c); times.push(r.ms);
  ok(`${n} ${hero} in ${land}${veil ? ', ' + veil : ''}`, r.did === true && here === `${land},${hero},play,false,false` && fine && err.length === was && !c.lost && (c.alive === 1 || !cdp), `${r.ms} ms, longest stop ${r.hang}  ${JSON.stringify(c)}${here === `${land},${hero},play,false,false` ? '' : '  ' + here}${r.did === true ? '' : '  ' + r.did}${err.length > was ? '  ' + err.slice(was).join(' | ') : ''}`);
}
const low = l => Math.min(...l.map(c => c.page)); // markers and notes come and go, so of three places the one that shows the fewest
for (const stop of first) {
  const a = seen[way.indexOf(stop, 5)], z = seen[way.lastIndexOf(stop)], more = k => z[k] - a[k];
  ok(`memory of ${stop.slice(0, 2).join(' with ')} after ${way.length - 8} changes`, more('geo') <= 8 && more('kids') <= 4 && more('tex') <= 1 && z.prog - seen[way.length - 4].prog <= 3 /* compiled shaders stay, so where somebody has been before nothing new comes */ && z.alive <= 2 && low(seen.slice(-3)) - low(seen.slice(5, 8)) <= 40 && !(more('heap') > 16) /* more and more of the code is translated: 11 MB in 23 changes */ && !(more('out') > 4) && !(more('things') > 1500 + 2300 * (team.length - 1)) /* what each hero can do in the five cities is listed once, 2,000 things, and stays */, JSON.stringify({ before: a, last: z }));
}
ok('one page all the time', loads === 1, `loaded ${loads} times`); console.log(`    a change takes ${Math.round(times.reduce((s, t) => s + t, 0) / times.length)} ms, at most ${Math.max(...times)}`);
await b.close(); srv.kill(); console.log(bad ? bad + ' problems' : 'no problems'); process.exit(bad ? 1 : 0);
