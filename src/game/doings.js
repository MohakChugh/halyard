// Things to do in the cities beyond the missions: bells to ring, wheels to ride, heights to jump from, and places nobody tells you about.
// What there is stands in extra/<city>.js (DOINGS, SECRETS); docs/doings.md explains every field with an example. Each kind is one entry of KIND.
import { Quaternion, Euler, Vector3 } from 'three';
import { clamp, damp, lerp, smooth, angDiff, lin, packRGB } from '../core/util.js';
import { U } from '../render/glsl.js';
import { Airy, turned } from '../render/airy.js';
import { H } from '../hero/sim.js';
import { here } from '../world/here.js';
import { EXTRA } from './extra/index.js';
import { LET, release, scatter, flock, hands } from './letgo.js';
const { sin, cos, asin, atan2, hypot, min, max, abs, sign, sqrt, exp, log, round, floor, PI } = Math, TAU = PI * 2, FALL = 23;
const UP = { x: 0, y: 1, z: 0 }, P0 = { x: 0, y: 0, z: 0 }, P1 = { x: 0, y: 0, z: 0 };
const HAZE = [.80, .80, .78], LEAF = [0xb5561c, 0xc98a25, 0x6f7a24, 0x8c3a1a].map(h => packRGB(lin(h)));
const far = d => d > 995 ? (d / 1000).toFixed(1) + ' km' : max(5, round(d / 5) * 5) + ' m';

// a smooth way through points, measured in metres. at(s, q) fills q with the place s metres along it and with the heading there
export class Way {
  constructor(p, loop) {
    const n = p.length, a = this.a = [], d = this.d = [0], len = (u, w) => hypot(u[0] - w[0], u[1] - w[1], u[2] - w[2]) || 1e-3, over = (u, w) => u.map((v, k) => 2 * v - w[k]);
    const at = i => loop ? p[(i + n) % n] : i < 0 ? over(p[0], p[1]) : i >= n ? over(p[n - 1], p[n - 2]) : p[i];
    for (let i = 0; i < (loop ? n : n - 1); i++) {
      const A = at(i - 1), B = at(i), C = at(i + 1), D = at(i + 2), t0 = sqrt(len(A, B)), t1 = sqrt(len(B, C)), t2 = sqrt(len(C, D)), m = max(1, round(len(B, C) / .5));
      for (let j = 0; j < m; j++) {
        const t = j / m, u = t * t, w = u * t; a.push([0, 1, 2].map(k => {
          const g = ((B[k] - A[k]) / t0 - (C[k] - A[k]) / (t0 + t1) + (C[k] - B[k]) / t1) * t1, h = ((C[k] - B[k]) / t1 - (D[k] - B[k]) / (t1 + t2) + (D[k] - C[k]) / t2) * t1;
          return (2 * w - 3 * u + 1) * B[k] + (w - 2 * u + t) * g + (3 * u - 2 * w) * C[k] + (w - u) * h;
        }));
      }
    }
    a.push(at(loop ? 0 : n - 1)); for (let i = 1; i < a.length; i++) d.push(d[i - 1] + len(a[i], a[i - 1])); this.L = d[d.length - 1];
  }
  at(s, q) {
    const { a, d } = this; let i = 0, j = d.length - 1; s = clamp(s, 0, this.L); while (j - i > 1) { const m = i + j >> 1; d[m] <= s ? i = m : j = m; }
    const A = a[i], B = a[j], l = d[j] - d[i] || 1, k = (s - d[i]) / l; q.x = lerp(A[0], B[0], k); q.y = lerp(A[1], B[1], k); q.z = lerp(A[2], B[2], k);
    q.dx = (B[0] - A[0]) / l; q.dy = (B[1] - A[1]) / l; q.dz = (B[2] - A[2]) / l; return q;
  }
}

