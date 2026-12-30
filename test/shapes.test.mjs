// Every shape of every city, without a browser: `node --test test/shapes.test.mjs` takes a second or two
import test from 'node:test'; import assert from 'node:assert/strict';
import { PREFABS, buildPrefab } from '../src/world/prefabs.js'; import '../src/world/lands/landprefabs.js'; import '../src/world/craft.js'; import '../src/world/machines.js'; import '../src/world/sets.js'; import '../src/world/more/index.js'; import '../src/world/fleet.js';
import grotto, { WHALE } from '../src/world/more/carillon_grotto.js'; import { inside } from '../src/world/poly.js';

test('every shape is whole: all coordinates are numbers, every triangle has its corners', () => {
  const bad = []; for (const name in PREFABS) { const d = buildPrefab(name), n = d.P.length / 3; for (const k of ['P', 'N', 'C', 'K', 'U', 'E']) { const at = d[k] ? d[k].findIndex(v => !Number.isFinite(v)) : -1; if (at >= 0) bad.push(`${name}.${k}[${at}] is ${d[k][at]}`); }
    if (d.I.some(i => i >= n)) bad.push(name + ' has a triangle without a corner'); }
  assert.deepEqual(bad, []); });

// src/render/pipeline.js finds it in one go over the numbers. three does the same with two calls for every corner
test('the ball round a shape sits in the middle of its box and just holds all its corners', async () => {
  const THREE = await import('three'); await import('../src/render/pipeline.js');
  const ball = a => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeBoundingSphere(); return [g, g.boundingSphere]; };
  for (const name of Object.keys(PREFABS).slice(0, 60)) { const P = Float32Array.from(buildPrefab(name).P), [g, s] = ball(P), c = new THREE.Box3().setFromBufferAttribute(g.attributes.position).getCenter(new THREE.Vector3()), v = new THREE.Vector3();
    let r = 0; for (let i = 0; i < P.length; i += 3) r = Math.max(r, v.fromArray(P, i).distanceTo(c)); assert.ok(s.center.distanceTo(c) < 1e-6 && Math.abs(s.radius - r) < 1e-4, `${name}: ${s.radius} instead of ${r}`); }
  assert.equal(ball(new Float32Array(0))[1].radius, 0); });

test('the stone whale of Carillon is solid wherever it is drawn as rock, and its cave is open from the beach to the blowhole', () => {
  const P = [], { X, Z, HOLE, rock } = WHALE, solid = (x, y, z) => P.some(({ poly, y0, y1 }) => y > y0 && y < y1 && inside(poly, X + x, Z + z)); let all = 0, hollow = 0;
  grotto().build({ land: { h: () => 0 }, plots: [], prop() { }, C: { prism(poly, y0, y1) { const p = { poly, y0, y1 }; P.push(p); return p; } } });
  for (let x = -14.5; x < 18; x++) for (let z = -40.5; z < 19; z++) for (let y = .6; y < 19; y++) if (rock(x, y, z) < -.7) { all++; if (!solid(x, y, z)) hollow++; }
  assert.ok(all > 2000 && hollow < all * .01, `${hollow} of ${all} cubic metres of rock let people in`); for (let z = 20; z > HOLE[1]; z -= .5) assert.ok(!solid(3, 1.2, z), `the way in is shut ${z} m from the middle`); });

test('the water tank on a roof is solid where it is drawn and nowhere else: in the lands an invisible block hung over it, and masts stood on that', async () => {
  const { City } = await import('../src/world/city.js'), { LandCity } = await import('../src/world/lands/landcity.js');
  for (const id of [undefined, 'hanlu', 'carillon', 'valdorne', 'ravipura']) {
    const c = Object.assign(Object.create((id ? LandCity : City).prototype), { id, props: new Map(), prisms: [], perch: [], R: () => .5 }); c.tank(0, 10, 0, 1, 0, 0); assert.equal(c.props.size + c.prisms.length + c.perch.length, 3);
    const [[name, at]] = c.props, { P } = buildPrefab(name), [{ poly, y0, y1 }] = c.prisms, [[, tip, , up]] = c.perch; let top = 0, r = 0; for (let i = 0; i < P.length; i += 3) { top = Math.max(top, 10 + P[i + 1] * at[4]); r = Math.max(r, Math.hypot(P[i], P[i + 2]) * at[4]); }
    assert.ok(y0 >= 10 && y1 < top + .05 && y1 > top - 2 && poly.every(([x, z]) => Math.hypot(x, z) < r + .05), `${id ?? 'meridian'}: ${name} is drawn up to ${top.toFixed(1)} m, solid from ${y0} to ${y1}`); assert.ok(up ? Math.abs(tip - up - 10) < .01 : Math.abs(tip - top) < .5, `${id ?? 'meridian'}: whoever sits on it sits at ${tip}`);
  }
});
test('nobody walks through the house of the keeper in the Yard of Hours', async () => {
  const { build } = await import('../src/world/more/ravipura_hours.js'), P = [], homes = [];
  build({ plots: [], spots: [], prop(n, ...at) { if (n.startsWith('home')) homes.push(at); }, C: { perch: [], prism(poly, y0, y1) { const p = { poly, y0, y1 }; P.push(p); return p; } } }); assert.equal(homes.length, 1);
  for (const [x, y, z] of homes) for (const u of [-2, 0, 2]) for (const v of [-2, 0, 2]) assert.ok(P.some(({ poly, y0, y1 }) => y0 < y + 1 && y1 > y + 5 && inside(poly, x + u, z + v)), `hollow at ${u}, ${v}`);
});
