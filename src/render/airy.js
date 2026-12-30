// What the wind can carry: paper with a flame in it, cloth, rubber, feathers, petals, leaves, straw. One shader draws all of it:
// cloth ripples towards its free edge, wings beat at the shoulder and a moment later at the wrist, paper is brightest where the flame is near.
import * as THREE from 'three';
import { surface } from './mats.js';
import { U } from './glsl.js';
const { sin, cos, min, max, abs, hypot, PI } = Math, TAU = PI * 2, X1 = [1, 0, 0];
// materials; and TAIL as a joint: it hangs behind the rest and swings the wider the longer it is
const STICK = 0, CLOTH = 1, PAPER = 2, FEATHER = 3, RUBBER = 4, FLAME = 5, PETAL = 6, STRAW = 7, FOLDED = 8, DOWN = 9, METAL = 10, WATER = 11, HAIR = 12, PEEL = 13, TAIL = 9;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = a => hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// a smooth curve through [where, how much] pairs
const curve = l => x => {
  let i = 0; while (i < l.length - 2 && x > l[i + 1][0]) i++;
  const [a, b] = [l[i], l[i + 1]], w = b[0] - a[0], t = (x - a[0]) / w, u = t * t, v = u * t;
  const s = j => { const p = l[max(0, j - 1)], q = l[min(l.length - 1, j + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); };
  return (2 * v - 3 * u + 1) * a[1] + (v - 2 * u + t) * w * s(i) + (3 * u - 2 * v) * b[1] + (v - u) * w * s(i + 1);
};

class Shape {
  constructor(fine) { this.fine = fine; this.P = []; this.N = []; this.T = []; this.C = []; this.M = []; this.U = []; this.I = []; this.n = 0; this.of(STICK, 0xffffff); }
  // what comes next is made of m and has this colour. own: how much of the thing's own colour is on it; joint: which part of a wing it is, or TAIL; half: half the width of a ribbon in millimetres
  of(m, hex, own = 0, joint = 0, half = 0) { this.m = m; this.j = joint; this.h = half; this.c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255, own * 255]; return this; }
  // a skin over two numbers from 0 to 1: f(u, v) says where. uv: what the material wants to know about that spot. loose: how far the wind can move it (0 to 1)
  skin(f, nu, nv, uv = (u, v) => [u, v], loose = () => 0) {
    const i = this.n, e = 1e-3, lim = x => min(1, max(0, x)); nu = max(1, Math.round(nu)); nv = max(1, Math.round(nv));
    for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) {
      const u = a / nu, v = b / nv, at = (du, dv) => f(lim(u + du), lim(v + dv)), along = nrm(sub(at(0, e), at(0, -e)));
      let n = cross(sub(at(e, 0), at(-e, 0)), sub(at(0, e), at(0, -e)));
      if (len(n) < 1e-11) { // a pole: a look a little beside it
        const w = v < .5 ? .03 : -.03; n = cross(sub(at(e, w), at(-e, w)), sub(at(0, w + e), at(0, w - e))); if (len(n) < 1e-11) n = [0, 1, 0];
      }
      n = nrm(n); this.P.push(...f(u, v)); this.N.push(...n.map(x => x * 127), 0); this.T.push(...along.map(x => x * 127), 0);
      this.C.push(...this.c); this.M.push(this.m, loose(u, v) * 255, this.j, this.h); this.U.push(...uv(u, v)); this.n++;
    }
    for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const k = i + b * (nu + 1) + a, l = k + nu + 1; this.I.push(k, k + 1, l + 1, k, l + 1, l); }
    return this;
  }
  // a round stick or thread along f(t); r may change on the way
  tube(f, r, along, round = 6, uv) {
    const w = typeof r === 'function' ? r : () => r;
    return this.skin((u, v) => {
      const p = f(v), d = nrm(sub(f(min(1, v + .01)), f(max(0, v - .01)))), s = nrm(cross(abs(d[1]) > .9 ? X1 : [0, 1, 0], d)), t = cross(d, s), a = -u * TAU;
      return add(add(p, s, cos(a) * w(v)), t, sin(a) * w(v));
    }, round, along, uv);
  }
  // round about the upright through (x, z): r and h along t. dent: what makes it not quite round
  turn(r, h, around, up, { x = 0, z = 0, dent = () => 1, uv, loose } = {}) {
    return this.skin((u, v) => { const a = -u * TAU, q = r(v) * dent(a, v); return [x + cos(a) * q, h(v), z + sin(a) * q]; }, around, up, uv, loose);
  }
  // a flat piece between three points, a little curved. uv.x: metres from the edge between b and c
  piece(a, b, c, n, bulge = 0) {
    const q = nrm(cross(sub(b, a), sub(c, a))), H = len(cross(sub(b, a), sub(c, a))) / len(sub(c, b));
    return this.skin((u, v) => add(mix(a, mix(b, c, u), v), q, bulge * sin(PI * v) * sin(PI * u)), n, n, (u, v) => [(1 - v) * H, u]);
  }
  // one feather from root towards dir, bent down by droop at its tip. up: which way its upper side looks. foot: how much of its narrow root is hidden (0 to 1)
  quill(root, dir, L, w, up, droop, nv, foot = 0) {
    const d = nrm(dir), s = nrm(cross(d, up)), n = cross(s, d);
    const at = (u, v) => { const x = u * 2 - 1; return add(add(add(root, d, L * v), s, x * w / 2), n, -droop * L * v * v - x * x * w * .10); };
    return this.skin(at, 2, nv, (u, v) => [u * 2 - 1, foot + (1 - foot) * v]);
  }
  // a box between two corners
  box(x0, y0, z0, x1, y1, z1) {
    const f = (o, a, b) => this.skin((u, v) => add(add(o, a, u), b, v), 1, 1), X = [x1 - x0, 0, 0], Y = [0, y1 - y0, 0], Z = [0, 0, z1 - z0];
    f([x0, y0, z1], X, Y); f([x1, y0, z0], [x0 - x1, 0, 0], Y); f([x1, y0, z1], [0, 0, z0 - z1], Y); f([x0, y0, z0], Z, Y); f([x0, y1, z1], X, [0, 0, z0 - z1]); return f([x0, y0, z0], X, Z);
  }
  geo() {
    const g = new THREE.InstancedBufferGeometry(), at = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm));
    at('position', new Float32Array(this.P), 3); at('aN', new Int8Array(this.N), 4, true); at('aT', new Int8Array(this.T), 4, true);
    at('aC', new Uint8Array(this.C), 4, true); at('aM', new Uint8Array(this.M), 4, false); at('aU', new Float32Array(this.U), 2);
    g.setIndex(this.I); g.instanceCount = 0; return g;
  }
}

