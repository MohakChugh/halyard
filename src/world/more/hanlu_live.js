// What moves in the new places of Hanlu Bay, once everything runs. main.js calls update() with every picture; the kit of things to do (game/doings.js) asks for paths, run and on.
// Every part of the map that moves is a class of its own here or beside its shapes: made with (G, this), it has update(dt, seconds, camera) and enters its ways and answers into paths, acts and calls.
import { clamp, lerp, damp, smooth, angDiff, packRGB, lin } from '../../core/util.js';
import { SEA, Track, sin, cos, atan2, hypot, min, max, abs, floor, PI, TAU } from './hanlu_kit.js';
import { TURTLE, pose, onHead } from './hanlu_sea.js';
import { Kites } from './hanlu_kites.js';
import { Hills } from './hanlu_moon.js';
import { Lake } from './hanlu_lake.js';
import { Springs } from './hanlu_springs.js';
import { Rolling } from './hanlu_landing.js';
import { Hush } from './hanlu_hush.js';
import { Garden } from './hanlu_garden.js';
import { Wash } from './hanlu_wash.js';
const WHITE = packRGB(lin('#ffffff')), CELL = 80;

export class Alive {
  constructor(G) {
    Object.assign(this, { G, k: G.country.more, t: 0, paths: {}, acts: {}, calls: {}, hard: [] });
    this.calm(); const { rails } = G, old = rails.boxes; // what moves and carries somebody is asked for together with the boats and trains
    rails.boxes = (x, z, r, out) => { old.call(rails, x, z, r, out); for (const o of this.hard) if (hypot(o.x - x, o.z - z) < r + o.r) out.push(o); return out; };
    this.parts = [Turtle, Kites, Ferries, Hills, Lake, Springs, Rolling, Hush, Garden, Wash, Bells, Steam].map(P => new P(G, this));
  }
  // the boats of the bay keep out of the new places; whoever has started in one of them starts further out
  calm() {
    const { sea, items } = this.G.rails, { wet } = this.k; if (!sea) return;
    for (const [x, z, r] of wet) for (let i = floor((x - r) / CELL); i <= floor((x + r) / CELL); i++) for (let j = floor((z - r) / CELL); j <= floor((z + r) / CELL); j++) sea.set(i * 4096 + j, 0);
    for (const b of items) { if (!b.sea || b.still || !wet.some(([x, z, r]) => hypot(b.x - x, b.z - z) < r + 60)) continue; for (let n = 1; n < 40; n++) { const a = n * 2.4, x = (floor((b.x + cos(a) * n * 60) / CELL) + .5) * CELL, z = (floor((b.z + sin(a) * n * 60) / CELL) + .5) * CELL; if (!this.G.rails.deep(x, z) || wet.some(([X, Z, r]) => hypot(x - X, z - Z) < r + 60)) continue; b.x = x; b.z = z; b.goal = null; break; } }
  }
  run(id, G) { return this.acts[id]?.(G); }
  on(id, n) { this.calls[id]?.(n); }
  update(dt) { this.t += dt; const c = this.G.P.camera.position; for (const p of this.parts) p.update(dt, this.t, c); }
}

