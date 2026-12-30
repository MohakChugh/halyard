// What can be seen of the rest of the world from the land that is open: hills and sea out to 26 km, and the other cities as plain boxes with their lamps,
// all in the haze and all where they really are.
// Around holds the model of the whole world (tools/build-world.mjs), 48 x 32 km and round: it is read once and stays.
// Horizon draws the part of it that lies round the land that is open now. Its ground is made of the same pictures and by the same rules as the land's own (lands/earth.js), so that nobody sees the
// edge.
import * as THREE from 'three';
import { U, HAZE } from '../render/glsl.js';
import { FACE as WET, WAVE } from '../render/waves.js';
import { surface } from '../render/mats.js';
import { mat, blit, rt } from '../render/pass.js';
import { asset, assetImage, clamp, lerp, smooth } from '../core/util.js';
import { PLACE, SIDE, W, H } from './atlas.js';
import { SEA } from './isles.js';
import { HGT, READ, meanOf } from './lands/land.js';
import { EARTH, PLOT, VNG, WATER } from './lands/earth.js';
import { NM } from './lands/geo.js';

const IDS = ['meridian', 'carillon', 'valdorne', 'hanlu', 'ravipura'];
const N0 = 128, LV = 8, REACH = 26000; // the finest patch is 109 m wide, the coarsest 14 km; how far one sees
const NIGH = 260, GROW = 1.1; // the finest is used up to 260 m away like the land's own, each coarser one 2 to the power of 1.1 times as far: distant ridges keep their teeth
const val = value => ({ value }), mod = (v, m) => ((v % m) + m) % m, wrap = (v, m) => mod(v + m / 2, m) - m / 2;
const FINE = { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 };
const MW = 1536, MH = 1024, MC = W / MW; // the mask: points across, down, metres from one to the next

// ---- pictures made once on the graphics chip
// which way the ground faces, how much sky it sees (eight directions out to 1 km, and whether it is a hollow), and what it is: 0 water, .8 the bottom of a hollow, 1 a ridge
const FACE = READ + /* glsl */`uniform highp usampler2D tBit; out vec4 o;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float h=wh(p),c=1.0/uWH.z,s=0.0,m=0.0;
 vec3 n=normalize(vec3(wh(p-ivec2(1,0))-wh(p+ivec2(1,0)),2.0*c,wh(p-ivec2(0,1))-wh(p+ivec2(0,1))));
 for(int a=0;a<8;a++){ float t=0.0,w=float(a)*.7854; vec2 d=vec2(cos(w),sin(w));
  for(float k=1.0;k<uWH.w;k*=2.0){ float y=wh(p+ivec2(round(d*k)))-h; t=max(t,y/(k*c)); if(k*c>28.0&&k*c<50.0) m+=y*.125; } s+=.125/(1.0+t*t); }
 uint b=texelFetch(tBit,ivec2(p.x>>3,p.y),0).r; bool wet=((b>>uint(p.x&7))&1u)>0u;
 o=vec4(n.xz*.5+.5,s*mix(1.0,sat(.85-m*.0525),.55),wet?0.0:.8+.2*sat(.5-.06*m)); }`;
// the shadow of the whole world: how high over the sea it reaches at each place, and how far away the hill is that throws it. A sweep towards the sun in steps from 31 m to 16 km, one a frame
const LAY = READ + `out vec4 o; void main(){ ivec2 p=ivec2(vUv*vec2(textureSize(tWH,0)));
 o=vec4((wh(p)+wh(p-ivec2(1,0))+wh(p-ivec2(0,1))+wh(p-1))*.25,0,0,1); }`;
const SWEEP = `uniform sampler2D tS; uniform vec4 uOff; out vec4 o; void main(){ vec2 a=textureLod(tS,vUv,0.0).rg,b=textureLod(tS,vUv+uOff.xy,0.0).rg;
 b+=vec2(-uOff.z,uOff.w); o=vec4(b.r>a.r?b:a,0,1); }`;