// ---- the kinds. ask: the words on the button. start: what a press does. move: every frame while it lasts. end: puts back what the kind has changed.
// tick: every frame, for those without a button. D: the Doings, o: the thing, c: what is going on with it at the moment
const SOUND = { bell: 'Ring the bell', gong: 'Strike the gong', drum: 'Beat the drum', chime: 'Ring the chime', horn: 'Blow the horn', pipe: 'Play a note', string: 'Pluck a string' };
const KIND = {
  // a press, a sound, a swing. With several notes each press plays the next one; a low bell startles the birds around it
  bell: { ask: o => SOUND[o.snd?.k] ?? SOUND.bell,
    start(D, o) {
      const { G } = D, { k = 'bell', f = 220, len } = o.snd ?? {}, l = o.notes, i = o.press++;
      G.audio.note(k, l ? l[i % l.length] : f, len, { at: o }); o.amp = min(1, o.amp * exp((o.t0 - D.t) * .5) + .6); o.t0 = D.t; D.reach(o, .5); G.input.rumble(.25, .1, 120);
      if (f < 350 && (k === 'bell' || k === 'gong') && D.t - o.birds > 25 && U.uNight.value < .7) { o.birds = D.t; flock(D, o); }
      G.more?.on?.(o.id, i + 1); D.did(o);
    } },

  // sits or stands on something that moves, for as long as they like
  ride: { ask: 'Get on', may: (D, o) => !!D.path(o),
    start(D, o) { D.G.more?.on?.(o.id, 1); const c = D.take(o, { stand: 'idle', lie: 'lie' }[o.pose] ?? 'sit', { d: o.far ?? 7, h: 1.5, k: o.trail ?? 0, p: -.12 }); c.path = D.path(o); c.on = 1; },
    move(D, c, dt) {
      const { o } = c, d = o.dur, q = !d ? c.path(c.t) : o.loop ? c.path(c.t % d) : c.t < d ? c.path(c.t) : null; if (!q) return D.leave('step', 1);
      D.put(c, q[0], q[1], q[2], q[3] ?? c.yaw, q[4], q[5], dt); if (c.t > min(6, (d ?? 9) * .6)) D.did(o);
    } },

  // down a line of points: a banister, a roof, a rope. Leaning forward is faster
  slide: { ask: 'Slide down',
    start(D, o) {
      const c = D.take(o, { stand: 'idle', hang: 'ropeway' }[o.pose] ?? 'slide', { d: 5.4, h: 1.1, k: 2.6, p: -.2 }), hang = o.pose === 'hang'; if (hang) D.G.S.seat.grip = 1.3;
      Object.assign(c, { way: o.way ??= new Way(o.line), s: 0, sp: 3, top: 0, q: {}, b: {}, e: {}, hit: {}, lean: 0, bend: 0, wide: 0, dust: 0, hang, hx: 0, hy: ROPE - BAR, hz: 0 });
    },
    move(D, c, dt) {
      const { o, q, way, hang } = c, { G } = D, I = G.input, v = o.v ?? 10; way.at(c.s, q); if (hang) D.fists(c, dt);
      c.sp = damp(c.sp, v * (1 + .4 * clamp(I.my, -1, 1)) * lerp(.75, 1.25, smooth(0, .7, -q.dy)), 1.1, dt); c.top = max(c.top, c.sp); c.s += c.sp * dt; way.at(c.s, q);
      const yaw = atan2(q.dx, q.dz), nose = -asin(clamp(q.dy, -1, 1)), turn = dt > 0 ? angDiff(c.last ?? yaw, yaw) / dt : 0; c.last = yaw;
      c.lean = damp(c.lean, clamp(-turn * c.sp * .03, -.5, .5) + I.mx * .16, 6, dt); D.put(c, q.x, q.y + (hang ? ROPE - BAR - c.hy : 0), q.z, yaw, nose * (hang ? .25 : 1), c.lean, dt);
      if (!hang) D.trail(c, q, yaw, turn, dt);
      c.vx = q.dx * c.sp; c.vy = q.dy * c.sp; c.vz = q.dz * c.sp; G.S.v.set(c.vx, c.vy, c.vz); if (hang) D.wheels(c, q, yaw, nose);
      if ((c.dust -= dt) < 0 && c.sp > 5) { c.dust = o.wet ? .02 : .06; if (o.wet) D.spatter(c, q); else G.fx.puff({ x: q.x, y: q.y + (hang ? ROPE : .08), z: q.z }, 1, .6, .14); }
      if (c.s >= way.L) { D.did(o); const k = round(c.top * 3.6); D.leave('run'); D.score(o, k, `${k} km/h`); }
    } },

  // a jump from high up into water or hay. The stick moves the spot where they come down, every flip counts
  dive: { ask: 'Jump',
    start(D, o) {
      const { G } = D, [px, py, pz, r] = o.pool, a = G.R() * TAU, d = r * (.35 + .3 * G.R()), c = D.take(o, 'rise', { d: 6.5, h: 1.6, k: 2.4, p: -.5 }), h = max(1, c.y - py), up = 6.5;
      Object.assign(c, { up, h, T: (up + sqrt(up * up + 2 * FALL * h)) / FALL, x0: c.x, y0: c.y, z0: c.z, tx: px + cos(a) * d, tz: pz + sin(a) * d, flips: 0, want: 0, turn: 0 });
      c.to = hypot(px - c.x, pz - c.z) < 2 ? c.yaw : atan2(px - c.x, pz - c.z); G.audio.play('jump', { v: .9 });
    },
    move(D, c, dt) {
      if (c.out) return D.soak(c, dt);
      const { G } = D, I = G.input, [px, py, pz, r] = c.o.pool, t = min(c.t, c.T), k = t / c.T, n = sin(G.cam.yaw), m = cos(G.cam.yaw), v = max(3, r * .9) * dt, e = r * .9;
      c.tx += (n * I.my - m * I.mx) * v; c.tz += (m * I.my + n * I.mx) * v; const dx = c.tx - px, dz = c.tz - pz, d = hypot(dx, dz); if (d > e) { c.tx = px + dx / d * e; c.tz = pz + dz / d * e; }
      if ((I.pressed('trick') || I.pressed('jump') && c.t > .3) && c.want < c.flips + 2) c.want++;
      if (c.want > c.flips && (c.turn += dt * TAU / .52) >= TAU) { c.turn = 0; c.flips++; G.audio.play('whoosh', { v: .7, r: 1.3 }); }
      const y = c.y0 + c.up * t - FALL / 2 * t * t; G.S.seat.clip = c.turn ? 'tuck' : c.t < .25 ? 'rise' : c.T - c.t < .55 ? 'arrow' : 'swan';
      G.S.cam.p = clamp(-atan2(y - py + 2, hypot(px - c.x, pz - c.z) + 8), -1.05, -.3); // the camera sees where it goes
      D.put(c, lerp(c.x0, c.tx, k), y, lerp(c.z0, c.tz, k), c.to, 2.75 * smooth(.12, .85, k) + c.turn, 0, dt, 1);
      P0.x = px; P0.y = py + .2; P0.z = pz; G.fx.disc(P0, r, UP, GOAL, 1, .45); P0.x = c.tx; P0.y = py + .25; P0.z = c.tz; G.fx.disc(P0, .7 + (y - py) * .03, UP, SPOT, 3, 1);
      if (c.t >= c.T) D.splash(c);
    },
    end(D, c) { if (c.t < c.T) c.vy = min(c.vy, 0); } },

  // throws whoever lands on it into the air. Again and again is higher and higher
  spring: { tick(D, o) {
    const { G } = D, S = G.S, st = S.state;
    if (o.fly && st === 'air') o.top = max(o.top, S.feet - o.y); else if (o.fly) { const t = round(o.top); o.fly = 0; if (t > D.best(o) + .5) D.score(o, t, `${t} m high`); }
    if (!o.hit && st === 'ground' && !S.locked && !S.act?.lock && D.over(o, 1.2)) o.hit = 1; if (!o.hit) return;
    o.hit = 0; o.row = D.t - o.last < 7 ? min(o.row + 1, 5) : 0; o.last = D.t; o.top = 0; o.fly = 1; S.act = null; S.jump((o.up ?? 16) * (1 + .1 * o.row), 'charge');
    G.audio.note('boing', 120 + o.row * 16, .7, { at: o }); G.fx.puff({ x: S.p.x, y: o.y + .1, z: S.p.z }, 8, 3, .3); G.cam.kick = 7; G.input.rumble(.5, .3, 130); G.more?.on?.(o.id, 1); D.did(o);
  } },

  // rising air for everybody who sails or flies, and a soft hand under whoever falls through it
  lift: { tick(D, o, dt) {
    const { G } = D, S = G.S, h = S.feet - o.y, near = hypot(S.p.x - o.x, S.p.z - o.z), up = o.up ?? 9, r = o.r; if (near < 260) D.draught(o, near, up, dt);
    if (near > r || h < -2 || h > o.h || !FLOWN.includes(S.state) || S.diving || S.locked) { o.got = 0; return; }
    const k = smooth(o.h, o.h * .7, h) * smooth(r, r * .75, near), dy = up * k * dt; if (S.state === 'air') S.v.y = damp(S.v.y, up * k, 1.8, dt); else { S.p.y += dy; S.prev.y += dy; }
    if (!o.got) G.audio.play('whoosh', { v: .8, r: .6 }); o.got = (o.got || 0) + dt; if (o.got > 1.6) D.did(o);
  } },

  // lets something go
  free: { ask: o => LET[o.what]?.ask ?? 'Let it go', may: D => !D.held, start(D, o) { release(D, o); D.G.more?.on?.(o.id, 1); D.did(o); } },

  // a telescope. to: what it points at. Whatever has a name says it when the view rests on it. What a hill hides from here is left out
  look: { ask: 'Look through',
    start(D, o) {
      const l = o.sights ??= (o.names ?? []).filter(n => D.sees(o, n[1], n[2], n[3])), [x, y, z] = l[0] && !D.sees(o, ...o.to) ? l[0].slice(1) : o.to, a = atan2(x - o.x, z - o.z);
      const c = D.take(o, 'idle', { d: 4, h: 1, k: 0, p: 0 });
      Object.assign(c, { ex: o.x + sin(a) * .9, ey: o.y + (o.eye ?? 1.6), ez: o.z + cos(a) * .9, a, fov: 40, want: o.close ?? 15, rest: 0, on: null });
      c.b = atan2(y - c.ey, hypot(x - c.ex, z - c.ez)); D.G.view.m.setVisible(false); D.glass(1);
      D.G.P.peep = 6; // neither the tube nor the edge of the terrace is in its way
    },
    move(D, c, dt) { D.put(c, c.o.x, c.o.y, c.o.z, c.a, 0, 0, dt); if (c.t > 4) D.did(c.o); },
    eye(D, c, dt, cam) {
      const I = D.G.input, z = c.fov / 60, stick = I.mode !== 'pad' ? 0 : (I.held('point') ? 1 : 0) - (I.held('swing') ? 1 : 0);
      const near = c.o.close, w = c.want; if (I.pressed('attack')) c.want = w > 20 ? 15 : w > 10 ? 6 : near && w > near * 1.1 ? near : 24; c.want = clamp(c.want * exp(I.wheel * .06 + stick * dt), near ?? 4, 32); I.wheel = 0;
      c.fov = near ? exp(damp(log(c.fov), log(c.want), 1.1, dt)) : damp(c.fov, c.want, 7, dt); // a long way in takes its time, the same for every halving
      c.a -= (I.lx + I.mx * dt * .9) * z; c.b = clamp(c.b - I.ly * z + I.my * dt * .9 * z, -1.2, 1.2); const p = cos(c.b); cam.position.set(c.ex, c.ey, c.ez); cam.fov = c.fov;
      cam.lookAt(c.ex + sin(c.a) * p, c.ey + sin(c.b), c.ez + cos(c.a) * p); cam.updateProjectionMatrix(); D.name(c, dt);
    },
    end(D) { D.glass(0); D.G.P.peep = 0; D.G.P.flags.cut = 1; } },

  // sits down, and time passes quickly
  sit: { ask: 'Sit down',
    start(D, o) { const c = D.take(o, o.pose ?? 'sit', { d: 5, h: .8, k: 0, p: -.06 }); c.held = D.G.sky.hold; c.run = c.go = 0; c.view = D.roomy(o, o.yaw ?? c.yaw0); },
    move(D, c, dt) {
      const { o } = c, { sky, cam, input: I } = D.G, go = hypot(I.mx, I.my) > .4;
      D.put(c, o.x, o.y + (o.high ?? .45) - .45, o.z, o.yaw ?? c.yaw0, 0, 0, dt); cam.yaw += .045 * smooth(4, 8, cam.idle) * smooth(2.6, 3.6, cam.clip) * dt;
      if (c.view !== null) { D.G.S.cam.yaw = c.view; D.G.S.cam.k = c.t < 3.5 ? 1.8 : 0; }
      if (!go) { c.still = 1; c.go = 0; } else if (c.still && c.t > .8 && (c.go += dt) > .15) return D.leave('step'); // whoever was still walking when they sat down stays seated
      if (c.held || c.t < 1.5) return; sky.hold = true; c.run = damp(c.run, .4, .7, dt); sky.tod = (sky.tod + c.run * dt) % 24; if (c.t > 5) D.did(o);
    },
    end(D, c) { D.G.sky.hold = c.held; } },

  // whatever the city has thought of itself. run may give back { update(dt) → true when it is over, stop() }
  own: { ask: 'Try it', may: D => !!D.G.more?.run,
    start(D, o) { const r = D.G.more.run(o.id, D.G); if (!r?.update) return D.did(o); D.owns(); D.mine = { o, r }; } }
};
// the place BACK metres behind s on a way; before its beginning it goes on straight
const BACK = 4.8, behind = (way, s, b) => { way.at(s - BACK, b); const m = max(0, BACK - s); b.x -= b.dx * m; b.y -= b.dy * m; b.z -= b.dz * m; };
const ROPE = 2.1, BAR = .14, WET = 45; // a rope is that high over the line of its slide, the bar hangs that far under it. WET: seconds until somebody is dry again
const FLOWN = ['sail', 'fly', 'coat', 'air'], GOAL = [.9, .7, .3], SPOT = [1.6, 1.5, 1.3], FOAM = [.80, .86, .88], CHAFF = [.52, .44, .30], GLINT = [1.6, 1.1, .5];
// the three buttons under the right thumb while something is going on: [what it presses, its name]
const NO = ['', ''], PAD = { dive: [['trick', 'Trick'], NO, NO], look: [['attack', 'Zoom'], NO, NO], sit: [NO, NO, NO], ride: [NO, ['jump', 'Leap'], NO] };

