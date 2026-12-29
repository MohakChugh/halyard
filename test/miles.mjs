// node test/miles.mjs [words] [hanlu carillon ...]   every milestone of every city and hero: ids, words and ways of counting; then, in the running game, a vehicle of
// each kind, every place inside the map, and firm ground with a free view wherever somebody is set down. words: only the first part, without a browser (npm test does it)
import { readFileSync } from 'node:fs';
import { milesOf, GROUPS } from '../src/game/milestones.js';
const LANDS = ['meridian', 'hanlu', 'carillon', 'valdorne', 'ravipura'], HEROES = ['halyard', 'isobar', 'curfew', 'orrery', 'noontide'];
const args = process.argv.slice(2), some = LANDS.filter(l => args.includes(l)), src = f => readFileSync(new URL('../src/game/' + f, import.meta.url), 'utf8');
let bad = 0;
const ok = (w, c, x = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${w} ${x}`); };

// ---- the words alone. The names of the conditions stand in the comment on top of milestones.js
const NAMES = new Set([...src('milestones.js').split('\nimport ')[0].matchAll(/^\/\/ {3}(\w+) +/gm)].map(m => m[1]));
const KINDS = ['car', 'bus', 'tuk', 'metro', 'rail', 'boat', 'sail', 'ship', 'longboat', 'matboat', 'heli', 'jet', 'airliner', 'cabin'];
// Explore says what there is, never which button to press
const CONTROLS = /\b(press|tap|click|buttons?|joystick|thumb|swipe|keyboard|mouse|trigger|gamepad|wasd|space ?bar|controls?)\b/i;
const list = (a, ...n) => Array.isArray(a) && n.includes(a.length) && a.every(Number.isFinite), kinds = k => [k].flat().every(q => KINDS.includes(q));
// what is wrong with one entry
const wrong = m => {
  const no = [], say = (c, w) => { if (!c) no.push(w); }, { at, to } = m;
  say(/^\w{1,24}$/.test(m.id), 'id'); say(m.g in GROUPS, 'group');
  say(m.n?.length > 2 && m.n.length <= 44, 'length of its name'); say(m.call?.length >= 20 && m.call.length <= 230, 'length of its line');
  say(!CONTROLS.test([m.n, m.call, m.say, m.hide].join(' ')), 'speaks of controls'); say(!/\p{Extended_Pictographic}/u.test(JSON.stringify(m)), 'a picture in its words');
  say(m.ride || at || m.when, 'counts nothing');
  say(!m.ride || !at && !m.when && kinds(m.ride) && m.for > 0 !== m.air > 0, 'ride'); say(!m.near || kinds(m.near), 'near');
  say(!m.when || NAMES.has(m.when), 'condition ' + m.when); say(!at || list(at, 4) && at[3] > 0, 'at'); say(!to || list(to, 4, 5), 'to');
  // whoever is taken to a place has to be there, and every place can be reached that way. A thing to do is where it is, a hidden spot is found by oneself
  say(!at || !to || m.when === 'done' || Math.hypot(to[0] - at[0], to[1] - at[1], to[2] - at[2]) < at[3], 'set down outside of its place');
  say(!at || to || m.when === 'done' || m.hide, 'nobody can be taken there');
  if (m.hide !== undefined) say(m.hide?.length > 9 && m.hide.length <= 160 && m.say?.length > 9, 'riddle or what is said when it is found');
  return no;
};
const no = new Set(), owner = {}, used = new Set();
for (const l of LANDS) for (const h of HEROES) {
  const L = milesOf(l, h), one = new Set();
  for (const m of L) {
    for (const w of wrong(m)) no.add(`${l} ${m.id}: ${w}`);
    if (one.has(m.id)) no.add(`${l} ${m.id}: twice`);
    one.add(m.id); used.add(m.when);
    // the same id in two cities or for two heroes would tick both
    const own = m.g === 'power' ? h : l; if ((owner[m.id] ??= own) !== own) no.add(`${m.id}: in ${owner[m.id]} and ${own}`);
  }
}
const count = (a, f) => a.map(k => `${k} ${f(k)}`).join(', '), power = m => m.g === 'power';
const all = () => count(LANDS, l => milesOf(l).filter(m => !power(m)).length) + '; ' + count(HEROES, h => milesOf('meridian', h).filter(power).length);
ok('every entry is complete', !no.size, [...no].slice(0, 20).join('; ') || all());
const idle = [...NAMES].filter(n => n !== 'done' && !used.has(n)); ok('every condition is used', !idle.length, idle.join(' ') || NAMES.size + ' conditions');
const X = src('explore.js'), lost = [...NAMES].filter(n => n !== 'done' && !new RegExp(`\\b${n}\\b`).test(X));
if (X.length < 2000) console.log('--   explore.js is not there yet'); else ok('explore.js knows every condition', !lost.length, lost.join(' '));
if (args.includes('words')) process.exit(bad ? 1 : 0);

// ---- in the game, one load for each city
const { open, serve, loud, port } = await import('./browser.mjs'), srv = await serve(port, '--dev'), b = await open({ free: true });
// runs in the page: L is the list of that city
const look = async L => {
  const G = window.__game, S = G.S, C = G.col, [x0, z0, x1, z1] = G.here.edge, o = { kinds: 0, rides: [], out: [], fall: [], n: 0 }, f = v => v.map(q => +q.toFixed(1)).join(' ');
  const wait = n => new Promise(r => { const k = () => n-- ? requestAnimationFrame(k) : r(); k(); }); await wait(30);
  for (const k of new Set(L.flatMap(m => m.ride ?? m.near ?? []))) { o.kinds++; if (!G.rides.near(k, S.p.x, S.p.z)) o.rides.push(k); }
  for (const m of L) {
    // within the map, and with something to stand on inside its circle, not deep in a hill
    if (m.at) {
      const [x, y, z, r] = m.at, g = C.floor(x, z, y + r).y;
      if (x < x0 || x > x1 || z < z0 || z > z1 || g < y - r || C.base(x, z) > y + r) o.out.push(`${m.id} (${f(m.at)}, ground ${g.toFixed(1)})`);
    }
    const to = m.to ?? (m.when === 'done' ? [...m.at.slice(0, 3), 0] : null); if (!to) continue;
    // set down there: a moment later still there, dry, on both feet, with room around, and no wall in front of the nose
    o.n++; const [x, y, z, a] = to; G.place([x, y, z], a); G.skip(1.6); await wait(1);
    const d = Math.hypot(S.p.x - x, S.p.z - z), h = S.feet - y, no = [];
    if (d > 2.5 || Math.abs(h) > 1.2) no.push(`went ${d.toFixed(1)} m away and ${h.toFixed(1)} m up`);
    if (S.water) no.push('in the water'); if (!S.grounded) no.push('not on the ground'); if (!C.clear(S.p.x, S.feet, S.p.z, .35)) no.push('in a wall');
    const w = m.to && m.when !== 'done' && C.ray(x, y + 1.5, z, Math.sin(a), 0, Math.cos(a), 3, {}); if (w && w.p >= 0) no.push(`a wall ${w.t.toFixed(1)} m in front`);
    if (m.at && m.when !== 'done' && Math.hypot(S.p.x - m.at[0], S.feet - m.at[1], S.p.z - m.at[2]) >= m.at[3]) no.push('not in its circle');
    if (no.length) o.fall.push(`${m.id} (${f(to)}): ${no.join(', ')}`);
  }
  return o;
};
await Promise.all((some.length ? some : LANDS).map(async id => {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }), err = [];
  p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (loud(m) && !/404/.test(m.text())) err.push(m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${port}/?test=1&${id === 'meridian' ? '' : 'land=' + id}`); await p.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  const r = await p.evaluate(look, milesOf(id));
  ok(id + ' every vehicle is there', !r.rides.length, r.rides.join(' ') || r.kinds + ' kinds');
  ok(id + ' every place is on the map', !r.out.length, r.out.join('; '));
  ok(id + ' firm ground and a free view wherever somebody is set down', !r.fall.length, r.fall.join('; ') || r.n + ' spots');
  ok(id + ' no errors', !err.length, err.slice(0, 4).join(' | ')); await p.close();
}));
await b.close(); srv.kill(); console.log(bad ? bad + ' problems' : 'no problems'); process.exit(bad ? 1 : 0);
