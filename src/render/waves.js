// Water that moves the way water does. Eighty waves, from sixty metres long down to a hand's breadth, run over two square tiles, each as fast as its length makes it. The tiles are drawn anew every frame; their smaller copies know how rough the waves were that no longer fit into a pixel, so far water turns dull and streaky instead of flickering. A third picture follows the camera and keeps what boats and low flyers do to the surface.
import * as THREE from 'three'; import { U, u } from './glsl.js'; import { mat, blit, rt, HF } from './pass.js'; import { rng } from '../core/util.js';
const SIZE = [61, 7.3], COUNT = [36, 44], TAU = Math.PI * 2, C = .7986, S = .6018, PEAK = 17, LIFT = 12, SHIPS = 8, STEP = 1 / 60; // LIFT: the longest waves, the ones that move a boat
u('tWv', null); u('tWk', null); u('uSea', new THREE.Vector3(.4, .9, 0)); /* how high the waves go from trough to crest in metres, how strong the ripples are, how much of it breaks */ u('uWk', new THREE.Vector4()); u('uDisc', 1); /* how clearly the sun's disc shows through the clouds */
// what needs no picture of the waves
export const FACE = /* glsl */`uniform float uDisc; const mat2 WR=mat2(${C},${S},-${S},${C});
struct Sea{ vec2 s; float v,h,foam,lace; }; // slope; how much the waves too small for this pixel would add to it; height; foam, and the web it hangs in
// gusts: dark patches of rough water that wander over it. They come in three sizes, turned and shifted against each other, or one would see from high up that they stand in rows
float gusts(vec2 p){ p+=(textureLod(tNoise,p/5300.0,4.0).rb-.5)*700.0; vec2 q=WR*p; return smoothstep(.38,.62,texture(tNoise,p/590.0+uTime*.0019).g*.36+texture(tNoise,q/1930.0+uTime*.0006).r*.40+texture(tNoise,q/143.0-uTime*.0045).r*.24); }
// the slope the eye sees, where it mirrors (R) and how much (F): waves that face the eye hide the ones that turn away
void face(Sea w,vec3 V,out vec3 N,out vec3 R,out float F,out float sa){ float l=max(length(V.xz),1e-4); vec2 h=V.xz/l; sa=sqrt(w.v*.5); vec2 j=vec2(ign(gl_FragCoord.xy+17.0),ign(gl_FragCoord.yx*1.3+3.0))*2.0-1.0,n=-w.s+h*w.v*.5/sqrt(V.y*V.y+.32*w.v)+(h*j.x+vec2(-h.y,h.x)*j.y)*sa; float k=dot(n,V.xz)+V.y-.03; if(k<0.0) n-=h*k/l;
 N=normalize(vec3(n.x,1,n.y)); float nv=clamp(dot(N,V),.02,1.0); F=.02+.98*pow(1.0-nv,5.0*exp(-2.69*sa))/(1.0+22.7*pow(sa,1.5)); R=reflect(-V,N); F*=1.0-.9*smoothstep(.12,.50,-R.y); /* the steep back of a wave mirrors water, not the sky */ R.y=abs(R.y)+.003; R=normalize(R); }
// the sun on it: how many of the waves in this pixel stand just so
vec3 glint(Sea w,vec3 V){ vec3 H=normalize(uSun+V); vec2 q=-H.xz/max(H.y,.08)-w.s; float v=w.v+.00006,y=H.y*H.y; return uSunCol*uDisc*min(exp(-dot(q,q)/v)/(PI*v*4.0*max(y*y,.001)*sqrt(V.y*V.y+.08*v)),260.0)*(.02+.98*pow(1.0-max(dot(V,H),0.0),5.0)); }
// so far away that no wave can be told from the next one: only how rough they all make the water, which is what the smallest copies of the pictures in sea() say
Sea rough(vec2 p,float big,float rip){ rip*=(.55+1.05*gusts(p))*(1.0+.7*uRain); return Sea(vec2(0),.0263*big*big+.0258*rip*rip+.0003,0.0,0.0,0.0); }
// what it mirrors besides what ssr() finds: near water also the clear sky itself. The ground of a land, which draws far water, has no room for that picture (17 are one too many)
vec3 skied(vec3 R,float v,float d){ vec3 c=envSample(R,pow(v+.0004,.25));
#ifdef WAVES
 c=mix(c,skyGas(R),smoothstep(.10,.30,R.y)*.5*smoothstep(1890.0,1600.0,d));
#endif
 return c; }
// all the light that comes from such water. body: what shines up from below
vec3 seen(Sea w,vec3 P,vec3 V,vec3 body,float sh){ vec3 N,R; float F,sa; face(w,V,N,R,F,sa); return body*(1.0-F)+fogOn(P.y,R.y,skied(R,w.v,distance(P,uCam)))*(1.0+uNight)*F+glint(w,V)*sh; }
`;
export const WAVE = /* glsl */`
#define WAVES
uniform mediump sampler2DArray tWv; uniform sampler2D tWk; uniform vec3 uSea; uniform vec4 uWk; ${FACE}
vec2 ring(vec2 p){ vec2 i=floor(p); vec3 h=hash32(i); float t=fract(uTime*1.3+h.z); vec2 f=fract(p)-(.3+.4*h.xy); float r=length(f)-t*.42; return f*sin(r*70.0)*exp(-abs(r)*26.0)*(1.0-t); }
Sea sea(vec2 p,float d,float big,float rip){ Sea w; vec2 q=WR*p; vec4 a=texture(tWv,vec3(p/${SIZE[0]}.0,0),uMip.x),b=texture(tWv,vec3(q/${SIZE[0]}.0+.37,0),uMip.x),c=texture(tWv,vec3(p/${SIZE[1]},1),uMip.x),e=texture(tWv,vec3(q/9.7+.21,1),uMip.x);
 float gu=gusts(p); rip*=(.55+1.05*gu)*(1.0+.7*uRain);
 w.s=(a.xy+b.xy*WR)*big+(c.xy+e.xy*WR)*rip; w.v=max(a.z+b.z-dot(a.xy,a.xy)-dot(b.xy,b.xy),0.0)*big*big+max(c.z+e.z-dot(c.xy,c.xy)-dot(e.xy,e.xy),0.0)*rip*rip+.0003+.0010*rip*rip; w.h=(a.w+b.w)*big; w.lace=max(c.w,e.w*.8); w.foam=smoothstep(1.7,3.2,(a.w+b.w)*4.0)*min(uSea.z+uRain*.3,.6)*(.4+gu);
 float fa=smoothstep(9.0,38.0,d); w.v+=.005*rip*rip*fa; if(fa<1.0){ const mat2 M=mat2(.362,.932,-.932,.362); vec4 m=texture(tWv,vec3(M*p/1.31+vec2(uTime*.07,0),1),uMip.x); float n=rip*.8*(1.0-fa); w.s+=m.xy*M*n; w.v+=max(m.z-dot(m.xy,m.xy),0.0)*n*n; } /* close by, ripples a finger long */
 if(uRain>.05&&d<45.0){ vec2 r=ring(p*3.2)+ring(p*2.3+.5); w.s-=r*2.0*uRain*(1.0-smoothstep(15.0,45.0,d)); }
 if(uWk.w>0.0){ vec2 k=(p-uWk.xy)*uWk.z,m=abs(k-.5); if(max(m.x,m.y)<.49){ float n=uWk.w; vec4 o=textureLod(tWk,k,0.0); w.s+=vec2(textureLod(tWk,k+vec2(n,0),0.0).r-textureLod(tWk,k-vec2(n,0),0.0).r,textureLod(tWk,k+vec2(0,n),0.0).r-textureLod(tWk,k-vec2(0,n),0.0).r)*uWk.z/n; w.foam+=o.b; } }
 return w; }
// a crest with the sun behind it lets some light through
float glow(Sea w,vec3 V){ return sat(w.h*2.5/(uSea.x+.05))*pow(sat(-dot(V.xz,uSun.xz)/(length(uSun.xz)*length(V.xz)+1e-3)),3.0)*sat(1.0-uSun.y*1.3)*2.5; }
float foam(Sea w,float a,float d){ float f=smoothstep(1.0-a,1.35-a,w.lace)*mix(.66,1.0,smoothstep(.08,.60,w.lace)); /* bubbles are seen in the thickest of it */ return mix(f,sat(a)*sat(a)*.8,smoothstep(40.0,160.0,d))*step(.01,a); }
`;
const TILE = `uniform vec4 uW[N]; uniform sampler2D tLace; uniform float uL; out vec4 o; void main(){ vec2 p=vUv,g=vec2(0),D=vec2(0); float h=0.0,c=0.0;
#ifdef FULL
 for(int i=0;i<N;i++){ vec4 w=uW[i]; D+=w.xy*inversesqrt(dot(w.xy,w.xy))*w.z*sin(dot(w.xy,p)*6.283185+w.w); } p+=D/uL; // water goes round in circles under a wave: that makes crests narrow and troughs wide
#endif
 for(int i=0;i<N;i++){ vec4 w=uW[i]; float f=dot(w.xy,p)*6.283185+w.w,a=w.z*cos(f); h+=a; g-=w.xy*w.z*sin(f); c+=length(w.xy)*a; } g*=6.283185/uL;
#ifdef FULL
 g/=max(1.0-c*6.283185/uL,.35);
#endif
 o=vec4(g,dot(g,g),uL>20.0?h:texture(tLace,p+g*.02).r); }`;