export class Around {
  // phones take a picture and heights half as fine, and fewer houses
  static files(lean) { return lean ? ['world_s.bin', 'world_cs.webp', 'world_m.webp'] : ['world.bin', 'world_c.webp', 'world_m.webp']; }
  constructor(lean) { this.lean = lean; }
  async load() {
    const [bin] = Around.files(this.lean), packed = new Blob([await asset(bin)]).stream().pipeThrough(new DecompressionStream('deflate')), raw = await new Response(packed).arrayBuffer();
    const n = new DataView(raw).getUint32(0, true), head = this.head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))), { w, h } = head;
    let o = 4 + n;
    this.boxes = head.boxes.map(k => { const b = new Uint16Array(raw.slice(o, o + k * 16)); o += k * 16; return b; }); // eight numbers each: see build-world.mjs
    const hi = new Uint8Array(raw, o, w * h), lo = new Uint8Array(raw, o += w * h, w * h), Q = this.Q = new Uint16Array(w * h);
    this.bit = new Uint8Array(raw.slice(o + w * h, o + w * h + w * h / 8));
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
      const z = hi[k] << 8 | lo[k];
      Q[k] = (z >> 1 ^ -(z & 1)) + (i ? Q[k - 1] : 0) + (j ? Q[k - w] : 0) - (i && j ? Q[k - w - 1] : 0);
    }
    // lowest and highest ground of every 500 m, 1 km, ... 8 km
    const c = w / 96, low = m => new Float32Array(m * m / 1.5).fill(1e9), high = m => new Float32Array(m * m / 1.5).fill(-1e9);
    let m = 96, a = low(m), b = high(m); this.mm = [];
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
      const q = (j / c | 0) * 96 + (i / c | 0), y = head.lo + Q[k] * head.step;
      if (y < a[q]) a[q] = y; if (y > b[q]) b[q] = y;
    }
    for (; m > 5; m >>= 1) {
      this.mm.push([a, b, m]); const A = low(m >> 1), B = high(m >> 1);
      for (let j = 0; j < m * 2 / 3; j++) for (let i = 0; i < m; i++) { const k = j * m + i, q = (j >> 1) * (m >> 1) + (i >> 1); A[q] = Math.min(A[q], a[k]); B[q] = Math.max(B[q], b[k]); }
      a = A; b = B;
    }
    return this;
  }
  // the ground, or the water over it, at a place of the world in metres
  h(x, z) {
    const { w, h, lo, step } = this.head, Q = this.Q, u = mod(x * w / W - .5, w), v = mod(z * h / H - .5, h), i = u | 0, j = v | 0, f = u - i, e = v - j;
    const r = j * w, s = (j + 1 === h ? 0 : j + 1) * w, k = i + 1 === w ? 0 : i + 1;
    return lo + step * lerp(lerp(Q[r + i], Q[r + k], f), lerp(Q[s + i], Q[s + k], f), e);
  }
  // the same for somebody who asks in the metres of a land, about a place beyond its edge: joined to the land's own ground there. g: leaves the two slopes in the land's gx, gz, too
  beyond(L, x, z, g) {
    const [ox, oz] = this.shift(L.id), cx = clamp(x, L.x0, L.x1), cz = clamp(z, L.z0, L.z1), k = 1 - smooth(0, 200, Math.hypot(x - cx, z - cz)), X = x + ox, Z = z + oz;
    if (g) { L.gx = (this.h(X + 8, Z) - this.h(X - 8, Z)) / 16; L.gz = (this.h(X, Z + 8) - this.h(X, Z - 8)) / 16; }
    return this.h(X, Z) + (k > 0 ? (L.h(cx, cz) - this.h(cx + ox, cz + oz)) * k : 0);
  }
  shift(id) { const { at, from } = PLACE[id]; return [at[0] - from[0], at[1] - from[1]]; }
  square(id) { const { at } = PLACE[id]; return new THREE.Vector4(at[0] / W, at[1] / H, SIDE / W, SIDE / H); }
  level(L, x, z) { const [ox, oz] = this.shift(L.id); return this.wet(x + ox, z + oz) ? this.h(x + ox, z + oz) : -999; }
  wet(x, z) { const { w, h } = this.head, k = (mod(z * h / H, h) | 0) * w + (mod(x * w / W, w) | 0); return (this.bit[k >> 3] >> (k & 7) & 1) === 1; }
  // what a land's own mask says, beyond its edge: 0 trees, 1 bare rock, 2 open sky, 3 farmed. Between the points, or the woods would stand in squares of 31 m
  mask(L, x, z, c) {
    if (c === 2) return 1;
    const { at, from } = PLACE[L.id], M = this.M, u = mod((x - from[0] + at[0]) / MC - .5, MW), v = mod((z - from[1] + at[1]) / MC - .5, MH), i = u | 0, j = v | 0, k = (i + 1) % MW, o = c ? 1 : 0;
    const p = j * MW, q = (j + 1) % MH * MW, y = lerp(lerp(M[(p + i) * 2 + o], M[(p + k) * 2 + o], u - i), lerp(M[(q + i) * 2 + o], M[(q + k) * 2 + o], u - i), v - j);
    return c === 0 ? y / 255 : Math.max(0, c === 1 ? y / 127.5 - 1 : 1 - y / 127.5);
  }
  // everything for the graphics chip. step: gives the page a moment between two pieces of work
  async paint(P, q, step = () => {}) {
    const later = [FACE, LAY, SWEEP].map(f => mat(f)); // the browser compiles them while the pictures are unpacked
    const r = this.r = P.r, { w, h, lo, step: dy } = this.head, S = this.lean ? 2048 : 4096, [, pic, mask] = Around.files(this.lean), un = this.un = {}, g = this.lean ? 768 : 1536;
    const data = (d, x, y, t, f) => { const o = new THREE.DataTexture(d, x, y, THREE.RedIntegerFormat, t); o.internalFormat = f; o.needsUpdate = true; return o; };
    const plain = (im, more) => { const t = Object.assign(new THREE.Texture(im), FINE, { flipY: false, needsUpdate: true, ...more }); r.initTexture(t); return t; };
    un.tWH = val(data(this.Q, w, h, THREE.UnsignedShortType, 'R16UI')); un.uWH = val(new THREE.Vector4(lo, dy, w / W, 1000 * w / W));
    {
      const im = await assetImage(mask), c = new OffscreenCanvas(MW, MH).getContext('2d', { willReadFrequently: true }), M = this.M = new Uint8Array(MW * MH * 2);
      un.tWM = val(plain(im)); c.drawImage(im, 0, 0); im.close();
      const d = c.getImageData(0, 0, MW, MH).data; for (let k = 0; k < MW * MH; k++) { M[k * 2] = d[k * 4]; M[k * 2 + 1] = d[k * 4 + 1]; }
    }
    {
      const im = await assetImage(pic); await step(); let t;
      if (q) { t = q.room(S, 0, true); q.put(t, 0, im, S); q.free(); r.resetState(); } else t = plain(im, { colorSpace: THREE.SRGBColorSpace });
      im.close(); un.tWC = val(t);
    }
    const bit = data(this.bit, w / 8, h, THREE.UnsignedByteType, 'R8UI'), a = this.face = rt(w, h, { type: THREE.UnsignedByteType, ...FINE }), m = mat(FACE, { ...un, tBit: val(bit) });
    await P.have(...later); for (let i = 0, n = 8; i < n; i++) { a.scissorTest = true; a.scissor.set(0, i * h / n, w, h / n); a.texture.generateMipmaps = i === n - 1; blit(r, m, a); await step(); }
    a.scissorTest = false; bit.dispose(); m.dispose(); un.tWA = val(a.texture);
    this.sh = [0, 1, 2].map(() => rt(g, g * 2 / 3, { format: THREE.RGFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }));
    this.lay = mat(LAY, un); this.mS = mat(SWEEP, { tS: val(null), uOff: val(new THREE.Vector4()) });
    this.k = 0; this.on = 0; this.sun = new THREE.Vector3(0, -1, 0); un.tWS = val(this.sh[0].texture); this.now(0); return this;
  }
  // one step of the sweep. The new shadow is shown when it is complete
  now(k) {
    const s = U.uSun.value, l = Math.hypot(s.x, s.z), A = this.sh[(this.on + 1 + (k & 1)) % 3], B = this.sh[(this.on + 1 + (k + 1 & 1)) % 3], u = this.mS.uniforms, c = W / A.width;
    if (!k) { this.sun.copy(s); blit(this.r, this.lay, A); return; }
    const d = c * 2 ** (k - 1), e = this.sun; u.tS.value = B.texture; u.uOff.value.set(e.x / l * d / W, e.z / l * d / H, d * Math.max(.02, e.y / Math.max(l, .02)), d); blit(this.r, this.mS, A);
    if (k === 10) { this.on = this.sh.indexOf(A); this.un.tWS.value = A.texture; }
  }
  update() { if (this.k > 10) { if (this.sun.distanceToSquared(U.uSun.value) < 2e-6) return; this.k = 0; } this.now(this.k++); }
}

