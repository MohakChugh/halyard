// Building kit for the extra places of Valdorne. A Spot is a point in the country with a front (+z) of its own;
// what is drawn, what is solid, what shines and what stands around are all given in its axes, so they always fit together.
import * as THREE from 'three';
import * as G from '../poly.js';
import { Quick } from './valdorne_quick.js';
import { sin, cos, hypot } from '../../core/exact.js';
import { rng } from '../../core/util.js';
const TAU = Math.PI * 2;
export class Spot {
  // c: the Country. (x, y, z): the origin, yaw: where the front looks
  constructor(c, x, y, z, yaw = 0) { Object.assign(this, { c, x, y, z, yaw, s: sin(yaw), k: cos(yaw) }); }
  at(x, z) { return [this.x + x * this.k + z * this.s, this.z - x * this.s + z * this.k]; }
  pos(x, y, z) { const [X, Z] = this.at(x, z); return [X, this.y + y, Z]; }
  // the measured ground under a point, from the origin's height
  ground(x, z) { return this.c.land.h(...this.at(x, z)) - this.y; }

  // ---- solid: convex pieces from y0 to y1. soft: the search for masts, arenas and roofs does not see them
  solid(poly, y0, y1, o) { return this.c.C.prism(G.ccw(poly.map(([x, z]) => [...this.at(x, z), 1])), this.y + y0, this.y + y1, { soft: 1, ...o }); }
  box(x, z, w, d, y0, y1, turn = 0) { const s = sin(turn), k = cos(turn), a = w / 2, b = d / 2; return this.solid([[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * k + v * s, z - u * s + v * k]), y0, y1); }
  disc(x, z, r, y0, y1, n = 10) { return this.solid(Array.from({ length: n }, (_, i) => [x + cos((i + .5) / n * TAU) * r, z + sin((i + .5) / n * TAU) * r]), y0, y1); }
  // part of a round wall from angle a0 to a1 (0 is +x, a quarter turn is +z), n flat pieces
  curve(x, z, r0, r1, a0, a1, y0, y1, n = 12) { for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; this.solid([[r0, p], [r1, p], [r1, q], [r0, q]].map(([r, a]) => [x + cos(a) * r, z + sin(a) * r]), y0, y1); } }
  // a slope to walk on: w wide, from (x0, z0) at height y0 to (x1, z1) at y1, standing on foot
  ramp(x0, z0, y0, x1, z1, y1, w, foot = -1) { const dx = x1 - x0, dz = z1 - z0, l = hypot(dx, dz), nx = dz / l * w / 2, nz = -dx / l * w / 2, p = this.solid([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], foot, Math.max(y0, y1)), [ax, az] = this.at(x0, z0), ex = -(dx * this.k + dz * this.s) / l, ez = -(-dx * this.s + dz * this.k) / l; p.slope = { y: this.y + y0, k: (y1 - y0) / l, E: [[ex, ez, ex * ax + ez * az]] }; return p; }

  // a piece whose top is a leaning plane: height y at (x, z), rising by gx and gz per metre
  lean(poly, y0, x, z, y, gx, gz) {
    const g = hypot(gx, gz), top = Math.max(...poly.map(([u, v]) => y + (u - x) * gx + (v - z) * gz)), p = this.solid(poly, y0, top), [X, Z] = this.at(x, z), ex = -(gx * this.k + gz * this.s) / g, ez = -(-gx * this.s + gz * this.k) / g; p.slope = { y: this.y + y, k: g, E: [[ex, ez, ex * X + ez * Z]] }; return p;
  }
  // the ground around here as a table, for shapes that ask for it a hundred thousand times
  table(x0, z0, x1, z1, step) {
    const n = Math.ceil((x1 - x0) / step) + 1, m = Math.ceil((z1 - z0) / step) + 1, h = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) h[j * n + i] = this.ground(x0 + i * step, z0 + j * step);
    return (x, z) => { let u = (x - x0) / step, v = (z - z0) / step; u = u < 0 ? 0 : u > n - 1.001 ? n - 1.001 : u; v = v < 0 ? 0 : v > m - 1.001 ? m - 1.001 : v; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + n] * (1 - a) + h[k + n + 1] * a) * b; };
  }

  // a saddle roof to stand on, over a room: eaves at y0, the ridge rise higher, along x or z of its own turned axes
  roof(x, z, w, d, y0, rise, over = .5, along = 'x', turn = 0) { const lx = along === 'x', W = w + 2 * over, L = d + 2 * over, p = this.box(x, z, W, L, y0 - (lx ? 0 : 0), y0 + rise + .1, turn), q = (lx ? d : w) / 2, k = rise / q, e = (lx ? L : W) / 2, a = this.yaw + turn, n = lx ? [sin(a), cos(a)] : [cos(a), -sin(a)], [X, Z] = this.at(x, z); p.slope = { y: this.y + y0 - over * k + .1, k, E: [1, -1].map(s => [n[0] * s, n[1] * s, (n[0] * X + n[1] * Z) * s + e]) }; return p; }
  // the walls of a hut one can walk into, as cabin() of the shapes draws them: door [x, w, h] in the front
  room(x, z, w, d, h, rise, door, { turn = 0, y = 0, foot = 1, over = .5, along = 'x', t = .24 } = {}) { const s = sin(turn), k = cos(turn), put = (u, v, a, b, y0, y1) => this.box(x + u * k + v * s, z - u * s + v * k, a, b, y0, y1, turn), X = w / 2, Z = d / 2, [dx, dw, dh] = door, l = dx - dw / 2 + X, r = X - dx - dw / 2; put(0, 0, w, d, y - foot, y); put(-X + t / 2, 0, t, d, y, y + h); put(X - t / 2, 0, t, d, y, y + h); put(0, -Z + t / 2, w, t, y, y + h); if (l > .05) put(-X + l / 2, Z - t / 2, l, t, y, y + h); if (r > .05) put(X - r / 2, Z - t / 2, r, t, y, y + h); put(dx, Z - t / 2, dw, t, y + dh - .1, y + h); this.roof(x, z, w, d, y + h, rise, over, along, turn); }

  // ---- drawn. near(b): in full, up to split metres away; far(b): what is left of it from there on; o.mid(b), o.wide: one more step in between; o.gone: small things, further away than split there is nothing. r: how far it reaches, v: the number behind windows and boards
  draw(near, far, r, o = {}) { const p = { spot: this, near, far, r, split: 320, v: .3, ...o }; this.c.more.pieces.push(p); return p; }
  // a small thing of the common store
  put(name, x, y, z, turn = 0, o = {}) { const [X, Z] = this.at(x, z); this.c.prop(name, X, this.y + y, Z, this.yaw + turn, { v: .5, ...o }); }
  // the same, standing on the measured ground
  set(name, x, z, turn = 0, o = {}) { this.put(name, x, this.ground(x, z) + (o.up ?? 0), z, turn, o); }
  // light that falls on everything around: b how bright, reach in metres
  lamp(x, y, z, b = 1, reach) { const [X, Z] = this.at(x, z); this.c.more.lamps.push([X, this.y + y, Z, b, ...(reach ? [reach] : [])]); }
  // somebody who stands or sits here
  body(x, y, z, turn = 0, clip = 'idle', m = 'stand') { const [X, Z] = this.at(x, z); this.c.spots.push([X, this.y + y, Z, this.yaw + turn, clip, m]); }
  tree(x, z, kind, s = 1) { const [X, Z] = this.at(x, z); this.c.more.trees.push([X, this.c.land.h(X, Z) - .1, Z, kind, s]); }
  bush(x, z, kind = 'bush', s = 1) { const [X, Z] = this.at(x, z); this.c.more.shrubs.push([X, this.c.land.h(X, Z) - .05, Z, kind, s]); }
  // letters or a picture from valdorne_signs.js: the middle, which way it looks, how wide it is. o: tilt (it leans back), glow (light of its own at night), room (share of the sky's light that does not get here), far (from where on it is not seen)
  sign(key, x, y, z, turn, w, o) { const [X, Z] = this.at(x, z); this.c.more.signs.push({ key, x: X, y: this.y + y, z: Z, yaw: this.yaw + turn, w, ...o }); }
  // nothing else is built within r metres of here, and nothing grows within plant metres
  free(x, z, r, plant = r) { this.c.take(...this.at(x, z), r, plant); }
  // a way people have walked (lands/paths.js), w metres wide; k: 0 trodden earth, 1 gravel, 2 sand, 3 two ruts. A single point: a round place. Trees stay off
  path(pts, w, k = 0) {
    const { c } = this, l = pts.map(p => this.at(...p)); (c.paths ??= []).push({ p: l, w, k });
    l.forEach((p, i) => { const q = l[i + 1] ?? p, n = Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / 5) || 1; for (let j = 0; j < n; j++) c.plots.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, w / 2 + 2.4, 1]); });
  }
}
// a drawing in several steps that share one row of random numbers: [f(b, R), ...]
export const steps = (seed, l) => { let R; return l.map((f, i) => b => { if (!i) R = rng(seed); f(b, R); }); };
// Hangs a structure into the picture. What is seen from far away is made at once, all the rest step by step when somebody comes closer (View).
// Its levels from fine to coarse: { fn: the steps, near and far: from where to where it is seen, shade: it throws a shadow, o and s: the two meshes once they are there }
export function hang(props, p) {
  const lod = props.P.lean ? .7 : 1, a = p.split * lod, w = (p.wide ?? p.split * 3.5) * lod, l = p.l = [], add = (fn, near, far, shade) => l.push({ fn: [fn].flat(), near, far, shade, i: 0 });
  add(p.near, 0, p.mid || p.far || p.gone ? a : 9e3, 1); if (p.mid) add(p.mid, a * .94, p.far || p.gone ? w : 9e3); if (p.far) { add(p.far, (p.mid ? w : a) * .94, 9e3); step(props, p, l[l.length - 1], 1e9); }
}
// draws on at one level for about ms milliseconds; true when it is finished and hangs in the picture
function step(props, p, q, ms) {
  q.b ??= new Quick(p.far && q.fn === p.far ? 2048 : 16384); const t = performance.now(); do q.fn[q.i++](q.b); while (q.i < q.fn.length && performance.now() - t < ms);
  if (q.i < q.fn.length) return false;
  if (p.skin) { Object.assign(q, p.skin(props, q.b.data(), p, q)); q.b = null; q.i = 0; q.o.visible = false; if (q.s) q.s.visible = false; return true; }
  const { x, y, z, yaw } = p.spot, b = q.b, o = props.fixed(e => { e.data = () => b.data(); }, x, y, z, p.r), S = props.P.shadow, s = o.twin, i = o.geometry.attributes.iA.data; q.b = null; q.i = 0;
  i.array[3] = yaw; i.array[8] = p.v; i.needsUpdate = true; o.material = props.mat(q.near, q.far, false, '', o.geometry.attributes.aE).main; o.geometry.boundingSphere = s.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y + p.r * .5, z), p.r * 1.1);
  if (!q.shade) { S.remove(s); s.material.dispose(); } o.visible = s.visible = false; q.o = o; q.s = q.shade ? s : null; return true;
}
// For a structure with a material of its own: draw(..., { skin: coat(make) }), where make(P) gives what surface() of mats.js gives.
// In its shaders: position, aN, aC (the four numbers of the pen) in the axes of the spot; uAt, uTurn: where that is; uFar: from where to where it is seen; uv: also aU, the two numbers every corner carries
export const coat = (make, uv) => (props, d, p, q) => {
  const g = new THREE.BufferGeometry(), at = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm)), { x, y, z, s, k } = p.spot, m = make(props.P);
  at('position', d.P, 3); at('aN', d.N, 4, true); at('aC', d.C, 4, true); if (uv) at('aU', d.U, 2); g.setIndex(new THREE.BufferAttribute(d.I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y + p.r * .3, z), p.r * 1.3);
  Object.assign(m.main.uniforms, { uAt: { value: new THREE.Vector3(x, y, z) }, uTurn: { value: new THREE.Vector2(k, s) }, uFar: { value: new THREE.Vector2(q.near, q.far) } });
  const hang = (mat, scene) => { const o = new THREE.Mesh(g, mat); scene.add(o); return o; }; return { o: hang(m.main, props.P.scene), s: q.shade ? hang(m.shadow, props.P.shadow) : null };
};
// the first lines of such a material
export const COAT = `in vec3 position; in vec4 aN,aC; uniform vec3 uAt; uniform vec2 uTurn; out vec3 vP,vN,vL,vM; out vec4 vC; vec3 turn(vec3 v){ return vec3(v.x*uTurn.x+v.z*uTurn.y,v.y,-v.x*uTurn.y+v.z*uTurn.x); }
vec3 place(){ vL=position; vM=aN.xyz; vC=aC; vN=turn(aN.xyz); vP=turn(position)+uAt; return vP; }`;

