// Things to do in the cities beyond the missions: bells to ring, wheels to ride, heights to jump from, and places nobody tells you about.
// What there is stands in extra/<city>.js (DOINGS, SECRETS); docs/doings.md explains every field with an example. Each kind is one entry of KIND.
import { Quaternion, Euler, Vector3 } from 'three';
import { clamp, damp, lerp, smooth, angDiff, lin, packRGB } from '../core/util.js';
import { U } from '../render/glsl.js';
import { H } from '../hero/sim.js';
import { here } from '../world/here.js';
import { EXTRA } from './extra/index.js';
import { LET, release, scatter, flock } from './letgo.js';
import { Airy, turned } from '../render/airy.js';
const { sin, cos, atan2, hypot, min, max, abs, sqrt, exp, round, floor, PI } = Math, TAU = PI * 2, FALL = 23;
const UP = { x: 0, y: 1, z: 0 }, P0 = { x: 0, y: 0, z: 0 }, P1 = { x: 0, y: 0, z: 0 };
const LEAF = [0xb5561c, 0xc98a25, 0x6f7a24, 0x8c3a1a].map(h => packRGB(lin(h)));
const far = d => d > 995 ? (d / 1000).toFixed(1) + ' km' : max(5, round(d / 5) * 5) + ' m';

// a smooth way through points, measured in metres. at(s, q) fills q with the place s metres along it and with the heading there
export class Way {
  constructor(p, loop) {
    const n = p.length, a = this.a = [], d = this.d = [0], len = (u, w) => hypot(u[0] - w[0], u[1] - w[1], u[2] - w[2]) || 1e-3, over = (u, w) => u.map((v, k) => 2 * v - w[k]);
    const at = i => loop ? p[(i + n) % n] : i < 0 ? over(p[0], p[1]) : i >= n ? over(p[n - 1], p[n - 2]) : p[i];
    for (let i = 0; i < (loop ? n : n - 1); i++) {
      const [A, B, C, D] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t0 = sqrt(len(A, B)), t1 = sqrt(len(B, C)), t2 = sqrt(len(C, D)), m = max(1, round(len(B, C) / .5));
      for (let j = 0; j < m; j++) { const t = j / m, u = t * t, w = u * t; a.push([0, 1, 2].map(k => {
        const g = ((B[k] - A[k]) / t0 - (C[k] - A[k]) / (t0 + t1) + (C[k] - B[k]) / t1) * t1, h = ((C[k] - B[k]) / t1 - (D[k] - B[k]) / (t1 + t2) + (D[k] - C[k]) / t2) * t1;
        return (2 * w - 3 * u + 1) * B[k] + (w - 2 * u + t) * g + (3 * u - 2 * w) * C[k] + (w - u) * h; })); }
    }
    a.push(at(loop ? 0 : n - 1)); for (let i = 1; i < a.length; i++) d.push(d[i - 1] + len(a[i], a[i - 1])); this.L = d[d.length - 1];
  }
  at(s, q) { const { a, d } = this; s = clamp(s, 0, this.L); let i = 0, j = d.length - 1; while (j - i > 1) { const m = i + j >> 1; d[m] <= s ? i = m : j = m; } const A = a[i], B = a[j], l = d[j] - d[i] || 1, k = (s - d[i]) / l;
    q.x = lerp(A[0], B[0], k); q.y = lerp(A[1], B[1], k); q.z = lerp(A[2], B[2], k); q.dx = (B[0] - A[0]) / l; q.dy = (B[1] - A[1]) / l; q.dz = (B[2] - A[2]) / l; return q; }
}

