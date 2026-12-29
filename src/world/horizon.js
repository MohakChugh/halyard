// What can be seen of the rest of the world from the land that is open: hills and sea out to 26 km, and the other cities as plain boxes with their lamps, all in the haze and all where they really are.
// Around holds the model of the whole world (tools/build-world.mjs), 48 x 32 km and round: it is read once and stays. Horizon draws the part of it that lies round the land that is open now.
import * as THREE from 'three';
import { U } from '../render/glsl.js';
import { WAVE } from '../render/waves.js';
import { surface } from '../render/mats.js';
import { mat, blit, rt } from '../render/pass.js';
import { asset, assetImage, clamp, lerp, smooth } from '../core/util.js';
import { PLACE, SIDE, W, H } from './atlas.js';
import { SEA } from './isles.js';
import { HGT } from './lands/land.js';

const IDS = ['meridian', 'carillon', 'valdorne', 'hanlu', 'ravipura'], N0 = 128, LV = 8, REACH = 26000; // the finest patch is 109 m wide, the coarsest 14 km; how far one sees
const val = value => ({ value }), mod = (v, m) => ((v % m) + m) % m, wrap = (v, m) => mod(v + m / 2, m) - m / 2;
const FINE = { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 };

// ---- pictures made once on the graphics chip
const READ = /* glsl */`uniform highp usampler2D tWH; uniform vec4 uWH; // lowest height, metres per step, points per metre
float wh(ivec2 p){ ivec2 s=textureSize(tWH,0); return uWH.x+uWH.y*float(texelFetch(tWH,(p%s+s)%s,0).r); }
`;
// which way the ground faces, how much sky it sees (eight directions out to 1 km, and whether it is a hollow), and what it is: 0 water, .25 open ground, 1 woods
const FACE = READ + /* glsl */`uniform highp usampler2D tBit; uniform sampler2D tWM; out vec4 o;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float h=wh(p),c=1.0/uWH.z,s=0.0,m=0.0; vec3 n=normalize(vec3(wh(p-ivec2(1,0))-wh(p+ivec2(1,0)),2.0*c,wh(p-ivec2(0,1))-wh(p+ivec2(0,1))));
 for(int a=0;a<8;a++){ float t=0.0,w=float(a)*.7854; vec2 d=vec2(cos(w),sin(w)); for(float k=1.0;k<uWH.w;k*=2.0){ float y=wh(p+ivec2(round(d*k)))-h; t=max(t,y/(k*c)); if(k*c>28.0&&k*c<50.0) m+=y*.125; } s+=.125/(1.0+t*t); }
 uint b=texelFetch(tBit,ivec2(p.x>>3,p.y),0).r; bool wet=((b>>uint(p.x&7))&1u)>0u; o=vec4(n.xz*.5+.5,s*mix(1.0,sat(.85-m*.0525),.55),wet?0.0:.25+.75*textureLod(tWM,vUv,0.0).r); }`;
// the shadow of the whole world: how high over the sea it reaches at each place, and how far away the hill is that throws it. A sweep towards the sun in steps from 31 m to 16 km, one a frame
const LAY = READ + 'out vec4 o; void main(){ ivec2 p=ivec2(vUv*vec2(textureSize(tWH,0))); o=vec4((wh(p)+wh(p-ivec2(1,0))+wh(p-ivec2(0,1))+wh(p-1))*.25,0,0,1); }';
const SWEEP = 'uniform sampler2D tS; uniform vec4 uOff; out vec4 o; void main(){ vec2 a=textureLod(tS,vUv,0.0).rg,b=textureLod(tS,vUv+uOff.xy,0.0).rg; b+=vec2(-uOff.z,uOff.w); o=vec4(b.r>a.r?b:a,0,1); }';