export class Doings {
  constructor(G) {
    this.G = G; this.list = []; this.secrets = []; this.cur = this.mine = null; this.t = this.k = this.flips = this.tr = this.dries = 0; this.q4 = new Quaternion(); this.e = new Euler(0, 0, 0, 'YXZ');
    // what flies about: things let go, small bits, thrown water, what comes a moment later; and where the hands are
    this.loose = []; this.bits = []; this.wash = []; this.late = []; this.air = new Airy(G.P); this.most = G.P.lean ? 70 : 220;
    this.pl = new Vector3(); this.pr = new Vector3(); this.peg = { q: [0, 0, 0, 1], a: .5, tint: 0xffffff };
    const x = EXTRA[here.id]; for (const d of x?.DOINGS ?? []) this.add(d); for (const s of x?.SECRETS ?? []) this.hide(s);
  }
  // one more thing to do. What changes lives in this copy: the data of the city stays as it is
  add(d) {
    const { world } = this.G, K = KIND[d.k]; if (!K) return null; const [x, y, z] = d.at, o = { r: 2.6, ...d, x, y, z, press: 0, amp: 0, t0: -99, row: 0, last: -99, birds: -99, K };
    this.list.push(o); world.dirty = true; if (!K.start) return o; const text = o.ask ?? (typeof K.ask === 'function' ? K.ask(o) : K.ask);
    o.un = world.act({ x, y, z, r: o.r, text, when: () => this.may(o), fn: () => K.start(this, o) }); return o;
  }
  // a place nobody tells you about
  hide(s) { this.secrets.push({ ...s, x: s.at[0], y: s.at[1], z: s.at[2] }); }
  // a story mission and a race have the hero for themselves
  may(o) { const { G } = this, c = G.quests.cur; return !this.cur && !G.wheel.on && !G.hop && (!c || c.def.free && c.id !== 'trial') && (!o?.K.may || o.K.may(this, o)); }
  get on() { return !!this.cur; }
  // something is still in the hands of the hero
  get held() { return this.loose.some(i => i.hold); }
  // how loud it rubs: only slides do
  get rub() { const c = this.cur; return c?.way ? smooth(2, 14, c.sp) * (c.hang ? .3 : 1.2) : 0; }
  // how the wheels sing on the rope
  get whirr() { const c = this.cur; return c?.hang ? smooth(1, 16, c.sp) : 0; }
  // the hero stands on it (or a little above)
  over(o, up) { const S = this.G.S, h = S.feet - o.y; return h > -.8 && h < up && hypot(S.p.x - o.x, S.p.z - o.z) < o.r; }
  // a hand goes out to it
  reach(o, t) {
    const S = this.G.S; if (S.act || S.state !== 'ground') return;
    if (o && hypot(o.x - S.p.x, o.z - S.p.z) > .3) S.f.set(o.x - S.p.x, 0, o.z - S.p.z).normalize(); S.play('reach', t, { fade: .12, lock: false });
  }
  path(o) { return o.line ? this.track(o) : this.G.more?.paths?.[o.path]; }
  // a ride along points needs no code of the city: dur seconds for the whole line
  track(o) {
    const w = o.way ??= new Way(o.line, o.loop), q = {}, d = o.dur ??= w.L / (o.v ?? 6), r = [];
    return t => { w.at(t / d * w.L, q); r[0] = q.x; r[1] = q.y; r[2] = q.z; r[3] = atan2(q.dx, q.dz); return r; };
  }