// ---- the kinds. ask: the words on the button. start: what a press does. move: every frame while it lasts. end: puts back what the kind has changed. tick: every frame, for those without a button
const SOUND = { bell: 'Ring the bell', gong: 'Strike the gong', drum: 'Beat the drum', chime: 'Ring the chime', horn: 'Blow the horn', pipe: 'Play a note', string: 'Pluck a string' };
const KIND = {
  // a press, a sound, a swing. With several notes each press plays the next one
  bell: { ask: o => SOUND[o.snd?.k] ?? SOUND.bell, start(D, o) {
    const { G } = D, { k = 'bell', f = 220, len } = o.snd ?? {}, l = o.notes, i = o.press++, w = clamp(300 / f, .4, 1.6);
    G.audio.note(k, l ? l[i % l.length] : f, len, { at: o }); o.amp = min(1, o.amp * exp((o.t0 - D.t) * .5) + .6); o.t0 = D.t; D.reach(o, .5);
    G.input.rumble(.25, .1, 120); if (w > .85 && (k === 'bell' || k === 'gong') && D.t - o.birds > 25 && U.uNight.value < .7) { o.birds = D.t; flock(D, o); } G.more?.on?.(o.id, i + 1); D.did(o); } },

  // sits or stands on something that moves, for as long as they like
  ride: { ask: 'Get on', may: (D, o) => !!D.path(o), start(D, o) {
    D.G.more?.on?.(o.id, 1); const c = D.take(o, o.pose === 'stand' ? 'idle' : 'sit', { d: o.far ?? 7, h: 1.5, k: 0, p: -.12 }); c.path = D.path(o); c.on = 1; },
    move(D, c, dt) { const { o } = c, d = o.dur, q = !d ? c.path(c.t) : o.loop ? c.path(c.t % d) : c.t < d ? c.path(c.t) : null; if (!q) return D.leave('step', 1);
      D.put(c, q[0], q[1], q[2], q[3] ?? c.yaw, q[4], q[5], dt); if (c.t > min(6, (d ?? 9) * .6)) D.did(o); } },

  // down a line of points: a banister, a roof, a rope. Leaning forward is faster
  slide: { ask: 'Slide down', start(D, o) { const c = D.take(o, { stand: 'idle', hang: 'ropeway' }[o.pose] ?? 'slide', { d: 5.4, h: 1.1, k: 2.6, p: -.2 }); c.way = o.way ??= new Way(o.line); c.s = 0; c.sp = 3; c.top = 0; c.q = {}; c.lean = 0; },
    move(D, c, dt) { const { o, q, way } = c, { G } = D, I = G.input, v = o.v ?? 10; way.at(c.s, q);
      c.sp = damp(c.sp, v * (1 + .4 * clamp(I.my, -1, 1)) * lerp(.75, 1.25, smooth(0, .7, -q.dy)), 1.1, dt); c.top = max(c.top, c.sp); c.s += c.sp * dt; way.at(c.s, q); const yaw = atan2(q.dx, q.dz), turn = dt > 0 ? angDiff(c.last ?? yaw, yaw) / dt : 0; c.last = yaw;
      c.lean = damp(c.lean, clamp(-turn * c.sp * .03, -.5, .5) + I.mx * .16, 6, dt); D.put(c, q.x, q.y, q.z, yaw, -Math.asin(clamp(q.dy, -1, 1)) * (o.pose === 'hang' ? .25 : 1), c.lean, dt); c.vx = q.dx * c.sp; c.vy = q.dy * c.sp; c.vz = q.dz * c.sp; G.S.v.set(c.vx, c.vy, c.vz);
      if (o.pose === 'hang') { const w = c.wheel ??= { x: 0, y: -99, z: 0, px: 0, py: 0, pz: 0, q: [0, 0, 0, 1], a: .5, tint: 0xffffff }, y = q.y + 2.1, n = w.y < -90; w.px = n ? q.x : w.x; w.py = n ? y : w.y; w.pz = n ? q.z : w.z; w.x = q.x; w.y = y; w.z = q.z; turned(w.q, yaw, -Math.asin(clamp(q.dy, -1, 1)), 0); D.air.put('trolley', w); }
      if ((c.dust = (c.dust ?? 0) - dt) < 0 && c.sp > 5) { c.dust = .06; G.fx.puff({ x: q.x, y: q.y + (o.pose === 'hang' ? 2.1 : .08), z: q.z }, 1, .6, .14); }
      if (c.s >= way.L) { D.did(o); const k = round(c.top * 3.6); D.leave('run'); D.score(o, k, `${k} km/h`); } } },

  // a jump from high up into water or hay. The stick moves the spot where they come down, every flip counts
  dive: { ask: 'Jump', start(D, o) {
    const { G } = D, [px, py, pz, r] = o.pool, a = G.R() * TAU, d = r * (.35 + .3 * G.R()), c = D.take(o, 'rise', { d: 6.5, h: 1.6, k: 2.4, p: -.5 }), h = max(1, c.y - py), up = 6.5;
    Object.assign(c, { up, h, T: (up + sqrt(up * up + 2 * FALL * h)) / FALL, x0: c.x, y0: c.y, z0: c.z, tx: px + cos(a) * d, tz: pz + sin(a) * d, to: atan2(px - c.x, pz - c.z), flips: 0, want: 0, turn: 0 }); if (hypot(px - c.x, pz - c.z) < 2) c.to = c.yaw; c.bx = c.x; G.audio.play('jump', { v: .9 }); },
    move(D, c, dt) { if (c.out) return D.soak(c, dt); const { o } = c, { G } = D, I = G.input, [px, py, pz, r] = o.pool, t = min(c.t, c.T), k = t / c.T, n = sin(G.cam.yaw), m = cos(G.cam.yaw), v = max(3, r * .9) * dt;
      c.tx += (n * I.my - m * I.mx) * v; c.tz += (m * I.my + n * I.mx) * v; const dx = c.tx - px, dz = c.tz - pz, d = hypot(dx, dz), e = r * .9; if (d > e) { c.tx = px + dx / d * e; c.tz = pz + dz / d * e; }
      if ((I.pressed('trick') || I.pressed('jump') && c.t > .3) && c.want < c.flips + 2) c.want++; if (c.want > c.flips) { c.turn += dt * TAU / .52; if (c.turn >= TAU) { c.turn = 0; c.flips++; G.audio.play('whoosh', { v: .7, r: 1.3 }); } }
      const y = c.y0 + c.up * t - FALL / 2 * t * t; /* the camera sees where it goes */ G.S.cam.p = clamp(-atan2(y - py + 2, hypot(px - c.x, pz - c.z) + 8), -1.05, -.3); G.S.seat.clip = c.turn ? 'tuck' : c.t < .25 ? 'rise' : c.T - c.t < .55 ? 'arrow' : 'swan'; D.put(c, lerp(c.x0, c.tx, k), y, lerp(c.z0, c.tz, k), c.to, 2.75 * smooth(.12, .85, k) + c.turn, 0, dt, 1);
      G.fx.disc({ x: px, y: py + .2, z: pz }, r, UP, [.9, .7, .3], 1, .45); G.fx.disc({ x: c.tx, y: py + .25, z: c.tz }, .7 + (y - py) * .03, UP, [1.6, 1.5, 1.3], 3, 1); if (c.t >= c.T) D.splash(c); },
    end(D, c) { if (c.t < c.T) c.vy = min(c.vy, 0); } },

  // throws whoever lands on it into the air. Again and again is higher and higher
  spring: { tick(D, o) { const S = D.G.S, st = S.state; if (o.fly) { if (st === 'air') o.top = max(o.top, S.feet - o.y); else { const t = round(o.top); o.fly = 0; if (t > D.best(o) + .5) D.score(o, t, `${t} m high`); } }
    if (!o.hit && st === 'ground' && !S.locked && !S.act?.lock && D.over(o, 1.2)) o.hit = 1; if (!o.hit) return; o.hit = 0; o.row = D.t - o.last < 7 ? min(o.row + 1, 5) : 0; o.last = D.t; o.top = 0; o.fly = 1;
    const up = (o.up ?? 16) * (1 + .1 * o.row), { G } = D; S.act = null; S.jump(up, 'charge'); G.audio.note('boing', 120 + o.row * 16, .7, { at: o }); G.fx.puff({ x: S.p.x, y: o.y + .1, z: S.p.z }, 8, 3, .3); G.cam.kick = 7; G.input.rumble(.5, .3, 130); G.more?.on?.(o.id, 1); D.did(o); } },

  // rising air for everybody who sails or flies, and a soft hand under whoever falls through it
  lift: { tick(D, o, dt) { const { G } = D, S = G.S, h = S.feet - o.y, near = hypot(S.p.x - o.x, S.p.z - o.z), up = o.up ?? 9, r = o.r;
    if (near < 260) D.draught(o, near, up, dt);
    if (near > r || h < -2 || h > o.h || !['sail', 'fly', 'coat', 'air'].includes(S.state) || S.diving || S.locked) { o.got = 0; return; }
    const k = smooth(o.h, o.h * .7, h) * smooth(r, r * .75, near), dy = up * k * dt; if (S.state === 'air') S.v.y = damp(S.v.y, up * k, 1.8, dt); else { S.p.y += dy; S.prev.y += dy; } if (!o.got) G.audio.play('whoosh', { v: .8, r: .6 }); o.got = (o.got || 0) + dt; if (o.got > 1.6) D.did(o); } },

  // lets something go
  free: { ask: o => LET[o.what]?.ask ?? 'Let it go', may: D => !D.held, start(D, o) { release(D, o); D.G.more?.on?.(o.id, 1); D.did(o); } },

  // a telescope. to: what it points at. Whatever has a name says it when the view rests on it
  look: { ask: 'Look through', start(D, o) { const c = D.take(o, 'idle', { d: 4, h: 1, k: 0, p: 0 }), [x, y, z] = o.to, a = atan2(x - o.x, z - o.z); Object.assign(c, { ex: o.x + sin(a) * .9, ey: o.y + (o.eye ?? 1.6), ez: o.z + cos(a) * .9, a, fov: 40, want: 15, rest: 0, on: null }); c.b = atan2(y - c.ey, hypot(x - c.ex, z - c.ez)); D.G.view.m.setVisible(false); D.glass(1); },
    move(D, c, dt) { D.put(c, c.o.x, c.o.y, c.o.z, c.a, 0, 0, dt); if (c.t > 4) D.did(c.o); },
    eye(D, c, dt, cam) { const { G } = D, I = G.input, z = c.fov / 60, pad = I.mode === 'pad'; if (I.pressed('attack')) c.want = c.want > 10 ? 6 : c.want > 5 ? 24 : 15; c.want = clamp(c.want * exp(I.wheel * .06 + (pad ? (I.held('point') ? 1 : 0) - (I.held('swing') ? 1 : 0) : 0) * dt), 4, 32); I.wheel = 0; c.fov = damp(c.fov, c.want, 7, dt);
      c.a -= (I.lx + I.mx * dt * .9) * z; c.b = clamp(c.b - I.ly * z + I.my * dt * .9 * z, -1.2, 1.2); const p = cos(c.b); cam.position.set(c.ex, c.ey, c.ez); cam.fov = c.fov; cam.lookAt(c.ex + sin(c.a) * p, c.ey + sin(c.b), c.ez + cos(c.a) * p); cam.updateProjectionMatrix(); D.name(c, dt); },
    end(D) { D.glass(0); D.G.P.flags.cut = 1; } },

  // sits down, and time passes quickly
  sit: { ask: 'Sit down', start(D, o) { const c = D.take(o, 'sit', { d: 5, h: .8, k: 0, p: -.06 }); c.held = D.G.sky.hold; c.run = 0; },
    move(D, c, dt) { const { o } = c, { sky, cam, input: I } = D.G, go = hypot(I.mx, I.my) > .4; D.put(c, o.x, o.y + (o.high ?? .45) - .45, o.z, o.yaw ?? c.yaw0, 0, 0, dt); cam.yaw += .045 * smooth(4, 8, cam.idle) * dt; /* whoever was still walking when they sat down stays seated */ if (!go) { c.still = 1; c.go = 0; } else if (c.still && c.t > .8 && (c.go += dt) > .15) return D.leave('step');
      if (c.held || c.t < 1.5) return; sky.hold = true; c.run = damp(c.run, .4, .7, dt); sky.tod = (sky.tod + c.run * dt) % 24; if (c.t > 5) D.did(o); },
    end(D, c) { D.G.sky.hold = c.held; } },

  // whatever the city has thought of itself. run may give back { update(dt) → true when it is over, stop() }
  own: { ask: 'Try it', may: D => !!D.G.more?.run, start(D, o) { const r = D.G.more.run(o.id, D.G); if (!r?.update) return D.did(o); D.owns(); D.mine = { o, r }; } }
};