export class Around {
  // phones take a picture and heights half as fine, and fewer houses
  static files(lean) { return lean ? ['world_s.bin', 'world_cs.webp', 'world_m.webp'] : ['world.bin', 'world_c.webp', 'world_m.webp']; }
  constructor(lean) { this.lean = lean; }
  async load() {
    const [bin] = Around.files(this.lean), raw = await new Response(new Blob([await asset(bin)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    const n = new DataView(raw).getUint32(0, true), head = this.head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))), { w, h } = head; let o = 4 + n;
    this.boxes = head.boxes.map(k => { const b = new Uint16Array(raw.slice(o, o + k * 16)); o += k * 16; return b; }); // eight numbers each: see build-world.mjs
    const hi = new Uint8Array(raw, o, w * h), lo = new Uint8Array(raw, o += w * h, w * h), Q = this.Q = new Uint16Array(w * h); this.bit = new Uint8Array(raw.slice(o + w * h, o + w * h + w * h / 8));
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { const z = hi[k] << 8 | lo[k]; Q[k] = (z >> 1 ^ -(z & 1)) + (i ? Q[k - 1] : 0) + (j ? Q[k - w] : 0) - (i && j ? Q[k - w - 1] : 0); }
    // lowest and highest ground of every 500 m, 1 km, ... 8 km
    const c = w / 96; let m = 96, a = new Float32Array(96 * 64).fill(1e9), b = new Float32Array(96 * 64).fill(-1e9); this.mm = [];
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { const q = (j / c | 0) * 96 + (i / c | 0), y = head.lo + Q[k] * head.step; if (y < a[q]) a[q] = y; if (y > b[q]) b[q] = y; }
    for (; m > 5; m >>= 1) {
      this.mm.push([a, b, m]); const A = new Float32Array(m * m / 6).fill(1e9), B = new Float32Array(m * m / 6).fill(-1e9);
      for (let j = 0; j < m * 2 / 3; j++) for (let i = 0; i < m; i++) { const k = j * m + i, q = (j >> 1) * (m >> 1) + (i >> 1); A[q] = Math.min(A[q], a[k]); B[q] = Math.max(B[q], b[k]); } a = A; b = B;
    }
    return this;
  }
  // the ground, or the water over it, at a place of the world in metres
  h(x, z) {
    const { w, h, lo, step } = this.head, Q = this.Q, u = mod(x * w / W - .5, w), v = mod(z * h / H - .5, h), i = u | 0, j = v | 0, f = u - i, e = v - j, r = j * w, s = (j + 1 === h ? 0 : j + 1) * w, k = i + 1 === w ? 0 : i + 1;
    return lo + step * lerp(lerp(Q[r + i], Q[r + k], f), lerp(Q[s + i], Q[s + k], f), e);
  }
  // the same for somebody who asks in the metres of a land, about a place beyond its edge: joined to the land's own ground there. g: leaves the two slopes in the land's gx, gz, too
  beyond(L, x, z, g) {
    const [ox, oz] = this.shift(L.id), cx = clamp(x, L.x0, L.x1), cz = clamp(z, L.z0, L.z1), k = 1 - smooth(0, 200, Math.hypot(x - cx, z - cz)), y = this.h(x + ox, z + oz) + (k > 0 ? (L.h(cx, cz) - this.h(cx + ox, cz + oz)) * k : 0);
    if (g) { L.gx = (this.h(x + ox + 8, z + oz) - this.h(x + ox - 8, z + oz)) / 16; L.gz = (this.h(x + ox, z + oz + 8) - this.h(x + ox, z + oz - 8)) / 16; } return y;
  }
  shift(id) { const { at, from } = PLACE[id]; return [at[0] - from[0], at[1] - from[1]]; }
  square(id) { const { at } = PLACE[id]; return new THREE.Vector4(at[0] / W, at[1] / H, SIDE / W, SIDE / H); }
  level(L, x, z) { const [ox, oz] = this.shift(L.id); return this.wet(x + ox, z + oz) ? this.h(x + ox, z + oz) : -999; }
  mask(L, x, z, c) { const [ox, oz] = this.shift(L.id), k = (mod((z + oz) / 31.25, 1024) | 0) * 1536 + (mod((x + ox) / 31.25, 1536) | 0); return c > 1 ? 1 : this.M[k * 2 + c] / 255; } // 0 trees, 1 bare rock, 2 open sky
  wet(x, z) { const { w, h } = this.head, k = (mod(z * h / H, h) | 0) * w + (mod(x * w / W, w) | 0); return (this.bit[k >> 3] >> (k & 7) & 1) === 1; }
  // everything for the graphics chip. step: gives the page a moment between two pieces of work
  async paint(P, q, step = () => {}) {
    const r = this.r = P.r, { w, h, lo, step: dy } = this.head, S = this.lean ? 2048 : 4096, [, pic, mask] = Around.files(this.lean), un = this.un = {}, g = this.lean ? 768 : 1536;
    const tex = (d, x, y, f, t) => { const o = new THREE.DataTexture(d, x, y, f, t); o.needsUpdate = true; return o; };
    un.tWH = val(tex(this.Q, w, h, THREE.RedIntegerFormat, THREE.UnsignedShortType)); un.tWH.value.internalFormat = 'R16UI'; un.uWH = val(new THREE.Vector4(lo, dy, w / W, 1000 * w / W));
    { const im = await assetImage(mask), t = Object.assign(new THREE.Texture(im), FINE); t.flipY = false; t.needsUpdate = true; r.initTexture(t); un.tWM = val(t); const c = new OffscreenCanvas(1536, 1024).getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0); im.close(); const d = c.getImageData(0, 0, 1536, 1024).data, M = this.M = new Uint8Array(1536 * 2048); for (let k = 0; k < 1536 * 1024; k++) { M[k * 2] = d[k * 4]; M[k * 2 + 1] = d[k * 4 + 1]; } }
    { const im = await assetImage(pic); await step(); let t; if (q) { t = q.room(S, 0, true); q.put(t, 0, im, S); q.free(); r.resetState(); } else { t = Object.assign(new THREE.Texture(im), FINE); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; r.initTexture(t); } im.close(); un.tWC = val(t); }
    const bit = tex(this.bit, w / 8, h, THREE.RedIntegerFormat, THREE.UnsignedByteType); bit.internalFormat = 'R8UI'; const a = rt(w, h, { type: THREE.UnsignedByteType, ...FINE }), m = mat(FACE, { ...un, tBit: val(bit) });
    for (let i = 0, n = 8; i < n; i++) { a.scissorTest = true; a.scissor.set(0, i * h / n, w, h / n); a.texture.generateMipmaps = i === n - 1; blit(r, m, a); await step(); } a.scissorTest = false; bit.dispose(); m.dispose(); this.face = a; un.tWA = val(a.texture);
    this.sh = [0, 1, 2].map(() => rt(g, g * 2 / 3, { format: THREE.RGFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping })); this.lay = mat(LAY, un); this.mS = mat(SWEEP, { tS: val(null), uOff: val(new THREE.Vector4()) });
    this.k = 0; this.on = 0; this.sun = new THREE.Vector3(0, -1, 0); un.tWS = val(this.sh[0].texture); this.now(0); return this;
  }
  // one step of the sweep. The new shadow is shown when it is complete
  now(k) {
    const s = U.uSun.value, l = Math.hypot(s.x, s.z), [A, B] = [this.sh[(this.on + 1 + (k & 1)) % 3], this.sh[(this.on + 1 + (k + 1 & 1)) % 3]], u = this.mS.uniforms, c = W / A.width; if (!k) { this.sun.copy(s); blit(this.r, this.lay, A); return; }
    const d = c * 2 ** (k - 1), e = this.sun; u.tS.value = B.texture; u.uOff.value.set(e.x / l * d / W, e.z / l * d / H, d * Math.max(.02, e.y / Math.max(l, .02)), d); blit(this.r, this.mS, A);
    if (k === 10) { this.on = this.sh.indexOf(A); this.un.tWS.value = A.texture; }
  }
  update() { if (this.k > 10) { if (this.sun.distanceToSquared(U.uSun.value) < 2e-6) return; this.k = 0; } this.now(this.k++); }
}