  // ---- what is kept: known (1) or done (2) per thing, and the best score
  best(o) { return this.G.save.d.best['do_' + o.id] ?? 0; }
  know(o, v) { const { save, world } = this.G, d = save.d.seen, k = 'd_' + o.id; if ((d[k] ?? 0) >= v) return; d[k] = v; world.dirty = true; save.put(); }
  did(o) { this.know(o, 2); if (o.told) return; o.told = 1; this.G.explore.mark('d_' + o.id); }
  score(o, v, text) {
    const { G } = this, b = this.best(o), up = v > b; if (up) { G.save.d.best['do_' + o.id] = v; G.save.put(); if (b) G.audio.sting('find'); }
    this.say(o.n, text, up ? b ? 'New best' : '' : `Best ${b}`);
  }
  say(who, text, tag, ms = 5200) { const { ui } = this.G; if (ui.note) ui.note({ who, text, tag, ms }); else ui.toast(`${who}: ${text}`, tag, ms); }
  // how far a bell has swung since it was last rung, in radians: for whoever draws it
  sway(id, w = 4) { const o = this.list.find(o => o.id === id), t = o ? this.t - o.t0 : 99; return t > 14 ? 0 : .5 * o.amp * sin(t * w) * exp(-t * .4); }

  // from where to look at somebody who sits: from behind one sees a bench and no more, so the camera comes round to their side, if there is room. null: it is well placed as it is
  roomy(o, yaw) {
    const { col, cam } = this.G, y = o.y + 1.1, now = angDiff(yaw, cam.yaw), s = now < 0 ? -1 : 1, room = t => col.ray(o.x, y, o.z, -sin(yaw + t), .08, -cos(yaw + t), 5.4, {})?.t ?? 5.4;
    if (abs(now) > .7 && room(now) > 3.6) return null; let best = 0, most = -1;
    [1.1, -1.1, .8, -.8, 1.4, -1.4, 1.9, -1.9, 2.5, -2.5, .4, -.4, 0, PI].forEach((t, i) => {
      const r = min(room(t * s), 4.2) - i * .05; if (r > most) { most = r; best = t * s; }
    });
    return yaw + best;
  }

