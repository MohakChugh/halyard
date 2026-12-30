// node test/rides.mjs [land or meridian ...] [kind ...]   Goes to everything there is to drive in every city, as the map does, and looks whether one can get in at once: the offer is there, on firm ground or on the deck, with dry feet.
// One line per city and kind; whatever goes wrong is named with its place. PHONE=1: the city as phones get it. FAST=4: how much faster than the clock the game runs meanwhile.
import { open, serve, loud, port } from './browser.mjs';
const LANDS = ['meridian', 'hanlu', 'carillon', 'valdorne', 'ravipura'], args = process.argv.slice(2), lands = args.filter(a => LANDS.includes(a)), only = args.filter(a => !LANDS.includes(a));
const srv = await serve(port, '--dev'), b = await open({ free: true }), phone = !!process.env.PHONE; let bad = 0;
// what one sees under the feet of somebody who stands on a boat or an aircraft: how high its model is there, looked at from above
const { PB, buildPrefab } = await import('../src/world/prefabs.js'), { model } = await import('../src/world/fleet.js'), look = {}; await import('../src/world/lands/landprefabs.js');
function top(p, x, z) {
  const m = model(p), { P, I } = look[p] ??= typeof m === 'function' ? (() => { const b = new PB(); m(b); return b.data(); })() : buildPrefab(m); let h = -99;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], D = (P[b + 2] - P[c + 2]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 2] - P[c + 2]); if (Math.abs(D) < 1e-9) continue;
    const u = ((P[b + 2] - P[c + 2]) * (x - P[c]) + (P[c] - P[b]) * (z - P[c + 2])) / D, v = ((P[c + 2] - P[a + 2]) * (x - P[c]) + (P[a] - P[c]) * (z - P[c + 2])) / D; if (u >= 0 && v >= 0 && u + v <= 1) h = Math.max(h, u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[c + 1]);
  }
  return h;
}
// what has to be there in each city
const HAS = {
  meridian: { bus: 8, car: 1, rail: 2, boat: 6, sail: 3, ship: 6, heli: 4, cabin: 6 },
  hanlu: { bus: 8, car: 1, rail: 1, metro: 4, boat: 16, sail: 7, ship: 11, heli: 6, jet: 3, airliner: 5, cabin: 2 },
  carillon: { bus: 8, car: 1, rail: 1, metro: 4, boat: 9, sail: 6, ship: 7, heli: 3 },
  valdorne: { bus: 6, car: 1, rail: 1, boat: 7, sail: 9, ship: 2, heli: 6, jet: 3, airliner: 1, cabin: 2 },
  ravipura: { bus: 8, tuk: 6, car: 1, rail: 2, metro: 4, boat: 9, ship: 1, longboat: 8, matboat: 6, heli: 6, jet: 3, airliner: 1 } };
