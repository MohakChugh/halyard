// Towers of limestone that stand in the sea (hanlu_cooks.js says where). One grid of points says where the stone ends: what is seen from near and far, what is solid
// and where plants find a hold all come from it. The stone has a material of its own, made from the photographs the ground of the bay has already.
import * as THREE from 'three';
import { surface } from '../../render/mats.js';
import { rng, lerp, clamp, smooth } from '../../core/util.js';
import { chance, SEA, TAU, PI, sin, cos, min, max, abs, hypot, floor, round, sqrt, nrm, cross, sub } from './hanlu_kit.js';
const COLS = 96, DIP = [.085, .05]; // points round a tower; the beds of the stone sink to one side, in all towers alike: they were one mountain once
const REACH = [62, 190, 720, 9000]; // up to where the four versions are drawn, measured from the skin of a tower

export class Rock {
  // x, z: where it stands; r: how wide at the sea, h: how high (metres above the zero of the land); lean: how far its top stands beside its foot; flat: 2 like a loaf, 5 like a table;
  // nail: how much narrower the foot is than the head; cut(u, y): half the width of a passage between this tower and the next, along the line z = 0 of the group; tall: how much of it is upright
  constructor(o) { Object.assign(this, { lean: [0, 0], flat: 2.6, seed: 1, nail: 0, cut: null, tall: .8, mx: 0, mz: 0 }, o); this.rows(); this.grid(); }
  // the heights at which its skin is measured. Every bed of the stone has five of them, so that its ledge and its lip are sharp. l: the plainest version that still has this row
  rows() {
    const { h, seed, cut, r } = this, R = rng(seed * 977 + 5), out = this.R = [[-9, 3], [-4.5, 1], [-2.7, 0], [-1.9, 2], [-1.2, 0], [-.4, 1], [.5, 0], [1.5, 2], [2.6, 0]].map(([y, l]) => ({ y, l, b: .5, k: 0 })), top = h * this.tall; let y = 3.6, k = 1;
    if (cut) for (; y < 17; y += 1.15, k++) out.push({ y, l: k % 4 === 0 ? 3 : k % 2 ? 0 : 2, b: .5, k: 0 }); /* the roof of the passage is round */
    for (k = 1; y < top - 1; k++) { const d = min(top - y, R.range(.55, 1.35) * lerp(4.6, 7.4, smooth(8, 26, r))), D = top - y - d < 2.4 ? top - y : d; for (const [f, l] of [[.03, k % 2 ? 3 : 2], [.22, 0], [.5, 1], [.78, 0], [.97, 2]]) out.push({ y: y + D * f, l, b: f, k }); y += D; }
    for (let e = 1; e <= 9; e++) out.push({ y: top, l: e === 9 || e === 5 ? 3 : e === 7 || e === 3 ? 2 : e % 2 ? 1 : 0, b: .5, k: 0, e: e / 9 * PI / 2 });
  }
  // where the skin is at the angle a in row q
  at(a, q) {
    const { x, z, r, h, seed, lean, flat, nail, cut, mx, mz } = this, ca = cos(a), sa = sin(a), t = clamp(q.y / h), up = smooth(4, 18, q.y), e = q.e ?? 0, over = Math.pow(max(0, cos(e)), 2 / flat), dome = Math.pow(sin(e), 2 / flat), S = r / 26;
    let w = r * (1 - .09 * t - .20 * t ** 3) * (1 - nail * smooth(.42, .02, t)), y = q.y - up * (ca * DIP[0] + sa * DIP[1]) * w * over + dome * h * (1 - this.tall); const X = x + ca * w, Z = z + sa * w;
    let d = 9.5 * S * (chance(X / 21 + seed, y / 38, Z / 21) - .5); // broad bays and noses
    const c = abs(2 * chance(X / 8.5, y / 46 + seed, Z / 8.5) - 1); d -= 3.3 * sqrt(S) * smooth(.24, 0, c) * smooth(-2, 6, y); // clefts that run down the wall
    d += (q.b - .5) * (.55 + 5.4 * max(0, chance(X / 15, y / 11 + seed, Z / 15) - .43)) * sqrt(S) * 1.5; // a bed juts out towards its upper edge, the next one begins farther in
    d += 1.8 * (chance(X / 3.4, y / 4.8, Z / 3.4) - .5) + .6 * (chance(X / 1.3, y / 1.7, Z / 1.3) - .5);
    d -= 2.7 * Math.exp(-(((y - SEA - .8) / 1.3) ** 2)) * (.45 + .9 * chance(X / 7, 5, Z / 7)) * min(1, S + .25) * (nail ? .3 : 1); d += 2 * smooth(-2.4, -5, y); // the sea has eaten into it
    w = max(.4 * r * over, w * over + d * over);
    if (e) y += dome * 3.2 * S * (chance(X / 5.5 + ca * over * 3, 3, Z / 5.5 + sa * over * 3) - .5) * (e < 1.5 ? 1 : .4);
    let room = 0;
    if (cut && sa * (mz - z) > 0) { // the passage: how far one gets from the axis before one steps into it
      const open = t => abs(z + sa * t - mz) - cut(x + ca * t - mx, y); for (let i = 1; i <= 24; i++) { let o = w * i / 24; if (open(o) >= 0) continue; let n = o - w / 24; for (let j = 0; j < 7; j++) { const m = (n + o) / 2; open(m) < 0 ? o = m : n = m; }
        const u = x + ca * n, v = z + sa * n; w = n - (1.6 * chance(u / 2.8, y / 2.6, v / 2.8) + .7 * chance(u, y, v) - .5) * smooth(.12, .55, abs(sa)); room = 1; break; }
    }
    const k = clamp(q.y / h) + dome * (1 - this.tall); return [x + ca * w + lean[0] * k * k, y, z + sa * w + lean[1] * k * k, w, room];
  }
  // all points, how they are turned to the light, how much of the sky they see, how green they are
  grid() {
    const { R, seed } = this, n = R.length, m = COLS, P = this.P = R.map(q => Array.from({ length: m }, (_, j) => this.at(j / m * TAU, q))); P[n - 1] = P[n - 1].map(() => { const c = P[n - 2].reduce((s, p) => s.map((v, k) => v + p[k] / m), [0, 0, 0]); return [c[0], c[1] + .3, c[2], 0, 0]; });
    const jj = j => (j + m) % m; this.N = P.map((row, i) => row.map((p, j) => { if (i === n - 1) return [0, 1, 0]; const a = sub(row[jj(j + 1)], row[jj(j - 1)]), b = sub(P[min(n - 1, i + 1)][j], P[max(0, i - 1)][j]); return nrm(cross(b, a)); }));
    // hollow or not: how much farther in this point lies than the ones around it, over two and over seven metres
    this.A = P.map((row, i) => row.map((p, j) => { let s = 0, k = 0, S = 0, K = 0; for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) { const q = P[clamp(i + u, 0, n - 1)][jj(j + v)][3]; S += q; K++; if (abs(u) < 2 && abs(v) < 2) { s += q; k++; } } return clamp(.84 + .22 * (p[3] - s / k) + .10 * (p[3] - S / K), .22, 1); }));
    // green is what lies level, and what hangs down from there
    this.V = P.map(row => row.map(() => 0)); for (let j = 0; j < m; j++) { let hang = 0; for (let i = n - 1; i >= 0; i--) { const p = P[i][j], y = this.N[i][j][1], g = smooth(.30, .62, y + .34 * (chance(p[0] / 6 + seed, p[1] / 6, p[2] / 6) - .5)) * smooth(2, 7, p[1]); hang = max(g, hang * (.80 + .16 * chance(j / 3.1, p[1] / 9, seed))); this.V[i][j] = p[4] ? 0 : max(g, hang * .62 * smooth(3, 9, p[1])); } }
  }
  // the numbers for the graphics chip: one list of corners, and for each of the four versions the triangles between some of them
  parts(shade) {
    const { P, N, A, V, R } = this, m = COLS, n = R.length, pos = new Float32Array(n * m * 3), nor = new Int8Array(n * m * 4), kin = new Uint8Array(n * m * 4);
    for (let i = 0, k = 0; i < n; i++) for (let j = 0; j < m; j++, k++) { const p = P[i][j], q = N[i][j], [sky, room] = shade(p, q); pos.set([p[0], p[1], p[2]], k * 3); nor.set([q[0] * 127, q[1] * 127, q[2] * 127, clamp(A[i][j] * sky) * 127].map(round), k * 4); kin.set([V[i][j] * 255, room * 255, 0, 255].map(round), k * 4); }
    const a = [new THREE.BufferAttribute(pos, 3), new THREE.BufferAttribute(nor, 4, true), new THREE.BufferAttribute(kin, 4, true)];
    return [0, 1, 2, 3].map(l => { const st = 1 << l, rows = R.map((q, i) => i).filter(i => R[i].l >= l), I = []; for (let r = 0; r + 1 < rows.length; r++) for (let j = 0; j < m; j += st) { const u = rows[r] * m, v = rows[r + 1] * m, c = (j + st) % m; if (rows[r + 1] < n - 1) I.push(u + j, v + j, v + c, u + j, v + c, u + c); else I.push(u + j, v + j, u + c); } const g = new THREE.BufferGeometry(); ['position', 'aN', 'aK'].forEach((s, k) => g.setAttribute(s, a[k])); g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); return g; });
  }
  // solid: a wedge from its axis to the skin for every few points round it (st) and every bed of the stone; its top is made of flat pieces that lie in the skin
  solids(k, st = 3) {
    const { P, R, lean, h } = this, m = COLS, rows = R.map((q, i) => i).filter(i => !R[i].e && (R[i].k ? R[i].b < .1 && (st < 4 || R[i].k % 2) : R[i].l > (this.cut && R[i].y > 3 ? -1 : 1))), end = R.findIndex(q => q.e) - 1; if (rows[rows.length - 1] !== end) rows.push(end);
    for (let q = 0; q + 1 < rows.length; q++) { const i = rows[q], o = rows[q + 1], mid = i + o >> 1, t = clamp(R[mid].y / h), c = [this.x + lean[0] * t * t, this.z + lean[1] * t * t]; for (let j = 0; j < m; j += st) { const a = P[mid][j], b = P[mid][(j + st) % m], y0 = (P[i][j][1] + P[i][(j + st) % m][1]) / 2, y1 = (P[o][j][1] + P[o][(j + st) % m][1]) / 2; k.solid([c, [a[0], a[2]], [b[0], b[2]]], y0, y1); } }
    const T = [end, ...R.map((q, i) => i).filter(i => R[i].e && R[i].l > 1)], s2 = 8; for (let q = 0; q + 1 < T.length; q++) for (let j = 0; j < m; j += s2) { const a = P[T[q]][j], b = P[T[q]][(j + s2) % m], c = P[T[q + 1]][(j + s2) % m], d = P[T[q + 1]][j], y = min(a[1], b[1]) - 2; k.tri(a, b, c, y); if (T[q + 1] < R.length - 1) k.tri(a, c, d, y); }
  }
  // how far its skin is from its axis at the angle a and the height y
  skin(a, y) { const { P } = this, m = COLS, e = ((a / TAU * m) % m + m) % m, j = floor(e), one = j => { for (let i = 0; i < P.length - 1; i++) { const p = P[i][j], q = P[i + 1][j]; if (y >= p[1] && y < q[1]) return lerp(p[3], q[3], (y - p[1]) / (q[1] - p[1])); } return 0; }; return lerp(one(j), one((j + 1) % m), e - j); }
  // trees where they can stand, bushes and ferns on every ledge. free(x, y, z): is this place wanted for something else
  plant(k, free) {
    const { P, N, R, seed, r } = this, D = rng(seed * 31 + 7); for (let i = 9; i < R.length - 1; i++) for (let j = 0; j < COLS; j++) {
      const p = P[i][j], y = N[i][j][1]; if (p[4] || p[1] < 4 || y < .34) continue; const q = P[i][(j + 1) % COLS], o = P[min(R.length - 1, i + 1)][j], area = hypot(q[0] - p[0], q[2] - p[2]) * hypot(...sub(o, p).slice(0, 3)), dice = D(), x = lerp(p[0], q[0], D()), z = lerp(p[2], q[2], D()); if (free?.(x, p[1], z)) continue;
      if (dice < area * (y > .6 ? .021 : .008)) k.tree(x, p[1] - .35, z, D.pick(R[i].e ? ['broad', 'broad', 'umbrella', 'oak', 'palm'] : ['broad', 'umbrella', 'broad']), (R[i].e ? D.range(.34, .72) : D.range(.24, .46)) * min(1, .62 + r / 60));
      else if (dice > 1 - area * .062) k.shrub(x, p[1] - .12, z, D.pick(['bush', 'bush', 'fern', 'fern2', 'shrub', 'heath']), D.range(.7, 1.7));
    }
  }
}