  // ---- taking the hero along
  // from now on the pose, the place and the tilt are given here, until leave()
  take(o, clip, cam) {
    const { G } = this, { S, view } = G, x = S.p.x, y = S.feet, z = S.p.z, yaw = atan2(S.f.x, S.f.z);
    const c = this.cur = { o, k: o.K ?? {}, t: 0, x, y, z, yaw, yaw0: yaw, vx: 0, vy: 0, vz: 0, bx: x, by: y, bz: z, high: cam.h }; G.pow?.rest(); view.flip = null;
    view.lines.forEach((l, i) => { view.lines[i] = null; view.m.line(i, null); }); S.reset(x, y, z); S.set('drive');
    S.seat = { clip, q: this.q4, at: [0, 0, 0], bed: clip === 'lie' && this.bed }; S.cam = { yaw, ...cam };
    G.combat.at = S.faceTo = null; G.cam.idle = 1.2; G.ui.ask(null); this.put(c, x, y, z, yaw); return c;
  }
  // the hammock under whoever lies in it, so that coats and scarves do not hang through: its height over the line of the feet, x and z from there.
  // It comes up slowly from below: a skirt has to lie over the legs before. (On a seat they may hang down, it looks right, and on a swing they fly)
  up = new Vector3();
  bed = (x, z) => {
    const { f } = this.G.S, { up } = this, h = .44; x -= h * up.x; z -= h * up.z; const a = x * f.z - z * f.x, b = x * f.x + z * f.z;
    return h * up.y - (x * up.x + z * up.z) / up.y + .17 * b * b + a * a - .7 * (1 - smooth(.4, 1.5, this.cur?.t ?? 9));
  };
  // feet at (x, y, z), turned to yaw, nose down by pitch, leaning right by roll. mid: turns about the middle of the body, not about the feet
  put(c, x, y, z, yaw, pitch = 0, roll = 0, dt = 0, mid) {
    const S = this.G.S, k = mid ? 1 : smooth(0, .4, c.t), low = mid ? 0 : H, w = 1 - exp(-14 * dt);
    if (k < 1) { x = lerp(c.bx, x, k); y = lerp(c.by, y, k) + sin(PI * k) * .3; z = lerp(c.bz, z, k); yaw = c.yaw0 + angDiff(c.yaw0, yaw) * k; }
    if (dt > 0) { c.vx += ((x - c.x) / dt - c.vx) * w; c.vy += ((y - c.y) / dt - c.vy) * w; c.vz += ((z - c.z) / dt - c.vz) * w; }
    c.x = x; c.y = y; c.z = z; c.yaw = S.cam.yaw = yaw; S.f.set(sin(yaw), 0, cos(yaw)); S.v.set(c.vx, c.vy, c.vz); this.q4.setFromEuler(this.e.set(pitch, yaw, roll));
    S.p.set(0, low, 0).applyQuaternion(this.q4); this.up.copy(S.p).divideScalar(H); S.p.x += x; S.p.y += y + H - low; S.p.z += z; S.prev.copy(S.p);
  }
  // one frame of it. Whoever wants out presses the same button again, or jumps
  carry(dt) {
    const c = this.cur, { G } = this, I = G.input, m = G.S.cam; c.t += dt; if (G.over || G.cineOn || G.S.locked || G.combat.hp <= 0) return this.leave('step');
    m.h = damp(m.h, c.high * clamp(G.cam.clip / m.d, .35, 1), 3, dt); // under a roof the camera is close: there it looks at them, not over them
    c.k.move(this, c, dt); if (this.cur !== c || c.out || c.t < .3) return; if (c.o.wet && c.t > .7) this.dries = WET;
    if (c.k === KIND.dive) { if (I.pressed('swing') || I.pressed('zip') || I.pressed('sail')) this.leave('run'); } else if (I.pressed('jump') && !c.k.eye) this.leave('leap');
  }
  // gives the hero back. step: onto the ground close by, if there is some. leap: away with the speed of the thing. run: goes on with that speed. over: the ride has come to its end
  leave(how = 'step', over) {
    const c = this.cur, { G } = this, { S, view } = G; if (!c) return; this.cur = null; c.k.end?.(this, c, how); if (c.on) G.more?.on?.(c.o.id, 0);
    S.seat = S.cam = null; view.m.setVisible(true); view.m.first = true; view.key = ''; G.ui.ask(null);
    const s = c.spot ?? (how === 'step' ? over && c.o.to || this.ground(c) : null);
    S.reset(...(s ?? [c.x, c.y + .05, c.z])); S.f.set(sin(c.yaw), 0, cos(c.yaw)); if (s) return S.set('ground');
    S.v.set(c.vx, how === 'run' ? c.vy : max(0, c.vy) + (how === 'leap' ? 8.5 : 0), c.vz); S.jumped = how !== 'run'; S.airT = .2; if (how === 'leap') G.audio.play('jump', { v: .7 });
  }
  // where somebody getting off can stand: beside it, in front, behind
  ground(c) {
    const { col } = this.G; for (const r of [.1, 1.1, 1.8, 2.6]) for (const a of [0, 1.57, -1.57, 3.14, .8, -.8]) {
      const x = c.x + sin(c.yaw + a) * r, z = c.z + cos(c.yaw + a) * r, y = col.floor(x, z, c.y + 1).y; if (abs(y - c.y) < 1.3 && col.clear(x, y, z)) return [x, y, z];
    }
    return null;
  }
  // without ceremony: the hero is needed elsewhere
  drop() { this.owns(); this.leave('step'); }
  owns() { const m = this.mine; this.mine = null; m?.r.stop?.(); }
  // the camera of a slide goes where they have just been, over the trail: no bend and no edge hides them there.
  // Only round a tower there is nothing but wall behind them: then it swings out and looks in
  trail(c, q, yaw, turn, dt) {
    const { col, S } = this.G, { way, b, e, hit } = c, cam = S.cam, side = sign(c.bend = damp(c.bend, turn, 2, dt)), tight = smooth(.18, .30, abs(c.bend) / c.sp), lead = clamp(c.bend, -5, 5) / 5;
    const wall = tight && col.ray(q.x, q.y + 1, q.z, side * cos(yaw), 0, -side * sin(yaw), 2.4, hit), w = abs(c.wide = damp(c.wide, wall ? tight * side : 0, 1, dt));
    behind(way, c.s, b); const to = atan2(q.x - b.x, q.z - b.z) + lead, s = min(way.L, c.s + c.sp * .3);
    // how high and how far is measured for where they are in a moment, or it would come over an edge too late. Where the way drops like a wall it stands high over the edge
    way.at(s, e); behind(way, s, b); const l = hypot(e.x - b.x, e.z - b.z), up = b.y - e.y, dy = cam.h - max(up * .6 + 1.8, up + .9 + 1.7 * smooth(.65, .9, up / BACK));
    cam.yaw = to + angDiff(to, yaw + c.wide * 1.15 + lead) * w; cam.p = lerp(max(-1.3, atan2(dy, l)), -.2, w); cam.d = lerp(clamp(hypot(l, dy), 3.4, 6.4), 6.4, w); cam.k = 5;
  }
  // how far their fists are from where they hang: no two heroes are the same height, and the bar has to lie in all of their hands
  fists(c, dt) {
    const a = this.pl, b = this.pr; if (c.t < .5) return; hands(this, this.G.view);
    c.hx = damp(c.hx, (a.x + b.x) / 2 - c.x, 9, dt); c.hy = damp(c.hy, clamp((a.y + b.y) / 2 - c.y, 1.5, 2.5), 9, dt); c.hz = damp(c.hz, (a.z + b.z) / 2 - c.z, 9, dt);
  }
  // the wheels on the rope above them
  wheels(c, q, yaw, nose) {
    const w = c.wheel ??= { x: q.x, y: q.y + ROPE, z: q.z, px: 0, py: 0, pz: 0, q: [0, 0, 0, 1], a: .5, tint: 0xffffff }, on = c.hx * q.dx + c.hz * q.dz;
    w.px = w.x; w.py = w.y; w.pz = w.z; w.x = q.x + c.hx; w.y = q.y + ROPE + on * q.dy; w.z = q.z + c.hz; turned(w.q, yaw, nose, 0); this.air.put('trolley', w);
  }