// ---- the ground
const PLACED = READ + /* glsl */`uniform vec4 uWO; uniform vec2 uFar; // what is added to a place of this land to get the place in the world, size of the world; how far a patch of the finest kind is used, height of the eye over the ground
float cub(vec2 p){ vec2 u=(p+uWO.xy)*uWH.z-.5,i=floor(u),f=u-i,g=f*f,h=g*f; ivec2 q=ivec2(i); vec4 a=vec4(-.5*f.x+g.x-.5*h.x,1.0-2.5*g.x+1.5*h.x,.5*f.x+2.0*g.x-1.5*h.x,-.5*g.x+.5*h.x),b=vec4(-.5*f.y+g.y-.5*h.y,1.0-2.5*g.y+1.5*h.y,.5*f.y+2.0*g.y-1.5*h.y,-.5*g.y+.5*h.y); float s=0.0;
 for(int y=0;y<4;y++) s+=b[y]*dot(a,vec4(wh(q+ivec2(-1,y-1)),wh(q+ivec2(0,y-1)),wh(q+ivec2(1,y-1)),wh(q+ivec2(2,y-1)))); return s; }
`;
const VS = PLACED + `#ifdef LAND\n${HGT}\n#endif\n` + /* glsl */`in vec2 aG; in vec4 aI; uniform vec4 uSq; uniform float uG; out vec3 vP; // uSq: the square of this land
vec3 place(){ float lv=floor(aI.w),pt=step(.25,aI.w-lv),s=aI.z/uG,st=1.0+pt; vec2 g=aG; if(pt>.5) g-=mod(g,2.0); vec2 w=aI.xy+g*s; float r=uFar.x*exp2(lv),d=length(vec3(w.x-uCam.x,uFar.y,w.y-uCam.z)); g-=mod(g,2.0*st)*clamp((d-r*.8)/(r*.2),0.0,1.0); w=aI.xy+g*s;
 vec2 c=clamp(w,uSq.xy,uSq.zw); float o=length(w-c),y=cub(w);
#ifdef LAND
 if(o<200.0){ y+=(land(c,d).x-cub(c))*(1.0-smoothstep(0.0,200.0,o)); if(o<.5){ w+=sign(uSq.xy+uSq.zw-2.0*w)*step(abs(abs(w-(uSq.xy+uSq.zw)*.5)-7000.0),vec2(.5))*24.0; y=min(y,land(w,d).x)-4.0; } } // the first row of points lies under the land's own ground: no gap
#endif
 vP=vec3(w.x,y,w.y); return vP; }`;