// a web of foam: the walls between bubbles of three sizes
const LACE = `out vec4 o; float web(vec2 p,float n,float s){ vec2 q=p*n,i=floor(q),f=q-i; float a=9.0,b=9.0; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 e=vec2(x,y),h=hash22(mod(i+e,n)+s*31.0); float d=length(e+h-f); b=min(b,max(a,d)); a=min(a,d); } return b-a; }
void main(){ vec2 p=vUv+vec2(sin(vUv.y*12.566+1.0)+.5*sin(vUv.y*31.416),sin(vUv.x*12.566)+.5*sin(vUv.x*25.133+2.0))*.018; o=vec4((1.0-smoothstep(.0,.42,web(p,6.0,1.0)))*.52+(1.0-smoothstep(.0,.45,web(p,14.0,2.0)))*.34+(1.0-smoothstep(.0,.55,web(p,37.0,3.0)))*.22); }`;
const WAKE = `uniform sampler2D tS; uniform ivec2 uOff; uniform vec4 uB[${SHIPS}],uC[${SHIPS}]; uniform float uK,uFade; out vec4 o; vec4 T(ivec2 p){ return texelFetch(tS,clamp(p,ivec2(0),textureSize(tS,0)-1),0); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy)+uOff; vec2 s=vec2(textureSize(tS,0)),z=min(gl_FragCoord.xy,s-gl_FragCoord.xy); vec4 c=T(p),a=T(p+ivec2(1,0))+T(p-ivec2(1,0))+T(p+ivec2(0,1))+T(p-ivec2(0,1)),b=T(p+ivec2(1,1))+T(p-ivec2(1,1))+T(p+ivec2(1,-1))+T(p-ivec2(1,-1));
 float h=c.r+(c.r-c.g)*.992+uK*(a.r*4.0+b.r-20.0*c.r)/6.0+.02*(a.r*.25-c.r),f=mix(c.b,a.b*.25,.10)*uFade,was=c.r;
 for(int i=0;i<${SHIPS};i++){ vec2 v=gl_FragCoord.xy-uB[i].xy,e=uB[i].zw; float t=clamp(dot(v,e)/max(dot(e,e),.01),-1.0,1.0),q=length(v-e*t)/max(uC[i].x,.01); q=max(0.0,1.0-q*q); h=mix(h,-uC[i].y*(t<-.5?.55:1.0),min(1.0,q*1.6)); if(uC[i].z<0.0) was=mix(was,-uC[i].y,min(1.0,q*1.6)); f=max(f,min(1.0,q*2.0)*(uC[i].z*step(t,-.7)+uC[i].w)); }
 float m=smoothstep(1.0,24.0,min(z.x,z.y)); o=vec4(h*m,was*m,f*m,0); }`;