// ---- the ground
// what is added to a place of this land to get the place in the world, size of the world; how far a patch of the finest kind is used, height of the eye over the ground
const PLACED = READ + /* glsl */`uniform vec4 uWO; uniform vec2 uFar;
float cub(vec2 p){ vec2 u=(p+uWO.xy)*uWH.z-.5,i=floor(u),f=u-i,g=f*f,h=g*f; ivec2 n=textureSize(tWH,0),q=(ivec2(i)%n+n)%n; float s=0.0;
 vec4 a=vec4(-.5*f.x+g.x-.5*h.x,1.0-2.5*g.x+1.5*h.x,.5*f.x+2.0*g.x-1.5*h.x,-.5*g.x+.5*h.x),b=vec4(-.5*f.y+g.y-.5*h.y,1.0-2.5*g.y+1.5*h.y,.5*f.y+2.0*g.y-1.5*h.y,-.5*g.y+.5*h.y);
 ivec4 X=q.x+ivec4(-1,0,1,2),Y=q.y+ivec4(-1,0,1,2); X+=n.x*(ivec4(lessThan(X,ivec4(0)))-ivec4(greaterThanEqual(X,ivec4(n.x))));
 Y+=n.y*(ivec4(lessThan(Y,ivec4(0)))-ivec4(greaterThanEqual(Y,ivec4(n.y))));
 for(int y=0;y<4;y++) s+=b[y]*dot(a,vec4(texelFetch(tWH,ivec2(X.x,Y[y]),0).r,texelFetch(tWH,ivec2(X.y,Y[y]),0).r,texelFetch(tWH,ivec2(X.z,Y[y]),0).r,texelFetch(tWH,ivec2(X.w,Y[y]),0).r));
 return uWH.x+uWH.y*s; }
`;
// patches that slide into the next coarser ones, as in land.js. Next to the land they take over its height, and their first row of points lies under its ground or its water: no gap. The land draws
// water that is far away on its bed (lands/earth.js), so there the row goes down to the bed. DROP: how deep it lies under water; near water has points twice as far apart, and would come up behind the
// ground if it began as low. vBig: how high the waves go (WFS in land.js). The sea bed of the land does not go on: over the first kilometre all water becomes deep
const VS = PLACED + `#ifdef LAND\n${HGT}${WATER.split('\n').slice(1, 3).join('\n')}\n#endif\n` + /* glsl */`in vec2 aG; in vec4 aI; uniform vec4 uSq; uniform float uG; out vec3 vP;
out float vBig; vec3 place(){ float lv=floor(aI.w),pt=step(.25,aI.w-lv),s=aI.z/uG,st=1.0+pt; vec2 g=aG; if(pt>.5) g-=mod(g,2.0);
 vec2 w=aI.xy+g*s; float r=uFar.x*exp2(lv*${GROW}),d=length(vec3(w.x-uCam.x,uFar.y,w.y-uCam.z)); g-=mod(g,2.0*st)*clamp((d-r*.8)/(r*.2),0.0,1.0); w=aI.xy+g*s;
 vec2 c=clamp(w,uSq.xy,uSq.zw); float o=length(w-c),y=cub(w); vBig=3.0;
#ifdef LAND
 if(o<1000.0) vBig=mix(mix(1.0,3.0,smoothstep(5.0,22.0,lvl(c)-land(c,d).x)),3.0,smoothstep(0.0,1000.0,o));
 if(o<200.0){ y+=(max(land(c,d).x,lvl(c))-cub(c))*(1.0-smoothstep(0.0,200.0,o));
  if(o<.5){ vec2 m=(uSq.xy+uSq.zw)*.5; w+=sign(m-w)*step(abs(abs(w-m)-${SIDE / 2}.0),vec2(.5))*24.0; float g=land(w,d).x,l=d<1800.0?lvl(w):-1e3; y=min(y,max(g,l))-(l>g?DROP:4.0); } }
#endif
 y+=LIFT*d; vP=vec3(w.x,y,w.y); return vP; }`;
