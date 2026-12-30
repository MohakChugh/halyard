// node test/miles.mjs [words] [hanlu carillon ...]   every milestone of every city and hero: ids, words and ways of counting; then, in the running game, a vehicle of
// each kind, every place inside the map, firm ground that can be seen and a free view wherever somebody is set down, and nobody on foot where a car may go fast.
// words: only the first part, without a browser (npm test does it)
import { readFileSync } from 'node:fs';
import { milesOf, GROUPS } from '../src/game/milestones.js'; import { EXTRA } from '../src/game/extra/index.js';
const LANDS = ['meridian', 'hanlu', 'carillon', 'valdorne', 'ravipura'], HEROES = ['halyard', 'isobar', 'curfew', 'orrery', 'noontide'];
const args = process.argv.slice(2), some = LANDS.filter(l => args.includes(l)), src = f => readFileSync(new URL('../src/game/' + f, import.meta.url), 'utf8');
let bad = 0;
const ok = (w, c, x = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${w} ${x}`); };

// ---- the words alone. The names of the conditions stand in the comment on top of milestones.js
const NAMES = new Set([...src('milestones.js').split('\nimport ')[0].matchAll(/^\/\/ {3}(\w+) +/gm)].map(m => m[1]));
const KINDS = ['car', 'bus', 'tuk', 'metro', 'rail', 'boat', 'sail', 'ship', 'longboat', 'matboat', 'dragonboat', 'heli', 'jet', 'airliner', 'cabin'];
// Explore says what there is, never which button to press
const CONTROLS = /\b(press|tap|click|buttons?|joystick|thumb|swipe|keyboard|mouse|trigger|gamepad|wasd|space ?bar|controls?)\b/i;
// Small children play this. What would be dangerous for anybody else is told as something only this hero can do (ONLY), never as what somebody ordinary did for fun (KIN):
// these conditions, these heights, every jump into the water from more than 5 m, whatever throws somebody up at more than 20 m/s, a wind that lifts them, a rope to hang on,
// and of the rides the ones in BOLD: out of a cannon, over the sea, up a wall. A new one like that has to be added there
const DARING = /^(roof|fast|leap|drop|low|fall|wall|swing|trick|launch|ledge|still|sail|coat|swoop)$/, HIGH = /^(m_top|m_dawn|m_night|m_cross|h_summit|c_top|v_summit|r_line|s_axle|._find)$/;
const ONLY = /\b(nobody (else|but|can|could|may|rides)|only (you|your|one)|exactly one|everybody (else|except|but)|except you|other people)\b/i;
const KIN = /\b(cousins?|nephews?|nieces?|uncles?|aunts?|brothers?|sisters?|gran|grand\w+|child|children|kids?|boys?|girls?|friends?)\b/i;
const BOLD = /^(mailout|mailback|longswing|carp|barrel)$/;
const risky = o => BOLD.test(o.id) || ({ dive: () => o.at[1] - o.pool[1] > 5, spring: () => o.up > 20, lift: () => o.h > 20, slide: () => o.pose === 'hang' })[o.k]?.();
const deeds = new Set(LANDS.flatMap(l => (EXTRA[l]?.DOINGS ?? []).filter(risky).map(o => 'd_' + o.id)));
const daring = m => DARING.test(m.when ?? '') || HIGH.test(m.id) || deeds.has(m.id);
const list = (a, ...n) => Array.isArray(a) && n.includes(a.length) && a.every(Number.isFinite), kinds = k => [k].flat().every(q => KINDS.includes(q));
// what is wrong with one entry
const wrong = m => {
  const no = [], say = (c, w) => { if (!c) no.push(w); }, { at, to } = m;
  say(/^\w{1,24}$/.test(m.id), 'id'); say(m.g in GROUPS, 'group');
  const n = m.n?.length ?? 0, c = m.call?.length ?? 0; say(n > 2 && n <= 44, `its name (n) has ${n} characters, not 3 to 44`);
  say(c >= 20 && c <= 230, `what the voice says about it (call) has ${c} characters, not 20 to 230`);
  say(!CONTROLS.test([m.n, m.call, m.say, m.hide].join(' ')), 'speaks of controls'); say(!/\p{Extended_Pictographic}/u.test(JSON.stringify(m)), 'a picture in its words');
  say(m.ride || at || m.when, 'counts nothing');
  say(!m.ride || !at && !m.when && kinds(m.ride) && m.for > 0 !== m.air > 0, 'ride'); say(!m.near || kinds(m.near), 'near');
  say(m.run === undefined || m.near === 'car' && at && Math.abs(m.run) >= 40 && Math.abs(m.run) <= 1000, 'run');
  say(m.from === undefined || m.near === 'car' && at && !m.run && list(m.from, 3), 'from');
  say(!m.when || NAMES.has(m.when), 'condition ' + m.when); say(!at || list(at, 4) && at[3] > 0, 'at'); say(!to || list(to, 4, 5), 'to');
  // whoever is taken to a place has to be there, and every place can be reached that way. A thing to do is where it is, a hidden spot is found by oneself
  const d = at && to ? Math.hypot(to[0] - at[0], to[1] - at[1], to[2] - at[2]) : 0;
  say(m.when === 'done' || !at || d < at[3], `set down ${d.toFixed()} m from its middle, but it ends at ${at?.[3]} m`);
  say(!at || to || m.near || m.when === 'done' || m.hide, 'nobody can be taken there');
  if (daring(m)) { say(ONLY.test(m.call), 'dangerous for anybody else: say that only this hero can do it'); say(!KIN.test(m.call), 'dangerous: not as what somebody ordinary did'); }
  if (m.when === 'fast' || m.when === 'leap') say(at && m.max > 45, 'a fast car needs an `at` on an empty road, and `max`');
  if (m.hide !== undefined) say(m.hide?.length > 9 && m.hide.length <= 160 && m.say?.length > 9, 'its riddle (hint, 10 to 160 characters) or what is said when it is found (say, 10 or more)');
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
console.log('--   only this hero can do it: ' + [...new Set(LANDS.flatMap(l => HEROES.flatMap(h => milesOf(l, h).filter(daring).map(m => m.id))))].join(' '));
const idle = [...NAMES].filter(n => n !== 'done' && !used.has(n)); ok('every condition is used', !idle.length, idle.join(' ') || NAMES.size + ' conditions');
const X = src('explore.js'), lost = [...NAMES].filter(n => n !== 'done' && !new RegExp(`\\b${n}\\b`).test(X));
if (X.length < 2000) console.log('--   explore.js is not there yet'); else ok('explore.js knows every condition', !lost.length, lost.join(' '));
if (args.includes('words')) process.exit(bad ? 1 : 0);

// ---- in the game, one load for each city
const { open, serve, loud, port } = await import('./browser.mjs'), srv = await serve(port, '--dev'), b = await open({ free: true });
// runs in the page: L is the list of that city
const look = async L => {
  const G = window.__game, S = G.S, C = G.col, [x0, z0, x1, z1] = G.here.edge, o = { kinds: 0, rides: [], out: [], fall: [], folk: [], fast: 0, n: 0 }, f = v => v.map(q => +q.toFixed(1)).join(' ');
  // so many pictures from now on. With PICS=10 (browser.mjs) most frames draw none, and what is read from the picture would still be the place before
  const wait = n => new Promise(r => { let s = G.P.stats; const k = () => { if (G.P.stats !== s) { s = G.P.stats; n--; } n > 0 ? requestAnimationFrame(k) : r(); }; k(); }); await wait(20);
  // the place that the picture shows where a point would be: read from the depth of that pixel. null for what is outside of the picture
  const T = G.THREE, dot = new T.WebGLRenderTarget(1, 1, { type: T.FloatType }), px = new Float32Array(4), v = new T.Vector3(), u = { d: { value: null }, at: { value: new T.Vector2() } };
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'uniform sampler2D d; uniform vec2 at; void main(){ gl_FragColor=vec4(texture2D(d,at).r); }' })); sheet.frustumCulled = false;
  const shown = (x, y, z) => {
    const { r, camera: c, G: seen } = G.P; v.set(x, y, z).project(c); if (Math.abs(v.x) > .98 || Math.abs(v.y) > .98) return null;
    u.d.value = seen.depthTexture; u.at.value.set(v.x / 2 + .5, v.y / 2 + .5); r.setRenderTarget(dot); r.render(sheet, c); r.readRenderTargetPixels(dot, 0, 0, 1, 1, px); r.setRenderTarget(null);
    v.z = px[0] * 2 - 1; return v.unproject(c); };
  // how much deeper than a point there is something behind it, and how much nearer to the eye than a point something stands before it (without end if the point is outside of the picture)
  const below = (x, y, z) => y - (shown(x, y, z)?.y ?? y), before = (x, y, z) => { const e = G.P.camera.position, q = shown(x, y, z); return q ? Math.hypot(x - e.x, y - e.y, z - e.z) - q.distanceTo(e) : Infinity; };
  for (const k of new Set(L.flatMap(m => m.ride ?? m.near ?? []))) { o.kinds++; if (!G.rides.near(k, S.p.x, S.p.z)) o.rides.push(k); }
  // before every empty road a car waits, or on open ground, dry and clear of everything
  for (const m of L) if (m.near === 'car' && m.at) {
    const c = m.from ? G.rides.field(...m.from) : G.rides.verge(m.at[0], m.at[2], m.run ?? 240);
    if (!c || C.water(c.x, c.z) > c.y || !C.clear(c.x, c.y + .3, c.z, .9)) o.rides.push('a car for ' + m.id);
    // where it is meant to go lies ahead, for whoever just drives on
    else if (!m.when && Math.cos(Math.atan2(m.at[0] - c.x, m.at[2] - c.z) - c.yaw) < .8) o.rides.push(`the car for ${m.id} looks past it`);
  }
  // whoever lets a paper boat go needs water within reach: game/letgo.js looks 9 m around
  const wet = (x, z) => [2, 4, 6, 8].some(r => [0, 1, 2, 3, 4, 5, 6, 7].some(i => C.water(x + r * Math.sin(i * .785), z + r * Math.cos(i * .785)) > -90));
  for (const d of G.doings.list) if (d.what === 'boat' && !wet(d.x, d.z)) o.out.push(d.id + ' (no water for its boats)');
  // where people are on foot: along every block, and whoever has a place of their own
  const folk = [...G.walkers.spotsIn?.values() ?? []].flat().map(q => [q.x, q.z]);
  for (const b of G.walkers.blocks) b.poly.forEach(([x, z], i, l) => { const [u, v] = l[(i + 1) % l.length]; folk.push([x, z], [(x + u) / 2, (z + v) / 2]); });
  for (const m of L) {
    if (m.when === 'fast' || m.when === 'leap') {
      const [x, y, z, r] = m.at, q = {}, near = folk.filter(([a, b]) => Math.hypot(a - x, b - z) < r).length; let road = 0;
      for (const l of G.here.ways?.list ?? []) if (l.kind === 'road') for (let s = 0; s < l.len; s += 20) { G.here.ways.pos(l, s, 0, q); if (Math.hypot(q.x - x, q.y - y, q.z - z) < r) road += 20; }
      o.fast++; if (near || (m.from ? C.water(m.from[0], m.from[1]) > -90 : road < (m.when === 'fast' ? 600 : m.from ? 0 : 100))) o.folk.push(`${m.id} (${near} people, ${road} m of road)`);
    }
    // within the map, and with something to stand on inside its circle (at the end of a jetty that is beside its middle), not deep in a hill
    if (m.at) {
      const [x, y, z, r] = m.at, q = Math.min(r * .7, 2), g = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => C.floor(x + (i && q * Math.sin(i * .785)), z + (i && q * Math.cos(i * .785)), y + r).y));
      if (x < x0 || x > x1 || z < z0 || z > z1 || g < y - r || C.base(x, z) > y + r) o.out.push(`${m.id} (${f(m.at)}, ground ${g.toFixed(1)})`);
    }
    // what names no spot of its own: the game looks for a free one beside it, and so does this
    const to = m.to ?? (m.when === 'done' ? G.explore.stand([, ...m.at.slice(0, 3), 0, 0]) : null);
    if (!to) { if (m.when === 'done') o.fall.push(m.id + ': nowhere to stand beside it'); continue; }
    // set down there: a moment later still there, dry, on both feet, with room around, and no wall in front of the nose.
    // Railings, trees and cars push only once a picture has looked for those nearby, so a few pictures come first
    o.n++; const [x, y, z, a = 0, up] = to; G.place([x, y, z], a); await wait(3); G.skip(1.6); await wait(3);
    const d = Math.hypot(S.p.x - x, S.p.z - z), h = S.feet - y, no = [];
    if (d > 2.5 || Math.abs(h) > 1.2) no.push(`went ${d.toFixed(1)} m away and ${h.toFixed(1)} m up`);
    // what carries somebody can be wider than what is drawn: nobody may stand on air. The legs hide some of the eight points, and a ledge may end beside a foot
    const eight = g => [0, 1, 2, 3, 4, 5, 6, 7].filter(i => g(Math.sin(i * .785), Math.cos(i * .785))).length;
    const bare = () => eight((u, w) => below(S.p.x + u * .35, S.feet, S.p.z + w * .35) > .45);
    // near by everything is drawn finer, and that takes a moment
    let air = bare(); for (const t = performance.now(); air > 3 && performance.now() - t < 2500;) { await wait(2); air = bare(); }
    if (air > 3) no.push(`hardly anything drawn under the feet (nothing at ${air} of 8 points)`);
    // whoever arrives sees themselves, and not only the corn, a bush or a post right before the eye: twelve points from the knees to the neck.
    // In a narrow place the eye comes close, and some of them lie outside of the picture. The view is turned up or down for it, as the game does
    if (up !== undefined) { G.cam.pitch = up; await wait(1); G.skip(.6); await wait(3); }
    const own = [-.18, 0, .18].flatMap(s => [.5, .85, 1.2, 1.5].map(h => before(S.p.x + Math.cos(a) * s, S.feet + h, S.p.z - Math.sin(a) * s))), hid = own.filter(q => q >= .8 && q < 1e6).length;
    if (hid > 4) no.push(`something stands before the hero (${hid} of 12 points)`); else if (!own.some(q => q < .8)) no.push('the hero is not in the picture');
    if (S.water) no.push('in the water'); if (!S.grounded) no.push('not on the ground');
    // whoever is about to ring a bell or to slide may touch it, as long as nothing pushes them away and there is a way out. A slope is as high as it is right there, just as for somebody who walks on it
    const clear = (X, Z) => { let ok = true; C.near(X, Z, .35, i => { if (C.Y[i * 3] < S.feet + 1.7 && (C.sl?.[i] ? C.top(i, X, Z) : C.Y[i * 3 + 2]) > S.feet + .5 && C.dist(i, X, Z) < .35) ok = false; }); return ok; };
    const room = eight((u, w) => clear(S.p.x + u * .7, S.p.z + w * .7));
    if (!clear(S.p.x, S.p.z) && (m.when !== 'done' || !room || d > .5)) no.push(`in a wall (${room} of 8 ways out, pushed ${d.toFixed(1)} m)`);
    // a sight needs room before it; what is hidden stands right before one's nose
    const w = m.to && m.when !== 'done' && !m.hide && C.ray(x, y + 1.5, z, Math.sin(a), 0, Math.cos(a), 3, {}); if (w && w.p >= 0) no.push(`a wall ${w.t.toFixed(1)} m in front`);
    if (m.at && m.when !== 'done' && Math.hypot(S.p.x - m.at[0], S.feet - m.at[1], S.p.z - m.at[2]) >= m.at[3]) no.push('not in its circle');
    if (no.length) o.fall.push(`${m.id} (${f(to)}): ${no.join(', ')}`);
  }
  return o;
};
const city = async id => {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }), err = [];
  p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (loud(m) && !/404/.test(m.text())) err.push(m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${port}/?test=1&${id === 'meridian' ? '' : 'land=' + id}`); await p.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  // the game also calls itself ready when loading went wrong
  if (!await p.evaluate(() => !!window.__game.place)) { ok(id + ' opens', false, err.slice(0, 4).join(' | ')); return void await p.close(); }
  const r = await p.evaluate(look, milesOf(id));
  ok(id + ' every vehicle is there', !r.rides.length, r.rides.join(' ') || r.kinds + ' kinds');
  ok(id + ' every place is on the map', !r.out.length, r.out.join('; '));
  ok(id + ' firm ground and a free view wherever somebody is set down', !r.fall.length, r.fall.join('; ') || r.n + ' spots');
  ok(id + ' nobody on foot where a car may go fast', !r.folk.length, r.folk.join('; ') || r.fast + ' stretches of road');
  ok(id + ' no errors', !err.length, err.slice(0, 4).join(' | ')); await p.close();
};
// two at a time: all five would not fit into every memory
const ids = some.length ? some : LANDS; await Promise.all([0, 1].map(async k => { for (const id of ids.filter((_, i) => i % 2 === k)) await city(id); }));
await b.close(); srv.kill(); console.log(bad ? bad + ' problems' : 'no problems'); process.exit(bad ? 1 : 0);