const ZOOM = 'uniform sampler2D tS; uniform vec3 uZ; out vec4 o; void main(){ vec2 u=vUv*uZ.z+uZ.xy,m=abs(u-.5); o=max(m.x,m.y)<.5?textureLod(tS,u,0.0):vec4(0); }'; /* from high up the picture is four times as wide */
const waves = i => { const R = rng(71 + i), L = SIZE[i], n = COUNT[i], [a, b] = i ? [2, 33] : [1, 17], seen = new Set(), l = []; for (let t = 0; l.length < n; t++) { const m = a * (b / a) ** ((l.length + R()) / n) * (1 + t * .02), d = .7 + (R() + R() + R() - 1.5) * (i ? 1.9 : .95), x = Math.round(m * Math.cos(d)), z = Math.round(m * Math.sin(d)), q = x * 99 + z; if (!q || seen.has(q) || seen.has(-q)) continue; seen.add(q); t = 0; const k = TAU * Math.hypot(x, z) / L; l.push({ x, z, k, a: Math.exp(i ? 0 : -.7 * (TAU / PEAK / k) ** 2) / k, w: Math.sqrt(9.81 * k + 7.3e-5 * k ** 3), f: R() * TAU }); }
  // the long ones are measured by their height (a quarter of a metre both ways is a sea one metre high), the short ones by their slope
  const e = l.reduce((s, w) => s + (i ? w.a * w.k : w.a) ** 2, 0), g = Math.sqrt((i ? .020 : .0625) / e); for (const w of l) w.a *= g; return l; };