// light: shared by the ground and the houses
const LIT = HAZE + /* glsl */`uniform vec4 uWO; uniform sampler2D tWA,tWM,tWS,tWC,tNoise;
#ifndef LAND
#define uLA vec3(.075,.082,.045)
#endif
// how far out a place lies, in metres from the edge of the land
float past(vec2 p){ vec2 q=abs(p-(uSq.xy+uSq.zw)*.5)-${SIDE / 2}.0; return max(q.x,q.y); }
// the shade of the hills. Next to the land its own picture of it is finer (LSM in glsl.js). u: so much higher counts a point in the coarse one
float wsh(vec3 P,vec2 m,float u){ float o=1.0,k=1.0;
#ifdef LAND
 o=smoothstep(900.0,1400.0,past(P.xz)); if(o<1.0) k=ridge(P);
#endif
 if(o>0.0){ vec2 s=textureLod(tWS,m,0.0).rg; float w=9.0+s.g*.012; k=mix(k,smoothstep(s.r-w,s.r+w,P.y+11.0+u),o); } return k; }
// 0 on water, 1 on dry ground. a: what tWA says there. The picture has a point every 16 metres: a shore of steps, if noise did not fray it. Under a steep slope the water ends at its foot
float dry(vec2 p,vec4 a){ float w=a.w,s=min(1.0,3.0*length(a.xy*2.0-1.0)); p/=31.0; vec2 x=dFdx(p),y=dFdy(p); if(w<.02||w>.78) return w;
 return w+mix(1.1,.4,s)*(textureGrad(tNoise,p,x,y).g-.5)+s*.25; }
// as shade() in glsl.js has it for ground outside the lit window of a city. sh: sun, o: open sky, ro: roughness, sp: how much of a mirror, tr: light that comes through leaves;
// w: the share that is not the sun's
vec4 lit(vec3 P,vec3 N,vec3 V,vec3 al,float sh,float o,float ro,float sp,float tr){
 float nv=max(dot(N,V),.02),nl=dot(N,uSun),n1=max(nl,0.0),a=max(ro*ro,.002),ss=sat(sp*25.0); vec3 dm=mix(al,vec3(luma(al)),.62*uNight),L=uSunCol*(sh*gapAt(P)),H=normalize(uSun+V);
 vec3 F=(sp+(1.0-sp)*vec3(pow(1.0-max(dot(V,H),0.0),5.0)))*ss,dir=L*n1*(dm/PI*(1.0-F)+F*D_GGX(max(dot(N,H),0.0),a)*V_Smith(nv,n1,a))+L*dm/PI*tr*max(0.0,.35-.65*nl);
 vec3 amb=(irr(N)*o+uLA*(uSunCol*max(uSun.y,0.0)*sh*.34+uNight*.01)*(1.0+.25*N.y)*(1.0-.3*o))*al+uNight*vec3(.058,.082,.138)*(.3+.7*o)*dm;
 vec2 ab=envBRDF(ro,nv); vec3 s=envSample(normalize(mix(reflect(-V,N),N,a)),ro)*(sp*ab.x+ab.y)*sat(pow(nv+o,exp2(-16.0*ro-1.0))-1.0+o)*mix(1.0,sat(o*1.6+.12),ro);
 amb=amb/PI+mix(s,vec3(luma(s)),.45*ro)*ss; vec3 c=dir+amb; return vec4(c,luma(amb)/max(luma(c),1e-5)); }
`;
// the rules of the land's own ground for laying pictures: stones, crowns, parcels
const LAID = VNG + PLOT + `uniform sampler2DArray tGC,tGN; uniform sampler2D tLM; uniform vec4 uAir,uLoose,uCrop[8]; uniform float uTree; uniform vec3 uWd[3],uMean[14];
` + EARTH.slice(EARTH.indexOf('struct G{'), EARTH.indexOf('#ifdef VERGE'));
// spurs and gullies as water cuts them into a mountainside: ridges side by side that all run down the slope. p: place, one spur wide; g: which way is up.
// How high it is there, -1 to 1, and how that changes
const SPUR = /* glsl */`vec3 spur(vec2 p,vec2 g){ vec2 i=floor(p),k=vec2(-g.y,g.x)*6.2832; vec3 s=vec3(0); float w=0.0;
 for(int a=0;a<9;a++){ vec2 c=vec2(a%3-1,a/3-1),o=p-i-c-.2-.6*hash22(i+c); float e=exp(-3.2*dot(o,o)),f=dot(o,k); s+=e*vec3(cos(f),-sin(f)*k); w+=e; } return s/w; }
`;
// what shines up from deep water, lit: at the edge of the land it has the colour the land gives it, further out the one of the world's picture. A low shore throws no shadow on it
const DEEP = /* glsl */`float wetsh(vec3 P,vec2 m){ return wsh(P,m,13.0)*cloudShade(P); }
vec3 deep(vec2 p,vec3 al,float sh){
#ifdef LAND
 al=mix(uBack,al,smoothstep(0.0,4000.0,past(p)));
#endif
 return al*(.5+texture(tNoise,p/2300.0).g)/PI*(irr(vec3(0,1,0))+uSunCol*sh*max(uSun.y,0.0)); }
`;
const FS = LIT + 'uniform vec3 uSea,uBack;' + WET + LAID + DEEP + SPUR + /* glsl */`in vec3 vP; uniform vec3 uTown; uniform vec4 uWH; in float vBig;
#ifdef LAND
uniform vec4 uSnow;
#endif
void main(){ vec3 V=uCam-vP,dx=dFdx(vP),dy=dFdy(vP); float d=length(V); V/=d; vec2 p=vP.xz,m=(p+uWO.xy)/uWO.zw,px=dx.xz,pz=dy.xz;
 vec4 a=texture(tWA,m),c=vec4(0); vec3 al=texture(tWC,m).rgb,mk=texture(tWM,m).rgb,N=vec3(0,1,0);
 // up to NEAR the water is drawn by POND, which ends at .28: there the ground may not be half wet, or it would shine along every shore
 float sh=wsh(vP,m,0.0)*cloudShade(vP),wet=1.0-smoothstep(.28,mix(.30,.50,smoothstep(1400.0,1890.0,d)),dry(p,a)),out_=past(p);
#ifdef DRY
 if(wet>.5&&vP.y<${(SEA + .4).toFixed(1)}) discard; // the sea round New Meridian has a surface of its own
#endif
 if(wet<1.0){ N=vec3(a.x*2.0-1.0,0,a.y*2.0-1.0); N.y=sqrt(max(.02,1.0-dot(N,N)));
  float lum=luma(al),fp=sqrt(length(px)*length(pz)),rk=max(0.0,mk.g*2.0-1.0),fm=max(0.0,1.0-mk.g*2.0),green=smoothstep(-.02,.10,(al.g-al.r)/(lum+.004)),ro=.93,sp=.025,sn=0.0;
  float crowns=1.0-exp(-3.0*mk.r),f=mk.r,rock,sho=0.0; // crowns: how much of the ground the woods hide. The mask itself is what the land's own is: how thick they stand
  vec3 Ns=N;
  float z=smoothstep(7000.0,4500.0,d)*smoothstep(18.0,9.0,fp),far=smoothstep(17000.0,12000.0,d),rib=0.0; vec4 ns=texture(tNoise,p/430.0),nt=texture(tNoise,(p+(ns.rg-.5)*70.0)/61.0);
  rock=rk*.9*(1.0-.85*z*smoothstep(.90,.975,N.y)*smoothstep(.47,.60,nt.g*.45+nt.a*.25+.15)); // on level rock lies soil
  // a mountainside from a few kilometres off: spurs with gullies between them, small ones running into large ones
  vec2 up=-N.xz/N.y; float sl=length(up),st=smoothstep(.35,.80,sl)*smoothstep(1000.0,2600.0,d)*far;
  if(st>0.0){ vec2 k=smoothstep(vec2(60,24),vec2(30,12),vec2(max(length(dx),length(dy))))*st; vec3 u=vec3(0),v=u;
   if(k.x>0.0) u=spur(p/150.0,up/sl);
   if(k.y>0.0) v=spur(p/58.0+9.0,normalize(up+u.yz*.13));
   rib=u.x*k.x*.6+v.x*k.y*.5; N=normalize(N-N.y*vec3(u.y*.07*k.x+v.y*.06*k.y,0,u.z*.07*k.x+v.z*.06*k.y).xyz); Ns=N; al*=1.0+.30*rib; }
  // snow: the picture of the world only knows how much of it there is. It lies in patches with edges, longest in the gullies, and not on walls
  float s=sat((lum-.13)/.70)*smoothstep(-.02,.02,al.b-al.r); const vec3 SNOW=vec3(.80,.83,.88); vec3 bare=al;
  if(s>.01){ float e=mix(.35,.15,z); sn=mix(s,smoothstep(.5-e,.5+e,s+.5*(nt.b-.5)*z+.35*(ns.g-.5)-.45*rib-.5*smoothstep(.72,.45,N.y)*st),max(z,far));
   al=mix(mix(al,vec3(.13,.125,.115),min(1.0,s*1.6)),SNOW,sn); }
#ifdef LAND
  // next to the land its own rule says where snow lies (earth.js), and what is under it is what is left of the picture's colour without it
  if(uSnow.z>0.0&&out_<3000.0){ float k=smoothstep(3000.0,1500.0,out_),e=uSnow.z*smoothstep(uSnow.x-uSnow.y,uSnow.x+uSnow.y,vP.y+(ns.g-.5)*500.0+(sat(a.w*5.0-4.0)-.5)*700.0+(nt.b-.5)*160.0)*
    smoothstep(.55,.74,N.y+.12*(nt.r-.5));
   al=mix(al,mix(clamp((bare-SNOW*e)/max(1.0-e,.25),vec3(.06),vec3(.42)),SNOW,e),k); sn=mix(sn,e,k); }
#endif
  // what the land's own pictures show, as long as a pixel is not so large that nothing of them is left
  if(z>0.0){ const mat2 R=mat2(.8,.6,-.6,.8),R3=mat2(.342,.940,-.940,.342); float fw=0.0,zz=min(1.0,z*3.0); vec3 n=vec3(0);
   vec3 t=pow(abs(N),vec3(5)); t/=t.x+t.y+t.z; t=max(t-.1,0.0); t/=t.x+t.y+t.z;
   // the picture shows woods and meadows mixed: without the crowns it is the colour of the ground between them. Under trees that are drawn one by one lies what falls from them, and it is dark there
   if(f>.02){ al=mix(al,clamp((al-(uWd[0]+uWd[1])*.26*crowns)/max(1.0-crowns,.12),al*.7,al*2.0),z); lum=luma(al);
    float u=f*(1.0-smoothstep(uTree*.55,uTree*.95,d))*zz; al=mix(al,uWd[2]*(.78+3.0*min(lum,.12)),smoothstep(.06,.36,u)*.9); al*=1.0-.55*smoothstep(.15,.6,u)*smoothstep(40.0,220.0,d); }
#ifdef LAND
   // a beach of sand or of pebbles
   if(vP.y<1.6) sho=smoothstep(2.4,.5,vP.y+${(-SEA).toFixed(1)}+1.6*(nt.g-.5))*smoothstep(.76,.50,textureLod(tWA,m,uWH.z>.05?2.0:1.0).w)*z; // only where the sea is close by
   if(sho>0.0){ bool pb=uLoose.x>3.5; vec3 c=uMean[pb?4:3]; float l=luma(al)/luma(c);
    al=mix(al,c*(pb?clamp(1.3*l,.55,1.15):clamp(1.6*l,1.15,1.9)),sho*.88); rock*=1.0-sho; }
#endif
   float over=uAir.z*green*smoothstep(.40,.60,N.y+.16*(ns.g-.5)); rock=max(rock,smoothstep(.80,.60,N.y+.12*(nt.r-.5))*(1.0-over)*zz); f*=1.0-rock;
   al=mix(al,uMean[5]*(1.35*luma(al)/luma(uMean[5])),.8*rock*green*z*(1.0-sn)); // bare rock is not green
#ifdef LAND
   // the farmers' parcels go on across the edge of the land. Further out the picture of the world shows them
   Plot fd;
   if(out_<900.0&&fm>.02){ fd=plot(p); vec2 e=abs((fd.mid-uLd.xy)/uLd.z-.5); // near the edge the land itself says which of them are farmed, as if it went on in a mirror
    bool on=max(e.x,e.y)<.5114?texelFetch(tLM,ivec2(ldM(fd.mid)*${NM}.0),0).a>.5:textureLod(tWM,(fd.mid+uWO.xy)/uWO.zw,0.0).g<.34;
    if(on){ fw=(1.0-smoothstep(.38,.55,mk.r))*(1.0-rock)*smoothstep(900.0,600.0,out_)*zz; f*=1.0-fw; } }
#endif
   float scrub=over*smoothstep(.93,.80,N.y+.1*(nt.b-.5))*(1.0-f)*(1.0-rock),open=(1.0-f)*(1.0-rock)*(1.0-scrub)*(1.0-.75*fw)*(1.0-sn)*(1.0-.8*sho),gw=smoothstep(.43,.57,green+.5*(nt.b-.5));
   G b; b.r=b.o=b.n=vec3(0); b.ro=b.w=0.0; hexFlat(b,open*gw,9,p,px,pz,uAir.x); hexFlat(b,open*(1.0-gw),13,p,px,pz,uAir.x*.95); hexFlat(b,scrub,10,p,px,pz,46.0);
   if(rock>.02){ if(t.y>0.0) hexFlat(b,rock*t.y,6,p,px,pz,uAir.y); hexRock(b,rock*(1.0-.6*sn),5,vP,dx,dy,vec3(t.x,0,t.z),uAir.y*.62); }
   if(b.w>1e-4){ float iw=1.0/b.w,all=min(1.0,open+rock+scrub)*z; vec3 r=b.r*iw; r=mix(r,vec3(luma(r)),.55); al*=mix(vec3(1),r,all*(1.0-.6*sn)); n+=b.n*iw*all*1.15; }
   al*=mix(1.0,.70+.30*vng(R3*p/37.0).x+.30*vng(R*p/93.0).x,(open+scrub)*.8*z);
   // rock has ribs with dark gullies between them, of three sizes
   if(rock>.02){ vec3 u=vng(p/36.0),v=vng(R*p/15.0),w=vng(R3*p/6.3); u.x=u.x*2.0-1.0; v.x=v.x*2.0-1.0; w.x=w.x*2.0-1.0; vec3 k=smoothstep(vec3(14,6,2.6),vec3(6,2.4,1),vec3(fp))*z*rock;
    n.xz+=2.0*(sign(u.x)*u.yz*(4.2/36.0)*k.x+sign(v.x)*(v.yz*R)*(1.9/15.0)*k.y+sign(w.x)*(w.yz*R3)*(.8/6.3)*k.z);
    al*=1.0-(1.0-.5*sn)*dot(k*vec3(.18,.24,.2),smoothstep(vec3(.3),vec3(0),abs(vec3(u.x,v.x,w.x))));
    if(d<900.0&&N.y<.75) al*=1.0-.34*rock*smoothstep(.54,.70,texture(tNoise,vec2(p.x*.7+p.y*.7,vP.y*.05)/3.7).b)*smoothstep(.75,.35,N.y); }
#ifdef LAND
   if(fw>.01){ vec2 b=vec2(-fd.a.y,fd.a.x);
    crop(al,n,ro,sp,fd,fw*smoothstep(60.0,20.0,max(length(px),length(pz))),fp,length(vec2(dot(px,b),dot(pz,b))),d,nt,ns,luma(textureLod(tWC,m,3.0).rgb),vec3(1)); }
#endif
   Ns=normalize(N+n*(.95-.25*f));
   // woods too far for single trees: the crowns from above, ragged at the edges
   if(mk.r>.05&&d>uTree*.5){ vec3 g,e; hexT(10.0,p/uAir.w,px/uAir.w,pz/uAir.w,g,e); float cov=smoothstep(.03,.12,mk.r)*thick(p,smoothstep(.06,.5,mk.r))*(1.0-.9*rock),T=1.0-cov;
    float k=smoothstep(uTree*.55,uTree*.95,d)*smoothstep(T-.10,T+.10,mix(e.z*1.75,.5,smoothstep(2.0,7.0,fp))+.02)*z;
    vec3 w=mix(uWd[0],uWd[1],smoothstep(.35,.7,vng((p+vec2(900,-400))/210.0).x*.6+ns.b*.4)); al=mix(al,mix(w,al*luma(w)/max(luma(al),.004),.3)*(.82+.36*nt.b)*.52*g/uMean[10],k);
    Ns=normalize(mix(Ns,normalize(N+vec3(e.x,0,-e.y)*1.25),k)); f=max(f*z,k); } f=max(f,crowns*(1.0-z)); }
  else f=crowns;
  // from further off the edges of the woods stay edges, too: dark crowns against light meadows, as many of each as the picture has on average
  { float m=crowns*(1.0-rock)*(1.0-sn),q=(1.0-z)*far*smoothstep(.02,.12,m)*smoothstep(.98,.85,m); if(q>.01) al*=mix(1.0,mix(1.25,.60,smoothstep(-.1,.1,m-.5+(ns.g-.5)*1.3))/mix(1.25,.60,m),q); }
  float w=.75*uWet*uWet*(1.0-sn); al*=mix(1.0,.52,w); ro=mix(ro,.36,w*.8); ro=mix(ro,.62,sn);
  c=lit(vP,Ns,V,min(al,vec3(.86)),sh,a.z,ro,mix(sp,.04,w),.16*max(0.0,1.0-rock-f)*green*(1.0-sn)+.30*f*smoothstep(uTree*.6,uTree,d)); c.rgb+=uTown*mk.b*(al*1.6+.02); }
 if(wet>0.0){ sh=wetsh(vP,m); c=mix(c,vec4(seen(rough(p,uSea.x*vBig,uSea.y*wind(p,d)),vP,V,deep(p,al,sh),sh),.3),wet); }
 emit(vec4(air(vP,c.rgb,d),c.w),N,.9,vec2(0),0.0); }`;
