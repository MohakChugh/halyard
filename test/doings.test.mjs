// Things to do and hidden places without a browser: the way through points, what a telescope can see, and whether every entry has what its kind needs (docs/doings.md).
import test from 'node:test'; import assert from 'node:assert/strict';
import { Way, Doings } from '../src/game/doings.js'; import { LET } from '../src/game/letgo.js'; import { EXTRA } from '../src/game/extra/index.js';
const { hypot, abs } = Math, off = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('a way passes through its points and is measured in metres', () => {
  const p = [[0, 10, 0], [8, 6, 1], [12, 5, 9], [6, 2, 14]]; for (const loop of [false, true]) {
    const w = new Way(p, loop), at = s => { const q = w.at(s, {}); return [q.x, q.y, q.z]; };
    for (let s = 0; s + 1 < w.L; s++) { const d = off(at(s), at(s + 1)); assert(d < 1.001 && d > .85, `${d} m between metre ${s} and the next`); }
    for (const a of p) { let m = 9; for (let s = 0; s <= w.L; s += .02) m = Math.min(m, off(at(s), a)); assert(m < .05, `${m} m beside a point`); }
    assert(off(at(w.L), p[loop ? 0 : 3]) < 1e-6);
  }
});

test('a telescope sees over a low hill, before a high one and not through it', () => {
  const see = (top, x) => Doings.prototype.sees.call({ G: { col: { base: X => abs(X - 500) < 40 ? top : 0 } } }, { x: 0, y: 10, z: 0 }, x, 5, 0);
  assert(see(6, 1000)); assert(see(99, 300)); assert(!see(12, 1000));
});

test('every thing to do has what its kind needs', () => {
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite), line = l => l?.length > 1 && l.every((p, i) => nums(p, 3) && (!i || off(p, l[i - 1]) > .1));
  const SOUNDS = ['bell', 'gong', 'drum', 'chime', 'horn', 'pipe', 'string'], NEED = {
    bell: o => SOUNDS.includes(o.snd?.k ?? 'bell') && (o.notes ?? []).every(f => f > 20), ride: o => typeof o.path === 'string' || line(o.line), slide: o => line(o.line),
    dive: o => nums(o.pool, 4) && o.pool[3] >= 3 && o.pool[1] < o.at[1], spring: o => o.r > 0, lift: o => o.r > 0 && o.h > 0, free: o => !!LET[o.what]?.ask,
    look: o => nums(o.to, 3) && (o.names ?? []).every(([n, ...at]) => n && nums(at, 3)), sit: o => Number.isFinite(o.yaw ?? 0), own: o => !!o.ask };
  const bad = []; for (const [land, { DOINGS = [], SECRETS = [] }] of Object.entries(EXTRA)) {
    for (const o of DOINGS) if (!o.n || !nums(o.at, 3) || !NEED[o.k]?.(o)) bad.push(`${land} ${o.id} (${o.k})`);
    for (const s of SECRETS) if (!s.n || !s.say || !nums(s.at, 3)) bad.push(`${land} ${s.id} (hidden)`);
  }
  assert.deepEqual(bad, []);
});