// ---- Old Nod. It sleeps with its head in the water. Somebody close by makes it open one eye; the keeper's bell or a hand on its neck wakes it
const [X, Z] = TURTLE, ease = u => u * u * (3 - 2 * u), PIECES = ['tuNeck', 'tuHead', 'tuLid', 'tuLid', 'tuArmR', 'tuLegR', 'tuArmL', 'tuLegL'], FARS = { tuNeck: 'tuNeckF', tuHead: 'tuHeadF', tuArmR: 'tuArmFR', tuArmL: 'tuArmFL', tuLegR: 'tuLegFR', tuLegL: 'tuLegFL', tuLid: null };
class Turtle {
  constructor(G, A) {
    this.G = G; this.A = A; this.d = {}; for (const n in FARS) this.d[n] = G.props.dynamic(n, FARS[n], n === 'tuLid' ? 2 : 1);
    Object.assign(this, { u: 0, eye: 0, look: 0, wake: 0, rest: 70, joy: 0, brow: -9, was: 0, blink: 4, now: PIECES.map(() => [0, 0, 0, 0]), last: PIECES.map(() => [0, 0, 0, 0]), at: { x: X, y: 1, z: Z - 27 } });
    // what one can stand on: the skull and three folds of the neck
    this.pads = [2.5, 1.9, 1.9, 1.9].map(r => { const o = { poly: Array.from({ length: 8 }, () => [0, 0, 1]), y0: -9, y1: -8, e: Array.from({ length: 8 }, (_, i) => [cos((i + .5) * TAU / 8), sin((i + .5) * TAU / 8), 0]), x: X, z: Z, r }; A.hard.push(o); return o; });
    A.calls.tubell = () => { this.wake = max(this.wake, 40); }; A.acts.scratch = () => this.scratch(); A.paths.brow = t => this.ride(t);
  }
  // standing on its brow while it looks round the whole bay
  ride(t) { if (t > 50) return null; this.brow = this.A.t; this.rt = t; this.wake = t < 41 ? max(this.wake, 1.5) : 0; const p = onHead(ease(this.u), this.look, this.A.t, [0, 2.95, 3.4]); return [X + p[0], SEA + p[1], Z + p[2], p[3], p[4] * .6, 0]; }
  // somebody scratches the soft place under the edge: it hums, blows bubbles and shuts its eyes for joy
  scratch() { let t = 0, n = 0; const { G, at } = this; this.wake = max(this.wake, 16); return { update: dt => { t += dt; this.joy = 1.5; if (t > n * .85) { n++; G.audio.note('horn', [49, 55, 65, 55][n % 4], 1.7, { at, v: .55, ref: 60 }); const R = G.R; for (let i = 0; i < 10; i++) G.fx.add(6, X + (R() - .5) * 7, SEA + .06, Z - 33 + (R() - .5) * 6, 0, 0, 0, .5 + R(), 1.6 + R(), [.85, .9, .9], .5, { gr: .8 }); } return t > 8; } }; }
  pad(o, x, y, z, deep) { o.x = X + x; o.z = Z + z; o.y1 = SEA + y; o.y0 = o.y1 - deep; o.e.forEach((e, i) => { const a = i * TAU / 8, w = o.r / cos(PI / 8); o.poly[i][0] = o.x + cos(a) * w; o.poly[i][1] = o.z + sin(a) * w; e[2] = e[0] * o.x + e[1] * o.z + o.r; }); }
  update(dt, t, c) {
    const { G, d, now, last } = this, S = G.S, far = hypot(c.x - X, c.z - Z), dh = hypot(S.p.x - X, S.p.z - (Z - 18)); if (far > 3600) { if (this.shown) for (const n in d) d[n].flush(); this.shown = 0; return; } this.shown = 1;
    const riding = t - this.brow < .3; this.wake -= dt; this.rest -= dt; if (this.rest < 0) { this.rest = 150 + G.R() * 60; if (this.wake < 0) this.wake = 26; } // now and then it looks up by itself: whoever sees that from the town will not believe it
    const up = this.wake > 0 ? 1 : 0; if (up && !this.was && far < 700) { G.audio.note('horn', 49, 6, { at: this.at, v: .9, ref: 90 }); G.audio.note('horn', 73.4, 5, { at: this.at, v: .5, ref: 90 }); } this.was = up; this.u = clamp(this.u + (up ? dt / 5.5 : -dt / 7));
    const a = clamp(angDiff(PI, atan2(S.p.x - X, S.p.z - (Z - 18.6))), -.85, .85), want = riding ? .8 * sin(max(0, this.rt - 6) * .19) * smooth(47, 40, this.rt) : dh < 75 && this.u > .3 ? a : this.u > .3 ? .55 * sin(t * .21) : 0; this.look += clamp((want - this.look) * dt * .9, -.35 * dt, .35 * dt);
    this.joy -= dt; this.blink -= dt; if (this.blink < 0) this.blink = 3 + G.R() * 5; const open = this.joy > 0 ? .22 : this.wake > 0 ? 1 : dh < 46 ? .3 : 0; this.eye = damp(this.eye, open * (this.blink < .22 ? .1 : 1), this.blink < .3 ? 22 : 3.5, dt);
    const e = ease(this.u), L = pose(e, this.look, this.eye, t), plain = far > 170 * min(1.6, 62 / (G.P.camera.fov || 60)); L.forEach(([n, x, y, z, yaw, pitch, roll], i) => { const q = now[i], p = last[i]; for (let k = 0; k < 4; k++) p[k] = q[k]; q[0] = X + x; q[1] = SEA + y; q[2] = Z + z; q[3] = yaw; if (!this.k) for (let k = 0; k < 4; k++) p[k] = q[k]; if (n !== 'tuLid' || far < 420) d[n].push(q, p, WHITE, .4, plain && FARS[n], 1, pitch, roll); }); this.k = 1; for (const n in d) d[n].flush();
    const h = onHead(e, this.look, t, [0, 3.0, 2.8]), [, nx, ny, nz, na, np] = L[0]; this.pad(this.pads[0], h[0], h[1], h[2], 4.4); [3.4, 5.6, 7.6].forEach((s, i) => this.pad(this.pads[i + 1], nx + sin(na) * cos(np) * s, ny - sin(np) * s + 1.95, nz + cos(na) * cos(np) * s, 4));
    // water runs off it while it comes up, and foam lies round its neck
    if (far < 220 && this.u > .02 && this.u < .98) { const R = G.R; for (let i = 0; i < 3; i++) { const q = onHead(e, this.look, t, [(R() - .5) * 6, -1.2 - R(), R() * 8]); G.fx.add(2, X + q[0], SEA + q[1], Z + q[2], 0, -.5, 0, .012 + R() * .03, 1.1, [.8, .86, .88], .75, { g: 11, dr: .3 }); if (R() < .35) G.fx.add(6, X + q[0], SEA + .05, Z + q[2], 0, 0, 0, .5 + R() * .8, 1.6, [.85, .9, .9], .45, { gr: .9 }); } }
    if (far < 160 && up && this.u > .86 && this.u < .9) { const q = onHead(e, this.look, t, [0, 1.2, 8.8]), R = G.R; for (let i = 0; i < 5; i++) G.fx.add(0, X + q[0], SEA + q[1], Z + q[2], (R() - .5) * 2, 2.5 + R() * 3, (R() - .5) * 2, .3 + R() * .3, 1.5, [.8, .84, .86], .2, { gr: 1.5, dr: 1.6 }); }
  }
}

