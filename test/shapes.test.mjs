// Every shape of every city, without a browser: `node --test test/shapes.test.mjs` takes a second or two
import test from 'node:test'; import assert from 'node:assert/strict';
import { PREFABS, buildPrefab } from '../src/world/prefabs.js'; import '../src/world/lands/landprefabs.js'; import '../src/world/craft.js'; import '../src/world/machines.js'; import '../src/world/sets.js'; import '../src/world/more/index.js'; import '../src/world/fleet.js';
import grotto, { WHALE } from '../src/world/more/carillon_grotto.js'; import { inside } from '../src/world/poly.js';

test('every shape is whole: all coordinates are numbers, every triangle has its corners', () => {
  const bad = []; for (const name in PREFABS) { const d = buildPrefab(name), n = d.P.length / 3; for (const k of ['P', 'N', 'C', 'K', 'U', 'E']) { const at = d[k] ? d[k].findIndex(v => !Number.isFinite(v)) : -1; if (at >= 0) bad.push(`${name}.${k}[${at}] is ${d[k][at]}`); }
    if (d.I.some(i => i >= n)) bad.push(name + ' has a triangle without a corner'); }
  assert.deepEqual(bad, []); });
test('the stone whale of Carillon is solid wherever it is drawn as rock, and its cave is open from the beach to the blowhole', () => {
  const P = [], { X, Z, HOLE, rock } = WHALE, solid = (x, y, z) => P.some(({ poly, y0, y1 }) => y > y0 && y < y1 && inside(poly, X + x, Z + z)); let all = 0, hollow = 0;
  grotto().build({ land: { h: () => 0 }, plots: [], prop() { }, C: { prism(poly, y0, y1) { const p = { poly, y0, y1 }; P.push(p); return p; } } });
  for (let x = -14.5; x < 18; x++) for (let z = -40.5; z < 19; z++) for (let y = .6; y < 19; y++) if (rock(x, y, z) < -.7) { all++; if (!solid(x, y, z)) hollow++; }
  assert.ok(all > 2000 && hollow < all * .01, `${hollow} of ${all} cubic metres of rock let people in`); for (let z = 20; z > HOLE[1]; z -= .5) assert.ok(!solid(3, 1.2, z), `the way in is shut ${z} m from the middle`); });