const NO = ['', ''], PAD = { dive: [['trick', 'Trick'], NO, NO], look: [['attack', 'Zoom'], NO, NO], sit: [NO, NO, NO], ride: [NO, ['jump', 'Leap'], NO] };

export class Doings {
  constructor(G) { this.G = G; this.list = []; this.secrets = []; this.loose = []; this.bits = []; this.wash = []; this.late = []; this.air = new Airy(G.P); this.most = G.P.lean ? 70 : 220; this.pl = new Vector3(); this.pr = new Vector3(); this.peg = { q: [0, 0, 0, 1], a: .5, tint: 0xffffff }; this.cur = this.mine = null; this.t = this.k = this.flips = this.tr = 0; this.q4 = new Quaternion(); this.e = new Euler(0, 0, 0, 'YXZ'); const x = EXTRA[here.id]; for (const d of x?.DOINGS ?? []) this.add(d); for (const s of x?.SECRETS ?? []) this.hide(s); }
  // one more thing to do. What changes lives in this copy: the data of the city stays as it is
  add(d) { const K = KIND[d.k]; if (!K) return null; const [x, y, z] = d.at, o = { r: 2.6, ...d, x, y, z, press: 0, amp: 0, t0: -99, row: 0, last: -99, birds: -99, K }; this.list.push(o); this.G.world.dirty = true;
    if (K.start) o.un = this.G.world.act({ x, y, z, r: o.r, text: o.ask ?? (typeof K.ask === 'function' ? K.ask(o) : K.ask), when: () => this.may(o), fn: () => K.start(this, o) }); return o; }
  // a place nobody tells you about
  hide(s) { this.secrets.push({ ...s, x: s.at[0], y: s.at[1], z: s.at[2] }); }
  // a story mission and a race have the hero for themselves
  may(o) { const { G } = this, c = G.quests.cur; return !this.cur && !G.wheel.on && !G.hop && (!c || c.def.free && c.id !== 'trial') && (!o?.K.may || o.K.may(this, o)); }
  get on() { return !!this.cur; }
  // something is still in the hands of the hero
  get held() { return this.loose.some(i => i.hold); }
  // how loud it rubs: only slides do
  get rub() { const c = this.cur; return c?.way ? smooth(2, 14, c.sp) * (c.o.pose === 'hang' ? .7 : 1.2) : 0; }
  // the hero stands on it (or a little above)
  over(o, up) { const S = this.G.S, h = S.feet - o.y; return h > -.8 && h < up && hypot(S.p.x - o.x, S.p.z - o.z) < o.r; }
  // a hand goes out to it
  reach(o, t) { const S = this.G.S; if (S.act || S.state !== 'ground') return; if (o && hypot(o.x - S.p.x, o.z - S.p.z) > .3) S.f.set(o.x - S.p.x, 0, o.z - S.p.z).normalize(); S.play('reach', t, { fade: .12, lock: false }); }
  path(o) { return o.line ? this.track(o) : this.G.more?.paths?.[o.path]; }
  // a ride along points needs no code of the city: dur seconds for the whole line
  track(o) { const w = o.way ??= new Way(o.line, o.loop), q = {}, d = o.dur ??= w.L / (o.v ?? 6), r = []; return t => { w.at(t / d * w.L, q); r[0] = q.x; r[1] = q.y; r[2] = q.z; r[3] = atan2(q.dx, q.dz); return r; }; }