  // ---- into the water, under it, and out again onto the edge
  splash(c) {
    const { o } = c, [px, py, pz, r] = o.pool, d = hypot(c.x - px, c.z - pz), clean = !c.turn;
    const pts = clamp(round((4 + 2 * (1 - d / r) + min(3, c.flips) + (clean ? 1 : -1)) * 2) / 2, 0, 10);
    c.out = 1; c.w = 0; c.pts = pts; c.y = py; c.spot = this.edge(c); this.G.S.cam.k = 0; this.soaked(o, c, clean ? 14 : 26); this.did(o);
    this.score(o, pts, `${pts} of 10 points. ${round(c.h)} m, ${c.flips ? `${c.flips} flip${c.flips > 1 ? 's' : ''}` : 'no flips'}${clean ? '' : ', and a loud landing'}`);
  }
  // somebody goes into the water at p, as fast as v: drops and foam, a crown around the hole, and the column that shoots up when it closes
  plunge(p, v) {
    const { G } = this, R = G.R, { x, y, z } = p; G.fx.splash(p, v); if (v < 4) return; const s = clamp(.45 + v * .036, .5, 1.6);
    const one = (k, t, T, s) => { const a = R() * PI; this.wash.push({ k, x, y, z, px: x, py: y, pz: z, q: [0, sin(a / 2), 0, cos(a / 2)], a: R(), tint: 0xffffff, t: -t, T, s }); };
    one('crown', 0, .55 + s * .22, s); if (v < 8) return; one('crown', .05, .45 + s * .2, s * .62); one('jet', .24, .62 + s * .25, s);
    this.late.push([.30, () => {
      for (let i = 0; i < 40; i++) {
        const a = R() * TAU, h = R(), w = R() * 1.3;
        G.fx.add(2, x + cos(a) * .12, y + h * s, z + sin(a) * .12, cos(a) * w, (3 + 5 * h) * s, sin(a) * w, .008 + R() ** 3 * .035, 1.1, FOAM, .8, { g: 13, dr: .3 });
      }
      G.P.waves?.drop(x, z, 1.1 + .7 * s, .12, 1.4); // and one more ring
    }]);
  }
  // the thrown water of this frame, and what comes a moment after a splash
  spray(dt) {
    const l = this.wash, e = this.late;
    for (let n = l.length - 1; n >= 0; n--) { const i = l[n]; i.t += dt; if (i.t > i.T) l.splice(n, 1); else if (i.t > 0) this.air.put(i.k, i, i.s, i.t / i.T, i.t / i.T); }
    for (let n = e.length - 1; n >= 0; n--) if ((e[n][0] -= dt) < 0) e.splice(n, 1)[0][1]();
  }
  // the moment of landing in it: water, or what flies about: hay, or whatever else it says there
  soaked(o, p, n) {
    const { G } = this, R = G.R, at = { x: p.x, y: o.pool[1] + .1, z: p.z }; G.cam.shake(.3); G.input.rumble(.6, .4, 220);
    if (!o.hay) { this.dries = WET; if (p.wet) return; G.audio.play('splash'); return this.plunge(at, n); } // whoever fell into it by themselves has made their splash already
    const fruit = typeof o.hay === 'string'; G.audio.play('whump'); if (!fruit) G.fx.puff(at, 16, 2.2, .5, CHAFF, .20, 1.3, 1.4);
    for (let i = 0, m = (fruit ? 50 : 100) * (G.P.lean ? .4 : 1); i < m; i++) {
      const a = R() * TAU, v = .5 + R() * 3.6, r = R() * .8, k = fruit ? o.hay : i % 5 < 2 ? 'tuft' : 'straw';
      scatter(this, k, at.x + cos(a) * r, at.y + .2, at.z + sin(a) * r, cos(a) * v, 1.5 + R() * 5.5, sin(a) * v, 12);
    }
  }
  // under it for a moment, and with a roll onto the edge
  soak(c, dt) {
    const { o } = c, { G } = this, [, py] = o.pool, S = G.S, s = c.spot, deep = o.hay ? .5 : 1.9, dive = .8, t = c.w += dt;
    if (t < dive) {
      S.seat.clip = 'tuck'; this.put(c, c.x, py - .4 - deep * sin(PI * min(1, t / dive)), c.z, c.to, 0, 0, dt, 1); c.fx = c.x; c.fz = c.z;
      if (!o.hay && G.R() < dt * 30) G.fx.add(6, c.x + G.R() - .5, py + .06, c.z + G.R() - .5, 0, .2, 0, .1, .6, FOAM, .5, {}); return;
    }
    if (!c.up2) { c.up2 = 1; if (!o.hay) this.plunge({ x: c.x, y: py + .1, z: c.z }, 7); G.audio.play('jump', { v: .6 }); }
    const k = min(1, (t - dive) / .85); S.seat.clip = k < .75 ? 'tuck' : 'land';
    this.put(c, lerp(c.fx, s[0], k), lerp(py - .4, s[1], k) + sin(PI * k) * 1.9, lerp(c.fz, s[2], k), atan2(s[0] - c.fx, s[2] - c.fz), min(1, k / .7) * TAU, 0, dt, 1);
    if (k >= 1) { this.leave('step'); G.audio.play('land', { v: .4 }); if (!o.hay) this.dries = WET; }
  }
  // water runs off whoever has been in it, less and less for a few seconds; it takes the better part of a minute until they look dry again. Rain makes wet too
  drip(dt) {
    const { G } = this, R = G.R, { p, v, feet } = G.S, rain = G.wheel.on ? 0 : U.uRain.value; let t = max(0, this.dries - dt); if (rain > .3) t = max(t, min(WET - 6, t + dt * 9 * rain));
    this.dries = t; G.view.m.un.uSoak.value = smooth(0, 30, t); if (R() > dt * 11 * (t - WET + 6)) return; const a = R() * TAU, h = R();
    G.fx.add(2, p.x + cos(a) * (.12 + .16 * h), feet + .2 + h * 1.25, p.z + sin(a) * (.12 + .16 * h), v.x * .7, -.4, v.z * .7, .005 + R() * .006, .5, FOAM, .75, { g: 12, dr: .2 });
  }
  // what sprays up to both sides of whoever slides down with the water
  spatter(c, q) {
    const { G } = this, R = G.R, s = R() < .5 ? -1 : 1, k = .3 + .7 * R(), x = -q.dz * s, z = q.dx * s, v = c.sp * (.35 + .4 * R()), p = c.sp * .09;
    G.fx.add(2, q.x + x * .3, q.y + .12, q.z + z * .3, q.dx * v + x * k * p, .8 + p * 1.6 * R(), q.dz * v + z * k * p, .005 + R() ** 3 * .02, .7, FOAM, .75, { g: 12, dr: .3 });
    if (R() < .2) G.fx.add(0, q.x + x * .25, q.y + .15, q.z + z * .25, q.dx * v + x * .4, .7, q.dz * v + z * .4, .10 + .12 * R(), .4, FOAM, .22, { g: 5, dr: 1.4, gr: 1 });
  }
  // dry ground round a pool, on the side they came from first
  edge(c) {
    const { col } = this.G, [px, py, pz, r] = c.o.pool, a0 = atan2(c.z0 - pz, c.x0 - px); for (let i = 0; i < 24; i++) for (let d = r + .8; d < r + 7; d += .8) {
      const a = a0 + (i & 1 ? -1 : 1) * (i + 1 >> 1) * TAU / 24, x = px + cos(a) * d, z = pz + sin(a) * d, y = col.floor(x, z, py + 2.4).y;
      if (y > py - .3 && col.deep({ x, y: y + H, z }, y) === null && col.clear(x, y, z)) return [x, y, z];
    }
    return c.o.to ?? [c.x0, c.y0, c.z0];
  }
  // somebody who jumped into a pool without asking: true, and no lecture about cold water
  wet() {
    const S = this.G.S; this.dries = WET; if (this.cur) return true;
    for (const o of this.list) if (o.k === 'dive' && !o.hay && hypot(S.p.x - o.pool[0], S.p.z - o.pool[2]) < o.pool[3] + 1.5) return this.fell(o, -S.v.y); return false;
  }
  fell(o, v) {
    const { S, view } = this.G, h = v * v / (2 * FALL), low = h < 5, turn = view.flip && view.flip.t < .85 ? 1 : 0, flips = max(0, this.flips - turn);
    const c = this.take(o, low ? 'tuck' : 'arrow', { d: 6.5, h: 1.6, k: 0, p: -.3 }); Object.assign(c, { h, T: 0, flips, turn, wet: 1, to: c.yaw, x0: c.x, y0: o.pool[1], z0: c.z });
    if (low) { c.out = 1; c.w = 0; c.spot = this.edge(c); this.soaked(o, c, 6); } else this.splash(c); return true;
  }

