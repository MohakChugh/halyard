// Building kit for the extra places of Valdorne. A Spot is a point in the country with a front (+z) of its own;
// what is drawn, what is solid, what shines and what stands around are all given in its axes, so they always fit together.
import * as THREE from 'three';
import * as G from '../poly.js';
import { sin, cos, hypot } from '../../core/exact.js';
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
  // nothing grows here and nothing else is built here
  free(x, z, r) { this.c.take(...this.at(x, z), r); }
}
// hangs a structure into the picture: one mesh for close by with its shadow, one for far away, and if there is a p.mid one for in between (up to p.wide)
export function hang(props, p) {
  const { x, y, z, yaw } = p.spot, lod = props.P.lean ? .7 : 1, a = p.split * lod, w = (p.wide ?? p.split * 3.5) * lod, put = (fn, near, far) => {
    const o = props.fixed(fn, x, y, z, p.r), s = props.P.shadow.children[props.P.shadow.children.length - 1], i = o.geometry.attributes.iA.data;
    i.array[3] = yaw; i.array[8] = p.v; i.needsUpdate = true; o.material = props.mat(near, far, false, '').main; o.geometry.boundingSphere = s.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y + p.r * .5, z), p.r * 1.1); return [o, s];
  };
  p.l = []; const add = (fn, near, far, shade) => { const [o, s] = put(fn, near, far); if (!shade) { s.visible = false; props.P.shadow.remove(s); s.material.dispose(); } p.l.push({ o, s: shade ? s : null, near: near * .93, far }); };
  add(p.near, 0, p.mid || p.far || p.gone ? a : 9e3, 1); if (p.mid) add(p.mid, a * .94, p.far ? w : 9e3); if (p.far) add(p.far, (p.mid ? w : a) * .94, 9e3);
}
// shows of every structure what belongs to the distance of the camera
export class View {
  constructor(list) { this.l = list; }
  update(cam) { const c = cam.position; for (const p of this.l) { if (!p.l) continue; const { x, y, z } = p.spot, d = hypot(c.x - x, c.y - y, c.z - z); for (const q of p.l) { q.o.visible = d >= q.near && d < q.far; if (q.s) q.s.visible = d < q.far + 60; } } }
}
