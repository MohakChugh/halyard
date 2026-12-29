// Water close up, and what comes of it: a still pool with rings and foam, a jet from a tap, a wet film on a floor, and soap bubbles that show the sky in their skin.
import * as THREE from 'three';
import { KIND } from '../../game/fx.js';
import { rng, lerp } from '../../core/util.js';
import { sin, cos, hypot } from '../../core/exact.js';
const { PI, max, min } = Math, TAU = PI * 2;

// what a wet surface gives back of the sky; k: how blurred
const SKY = 'uniform samplerCube tEnv; uniform sampler2D tNoise; vec3 sky(vec3 R,float k){ return textureLod(tEnv,vec3(R.x,max(R.y,.02),R.z),k).rgb; }\n';
const vec = (...v) => ({ value: new THREE['Vector' + v.length](...v) });
const mesh = (p, ix, more = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); for (const k in more) g.setAttribute(k, new THREE.Float32BufferAttribute(more[k], 1)); g.setIndex(ix); return g; };

// ---- a pool: position is x, how near the wall (0 to 1), z. uF: where the jet lands and how strong it is
const POOL_V = 'in vec3 position; uniform vec4 uO; out vec3 vX; out vec2 vP; out float vS,vW; void main(){ vP=position.xz; vS=position.y; float c=cos(uO.w),s=sin(uO.w); vX=uO.xyz+vec3(vP.x*c+vP.y*s,0,-vP.x*s+vP.y*c); gl_Position=projectionMatrix*viewMatrix*vec4(vX,1); vW=gl_Position.w; }';
const POOL_F = SKY + `in vec3 vX; in vec2 vP; in float vS,vW; uniform vec4 uO,uF; void main(){
 vec3 V=normalize(cameraPosition-vX); vec2 q=vP-uF.xy; float d=length(q),t=uTime,w=exp(-d*.15)*uF.z,k=soft(vW,.03);
 vec2 g=q/max(d,.05)*cos(d*3.4-t*7.0)*w*.24+(texture(tNoise,vP*.061+t*vec2(.013,.009)).rg-.5)*.15+(texture(tNoise,vP*.19-t*vec2(.021,.014)).gb-.5)*.09; g*=smoothstep(90.0,14.0,vW)*.8+.2;
 float c=cos(uO.w),s=sin(uO.w); vec3 N=normalize(vec3(-(g.x*c+g.y*s),1,-(-g.x*s+g.y*c))),R=reflect(-V,N); float f=.03+.97*pow(1.0-sat(dot(N,V)),5.0);
 float a=texture(tNoise,vP*.055+g*.22+t*.004).r,b=texture(tNoise,vP*.83+g*.1).g,e=smoothstep(.60,.80,a+.34*smoothstep(.74,1.0,vS)+.50*exp(-d*.62)*uF.z+.16*(b-.5))*(.50+.50*b);
 float n=abs(texture(tNoise,vP*.12+t*.013+g*.2).r-texture(tNoise,vP*.12-t*.017+.37).g),net=pow(1.0-min(1.0,n*3.2),7.0);
 vec3 o3=sky(R,.8)*f*(1.0-e)+uSunL*(vec3(.60,.65,.66)*e+vec3(.55,.9,.85)*net*.10*(1.0-e)*(1.0-f))+uSunL*min(8.0,pow(sat(dot(R,uSun)),1400.0)*60.0)*(1.0-e);
 o=vec4(o3*k,(f*(1.0-e)+e)*k); }`;
// line(i, share): the outline of the pool as x, z; n: how many corners
export function pool(G, [x, y, z, yaw], line, n, jet = [0, 0, 0]) {
  const S = [.02, .3, .55, .75, .88, .96, 1], p = [], ix = []; S.forEach((s, j) => { for (let i = 0; i < n; i++) { const [a, b] = line(i / n * TAU, s); p.push(a, s, b); if (j) { const o = (j - 1) * n, e = (i + 1) % n; ix.push(o + i, o + e, o + n + i, o + e, o + n + e, o + n + i); } } });
  return G.fx.mk(mesh(p, ix), POOL_V, POOL_F, { uO: vec(x, y, z, yaw), uF: vec(...jet, 0) });
}