// ---- two long boats with a lantern that take people over to the turtle and back. Each waits at its own pier and goes home by itself
const OVER = [[-396.4, 1756], [-396.2, 1772], [-392, 1800], [-380, 1880], [-345, 2150], [-300, 2500], [-262, 2800], [-252, 2960], [-256.5, 3018], [-259, 3040], [-259.1, 3050]], HOME = [[-264.5, 3054.95], [-254, 3055], [-240, 3047], [-231, 3012], [-234, 2950], [-250, 2700], [-310, 2350], [-352, 2100], [-372, 1880], [-380, 1800], [-386, 1762], [-391.5, 1743], [-396, 1731], [-397.3, 1722]];
class Ferries {
  constructor(G, A) {
    this.G = G; this.d = G.props.dynamic('boFerry', null, 2); this.b = [OVER, HOME].map((l, i) => { const w = new Track(l.map(([x, z]) => [x, SEA, z])), q = [0, 0, 0, 0]; w.at(0, q); const o = { w, s: 0, v: 0, yaw: q[3], q, p: q.slice(), T: w.L / 15, on: -9, wait: 0, i, man: G.crowd.add({ type: i ? 2 : 0, seed: .3 + i * .4 }), res: [0, 0, 0, 0, 0, 0] }; G.crowd.play(o.man, 'idle', .01); A.paths[i ? 'ferry2' : 'ferry'] = t => this.go(o, t); return o; });
  }
  go(o, t) { if (t > o.T + .6) return null; o.on = this.t; o.wait = 14; const u = clamp(t / o.T), k = .09; o.s = o.w.L * (u < k ? u * u / (2 * k) : u > 1 - k ? 1 - k - (1 - u) ** 2 / (2 * k) : u - k / 2) / (1 - k); /* gathers speed, and slows down before the pier */ this.lie(o); const r = o.res, [x, y, z, a] = o.q; r[0] = x - sin(a) * .35; r[1] = y + .02; r[2] = z - cos(a) * .35; r[3] = a; r[4] = o.pitch; r[5] = o.roll; return r; }
  lie(o) { const { q } = o, t = this.t; o.w.at(o.s, q); q[1] += .03 + .05 * sin(t * 1.3 + o.i * 2) + .02 * sin(t * 2.9); o.pitch = .012 * sin(t * 1.1 + o.i) - min(.055, o.v * .0045); o.roll = .03 * sin(t * .9 + o.i * 3); }
  update(dt, t, c) {
    this.t = t; const { G } = this; for (const o of this.b) {
      const s0 = o.s, idle = t - o.on > .25; if (idle && o.s > 0) { if ((o.wait -= dt) < 0) { o.v = damp(o.v, 11, .6, dt); o.s = max(0, o.s - o.v * dt * smooth(-2, 40, o.s)); if (o.s < .4) o.s = 0; } else o.v = damp(o.v, 0, 2, dt); }
      for (let k = 0; k < 4; k++) o.p[k] = o.q[k]; this.lie(o); const back = idle && o.s > .5 && o.wait < 0, yaw = o.q[3] + (back ? PI : 0); o.yaw += clamp(angDiff(o.yaw, yaw), -1.1 * dt, 1.1 * dt); if (!idle) o.yaw = yaw; o.q[3] = o.yaw; if (!idle) o.v = damp(o.v, abs(o.s - s0) / max(dt, .001), 4, dt); else if (!o.s) o.v = 0;
      const [x, y, z, a] = o.q, far = hypot(c.x - x, c.z - z), m = o.man; m.x = x - sin(a) * 2.45; m.z = z - cos(a) * 2.45; m.y = far < 400 ? y + .34 : -50; m.yaw = a; if (far > 1500) continue; this.d.push(o.q, o.p, WHITE, .5, false, 1, o.pitch, o.roll); G.fx.light && far < 60 && G.sky && (G.sky.tod < 6.4 || G.sky.tod > 18) && G.fx.light({ x: x + sin(a) * 3.1, y: y + 2.0, z: z + cos(a) * 3.1 }, [1.6, .8, .3], 6);
      if (o.v > 1 && far < 500) { G.P.waves?.press(x, z, a, 7, 1.9, .16 + o.v * .012, 1); if (far < 160 && (o.foam = (o.foam ?? 0) - dt) < 0) { o.foam = .05; const R = G.R; for (const w of [-1, 1]) G.fx.add(6, x + sin(a) * 1.6 + cos(a) * w * .9, y + .04, z + cos(a) * 1.6 - sin(a) * w * .9, cos(a) * w * .8, 0, -sin(a) * w * .8, .3 + R() * .4, 1.3, [.85, .9, .9], .4, { gr: 1.3, dr: .8 }); } }
    }
    this.d.flush();
  }
}

