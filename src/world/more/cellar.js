// The light of rooms below the ground. The city lends its light to all shaders as numbers and small pictures they share (render/glsl.js: U). While the camera is down there these are exchanged for others,
// and only what lies on layer 1 is drawn: the rooms, the hero, sparks and smoke. The way down and up always leads through the dark of G.warp, so nobody sees the change. The pipeline asks: P.below.
import * as THREE from 'three';
import { U } from '../../render/glsl.js';
import { mat, blit } from '../../render/pass.js';
import { Lamps } from '../../render/lamps.js';
import { CELLARS } from '../isles.js';
const { min, abs, sqrt, round } = Math, V3 = (...a) => new THREE.Vector3(...a), val = value => ({ value }), half = THREE.DataUtils.toHalfFloat, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const BELOW = 2, N = 128; // layer 1 as a mask; points each way in the plan of the light

// what a mirror down there shows, seen from where the camera is: a hall of white tiles with rows of globes (uK 1), or a dark passage with a lamp here and there (uK 0). One face of a cube at a time
const HALL = /* glsl */`uniform vec3 uLo,uHi,uEye,uTone; uniform float uK; uniform int uF; out vec4 o;
float globe(vec2 p,float y,float r){ p.x=(fract(p.x/6.5)-.5)*6.5; float d=length(p-vec2(0,y)); return smoothstep(r,r*.6,d)+.03*exp(-d*d*1.3); }
void main(){ vec2 s=vUv*2.0-1.0; vec3 d=normalize(uF==0?vec3(1,-s.y,-s.x):uF==1?vec3(-1,-s.y,s.x):uF==2?vec3(s.x,1,s.y):uF==3?vec3(s.x,-1,-s.y):uF==4?vec3(s.x,-s.y,1):vec3(-s.x,-s.y,-1)); d+=vec3(1e-4);
 vec3 t=(mix(uLo,uHi,step(vec3(0),d))-uEye)/d,h=uHi-uLo,c; float m=min(t.x,min(t.y,t.z)); vec3 q=uEye+d*m-uLo;
 if(m==t.y) c=d.y>0.0?vec3(.60)+vec3(16)*globe(q.xz,h.z*.5,.34):vec3(q.z<h.z*.64?.24:.05);
 else if(m==t.z) c=vec3(.46+.34*exp(-abs(q.y-h.y*.5)*.7))*(.92+.08*step(.07,fract(q.y*3.3)))+vec3(24)*globe(q.xy,h.y*.52,.18);
 else c=vec3(.36)*step(.40,abs(q.z/h.z-.80)*2.2+max(q.y/h.y-.30,0.0));
 vec3 e=abs(d); float a=d.y>0.0?max(dot(e,normalize(vec3(.90,.40,.12))),dot(e,normalize(vec3(.12,.40,.90)))):0.0; vec3 p=vec3(1.2,.95,.62)*(.020+9.0*smoothstep(.994,.998,a)+.05*smoothstep(.9,1.0,a));
 o=vec4(mix(p,c*uTone,uK),1); }`;