  // ---- what is kept: known (1) or done (2) per thing, and the best score
  best(o) { return this.G.save.d.best['do_' + o.id] ?? 0; }
  know(o, v) { const { save, world } = this.G, d = save.d.seen, k = 'd_' + o.id; if ((d[k] ?? 0) >= v) return; d[k] = v; world.dirty = true; save.put(); }
  did(o) { this.know(o, 2); if (o.told) return; o.told = 1; this.G.explore.mark('d_' + o.id); }
  score(o, v, text) { const { G } = this, b = this.best(o), up = v > b; if (up) { G.save.d.best['do_' + o.id] = v; G.save.put(); if (b) G.audio.sting('find'); } this.say(o.n, text, up ? b ? 'New best' : '' : `Best ${b}`); }
  say(who, text, tag, ms = 5200) { const { ui } = this.G; if (ui.note) ui.note({ who, text, tag, ms }); else ui.toast(`${who}: ${text}`, tag, ms); }
  // how far a bell has swung since it was last rung, in radians: for whoever draws it
  sway(id, w = 4) { const o = this.list.find(o => o.id === id); if (!o || this.t - o.t0 > 14) return 0; const t = this.t - o.t0; return .5 * o.amp * sin(t * w) * exp(-t * .4); }

  // ---- taking the hero along
  // from now on the pose, the place and the tilt are given here, until leave()
  take(o, clip, cam) { const { G } = this, { S, view } = G; G.pow?.rest(); const yaw = atan2(S.f.x, S.f.z), c = this.cur = { o, k: o.K ?? {}, t: 0, x: S.p.x, y: S.feet, z: S.p.z, yaw, yaw0: yaw, vx: 0, vy: 0, vz: 0, bx: S.p.x, by: S.feet, bz: S.p.z };
    view.flip = null; view.lines.forEach((l, i) => { view.lines[i] = null; view.m.line(i, null); }); S.reset(S.p.x, S.feet, S.p.z); S.set('drive'); S.seat = { clip, q: this.q4, at: [0, 0, 0] }; S.cam = { yaw, ...cam }; G.combat.at = S.faceTo = null; G.cam.idle = 1.2; G.ui.ask(null); this.put(c, c.x, c.y, c.z, yaw); return c; }
  // feet at (x, y, z), turned to yaw, nose down by pitch, leaning right by roll. mid: turns about the middle of the body, not about the feet
  put(c, x, y, z, yaw, pitch = 0, roll = 0, dt = 0, mid) { const S = this.G.S, k = mid ? 1 : smooth(0, .4, c.t); if (k < 1) { x = lerp(c.bx, x, k); y = lerp(c.by, y, k) + sin(PI * k) * .3; z = lerp(c.bz, z, k); yaw = c.yaw0 + angDiff(c.yaw0, yaw) * k; }
    if (dt > 0) { const w = 1 - exp(-14 * dt); c.vx += ((x - c.x) / dt - c.vx) * w; c.vy += ((y - c.y) / dt - c.vy) * w; c.vz += ((z - c.z) / dt - c.vz) * w; } c.x = x; c.y = y; c.z = z; c.yaw = yaw; S.f.set(sin(yaw), 0, cos(yaw)); S.v.set(c.vx, c.vy, c.vz); this.q4.setFromEuler(this.e.set(pitch, yaw, roll));
    S.p.set(0, mid ? 0 : H, 0).applyQuaternion(this.q4); S.p.x += x; S.p.y += y + (mid ? H : 0); S.p.z += z; S.prev.copy(S.p); S.cam.yaw = yaw; }
  // one frame of it. Whoever wants out presses the same button again, or jumps
  carry(dt) { const c = this.cur, { G } = this, I = G.input; c.t += dt; if (G.over || G.cineOn || G.S.locked || G.combat.hp <= 0) return this.leave('step'); c.k.move(this, c, dt); if (this.cur !== c || c.out || c.t < .3) return; if (c.k === KIND.dive) { if (I.pressed('swing') || I.pressed('zip') || I.pressed('sail')) this.leave('run'); } else if (I.pressed('jump') && !c.k.eye) this.leave('leap'); }
  // gives the hero back. step: onto the ground close by, if there is some. leap: away with the speed of the thing. run: goes on with that speed
  leave(how = 'step', over) { const c = this.cur, { G } = this, { S, view } = G; if (!c) return; this.cur = null; c.k.end?.(this, c, how); if (c.on) G.more?.on?.(c.o.id, 0); S.seat = S.cam = null; view.m.setVisible(true); view.m.first = true; view.key = ''; G.ui.ask(null);
    const s = c.spot ?? (how === 'step' ? over && c.o.to || this.ground(c) : null); S.reset(...(s ?? [c.x, c.y + .05, c.z])); S.f.set(sin(c.yaw), 0, cos(c.yaw)); if (s) return S.set('ground'); S.v.set(c.vx, how === 'run' ? c.vy : max(0, c.vy) + (how === 'leap' ? 8.5 : 0), c.vz); S.jumped = how !== 'run'; S.airT = .2; if (how === 'leap') G.audio.play('jump', { v: .7 }); }
  // where somebody getting off can stand: beside it, in front, behind
  ground(c) { const { col } = this.G; for (const r of [.1, 1.1, 1.8, 2.6]) for (const a of [0, 1.57, -1.57, 3.14, .8, -.8]) { const x = c.x + sin(c.yaw + a) * r, z = c.z + cos(c.yaw + a) * r, y = col.floor(x, z, c.y + 1).y; if (abs(y - c.y) < 1.3 && col.clear(x, y, z)) return [x, y, z]; } return null; }
  // without ceremony: the hero is needed elsewhere
  drop() { this.owns(); this.leave('step'); }
  owns() { const m = this.mine; this.mine = null; m?.r.stop?.(); }