// water nearer than NEAR, with its waves and with what stands behind it in the mirror, as the land has it (WFS in land.js). It is drawn before the ground and hides it: it lies a hair higher (LIFT),
// as the far shores do over New Meridian's own sea. An offset in depth would not do: the mirror would find the water itself, and ground seen almost edge-on would come through what lies before it
const NEAR = 1890, RIM = Math.ceil(NEAR * N0 / SIDE),
  POND = LIT + 'uniform vec3 uBack;' + WAVE + EARTH.slice(EARTH.indexOf('float wind('), EARTH.indexOf('\n', EARTH.indexOf('float wind('))) + DEEP + /* glsl */`
in vec3 vP; in float vBig; void main(){ vec3 V=uCam-vP; float d=length(V); V/=d; vec2 p=vP.xz,m=(p+uWO.xy)/uWO.zw; if(d>${NEAR}.0||dry(p,texture(tWA,m))>.28) discard;
 float sh=wetsh(vP,m); Sea w=sea(p,d,uSea.x*vBig,uSea.y*wind(p,d)); vec3 N,R; float F,sa; face(w,V,N,R,F,sa); vec4 h=ssr(vP,R,5200.0,.01+sa*.6); h.a*=smoothstep(${NEAR}.0,1600.0,d);
 vec3 c=deep(p,texture(tWC,m).rgb,sh)*(1.0-F)+mix(fogOn(vP.y,R.y,skied(R,w.v,d)),h.rgb,h.a)*(1.0+uNight)*F+glint(w,V)*sh;
 // surf on the shore of the sea, not of lakes nor on the rocks above it: crests that run up to it one behind the other. e: how near the shore is
 float e=smoothstep(.06,.42,textureLod(tWA,m,1.5).w)*smoothstep(1.5,-1.0,vP.y)*min(1.0,uSea.x*2.5)*smoothstep(${NEAR}.0,1500.0,d);
 if(e>.01){ float f=fract(uTime/(4.4+7.0*uSea.x)-e*1.6+texture(tNoise,p/97.0).r*1.7);
  c=mix(c,vec3(.26)*(irr(vec3(0,1,0))+uSunCol*sh*max(uSun.y,0.0)),foam(w,e*(.25+smoothstep(0.0,.03,f)*exp(-f*3.0)),d)*.9); }
 emit(vec4(air(vP,c,d),.25),N,.08,vec2(0),0.0); }`;

