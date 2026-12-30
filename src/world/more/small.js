// The world once more, smaller. After the main picture everything that stands in this city is drawn a second time, into the same picture, through a camera of its own: what really stands at p is seen at o + k p.
// Nothing is modelled twice and no shader is compiled twice. Houses, lamps, ferries, the weather and the windows that light up at dusk come along by themselves, and so does whatever somebody builds next year.
// All positions a shader sees are those of the large city, so its light, its shadows and its reflections are right as they are; only the eye is that of a giant.
// And as the island this stands on is part of the world, there is a small one in the small city, with a smaller city on it. The other way round it works as well: up there somebody very large stands and looks the same way as you.
import * as THREE from 'three';
import { U } from '../../render/glsl.js';
import { isleLook } from '../seaside.js';
import { Day } from './small_day.js';
const { Matrix4: M4, Vector3: V3, Vector4: V4 } = THREE, { hypot, max, min, sqrt } = Math;
const scene = () => { const s = new THREE.Scene(); s.matrixWorldAutoUpdate = false; return s; };

export class Small {
  // o: where the large city's 0, 0, 0 lies; k: metres of ours for one of its; pond: the water it stands in, [x0, z0, x1, z1, radius of the corners] in our measure as seen from o
  constructor(G, { o, k, pond }) {
    this.G = G; this.P = G.P; this.k = k; this.pond = pond; const lean = G.P.lean, [x0, z0, x1, z1] = pond;
    this.cam = new THREE.Camera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.fr = new THREE.Frustum(); this.t = new M4(); this.b = new THREE.Sphere(); this.v = new V3();
    // all: the small city with everything in it, own: what only the small one has; few: what one still sees of it when it is as large as a table; me: the hero, folk: whoever stands beside them
    this.n = -1; this.all = scene(); this.own = scene(); this.few = scene(); this.me = scene();
    const m = new M4().makeScale(k, k, k).setPosition(new V3(...o)), mm = m.clone().multiply(m), up = m.clone().invert(), step = (m, k, list, o = {}) => ({ m, k, i: m.clone().invert(), list, e: new V3(), ...o });
    this.city = step(m, k, this.all, { live: true }); this.second = step(mm, k * k, this.few, { close: 6 }); this.third = step(mm.clone().multiply(m), k ** 3, this.few, { close: 6 * k }); /* closer than that every house is drawn as it is */ this.giant = step(up, 1 / k, this.me); this.top = up.elements[13]; this.big = 0; // 0: under water, 1: there
    this.ball = new THREE.Sphere(new V3(o[0] + (x0 + x1) / 2, o[1], o[2] + (z0 + z1) / 2), hypot(x1 - x0, z1 - z0) / 2 + 6);
    this.balls = [m, mm].map((m, i) => new THREE.Sphere(this.ball.center.clone().applyMatrix4(m), this.ball.radius * k ** (i + 1)));
    // lists of props for the giant's eye. Whatever they would add to the shadows, the dark spots or the headlights of the real world goes nowhere
    const P = Object.assign(Object.create(G.P), { scene: this.own, shadow: scene(), fx: scene(), contact: { put() { } }, cars: [] });
    this.props = G.props.again(lean ? 700 : 2600); this.props.P = P; this.props.extra = [];
    this.keep = { cam: new V3(), hero: new V3(), vp: new M4(), pvp: new M4(), view: new M4(), sh: [0, 1, 2].map(() => new M4()), r: [0, 1, 2].map(() => new V4()), nz: 0, n: 0, f: new V4() };
    this.water = this.sea(); this.wood = this.trees(); this.own.add(this.water, this.wood); for (const T of this.props.types) for (const L of T.L) this.own.add(L.mesh);
    this.table = this.walls(lean ? 30 : 12); this.day = new Day(G.P); G.P.again = (r, c) => this.draw(r, c); this.gather();
    // what of the houses is drawn as it is: those nearer than `reach` to the giant's eye, and all for the real eye, until that is far out at sea
    this.reach = lean ? 500 : 1400; this.cam.layers.enable(2); this.last = new V3(1e9, 0, 0); this.seen = new V3(1e9, 0, 0); this.base = null; this.box = new THREE.Box3(); for (const o of this.blocks) this.box.union(o.geometry.boundingBox);
    this.line = this.table.map(o => { const q = new THREE.Mesh(o.geometry, o.material); q.frustumCulled = q.visible = q.matrixAutoUpdate = false; q.onBeforeRender = o.onBeforeRender; q.userData.one = 1; /* only for the real eye, and it goes with the city */ G.P.scene.add(q); return q; });
  }