  // ---- into the water, under it, and out again onto the edge
  splash(c) { const { G } = this, { o } = c, [px, py, pz, r] = o.pool, d = hypot(c.x - px, c.z - pz), clean = !c.turn, pts = clamp(round((4 + 2 * (1 - d / r) + min(3, c.flips) + (clean ? 1 : -1)) * 2) / 2, 0, 10); c.out = 1; c.w = 0; c.pts = pts; c.y = py; c.spot = this.edge(c); this.G.S.cam.k = 0; this.soaked(o, c, clean ? 14 : 26); this.did(o);
    this.score(o, pts, `${pts} of 10 points. ${round(c.h)} m, ${c.flips ? `${c.flips} flip${c.flips > 1 ? 's' : ''}` : 'no flips'}${clean ? '' : ', and a loud landing'}`); }
  // somebody goes into the water at p, as fast as v: drops and foam, a crown around the hole, and the column that shoots up when it closes
  plunge(p, v) { const { G } = this, R = G.R; G.fx.splash(p, v); if (v < 4) return; const s = clamp(.45 + v * .036, .5, 1.6), q = () => { const a = R() * PI; return [0, sin(a / 2), 0, cos(a / 2)]; }, one = (k, t, T, s) => this.wash.push({ k, x: p.x, y: p.y, z: p.z, px: p.x, py: p.y, pz: p.z, q: q(), a: R(), tint: 0xffffff, t: -t, T, s }); one('crown', 0, .55 + s * .22, s); if (v > 8) { one('crown', .05, .45 + s * .2, s * .62); one('jet', .24, .62 + s * .25, s); this.late.push([.30, () => { for (let i = 0; i < 40; i++) { const a = R() * TAU, h = R(); G.fx.add(2, p.x + cos(a) * .12, p.y + h * s, p.z + sin(a) * .12, cos(a) * R() * 1.3, (3 + 5 * h) * s, sin(a) * R() * 1.3, .008 + R() ** 3 * .035, 1.1, [.80, .86, .88], .8, { g: 13, dr: .3 }); } G.P.waves?.press(p.x, p.z, 0, 0, .7 * s, .5, 0, .8); }]); } }
  wash_(dt) { const l = this.wash; for (let n = l.length - 1; n >= 0; n--) { const i = l[n]; i.t += dt; if (i.t > i.T) l.splice(n, 1); else if (i.t > 0) { const f = i.t / i.T; this.air.put(i.k, i, i.s, f, f); } } const e = this.late; for (let n = e.length - 1; n >= 0; n--) if ((e[n][0] -= dt) < 0) e.splice(n, 1)[0][1](); }
  soaked(o, p, n) { const { G } = this, at = { x: p.x, y: o.pool[1] + .1, z: p.z }; if (o.hay) { G.audio.play('whump'); for (let i = 0; i < (G.P.lean ? 40 : 100); i++) { const a = G.R() * TAU, v = .5 + G.R() * 3.6, r = G.R() * .8; scatter(this, i % 5 < 2 ? 'tuft' : 'straw', at.x + cos(a) * r, at.y + .2, at.z + sin(a) * r, cos(a) * v, 1.5 + G.R() * 5.5, sin(a) * v, 12); } G.fx.puff(at, 16, 2.2, .5, [.52, .44, .30], .20, 1.3, 1.4); } else { G.audio.play('splash'); this.plunge(at, n); } G.cam.shake(.3); G.input.rumble(.6, .4, 220); }
  soak(c, dt) { const { o } = c, [, py] = o.pool, S = this.G.S, s = c.spot, deep = o.hay ? .5 : 1.9, U = .8; c.w += dt; const t = c.w; if (t < U) { S.seat.clip = 'tuck'; this.put(c, c.x, py - .4 - deep * sin(PI * min(1, t / U)), c.z, c.to, 0, 0, dt, 1); if (!o.hay && this.G.R() < dt * 30) this.G.fx.add(6, c.x + this.G.R() - .5, py + .06, c.z + this.G.R() - .5, 0, .2, 0, .1, .6, [.9, .95, 1], .5, {}); c.fx = c.x; c.fz = c.z; return; }
    if (!c.up2) { c.up2 = 1; if (!o.hay) this.plunge({ x: c.x, y: py + .1, z: c.z }, 7); this.G.audio.play('jump', { v: .6 }); } const k = min(1, (t - U) / .85); S.seat.clip = k < .75 ? 'tuck' : 'land'; this.put(c, lerp(c.fx, s[0], k), lerp(py - .4, s[1], k) + sin(PI * k) * 1.9, lerp(c.fz, s[2], k), atan2(s[0] - c.fx, s[2] - c.fz), (k < .7 ? k / .7 : 1) * TAU, 0, dt, 1);
    if (k >= 1) { this.leave('step'); this.G.audio.play('land', { v: .4 }); } }
  // rising air can be seen: leaves and dust go round in it, birds let themselves be carried up, and there is a faint shimmer
  draught(o, near, up, dt) {
    const { G } = this, { t } = this, small = G.P.lean, dark = U.uNight.value, l = o.sky ??= [...Array(small ? 20 : 46)].map((_, i) => ({ k: i < 5 ? 'dove' : 'leaf', x: 0, y: -99, z: 0, px: 0, py: 0, pz: 0, q: [0, 0, 0, 1], a: (i * .618) % 1, b: (i * .382) % 1, tint: LEAF[i % LEAF.length], beat: 0 }));
    for (const i of l) {
      const bird = i.k === 'dove'; if (!bird && near > 110) continue; const { a, b } = i, H = min(o.h * .9, 45), y = bird ? o.h * (.35 + a * .55) + sin(t * .3 + a * 9) * 3 : (t * (up * .32 + .8) * (.7 + .6 * a) + a * 997) % H;
      const r = o.r * (bird ? .55 + .5 * b : .2 + .7 * b), w = b * 40 + t * (bird ? 8.5 / r : 1.9 - .8 * b), x = o.x + cos(w) * r, z = o.z + sin(w) * r, Y = o.y + y, new_ = Y < i.y - 1 || i.y < -90 || dt === 0; i.px = new_ ? x : i.x; i.py = new_ ? Y : i.y; i.pz = new_ ? z : i.z; i.x = x; i.y = Y; i.z = z;
      if (bird) { const go = smooth(.55, .9, sin(t * .5 + a * 20)), step = dt * TAU * 4.6; i.beat = (i.beat + step) % TAU; turned(i.q, -w, -.05 - .15 * go, .42 - .1 * go); this.air.put('dove', i, 1.9, .05 + .7 * go, step, i.beat); }
      else { turned(i.q, t * 2.1 + a * 9, t * (2 + a) + a * 50, t * 1.7 + a * 30); this.air.put('leaf', i, (1.5 + b * 1.3) * smooth(0, 3, y) * smooth(H, H - 6, y)); }
    }
    if (near < 160 && G.R() < dt * (small ? 4 : 8)) { const w = G.R() * TAU, d = o.r * (.15 + .7 * G.R()); G.fx.add(0, o.x + cos(w) * d, o.y + .3 + G.R() * 6, o.z + sin(w) * d, -sin(w) * 2.4, up * .30, cos(w) * 2.4, .7 + G.R() * .9, 2.6 + G.R() * 1.6, [.80, .80, .78], .085, { g: -1.6, dr: .35, gr: .9 }); }
    if (near > 150) return; const n = small ? 6 : 12, k = smooth(150, 70, near) * lerp(1.3, .24, dark); /* the shimmer */
    for (let i = 0; i < n; i++) {
      const u = (i * .618) % 1, L = 4 + u * 6, h = (t * up * (.8 + u * .5) + i * 37.7) % (o.h + L), y0 = max(0, h - L), y1 = min(o.h, h); if (y1 - y0 < .3) continue; const b = i * 2.4 + t * .22, d = o.r * (.25 + .7 * ((i * .382) % 1)), w = b + (y1 - y0) * .02;
      P0.x = o.x + cos(b) * d; P0.y = o.y + y0; P0.z = o.z + sin(b) * d; P1.x = o.x + cos(w) * d; P1.y = o.y + y1; P1.z = o.z + sin(w) * d; G.fx.ray(P0, P1, .07, [.75, .85, .95], 3, k);
    }
  }
  // dry ground round a pool, on the side they came from first
  edge(c) { const { col } = this.G, [px, py, pz, r] = c.o.pool, a0 = atan2(c.z0 - pz, c.x0 - px); for (let i = 0; i < 24; i++) { const a = a0 + (i & 1 ? -1 : 1) * (i + 1 >> 1) * TAU / 24; for (let d = r + .8; d < r + 7; d += .8) { const x = px + cos(a) * d, z = pz + sin(a) * d, y = col.floor(x, z, py + 2.4).y; if (y > py - .3 && col.deep({ x, y: y + H, z }, y) === null && col.clear(x, y, z)) return [x, y, z]; } } return c.o.to ?? [c.x0, c.y0, c.z0]; }
  // somebody who jumped into a pool without asking: true, and no lecture about cold water
  wet() { const S = this.G.S; if (this.cur) return true; for (const o of this.list) if (o.k === 'dive' && !o.hay && hypot(S.p.x - o.pool[0], S.p.z - o.pool[2]) < o.pool[3] + 1.5) return this.fell(o, -S.v.y); return false; }
  fell(o, v) { const { S, view } = this.G, h = v * v / (2 * FALL), n = this.flips, turn = view.flip && view.flip.t < .85 ? 1 : 0; if (h < 5) { const { x, z } = S.p, c = this.take(o, 'tuck', { d: 6.5, h: 1.6, k: 0, p: -.3 }); Object.assign(c, { out: 1, w: 0, to: c.yaw, x0: x, y0: o.pool[1], z0: z }); c.spot = this.edge(c); this.soaked(o, c, 6); return true; }
    const c = this.take(o, 'arrow', { d: 6.5, h: 1.6, k: 0, p: -.3 }); Object.assign(c, { h, T: 0, flips: max(0, n - turn), turn, to: c.yaw, x0: c.x, y0: o.pool[1], z0: c.z }); this.splash(c); return true; }

