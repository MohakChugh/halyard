// Gulls: they sit on roofs, railings and rocks, go up when somebody comes too near or a horn sounds, turn a few rounds and come down again. Some are always in the air.
import { gull, soaring } from './light_parts.js';
import { rng, lerp, smooth } from '../../core/util.js';
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
const { abs, PI } = Math, TAU = PI * 2, WINGS = [soaring(1.5), soaring(.55), soaring(-.7)], BEAT = [0, 1, 2, 1];

export class Gulls {
  // cap: how many can be seen at once
  constructor(G, cap = 44) { this.G = G; this.R = rng(4711); this.sit = G.props.dynamic(gull, null, cap); this.air = WINGS.map(f => G.props.dynamic(f, null, cap)); this.flocks = []; this.t = 0; this.cry = 4; this.q = [0, 0, 0, 0]; this.on = false; }
  // a flock round a middle: r wide, h metres up, seats [x, y, z, yaw], air: how many never sit
  add({ x, y, z, r = 32, h = 16, seats = [], air = 4 }) {
    const { R } = this, one = s => ({ s, k: 0, up: !s, w: 0, a: R() * TAU, r: r * (.45 + R() * .75), h: h * (.7 + R() * .7), v: (6.5 + R() * 3) * (R() < .5 ? -1 : 1), ph: R() * 9, o: [0, 0, 0, 0], p: [x, y, z], yaw: 0, shy: 3 + R() * 3.5 });
    const f = { x, y, z, birds: [...seats.map(one), ...Array.from({ length: air }, () => one(null))] }; for (const b of f.birds) if (!b.s) b.k = 1; this.flocks.push(f); return f;
  }
  // everybody within d metres goes up
  scare(x, z, d = 60) { for (const f of this.flocks) for (const b of f.birds) if (b.s && !b.up && hypot(b.s[0] - x, b.s[2] - z) < d) { b.up = true; b.w = 8 + this.R() * 14; } }
  update(dt) {
    const { G, q } = this, c = G.P.camera.position, h = G.S.p; this.t += dt; let any = false, near = null;
    for (const f of this.flocks) { const far = hypot(f.x - c.x, f.y - c.y, f.z - c.z); if (far > 430) continue; any = true; if (far < 120) near = f;
      for (const b of f.birds) {
        if (b.s && !b.up && b.k <= 0) { // on its seat: looks about, leaves when somebody comes
          const d = hypot(b.s[0] - h.x, b.s[1] - h.y + .9, b.s[2] - h.z); if (d < b.shy) { b.up = true; b.w = 7 + this.R() * 12; b.a = atan2(b.s[2] - f.z, b.s[0] - f.x); } else { q[0] = b.s[0]; q[1] = b.s[1]; q[2] = b.s[2]; q[3] = b.s[3] + .5 * sin(this.t * .23 + b.ph) + .25 * sin(this.t * .9 + b.ph * 3); this.sit.push(q, q, 0xffffff, .5, false); continue; } }
        b.a += b.v / b.r * dt; b.k = Math.min(1, Math.max(0, b.k + dt * (b.up ? .55 : -.3))); if (b.s && b.up && (b.w -= dt) < 0) b.up = false;
        const rr = b.r * (1 + .18 * sin(b.a * 2 + b.ph)), x = f.x + cos(b.a) * rr, y = f.y + b.h + 2.4 * sin(b.a * 1.3 + b.ph), z = f.z + sin(b.a) * rr, k = b.s ? smooth(0, 1, b.k) : 1, p = b.p, X = b.s ? lerp(b.s[0], x, k) : x, Y = b.s ? lerp(b.s[1] + .2, y, k) : y, Z = b.s ? lerp(b.s[2], z, k) : z, dx = X - p[0], dy = Y - p[1], dz = Z - p[2], v = hypot(dx, dz);
        if (v > 1e-4) b.yaw = atan2(dx, dz); const o = b.o, jump = v > 4; if (jump) { o[0] = X; o[1] = Y; o[2] = Z; o[3] = b.yaw; } p[0] = X; p[1] = Y; p[2] = Z;
        const work = b.k < 1 && (b.up || b.k < .25) || sin(this.t * .9 + b.ph * 5) > .55, i = work ? BEAT[(this.t * 11 + b.ph * 4 | 0) & 3] : 1; q[0] = X; q[1] = Y; q[2] = Z; q[3] = b.yaw;
        this.air[i].push(q, o, 0xffffff, .5, false, 1, jump ? 0 : -atan2(dy, v || 1) * .6, (b.v > 0 ? -1 : 1) * .34 * k); o[0] = X; o[1] = Y; o[2] = Z; o[3] = b.yaw; } }
    if (any || this.on) { this.sit.flush(); for (const s of this.air) s.flush(); } this.on = any;
    if (near && (this.cry -= dt) < 0) { this.cry = 5 + this.R() * 11; const b = near.birds[this.R() * near.birds.length | 0]; if (b) G.audio.play('gull', { at: { x: b.p[0], y: b.p[1], z: b.p[2] }, ref: 24 }); }
  }
}
void abs;