// ---- the shapes, in metres. b.fine: 1 close by, about a third far away
const flame = (b, y, h, r, z = 0) => b.of(FLAME, 0xffffff).turn(v => r * sin(PI * v ** .62) * (1 - v * .35) + 1e-4, v => y + h * v, 8 * b.fine + 3, 9 * b.fine + 2, { z });
const SHAPE = {
  // four strips of thin paper glued to a bag, a ring of split bamboo, and a wad of waxed paper on two wires
  lantern(b) {
    const k = b.fine, r = curve([[0, .188], [.12, .220], [.3, .266], [.5, .303], [.66, .311], [.78, .285], [.87, .226], [.94, .134], [1, 0]]);
    const h = curve([[0, 0], [.12, .100], [.3, .275], [.5, .490], [.66, .665], [.78, .785], [.87, .865], [.94, .908], [1, .922]]);
    const pleat = k < .5 ? () => 1 : (a, v) => 1 - .030 * cos(4 * a) * sin(PI * min(1, v * 1.1)) + .016 * sin(26 * a) * max(0, 1 - v * 7) + .035 * sin(22 * a) * max(0, v - .80) * 5 * (v < .99);
    b.of(PAPER, 0xfffbf2, 1).turn(r, h, 48 * k, 22 * k, { dent: pleat, loose: (u, v) => .25 + .75 * sin(PI * v) });
    b.of(STICK, 0xc79a58).tube(t => [cos(t * TAU) * .188, 0, sin(t * TAU) * .188], .0052, 30 * k, 5);
    if (k > .5) for (const a of [0, 1]) b.of(STICK, 0x6d6a64).tube(t => [a ? 0 : (t - .5) * .376, -.012 * sin(PI * t), a ? (t - .5) * .376 : 0], .0016, 4, 4);
    b.of(STICK, 0xe9d3a0).turn(v => v < .02 || v > .98 ? .001 : .030, v => -.016 + .030 * v, 9 * k + 3, 4); flame(b, .012, .135, .030);
  },
  // two sticks, four pieces of cloth sewn together, a bridle; ribbons at the tips and a long one below. It faces the one who holds it (+z), the wind comes from there
  kite(b) {
    const k = b.fine, A = [0, .72, 0], O = [0, .20, 0], C = [0, -.98, 0], tip = s => [.70 * s, .20, -.17];
    for (const s of [-1, 1]) for (const low of [0, 1]) {
      const B = tip(s), E0 = low ? C : A, e = nrm(sub(B, E0)), edge = p => len(cross(sub(p, E0), e));
      const f = (u, v) => { const p = mix(mix(low ? O : A, low ? C : O, v), B, u); p[2] -= (low ? .13 * sin(PI / 2 * v) : .075 * sin(PI * v)) * sin(PI * u) ** .8; return p; };
      b.of(CLOTH, 0xffffff, 1).skin(s > 0 ? f : (u, v) => f(1 - u, v), 12 * k, 14 * k, (u, v) => [edge(f(s > 0 ? u : 1 - u, v)), 0], (u, v) => low * v * sin(PI * u) ** .7);
    }
    b.of(STICK, 0xb98a4c).tube(t => add(mix(A, C, t), [0, 0, 1], -.006 + .012 * sin(PI * t)), .0058, 6, 6);
    b.tube(t => { const x = (t * 2 - 1) * .71; return [x, .20, -.17 * (x / .70) ** 2 - .008]; }, .0052, 10, 6);
    if (k > .5) { const T = [0, .12, .52]; b.of(STICK, 0xe8e2d4); for (const y of [.46, -.36]) b.tube(t => mix([0, y, .004], T, t), .0013, 2, 4); }
    const ribbon = (at, d, L, w, own) => b.of(CLOTH, own ? 0xffffff : 0xf4e9d2, own, TAIL, w * 400)
      .skin((u, v) => add(add(at, d, L * v), X1, (u - .5) * w * (1 - .35 * v)), 2, L * 15 * k, (u, v) => [u * 2 - 1, L * v], () => 1);
    ribbon(C, nrm([0, -.96, -.24]), 3.4, .085, 1); ribbon(add(C, [.012, .02, .01]), nrm([.07, -.98, -.14]), 2.3, .060, 0);
    for (const s of [-1, 1]) ribbon(tip(s), nrm([.14 * s, -.90, -.40]), 1.15, .045, s > 0 ? 1 : 0);
  },
  // body, head, a fan of twelve tail feathers, and on each side an arm with nine feathers and a hand with ten, both under rows of smaller ones
  dove(b) {
    const k = b.fine, near = k > .5, at = [0, .08, .18, .28, .42, .56, .72, .88, 1], along = l => curve(at.map((a, i) => [a, l[i]]));
    const z = along([.174, .160, .135, .108, .070, .020, -.045, -.105, -.148]), y = along([.053, .057, .060, .050, .026, .009, .011, .022, .028]);
    const r = along([.003, .0195, .0255, .0225, .041, .053, .045, .025, .008]);
    b.of(DOWN, 0xf6f4ef).skin((u, v) => { const a = u * TAU, q = max(1e-4, r(v)); return [cos(a) * q, y(v) + sin(a) * q * .94, z(v)]; }, 14 * k, 18 * k);
    b.of(STICK, 0x9a6f66).tube(t => [0, .054 - .007 * t * t, .168 + .026 * t], t => .0058 * (1 - t) + .0006, 3, 6);
    if (near) for (const s of [-1, 1]) b.of(RUBBER, 0x140c08).turn(v => .0052 * sin(PI * v) + 1e-5, v => .064 + .0052 * -cos(PI * v), 7, 5, { x: .0205 * s, z: .1455 });
    for (let i = 0, n = near ? 12 : 5; i < n; i++) {
      const a = (i / (n - 1) - .5) * 1.15, root = [sin(a) * .010, .029 + .002 * cos(a * 2), -.128];
      b.of(FEATHER, 0xf8f6f1).quill(root, [sin(a), -.03, -cos(a)], .135 - .012 * abs(a), near ? .032 : .06, [0, 1, 0], .05, 4 * k);
    }
    for (const s of [1, -1]) {
      const arm = s > 0 ? 1 : 3, hand = arm + 1, up = [0, s, 0], N = near ? 9 : 2, H = near ? 10 : 3;
      // the bones under a smooth skin: thick in front and thin behind
      const over = (x0, x1, z0, d) => (u, v) => {
        const w = v * 2 - 1, t = s > 0 ? u : 1 - u, m = abs(w), th = .0080 * (1 - .5 * t) * sin(PI * min(1, .12 + m * .88)) ** .8 * (m > .98 ? 0 : 1);
        return [s * (x0 + (x1 - x0) * t), .035 + (w < 0 ? -th : th), z0(t) - d(t) * (1 - m)];
      };
      b.of(DOWN, 0xfbf9f5, 0, arm).skin(over(.020, .158, t => .052 + .040 * t, t => .050 - .012 * t), 6 * k, 10 * k);
      for (let i = 0; i < N; i++) {
        const t = (i + .5) / N, root = [s * (.028 + .125 * t), .0345 + .0012 * (i & 1), .030 + .030 * t];
        b.of(FEATHER, 0xf8f6f1, 0, arm).quill(root, [s * .12 * t, -.02, -1], .118 + .010 * t, near ? .035 : .075, up, .10, 4 * k);
      }
      b.of(DOWN, 0xfbf9f5, 0, hand).skin(over(.152, .222, t => .092 - .022 * t, t => .046 - .034 * t), 4 * k, 10 * k);
      for (let i = 0; i < H; i++) {
        const t = (i + .5) / H, a = .20 + 1.12 * t, w = (near ? .031 : .055) * (1 - .28 * t), L = .122 + .046 * sin(PI * min(1, t * .8 + .12));
        b.of(FEATHER, 0xf7f5f0, 0, hand).quill([s * (.156 + .060 * t), .0345 + .0011 * (i & 1), .062 + .010 * t], [s * sin(a), -.01, -cos(a)], L, w, up, .07, 5 * k);
      }
      // the smaller feathers over their roots, above and below
      if (near) for (const h of [1, -1]) for (const row of [0, 1]) for (let i = 0; i < 13; i++) {
        const t = (i + (row ? .5 : 0)) / 13, out = t > .60, q = out ? (t - .60) / .40 : t / .60, a = out ? .16 + 1.0 * q : .10 * q;
        const x = out ? .156 + .058 * q : .026 + .128 * q, z0 = out ? .070 + .006 * q : .034 + .034 * q;
        b.of(FEATHER, 0xfcfaf6, 0, out ? hand : arm).quill([s * x, .035 + h * (.0052 - .0016 * row), z0 + .006 - .016 * row], [s * sin(a), -.05 * h, -cos(a)], row ? .064 : .040, .026, up, 0, 2, .30);
      }
    }
  },
  // thin rubber, thicker at the neck, a knot, and a curled ribbon
  balloon(b) {
    const k = b.fine, at = [0, .07, .2, .4, .6, .75, .88, .96, 1], along = l => curve(at.map((a, i) => [a, l[i]]));
    b.of(RUBBER, 0xffffff, 1).turn(along([.010, .020, .078, .150, .182, .172, .118, .052, 0]), along([0, .016, .072, .165, .285, .372, .432, .455, .460]), 30 * k, 22 * k);
    b.of(RUBBER, 0xffffff, 1).turn(v => .008 + .012 * v * v, v => -.022 * v, 12 * k + 3, 3).turn(v => .020 - .012 * v, v => -.022 + .002 * v, 12 * k + 3, 1);
    const curl = (u, v) => { const q = (u - .5) * .008, a = v * 34, w = .010 * (1 - v) + .022 * v; return [cos(a) * w + q * cos(a * .5), -.02 - 1.25 * v, sin(a) * w + q * sin(a * .5)]; };
    b.of(CLOTH, 0xf6efe0, 0, TAIL, 4).skin(curl, 1, 70 * k, (u, v) => [u * 2 - 1, 1.25 * v * .45], () => 1);
  },
  // one sheet, folded; a small candle in front of the peak
  boat(b) {
    const k = b.fine, n = 7 * k, bow = [0, .128, .222], stern = [0, .128, -.222];
    for (const s of [1, -1]) {
      const R = [.088 * s, .082, 0], K = [.004 * s, 0, .118], L = [.004 * s, 0, -.118], p = (a, c, d, e) => s > 0 ? b.piece(a, c, d, n, e) : b.piece(a, d, c, n, e);
      b.of(FOLDED, 0xf7f1e2, 1); p(K, R, bow, .006); p(L, stern, R, .006); b.piece(R, ...s > 0 ? [K, L] : [L, K], n, .004);
      if (k > .5) { const q = [.0016 * s, .0012, 0]; p(add(mix(K, bow, .52), q), add(R, q), add(bow, q), .006); p(add(mix(L, stern, .52), q), add(stern, q), add(R, q), .006); } // the hem, folded over
    }
    b.of(FOLDED, 0xf7f1e2, 1).piece([.001, .186, -.030], [.006, .050, -.128], [.006, .050, .062], n, .003).piece([-.001, .186, -.030], [-.006, .050, .062], [-.006, .050, -.128], n, .003);
    b.of(STICK, 0xd9d6cc).turn(v => v < .02 ? .001 : .0185, v => .028 + .015 * v, 12 * k + 3, 3, { z: .098 });
    b.of(STICK, 0xfff0d0).turn(v => .0180 * (1 - v) + 1e-4, () => .0425, 12 * k + 3, 2, { z: .098 }); flame(b, .043, .044, .0095, .098);
  },
  // a stick in the ground with the string wound round it
  peg(b) {
    b.of(STICK, 0x8a6238).tube(t => [.02 * t, -.05 + .45 * t, 0], t => t > .97 ? .010 : .014, 7, 9).tube(t => [.017 + (t - .5) * .13, .30, .002], .009, 3, 7);
    b.of(CLOTH, 0xe9e2d0).turn(v => .016 + .012 * sin(PI * v), v => .325 + .055 * v, 12, 7, { x: .018 });
  },
  // water thrown up by whoever dives in: a crown with fingers, and the column that shoots up in the middle a moment later. The shader gives them their shape
  crown(b) { b.of(WATER, 0xffffff, 0, 10).skin((u, v) => [cos(u * TAU), v, sin(u * TAU)], 54 * b.fine, 9 * b.fine); },
  jet(b) { b.of(WATER, 0xffffff, 0, 11).skin((u, v) => [cos(u * TAU) * .2, v, sin(u * TAU) * .2], 12 * b.fine, 20 * b.fine); },
  // two wheels on a rope, and a bar to hold on to under it
  trolley(b) {
    const G = 0xc9ced2, RED = 0xc8402c; for (const z of [-.062, .062]) {
      b.of(METAL, 0xc4c8cc).skin((u, v) => { const a = u * TAU, r = .034 - .008 * sin(PI * v); return [(v - .5) * .020, .030 + sin(a) * r, z + cos(a) * r]; }, 16, 4);
      b.of(METAL, 0x5a5f64).tube(t => [(t - .5) * .064, .030, z], .007, 1, 8);
    }
    // two cheeks with round corners that get narrower towards the bar, held together by bolts
    const rim = (a, k = (abs(cos(a)) ** 4 + abs(sin(a)) ** 4) ** -.25, q = sin(a) * k) => [.004 + q * (q > 0 ? .058 : .092), cos(a) * k * .088 * (q < 0 ? 1 - .62 * q * q : 1)];
    for (const s of [-1, 1]) {
      const out = s * .0205, inn = s * .0155, face = (x, w) => b.skin((u, v) => { const [y, z] = rim(w * u * TAU); return [x, .004 + (y - .004) * v, z * v]; }, 32, 1);
      b.of(METAL, RED); face(out, s); face(inn, -s); b.skin((u, v) => { const [y, z] = rim(-s * u * TAU); return [inn + (out - inn) * v, y, z]; }, 32, 1); b.of(METAL, 0x8d9297);
      for (const [y, z, r] of [[.030, -.062, .011], [.030, .062, .011], [-.036, 0, .0075], [-.070, 0, .0095]]) b.tube(t => [out + s * .005 * (1 - (1 - t) ** 3), y, z], t => t > .99 ? 0 : r, 4, 6);
    }
    b.of(METAL, G).tube(t => [(t - .5) * .070, -.070, 0], .006, 1, 8).tube(t => [0, -.070 - .062 * t, 0], .008, 1, 8).tube(t => [(t - .5) * .66, -.140, 0], .0125, 2, 10);
    for (const s of [-1, 1]) b.of(RUBBER, 0x1b1c1f).tube(t => [s * (.085 + .215 * t), -.140, 0], t => .0175 + .0014 * sin(t * 60) + (t > .97 ? .005 : 0), 24, 10);
  },
  petal(b) {
    b.of(PETAL, 0xffffff, 1).skin((u, v) => {
      const x = u * 2 - 1, w = .021 * sin(PI * (.06 + .84 * v) ** 1.25) + .001; return [x * w, .012 * x * x * sin(PI * v) + .010 * v * v, (v - .5) * .056 - (v > .96 ? .004 * (1 - abs(x)) : 0)];
    }, 4, 5, (u, v) => [u * 2 - 1, v]);
  },
  leaf(b) {
    b.of(PETAL, 0xffffff, 1).skin((u, v) => {
      const x = u * 2 - 1, w = .024 * sin(PI * min(1, .03 + v * .94)) ** .75 * (1.25 - .5 * v) + .0004; return [x * w, .010 * abs(x) * sin(PI * v) - .016 * (v - .4) ** 2, (v - .5) * .085];
    }, 4, 7, (u, v) => [u * 2 - 1, v]);
    b.of(STICK, 0x5b4021).tube(t => [0, -.003 - .004 * t, -.042 - .024 * t], .0007, 2, 3);
  },
  // a handful of straws that hang together
  tuft(b) {
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4, c = .35 + .5 * ((i * .618) % 1), L = .15 + .09 * ((i * .382) % 1), d = nrm([cos(a), c - .45, sin(a)]), o = [.03 * sin(i * 5), .018 * sin(i * 3), .03 * cos(i * 4)];
      b.of(STRAW, 0xffffff, 1).tube(t => add(add(o, d, (t - .5) * L * 1.6), [0, 1, 0], .025 * sin(PI * t)), .0024, 3, 3, (u, v) => [u + i, v]);
    }
  },
  // a seed on its parachute of hairs
  seed(b) {
    b.of(STRAW, 0xc9a070).tube(t => [0, -.030 + .009 * t, 0], t => .0011 * sin(PI * min(1, .15 + t)) + .0002, 2, 4).tube(t => [0, -.021 + .021 * t, 0], .0003, 1, 3);
    b.of(HAIR, 0xffffff); for (const h of [.42, .62]) b.skin((u, v) => { const a = u * TAU, r = .0175 * v; return [cos(a) * r, r * h * (1 - .35 * v), sin(a) * r]; }, 14, 2, (u, v) => [u + h, v]);
  },
  // an orange, a little flat at both ends, with the button where it hung
  orange(b) {
    b.of(PEEL, 0xffffff, 1).turn(v => .045 * sin(PI * v) + 1e-4, v => -.042 * cos(PI * v) * (1 - .10 * abs(cos(PI * v)) ** 8), 14, 9);
    b.of(STICK, 0x5f7430).turn(v => .0065 * (1 - v) + 1e-4, v => .0372 + .003 * v, 6, 2);
  },
  straw(b) { b.of(STRAW, 0xffffff, 1).tube(t => [.006 * sin(PI * t), .010 * sin(PI * t * 1.3), (t - .5) * .23], .0022, 4, 4, (u, v) => [u, v]); }
};
const SMALL = /petal|leaf|straw|tuft|seed|orange/;