  // ---- telescope: a round view, and the name of what it rests on
  glass(on) { let e = this.el; if (!e) { e = this.el = document.createElement('div'); e.id = 'scope'; e.innerHTML = '<b></b><span></span>'; document.querySelector('#hud').prepend(e); } e.classList.toggle('on', !!on); if (on) e.firstChild.textContent = e.lastChild.textContent = ''; }
  name(c, dt) { const l = c.o.names ?? [], sx = sin(c.a) * cos(c.b), sy = sin(c.b), sz = cos(c.a) * cos(c.b); let on = null, m = cos(c.fov * .11 * PI / 180); for (const n of l) { const x = n[1] - c.ex, y = n[2] - c.ey, z = n[3] - c.ez, d = hypot(x, y, z), k = (x * sx + y * sy + z * sz) / d; if (k > m) { m = k; on = n; c.d = d; } }
    if (on !== c.on) { c.on = on; c.rest = 0; if (!on) this.el.classList.remove('hit'); } if (!on || (c.rest += dt) < .35 || this.el.classList.contains('hit')) return; const { o } = c, got = o.got ??= new Set(), new_ = !got.has(on[0]); got.add(on[0]); this.el.classList.add('hit'); this.el.firstChild.textContent = on[0]; this.el.lastChild.textContent = far(c.d) + (l.length > 1 ? `  ·  ${got.size} of ${l.length}` : ''); this.G.audio.play('tick', { ui: 1 });
    if (new_) { this.did(o); if (got.size > this.best(o)) { this.G.save.d.best['do_' + o.id] = got.size; this.G.save.put(); } if (l.length > 1 && got.size === l.length) { this.G.audio.sting('find'); this.say(o.n, `All ${l.length} found.`, ''); } } }