// ---- the houses: a box for each, or one for a few, and a point of light for each lamp. The numbers in them: build-world.mjs
const HOUSE = /* glsl */`in vec4 iA,iB; uniform vec4 uWO; uniform float uPx; // metres a pixel covers at a distance of one metre
vec3 foot(){ vec2 o=mod(iA.xy-uWO.xy-uCam.xz+uWO.zw*.5,uWO.zw)-uWO.zw*.5+uCam.xz; return vec3(o.x,iA.z*.05-200.0,o.y); }
vec3 tint(float v){ vec3 c=vec3(floor(v/2048.0)/31.0,mod(floor(v/32.0),64.0)/63.0,mod(v,32.0)/31.0); return c*c; }
`;
// vI: share of window, whether it is all glass, seed, height of the foot.
// A house is never smaller than a pixel, or it would be hit in one frame and missed in the next; vK: how much of that it really covers. Of the walls only the two that face the eye are drawn
const BVS = HOUSE + /* glsl */`in vec3 aP,aN; out vec3 vP; flat out vec3 vN,vC; flat out vec4 vI; flat out float vK; out vec2 vU;
vec3 place(){ vec3 f=foot(); float d=distance(f,uCam),win=mod(iB.z,256.0),a=floor(iB.z/256.0)*${(Math.PI / 256).toFixed(8)},c=cos(a),s=sin(a);
 vec2 D=uCam.xz-f.xz,q=vec2(dot(D,vec2(c,s)),dot(D,vec2(-s,c))); float k=aN.y>.5||dot(aN.xz,q)>0.0?1.0:-1.0;
 vec3 n=aN*vec3(k,1,k),z=vec3(iA.w*.25,iB.y*.0625,iB.x*.25),b=max(z,vec3(d*uPx*1.25)),p=aP*vec3(k,1,k)*b;
 z/=b; vK=z.y*(z.x+z.z)*.5; vN=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c); vP=f+vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);
 vC=tint(iB.w); vI=vec4(mod(win,128.0)/127.0,step(127.5,win),fract(dot(iA.xy,vec2(.137,.071))),f.y); vU=vec2(abs(aN.x)>.5?p.z:p.x,p.y); return vP; }`;
// uTown: light from the street, on the lower part of the walls
const BFS = LIT + /* glsl */`uniform vec3 uTown; in vec3 vP; flat in vec3 vN,vC; flat in vec4 vI; flat in float vK; in vec2 vU;
void main(){ vec3 V=uCam-vP; float d=length(V); V/=d; vec2 m=(vP.xz+uWO.xy)/uWO.zw; float up=max(vP.y-max(vI.w,0.0),0.0),top=step(.5,vN.y),open=mix(.42,1.0,smoothstep(0.0,34.0,up)),g=(1.0-top)*vI.x;
 float sh=wsh(vP,m,0.0)*cloudShade(vP)*mix(open,1.0,top);
 vec3 al=mix(vC*(1.0-vI.x*.8)+vec3(.035,.04,.045)*vI.x*.8,mix(textureLod(tWC,m,1.0).rgb,vC,.25)*(.8+.5*vI.z),top);
 vec3 c=lit(vP,vN,V,al,sh,open,.8,.03,0.0).rgb+uTown*textureLod(tWM,m,0.0).b*al*(1.0-top)*1.3*exp(-up*.07);
 if(g>0.0){ vec3 R=reflect(-V,vN),H=normalize(uSun+V); float F=mix(.05,.30,vI.y)+.6*pow(1.0-max(dot(vN,V),0.0),5.0);
  c+=(envSample(vec3(R.x,abs(R.y),R.z),.12)*open+uSunCol*sh*min(D_GGX(max(dot(vN,H),0.0),.09),30.0)*.10)*F*g; // glass
  if(uLit>.02){ vec2 w=vU/vec2(3.3,3.4),f=fwidth(w); c+=mix(vec3(1.0,.62,.31),vec3(.95,.92,.86),step(.72,hash12(floor(w*.25)+vI.z*17.0)))*(glitter(w,f,vI.z)*uLit*uPow*(.12+.30*uNight)*(.35+.65*g)); }
 }
 if(vK<.99) c=mix(lit(vP,vec3(0,1,0),V,textureLod(tWC,m,1.0).rgb,wsh(vP,m,0.0)*cloudShade(vP),1.0,.93,.025,0.0).rgb,c,vK); // the ground round it
 emit(vec4(air(vP,c,d),0.0),vN,.8,vec2(0),0.0); }`;
