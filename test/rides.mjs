// node test/rides.mjs [land or meridian ...] [kind ...]   Goes to everything there is to drive in every city, as the map does, and looks whether one can get in at once: the offer is there, on firm ground or on the deck, with dry feet.
// One line per city and kind; whatever goes wrong is named with its place. PHONE=1: the city as phones get it. FAST=4: how much faster than the clock the game runs meanwhile.
import { open, serve, loud, port } from './browser.mjs';
const LANDS = ['meridian', 'hanlu', 'carillon', 'valdorne', 'ravipura'], args = process.argv.slice(2), lands = args.filter(a => LANDS.includes(a)), only = args.filter(a => !LANDS.includes(a));
const srv = await serve(port, '--dev'), b = await open({ free: true }), phone = !!process.env.PHONE; let bad = 0;
// what has to be there in each city
const HAS = {
  meridian: { bus: 8, car: 1, rail: 2, boat: 6, sail: 3, ship: 6, heli: 4, cabin: 6 },
  hanlu: { bus: 8, car: 1, rail: 1, metro: 4, boat: 16, sail: 7, ship: 11, heli: 6, jet: 3, airliner: 5, cabin: 2 },
  carillon: { bus: 8, car: 1, rail: 1, metro: 4, boat: 9, sail: 6, ship: 7, heli: 3 },
  valdorne: { bus: 6, car: 1, rail: 1, boat: 7, sail: 9, ship: 2, heli: 6, jet: 3, airliner: 1, cabin: 2 },
  ravipura: { bus: 8, tuk: 6, car: 1, rail: 2, metro: 4, boat: 9, ship: 1, longboat: 8, matboat: 6, heli: 6, jet: 3, airliner: 1 } };
