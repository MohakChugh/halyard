// Every shape of every city, without a browser: `node --test test/shapes.test.mjs` takes a second or two
import test from 'node:test'; import assert from 'node:assert/strict';
import { PREFABS, buildPrefab } from '../src/world/prefabs.js'; import '../src/world/lands/landprefabs.js'; import '../src/world/craft.js'; import '../src/world/machines.js'; import '../src/world/sets.js'; import '../src/world/more/index.js'; import '../src/world/fleet.js';
test('every shape is whole: all coordinates are numbers, every triangle has its corners', () => {
  const bad = []; for (const name in PREFABS) { const d = buildPrefab(name), n = d.P.length / 3; for (const k of ['P', 'N', 'C', 'K', 'U', 'E']) { const at = d[k] ? d[k].findIndex(v => !Number.isFinite(v)) : -1; if (at >= 0) bad.push(`${name}.${k}[${at}] is ${d[k][at]}`); }
    if (d.I.some(i => i >= n)) bad.push(name + ' has a triangle without a corner'); }
  assert.deepEqual(bad, []); });
