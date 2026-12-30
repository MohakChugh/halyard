// node test/onefile.mjs [computer] [phone]   Opens dist/halyard.html from the disk without any network, as somebody does who was handed the file: the choice of a hero, the start, then to every other city
// with another hero through the menu and without loading the page anew, and once more the next day. BROWSER as in browser.mjs. KEEP=1: dist/ is taken as it is. Pictures go to shots/one_*.jpg.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { execFileSync } from 'node:child_process'; import { kind, loud, open, visitor } from './browser.mjs';
const only = process.argv.slice(2), nap = ms => new Promise(r => setTimeout(r, ms)), url = pathToFileURL(path.resolve('dist/halyard.html')).href;
if (!process.env.KEEP) execFileSync('node', ['tools/build.mjs']);
fs.mkdirSync('shots', { recursive: true });
const WAY = [['hanlu', 'isobar'], ['carillon', 'curfew'], ['valdorne', 'orrery'], ['ravipura', 'noontide'], ['meridian', 'halyard']], SEEN = {
  computer: { viewport: { width: 1280, height: 720 } },
  phone: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
};
let bad = 0; const LAX = +process.env.LAX || 1 /* on a busy computer: every time limit that many times longer */, ok = (v, t) => { if (!v) bad++; console.log(`  ${v ? 'ok  ' : 'FAIL'} ${t}`); return v; }, b = await open();
for (const [name, how] of Object.entries(SEEN)) {
  if (only.length && !only.includes(name)) continue; console.log(`${kind}, ${name}, ${(fs.statSync('dist/halyard.html').size / 1e6).toFixed(1)} MB`);
  const c = await visitor(b, how), p = await c.newPage(), asked = []; await c.setOffline(true);
  p.on('request', q => { if (/^(http|ws)/.test(q.url())) asked.push(q.url()); });
  p.on('pageerror', e => ok(false, 'error on the page: ' + e.message)); p.on('console', m => { if (loud(m)) ok(false, 'said: ' + m.text().slice(0, 300)); });
  p.setDefaultTimeout(30000 * LAX); const G = s => p.evaluate(`(()=>{ const G=window.__game; return (${s}); })()`), until = (s, ms = 120000) => p.waitForFunction(`(()=>{ const G=window.__game; return !!(${s}); })()`, null, { timeout: ms * LAX, polling: 60 });
  const shot = n => p.screenshot({ path: `shots/one_${kind}_${name}_${n}.jpg`, type: 'jpeg', quality: 85 }), since = t => `after ${((Date.now() - t) / 1000).toFixed(1)} s`;
  try {
    let t = Date.now(); await p.goto(url); await until(`G?.ui?.m==='pick' || document.querySelector('#load.bad')`); ok(await G(`G.ui.m==='pick'`), `the choice of a hero ${since(t)}`); await nap(900); await shot('pick');
    t = Date.now(); await (how.hasTouch ? p.tap('#pick [data-a=go]') : p.keyboard.press('Enter')); await until(`G.mode==='title' || document.querySelector('#load.bad')`); ok(await G(`G.mode==='title' && !G.ui.stock.up`), `the title ${since(t)}, and nothing about downloading`);
    await p.evaluate(() => window.__game.begin(true)); await until(`G.mode==='play' && !G.busy`); await nap(2000); await shot('first');
    ok(!/ MB/.test(await G(`G.ui.app.rows()`)), 'the settings say nothing about megabytes: there is nothing to fetch');
    // a phone goes to one more city, a computer to all of them
    for (const [land, hero] of WAY.filter(w => w[0] !== 'meridian' || !how.hasTouch).slice(0, how.hasTouch ? 1 : 5)) {
      t = Date.now(); const went = await p.evaluate(([l, h]) => window.__game.cross(l, { hero: h }), [land, hero]); await until(`G.mode==='play' && !G.busy`); await nap(1500);
      ok(went === true && await G(`G.here.id==='${land}' && G.who==='${hero}'`), `${hero} in ${land} ${since(t)}`); await shot(land);
    }
    const last = await G(`G.here.id+' '+G.who`); await G(`G.save.put()`); await p.reload(); await until(`G?.mode==='title' || G?.ui?.m==='pick' || document.querySelector('#load.bad')`); ok(await G(`G.mode==='title' && G.here.id+' '+G.who`) === last, `the next day it goes on with ${last}`);
    ok(!asked.length, asked.length ? 'asks the network for ' + [...new Set(asked)].slice(0, 5).join(' ') : 'asks nothing of the network');
  } catch (e) { ok(false, e.message.slice(0, 400)); await shot('fail').catch(() => { }); }
  await c.close();
}
await b.close(); console.log(bad ? `${bad} problem(s)` : 'no problems'); process.exit(bad ? 1 : 0);
