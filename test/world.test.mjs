// The model of the whole world (assets/world.bin, tools/build-world.mjs) fits the lands it is made of, and itself where it closes
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { Around } from '../src/world/horizon.js';
import { Land } from '../src/world/lands/land.js';
import { PLACE, SIDE, W, H } from '../src/world/atlas.js';

globalThis.document = { getElementById: () => null, baseURI: new URL('../', import.meta.url).href };
globalThis.fetch = async u => new Response(readFileSync(new URL(u)));
// n places along each side of a square of the world, d metres inside its edge
const round = (id, n, d) => 'nesw'.split('').flatMap(s => Array.from({ length: n }, (_, i) => {
  const [x, z] = PLACE[id].at, t = (i + .5) / n * SIDE, e = s === 'n' || s === 'w' ? d : SIDE - d;
  return s === 'n' || s === 's' ? [x + t, z + e] : [x + e, z + t];
}));

for (const lean of [false, true]) {
  const A = await new Around(lean).load(), { w, h } = A.head, c = W / w;
  test(`the world closes at its edges and holds only heights that can be${lean ? ' (phones)' : ''}`, () => {
    assert.equal(w / h, W / H);
    let lo = 1e9, hi = -1e9; for (let z = 0; z < H; z += 97) for (let x = 0; x < W; x += 97) { const y = A.h(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    assert.ok(lo > -200 && hi < 4000 && hi > 1500, `${lo} to ${hi}`);
    const step = (x, z, a, b) => Math.abs(A.h(x + a * c, z + b * c) - A.h(x, z)), mean = f => { let s = 0; for (let i = 0; i < 2000; i++) s += f(i / 2000); return s / 2000; };
    assert.ok(mean(t => step(W - c / 2, t * H, 1, 0)) < 2 * mean(t => step(W - 9.5 * c, t * H, 1, 0)) + 1, 'a step between the last column and the first');
    assert.ok(mean(t => step(t * W, H - c / 2, 0, 1)) < 2 * mean(t => step(t * W, H - 9.5 * c, 0, 1)) + 1, 'a step between the last row and the first');
  });
  test(`every land lies in the world as it is${lean ? ' (phones)' : ''}`, async () => {
    for (const id of ['carillon', 'valdorne', 'hanlu', 'ravipura']) {
      const L = await new Land(id).load(), [ox, oz] = A.shift(id); let s = 0, n = 0;
      for (const [x, z] of round(id, 300, 60)) { s += (A.h(x, z) - Math.max(L.h(x - ox, z - oz), L.water(x - ox, z - oz))) ** 2; n++; }
      assert.ok(Math.sqrt(s / n) < (lean ? 5 : 3), `${id}: ${Math.sqrt(s / n).toFixed(1)} m off at its edges`);
    }
  });
  test(`no house of the cities hangs in the air${lean ? ' (phones)' : ''}`, () => {
    for (const B of A.boxes) {
      const l = []; for (let i = 0; i < B.length; i += 8) if (B[i + 3]) l.push({ x: B[i], z: B[i + 1], y: B[i + 2] * .05 - 200, r: Math.max(B[i + 3], B[i + 4]) * .25, h: B[i + 5] / 16 });
      for (const b of l) {
        if (b.y < A.h(b.x, b.z) + 12 || b.h < 12 || b.r > 300) continue; // on the ground, or the deck of a bridge, or too small to be seen
        assert.ok(l.some(c => c !== b && Math.hypot(c.x - b.x, c.z - b.z) < Math.max(b.r, c.r) && c.y < b.y && c.y + c.h > b.y - 8), `${b.h | 0} m of a house ${b.y | 0} m up at ${b.x} ${b.z}`);
      }
    }
  });
  test(`round New Meridian lies the sea${lean ? ' (phones)' : ''}`, () => {
    for (const [x, z] of round('meridian', 200, 200)) assert.ok(A.wet(x, z), `land at ${Math.round(x)} ${Math.round(z)}`);
  });
  test(`between the lands no water stands higher than what lies beside it${lean ? ' (phones)' : ''}`, () => {
    const y = (i, j) => A.head.lo + A.Q[(j + h) % h * w + (i + w) % w] * A.head.step, own = (x, z) => Object.values(PLACE).some(({ at: [a, b] }) => x > a && x < a + SIDE && z > b && z < b + SIDE);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
      if (!(A.bit[k >> 3] >> (k & 7) & 1) || y(i, j) - Math.min(y(i + 1, j), y(i - 1, j), y(i, j + 1), y(i, j - 1)) < 8) continue;
      const x = (i + .5) * c, z = (j + .5) * c; assert.ok(own(x, z), `a wall of water at ${Math.round(x)} ${Math.round(z)}`); // Valdorne has a dam
    }
  });
}

// how thick the woods stand (0 to 255) where a land and the picture of the world overlap, and just outside. b: metres of a square to take the mean of
test('the woods of the world are those of the lands, and go on beyond their edges', async () => {
  const pic = async f => {
    const { data, info } = await sharp(new URL(`../assets/${f}.webp`, import.meta.url).pathname).raw().toBuffer({ resolveWithObject: true });
    return { data, w: info.width, h: info.height, c: info.channels };
  };
  const world = await pic('world_m'), mean = (P, x, z, b, k, X, Z) => {
    let s = 0, n = 0; for (let v = 0; v < b; v += 16) for (let u = 0; u < b; u += 16) {
      const i = Math.floor((x + u) / k), j = Math.floor((z + v) / k); s += P.data[((j + Z) % Z * P.w + (i + X) % X) * P.c]; n++;
    } return s / n;
  };
  for (const id of ['carillon', 'valdorne', 'hanlu', 'ravipura']) {
    const own = await pic(`land_${id}_m`), [ax, az] = PLACE[id].at; let s = 0, n = 0, e = 0, m = 0;
    const O = (x, z) => mean(own, x, z, 400, SIDE / own.w, own.w, own.h), A = (x, z) => mean(world, x + ax, z + az, 400, W / world.w, world.w, world.h);
    for (let z = 200; z < SIDE - 400; z += 800) for (let x = 200; x < SIDE - 400; x += 800) { s += Math.abs(O(x, z) - A(x, z)); n++; }
    for (let t = 0; t < SIDE - 400; t += 400) for (const [x, z, a, b] of [[t, 0, 0, -1], [t, SIDE - 400, 0, 1], [0, t, -1, 0], [SIDE - 400, t, 1, 0]]) {
      e += A(x + a * 450, z + b * 450) - O(x, z); m++;
    }
    assert.ok(s / n < 12, `${id}: ${(s / n).toFixed(1)} of 255 off`);
    assert.ok(Math.abs(e / m) < 14, `${id}: ${(e / m).toFixed(1)} of 255 more beyond the edge`);
  }
});