// a lamp is a small round glow that is laid over the picture, always some pixels wide, so it never flickers. From far away a pixel covers many of them, most of them behind houses and trees: only
// as many are drawn as there is room for, each for itself, or a city in the distance would be one blazing stripe. What the others give lies on the ground (uTown).
// A lamp with a height is the glow in the air over a whole town
const LVS = HOUSE + /* glsl */`in vec2 aG; out vec2 vU; out vec3 vP; flat out vec3 vC; uniform vec2 uGlow; uniform vec4 uSq; uniform sampler2D tWM;
vec3 place(){ vec3 f=foot(),D=f-uCam,c=tint(iB.w); float d=length(D),px=uPx*d,q=hash12(iA.xy),e=hash12(iA.yx+7.0),b=iB.x/128.0*(.30+2.4*e*e*e*e),red=step(c.g,.1); bool air=iB.y>0.0;
 float room=(max(-D.y/d,0.0)+.012)/(px*px*(textureLod(tWM,iA.xy/uWO.zw,1.0).b+.04)),see=max(max(red,float(air)),smoothstep(q*.75,q*1.1+.002,uGlow.y*room));
 vec2 own=step(uSq.xy,f.xz)*step(f.xz,uSq.zw); if(own.x*own.y>.5) see*=air?smoothstep(4000.0,9000.0,d):smoothstep(2000.0,6000.0,d)*(1.0-red);
 // the open city has lamps of its own, but not for that far
 vec2 s=air?vec2(iB.z,iB.y*.0625):vec2(px*(1.2+.35*min(b,1.5))); if(d>${REACH}.0||uGlow.x<=0.0||see<=0.0) s=vec2(0);
 D/=d; vec3 r=normalize(vec3(-D.z,0,D.x)),u=cross(r,D); vU=aG; vP=f;
 vC=c*uGlow.x*see*(air?iB.x/128.0*.05*(.4+.6*uHaze):b*.8*pow(9000.0/max(d,2500.0),.5)*mix(1.0,1.6*smoothstep(-.2,.5,sin(uTime*3.6+f.x)),red));
 return f+r*aG.x*s.x+u*aG.y*s.y-D*(air?3000.0:30.0); }`;
const LFS = HAZE + /* glsl */`in vec2 vU; in vec3 vP; flat in vec3 vC; void main(){ float r=dot(vU,vU),d=distance(vP,uCam); if(r>1.0) discard;
 oCol=vec4(vC*(exp(-r*4.5)-.011)*airy((vP-uCam)/d,vP,d).w,0); oNor=vec4(0); oVel=vec4(0); }`;