// Shows of every structure what belongs to the distance of the camera, and makes what is missing: the one that is needed first comes first
export class View {
  constructor(list, props) { this.l = list.filter(p => p.l); this.props = props; this.n = 0; this.at = null; }
  update(cam) {
    const c = cam.position, lean = this.props.P.lean, far = this.at && hypot(c.x - this.at.x, c.y - this.at.y, c.z - this.at.z) > 150; this.at = { x: c.x, y: c.y, z: c.z }; if (far) return this.now();
    let next = null, best = lean ? 3 : 1e9; for (const p of this.l) { this.show(p, c); for (const q of p.l) { if (q.o) { if (lean && p.d > q.far * 5 && q.fn !== p.far && q.near < p.l[p.l.length - 1].near) this.drop(q); continue; } const k = p.d / q.far; if (k < best) { best = k; next = [p, q]; } } }
    if (next && (best < 3 || ++this.n % 12 === 0)) step(this.props, ...next, best < 1.1 ? 9 : 2);
  }
  show(p, c) {
    const { x, y, z } = p.spot, d = p.d = hypot(c.x - x, c.y - y, c.z - z); let bare = true; // nothing finer is there yet
    for (const q of p.l) { if (!q.o) continue; q.o.visible = d < q.far && (bare || d >= q.near * .93); q.o.material.uniforms.uFar.value.x = bare ? 0 : q.near; if (q.s) q.s.visible = d < q.far + 60; bare = false; }
  }
  // somebody was set down here from far away: make at once what they see
  now() { const c = this.at; for (const p of this.l) { this.show(p, c); for (const q of p.l) if (!q.o && p.d < q.far * 1.3) step(this.props, p, q, 1e9); this.show(p, c); } }
  drop(q) { for (const o of [q.o, q.s]) if (o) { o.parent?.remove(o); o.geometry.dispose(); o.material.dispose(); } q.o = q.s = null; }
}