// light, haze: shared by the ground and the houses
const AIR = /* glsl */`uniform vec4 uSq,uWO; uniform vec3 uAir; uniform sampler2D tWA,tWM,tWS,tNoise; uniform sampler2D tWC;
#ifndef LAND
#define uLA vec3(.075,.082,.045)
#endif
float wsh(vec3 P,vec2 m){ vec2 s=textureLod(tWS,m,0.0).rg; float w=9.0+s.g*.012; return smoothstep(s.r-w,s.r+w,P.y+11.0); }
// the way through the air beyond the edge of this land: thick in the valleys, thin over the summits, so that one ridge stands before the next
vec3 air(vec3 P,vec3 c,float d){ vec3 D=(P-uCam)/d; vec2 a=(uSq.xy-uCam.xz)/D.xz,b=(uSq.zw-uCam.xz)/D.xz; float e=clamp(min(max(a.x,b.x),max(a.y,b.y)),0.0,d),h0=max(mix(uCam.y,P.y,e/d),0.0)*uAir.y,h1=max(P.y,0.0)*uAir.y,n=abs(h1-h0)>.001?(exp(-h0)-exp(-h1))/(h1-h0):exp(-h0);
 float T=exp(-(d-e)*(uAir.x*uHaze+uRain*.0006)*(n+uAir.z)); return mix(skyGas(normalize(vec3(D.x,max(D.y,.03)+.02,D.z))),c,T); }
`;
const FS = AIR + WAVE + /* glsl */`in vec3 vP; uniform vec3 uTown;
float ih(ivec2 p){ uint h=uint(p.x)*374761393u+uint(p.y)*668265263u; h=(h^(h>>13u))*1274126177u; h^=h>>16u; return float(h)/4294967296.0; }
vec3 vng(vec2 p){ vec2 i=floor(p),f=p-i,u=f*f*(3.0-2.0*f),du=6.0*f*(1.0-f); ivec2 q=ivec2(i); float a=ih(q),b=ih(q+ivec2(1,0)),c=ih(q+ivec2(0,1)),d=ih(q+ivec2(1,1)),x=mix(a,b,u.x),y=mix(c,d,u.x); return vec3(mix(x,y,u.y),mix(b-a,d-c,u.y)*du.x,(y-x)*du.y); }
void main(){ vec3 V=uCam-vP; float d=length(V); V/=d; vec2 m=(vP.xz+uWO.xy)/uWO.zw; vec4 a=texture(tWA,m); vec3 al=texture(tWC,m).rgb,mk=texture(tWM,m).rgb; float sh=wsh(vP,m)*cloudShade(vP),wet=1.0-smoothstep(.08,.20,a.w);
#ifdef DRY
 if(wet>.5&&vP.y<${(SEA + .4).toFixed(1)}) discard; // the sea round New Meridian has a surface of its own
#endif
 vec3 c=vec3(0),N=vec3(0,1,0);
 if(wet<1.0){ N=vec3(a.x*2.0-1.0,0,a.y*2.0-1.0); N.y=sqrt(max(.02,1.0-dot(N,N))); float k=smoothstep(.30,.60,a.w),rock=max(mk.g*.9,smoothstep(.80,.60,N.y))*(1.0-k); vec3 n=N;
  if(k>.02&&d<8000.0){ float w=smoothstep(7.0,2.0,d*.0009)*k; vec3 p=vng(vP.xz/7.3)*vec3(1,.137,.137),q=vng(vP.xz/19.0+4.7)*vec3(1,.0526,.0526); al*=mix(1.0,.45+1.1*p.x,w); n=normalize(n-vec3(p.y*2.6+q.y*5.0,0,p.z*2.6+q.z*5.0)*w); } // crowns with shade between them, as in the woods of the land itself
  if(k<.98&&d<9000.0){ float f=(1.0-k)*smoothstep(9000.0,4000.0,d),fp=d*.0012; vec3 p=vng(vP.xz/33.0),q=vng(vP.xz*mat2(.8,.6,-.6,.8)/13.0),s=vng(vP.xz*mat2(.6,-.8,.8,.6)/4.7); float g=smoothstep(6.0,2.5,fp),l=smoothstep(2.4,1.0,fp); // hummocks, gullies and ledges of three sizes, each while a pixel is smaller than it
   al*=1.0+f*mix(.45,.8,rock)*((p.x-.5)*.6+(q.x-.5)*.6*g+(s.x-.5)*.7*l); vec2 e=p.yz*(.9/33.0)+q.yz*mat2(.8,-.6,.6,.8)*(.6/13.0)*g+s.yz*mat2(.6,.8,-.8,.6)*(.3/4.7)*l; n=normalize(n-vec3(e.x,0,e.y)*f*mix(1.2,5.0,rock)); }
  float nl=max(dot(n,uSun),0.0),green=smoothstep(-.02,.10,(al.g-al.r)/(luma(al)+.004)); vec3 L=uSunCol*sh*gapAt(vP),dm=mix(al,vec3(luma(al)),.62*uNight);
  c=(L*(nl*.97+.16*(1.0-k)*(1.0-rock)*green*max(0.0,.35-.65*dot(n,uSun)))*dm+(irr(n)*a.z+uLA*(uSunCol*max(uSun.y,0.0)*sh*.34+uNight*.01)*(1.0+.25*n.y)*.7)*al+uNight*vec3(.058,.082,.138)*(.3+.7*a.z)*dm)/PI;
  float nv=max(dot(n,V),.05); c+=mix(vec3(luma(irr(n))),irr(n),.5)*(.012+.05*pow(1.0-nv,5.0))*a.z; c+=uTown*mk.b*(al*.8+.02); }
 if(wet>0.0){ vec3 n=vec3(0,1,0); float nv=max(V.y,.02),fr=.02+.72*pow(1.0-nv,5.0); vec3 R=reflect(-V,n); R.y=R.y*.9+.07; vec3 H=normalize(uSun+V),b=al/PI*(irr(n)+uSunCol*sh*max(uSun.y,0.0)); b=b*(1.0-fr)+envSample(normalize(R),.1)*fr+uSunCol*sh*min(D_GGX(max(H.y,0.0),.035)*.25/max(nv,.10),60.0)*.05;
  if(d<1750.0){ Sea w=sea(vP.xz,d,uSea.x*2.0,uSea.y); vec3 M,Q; float F,sa; face(w,V,M,Q,F,sa); vec3 z=al/PI*(irr(n)+uSunCol*sh*max(uSun.y,0.0))*(1.0-F)+envSample(Q,pow(w.v+.0004,.25))*F+glint(w,V)*sh; b=mix(z,b,smoothstep(1500.0,1750.0,d)); } c=mix(c,b,wet); }
 emit(vec4(air(vP,c,d),0.0),N,.9,vec2(0),0.0); }`;