const LIB = `window.soon = s => new Promise(ok => { const t = G.rails.time + s, f = () => G.rails.time > t ? ok() : requestAnimationFrame(f); f(); });
window.seen = r => { const S = G.S, W = G.wheel, c = W.cand, w = G.col.water(S.p.x, S.p.z), o = []; if (G.world.cur !== W.door) o.push('no offer' + (G.world.cur ? ', but: ' + G.world.cur.text : '')); else if (c[1] !== r.it && !(r.it.t && c[1].t === r.it.t)) o.push('offers something else: ' + c[0] + ' ' + (c[1].p ?? c[1].type ?? 'car')); if (S.state !== 'ground' && !S.grounded) o.push('not on the ground: ' + S.state); if (S.water || w > S.feet + .1) o.push('in the water'); return o; };
window.under = ({ it }) => { if (!it.shape || it.t || it.ride === 'car') return null; const S = G.S, n = Math.sin(it.yaw), c = Math.cos(it.yaw), x = S.p.x - it.x, z = S.p.z - it.z, a = x * n + z * c, b = x * c - z * n, [m, L, W] = it.shape[0]; return S.feet > it.y + .3 && Math.abs(a - m) < L + .1 && Math.abs(b) < W + .1 ? [it.p, b, a, S.feet - it.y + a * Math.tan(it.pitch || 0), (it.still ? 'moored' : 'under way') + ' at ' + [it.x, it.y, it.z].map(v => v.toFixed(1))] : null; };
window.visit = async r => { const at = G.rides.there(r), who = r.kind + ' "' + r.name + '" at ' + [r.x, r.y, r.z].map(Math.round); if (!at) return who + ': no place beside it'; G.place(at, at[3]); const C = G.col, D = C.dyn, [X, Y, Z] = G.safe; C.dyn = []; const wet = C.water(X, Z) > C.floor(X, Z, Y + .5, {}).y + .05; C.dyn = D; await soon(1.5); const o = seen(r), S = G.S, d = Math.hypot(S.p.x - r.x, S.p.z - r.z) - (r.it.L ?? r.it.r); if (d > 12) o.push(Math.round(d) + ' m away from it'); if (S.feet < at[1] - 1.5) o.push('fell ' + (at[1] - S.feet).toFixed(1) + ' m'); if (wet) o.push('whoever falls into the water here is brought back into the water, for ever'); return o.length ? who + ', stood at ' + [S.p.x, S.feet, S.p.z].map(v => v.toFixed(1)) + ': ' + o.join('; ') : ''; };`;
async function city(land) {
  const p = await b.newPage(phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : { viewport: { width: 640, height: 360 } }), t0 = Date.now(); p.setDefaultTimeout(200000);
  const ok = (v, text) => { if (!v) bad++; console.log(`${v ? 'ok  ' : 'FAIL'} ${land.padEnd(9)} ${text}`); };
  p.on('pageerror', e => ok(false, 'error: ' + e.stack.split('\n').slice(0, 3).join(' '))); p.on('console', m => { if (loud(m)) ok(false, 'console: ' + m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${port}/?test=1&ui${phone ? '&touch' : ''}${land === 'meridian' ? '' : '&land=' + land}`); await p.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  const G = s => p.evaluate(`(async()=>{ const G=window.G=window.__game; ${s} })()`), eye = u => { if (!u) return ''; const h = u[3] - top(u[0], u[1], u[2]); return Math.abs(h) < .45 ? '' : `stands ${h > 50 ? 'in the air beside' : h > 0 ? h.toFixed(1) + ' m above' : (-h).toFixed(1) + ' m deep in'} what one sees of the ${u[0]}, ${u[2].toFixed(1)} m along it and ${(-u[1]).toFixed(1)} m to its right, ${u[4]}`; }; await G(`G.scale=${process.env.FAST ?? 4}; G.P.render=()=>{}; /* nobody looks: the pictures are left out, that is much faster */ ${LIB} await soon(1);`);
  const all = await G('window.ALL=G.rides.list(); return ALL.map(r=>[r.id,r.kind,r.name,r.sub,[r.x,r.y,r.z].every(Number.isFinite),r.moves]);'), kinds = [...new Set(all.map(r => r[1]))].filter(k => !only.length || only.includes(k));
  ok(new Set(all.map(r => r[0])).size === all.length && all.every(r => r[2] && r[3] && r[4]), `${all.length} things to drive on the map, each with a name and a place`);
  for (const [k, n] of Object.entries(HAS[land])) if (!only.length || only.includes(k)) { const m = all.filter(r => r[1] === k).length; if (m < n) ok(false, `${k}: only ${m} of ${n}`); }
  for (const k of kinds) {
    const wrong = [], n = all.filter(r => r[1] === k).length; let on = 0; for (let i = 0; i < n; i++) { const [e, u] = await G(`const r=ALL.filter(r=>r.kind==='${k}')[${i}]; return [await visit(r),under(r)];`), f = e || eye(u); if (u) on++; if (f) wrong.push(e || k + ': ' + f); }
    ok(!wrong.length, `${k}: one can get in at once at ${n - wrong.length} of ${n}${on ? `, ${on} from on top of it` : ''}${wrong.map(w => '\n       ' + w).join('')}`);
  }
  // the nearest of a kind, asked for in several places all over the city; and cars at the kerb there
  const near = await G(`const o={}, C=[...G.st.lists].flatMap(([k,l])=>k.split(':')[0]==='shelter'?l:[]) /* Hanlu Bay has its own look of them, shelter:0 */, n=C.length/9, only=${JSON.stringify(only)}; for (const k in G.rides.KINDS) { if (only.length&&!only.includes(k)) continue; const l=[]; for (let i=0;i<4;i++) { const j=Math.floor((i+.5)/4*n)*9, x=C[j], z=C[j+2]; G.place([x+3,G.col.floor(x+3,z,60).y,z]); await soon(.2); const r=G.rides.near(k,x,z); if (!r) { l.push(null); continue; } const d=Math.round(Math.hypot(r.x-x,r.z-z)); l.push([d,r.kind,await visit(r)]); } o[k]=l; } return o;`);
  for (const [k, l] of Object.entries(near)) { const none = l.filter(q => !q).length, wrong = l.filter(q => q && (q[1] !== k || q[2])), has = all.some(r => r[1] === k), road = ['car', 'bus', 'tuk'].includes(k); ok(has ? !none && !wrong.length && (!road || l.every(q => q[0] < 420)) : none === 4, `nearest ${k}: ${has ? l.map(q => q ? q[0] + ' m' : 'none').join(', ') : 'none in this city'}${wrong.map(w => '\n       ' + w[2]).join('')}`); }
  // the way there from the map: dark, and there; from another end of the city
  for (const k of kinds) { const e = await G(`const l=G.rides.list().filter(r=>r.kind==='${k}'), r=l[l.length>>1]; if (!r) return 'gone'; G.place(G.here.start); await soon(.3); G.setMode('pause'); await new Promise(f=>setTimeout(f,400)); /* the browser gives the mouse back only after a moment */ const y=G.rides.go(r); await soon(2.4); const o=seen(r); return (y&&G.mode==='play'&&!G.S.locked?'':'did not go; ')+o.join('; ');`); ok(!e, `the map takes one to the ${k}${e ? ': ' + e : ''}`); }
  console.log(`     ${land}: ${Math.round((Date.now() - t0) / 1000)} s`); await p.close();
}
for (const l of lands.length ? lands : LANDS) await city(l).catch(e => { bad++; console.log('FAIL', l, e.message.split('\n')[0]); });
await b.close(); srv.kill(); console.log(bad ? `${bad} things are wrong` : 'Everything to drive can be reached'); process.exit(bad ? 1 : 0);