const LONG = waves(0).sort((a, b) => b.a - a.a).slice(0, LIFT);
// how high the water stands at a place, and which way it leans: what a boat feels. big: height of the waves there, in metres
export const swell = (x, z, big) => { const T = U.uTime.value, L = SIZE[0], X = C * x - S * z, Z = S * x + C * z, o = { y: 0, x: 0, z: 0 }; for (const w of LONG) for (const r of [0, 1]) { const f = (r ? w.x * (X / L + .37) + w.z * (Z / L + .37) : (w.x * x + w.z * z) / L) * TAU + w.f - w.w * T, s = -Math.sin(f) * w.a * TAU / L; o.y += w.a * Math.cos(f); o.x += s * (r ? C * w.x + S * w.z : w.x); o.z += s * (r ? C * w.z - S * w.x : w.z); } o.y *= big; o.x *= big; o.z *= big; return o; };
export class Waves {
  constructor(lean) { const s = lean ? 128 : 256, t = this.rt = new THREE.WebGLArrayRenderTarget(s, s, 2, { ...HF, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: lean ? 2 : 6 }); U.tWv.value = t.texture; this.lace = rt(256, 256, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.mL = mat(LACE); this.l = [waves(0), waves(1)];
    this.m = this.l.map((l, i) => mat(TILE, { uW: { value: l.map(w => new THREE.Vector4(w.x, w.z, w.a, 0)) }, tLace: { value: this.lace.texture }, uL: { value: SIZE[i] } }, { defines: { N: l.length, ...(lean ? {} : { FULL: 1 }) } })); 
    this.n = lean ? 256 : 512; this.d0 = this.d = lean ? .8 : .5; this.sim = [0, 1].map(() => rt(this.n, this.n, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); const V = () => Array.from({ length: SHIPS }, () => new THREE.Vector4()); this.w = mat(WAKE, { tS: { value: null }, uOff: { value: new THREE.Vector2() }, uB: { value: V() }, uC: { value: V() }, uK: { value: (5.5 * STEP / this.d) ** 2 }, uFade: { value: 1 } }); this.o = [0, 0]; this.z = mat(ZOOM, { tS: { value: null }, uZ: { value: new THREE.Vector3() } }); this.src = []; this.once = []; this.acc = this.left = 0; }
  // a hull (or someone flying low) presses the water down: where, which way, half length, half width, how deep, foam behind it, foam all round
  press(x, z, yaw, L, W, deep, tail, all = 0) { this.src.push([x, z, yaw, L, W, deep, tail, all]); }
  // something falls in, once: the hole is there at rest and closes by itself. (press() for a single frame would push harder the more frames there are in a second)
  drop(x, z, W, deep, all = 0) { this.once.push([x, z, 0, 0, W, deep, -1, all]); }
  draw(r, dt, c) { const T = U.uTime.value, e = c.matrixWorld.elements, f = Math.hypot(e[8], e[10]) || 1, cam = { x: e[12] - e[8] / f * this.n * this.d * .27, z: e[14] - e[10] / f * this.n * this.d * .27 }; if (!this.done) { blit(r, this.mL, this.lace); this.done = 1; } this.m.forEach((m, i) => { const v = m.uniforms.uW.value; this.l[i].forEach((w, j) => { v[j].w = (w.f - w.w * T) % TAU; }); this.rt.texture.generateMipmaps = !!i; blit(r, m, this.rt, i); });
    // the picture of the wakes is only kept up while there is something in it
    const A = [...this.once, ...this.src.splice(0)].map(s => [...s, Math.hypot(s[0] - cam.x, s[1] - cam.z) - s[3]]).filter(s => s[8] < this.n * this.d * .45).sort((a, b) => a[8] - b[8]).slice(0, SHIPS); if (A.length) this.left = 22; if (!(this.left > 0)) { U.uWk.value.w = 0; return; } this.left -= dt; this.acc = Math.min(this.acc + dt, STEP * 3); const u = this.w.uniforms, { n } = this, far = e[13] > (this.d > this.d0 ? 50 : 80) ? this.d0 * 4 : this.d0; if (far !== this.d) { const k = far / this.d, X = Math.round(cam.x / far) - n / 2, Z = Math.round(cam.z / far) - n / 2; this.z.uniforms.tS.value = this.sim[0].texture; this.z.uniforms.uZ.value.set((X * far - this.o[0] * this.d) / (n * this.d), (Z * far - this.o[1] * this.d) / (n * this.d), k); blit(r, this.z, this.sim[1]); this.sim.reverse(); this.o = [X, Z]; this.d = far; u.uK.value = (5.5 * STEP / far) ** 2; } const { d } = this, at = [Math.round(cam.x / d) - n / 2, Math.round(cam.z / d) - n / 2];
    for (; this.acc >= STEP; this.acc -= STEP) { u.uOff.value.set(at[0] - this.o[0], at[1] - this.o[1]); this.o = at; for (let i = 0; i < SHIPS; i++) { const s = A[i]; if (!s || s[6] < 0 && !this.once.length) { u.uC.value[i].set(0, 0, 0, 0); continue; } const l = Math.max(0, s[3] - s[4] * .6) / d; u.uB.value[i].set(s[0] / d - at[0], s[1] / d - at[1], Math.sin(s[2]) * l, Math.cos(s[2]) * l); u.uC.value[i].set(Math.max(1.6, s[4] / d), s[5], s[6], s[7]); } u.tS.value = this.sim[0].texture; u.uFade.value = Math.exp(-STEP / 5.5); blit(r, this.w, this.sim[1]); this.sim.reverse(); this.once.length = 0; }
    U.tWk.value = this.sim[0].texture; U.uWk.value.set(this.o[0] * d, this.o[1] * d, 1 / (n * d), 1 / n); }
}