  // the sea ends at the rim of the pond: strips of the same water, as wide as the rounded corners allow
  sea() {
    const { k, pond: [x0, z0, x1, z1, r] } = this, p = [], ix = [], N = 12, L = [], y = -1.7;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2; L.push([z0 + r - r * Math.cos(a), r - r * Math.sin(a)]); }
    for (let i = 1; i < 14; i++) L.push([z0 + r + (z1 - z0 - 2 * r) * i / 14, 0]);
    for (let i = N; i >= 0; i--) { const a = i / N * Math.PI / 2; L.push([z1 - r + r * Math.cos(a), r - r * Math.sin(a)]); }
    const n = 16; L.forEach(([z, d], j) => { for (let i = 0; i <= n; i++) { p.push((x0 + d + (x1 - x0 - 2 * d) * i / n) / k, y, z / k); if (i && j) { const q = j * (n + 1) + i; ix.push(q - n - 2, q - 1, q, q - n - 2, q, q - n - 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix);
    const o = new THREE.Mesh(g, this.G.ground.top.material); o.frustumCulled = false; o.renderOrder = 6; return o;
  }
  // every tree of the city as a picture of itself: one list, packed as in Flora.grow()
  trees() {
    const f = this.G.flora, A = [...f.set.values()].flat(), m = A.length, F = new Float32Array(m * 4), B = new Uint8Array(m * 8), g = new THREE.InstancedBufferGeometry();
    A.forEach((t, k) => { const q = v => min(255, sqrt(v * t.u / 4) * 255 + .5); F.set([t.x, t.y, t.z, t.w], k * 4); B.set([q(t.c[0]), q(t.c[1]), q(t.c[2]), t.c[3] * 255, t.i, t.s * 63.75 + .5, t.lone ? 0 : 235, k * 37 & 255], k * 8); });
    g.setAttribute('position', f.quad); g.setIndex(f.qi); g.setAttribute('iA', new THREE.InstancedBufferAttribute(F, 4)); const b = new THREE.InstancedInterleavedBuffer(B, 8, 1);
    g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 0, true)); g.setAttribute('iC', new THREE.InterleavedBufferAttribute(b, 4, 4, true)); g.instanceCount = m; g.boundingSphere = new THREE.Sphere(new V3(), 9000);
    const o = new THREE.Mesh(g, f.im.main); o.frustumCulled = false; o.renderOrder = 4; return o;
  }
  // the list for the giant's eye: base (gather), and the houses it is near to. Made anew when it has gone a few steps
  pick(e, base) {
    if (base === this.base && this.last.distanceTo(e) < 30) return; this.base = base; this.last.copy(e); const C = this.all.children; C.length = 0; for (const o of base) C.push(o);
    for (const o of this.blocks) if (o.geometry.boundingBox.distanceToPoint(e) < this.reach) C.push(o);
  }
  // From the islands far out 1700 houses are seven hundred lists of walls, and most of them smaller than a finger nail: there the real eye, too, gets the large walls of all of them in three lists, and only the nearest houses as they are.
  // (Both lie at exactly the same depth, so where one is drawn on top of the other nothing shows. Layer 2: only the giant's eye sees it)
  skyline(c) {
    if (this.seen.distanceTo(c) < 40) return; this.seen.copy(c); const out = this.box.distanceToPoint(c) > 700; for (const o of this.line) o.visible = out;
    for (const o of this.blocks) o.layers.mask = out && o.geometry.boundingBox.distanceToPoint(c) > this.reach ? 4 : 1;
  }
  // all walls and roofs larger than `least` square metres, and smaller ones high up, in one piece: that is what is left of 1700 houses when a tower is as high as a cup. Taken from the blocks before the graphics chip has them for itself
  walls(least) {
    const geo = new Map(), at = ['position', 'aN', 'aK', 'aC'], kinds = []; for (const o of this.P.scene.children) if (o.geometry?.userData.cut && o.material.defines?.PART !== undefined) { geo.set(o.geometry, 1); kinds[+o.material.defines.PART] = o.material; }
    const sum = [0, 0, 0], jobs = []; let n = 0;
    for (const g of geo.keys()) {
      const I = g.index.array, X = g.attributes.position.array, map = new Int32Array(X.length / 3).fill(-1), used = [], tri = [[], [], []];
      for (const cut of g.userData.cut) for (let q = 0; q < 3; q++) for (let i = cut[q], e = cut[q + 1]; i < e; i += 3) {
        const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], u = X[c] - X[a], v = X[c + 1] - X[a + 1], w = X[c + 2] - X[a + 2], nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u;
        const top = max(X[a + 1], X[b + 1], X[c + 1]) / 50, m = 2 * least / (1 + top * top); if (nx * nx + ny * ny + nz * nz < m * m) continue; /* what is high up stands before the sky: a spire keeps its needle */ for (let j = 0; j < 3; j++) { const p = I[i + j]; if (map[p] < 0) { map[p] = n++; used.push(p); } tri[q].push(map[p]); }
      }
      tri.forEach((t, q) => { sum[q] += t.length; }); jobs.push([g, used, tri]);
    }
    const g = new THREE.BufferGeometry(), [first] = geo.keys(), O = at.map(k => { const { array: A, normalized } = first.attributes[k], s = k === 'position' ? 3 : 4; return [k, new A.constructor(n * s), s, normalized]; }), ix = new Uint32Array(sum[0] + sum[1] + sum[2]), from = [0, sum[0], sum[0] + sum[1]], put = from.slice(); let d = 0;
    for (const [q, used, tri] of jobs) { for (const [k, A, s] of O) { const F = q.attributes[k].array; used.forEach((p, i) => { for (let j = 0; j < s; j++) A[(d + i) * s + j] = F[p * s + j]; }); } d += used.length; tri.forEach((t, i) => { ix.set(t, put[i]); put[i] += t.length; }); }
    for (const [k, A, s, z] of O) g.setAttribute(k, new THREE.BufferAttribute(A, s, z)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new V3(), 9000);
    return kinds.map((m, q) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.onBeforeRender = () => g.setDrawRange(from[q], sum[q]); return o; });
  }

  // what of the scene comes along: all but what is only there for the real eye (grass, the far country, trees close by), the cars and trains (they get lists of their own) and people
  gather() {
    const { G, P } = this, S = P.scene.children; if (S.length === this.n) return; this.n = S.length; const not = new Set([G.ground.top]);
    for (const T of G.props.types) for (const L of T.L) not.add(L.mesh); for (const D of [G.rails.dyn, G.traffic.dyn]) for (const k in D) for (const o of D[k].meshes) not.add(o);
    const L = S.filter(o => !o.userData.stay && !o.userData.one && o.layers.mask !== 2 /* below the ground */ && !not.has(o)), here = o => o.parent === P.scene;
    this.blocks = L.filter(o => o.geometry.userData.cut); const rest = L.filter(o => !o.geometry.userData.cut);
    this.near = [...L, this.water, this.wood]; this.far = [...rest, this.water, this.wood, ...this.table]; this.alone = [...rest, ...this.table, ...this.own.children]; this.base = null;
    // the largest: the hero, and the board, the hoop and the rim they lie on (meridian_little.js, here)
    const body = (G.view?.m?.meshes ?? []).filter(here); this.bed = (G.city.plots ?? []).filter(s => s.id === 'lhere' || s.id === 'lgiant').flatMap(s => [s.F, s.B]).filter(Boolean); this.me.children = [...body, ...this.bed];
    this.with = [...this.alone, ...body, ...G.crowd.sets.flatMap(s => s.all.map(l => l.o)).filter(here)];
  }
  // the largest one comes up out of the sea, and goes back down
  rise() { const g = this.giant, y = this.top - (1 - this.big) ** 2 * 56, e = g.m.elements; if (y !== e[13]) { e[13] = y; g.i.copy(g.m).invert(); } }
  // the giant's eye: the camera c in the measure of one of the steps
  see(c, { m, i, e } = this.city) {
    const q = this.cam; e.copy(c.position).applyMatrix4(i); q.projectionMatrix.copy(c.projectionMatrix); q.projectionMatrixInverse.copy(c.projectionMatrixInverse); q.matrixWorldInverse.multiplyMatrices(c.matrixWorldInverse, m); q.matrixWorld.copy(q.matrixWorldInverse).invert(); q.position.copy(e); return q;
  }

  // called by the pipeline right after the main picture
  draw(r, c) {
    const { G, keep: K, ball, balls: [b2, b3], fr } = this, C = c.position, H = U.uHero.value; fr.setFromProjectionMatrix(this.t.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    const L = []; if (this.off) return; this.gather(); this.skyline(C); if (fr.intersectsSphere(ball)) { L.push(this.city); if (C.distanceTo(b2.center) < 150 && fr.intersectsSphere(b2)) L.push(this.second); if (C.distanceTo(b3.center) < 7 && fr.intersectsSphere(b3)) L.push(this.third); } if (this.big > .01) { this.rise(); L.push(this.giant); } if (!L.length) return;
    const { value: vp } = U.uVP, { value: pvp } = U.uPrevVP, { value: view } = U.uView, { value: cam } = U.uCam, sh = U.uShM.value, sr = U.uShR.value, wood = G.flora.im.main.uniforms.uF.value;
    K.cam.copy(cam); K.hero.copy(H); K.vp.copy(vp); K.pvp.copy(pvp); K.view.copy(view); sh.forEach((q, i) => { K.sh[i].copy(q); K.r[i].copy(sr[i]); }); K.nz = U.uNite.value.z; K.n = U.uLampN.value; K.f.copy(wood);
    U.uNite.value.z = 0; U.uLampN.value = 0; wood.set(-2, -1, 1e7, 2e7); const plots = G.city.plots ?? [], was = plots.map(s => [s.F, s.B, s.G].map(o => o?.visible));
    // the hero is there, too, small: on the small island, wherever they are on the large one. Also for their own eye behind a telescope
    const base = C.distanceTo(this.v.copy(K.hero).applyMatrix4(this.city.m)) * c.fov < 1800 ? this.with : this.alone, self = G.doings?.cur?.o.k === 'look' && base === this.with; if (self) G.view.m.setVisible(true); if (this.day.on) this.day.swap(true);
    for (const s of L) {
      const q = this.see(c, s), { m, k, i: back, e, close } = s, own = s === this.giant; if (close) this.few.children = C.distanceTo((s === this.second ? b2 : b3).center) < close ? this.near : this.far; if (own && this.day.on) this.day.swap(false);
      U.uMini.value = 1 / k; cam.copy(e); H.copy(K.hero); if (!own) H.applyMatrix4(back); vp.multiplyMatrices(K.vp, m); pvp.multiplyMatrices(K.pvp, m); view.multiplyMatrices(K.view, m); sh.forEach((x, j) => { x.multiplyMatrices(K.sh[j], m); sr[j].copy(K.r[j]); sr[j].x /= k; sr[j].w /= k; });
      if (s.live) { this.props.update(q); this.pick(e, base); } if (!own) { isleLook(G.ground, e, this.P.lod); for (const s of plots) { const d = hypot(s.x - e.x, s.y - e.y, s.z - e.z); if (s.F) s.F.visible = d < s.near; if (s.B) s.B.visible = d < s.mid; if (s.G) s.G.visible = d > s.mid * .85; } }
      if (own) for (const o of this.bed) o.visible = true; r.render(s.list, q); if (own && this.day.on) this.day.swap(true);
    }
    if (self) G.view.m.setVisible(false); if (this.day.on) this.day.swap(false); plots.forEach((s, i) => [s.F, s.B, s.G].forEach((o, j) => { if (o) o.visible = was[i][j]; })); isleLook(G.ground, C, this.P.lod);
    U.uMini.value = 0; cam.copy(K.cam); H.copy(K.hero); vp.copy(K.vp); pvp.copy(K.pvp); view.copy(K.view); sh.forEach((q, i) => { q.copy(K.sh[i]); sr[i].copy(K.r[i]); }); U.uNite.value.z = K.nz; U.uLampN.value = K.n; wood.copy(K.f);
  }
}