  // ---- rising air can be seen: birds let themselves be carried up in circles, leaves and seeds go round in it, and the sun shines on ribbons of haze
  draught(o, near, up, dt) {
    const { G, t } = this, small = G.P.lean, dark = U.uNight.value, high = min(o.h * .9, 45), l = o.sky ??= this.drift(small ? 26 : 74);
    for (const i of l) {
      const { a, b } = i; if (i.k === 'dove') { // it circles, now and then with a few beats of its wings
        const r = o.r * (.55 + .5 * b), w = b * 40 + t * 8.5 / r, go = smooth(.55, .9, sin(t * .5 + a * 20)), step = dt * TAU * 4.2; i.beat = (i.beat + step) % TAU;
        this.float(i, o.x + cos(w) * r, o.y + o.h * (.35 + a * .55) + sin(t * .3 + a * 9) * 3, o.z + sin(w) * r, dt);
        turned(i.q, -w, -.05 - .15 * go, .42 - .1 * go); this.air.put('dove', i, 2.5, .05 + .7 * go, step, i.beat); continue;
      }
      if (near > 120) continue; const seed = i.k === 'seed', y = (t * (up * (seed ? .22 : .32) + .8) * (.7 + .6 * a) + a * 997) % high;
      const r = o.r * (.2 + .7 * b), w = b * 40 + t * (1.9 - .8 * b), s = smooth(0, 3, y) * smooth(high, high - 6, y); this.float(i, o.x + cos(w) * r, o.y + y, o.z + sin(w) * r, dt);
      if (seed) turned(i.q, a * 9, sin(t * 1.3 + a * 50) * .35, cos(t * 1.1 + a * 30) * .35); else turned(i.q, t * 2.1 + a * 9, t * (2 + a) + a * 50, t * 1.7 + a * 30);
      this.air.put(i.k, i, s * (seed ? 3.2 : 2 + b * 1.4));
    }
    if (near < 160 && dark < .6 && G.R() < dt * (small ? 4 : 9)) { // dust lifts off the ground
      const w = G.R() * TAU, d = o.r * (.15 + .7 * G.R()), x = cos(w), z = sin(w);
      G.fx.add(0, o.x + x * d, o.y + .3 + G.R() * 5, o.z + z * d, -z * 2.4, up * .30, x * 2.4, .7 + G.R() * .9, 2.6 + G.R() * 1.6, HAZE, .085 * lerp(1, .12, dark), { g: -1.6, dr: .35, gr: .9 });
    }
    if (near < 170) this.haze(o, up, smooth(170, 90, near) * lerp(1, .06, dark), small ? 3 : 6);
  }
  // the things that go round in rising air: a few birds, then leaves and seeds in turn
  drift(n) {
    return [...Array(n)].map((_, i) => ({ k: i < n / 10 ? 'dove' : i & 1 ? 'leaf' : 'seed', x: 0, y: -99, z: 0, px: 0, py: 0, pz: 0, q: [0, 0, 0, 1], a: (i * .618) % 1, b: (i * .382) % 1,
      tint: i & 1 ? LEAF[(i >> 1) % LEAF.length] : 0xffffff, beat: 0 }));
  }
  // moves one of them. Where it starts again from below it has no yesterday
  float(i, x, y, z, dt) { const anew = y < i.y - 1 || i.y < -90 || dt === 0; i.px = anew ? x : i.x; i.py = anew ? y : i.y; i.pz = anew ? z : i.z; i.x = x; i.y = y; i.z = z; }
  // ribbons of haze that wind upwards, wide and soft, brightest in their middle
  haze(o, up, k, n) {
    const { t } = this, { fx, P } = this.G, cam = P.camera.position, m = 9; for (let i = 0; i < n; i++) {
      const u = (i * .618) % 1, L = 15 + u * 9, top = (t * up * (.45 + u * .25) + i * 37.7) % (o.h + L), r = o.r * (.30 + .55 * ((i * .382) % 1)); let was = 0;
      for (let j = 0; j <= m; j++) {
        const f = j / m, h = clamp(top - L * (1 - f), 0, o.h), w = i * 2.4 + t * .30 + h * .13, q = r * (.8 + .4 * h / o.h); P1.x = o.x + cos(w) * q; P1.y = o.y + h; P1.z = o.z + sin(w) * q;
        const d = hypot(P1.x - cam.x, P1.y - cam.y, P1.z - cam.z), e = ((P1.y - cam.y) / d) ** 2; // whoever looks along one sees less of it
        const s = sin(PI * f) * smooth(0, 5, h) * smooth(o.h, o.h - 9, h) * smooth(5, 24, d) * (1 - .8 * e * e);
        if (j && s + was > .02) fx.ray(P0, P1, .42 + .5 * u, HAZE, 3, -.30 * k, round(was * 127) * 128 + round(s * 127)); P0.x = P1.x; P0.y = P1.y; P0.z = P1.z; was = s;
      }
    }
  }