// ---- the houses: a box for each, or one for a few, and a point of light for each lamp. The numbers in them: build-world.mjs
const HOUSE = /* glsl */`in vec4 iA,iB; uniform vec4 uWO; uniform float uPx; // metres a pixel covers at a distance of one metre
vec3 foot(){ vec2 o=mod(iA.xy-uWO.xy-uCam.xz+uWO.zw*.5,uWO.zw)-uWO.zw*.5+uCam.xz; return vec3(o.x,iA.z*.05-200.0,o.y); }
vec3 tint(float v){ vec3 c=vec3(floor(v/2048.0)/31.0,mod(floor(v/32.0),64.0)/63.0,mod(v,32.0)/31.0); return c*c; }
`;
const BVS = HOUSE + /* glsl */`in vec3 aP,aN; out vec3 vP; flat out vec3 vN,vC; flat out vec4 vI; out vec2 vU; // vI: share of window, whether it is all glass, seed, height of the foot
vec3 place(){ vec3 f=foot(); float d=distance(f,uCam),px=d*uPx,win=mod(iB.z,256.0),a=floor(iB.z/256.0)*${(Math.PI / 256).toFixed(8)},c=cos(a),s=sin(a); vec3 z=vec3(max(iA.w*.25,px),iB.y*.0625,max(iB.x*.25,px)),p=aP*z; vN=vec3(aN.x*c-aN.z*s,aN.y,aN.x*s+aN.z*c); vP=f+vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);
 vC=tint(iB.w); vI=vec4(mod(win,128.0)/127.0,step(127.5,win),fract(dot(iA.xy,vec2(.137,.071))),f.y); vU=vec2(abs(aN.x)>.5?p.z:p.x,p.y); return vP; }`;
