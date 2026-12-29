// The photographed surfaces of the prefab builder: every name has its pictures and its layer, and every shape comes out whole.
import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { L } from '../src/world/city.js';
import { MATERIALS } from '../src/world/lands/index.js';
import { PB, M } from '../src/world/prefabs.js';
import { SCAN, OWN, surfacesOf, surfaceOf } from '../src/world/surfaces.js';

const size = f => statSync(new URL(`../assets/${f}.webp`, import.meta.url)).size;

test('every surface has its pictures, and they stay small', () => {
  assert.deepEqual(Object.keys(SCAN), [...Object.keys(L), ...MATERIALS], 'the layers of the texture arrays in this order');
  for (const [city, l] of Object.entries(OWN)) {
    const files = Object.entries(l).map(([n, q]) => q.file ?? n), sum = end => files.reduce((s, f) => s + size(f + '_c' + end) + size(f + '_n' + end), 0) / 2 ** 20;
    assert.ok(files.length <= 6, city);
    assert.ok(sum('2') < 20 && sum('') < 6, `${city}: ${sum('2')} MB for computers, ${sum('')} MB for phones`);
    for (const [n, q] of Object.entries(l)) {
      assert.ok(SCAN[q.like], `${n} looks like ${q.like} elsewhere`);
      assert.ok(!SCAN[n], n + ' is taken');
    }
    surfacesOf(city);
    Object.keys(l).forEach((n, i) => assert.equal(surfaceOf(n).at, Object.keys(SCAN).length + i));
  }
  surfacesOf('meridian');
  assert.equal(surfaceOf('ice').at, SCAN[OWN.valdorne.ice.like].at, 'a thing from another city');
});

test('every surface fits every shape', () => {
  for (const city of Object.keys(OWN)) {
    surfacesOf(city);
    for (const name of [...Object.keys(SCAN), ...Object.keys(OWN[city])]) {
      const b = new PB(), q = surfaceOf(name);
      b.scan(name, 0x886644, { wear: 1, moss: 1, rough: .5, seed: 3 });
      b.box(-1, 0, -1, 1, 3, 1).bev(2, 0, 0, 3, 1, 1, .02, 'b').bar([0, 0, 0], [0, 3, 1], .1).cyl([4, 0, 0], [4, 3, 0], .1).cyl([6, 0, 0], [6, 3, 0], 1, .8, 16);
      b.lathe([[.5, 0], [.7, 1], [.2, 2]], 12, 8, 0).tri([0, 0, 5], [1, 0, 5], [0, 1, 5]).quad([0, 3, 0], [4, 3, 0], [4, 5, 3], [0, 5, 3]);
      const d = b.data(), n = d.P.length / 3;
      for (const [k, a] of Object.entries(d)) assert.ok(a.every(Number.isFinite), `${name}: ${k}`);
      assert.ok(Math.max(...d.I) < n);
      assert.equal(d.E.length, n * 4);
      for (let i = 0; i < n; i++) { assert.equal(d.K[i * 4 + 3] & 63, q.at, name); assert.equal(d.K[i * 4 + 2] >> 6, 0, name + ' stands outside'); }
      if (!q.joints) continue;
      // a lath shows one board and no gap
      const s = new PB(), across = q.lie > 2 ? 1 : 0;
      for (let i = 0; i < 20; i++) {
        s.scan(name, 0xffffff, { seed: i }).quad([0, 0, 0], [.05, 0, 0], [.05, 2, 0], [0, 2, 0]);
        const u = [...s.data().U].slice(-8).filter((_, k) => k % 2 === across), lo = Math.min(...u), hi = Math.max(...u);
        assert.ok(q.joints.some((j, k) => j <= lo + 1e-6 && hi <= q.joints[k + 1] + 1e-6), `${name}: ${lo} to ${hi}`);
      }
    }
  }
  surfacesOf('meridian');
});

test('a box with cut edges is closed and looks outwards', () => {
  const b = new PB();
  b.s(0x808080).bev(0, 0, 0, 2, 1, 3, .05);
  const { P, I, N } = b.data(), at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  let v = 0;
  for (let i = 0; i < I.length; i += 3) {
    const [p, q, r] = [at(I[i]), at(I[i + 1]), at(I[i + 2])], c = [q[1] * r[2] - q[2] * r[1], q[2] * r[0] - q[0] * r[2], q[0] * r[1] - q[1] * r[0]];
    v += (p[0] * c[0] + p[1] * c[1] + p[2] * c[2]) / 6;
    const e = [0, 1, 2].map(k => q[k] - p[k]), f = [0, 1, 2].map(k => r[k] - p[k]), g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    assert.ok(g[0] * N[I[i] * 4] + g[1] * N[I[i] * 4 + 1] + g[2] * N[I[i] * 4 + 2] > 0, 'triangle ' + i / 3);
  }
  assert.ok(v < 6 && v > 6 - 24 * .05 * .05, 'volume ' + v);
  assert.equal(I.length / 3, 44);
});

test('a face for which no coordinates are given can be drawn with any pen', () => {
  const face = u => [...new PB().s(0x808080).quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], u, null, true).data().U];
  assert.deepEqual(face(null), [0, 0, 1, 0, 1, 1, 0, 1]);
  assert.deepEqual(face(undefined), face(null));
});

test('a pen keeps its flags, its share of colour and its room apart', () => {
  const b = new PB();
  for (const name of ['planks', 'stucco', 'paintedMetal']) for (const room of [0, .34, .7, 1]) for (const inst of [0, .5, 1]) {
    b.scan(name, 0xffffff, { wear: 1, moss: 1, room, inst });
    assert.equal(b.k[2] >> 6, Math.round(room * 3), name);
    assert.equal(b.k[2] & 63, 63, name);
    assert.equal(b.k[1] & 63, Math.round(inst * 31), name);
    assert.equal(b.k[1] >> 7, surfaceOf(name).lie === 2 ? 1 : 0, name);
  }
  // sheet metal is told by flakes without paint, its slats by boards that run up
  for (const [name, up] of [['sheet', 0], ['louvre', 128]]) {
    b.scan(name, 0x808080);
    assert.deepEqual([b.k[0] & 64, b.k[1] & 192, b.k[3] & 63], [64, up, SCAN.paintedMetal.at], name);
  }
});

test('only a large face of something even is put together from several places, and a board gives the pen its colour back', () => {
  const b = new PB(), wide = i => b.K[i * 4 + 1] & 32, box = s => { const i = b.n; b.box(0, 0, 0, s, s, s); return wide(i); };
  b.scan('stucco', 0x886644, { inst: 1 });
  assert.deepEqual([box(1), box(9), box(1)], [0, 32, 0]);
  b.scan('brickRed', 0x886644);
  assert.equal(box(9), 0);
  b.scan('planks', 0x886644);
  const c = [...b.c], i = b.n;
  b.box(0, 0, 0, .1, .1, 3).bar([0, 0, 0], [0, 3, 0], .1).cyl([0, 0, 0], [0, 3, 0], .1);
  assert.deepEqual(b.c, c);
  assert.ok(new Set(b.C.filter((_, k) => k >= i * 4 && k % 4 === 0)).size > 2, 'boards of different age');
});