const VS = /* glsl */`
in vec3 position; in vec4 aN,aT,aC,aM; in vec2 aU;
in vec4 iA,iQ,iP,iC; // iA: place, size. iQ: how it is turned. iP: where it was, beat of its wings. iC: colour, number, open, glow
out vec3 vP,vN,vL,vO; out vec2 vU; out vec4 vC,vA,vB; flat out vec4 vK;
vec3 spin(vec3 p,vec4 q){ return p+2.0*cross(q.xyz,cross(q.xyz,p)+q.w*p); }
void roll(inout vec3 p,float a){ float c=cos(a),s=sin(a); p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c); }
void yaw(inout vec3 p,float a){ float c=cos(a),s=sin(a); p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c); }
// a ribbon: the further back, the wider it swings, and it turns about itself
void ribbon(inout vec3 p,inout vec3 n,float t,float sd){
 float s=aU.y,A=.012+.11*min(s,2.6)*(1.0-.16*s),a=s*3.3-t*7.4+sd,b=s*6.3-t*12.1+sd*1.7,e=s*1.9-t*4.3+sd*2.3,tw=(.25+.9*min(s,1.0))*sin(s*1.45-t*3.1+sd);
 vec3 T=aT.xyz,X=normalize(cross(T,n)); p+=n*(sin(a)+.42*sin(b))*A+X*sin(e)*A*.75;
 p+=(n*sin(tw)+X*(cos(tw)-1.0))*aU.x*aM.w*.001; n=normalize(n*cos(tw)-X*sin(tw)-T*(3.3*cos(a)+2.65*cos(b))*A);
}
// the sail of a kite: ripples run to its free edge, and it breathes with the gusts
void sail(inout vec3 p,inout vec3 n,float t,float sd,float loose){
 float a=-p.y*10.5-t*17.0+p.x*2.6+sd,b=-p.y*17.0-t*26.0-p.x*5.0+sd*2.0,A=.016*loose;
 p+=n*(sin(a)+.5*sin(b))*A; n=normalize(n-aT.xyz*(-aT.y)*(10.5*cos(a)+8.5*cos(b))*A); p.z+=.010*sin(t*2.3+sd)*(1.0-min(1.0,abs(p.x)*1.4));
}
// a wing. Up it is half folded, down it is stretched; at rest (open below 0) it lies along the body
void wing(inout vec3 p,inout vec3 n,int j,float beat,float open){
 float s=j<3?1.0:-1.0,shut=max(0.0,-open); open=max(open,0.0);
 float a=mix(.10+open*(.12+.92*sin(beat)),-.86,shut),h=open*(.62*sin(beat-1.15)-.14)-.05*(1.0-shut),f=open*.62*max(0.0,sin(beat+1.0))+.80*shut;
 vec3 w=vec3(.156*s,.035,.080),q=vec3(.028*s,.035,.045);
 if(j==2||j==4){ p-=w; yaw(p,f*s); yaw(n,f*s); roll(p,h*s); roll(n,h*s); p+=w; }
 p-=q; p.x*=1.0-.45*shut; float g=(f*.35+.22*shut)*s; yaw(p,g); yaw(n,g); roll(p,a*s); roll(n,a*s); p+=q; p.y+=.014*shut;
}
// water in the air: w: how far round and how high, ph: from 0 (it begins) to 1 (it has fallen back)
vec3 crown(vec2 w,float ph,float sd){
 float a=w.x*6.2832,v=w.y,g=sqrt(ph),f=.5+.5*sin(a*9.0+sd*2.0+sin(a*4.0+sd)*1.6); f*=f*f;
 float y=5.0*ph*(1.0-ph)*(.74+.26*sin(a*2.0+sd*3.0))*v*(1.0+.65*f*v),r=mix(.22+.62*g,.30+1.05*g+.22*f*v,v); return vec3(cos(a)*r,y-.06,sin(a)*r);
}
vec3 column(vec2 w,float ph,float sd){
 float a=w.x*6.2832,v=w.y,r=(.20-.11*v)*(1.0+.35*sin(v*11.0-ph*9.0+sd))*(1.0-.9*smoothstep(.93,1.0,v))*(1.0-.4*ph)+.30*exp(-v*14.0);
 return vec3(cos(a)*r+.07*v*sin(ph*5.0+sd*2.0),9.2*ph*(1.0-ph)*v-.05,sin(a)*r+.07*v*cos(ph*4.0+sd*3.0));
}
vec3 thrown(int j,vec2 w,float ph,float sd){ return j==10?crown(w,ph,sd):column(w,ph,sd); }
void form(inout vec3 p,inout vec3 n,float t,float beat){
 int m=int(aM.x+.5),j=int(aM.z+.5); float loose=aM.y/255.0,sd=iC.y*6.2832,open=iC.z;
 if(j>9){ vec2 a=vec2(.004,0),b=vec2(0,.01); p=thrown(j,aU,open,sd); n=normalize(cross(thrown(j,aU+a,open,sd)-thrown(j,aU-a,open,sd),thrown(j,aU+b,open,sd)-thrown(j,aU-b,open,sd))+1e-6); }
 else if(j==9) ribbon(p,n,t,sd);
 else if(j>0) wing(p,n,j,beat,open);
 else if(m==1) sail(p,n,t,sd,loose);
 else if(m==2){ /* the bag fills with warm air, and then it breathes */
  float f=1.0-open,w=sin(atan(p.z,p.x)*5.0+sd)*sin(p.y*23.0+sd*3.0); p.y*=1.0-.80*f*f; p.xz*=1.0-.22*f+(.012*sin(t*1.9+position.y*5.0+sd)+.10*f*w)*loose; }
 else if(m==5){ float k=aU.y; p.xz+=vec2(sin(t*12.0+sd),cos(t*9.3+sd*2.0))*.0065*k*k; p.y+=k*k*(.012*sin(t*19.0+sd*3.0)+.008*sin(t*31.0+sd)); }
}
vec3 place(){
 vec3 p=position,n=aN.xyz,q=p,o=n; float went=aM.z>.5&&aM.z<4.5?iC.w:0.0; form(p,n,uTime,iP.w); form(q,o,uTime-uDt,iP.w-went);
 vL=position; vO=aN.xyz; vU=aU; vC=aC; vK=vec4(aM.x,iC.x,iC.y,iC.w); vN=spin(n,iQ); vP=spin(p*iA.w,iQ)+iA.xyz;
 vA=uVP*vec4(vP,1); vB=uPrevVP*vec4(mix(spin(q*iA.w,iQ)+iP.xyz,vP,uStill),1); return vP; }`;