const BFS = AIR + /* glsl */`in vec3 vP; flat in vec3 vN,vC; flat in vec4 vI; in vec2 vU;
void main(){ vec3 V=uCam-vP; float d=length(V); V/=d; vec2 m=(vP.xz+uWO.xy)/uWO.zw; float up=max(vP.y-max(vI.w,0.0),0.0),top=step(.5,vN.y),open=mix(.42,1.0,smoothstep(0.0,34.0,up)),sh=wsh(vP,m)*cloudShade(vP)*mix(open,1.0,top); vec3 al=mix(vC*(1.0-vI.x*.8)+vec3(.035,.04,.045)*vI.x*.8,mix(textureLod(tWC,m,1.0).rgb,vC,.25)*(.8+.5*vI.z),top);
 float nl=max(dot(vN,uSun),0.0),g=(1.0-top)*vI.x; vec3 e=irr(vN)*open,dm=mix(al,vec3(luma(al)),.62*uNight),c=(uSunCol*sh*nl*dm+(e+uLA*uSunCol*max(uSun.y,0.0)*sh*.34)*al+uNight*vec3(.058,.082,.138)*open*dm)/PI;
 if(g>0.0){ vec3 R=reflect(-V,vN); float F=mix(.05,.30,vI.y)+.6*pow(1.0-max(dot(vN,V),0.0),5.0); vec3 H=normalize(uSun+V); c+=(envSample(vec3(R.x,abs(R.y),R.z),.12)*open+uSunCol*sh*min(D_GGX(max(dot(vN,H),0.0),.09),30.0)*.10)*F*g; // glass
  if(uLit>.02){ vec2 w=vU/vec2(3.3,3.4),f=fwidth(w); c+=mix(vec3(1.0,.62,.31),vec3(.95,.92,.86),step(.72,hash12(floor(w*.25)+vI.z*17.0)))*(glitter(w,f,vI.z)*uLit*uPow*(.30+.95*uNight)*(.35+.65*g)); } }
 emit(vec4(air(vP,c,d),0.0),vN,.8,vec2(0),0.0); }`;
// a lamp is a small round glow that is laid over the picture: always some pixels wide, so it never flickers, and the weaker the further away it is. Seen from low down, over the sea, they all lie on one line and houses stand before most of them: that takes light away, too
const LVS = HOUSE + /* glsl */`in vec2 aG; out vec2 vU; out vec3 vP; flat out vec3 vC; uniform float uGlow;
vec3 place(){ vec3 f=foot(),D=f-uCam; float d=length(D),b=iB.x/32.0,red=step(tint(iB.w).g,.1),s=uPx*d*(1.5+.8*b); D/=d; vec3 r=normalize(vec3(-D.z,0,D.x)),u=cross(r,D); vU=aG; vC=tint(iB.w)*b*uGlow*pow(9000.0/max(d,2500.0),1.15)*mix(.06,1.0,smoothstep(.0015,.03,-D.y))*mix(1.0,1.6*smoothstep(-.2,.5,sin(uTime*3.6+f.x)),red); vP=f; if(d>${REACH}.0||uGlow<=0.0) s=0.0; return f+(r*aG.x+u*aG.y)*s-D*30.0; }`;
const LFS = AIR + /* glsl */`in vec2 vU; in vec3 vP; flat in vec3 vC; void main(){ float r=dot(vU,vU); if(r>1.0) discard; vec3 c=vC*(exp(-r*4.5)-.011); float d=distance(vP,uCam); c=max(air(vP,c,d)-air(vP,vec3(0),d),vec3(0)); oCol=vec4(c,0); oNor=vec4(0); oVel=vec4(0); }`;

