// The world's chart and the lands agree: every road and railway that leads into another land has its mouth where atlas.js says, and there is a gate for it
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { LINKS, EDGE, PLACE, beyond, link } from '../src/world/atlas.js';
test('roads and railways into other lands start and end where the chart says', async () => {
  // a page without a screen: whatever is painted on a canvas goes nowhere
  const brush = new Proxy({}, { get: (o, k) => k === 'measureText' ? () => ({ width: 9 }) : o[k] ?? (() => { }), set: (o, k, v) => (o[k] = v, true) });
  globalThis.document ??= { getElementById: () => null, baseURI: 'http://127.0.0.1/', createElement: () => ({ getContext: () => brush }) };
  globalThis.fetch = async u => new Response(fs.readFileSync(new URL('../assets/' + String(u).split('/').pop().split('?')[0], import.meta.url)));
  const { Land } = await import('../src/world/lands/land.js'), { gate } = await import('../src/world/lands/mouthshapes.js'), { PREFABS } = await import('../src/world/prefabs.js'), { Ways } = await import('../src/world/lands/ways.js'), { settle, gates } = await import('../src/world/lands/mouths.js'), { landPlan } = await import('../src/world/lands/cityplan.js'), { LandCity } = await import('../src/world/lands/landcity.js'), { marksOf } = await import('../src/world/lands/marks.js'), { LandCollider } = await import('../src/world/lands/landcollide.js'), { NH, SPAN } = await import('../src/world/lands/geo.js'); await import('../src/world/lands/landprefabs.js');
  // how many perches there are outside the towns, a number for where they are, and the next number of the country's row: the finds and the masts of the first days hang on them
  const STAYS = { hanlu: [69, -1978703317, .140011], carillon: [84, -2057082643, .010512], valdorne: [66, -1272881573, .440367], ravipura: [37, -153614908, .546967] }, sum = a => a.reduce((x, v) => (Math.imul(x, 31) + Math.round(v * 100)) | 0, 0);
  for (const id of ['hanlu', 'carillon', 'valdorne', 'ravipura']) {
    const land = await new Land(id).load(), all = LINKS.flat().filter(e => e[0] === id); assert.equal(land.mouths.length, all.length, id);
    for (const [, way, x, z] of all) {
      const m = land.mouths.find(m => m.way === way), l = land.ways.find(w => w.name === way), e = EDGE[id]; assert.ok(Math.hypot(m.x - x, m.z - z) < 15, `${id}: ${way} begins at ${Math.round(m.x)}, ${Math.round(m.z)}`);
      assert.ok(m.x > e[0] && m.x < e[2] && m.z > e[1] && m.z < e[3], way + ' lies inside the borders'); assert.ok(PREFABS[gate(id, l.w / 2)], `${id} has a gate as wide as ${way}`); assert.equal(link(m.to, m.on).to, id, 'and back');
      // over the tunnel there is a hill
      let least = 1e9, far = 0; for (let i = 1; i < l.n; i++) { const q = i * 4; far += Math.hypot(l.p[q] - l.p[q - 4], l.p[q + 2] - l.p[q - 2]); if (far > m.s + 18) least = Math.min(least, land.h(l.p[q], l.p[q + 2]) - l.p[q + 1]); }
      assert.ok(least > 7, `${way}: ${least.toFixed(1)} m of hill over the road`);
    }
    // the country stands where it stood before there were tunnels. No hill has come down on a house, and none stands in the way
    const flat = new Map(land.was.y), plan = landPlan(id, land), ways = new Ways(land, plan), city = Object.assign(new LandCity(plan), { marks: marksOf(id) }), country = settle(id, plan, land, ways, city); assert.deepEqual([city.perch.length, sum(city.perch.flat()), +country.R().toFixed(6)], STAYS[id], id + ': what stands outside the towns has moved');
    const cell = (x, z) => Math.round((z - land.z0) / SPAN * NH - .5) * NH + Math.round((x - land.x0) / SPAN * NH - .5); for (const { cx, cz } of city.b) for (const a of [-6, 0, 6]) for (const b of [-6, 0, 6]) { const k = cell(cx + a, cz + b); assert.ok(Math.abs(land.H[k] - (flat.get(k) ?? land.H[k])) < .5, `${id}: the ground at the house at ${Math.round(cx)}, ${Math.round(cz)} has changed`); }
    for (const m of ways.mouths) for (const { bb } of city.prisms) { const x = (bb[0] + bb[2]) / 2 - m.x, z = (bb[1] + bb[3]) / 2 - m.z, u = x * m.tx + z * m.tz, v = x * m.nx + z * m.nz; assert.ok(u < -20 || u > 60 || Math.abs(v) > m.h + 7, `${id}: something stands ${Math.round(u)} m before the mouth of ${m.l.name}`); }
    // on bridges and in tunnels there is a road from edge to edge, on the outside of a bend, too: one fell through the deck there
    for (const l of ways.list) if (l.p.some((v, i) => i % 4 === 3 && v)) for (let s = .1, q = {}; s < l.len; s += .25) if (ways.pos(l, s, 0, q).k) for (const t of [-1, -.8, -.6, -.4, .4, .6, .8, 1]) { ways.pos(l, s, t * (l.h - .15), q); assert.ok(ways.at(q.x, q.z, q.y + 1.2)?.y > q.y - 1.2, `${id}: a hole in ${l.name ?? l.kind} at ${Math.round(q.x)}, ${Math.round(q.z)}`); }
    // the roofs over the platforms carry whoever lands on them: one fell through onto the platform
    const col = Object.assign(new LandCollider([...city.prisms, ...country.huts()], { slab: [], ghats: [] }, plan, land), { ways, base: () => -99 }), roofs = country.lists.get('canopyM'); assert.ok(roofs.length > 99);
    for (let i = 0; i < roofs.length; i += 9) for (const u of [-2.9, 0, 2.9]) for (const v of [-1.9, 0, 1.6]) { const [x, y, z, a] = roofs.slice(i, i + 4), X = x + Math.cos(a) * u + Math.sin(a) * v, Z = z - Math.sin(a) * u + Math.cos(a) * v; assert.ok(Math.abs(col.floor(X, Z, y + 6).y - y - 3.74 - v * .113) < .08, `${id}: the roof of a station at ${Math.round(X)}, ${Math.round(Z)}`); }
    // and on the flat roofs of the lone houses one stands where they are drawn, behind the parapet: one stood in the air as high as its top. The small house on it is solid
    for (const [n, w, d, h] of [['homeFlat', 8.6, 8, 6], ['homeMud', 9, 7.4, 3.2], ['homeMud2', 8, 7.4, 6.1]]) for (let l = country.lists.get(n) ?? [], i = 0; i < l.length; i += 9) for (const [u, v, up] of [[w / 2 - 1, 0, .05], [0, d / 2 - 1, .05], [w / 2, 1, .8], [1.8 - w / 2, 1.8 - d / 2, 2.3]]) {
      const [x, y, z, a] = l.slice(i, i + 4), X = x + Math.cos(a) * u + Math.sin(a) * v, Z = z - Math.sin(a) * u + Math.cos(a) * v, f = col.floor(X, Z, y + h + 3).y - y - h; assert.ok(Math.abs(f - up) < .03, `${id}: ${f.toFixed(2)} instead of ${up} m over the roof of ${n} at ${Math.round(x)}, ${Math.round(z)}`);
    }
    // everything that stands at the mouths has a shape and a place, and the crossings learn where they lead to
    const things = [], scene = { add() { } }, st = { lamps: [], shrubs: [] }; country.prop = (...a) => things.push(a);
    const G = gates({ scene, env: scene }, country, st, n => n); assert.equal(G.length, all.length, id + ': gates'); for (const g of G) assert.ok(all.some(e => e[1] === g.way) && g.far > 1000 && Math.hypot(g.tx, g.tz) > .99 && g.l && PLACE[g.to], g.way);
    assert.ok(things.length > 40 && st.lamps.length >= all.length * 3); for (const [n, ...p] of things) assert.ok(PREFABS[n] && p.slice(0, 4).every(Number.isFinite), `${id}: ${n} ${p}`); for (const l of [...st.lamps, ...st.shrubs, ...country.fixed]) assert.ok(l.slice(0, 3).every(v => typeof v !== 'number' || Number.isFinite(v)), id + ': ' + l);
  }
});
test('whichever way one leaves a land, another one lies ahead', () => {
  for (const id in PLACE) { const e = EDGE[id]; for (let a = 0; a < 6.28; a += .1) { const n = beyond(id, (e[0] + e[2]) / 2 + Math.cos(a) * 6900, (e[1] + e[3]) / 2 + Math.sin(a) * 6900, Math.cos(a), Math.sin(a)); assert.ok(n.to in PLACE && n.to !== id, id); const t = EDGE[n.to]; assert.ok(n.x > t[0] && n.x < t[2] && n.z > t[1] && n.z < t[3], `${id} to ${n.to}`); } }
});
test('nobody comes over a border on a course that soon leads out of the land again', async () => {
  const { Border } = await import('../src/game/border.js'), { here } = await import('../src/world/here.js'), B = Object.assign(Object.create(Border.prototype), { G: { col: { water: () => 0 /* boats: water everywhere */ } } }), was = here.edge;
  for (const id in PLACE) { const [x0, z0, x1, z1] = here.edge = EDGE[id]; for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [z0, (z0 + z1) / 2, z1]) for (let a = 0; a < 6.28; a += .1) {
    const [X, Z, yaw] = B.inward({ at: [x, 0, z], yaw: a }); for (const y of [yaw, B.fairway(X, Z, yaw)]) assert.ok(B.within(X + Math.sin(y) * 2500, Z + Math.cos(y) * 2500, 0), `${id}: from ${x}, ${z} on course ${y.toFixed(2)}`); } }
  here.edge = was;
});
test('The Tube of New Meridian: all of it can be drawn and is solid, and its road goes from the last avenue to where the crossing begins', async () => {
  const { theTube, tubeWay } = await import('../src/world/more/meridian_tube.js'), { TUBE } = await import('../src/world/atlas.js'), { PREFABS } = await import('../src/world/prefabs.js'), { GB } = await import('../src/world/ground.js');
  const prisms = [], city = { perch: [], props: [], prism(poly, y0, y1, o = {}) { assert.ok(y1 > y0 && poly.flat().every(Number.isFinite)); const p = { poly, y0, y1, ...o }; prisms.push(p); return p; }, prop(...a) { this.props.push(a); } }; theTube({ city });
  let n = 0; for (const s of city.plots) for (const k of ['b', 'f', 'g']) { assert.ok(s[k].P.every(Number.isFinite), s.id + ' ' + k); n += s[k].I.length / 3; } assert.ok(n > 20000 && n < 70000, n + ' triangles'); assert.ok(prisms.length > 150); for (const [name] of city.props) assert.ok(PREFABS[name], name);
  // nothing solid stands in the lanes, from the avenue to where one is over
  for (let u = 20; u > -90; u -= 2) for (const t of [-3, 0, 3]) { const x = TUBE.x + TUBE.tx * u, z = TUBE.z + t; assert.ok(!prisms.some(({ poly, y0, y1 }) => y0 < 3.5 && y1 > .5 && poly.reduce((i, [ax, az], k) => { const [bx, bz] = poly[(k + 1) % poly.length]; return (az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax ? !i : i; }, false)), `${u} m before the mouth`); }
  const g = new GB(); tubeWay(g); const xs = g.p.filter((_, i) => i % 3 === 0); assert.ok(xs.every(Number.isFinite) && Math.max(...xs) > TUBE.x + 140 && Math.min(...xs) < 2540);
});

test('on foot at the wall of a tunnel one is held, and does not slide down the slope of the mountain above', async () => {
  const { LandCollider } = await import('../src/world/lands/landcollide.js'), S = { p: { x: 4, y: .9, z: 0 }, v: { x: 5, y: 0, z: 0 }, feet: 0, groundP: -1 };
  const c = Object.assign(Object.create(LandCollider.prototype), { town: () => false, land: { gx: 0, gz: 3, h: () => 40 }, ways: { at: () => null, bore: () => ({ l: { h: 2.6 }, side: 4, nx: 1, nz: 0, y: 0 }) } });
  c.meet(S, true); assert.equal(S.p.x.toFixed(2), '2.80'); assert.equal(S.v.x, 0, 'nor does the speed go on into the rock: the camera looks ahead by it'); S.v.z = 3; c.grip(S, .1); assert.deepEqual(S.v, { x: 0, y: 0, z: 3 });
  c.ways.bore = () => null; c.grip(S, .1); assert.ok(S.v.z < 0, 'out in the open it does slide');
});
test('whoever flies in a tunnel stays under its arch, and a ray ends at its wall', async () => {
  const { LandCollider } = await import('../src/world/lands/landcollide.js'), { room } = await import('../src/world/tunnel.js'), h = 2.6, way = x => Math.abs(x) < h + 1.2 ? { l: { h }, k: 2, side: x, nx: 1, nz: 0, y: 0 } : null;
  const c = Object.assign(Object.create(LandCollider.prototype), { town: () => false, land: { gx: 0, gz: 0, h: () => 40 }, ways: { at: way, bore: way } });
  for (const [x, y] of [[9, 2], [9, 5], [-7, 9], [2, 12], [-12, 0]]) { const S = { p: { x: 0, y: 2, z: 0 }, v: { x, y, z: 4 }, feet: 1.1 }; for (let i = 0; i < 120; i++) { for (const k of ['x', 'y', 'z']) S.p[k] += S.v[k] / 120; S.feet = S.p.y - .9; c.meet(S); assert.ok(Math.abs(S.p.x) <= room(h, S.p.y + .9), `${x}, ${y}: ${S.p.x.toFixed(2)} from the middle, ${S.p.y.toFixed(2)} up`); } assert.ok(S.p.z > 3.9, 'and flies on'); }
  for (const [dx, dy, t] of [[1, 0, 3.3], [-1, 0, 3.3], [0, 1, 4.5], [0, -1, 2]]) assert.ok(Math.abs(c.vault(0, 2, 0, dx, dy, 0, 20, {}).t - t) < .03, `${dx}, ${dy}`);
});