export class Horizon {
  constructor(P, id) {
    const A = this.A = P.around; this.P = P; this.id = id; if (!A) return;
    const { at, from } = PLACE[id], x0 = this.x0 = from[0], z0 = this.z0 = from[1], ox = this.ox = at[0] - x0, oz = this.oz = at[1] - z0, lean = A.lean, land = P.land, G = lean ? 32 : 64;
    this.meshes = []; this.haze = HAZY[id]; this.sq = new THREE.Vector4(x0, z0, x0 + SIDE, z0 + SIDE);
    // New Meridian has no measured country of its own, only the pictures of it
    const own = land ? land.un : { uAir: val(new THREE.Vector4(84, 78, .8, 128)), uTree: val(1), uMean: val(meanOf(P.r, 14)), uWd: val([0, 1, 2].map(() => new THREE.Vector3(.05, .06, .03))) };
    const un = this.un = { ...own, ...A.un, uAer: P.mVol.uniforms.uAer, uWO: val(new THREE.Vector4(ox, oz, W, H)), uFar: val(new THREE.Vector2(NIGH, 1)), uG: val(G), uTown: val(new THREE.Vector3()),
      uPx: val(.002), uGlow: val(new THREE.Vector2(0, lean ? 200 : 60)) };
    // ground: a grid of G x G for every patch
    const g = new THREE.InstancedBufferGeometry(), v = new Float32Array((G + 1) ** 2 * 2), ix = []; this.g = g;
    for (let j = 0, k = 0; j <= G; j++) for (let i = 0; i <= G; i++) { v[k++] = i; v[k++] = j; }
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const a = j * (G + 1) + i; ix.push(a, a + G + 1, a + 1, a + 1, a + G + 1, a + G + 2); }
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(480 * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aG', new THREE.BufferAttribute(v, 2)); g.setAttribute('aI', this.a); g.setIndex(ix); g.instanceCount = 0;
    this.add(g, surface({ vs: VS, fs: FS, uniforms: un, defines: land ? { LIFT: '0.0', DROP: '1.5' } : { LIFT: '.0004', DRY: 1 } }).main, 8.5);
    if (land) { // the same patches once more where there is water close by, with 32 x 32 of their points
      const g = this.gw = new THREE.InstancedBufferGeometry(), s = G / 32, q = []; this.aw = new THREE.InstancedBufferAttribute(new Float32Array(160 * 4), 4); this.aw.setUsage(THREE.DynamicDrawUsage);
      for (let j = 0; j < G; j += s) for (let i = 0; i < G; i += s) { const a = j * (G + 1) + i, b = a + s * (G + 1); q.push(a, b, a + s, a + s, b, b + s); }
      g.setAttribute('aG', this.g.attributes.aG); g.setAttribute('aI', this.aw); g.setIndex(q); g.instanceCount = 0;
      this.pond = this.add(g, surface({ vs: VS, fs: POND, uniforms: un, ssr: 'far', defines: { LIFT: '.0004', DROP: '.15' } }).main, 8.4);
      // which squares of the finest kind have water in them, as far out as anybody at the edge can see waves
      const w = this.wide = N0 + 2 * RIM, c = SIDE / N0; this.soak = new Uint8Array(w * w);
      for (let k = 0; k < w * w; k++) {
        const i = k % w - RIM, j = (k / w | 0) - RIM;
        if (i < 0 || j < 0 || i >= N0 || j >= N0) for (let v = 4; v < c; v += 14) for (let u = 4; u < c; u += 14) if (A.wet(at[0] + i * c + u, at[1] + j * c + v)) this.soak[k] = 1;
      }
    }
    // cities, the nearest houses first: what they hide is not drawn, and where the depth picture cannot tell two apart the first one stays. Of the city that is open only the lamps
    const cube = this.cube(), quad = new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2), bm = surface({ vs: BVS, fs: BFS, uniforms: un }).main,
      lm = surface({ vs: LVS, fs: LFS, uniforms: un }).main;
    bm.depthFunc = THREE.LessDepth;
    Object.assign(lm,
      { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    this.towns = []; const mx = at[0] + SIDE / 2, mz = at[1] + SIDE / 2;
    IDS.forEach((k, n) => {
      const B = A.boxes[n], far = i => wrap(B[i * 8] - mx, W) ** 2 + wrap(B[i * 8 + 1] - mz, H) ** 2;
      const list = Array.from({ length: B.length / 8 }, (_, i) => [far(i), i]).filter(([d]) => d < (REACH + SIDE * .7) ** 2).sort((a, b) => a[0] - b[0]);
      const make = (tall, set, m, ord) => {
        const l = list.filter(([, i]) => B[i * 8 + 3] > 0 === tall), o = new Uint16Array(l.length * 8); if (!l.length) return;
        l.forEach(([, i], k) => o.set(B.subarray(i * 8, i * 8 + 8), k * 8));
        const buf = new THREE.InstancedInterleavedBuffer(o, 8), g = new THREE.InstancedBufferGeometry(); set(g); g.instanceCount = l.length;
        g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4)); return this.add(g, m, ord);
      };
      const box = k !== id && make(true, g => { g.setAttribute('aP', cube.p); g.setAttribute('aN', cube.n); g.setIndex(cube.i); }, bm, 8.6);
      const lamp = make(false, g => { g.setAttribute('aG', quad); g.setIndex([0, 1, 2, 0, 2, 3]); }, lm, 8.8);
      // the middle of what is drawn, and how far it reaches from there
      const cx = PLACE[k].at[0] + SIDE / 2, cz = PLACE[k].at[1] + SIDE / 2; let r = 0; for (const [, i] of list) r = Math.max(r, Math.hypot(wrap(B[i * 8] - cx, W), wrap(B[i * 8 + 1] - cz, H)));
      this.towns.push({ box, lamp, x: cx - ox, z: cz - oz, r: r + 1500 });
    });
  }
  add(g, m, ord) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = ord; o.userData.one = 1; /* no small double (more/small.js) */ this.P.scene.add(o); this.meshes.push(o); return o; }
  // two walls and a roof
  cube() {
    const p = [], n = [], ix = [];
    for (const [a, b, c] of [[1, 0, 0], [0, 0, 1], [0, 1, 0]]) {
      const o = p.length / 3; ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
      for (const [s, t] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { p.push(...(b ? [s, 1, .5 - t] : a ? [.5, t, -s] : [s, t, .5])); n.push(a, b, c); }
    }
    return { p: new THREE.BufferAttribute(new Float32Array(p), 3), n: new THREE.BufferAttribute(new Float32Array(n), 3), i: ix };
  }
  // height of the ground or the water of the whole world, in the metres of this land
  height(x, z) { return this.A ? this.A.h(x + this.ox, z + this.oz) : SEA; }
  update(c) {
    const { P, A, un, g } = this; if (!A) return;
    const p = this.eye = c.position, f = this.fr ??= new THREE.Frustum(), m = this.mx ??= new THREE.Matrix4(), n = U.uNight.value, w = U.uPow.value;
    A.update(); f.setFromProjectionMatrix(m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); this.pl = f.planes; this.n = this.m = 0; U.uSq.value.copy(this.sq);
    U.uHz.value.fromArray(this.haze);
    this.alt = un.uFar.value.y = clamp(p.y - Math.max(this.height(p.x, p.z), -5), 1, 4000);
    for (const q of ROUND) this.node(LV - 1, q[0], q[1]);
    g.instanceCount = this.n; this.meshes[0].visible = this.n > 0; this.a.clearUpdateRanges(); this.a.addUpdateRange(0, this.n * 4); this.a.needsUpdate = true;
    if (this.gw) { this.gw.instanceCount = this.m; this.pond.visible = this.m > 0; this.aw.clearUpdateRanges(); this.aw.addUpdateRange(0, this.m * 4); this.aw.needsUpdate = true; }
    un.uPx.value = 2 * Math.tan(c.fov * Math.PI / 360) / Math.min(U.uRes.value.y, 1000); un.uTown.value.set(1, .56, .25).multiplyScalar(.5 * n * w);
    un.uGlow.value.x = smooth(.15, .7, n) * (.2 + .8 * w);
    for (const t of this.towns) {
      const x = p.x + wrap(t.x - p.x, W), z = p.z + wrap(t.z - p.z, H); let on = Math.hypot(x - p.x, z - p.z) < REACH + t.r;
      for (const q of f.planes) if (q.normal.x * x + q.normal.y * 100 + q.normal.z * z + q.constant < -t.r) on = false;
      if (t.box) t.box.visible = on; if (t.lamp) t.lamp.visible = on && un.uGlow.value.x > 0;
    }
  }
  // chooses the patches for this frame: small ones near the edge, larger ones further off, none out of sight; the near ones first, so that nothing is painted that they hide
  node(k, i, j) {
    const w = SIDE / N0 * 2 ** k, x = this.x0 + i * w, z = this.z0 + j * w, p = this.eye, dx = Math.max(x - p.x, 0, p.x - x - w), dz = Math.max(z - p.z, 0, p.z - z - w);
    const d = Math.sqrt(dx * dx + dz * dz + this.alt * this.alt), R = this.un.uFar.value.x; if (d > REACH + 500) return true; if (d > R * 2 ** (GROW * k)) return false;
    const M = this.A.mm[clamp(k - 2, 0, this.A.mm.length - 1)], a = M[0], b = M[1], m = M[2], c = W / m, X = x + this.ox, Z = z + this.oz; let y0 = 1e9, y1 = -1e9;
    for (let v = Math.floor(Z / c); v * c < Z + w; v++) for (let u = Math.floor(X / c); u * c < X + w; u++) {
      const q = mod(v, m * 2 / 3) * m + mod(u, m); if (a[q] < y0) y0 = a[q]; if (b[q] > y1) y1 = b[q];
    }
    if (this.P.land == null && y1 < SEA + .5) return true;
    for (const { normal: v, constant: e } of this.pl) if (v.x * (v.x > 0 ? x + w : x) + v.y * (v.y > 0 ? y1 + 9 : y0 - 9) + v.z * (v.z > 0 ? z + w : z) + e < 0) return true;
    if (!k || d > R * 2 ** (GROW * (k - 1))) { this.put(x, z, w, k); return true; }
    for (let q = 0, o = (p.x > x + w / 2 ? 1 : 0) + (p.z > z + w / 2 ? 2 : 0); q < 4; q++) {
      const a = (q ^ o) & 1, b = (q ^ o) >> 1; if (!this.node(k - 1, i * 2 + a, j * 2 + b)) this.put(x + a * w / 2, z + b * w / 2, w / 2, k + .5);
    }
    return true;
  }
  put(x, z, w, l) {
    if (this.n < 480) this.set(this.a.array, this.n++ * 4, x, z, w, l);
    if (this.gw && this.m < 160 && this.damp(x, z, w)) this.set(this.aw.array, this.m++ * 4, x, z, w, l);
  }
  set(a, k, x, z, w, l) { a[k] = x; a[k + 1] = z; a[k + 2] = w; a[k + 3] = l; }
  // whether a patch has water in it and is near enough for waves
  damp(x, z, w) {
    const p = this.eye, dx = Math.max(x - p.x, 0, p.x - x - w), dz = Math.max(z - p.z, 0, p.z - z - w), n = this.wide, c = SIDE / N0;
    if (dx * dx + dz * dz + this.alt * this.alt > NEAR * NEAR) return false;
    const i = Math.round((x - this.x0) / c) + RIM, j = Math.round((z - this.z0) / c) + RIM, m = Math.round(w / c);
    for (let v = Math.max(j, 0); v < Math.min(j + m, n); v++) for (let u = Math.max(i, 0); u < Math.min(i + m, n); u++) if (this.soak[v * n + u]) return true;
    return false;
  }
  dispose() { for (const o of this.meshes ?? []) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } this.meshes = []; }
}
// the squares of 14 km round the land, the nearest first
const ROUND = Array.from({ length: 25 }, (_, k) => [k % 5 - 2, (k / 5 | 0) - 2]).filter(([i, j]) => i || j)
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
// the haze out there: extra per metre down in the valleys, how fast it thins out with height, share of the usual haze that goes on past the first kilometres
const HAZY = { meridian: [1 / 26000, 1 / 500, .35], carillon: [1 / 16000, 1 / 260, 1], valdorne: [1 / 15000, 1 / 520, 1], hanlu: [1 / 15000, 1 / 420, 1], ravipura: [1 / 15000, 1 / 380, 1] };