  // ---- telescope: a round view, and the name of what it rests on
  glass(on) {
    let e = this.el ??= document.querySelector('#scope'); const tag = n => document.createElement(n);
    if (!e) { e = this.el = tag('div'); e.id = 'scope'; e.append(tag('b'), tag('span')); document.querySelector('#hud').prepend(e); }
    e.classList.toggle('on', !!on); e.classList.remove('hit'); if (on) e.firstChild.textContent = e.lastChild.textContent = '';
  }
  name(c, dt) {
    const { o } = c, { G } = this, l = o.sights, sx = sin(c.a) * cos(c.b), sy = sin(c.b), sz = cos(c.a) * cos(c.b); let on = null, m = cos(c.fov * .11 * PI / 180);
    for (const n of l) { const x = n[1] - c.ex, y = n[2] - c.ey, z = n[3] - c.ez, d = hypot(x, y, z), k = (x * sx + y * sy + z * sz) / d; if (k > m) { m = k; on = n; c.d = d; } }
    const e = this.el; if (on !== c.on) { c.on = on; c.rest = 0; if (!on) e.classList.remove('hit'); } if (!on || (c.rest += dt) < .35 || e.classList.contains('hit')) return;
    const got = o.got ??= new Set(), anew = !got.has(on[0]); got.add(on[0]); e.classList.add('hit'); e.firstChild.textContent = on[0]; G.audio.play('tick', { ui: 1 });
    e.lastChild.textContent = far(c.d) + (l.length > 1 ? `  ·  ${got.size} of ${l.length}` : ''); if (!anew) return;
    this.did(o); if (got.size > this.best(o)) { G.save.d.best['do_' + o.id] = got.size; G.save.put(); }
    if (l.length > 1 && got.size === l.length) { G.audio.sting('find'); this.say(o.n, `All ${l.length} found.`, ''); }
  }
  // no ground stands between the eyepiece and that point. The last of the way does not count: the thing itself stands there
  sees(o, x, y, z) {
    const { col } = this.G, h = o.y + (o.eye ?? 1.6), X = x - o.x, Y = y - h, Z = z - o.z, d = hypot(X, Y, Z), end = 1 - max(.02, 25 / d);
    for (let k = 5 / d; k < end; k += 10 / d) if (col.base(o.x + X * k, o.z + Z * k) > h + Y * k) return false; return true;
  }

  // ---- hidden places
  find(s) {
    const { G } = this, R = G.R, d = G.save.d.seen, k = 's_' + s.id, p = G.S.p; d[k] = 1; G.save.put(); G.world.dirty = true; G.audio.sting('secret');
    G.fx.wave({ x: p.x, y: G.S.feet + .1, z: p.z }, .5, 9, 1.4, [1, .82, .45], UP);
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU, x = cos(a), z = sin(a);
      G.fx.add(4, p.x + x * 1.6, p.y - .6 + R(), p.z + z * 1.6, x * .4, 1 + R() * 1.6, z * .4, .05 + R() * .05, 1.4 + R(), GLINT, .9, { g: -.4, dr: .6 });
    }
    this.say(s.n, s.say ?? '', 'Hidden place', 9000); G.explore.mark(k); G.more?.on?.(s.id, 1);
  }
  // ---- for the map: what is known, and hidden places once they are found
  get mapinfo() {
    const { G } = this, d = G.save.d.seen, l = []; for (const o of this.list) {
      const v = d['d_' + o.id] ?? 0; if (!v && !G.world.lit(here.place(o.x, o.z))) continue;
      l.push({ id: 'do_' + o.id, icon: 'do', x: o.x, y: o.y, z: o.z, up: 1.8, name: o.n, sub: v > 1 ? 'Done, and still there' : 'Something to do', range: 60, dim: v > 1 });
    }
    for (const s of this.secrets) if (d['s_' + s.id]) l.push({ id: 'se_' + s.id, icon: 'secret', x: s.x, y: s.y, z: s.z, up: 1.8, name: s.n, sub: 'Hidden place', range: 0, dim: true }); return l;
  }

  // ---- what the hero did this step. True: the rest of the game need not hear of it
  hear(e) {
    const { S } = this.G; if (e.type !== 'land' || this.cur) return false; for (const o of this.list) {
      if (o.k === 'spring' && this.over(o, 1.2)) { o.hit = 1; return true; }
      if (o.k === 'dive' && o.hay && e.v > 12 && abs(S.feet - o.pool[1]) < 2 && hypot(S.p.x - o.pool[0], S.p.z - o.pool[2]) < o.pool[3]) return this.fell(o, e.v);
    }
    return false;
  }
  get pads() { const k = this.cur?.k; return PAD[k === KIND.dive ? 'dive' : k === KIND.look ? 'look' : k === KIND.sit ? 'sit' : 'ride']; }
  // the camera at the eyepiece: true while it is there
  eye(dt, cam) { const c = this.cur; if (!c?.k.eye) return false; c.k.eye(this, c, dt, cam); return true; }
  // the words on the button while something is going on. The press is answered here, or the same one would start it all over again.
  // Explore names no keys, and nobody needs the same words for a whole ride: under a thumb these are buttons
  ask() {
    const { G } = this, c = this.cur, I = G.input, { ui } = G, dive = c.k === KIND.dive, sit = c.k === KIND.sit, m = floor(G.sky.tod * 6) * 10; if (G.over || G.S.locked || c.out) return ui.ask(null);
    if (!dive && c.t > .4 && I.pressed('use')) return this.leave('step'); if (hypot(I.mx, I.my) > .3) c.told = c.t + 4;
    if (I.mode !== 'touch' && (G.roam || !dive && !sit && c.t > max(7, c.told ?? 0))) return ui.ask(null); if (dive) return ui.ask(I.label('trick'), 'Flip', 0, 'trick');
    const text = sit ? `Stand up  ·  ${m / 60 | 0}:${String(m % 60).padStart(2, '0')}` : c.k === KIND.look ? 'Step back' : c.k === KIND.slide ? 'Let go' : 'Get off';
    ui.ask(c.t > .5 ? I.label('use') : null, text, 0, 'use');
  }
  update(dt) {
    const { G } = this, S = G.S, p = S.p, busy = G.cineOn || G.over || G.hop || G.mode !== 'play', m = this.mine; this.t += dt;
    if (S.state !== 'air') this.flips = 0; else if (G.n.trick > this.tr) this.flips += G.view.flip?.turns ?? 1; this.tr = G.n.trick;
    if (!busy) for (const o of this.list) o.K.tick?.(this, o, dt); if (m && m.r.update(dt)) { this.mine = null; this.did(m.o); }
    if (!busy && ++this.k % 8 === 0) {
      for (const s of this.secrets) if (!G.save.d.seen['s_' + s.id] && hypot(p.x - s.x, p.z - s.z) < (s.r ?? 5) && abs(S.feet - s.y) < max(3.5, s.r ?? 5)) { this.find(s); break; }
      for (const o of this.list) if (hypot(p.x - o.x, p.z - o.z) < 30 && abs(S.feet - o.y) < 14) this.know(o, 1);
    }
    this.drip(dt); this.spray(dt); LET.update(this, dt);
  }
}