const LIB = `window.soon = s => new Promise(ok => { const t = G.rails.time + s, f = () => G.rails.time > t ? ok() : requestAnimationFrame(f); f(); });
window.seen = r => { const S = G.S, W = G.wheel, c = W.cand, w = G.col.water(S.p.x, S.p.z), o = []; if (G.world.cur !== W.door) o.push('no offer' + (G.world.cur ? ', but: ' + G.world.cur.text : '')); else if (c[1] !== r.it && !(r.it.t && c[1].t === r.it.t)) o.push('offers something else: ' + c[0] + ' ' + (c[1].p ?? c[1].type ?? 'car')); if (S.state !== 'ground' && !S.grounded) o.push('not on the ground: ' + S.state); if (S.water || w > S.feet + .1) o.push('in the water'); return o; };
window.visit = async r => { const at = G.rides.there(r), who = r.kind + ' "' + r.name + '" at ' + [r.x, r.y, r.z].map(Math.round); if (!at) return who + ': no place beside it'; G.place(at, at[3]); await soon(1.5); const o = seen(r), S = G.S, d = Math.hypot(S.p.x - r.x, S.p.z - r.z) - (r.it.L ?? r.it.r); if (d > 12) o.push(Math.round(d) + ' m away from it'); if (S.feet < at[1] - 1.5) o.push('fell ' + (at[1] - S.feet).toFixed(1) + ' m'); return o.length ? who + ', stood at ' + [S.p.x, S.feet, S.p.z].map(v => v.toFixed(1)) + ': ' + o.join('; ') : ''; };`;
async function city(land) {
  const p = await b.newPage(phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : { viewport: { width: 640, height: 360 } }), t0 = Date.now(); p.setDefaultTimeout(200000);
  const ok = (v, text) => { if (!v) bad++; console.log(`${v ? 'ok  ' : 'FAIL'} ${land.padEnd(9)} ${text}`); };
  p.on('pageerror', e => ok(false, 'error: ' + e.stack.split('\n').slice(0, 3).join(' '))); p.on('console', m => { if (loud(m)) ok(false, 'console: ' + m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${port}/?test=1&ui${phone ? '&touch' : ''}${land === 'meridian' ? '' : '&land=' + land}`); await p.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  const G = s => p.evaluate(`(async()=>{ const G=window.G=window.__game; ${s} })()`); await G(`G.scale=${process.env.FAST ?? 4}; G.P.render=()=>{}; /* nobody looks: the pictures are left out, that is much faster */ ${LIB} await soon(1);`);
  const all = await G('window.ALL=G.rides.list(); return ALL.map(r=>[r.id,r.kind,r.name,r.sub,[r.x,r.y,r.z].every(Number.isFinite),r.moves]);'), kinds = [...new Set(all.map(r => r[1]))].filter(k => !only.length || only.includes(k));
  ok(new Set(all.map(r => r[0])).size === all.length && all.every(r => r[2] && r[3] && r[4]), `${all.length} things to drive on the map, each with a name and a place`);
  for (const [k, n] of Object.entries(HAS[land])) if (!only.length || only.includes(k)) { const m = all.filter(r => r[1] === k).length; if (m < n) ok(false, `${k}: only ${m} of ${n}`); }
  for (const k of kinds) {
    const wrong = [], n = all.filter(r => r[1] === k).length; for (let i = 0; i < n; i++) { const e = await G(`return visit(ALL.filter(r=>r.kind==='${k}')[${i}]);`); if (e) wrong.push(e); }
    ok(!wrong.length, `${k}: one can get in at once at ${n - wrong.length} of ${n}${wrong.map(w => '\n       ' + w).join('')}`);
  }
  // the nearest of a kind, asked for in several places all over the city; and cars at the kerb there
  const near = await G(`const o={}, C=G.st.lists.get('shelter'), n=C.length/9, only=${JSON.stringify(only)}; for (const k in G.rides.KINDS) { if (only.length&&!only.includes(k)) continue; const l=[]; for (let i=0;i<4;i++) { const j=Math.floor((i+.5)/4*n)*9, x=C[j], z=C[j+2]; G.place([x+3,G.col.floor(x+3,z,60).y,z]); await soon(.2); const r=G.rides.near(k,x,z); if (!r) { l.push(null); continue; } const d=Math.round(Math.hypot(r.x-x,r.z-z)); l.push([d,r.kind,await visit(r)]); } o[k]=l; } return o;`);
  for (const [k, l] of Object.entries(near)) { const none = l.filter(q => !q).length, wrong = l.filter(q => q && (q[1] !== k || q[2])), has = all.some(r => r[1] === k), road = ['car', 'bus', 'tuk'].includes(k); ok(has ? !none && !wrong.length && (!road || l.every(q => q[0] < 420)) : none === 4, `nearest ${k}: ${has ? l.map(q => q ? q[0] + ' m' : 'none').join(', ') : 'none in this city'}${wrong.map(w => '\n       ' + w[2]).join('')}`); }
  // the way there from the map: dark, and there; from another end of the city
  for (const k of kinds) { const e = await G(`const l=G.rides.list().filter(r=>r.kind==='${k}'), r=l[l.length>>1]; if (!r) return 'gone'; G.place(G.here.start); await soon(.3); G.setMode('pause'); await new Promise(f=>setTimeout(f,400)); /* the browser gives the mouse back only after a moment */ const y=G.rides.go(r); await soon(2.4); const o=seen(r); return (y&&G.mode==='play'&&!G.S.locked?'':'did not go; ')+o.join('; ');`); ok(!e, `the map takes one to the ${k}${e ? ': ' + e : ''}`); }
  console.log(`     ${land}: ${Math.round((Date.now() - t0) / 1000)} s`); await p.close();
}
for (const l of lands.length ? lands : LANDS) await city(l).catch(e => { bad++; console.log('FAIL', l, e.message.split('\n')[0]); });
await b.close(); srv.kill(); console.log(bad ? `${bad} things are wrong` : 'Everything to drive can be reached'); process.exit(bad ? 1 : 0);