// ---- a jet that falls from a tap: a column that gets thinner and starts to turn. uF: radius above and below, height, how open the tap is
const JET_V = 'in vec3 position; uniform vec3 uO; uniform vec4 uF; out vec3 vX,vN; out vec2 vQ; out float vW; void main(){ float a=position.x*6.2831853,v=position.y,r=mix(uF.x,uF.y,sqrt(v))*(1.0+.05*sin(a*3.0+v*11.0-uTime*13.0)+.035*sin(a*5.0-v*17.0-uTime*21.0))*uF.w; vN=vec3(cos(a),0,sin(a)); vX=uO+vec3(0,-v*uF.z,0)+vN*r; vQ=vec2(position.x,v); gl_Position=projectionMatrix*viewMatrix*vec4(vX,1); vW=gl_Position.w; }';
const JET_F = SKY + `in vec3 vX,vN; in vec2 vQ; in float vW; uniform vec4 uF; void main(){ vec3 V=normalize(cameraPosition-vX); float h=vQ.y*uF.z,t=sqrt(vQ.y+.02);
 float n=texture(tNoise,vec2(vQ.x*1.0,t*.55-uTime*.55)).r,m=texture(tNoise,vec2(vQ.x*3.0+.3,t*1.3-uTime*1.25)).g,s=smoothstep(.40,.72,n*.55+m*.5+.10*vQ.y); vec3 N=normalize(vN+vec3(n-.5,(m-.5)*.6,.5-m)*.9); float f=.04+.96*pow(1.0-abs(dot(N,V)),2.6);
 float a=sat(.10+.60*f+.62*s)*soft(vW,.10)*smoothstep(0.0,.03,vQ.y); vec3 c=sky(reflect(-V,N),2.0)*(.25+.75*f)*.9+uSunL*vec3(.72,.84,.88)*(.05+.62*s*s); o=vec4(c*a,a*.9); }`;
export function jet(G, [x, y, z], r0, r1, h) { const p = [], ix = [], n = 28, m = 14; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { p.push(i / n, j / m, 0); if (i < n && j < m) { const o = j * (n + 1) + i; ix.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } } return G.fx.mk(mesh(p, ix), JET_V, JET_F, { uO: vec(x, y, z), uF: vec(r0, r1, h, 1) }); }

// ---- a wet film: flat patches on the ground, darker than the floor and with the sky in them. L: outlines [[x, z] ...] in the world, y: just above the floor
const WET_V = 'in vec3 position; in float aE; out vec3 vX; out float vE,vW; void main(){ vX=position; vE=aE; gl_Position=projectionMatrix*viewMatrix*vec4(vX,1); vW=gl_Position.w; }';
const WET_F = SKY + `in vec3 vX; in float vE,vW; void main(){ float n=texture(tNoise,vX.xz*.33).r,a=smoothstep(.12,.34,vE+(n-.5)*.5)*soft(vW,.02)*smoothstep(150.0,90.0,vW); vec3 V=normalize(cameraPosition-vX); vec2 g=(texture(tNoise,vX.xz*.5+uTime*.01).gb-.5)*.03; vec3 N=normalize(vec3(g.x,1,g.y)); float f=.04+.96*pow(1.0-sat(dot(N,V)),4.0); o=vec4(sky(reflect(-V,N),1.0)*f*a,(.30*(1.0-f)+f)*a); }`;
export function film(G, L, y) { const p = [], e = [], ix = []; for (const q of L) { let x = 0, z = 0; for (const [a, b] of q) { x += a / q.length; z += b / q.length; } const o = e.length, n = q.length; p.push(x, y, z); e.push(1); for (const [k, w] of [[.7, 1], [1, 0]]) for (const [a, b] of q) { p.push(lerp(x, a, k), y, lerp(z, b, k)); e.push(w); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(o, o + 1 + i, o + 1 + j, o + 1 + i, o + 1 + n + i, o + 1 + j, o + 1 + j, o + 1 + n + i, o + 1 + n + j); } } return G.fx.mk(mesh(p, ix, { aE: e }), WET_V, WET_F); }
// a round puddle, not quite round
export const puddle = (x, z, r, seed = 1, n = 18) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = r * (1 + .22 * sin(a * 2 + seed) + .13 * sin(a * 3 + seed * 2.7) + .07 * sin(a * 5 + seed * 5.1)); return [x + cos(a) * k, z + sin(a) * k]; });