export class Horizon {
  constructor(P, id) {
    const A = this.A = P.around; this.P = P; this.id = id; if (!A) return;
    const { at, from } = PLACE[id], x0 = this.x0 = from[0], z0 = this.z0 = from[1], ox = this.ox = at[0] - from[0], oz = this.oz = at[1] - from[1], lean = A.lean, land = P.land, G = this.G = lean ? 32 : 64; this.meshes = [];
    const un = this.un = { ...A.un, ...(land && { tLH: land.un.tLH }), uWO: val(new THREE.Vector4(ox, oz, W, H)), uFar: val(new THREE.Vector2(lean ? 300 : 520, 1)), uSq: val(new THREE.Vector4(x0, z0, x0 + SIDE, z0 + SIDE)), uG: val(G), uAir: val(new THREE.Vector3(1 / 8200, 1 / 620, .10)), uTown: val(new THREE.Vector3()), uPx: val(.002), uGlow: val(0) };
    // ground: a grid of G x G for every patch
    const g = this.g = new THREE.InstancedBufferGeometry(), v = new Float32Array((G + 1) ** 2 * 2), ix = []; for (let j = 0, k = 0; j <= G; j++) for (let i = 0; i <= G; i++) { v[k++] = i; v[k++] = j; }
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const a = j * (G + 1) + i; ix.push(a, a + G + 1, a + 1, a + 1, a + G + 1, a + G + 2); }
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(480 * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aG', new THREE.BufferAttribute(v, 2)); g.setAttribute('aI', this.a); g.setIndex(ix); g.instanceCount = 0;
    this.add(g, surface({ vs: VS, fs: FS, uniforms: un, defines: land ? {} : { DRY: 1 } }).main, 8.5);
    // cities: all but the one that is open, the furthest houses first
    const cube = this.cube(), quad = new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2), bm = surface({ vs: BVS, fs: BFS, uniforms: un }).main, lm = surface({ vs: LVS, fs: LFS, uniforms: un }).main; this.towns = [];
    Object.assign(lm, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    IDS.forEach((k, n) => {
      if (k === id) return; const B = A.boxes[n], mx = at[0] + SIDE / 2, mz = at[1] + SIDE / 2, far = i => wrap(B[i * 8] - mx, W) ** 2 + wrap(B[i * 8 + 1] - mz, H) ** 2, list = Array.from({ length: B.length / 8 }, (_, i) => [far(i), i]).filter(([d]) => d < (REACH + SIDE * .7) ** 2).sort((a, b) => b[0] - a[0]);
      const pack = w => { const l = list.filter(([, i]) => B[i * 8 + 3] > 0 === w), o = new Uint16Array(l.length * 8); l.forEach(([, i], k) => o.set(B.subarray(i * 8, i * 8 + 8), k * 8)); return new THREE.InstancedInterleavedBuffer(o, 8); };
      const make = (buf, set, m, ord) => { if (!buf.count) return; const g = new THREE.InstancedBufferGeometry(); set(g); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.instanceCount = buf.count; return this.add(g, m, ord); };
      const box = make(pack(true), g => { g.setAttribute('aP', cube.p); g.setAttribute('aN', cube.n); g.setIndex(cube.i); }, bm, 8.6), lamp = make(pack(false), g => { g.setAttribute('aG', quad); g.setIndex([0, 1, 2, 0, 2, 3]); }, lm, 8.8);
      const p = PLACE[k], c = GEOC[k]; this.towns.push({ box, lamp, x: p.at[0] - p.from[0] + c[0] - ox, z: p.at[1] - p.from[1] + c[1] - oz, r: c[2] });
    });
  }
  add(g, m, ord) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = ord; this.P.scene.add(o); this.meshes.push(o); return o; }
  // four walls and a roof
  cube() {
    const p = [], n = [], ix = []; for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]) { const o = p.length / 3; for (const [s, t] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { p.push(...(b ? [s, 1, .5 - t] : a ? [a / 2, t, -s * a] : [s * c, t, c / 2])); n.push(a, b, c); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    return { p: new THREE.BufferAttribute(new Float32Array(p), 3), n: new THREE.BufferAttribute(new Float32Array(n), 3), i: ix };
  }
  // height of the ground or the water of the whole world, in the metres of this land
  height(x, z) { return this.A ? this.A.h(x + this.ox, z + this.oz) : SEA; }
  update(c) {
    const { P, A, un } = this; if (!A) return; A.update(); const p = c.position, f = this.fr ??= new THREE.Frustum(), m = this.mx ??= new THREE.Matrix4(); f.setFromProjectionMatrix(m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); this.pl = f.planes; this.eye = p; this.n = 0;
    this.alt = un.uFar.value.y = clamp(p.y - Math.max(this.height(p.x, p.z), -5), 1, 4000); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i || j) this.node(LV - 1, i, j); const g = this.g; g.instanceCount = this.n; this.meshes[0].visible = this.n > 0; this.a.clearUpdateRanges(); this.a.addUpdateRange(0, this.n * 4); this.a.needsUpdate = true;
    un.uPx.value = 2 * Math.tan(c.fov * Math.PI / 360) / Math.min(U.uRes.value.y, 1000); const n = U.uNight.value, w = U.uPow.value; un.uTown.value.set(1, .56, .25).multiplyScalar(.5 * n * w); un.uGlow.value = 6 * smooth(.15, .7, n) * (.2 + .8 * w);
    for (const t of this.towns) { let on = Math.hypot(t.x - p.x, t.z - p.z) < REACH + t.r; const x = p.x + wrap(t.x - p.x, W), z = p.z + wrap(t.z - p.z, H); on = Math.hypot(x - p.x, z - p.z) < REACH + t.r; for (const q of f.planes) if (q.normal.x * x + q.normal.y * 100 + q.normal.z * z + q.constant < -t.r) on = false; if (t.box) t.box.visible = on; if (t.lamp) t.lamp.visible = on && un.uGlow.value > 0; }
  }
  // chooses the patches for this frame: small ones near the edge, larger ones further off, none out of sight
  node(k, i, j) {
    const w = SIDE / N0 * 2 ** k, x = this.x0 + i * w, z = this.z0 + j * w, p = this.eye, dx = Math.max(x - p.x, 0, p.x - x - w), dz = Math.max(z - p.z, 0, p.z - z - w), d = Math.sqrt(dx * dx + dz * dz + this.alt * this.alt), R = this.un.uFar.value.x; if (d > REACH + 500) return true; if (d > R * 2 ** k) return false;
    const [a, b, m] = this.A.mm[clamp(k - 2, 0, this.A.mm.length - 1)], c = W / m, X = x + this.ox, Z = z + this.oz; let y0 = 1e9, y1 = -1e9; for (let v = Math.floor(Z / c); v * c < Z + w; v++) for (let u = Math.floor(X / c); u * c < X + w; u++) { const q = mod(v, m * 2 / 3) * m + mod(u, m); if (a[q] < y0) y0 = a[q]; if (b[q] > y1) y1 = b[q]; }
    if (this.P.land == null && y1 < SEA + .5) return true; for (const { normal: v, constant: e } of this.pl) if (v.x * (v.x > 0 ? x + w : x) + v.y * (v.y > 0 ? y1 + 9 : y0 - 9) + v.z * (v.z > 0 ? z + w : z) + e < 0) return true;
    const put = (x, z, w, l) => { if (this.n < 480) { this.a.array.set([x, z, w, l], this.n * 4); this.n++; } }; if (!k || d > R * 2 ** (k - 1)) { put(x, z, w, k); return true; }
    for (let q = 0; q < 4; q++) { const a = q & 1, b = q >> 1; if (!this.node(k - 1, i * 2 + a, j * 2 + b)) put(x + a * w / 2, z + b * w / 2, w / 2, k + .5); } return true;
  }
  dispose() { for (const o of this.meshes ?? []) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } this.meshes = []; }
}
// where the cities lie in their own land, and how far they reach
const GEOC = { meridian: [600, 0, 3300], carillon: [0, 0, 2200], valdorne: [0, 0, 2000], hanlu: [0, 0, 2400], ravipura: [0, 0, 3000] };