const FS = /* glsl */`
in vec3 vP,vN,vL,vO; in vec2 vU; in vec4 vC,vA,vB; flat in vec4 vK; uniform sampler2D tNoise;
float line(float d,float w){ float f=fwidth(d); return smoothstep(w+f,w-f*.2,abs(d))*min(1.0,w/(f+1e-6)*1.6); } // thin things fade with distance instead of flickering
// the sail of a kite, cut and sewn in one of three patterns. Everything else of cloth is plain
void cloth(inout Surf s,float sd){
 vec2 q=vL.xy; float hem=0.0; bool sail=vC.a>.5&&vU.y==0.0;
 if(sail){ int k=int(sd*3.0); vec2 c=q-vec2(0,.20); float f,e;
  if(k==0){ f=c.x*c.y; e=min(abs(c.x),abs(c.y)); }
  else if(k==1){ float w=(abs(c.x)*.95+c.y+.03)/.30,g=fract(w); f=fract(w*.5)-.5; e=min(g,1.0-g)*.21; }
  else { float r=length(c),a=atan(c.y,c.x)*1.90986,g=fract(a*2.0); f=r<.17?1.0:r<.20?-1.0:fract(a)-.5; e=r<.21?abs(r-.185)-.015:min(g,1.0-g)*r*.26; }
  float w=k==0?fwidth(c.x)+fwidth(c.y):fwidth(f)+1e-5; s.alb=mix(vec3(.86,.78,.60),s.alb,k==2?step(0.0,f):smoothstep(-w,w,f*(k==0?40.0:1.0)));
  float tip=min(min(distance(q,vec2(0,.72)),distance(q,vec2(0,-.98))),distance(vec2(abs(q.x),q.y),vec2(.70,.20)));
  hem=max(max(line(e-.004,.0016)*.5,smoothstep(.015,.012,vU.x)*.55),smoothstep(.12,.112,tip)*.75); }
 vec4 t=texture(tNoise,q*.9+sd),u=texture(tNoise,q*vec2(5.0,2.1)+sd); s.N=bump(vP,s.N,(t.r*.006+u.g*.0016)*(sail?1.0:.3));
 vec2 g=abs(fract(q/.007)-.5); float fine=smoothstep(.45,.10,max(fwidth(q.x),fwidth(q.y))/.007); s.alb*=(1.0-.16*fine*smoothstep(.40,.48,max(g.x,g.y)))*(.82+.32*t.g)*(1.0-.55*hem);
 s.rough=.50; s.spec=.04; s.trans=.62*(1.0-hem*.8); }
// paper with a flame behind it: how much of its light reaches this spot, and what the paper leaves of it
void paper(inout Surf s,vec3 own,float sd,float glow,bool back){
 bool boat=int(vK.x+.5)==8; vec3 d=(boat?vec3(0,.068,.098):vec3(0,.085,0))-vL; float dd=dot(d,d),thick=0.0,E;
 if(boat) E=min(1.7,.10+.0052*(.45+.55*abs(dot(normalize(d),vO)))/(dd+.0016)); else E=.10+.62*min(1.7,.105*(.12+max(0.0,dot(normalize(d),-vO)))/(dd+.022));
 float th=atan(vL.z,vL.x),r=length(vL.xz); vec2 w=boat?vL.zy+vL.x:vec2(th*.30,vL.y); vec4 a=texture(tNoise,w*1.7+sd),b=texture(tNoise,w*9.0-sd);
 if(boat){ thick=.45*line(vU.x-.0005,.0012)+.22*smoothstep(.006,.0,vL.y-.012); s.N=bump(vP,s.N,.0011*a.r+.0004*b.r); }
 else { float g=abs(fract(th*.63662+.5)-.5)*1.5708*r; thick=.55*smoothstep(.0065,.0050,g)+.16*line(vL.y-.30,.0014)+.16*line(vL.y-.61,.0014);
  thick+=.35*smoothstep(.022,.016,vL.y)+.5*smoothstep(.05,.0,r)*step(.8,vL.y);
  float c1=abs(texture(tNoise,w*2.3+sd*3.0).r-.5),c2=abs(texture(tNoise,w*6.1-sd).g-.5); s.N=bump(vP,s.N,.011*c1+.0045*c2+.0010*thick); thick+=.30*(c1+c2)*(1.0-thick); }
 float wick=.90+.07*sin(uTime*8.3+sd*41.0)*sin(uTime*5.1+sd*17.0)+.05*sin(uTime*23.0+sd*90.0),fib=.78+.30*a.g+.16*b.g;
 vec3 fire=vec3(1.0,.70,.30)*mix(vec3(1),own/max(max(own.r,own.g),own.b),.40); fire=pow(fire,vec3(1.0+.75*(1.0-min(1.0,E*1.3))+.7*thick));
 s.emi=fire*(E*wick*glow*fib*(1.0-.60*thick)*(back?1.5:1.0)*mix(.40,boat?4.4:3.3,uLit)); s.alb=vC.rgb*vC.rgb*mix(vec3(1),sqrt(own),boat?.35:.12)*(.90+.10*b.r)*(1.0-.12*thick);
 if(boat) s.alb*=mix(.62,1.0,smoothstep(.004,.020,vL.y+.006*a.r)); s.trans=.55*(1.0-thick); s.rough=.85; s.spec=.025; }
// a feather: its outline, a few gaps, the shaft, fine barbs
void feather(inout Surf s,float sd){
 float x=vU.x,y=vU.y,w=(.52+.48*smoothstep(0.0,.30,y))*(y>.74?sqrt(max(0.0,1.0-pow((y-.74)/.26,2.0))):1.0),gap=texture(tNoise,vec2(y*1.7+sd*3.0,floor(sign(x)*.6+1.0)*.37+vL.x*3.0)).r;
 if(abs(x)>w-.45*smoothstep(.72,.80,gap)*smoothstep(.35,.8,y)) discard;
 float ba=.5+.5*sin((y*60.0-abs(x)*11.0)*3.14159); s.alb*=mix(1.0,.88+.18*ba,smoothstep(1.2,.3,fwidth(y)*60.0))*mix(1.0,.74,smoothstep(.45,1.0,abs(x)/max(w,.05))*.8);
 s.alb=mix(s.alb,vec3(.42,.34,.24),line(x,.06)*.45*(1.0-y)); s.trans=.30; s.rough=.58; s.ao=.80+.20*y; }
// the small feathers of the body, in rows
void down(inout Surf s,vec3 n0){
 vec4 t=texture(tNoise,vL.zy*7.0+vL.x*5.0),u=texture(tNoise,vL.zx*vec2(21.0,33.0)); vec2 q=vec2(vL.x*2.0+vL.y,vL.z)/vec2(.020,.013); q.x+=.5*mod(floor(q.y),2.0);
 float sc=smoothstep(.75,.35,length((fract(q)-vec2(.5,.0))*vec2(1.0,.8))),fine=smoothstep(.6,.15,fwidth(q.y)); s.N=bump(vP,s.N,(u.r*.0011+t.r*.0009)*fine);
 s.alb*=.88+.09*t.r+.05*mix(.5,sc,fine); s.rough=.72; s.trans=.16; s.ao=mix(.72,1.0,smoothstep(-.9,.3,n0.y)); }
// a flame: blue at the foot, brightest where one looks through most of it
void burn(inout Surf s,float c,float glow){
 float k=vU.y; vec3 e=mix(vec3(1.0,.34,.05),vec3(1.0,.80,.42),c*(1.0-.45*k)); e=mix(vec3(.06,.13,.45),e,smoothstep(.02,.22,k));
 s.alb=vec3(0); s.spec=0.0; s.emi=e*mix(7.0,20.0,uLit)*(.35+.65*c)*max(glow,0.0)*smoothstep(1.02,.75,k); }
// petals and leaves: veins, a paler foot, a brown spot here and there
void petal(inout Surf s,float sd){
 float x=vU.x,y=vU.y,v=line(x,.05)*.5+.30*smoothstep(.75,1.0,sin((y*9.0-abs(x)*2.6)*6.2832))*smoothstep(.12,.03,fwidth(y)); vec4 t=texture(tNoise,vec2(x*.4,y*.7)+sd*7.0);
 s.alb*=mix(1.12,.62,smoothstep(.42,.0,y)*.7)*(.80+.38*t.r); s.alb=mix(s.alb,s.alb*vec3(.72,.60,.52),v*.6+.35*smoothstep(.62,.80,t.g)); s.trans=.75; s.rough=.55; s.spec=.04; }
// thin water: it tears into holes and drops while it falls, foam makes it white
void water(inout Surf s,float sd,float ph){
 float v=vU.y,a,b,f; vec2 q=vec2(vU.x*(vC.a>.5?2.0:8.0),v*2.2); a=texture(tNoise,q*.31+sd-vec2(0,ph*.4)).r; b=texture(tNoise,q*1.3-sd).g; f=a*.6+b*.4;
 float hole=smoothstep(-.07,.07,f-mix(.12,.78,ph*ph)-.16*v*ph),foam=sat(smoothstep(.42,.72,b)*.7+v*.35+ph*.3);
 if(ign(gl_FragCoord.xy+fract(uTime*7.31)*61.0)>hole*mix(.42,.95,foam)*smoothstep(1.0,.86,ph)) discard;
 s.N=bump(vP,s.N,.05*a+.012*b); s.alb=mix(vec3(.42,.55,.58),vec3(.90,.94,.95),foam); s.trans=.8; s.rough=.10; s.spec=.03; s.sh=sunShadow(vP+uSun*.8,uSun); }
// hairs that spread from one point: as many as the eye can tell apart from here, every one at least a dot wide
void hairs(inout Surf s){
 float x=vU.x+.002*sin(vU.y*11.0+vU.x*70.0),f=fwidth(x),n=clamp(exp2(floor(log2(.28/max(f,1e-5)))),6.0,96.0),h=abs(fract(x*n+.5)-.5);
 if(h>max(.55*f*n,.045)) discard; s.trans=.9; s.rough=.7; s.spec=.03; }
void main(){
 int m=int(vK.x+.5); vec3 V=normalize(cameraPosition-vP),N=normalize(vN),n0=N; bool back=dot(N,V)<0.0; if(back) N=-N; vec3 own=unpackRGB(vK.y); float sd=vK.z,glow=vK.w,clear=0.0;
 Surf s=surf(vP,N,V); s.alb=vC.rgb*vC.rgb*mix(vec3(1),own,vC.a); s.rough=.62; s.spec=.035; s.mono=.45;
 float reach=m==2?1.1:m==4?.55:m==1?.30:m==9?.14:m==3||m==6?.06:-1.0; if(reach>0.0) s.sh=sunShadow(vP+uSun*reach,uSun); // thin things let the sun through: nothing on them stands in its own shadow
 if(m==1) cloth(s,sd);
 else if(m==2||m==8) paper(s,own,sd,glow,back);
 else if(m==3) feather(s,sd);
 else if(m==9) down(s,n0);
 else if(m==4){ /* rubber: deeper in colour where it is thick */ s.alb=pow(s.alb,vec3(1.0+.55*smoothstep(.10,.0,vL.y)+.28*smoothstep(.44,.462,vL.y)));
  s.alb*=mix(.62,1.0,pow(max(dot(N,V),0.0),.6)); s.trans=.85*vC.a; s.rough=.20; clear=1.0; }
 else if(m==5) burn(s,pow(max(dot(N,V),0.0),1.2),glow);
 else if(m==6) petal(s,sd);
 else if(m==11){ water(s,sd,glow); clear=1.0; }
 else if(m==10){ vec4 t=texture(tNoise,vL.zy*9.0+vL.x*7.0); s.metal=1.0; s.alb*=.70+.35*t.r; s.rough=.26+.30*t.g; }
 else if(m==12) hairs(s);
 else if(m==13){ /* the pores of a peel */ vec4 t=texture(tNoise,vL.xy*19.0+vL.z*23.0),u=texture(tNoise,vL.yz*5.0+sd);
  s.N=bump(vP,s.N,.0011*t.g); s.alb*=(.84+.30*u.r)*(.93+.12*t.g); s.rough=.40; s.spec=.05; }
 else if(m==7){ s.alb*=(.62+.7*hash11(sd*77.0))*(.80+.4*texture(tNoise,vec2(vU.x*.3,vU.y*1.3+sd)).r)*(1.0-.45*line(vU.y-.38,.012)); s.rough=.42; s.spec=.05; s.trans=.25; }
 else s.alb*=.80+.35*texture(tNoise,vL.xy*4.0+vL.z*3.0).r;
 vec4 c=shade(s,n0);
 if(clear>0.0){ /* its shine: the sky and the sun on the smooth skin */ float F=.04+.96*pow(1.0-max(dot(N,V),0.0),5.0); vec3 H=normalize(uSun+V);
  c.rgb+=envSample(reflect(-V,N),.06)*F*1.1+uSunCol*max(s.sh,0.0)*D_GGX(max(dot(N,H),0.0),.02)*.015*max(dot(N,uSun),0.0); }
 emit(c,N,s.rough,velOf(vA,vB),1.0); }`;

