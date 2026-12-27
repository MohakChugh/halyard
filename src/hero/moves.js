// How the other heroes get about: numbers of their own, and three more ways to move for the simulation in sim.js.
// fly: on turbines, on sunlight or on a disc of light. coat: a glide that trades height for speed and back. blink: a step through space.
import { Vector3 as V3 } from 'three'; import { HeroSim, H } from './sim.js'; import { T } from '../game/tuning.js'; import { here } from '../world/here.js'; import { angDiff, clamp, damp, lerp, smooth } from '../core/util.js';
const a = new V3(), b = new V3(), hit = {}, HS = HeroSim.prototype;
// fly: metres a second at ease and at full power, how hard it pulls, radians a second slow and fast, straight up. t: what differs from tuning.js. pose: at rest, at ease, at full power
export const KITS = {
  isobar: { fly: { cruise: 38, boost: 95, acc: 30, push: 46, turn: 5.5, tight: 1.5, climb: 24 }, burst: 24, pose: ['hover', 'cruise', 'jet'], t: { pointSpeed: 64, pointRange: 120, zipRecharge: 1.8 } },
  curfew: { coat: 1, line: 1, t: { wallRun: 5.6, wallCrawl: 3.4, run: 7, sprint: 12.4, pointSpeed: 46 } },
  orrery: { fly: { cruise: 16, boost: 34, acc: 22, push: 26, turn: 5, tight: 3, climb: 14, up: 1 }, step: 45, pose: ['disc', 'surf', 'surf'], t: { run: 6.4, sprint: 10, pointRange: 160, zipRecharge: 1.3 } },
  noontide: { fly: { cruise: 45, boost: 150, acc: 40, push: 62, turn: 6, tight: 1.35, climb: 34 }, burst: 0, pose: ['drift', 'soar', 'rush'], t: { sprint: 16, jump: 11, pointSpeed: 80, pointRange: 140, zipRecharge: 2 } },
};
// the stick as the camera sees it: right, forward
const stick = (S, i) => { const w = S.wish, l = Math.hypot(i.cf.x, i.cf.z) || 1, x = i.cf.x / l, z = i.cf.z / l; return [w.z * x - w.x * z, w.x * x + w.z * z, x, z]; };
HS.rise = function (v = 13) { this.charge = 0; this.act = null; this.p.y += .08; this.v.y = Math.max(this.v.y, v); if (this.groundVel) { this.v.x += this.groundVel.x; this.v.z += this.groundVel.z; this.groundVel = null; } this.jumped = true; this.noStick = .25; this.set('fly'); this.emit('rise', { from: v > 0 ? 'ground' : 'air' }); };
HS.fly = function (i, dt) {
  this.airT += dt; this.noStick -= dt; if (this.common(i)) return; const K = this.kit.fly, p = this.p, v = this.v, lock = this.locked || !!this.act?.lock, [mx, my, fx, fz] = lock ? [0, 0, 1, 0] : stick(this, i), fast = i.swing && !lock, k = this.power, boost = lerp(K.cruise, K.boost * (1 + (this.up.boost ?? 0)), k), up = lock ? 0 : (i.jump ? 1 : 0) - (i.dive ? 1 : 0);
  // forward is where the camera looks; its own slight look down means level
  let e = Math.asin(clamp(i.cf.y, -1, 1)) + .12; e = Math.sign(e) * Math.max(0, Math.abs(e) - .05) * 1.12; const fw = fast && Math.hypot(mx, my) < .1 && !up ? 1 : my, m = Math.min(1, Math.hypot(mx, fw)); a.set(fx * Math.cos(e) * fw - fz * mx, Math.sin(e) * fw, fz * Math.cos(e) * fw + fx * mx); let goal = m * (fast ? boost : K.cruise);
  if (up) { if (m < .1) { a.set(0, up, 0); goal = K.climb * (fast ? 1.7 : 1); } else a.normalize().y += up * .85; } if (goal > .1) a.normalize(); this.diving = i.dive && !lock && (fast || this.speed > K.cruise);
  if (this.act?.move) return; const sp = v.length();
  if (goal < .1) v.multiplyScalar(sp > 1e-4 ? Math.max(0, sp - (10 + sp * 1.5) * dt) / sp : 0);
  else if (sp < 9) { b.copy(a).multiplyScalar(goal).sub(v); v.addScaledVector(b, Math.min(1, (fast ? K.push : K.acc) * 1.3 * dt / Math.max(b.length(), 1e-4))); }
  else { b.copy(v).divideScalar(sp); const an = b.angleTo(a), r = lerp(K.turn, K.tight, smooth(10, K.boost, sp)) * dt; let s; if (an > 2.4) s = sp - (20 + sp * 1.6) * dt; /* the other way: brake first */ else { if (an > 1e-3) { const q = Math.min(r, an), n = Math.sin(an); b.multiplyScalar(Math.sin(an - q) / n).addScaledVector(a, Math.sin(q) / n).normalize(); } const g = goal * Math.max(.25, Math.cos(an)); s = sp < g ? Math.min(g, sp + (fast ? K.push : K.acc) * dt) : Math.max(g, sp - (8 + (sp - g) * 1.4) * dt); }
    // slip along what stands ahead instead of running into it
    if (s > 18 && !lock) { const h = this.col.ray(p.x, p.y, p.z, b.x, b.y, b.z, s * .5, hit); if (h && !(i.dive && h.ny > .6)) { const q = 1 - h.t / (s * .5); b.x += h.nx * q * 5 * dt; b.y += h.ny * q * 5 * dt; b.z += h.nz * q * 5 * dt; b.normalize(); } } v.copy(b).multiplyScalar(s); }
  const top = here.land ? 1400 : 900, w = this.col.water(p.x, p.z); if (p.y > top - 90) v.y = Math.min(v.y, (top - p.y) * .6); if (w > -90 && this.feet < w + .5 + Math.max(0, -v.y * .12)) { if (v.y < 0) v.y = 0; if (this.feet < w + .4) p.y = w + .4 + H; this.low = w; } else this.low = null;
};
// Curfew: arms and boots spread the coat. Down is speed, and speed is height again
HS.spread = function () { this.pitch = clamp(Math.atan2(this.v.y, Math.max(this.hs, .1)), -1.2, .6); this.bank = 0; this.act = null; this.set('coat'); this.emit('sail'); };
HS.coat = function (i, dt) {
  this.airT += dt; if (this.common(i)) return; if (!i.swing || this.locked) { this.set('air'); this.airT = .3; this.emit('unsail'); return; } const v = this.v, [mx, my, fx, fz] = stick(this, i), cam = Math.atan2(fx, fz); let s = v.length(), yaw = this.hs > 2 ? Math.atan2(v.x, v.z) : cam; const d = angDiff(yaw, cam - mx * .9); yaw += clamp(d * 2, -1, 1) * lerp(2.4, 1.15, smooth(12, 60, s)) * dt; this.bank = damp(this.bank, clamp(d * 1.5, -1, 1), 4, dt);
  let want = i.dive ? -1.15 : my > .1 ? -.75 * my : my < -.1 ? .62 * -my : -.13; want = Math.min(want, lerp(-.9, .62, smooth(8, 15, s))); /* too slow to hold him */ this.pitch += clamp(want - this.pitch, -1.7 * dt, 1.7 * dt); this.diving = i.dive; s = clamp(s + (-Math.sin(this.pitch) * T.gravity * .9 - s * s * (this.up.glide ? .0048 : .0066)) * dt, 3, 66);
  a.set(Math.sin(yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(yaw) * Math.cos(this.pitch)).multiplyScalar(s); v.lerp(a, 1 - Math.exp(-(this.t < .4 ? 7 : 16) * dt)).setLength(s); };
// Orrery: out of one place, into the next
HS.gone = function (from, free) { this.rope = this.act = null; this.prev.copy(this.p); this.jumped = true; this.emit('blink', { from, to: this.p.clone(), free }); };
HS.stepOut = function (i) { const p = this.p, on = this.state === 'ground', [mx, my, fx, fz] = stick(this, i), from = p.clone(), v = this.v, m = Math.hypot(mx, my), d = m > .3 ? a.set(fx * my - fz * mx, i.cf.y * my / m, fz * my + fx * mx) : a.copy(i.cf); d.y = on ? Math.max(0, d.y) : d.y + .1; d.normalize(); const far = this.kit.step * (1 + (this.up.step ?? 0)), h = this.col.ray(p.x, p.y + .3, p.z, d.x, d.y, d.z, far, hit); p.addScaledVector(d, h ? Math.max(0, h.t - 1.1) : far);
  const f = this.col.floor(p.x, p.z, p.y + .6).y, w = this.col.water(p.x, p.z); if (this.feet < f) p.y = f + H; if (w > -90 && this.feet < w + .5) p.y = w + .5 + H; this.zips--; this.zipT = 0; v.copy(d).multiplyScalar(clamp(this.speed, 4, 16)); this.gone(from, true); if (this.feet - f > 1.2) this.set('fly'); else { p.y = f + H; this.prev.copy(p); v.y = 0; this.set('ground'); this.groundP = -1; } };
HS.blinkTo = function (t) { const p = this.p, from = p.clone(), go = t.go; go ? p.set(...go[1]()) : p.copy(t); p.y += H; b.subVectors(p, from); const L = b.length() || 1, h = this.col.ray(from.x, from.y, from.z, b.x / L, b.y / L, b.z / L, L - 1.5, hit); this.v.set(0, 0, 0); this.gone(from, !h); if (go && go[2] !== 'perch') return this.arrive(p.clone(), go[2]); this.set('perch'); this.emit('perch'); };
// a push of air ahead, and a kick forward for whoever is in the air
HS.burst = function (i) { const d = a.copy(i.cf); if (this.wish.lengthSq() > .1) d.set(this.wish.x, d.y * .5, this.wish.z).normalize(); this.zips--; this.zipT = 0; if (!this.grounded && this.kit.burst) this.v.addScaledVector(d, this.kit.burst); this.emit('burst', { d: i.cf.clone() }); return false; };
// nobody leaves the map: the last stretch slows down whoever tries
HS.fence = function () { const e = here.edge, p = this.p, v = this.v; if (!e) return; const x = v.x > 0 ? e[2] - p.x : p.x - e[0], z = v.z > 0 ? e[3] - p.z : p.z - e[1], q = Math.min(x, z); if (q < 260) { const lx = Math.max(0, x) * .7, lz = Math.max(0, z) * .7; if (Math.abs(v.x) > lx) v.x = Math.sign(v.x) * lx; if (Math.abs(v.z) > lz) v.z = Math.sign(v.z) * lz; } if (q < 40 && !this.out) { this.out = true; this.emit('edge'); } else if (q > 200) this.out = false; };