// ---- bells and gongs: k.bell() has put up the frame, here they swing after a press. [id of the thing to do, prefab, x, y, z, yaw]
const SWING = { gongDisc: [2.6, 1], hcBell: [2.1, .05], hcLog: [2.1, .24] }; /* how fast, how far: a bell of two tons hardly moves, the log that strikes it does */
class Bells {
  constructor(G, A) { this.G = G; this.d = {}; this.l = A.k.bells.map(([id, n, x, y, z, yaw]) => ({ id, n, q: [x, y, z, yaw], was: 0 })); for (const o of this.l) this.d[o.n] ??= G.props.dynamic(o.n, null, this.l.filter(e => e.n === o.n).length); }
  update(dt, t, c) { const { G, d } = this; for (const o of this.l) { if (hypot(c.x - o.q[0], c.z - o.q[2]) > 420) continue; const [w, m] = SWING[o.n] ?? [3.4, 1], a = (G.doings?.sway(o.id, w) ?? 0) * m; d[o.n].push(o.q, o.q, WHITE, .5, false, 1, a, 0); } for (const n in d) d[n].flush(); }
}

// ---- steam over pots, kettles and hot water. Every spot: [x, y, z, how wide, how much]
class Steam {
  constructor(G, A) { this.G = G; this.l = A.k.steam.map(s => ({ s, n: 0 })); }
  update(dt, t, c) { const { G } = this, R = G.R; for (const o of this.l) { const [x, y, z, w = .3, m = 1] = o.s, d = hypot(c.x - x, c.y - y, c.z - z); if (d > 60 + w * 60 || (o.n += dt * 7 * m * (G.P.lean ? .5 : 1)) < 1) continue; o.n = o.n % 1; const a = R() * TAU, r = w * R() ** .5, q = clamp((w - .3) / .7); /* a pot has a thin wisp, a hot spring a cloud */
    G.fx.add(0, x + cos(a) * r, y, z + sin(a) * r, .25 + (R() - .5) * .3, .7 + R() * .6 + w * .15, (R() - .5) * .4, lerp(.06 + w * .25, .16 + w * .22, q), lerp(1.2 + R() * .9, 2.2 + R() * 1.4 + w * .3, q), [.86, .88, .90], lerp(.075, .10 + min(.1, w * .03), q), { gr: lerp(.16 + w * .3, 1.1 + w * .3, q), dr: .35 }); } }
}