  // ---- hidden places
  find(s) { const { G } = this, d = G.save.d.seen, k = 's_' + s.id; d[k] = 1; G.save.put(); G.world.dirty = true; G.audio.sting('secret'); const p = G.S.p; G.fx.wave({ x: p.x, y: G.S.feet + .1, z: p.z }, .5, 9, 1.4, [1, .82, .45], UP); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; G.fx.add(4, p.x + cos(a) * 1.6, p.y - .6 + G.R(), p.z + sin(a) * 1.6, cos(a) * .4, 1 + G.R() * 1.6, sin(a) * .4, .05 + G.R() * .05, 1.4 + G.R(), [1.6, 1.1, .5], .9, { g: -.4, dr: .6 }); } this.say(s.n, s.say ?? '', 'Hidden place', 9000); G.explore.mark(k); G.more?.on?.(s.id, 1); }
  // ---- for the map: what is known, and hidden places once they are found
  get mapinfo() { const { G } = this, d = G.save.d.seen, l = []; for (const o of this.list) { const v = d['d_' + o.id] ?? 0; if (v || G.world.lit(here.place(o.x, o.z))) l.push({ id: 'do_' + o.id, icon: 'do', x: o.x, y: o.y, z: o.z, up: 1.8, name: o.n, sub: v > 1 ? 'Done, and still there' : 'Something to do', range: 60, dim: v > 1 }); }
    for (const s of this.secrets) if (d['s_' + s.id]) l.push({ id: 'se_' + s.id, icon: 'secret', x: s.x, y: s.y, z: s.z, up: 1.8, name: s.n, sub: 'Hidden place', range: 0, dim: true }); return l; }

  // ---- what the hero did this step. True: the rest of the game need not hear of it
  hear(e) { if (e.type !== 'land' || this.cur) return false; for (const o of this.list) { if (o.k === 'spring' && this.over(o, 1.2)) { o.hit = 1; return true; } if (o.k === 'dive' && o.hay && e.v > 12 && abs(this.G.S.feet - o.pool[1]) < 2 && hypot(this.G.S.p.x - o.pool[0], this.G.S.p.z - o.pool[2]) < o.pool[3]) return this.fell(o, e.v); } return false; }
  // the three buttons under the right thumb: [what it presses, its name]
  get pads() { const k = this.cur?.k; return PAD[k === KIND.dive ? 'dive' : k === KIND.look ? 'look' : k === KIND.sit ? 'sit' : 'ride']; }
  // the camera at the eyepiece: true while it is there
  eye(dt, cam) { const c = this.cur; if (!c?.k.eye) return false; c.k.eye(this, c, dt, cam); return true; }
  // the words on the button while something is going on. The press is answered here, or the same one would start it all over again
  ask() { const { G } = this, c = this.cur, I = G.input, { ui } = G; if (G.over || G.S.locked || c.out) return ui.ask(null); const dive = c.k === KIND.dive, sit = c.k === KIND.sit, thumb = I.mode === 'touch'; if (!dive && c.t > .4 && I.pressed('use')) return this.leave('step'); if (hypot(I.mx, I.my) > .3) c.told = c.t + 4;
    /* Explore names no keys, and nobody needs the same words for a whole ride: under a thumb these are buttons */ if (!thumb && (G.roam || !dive && !sit && c.t > max(7, c.told ?? 0))) return ui.ask(null); if (dive) return ui.ask(I.label('trick'), 'Flip', 0, 'trick'); const m = floor(G.sky.tod * 6) * 10;
    ui.ask(c.t > .5 ? I.label('use') : null, sit ? `Stand up  ·  ${m / 60 | 0}:${String(m % 60).padStart(2, '0')}` : c.k === KIND.look ? 'Step back' : c.k === KIND.slide ? 'Let go' : 'Get off', 0, 'use'); }
  update(dt) { const { G } = this, S = G.S, busy = G.cineOn || G.over || G.hop || G.mode !== 'play'; this.t += dt; if (S.state !== 'air') this.flips = 0; else if (G.n.trick > this.tr) this.flips += G.view.flip?.turns ?? 1; this.tr = G.n.trick;
    if (!busy) for (const o of this.list) o.K.tick?.(this, o, dt); const m = this.mine; if (m && m.r.update(dt)) { this.mine = null; this.did(m.o); }
    if (!busy && ++this.k % 8 === 0) { const p = S.p; for (const s of this.secrets) if (!G.save.d.seen['s_' + s.id] && hypot(p.x - s.x, p.z - s.z) < (s.r ?? 5) && abs(S.feet - s.y) < max(3.5, s.r ?? 5)) { this.find(s); break; } for (const o of this.list) if (hypot(p.x - o.x, p.z - o.z) < 30 && abs(S.feet - o.y) < 14) this.know(o, 1); }
    this.wash_(dt); LET.update(this, dt); }
  dispose() { this.el?.remove(); for (const o of this.list) o.un?.(); }
}