// how far it is from (x, z) in the direction (dx, dz) to the skin of any of the rocks, between the heights y0 and y1, for something that is wide metres wide to each side
export function gap(rocks, x, z, dx, dz, y0, y1, wide = .5) {
  let best = 1e3; const m = COLS;
  for (const q of rocks) {
    const a = q.x - x, b = q.z - z; if (abs(b * dx - a * dz) > q.r + 9 + wide || a * dx + b * dz < -q.r) continue;
    for (const row of q.P) {
      if (row[0][1] < y0 - 5 || row[0][1] > y1 + 5) continue; let t0 = 0, o0 = 0;
      for (let j = 0; j <= m; j++) { const p = row[j % m], u = p[0] - x, v = p[2] - z, t = u * dx + v * dz, o = v * dx - u * dz; if (j && p[1] > y0 - .8 && p[1] < y1 + .8 && min(o0, o) < wide && max(o0, o) > -wide) for (const e of [clamp(o0, -wide, wide), clamp(o, -wide, wide)]) { const h = abs(o - o0) < 1e-6 ? min(t0, t) : lerp(t0, t, clamp((e - o0) / (o - o0))); if (h > 0 && h < best) best = h; } t0 = t; o0 = o; }
    }
  }
  return best;
}

// ---- the stone
const VS = 'in vec3 position; in vec4 aN,aK; out vec3 vP,vN; out vec4 vK; out float vA; vec3 place(){ vP=position; vN=aN.xyz; vA=aN.w; vK=aK; return position; }';
const FS = /* glsl */`in vec3 vP,vN; in vec4 vK; in float vA; uniform sampler2D tNoise; uniform sampler2DArray tGC,tGN; uniform vec3 uMean[14];
// one picture laid on from three sides, m metres wide. n: how it turns the light, in the directions of the world; its w: how rough it is
void sides(float l,vec3 p,vec3 w,float m,vec3 dx,vec3 dy,out vec3 c,out vec4 n){ c=vec3(0); n=vec4(0); p/=m; dx/=m; dy/=m; vec4 t;
 if(w.x>0.0){ vec3 u=vec3(p.z,-p.y,l); vec2 a=vec2(dx.z,-dx.y),b=vec2(dy.z,-dy.y); t=textureGrad(tGN,u,a,b); c+=w.x*textureGrad(tGC,u,a,b).rgb; n+=w.x*vec4(0,t.y*2.0-1.0,t.x*2.0-1.0,t.z); }
 if(w.z>0.0){ vec3 u=vec3(p.x,-p.y,l); vec2 a=vec2(dx.x,-dx.y),b=vec2(dy.x,-dy.y); t=textureGrad(tGN,u,a,b); c+=w.z*textureGrad(tGC,u,a,b).rgb; n+=w.z*vec4(t.x*2.0-1.0,t.y*2.0-1.0,0,t.z); }
 if(w.y>0.0){ vec3 u=vec3(p.xz,l); t=textureGrad(tGN,u,dx.xz,dy.xz); c+=w.y*textureGrad(tGC,u,dx.xz,dy.xz).rgb; n+=w.y*vec4(t.x*2.0-1.0,0,1.0-t.y*2.0,t.z); } }
void main(){ vec3 V=uCam-vP,G=normalize(vN),N=G,p=vP,dx=dFdx(p),dy=dFdy(p); float d=length(V); V/=d; vec3 F=normalize(cross(dx,dy)); F*=sign(dot(F,G)); vec3 w=pow(abs(mix(G,F,smoothstep(.10,.32,1.0-dot(F,G)))),vec3(6)); w/=w.x+w.y+w.z; w*=step(.03,w); w/=w.x+w.y+w.z;
 float e=p.y+1.7,s=w.x/(w.x+w.z+1e-3); /* above the sea; which way this wall looks */
#define WALL(a,b) mix(texture(tNoise,p.xy/vec2(a,b)),texture(tNoise,p.zy/vec2(a,b)+.37),s)
 vec4 run=WALL(8.3,110.0),far=WALL(37.0,190.0),blot=WALL(23.0,31.0),fine=WALL(2.1,2.6);
 // the same cliff from close by and from afar; most of its warmth is taken out: old limestone is grey
 vec3 c,c2,al; vec4 n,n2; sides(5.0,p,w,5.4,dx,dy,c,n); sides(5.0,p+vec3(11.7,3.1,5.3),w,24.0,dx,dy,c2,n2); float M=luma(uMean[5]),q=luma(c)/M,q2=luma(c2)/M; al=mix(vec3(luma(c)),c,.40)*vec3(.98,1.0,1.03)*(.34+.66*q2)*1.12; float ro=n.w;
 // black and rust where water runs down, pale where a piece has broken off not long ago
 float under=smoothstep(.10,-.30,G.y),st=smoothstep(.50,.70,run.r*.48+run.g*.22+far.r*.30+.55*(blot.r-.5)+.35*(.82-vA)+.10*(fine.g-.5))*smoothstep(.80,.35,abs(G.y))*(.35+.65*smoothstep(.38,.60,far.g*.6+blot.a*.4)),oc=smoothstep(.50,.72,run.b*.45+blot.g*.55+.22*under+.10*vK.y),fr=smoothstep(.57,.72,blot.b)*(1.0-st);
 al*=mix(vec3(1),vec3(.27,.28,.30),st*.82); al=mix(al,al*vec3(1.50,1.02,.58),oc*.75*(1.0-.6*st)); al*=1.0+.55*fr;
 // what grows on it: moss and small leaves in every crack that holds some earth, a whole roof of leaves where it is level
 float g=smoothstep(.40,.62,vK.x+.75*(fine.r*.45+blot.a*.55-.5)+.18*(1.0-q)); vec3 lf; vec4 ln; sides(10.0,p,w,mix(13.0,46.0,smoothstep(120.0,420.0,d)),dx,dy,lf,ln); { float k=luma(lf)/max(luma(uMean[10]),.004); lf=mix(vec3(.030,.052,.014),vec3(.070,.105,.024),fine.g)*clamp(.35+.65*k,.3,2.4); } al=mix(al,lf,g*.94); ro=mix(ro,.85,g); { float mo=smoothstep(.52,.70,fine.b*.5+blot.r*.5+.25*G.y)*(1.0-g)*smoothstep(1.5,5.0,e)*.5; al=mix(al,luma(al)*vec3(.62,.80,.30),mo); }
 // the tides: black and wet at the water, a belt of oysters, black dust of lichen above them
 float wob=e+.55*(fine.g-.5)+.5*(blot.r-.5),wet=smoothstep(.62,.20,wob),oy=smoothstep(.30,.62,wob)*smoothstep(1.42,1.05,wob)*(.25+.75*smoothstep(.36,.60,fine.b*.45+blot.g*.55)),li=smoothstep(1.05,1.45,wob)*smoothstep(3.6,1.9,wob); if(wob<3.8){ vec3 a; vec4 b; sides(12.0,p,w,.95,dx,dy,a,b); float k=luma(a)/luma(uMean[12]); al=mix(al,vec3(.235,.222,.190)*clamp(k*k*1.1,.18,2.1),oy*.86); n=mix(n,b*1.5,oy); al*=mix(1.0,.30,li); al=mix(al,vec3(.028,.034,.018)*(.5+k),wet); ro=mix(mix(ro,.92,oy),.16+.2*fine.r,wet); }
 // the passage is damp, and its roof is full of glow-worms
 ro=mix(ro,.42+.3*fine.g,vK.y*.7); vec3 glow=vec3(0); if(vK.y>.25&&d<160.0){ vec2 u=(w.y>.5?p.xz:w.x>w.z?p.zy:p.xy)*2.3,i=floor(u); vec3 r=hash32(i+floor(w.x*2.0)*7.0); float o=length(fract(u)-.32-.36*r.xy),z=max(.045,d*.0042);
  glow=vec3(.010,.30,.34)*(exp(-o*o*46.0)*.16+smoothstep(z,z*.2,o)*min(1.0,.0040/(z*z)))*step(.42,r.z+.35*(blot.g-.5))*(.60+.40*sin(uTime*(.5+r.x)+r.y*40.0))*smoothstep(.25,.7,vK.y)*smoothstep(3.4,6.5,e); }
 float near=1.0-smoothstep(70.0,210.0,d); N=normalize(G+(n.xyz*near+n2.xyz*.95)*(1.0-.75*g)+ln.xyz*g*.9+vec3(fine.r-.5,fine.a-.5,fine.b-.5)*.30*near*(1.0-g));
 Surf S=surf(vP,N,V); S.alb=clamp(al,vec3(.006),vec3(.72)); S.rough=clamp(ro,.08,1.0); S.spec=mix(.030,.04,wet); S.ao=vA*mix(1.0,min(1.0,.45+.6*q),.6*near*(1.0-g)); S.room=vK.y; S.emi=glow; emit(shade(S,G),N,S.rough,vec2(0),0.0); }`;

// everything that is drawn of the towers. shade(p, n): [how much sky such a point sees, how far inside a cave it is]
export function show(P, land, rocks, shade) {
  const M = surface({ vs: VS, fs: FS, uniforms: { ...land.un } }), eye = P.camera.position;
  for (const q of rocks) {
    const mid = new THREE.Vector3(q.x + q.lean[0] * .3, q.h * .45, q.z + q.lean[1] * .3), ball = new THREE.Sphere(mid, hypot(q.h * .62, q.r + 7)), far = () => max(0, hypot(eye.x - q.x, eye.z - q.z) - q.r, eye.y - q.h);
    q.parts(shade).forEach((g, l) => {
      g.boundingSphere = ball; const a = l ? REACH[l - 1] : -1, e = REACH[l], see = { get() { const d = far(); return d >= a && d < e; }, set() {} }, o = new THREE.Mesh(g, M.main), s = new THREE.Mesh(g, M.shadow);
      Object.defineProperty(o, 'visible', see); Object.defineProperty(s, 'visible', see); P.scene.add(o); P.shadow.add(s);
    });
    q.P = q.N = q.A = q.V = null; // the points are not needed any more
  }
}