// ---- soap bubbles. Their skin is as thin as light is long, so every thickness has its own colour; it runs down and gets thinner on top. iA: middle and radius, iB: seed, strength, what it is (0 a bubble, 1 the skin in a ring that stands across x), wobble
const SOAP_V = 'in vec3 position; in vec4 iA,iB; out vec2 vQ; out float vW; flat out vec4 vB; out vec3 vX; void main(){ vQ=position.xy; vB=iB; vec3 w; if(iB.z>.5) w=iA.xyz+vec3(sin(iB.w),0,cos(iB.w))*position.x*iA.w+vec3(0,position.y*iA.w,0); else { vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),T=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); float k=1.0+iB.w*.05*sin(uTime*5.0+iB.x*40.0); w=iA.xyz+(R*position.x*k+T*position.y/k)*iA.w; } vX=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1); vW=gl_Position.w; }';
const SOAP_F = SKY + `uniform mat4 viewMatrix; in vec2 vQ; in float vW; flat in vec4 vB; in vec3 vX; vec3 skin(float nm,float c){ return .5-.5*cos(6.2831853*2.66*nm*c/vec3(640.0,535.0,455.0)); }
void main(){ float r=length(vQ); if(r>1.0) discard; vec3 V=normalize(cameraPosition-vX),R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),T=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); float flatly=step(.5,vB.z),c=mix(sqrt(max(0.0,1.0-r*r)),.8,flatly),f=pow(1.0-c,2.2);
 vec2 q=vQ*.17+vB.x*vec2(3.7,9.1); vec2 d=(texture(tNoise,q+uTime*vec2(.006,.011)).rg-.5)*.55; float s=texture(tNoise,q*1.7+d-uTime*vec2(.0,.016)).r;
 float nm=120.0+430.0*(.5-.42*vQ.y)+(s-.5)*420.0; vec3 col=mix(vec3(.62),skin(nm,sqrt(1.0-(1.0-c*c)*.565)),.82);
 vec3 N=normalize(R*vQ.x+T*vQ.y+V*c); vec3 a3=sky(reflect(-V,N),1.5),b3=sky(reflect(-V,normalize(-R*vQ.x-T*vQ.y+V*c)),2.5); float e=smoothstep(1.0,.985,r)*vB.y*soft(vW,.08);
 float a=mix(.05+.62*f,.20+.18*s,flatly); vec2 h=vQ-vec2(-.40,.50),l=vQ-vec2(.36,-.52); float w=smoothstep(.20,.07,length(h*mat2(.8,-.6,.6,.8)*vec2(.8,1.9))),v=smoothstep(.16,.05,length(l*mat2(.8,-.6,.6,.8)*vec2(.8,1.9)));
 vec3 o3=col*(a3*(a+.05)*1.35+b3*a*.5+uSunL*a*.16)+(uSunL*.55+a3*.5)*(w*.55+v*.22)*(1.0-flatly); o=vec4(o3*e,a*.22*e); }`;
export class Bubbles {
  constructor(G, cap = 48) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const b = this.b = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 8), 8); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.instanceCount = 0;
    Object.assign(this, { G, g, cap, m: G.fx.mk(g, SOAP_V, SOAP_F), all: [], fix: [], R: rng(2718) }); this.m.visible = false;
  }
  // one that flies: v: where it goes at first, life in seconds
  add(x, y, z, r, vx = 0, vy = .3, vz = 0, life = 9) { if (this.all.length < this.cap - 6) this.all.push({ x, y, z, r, R: r, vx, vy, vz, t: 0, life, s: this.R() }); }
  // drops fly where the skin was, and it says so
  pop(o, loud = .5) { const { G } = this, n = min(26, 5 + o.r * 12 | 0); for (let i = 0; i < n; i++) { const a = this.R() * TAU, e = this.R() * 2 - 1, k = (1 - e * e) ** .5, v = 1.2 + this.R() * 2; G.fx.add(KIND.DROP, o.x + cos(a) * k * o.r, o.y + e * o.r, o.z + sin(a) * k * o.r, cos(a) * k * v, e * v + .8, sin(a) * k * v, .016 + this.R() * .02, .5 + this.R() * .4, [.8, .88, .9], .6, { g: 7 }); } G.audio.note('chime', 1500 - min(900, o.r * 500) + this.R() * 200, .12, { v: loud, at: o }); }
  // wind: [x, z]. The hero's fingers are enough
  update(dt, wind = [.5, .2]) {
    const { G, all, b } = this, p = G.S.p, a = b.array; let n = 0; const put = (x, y, z, r, s, k, what, w) => { const o = n++ * 8; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = r; a[o + 4] = s; a[o + 5] = k; a[o + 6] = what; a[o + 7] = w; };
    for (let i = all.length; i--;) { const o = all[i]; o.t += dt; const k = min(1, dt * .8); o.vx += (wind[0] + .35 * sin(o.t * 1.3 + o.s * 30) - o.vx) * k; o.vz += (wind[1] + .35 * cos(o.t * 1.1 + o.s * 50) - o.vz) * k; o.vy += (.34 + .22 * sin(o.t * .9 + o.s * 20) - o.vy) * k; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.r = o.R * min(1, .3 + o.t * 1.6);
      const d = hypot(o.x - p.x, o.y - p.y - .1, o.z - p.z), touch = d < o.r + .55 && o.t > .7; if (o.t > o.life || touch) { this.pop(o, touch ? .5 : .12); all.splice(i, 1); continue; } put(o.x, o.y, o.z, o.r, o.s, min(1, o.t * 3), 0, 1); }
    for (const o of this.fix) if (o.r > .02) put(o.x, o.y, o.z, o.r, o.s ?? .3, o.k ?? 1, o.what ?? 0, o.w ?? 1);
    this.g.instanceCount = n; this.m.visible = n > 0; b.needsUpdate = true; void max;
  }
  // nobody is near
  rest() { this.all.length = 0; this.g.instanceCount = 0; this.m.visible = false; }
}
