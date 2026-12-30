// The words and numbers of all milestones, without a browser: see miles.mjs. A slip in the data of a city (src/game/extra) shows here at once.
// And the traffic on the country roads: it goes round the cars that wait there for the hero
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
test('milestones: ids, words and ways of counting', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('miles.mjs', import.meta.url)), 'words'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
test('traffic goes round a car that waits at the edge of the road, and stops for the hero', async () => {
  // a page without a screen: whatever is painted on a canvas goes nowhere
  const brush = new Proxy({}, { get: (o, k) => k === 'measureText' ? () => ({ width: 9 }) : o[k] ?? (() => { }), set: (o, k, v) => (o[k] = v, true) }), { sin, cos, abs, min, max } = Math;
  globalThis.document ??= { getElementById: () => null, baseURI: 'http://127.0.0.1/', createElement: () => ({ getContext: () => brush }) };
  globalThis.fetch = async u => new Response(fs.readFileSync(new URL('../assets/' + String(u).split('/').pop().split('?')[0], import.meta.url)));
  const { Land } = await import('../src/world/lands/land.js'), { Ways } = await import('../src/world/lands/ways.js'), { Movers } = await import('../src/world/lands/movers.js');
  const { SPEC } = await import('../src/world/street.js'), { milesOf } = await import('../src/game/milestones.js'), { l: L, w: W } = SPEC.sedan;
  // how far two cars are apart, less than 0 when they touch
  const gap = (a, b) => Math.max(...[[a, b], [b, a]].map(([p, q]) => max(...[[sin(q.yaw), cos(q.yaw), q.L], [-cos(q.yaw), sin(q.yaw), q.W]].map(([x, z, h]) =>
    abs((p.x - q.x) * x + (p.z - q.z) * z) - h - p.L * abs(sin(p.yaw) * x + cos(p.yaw) * z) - p.W * abs(sin(p.yaw) * z - cos(p.yaw) * x)))));
  let places = 0; for (const id of ['hanlu', 'carillon', 'valdorne', 'ravipura']) {
    const land = await new Land(id).load(), ways = new Ways(land, { id, roads: [] }), M = Object.assign(Object.create(Movers.prototype), { ways, k: 0 });
    for (const m of milesOf(id, 'halyard')) if (m.near === 'car' && m.at && !m.from) {
      const at = l => ways.near(l, m.at[0], m.at[2]), l = ways.list.filter(l => l.kind === 'road').sort((a, b) => at(a).d - at(b).d)[0], s = at(l).s - (m.run ?? 240); if (s < 150) continue;
      const it = { ...ways.pose(l, s, 1.4, l.h - W - .15, 1, {}), L, W }, own = { ...M.on(it.x, it.y, it.z), L, W }, bend = M.bends(l, 4.5);
      assert.ok(abs(own.s - s) < .3, `${m.id}: at ${own.s} instead of ${s}`); places++;
      // one car comes along from behind. me: where the hero is, from the moment it is `at` metres away on
      const pass = (kind, v, me, at = 999) => {
        const S = SPEC[kind], c = { shape: [[0, S.l, S.w]], L: S.l, W: S.w, s: s - 120, v, v0: v, off: l.h / 2, x: 0, z: 0 }, lane = c.lane = { l, dir: 1, bend, cars: [c] };
        let near = 9; M.lanes = [lane]; M.rest = [own]; own.own = false;
        for (let t = 0; t < 1500 && c.s < s + 60; t++) {
          const by = s - c.s < at; own.own = me === own && by; M.drive(lane, 1 / 60, by ? me : null, c); near = min(near, gap(c, it));
        }
        assert.ok(near > .1, `${m.id}: a ${kind} comes within ${near.toFixed(2)} m of the waiting car`); return c;
      };
      for (const [kind, v] of [['sedan', 22], ['truck', 15]]) {
        const c = pass(kind, v); assert.ok(c.s > s + 59 && abs(c.aside) < .03, `${m.id}: a ${kind} does not get by, or not back into its lane: ${c.s - s} ${c.aside}`);
      }
      // the hero stands in the road beside it, then gets in while somebody is that close
      const c = pass('sedan', 18, { l, s, side: own.side - W - .7 }); assert.ok(s - c.s - c.L > 7.5, `${m.id}: it stops ${s - c.s - c.L} m behind the hero`);
      for (const at of [40, 24, 12, 5]) pass('sedan', 18, own, at);
    } }
  assert.ok(places > 6, `only ${places} places`);
});