// all of them together. Every frame: put() for each thing, then flush()
export class Airy {
  constructor(P, cap = 96) {
    this.P = P; this.far = P.lean ? 14 : 34; this.k = {}; const mt = surface({ vs: VS, fs: FS, side: THREE.DoubleSide, uniforms: { tNoise: U.tNoise } });
    for (const n in SHAPE) this.k[n] = (SMALL.test(n) ? [1] : [1, .36]).map(fine => {
      const b = new Shape(fine), N = SMALL.test(n) ? 260 : cap; SHAPE[n](b);
      const g = b.geo(), B = new THREE.InstancedInterleavedBuffer(new Float32Array(N * 16), 16, 1); B.setUsage(THREE.DynamicDrawUsage);
      ['iA', 'iQ', 'iP', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(B, 4, i * 4)));
      const o = [[P.scene, mt.main], [P.shadow, mt.shadow]].slice(0, /crown|jet|seed/.test(n) ? 1 : 2).map(([s, m]) => {
        const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.visible = false; e.layers.enable(1); s.add(e); return e;
      });
      return { g, B, N, n: 0, o };
    });
  }
  // o: { x, y, z, px, py, pz: where it was a frame ago, q: its turn as four numbers, a: its own number from 0 to 1, tint }
  // s: size, open: unfolded or how wide the wings beat, glow: of a flame, or how far the wings went since the last frame
  put(k, o, s = 1, open = 1, glow = 1, beat = 0) {
    const l = this.k[k], c = this.P.camera.position, L = l[l.length > 1 && hypot(o.x - c.x, o.y - c.y, o.z - c.z) > this.far ? 1 : 0]; if (L.n >= L.N) return;
    const a = L.B.array, i = L.n++ * 16, q = o.q;
    a[i] = o.x; a[i + 1] = o.y; a[i + 2] = o.z; a[i + 3] = s; a[i + 4] = q[0]; a[i + 5] = q[1]; a[i + 6] = q[2]; a[i + 7] = q[3];
    a[i + 8] = o.px; a[i + 9] = o.py; a[i + 10] = o.pz; a[i + 11] = beat; a[i + 12] = o.tint; a[i + 13] = o.a; a[i + 14] = open; a[i + 15] = glow;
  }
  flush() {
    for (const k in this.k) for (const L of this.k[k]) {
      const on = L.n > 0; L.g.instanceCount = L.n; for (const e of L.o) e.visible = on; if (on) { L.B.clearUpdateRanges(); L.B.addUpdateRange(0, L.n * 16); L.B.needsUpdate = true; } L.n = 0;
    }
  }
}
// four numbers for a turn: yaw about the upright, then the nose down by pitch, then to the side by roll
export const turned = (q, yaw, pitch, roll) => {
  const a = cos(pitch / 2), b = sin(pitch / 2), c = cos(yaw / 2), d = sin(yaw / 2), e = cos(roll / 2), f = sin(roll / 2);
  q[0] = b * c * e + a * d * f; q[1] = a * d * e - b * c * f; q[2] = a * c * f - b * d * e; q[3] = a * c * e + b * d * f; return q;
};