export class Cellar {
  // id: a room of CELLARS (isles.js). lamps: as those of the streets, [x, y, z, k, , colour 0 to 1, 1]. light(x, z): [share of the hall's light that gets there, r, g, b of the light that is always there].
  // sun: colour of what all lamps under the ceiling throw down together, as one light with real shadows; air: colour of what comes from everywhere; lo, hi: corners of the hall; dim(x, z): 1 in the hall, 0 where mirrors shall be dark
  constructor(G, id, { lamps, light, dim, lo, hi, sun = [3.3, 3.0, 2.5], air = [1.75, 1.6, 1.36], tone = [1.1, 1.02, .88], key = .62 }) {
    const { P } = G; Object.assign(this, { P, key, dim, box: CELLARS.find(c => c.id === id), k: 1, on: false, kids: [0, 0, 0], old: {}, face: 0 });
    this.lamps = new Lamps(P, lamps); this.own = this.pictures(light, sun, air);
    this.cube = new THREE.WebGLCubeRenderTarget(P.envRT.width, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.own.tEnv = this.cube.texture;
    this.m = mat(HALL, { uLo: val(V3(...lo)), uHi: val(V3(...hi)), uEye: val(V3()), uTone: val(V3(...tone)), uK: val(1), uF: val(0) });
  }
  // the shared numbers as they are down there
  pictures(light, sun, air) {
    const c = this.box, w = c.x1 - c.x0, h = c.z1 - c.z0, see = new Uint8Array(N * N * 4), glow = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const [v, ...rgb] = light(c.x0 + (i + .5) * w / N, c.z0 + (j + .5) * h / N), k = (j * N + i) * 4;
      see.set([round(v * 255), 128, 128, 128], k); glow.set([...rgb.map(q => round(sqrt(min(q, 4) / 4) * 255)), 255], k);
    }
    const plan = a => { const t = new THREE.Data3DTexture(a, N, N, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    const flat = (n, f) => { const a = new Uint16Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a.set(f(i, j).map(half), (j * n + i) * 4); const t = new THREE.DataTexture(a, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    // what falls on a surface that looks towards one point of the little picture (octD in glsl.js): most of it from the bright vault, less from the floor
    const from = (i, j) => {
      let x = i / 7.5 - 1, z = j / 7.5 - 1; const y = 1 - abs(x) - abs(z);
      if (y < 0) { const u = (1 - abs(z)) * (x < 0 ? -1 : 1); z = (1 - abs(x)) * (z < 0 ? -1 : 1); x = u; }
      const e = .74 + .26 * y / Math.hypot(x, y, z); return [...air.map(v => v * e), 1];
    };
    return {
      uSun: V3(.13, .97, .20).normalize(), uSunCol: V3(...sun), uNight: 1, uLit: 1, uPow: 1, uEcl: 0, uFog: V3(0, 52, 9), uHaze: .3, uWet: 0, uRain: 0, uShade: 0, uBeam: new THREE.Vector4(0, 0, 1, 0),
      uWorld: new THREE.Vector4(c.x0, c.z0, w, h), tGI: plan(see), tGIb: plan(glow), tIrr: flat(16, from), tShH: flat(1, () => [-1000, 0, 0, 1]),
    };
  }
  at(p) { const { box: c } = this; return p.y < -3 && p.x > c.x0 && p.x < c.x1 && p.z > c.z0 && p.z < c.z1; }
  // whatever fn hangs into the scenes is only there below the ground
  only(fn) {
    const { scene, shadow, fx } = this.P, L = [scene, shadow, fx], n = L.map(s => s.children.length), r = fn();
    L.forEach((s, i) => { for (const o of s.children.slice(n[i])) o.layers.set(1); }); return r;
  }
  see(mask) { const { P } = this; P.camera.layers.mask = mask; for (const c of P.shCam) c.layers.mask = mask; }
  in() {
    const { P, own, old } = this; for (const k in own) { old[k] = U[k].value; U[k].value = own[k]; }
    this.on = true; this.up = P.lamps; P.lamps = this.lamps; this.lamps.own.fill(1e9); P.contact.top = -3; this.see(BELOW); this.tod = P.sky.tod; this.sky = P.sky.name;
    this.kids = [P.scene, P.shadow, P.fx].map(s => s.children.length); this.k = this.dim(P.camera.position.x, P.camera.position.z); for (let i = 0; i < 6; i++) this.mirror();
  }
  out() {
    const { P, old } = this; for (const k in old) U[k].value = old[k];
    this.on = false; P.lamps = this.up; P.lamps?.own.fill(1e9); P.contact.top = 1e9; this.see(1); if (abs(P.sky.tod - this.tod) > .02 || P.sky.name !== this.sky) P.flags.reset = 2; /* the day went on up there */
  }
  // once a frame, before the shadows are drawn
  light(dt) {
    const { P } = this, p = P.camera.position; this.lamps.update(p); this.k += (this.dim(p.x, p.z) - this.k) * min(1, dt * 2.5); this.mirror();
    // what is made while somebody is down here is made for down here
    [P.scene, P.shadow, P.fx].forEach((s, i) => { for (const n = s.children.length; this.kids[i] < n; this.kids[i]++) s.children[this.kids[i]].layers.enable(1); });
  }
  mirror() {
    const u = this.m.uniforms, p = this.P.camera.position, a = u.uLo.value, b = u.uHi.value;
    u.uEye.value.set(clamp(p.x, a.x + .3, b.x - .3), clamp(p.y, a.y + .3, b.y - .3), clamp(p.z, a.z + .3, b.z - .3)); u.uK.value = this.k; u.uF.value = this.face; blit(this.P.r, this.m, this.cube, this.face); this.face = (this.face + 1) % 6;
  }
}
