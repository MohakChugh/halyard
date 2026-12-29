// Hot-air balloons: envelopes sewn from strips of thin cloth that the sun shines through and the burner lights from inside,
// special shapes made of the same cloth (a moon in a nightcap, a cow, a strawberry), the flame, and the numbers that move them.
import * as THREE from 'three';
import { surface } from '../../render/mats.js';
import { coat } from './valdorne_kit.js';
import { lerp, smooth, clamp } from '../../core/util.js';
import { sin, cos, hypot } from '../../core/exact.js';
import { TAU, add, sub, cross, nrm, mix, curve } from './valdorne_fine.js';

// what a panel can have printed on it
export const PRINT = { plain: 0, dots: 1, stripes: 2, check: 3, flowers: 4, zigzag: 5, seed: 6, star: 7, moon: 8, cow: 9, muzzle: 10 };
const VS = /* glsl */`in vec3 position; in vec4 aN,aC; uniform vec3 uAt,uWas; uniform vec2 uTurn; uniform vec4 uAir; out vec3 vP,vN,vL,vM; out vec4 vC,vA,vB; out float vR;
vec3 turn(vec3 v){ return vec3(v.x*uTurn.x+v.z*uTurn.y,v.y,-v.x*uTurn.y+v.z*uTurn.x); }
/* uAir: how far the top sways, how much the cloth ripples, a number of its own, 1 for one that lies on the ground */
vec3 place(){ vL=position; vM=aN.xyz; vC=aC; vR=aN.w; vec3 p=position; float t=uTime+uAir.z*7.0,h=clamp((p.y-3.0)/21.0,0.0,1.0);
 if(uAir.w<.5){ float a=atan(p.z,p.x),low=1.0-smoothstep(3.6,12.0,p.y); p+=aN.xyz*uAir.y*(low*(.055*sin(p.y*2.3-t*5.1+a*3.0)+.035*sin(p.y*4.1-t*8.3-a*5.0))+.02*sin(p.y*.8-t*1.3+a*2.0));
  p.xz+=vec2(sin(t*.43)+.5*sin(t*.91+1.0),cos(t*.37)+.5*sin(t*.77+2.0))*uAir.x*h*h*(3.0-2.0*h); }
 else p+=aN.xyz*uAir.y*smoothstep(.3,2.5,p.y)*(.10*sin(p.z*.7+t*1.9)+.05*sin(p.z*1.9+p.x*.8+t*3.7));
 vN=turn(aN.xyz); vP=turn(p)+uAt; vA=uVP*vec4(vP,1.0); vB=uPrevVP*vec4(vP-mix(uAt-uWas,vec3(0),uStill),1.0); return vP; }`;
const FS = /* glsl */`in vec3 vP,vN,vL,vM; in vec4 vC,vA,vB; in float vR; uniform sampler2D tNoise; uniform vec4 uAir,uFire; uniform vec3 uAt,uWas; uniform vec2 uTurn;
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.0-2.0*f); vec2 e=vec2(0,1); return mix(mix(mix(h3(i).x,h3(i+e.yxx).x,f.x),mix(h3(i+e.xyx).x,h3(i+e.yyx).x,f.x),f.y),mix(mix(h3(i+e.xxy).x,h3(i+e.yxy).x,f.x),mix(h3(i+e.xyy).x,h3(i+e.yyy).x,f.x),f.y),f.z); }
float gPx; /* metres in one pixel here */
/* 1 inside, 0 outside, a clean edge from near and far */
float ink(float d){ return clamp(.5-d/max(gPx,1e-4),0.0,1.0); }
/* a stripe of half breadth w; thinner than a pixel it fades */
float line(float d,float w){ return clamp((w-abs(d))/max(gPx,1e-4)+.5,0.0,1.0)*min(1.0,2.0*w/max(gPx,1e-4)); }
/* part of a circle: open upwards (up=1.0: a smile) or downwards, half its angle A */
float bow(vec2 p,float r,float A,float up){ p.y*=up; float a=atan(p.x,-p.y); return abs(a)<A?abs(length(p)-r):min(length(p-r*vec2(sin(A),-cos(A))),length(p-r*vec2(-sin(A),-cos(A)))); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.0,1.0)); }
float oval(vec2 p,vec2 r){ float k=length(p/r); return (k-1.0)*min(r.x,r.y); }
float star5(vec2 p,float r){ float a=atan(p.x,p.y),k=6.2831853/5.0; a=abs(mod(a+k*.5,k)-k*.5); vec2 q=length(p)*vec2(sin(a),cos(a)); vec2 e=vec2(sin(k*.5),cos(k*.5))*r*.45-vec2(0,r),n=normalize(vec2(-e.y,e.x)); return dot(q-vec2(0,r),n)*sign(n.y+1e-6); }
/* prints: q in metres on the panel, c the middle of the panel */
vec3 print(int id,vec3 k,vec2 q,vec2 c,vec2 wh){ float far=smoothstep(.10,.03,gPx),m=0.0,avg=0.0; vec3 w=mix(k,vec3(.80,.74,.62),.80);
 if(id==1){ vec2 g=q/.32; g.x+=.5*mod(floor(g.y),2.0); m=ink((length(fract(g)-.5)-.24)*.32); avg=.18; }
 else if(id==2){ m=ink((abs(fract(q.x/.27)-.5)-.22)*.27); avg=.44; }
 else if(id==3){ m=.5*(ink((abs(fract(q.x/.34)-.5)-.25)*.34)+ink((abs(fract(q.y/.34)-.5)-.25)*.34)); avg=.5; }
 else if(id==4){ vec2 g=q/.46; g.x+=.5*mod(floor(g.y),2.0); g=(fract(g)-.5)*.46; float a=atan(g.y,g.x); m=ink(length(g)-.085-.035*cos(a*5.0)); k=mix(k,vec3(.75,.42,.05),ink(length(g)-.038)*far); m*=1.0-ink(length(g)-.038); avg=.14; }
 else if(id==5){ m=ink((abs(fract(q.y/.36+abs(fract(q.x/.5)-.5)*.6)-.5)-.2)*.36); avg=.40; }
 else if(id==6){ vec2 p=c-vec2(0,.02); float s=clamp(p.y/.27,-1.0,1.0),b=.17*sqrt(1.0-s*s)*(1.0-.42*s); float d=abs(p.x)-b; d=max(d,abs(p.y)-.27); k=mix(k,k*.45,ink(d-.07)); k=mix(k,vec3(.87,.62,.12)*(.8+.35*smoothstep(.1,-.1,p.x)),ink(d)); return k; }
 else if(id==7) return mix(k,vec3(.93,.70,.22),ink(star5(c,.50)));
 return mix(k,w,mix(avg,m,far)); }
/* the sleeping face of the moon, and its craters */
vec3 moon(vec3 k,vec3 q){ vec2 p=q.xy; k*=.90+.18*n3(q*.45); vec4 C[7]=vec4[7](vec4(-6.9,18.6,3.6,1.25),vec4(-7.8,13.4,1.5,.8),vec4(7.2,17.9,3.4,.95),vec4(6.9,11.4,3.2,1.3),vec4(-3.2,8.4,4.3,.75),vec4(2.4,14.6,-8.3,2.2),vec4(-5.2,12.0,-6.3,1.4));
 for(int i=0;i<7;i++){ float d=distance(q,C[i].xyz)/C[i].w; k*=1.0-.20*smoothstep(1.02,.86,d)*(.6+.4*smoothstep(.2,1.0,d)); k=mix(k,k*1.12,smoothstep(.10,.0,abs(d-1.06))); }
 if(q.z>0.0){ vec3 pen=vec3(.030,.020,.045); vec2 a=vec2(abs(p.x),p.y); k=mix(k,vec3(.86,.26,.17),.55*smoothstep(1.7,.3,length((a-vec2(4.9,13.4))*vec2(1.0,1.15))));
  float d=bow(a-vec2(3.0,16.5),1.5,1.12,1.0)-.12; d=min(d,seg(a,vec2(4.35,15.75),vec2(4.95,15.35))-.075); d=min(d,seg(a,vec2(3.85,15.2),vec2(4.25,14.62))-.075); d=min(d,seg(a,vec2(3.1,14.98),vec2(3.25,14.35))-.075);
  d=min(d,bow(a-vec2(3.1,16.4),2.35,.42,-1.0)-.10); d=min(d,bow(p-vec2(0,13.6),2.75,.86,1.0)-.13); d=min(d,bow(a-vec2(2.35,12.25),.42,1.1,1.0)-.085); k=mix(k,pen,ink(d)); }
 return k; }
/* a cow of the high pastures: large patches, a white blaze, friendly eyes */
vec3 cow(vec3 k,vec3 q){ float n=n3(q*.19+vec3(3.7,1.3,8.1))*.72+n3(q*.47+9.0)*.28; vec2 a=vec2(abs(q.x),q.y); float face=q.z>0.0?1.0:0.0,m=ink((.55-n)*5.0); m*=1.0-face*(1.0-smoothstep(3.0,3.3,length((a-vec2(0,15.0))*vec2(1.15,.42)))); vec3 dark=vec3(.030,.022,.020);
 if(q.z>0.0) m=max(m,ink(oval(q.xy-vec2(3.2,16.4),vec2(2.3,2.7))-.25*(n3(q*1.1)-.5))); k=mix(k*(.94+.1*n3(q*.8)),dark,m);
 if(q.z>0.0){ vec2 e=a-vec2(3.1,16.3); k=mix(k,vec3(.02),ink(oval(e,vec2(1.18,1.50)))); k=mix(k,vec3(.88,.87,.84),ink(oval(e,vec2(1.06,1.38)))); k=mix(k,vec3(.10,.045,.02),ink(oval(e+vec2(.18,.12),vec2(.74,1.02)))); k=mix(k,vec3(.008),ink(oval(e+vec2(.18,.12),vec2(.46,.70)))); k=mix(k,vec3(.95),ink(length(e-vec2(.10,.42))-.24)); k=mix(k,vec3(.95),ink(length(e+vec2(.36,.52))-.11));
  float l=min(seg(e,vec2(.55,1.22),vec2(.95,1.80)),min(seg(e,vec2(.05,1.42),vec2(.15,2.10)),seg(e,vec2(.92,.80),vec2(1.55,1.16)))); k=mix(k,vec3(.02),ink(l-.07)); }
 return k; }
vec3 muzzle(vec3 k,vec3 q){ vec2 a=vec2(abs(q.x),q.y); k*=.92+.16*n3(q*.9); float d=oval((a-vec2(1.45,11.9))*mat2(.94,.34,-.34,.94),vec2(.42,.62)); k=mix(k,k*.55,ink(d-.16)); k=mix(k,vec3(.035,.012,.012),ink(d)); return mix(k,vec3(.16,.035,.035),ink(bow(q.xy-vec2(0,12.3),2.5,.95,1.0)-.075)); }
void main(){ vec3 V=normalize(uCam-vP),G=normalize(vN),N=G; float dist=length(uCam-vP); bool deep=dot(G,V)<0.0; float raw=vC.a*255.0; int id=int((raw+.4)/16.0); float v=clamp((raw-float(id)*16.0)/15.0,0.0,1.0),u=clamp(vR,0.0,1.0);
 /* which way the strip and the panel run, and how large they are, from the picture itself */
 vec3 px=dFdx(vP),py=dFdy(vP); vec2 ux=vec2(dFdx(u),dFdy(u)),vx=vec2(dFdx(v),dFdy(v)); float det=ux.x*vx.y-ux.y*vx.x; vec3 Pu=vec3(1,0,0),Pv=vec3(0,1,0); if(abs(det)>1e-12){ Pu=(px*vx.y-py*vx.x)/det; Pv=(py*ux.x-px*ux.y)/det; } vec2 wh=clamp(vec2(length(Pu),length(Pv)),.02,6.0); gPx=.5*(length(px)+length(py));
 vec3 T=Pu/max(length(Pu),1e-4),B=Pv/max(length(Pv),1e-4); vec2 q=vec2(u,v)*wh; vec3 k=pow(vC.rgb,vec3(2.2));
 if(id>0&&id<8) k=print(id,k,q,(vec2(u,v)-.5)*wh,wh); else if(id==8) k=moon(k,vL); else if(id==9) k=cow(k,vL); else if(id==10) k=muzzle(k,vL);
 float side=min(u,1.0-u)*wh.x,cap=min(v,1.0-v)*wh.y,tape=line(side,.024),seam=line(cap,.011),stitch=line(side-.018,.0025)*step(.4,fract(q.y*22.0))*smoothstep(9.0,3.0,dist);
 vec3 L=uAir.w>.5?vec3(vL.x,vL.z*.7,vL.y-5.5):vL; float low=1.0-smoothstep(4.0,11.0,L.y),near=smoothstep(90.0,25.0,dist);
 /* the air inside presses every strip outwards between its tapes; loose cloth folds */
 float t=u*2.0-1.0,pull=smoothstep(0.0,1.1,wh.x); if(id==10||id==8&&wh.x>6.0) pull=0.0; N+=T*(t*.20+t*t*t*.24)*pull+B*(v*2.0-1.0)*.05*pull; vec2 w=vec2(atan(L.z,L.x)/6.2831853*6.0,L.y*.055); float e=.018;
 float f0=texture(tNoise,w*vec2(1.0,1.0)+vec2(e,0)).r-texture(tNoise,w-vec2(e,0)).r,f1=texture(tNoise,w*vec2(3.0,2.6)+vec2(e,.37)).g-texture(tNoise,w*vec2(3.0,2.6)+vec2(-e,.37)).g; N+=T*(f0*(.35+1.5*low)+f1*(.25+.9*low)*near)*(.35+.65*pull); N=normalize(N);
 k*=.93+.14*texture(tNoise,w*.7+.21).g; k=mix(k,k*.62,tape*.8); k=mix(k,k*.80,seam); k=mix(k,vec3(.75),stitch*.6);
 Surf s=surf(vP,deep?-N:N,V); s.alb=k; s.rough=.48; s.spec=.035; s.trans=.62*(1.0-.55*tape); s.ao=deep?.42:1.0; s.mono=.22;
 /* the sun goes right through: where it has to pass the other wall first, a third of it arrives */
 float gs=dot(G,uSun),chord=max(-gs,0.0)*16.4; if(uAir.w>.5) chord=max(-gs,0.0)*9.0; s.sh=sunShadow(vP+uSun*(chord+.6)+G*.25*sign(gs),uSun)*mix(.30,1.0,smoothstep(-.12,.12,gs)); vec4 c=shade(s,deep?-G:G); float w1=c.a*luma(c.rgb);
 vec3 more=k*irr(deep?G:-G)/PI*(deep?.42:.20)*(1.0-.5*tape);
 /* the burner: brightest low down, and a glow that fills all of it */
 if(uFire.x>.001){ vec3 F=vec3(0,uAir.w>.5?uFire.y:clamp(vL.y,uFire.y,uFire.y+3.4),uFire.z)-vL; float l2=dot(F,F),cs=max(-dot(normalize(vM),F)/max(sqrt(l2),.1),.12); more+=pow(k,vec3(.86))*vec3(1.0,.70,.40)*uFire.x*(30.0/(l2+9.0)*cs+.26)*mix(.09,1.9,uNight)*(1.0-.62*tape)*(1.0-.3*seam); }
 c.rgb+=more; w1+=luma(more); emit(vec4(c.rgb,w1/max(luma(c.rgb),1e-5)),s.N,s.rough,velOf(vA,vB),dot(abs(uAt-uWas),vec3(1))>1e-5?1.0:0.0); }`;
// The numbers of one balloon that change while the game runs; all its levels share them
export const numbers = (seed, { sway = .35, ripple = 1, lie = 0, foot = 3 } = {}) => ({ uFire: { value: new THREE.Vector4(0, foot, 0, 0) }, uAir: { value: new THREE.Vector4(sway, ripple, seed, lie) }, uWas: { value: new THREE.Vector3() } });
// n: numbers(); for Spot.draw(..., { skin: silk(n) })
export const silk = n => (props, d, p, q) => { const r = coat(() => surface({ vs: VS, fs: FS, side: THREE.DoubleSide, uniforms: { uFire: n.uFire, uAir: n.uAir, uWas: n.uWas } }))(props, d, p, q); n.uWas.value.copy(r.o.material.uniforms.uAt.value); return r; };

// Sews f(u, v) from gu strips and gv panels along each: u and v from 0 to 1, seen from outside u runs right and v runs up.
// col(i, j) and id(i, j): colour and print of a panel, cu and cv: in how many pieces a panel is cut so that it bends
export function sew(b, f, gu, gv, { cu = 2, cv = 1, col, id = () => 0, bulge = 0, hole } = {}) {
  const n = gu * cu, m = gv * cv, at = (i, j) => { const u = i / n, p = f(u, clamp(j / m, 0, 1)); return p; }, E = 1e-3;
  const normal = (u, v) => { const a = f(u + E, v), c = f(u - E, v), d = f(u, Math.min(1, v + E)), e = f(u, Math.max(0, v - E)); return nrm(cross(sub(a, c), sub(d, e))); };
  const P = [], N = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const q = normal(i / n, j / m), w = bulge * sin(i % cu / cu * Math.PI); P.push(add(at(i, j), [q[0] * w, q[1] * w, q[2] * w])); N.push(q); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const g = i / cu | 0, h = j / cv | 0; if (hole?.(g, h)) continue; b.s(col(g, h)); const o = b.n, k = id(g, h) * 16;
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = (j + y) * (n + 1) + i + x; b.c[3] = k + Math.round((j % cv + y) / cv * 15); const a = b.v(P[q], N[q]); b.N[a * 4 + 3] = Math.round((i % cu + x) / cu * 127); }
    b.I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return b;
}
// the outline of a balloon from its mouth up: [radius, height over the bottom of the basket], evenly spaced
const OUT = curve([[1.7, 3.55], [2.55, 5.0], [4.35, 7.8], [6.25, 10.9], [7.7, 14.0], [8.3, 16.8], [7.95, 19.4], [6.5, 21.7], [4.0, 23.25], [.05, 23.8]], 10);
const along = l => { const d = [0]; for (let i = 1; i < l.length; i++) d.push(d[i - 1] + hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return t => { const s = clamp(t, 0, 1) * d[d.length - 1]; let i = 1; while (i < l.length - 1 && d[i] < s) i++; return mix([...l[i - 1], 0], [...l[i], 0], clamp((s - d[i - 1]) / (d[i] - d[i - 1] || 1), 0, 1)); }; };
export const shape = along(OUT);
const round = (u, v) => { const [r, y] = shape(v), a = -u * TAU; return [cos(a) * r, y, sin(a) * r]; };
// an envelope with all its panels; far: with few corners. The apron under the mouth keeps the wind from the flame
export function envelope(b, { col, id, gores = 24, rows = 22, apron = 0x2a2c33 }, far = 0) {
  sew(b, round, gores, rows, far ? { cu: 1, col, id } : { cu: 3, cv: 2, col, id, bulge: .05 });
  sew(b, (u, v) => { const a = -u * TAU, r = lerp(1.95, 1.7, v); return [cos(a) * r, lerp(2.75, 3.56, v), sin(a) * r]; }, 12, 1, { cu: far ? 1 : 4, cv: 2, col: () => apron });
}
// a ball of cloth, for noses and pompoms
export const puff = (b, x, y, z, a, h, c, col, id = 0, gu = 8, gv = 5) => sew(b, (u, v) => { const t = -u * TAU, p = (v - .5) * Math.PI, r = cos(p); return [x + cos(t) * r * a, y + sin(p) * h, z + sin(t) * r * c]; }, gu, gv, { cu: 2, cv: 2, col: () => col, id: () => id });
// a tube of cloth along a line of [x, y, z, radius]
export function sleeve(b, pts, gu, { col, id, cu = 2, flat = 1 } = {}) {
  const l = curve(pts, 6), n = l.length - 1, at = t => { const q = clamp(t, 0, 1) * n, i = Math.min(n - 1, q | 0), k = q - i; return l[i].map((v, j) => lerp(v, l[i + 1][j], k)); };
  return sew(b, (u, v) => { const p = at(v), d = nrm(sub(at(Math.min(1, v + .02)), at(Math.max(0, v - .02))).slice(0, 3)), s = nrm(cross(d, Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), w = cross(s, d), a = -u * TAU, r = p[3]; return [0, 1, 2].map(i => p[i] + (s[i] * cos(a) + w[i] * sin(a) * flat) * r); }, gu, n, { cu, col, id });
}
// a leaf of cloth: from p, out along the direction a, l long and w broad, falling by drop and curling up at its tip
export const leaf = (b, y0, r0, a, l, w, drop, col) => sew(b, (u, v) => {
  const q = (u - .5) * 2, k = Math.max(.02, sin(Math.PI * Math.min(1, v * .96 + .04))) ** .75 * (1 - .25 * v), r = r0 + l * v, x = q * w * k * .5;
  return [cos(a) * r - sin(a) * x, y0 - drop * v * v + .7 * smooth(.72, 1, v) - .3 * q * q * k, sin(a) * r + cos(a) * x];
}, 2, 6, { cu: 3, cv: 2, col: () => col });

// Flames of up to 12 burners, drawn as one: at(i, out) fills out with [x, y, z in the country, strength from 0 to 1]
export function flames(G, n) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const u = { value: Array.from({ length: 12 }, () => new THREE.Vector4()) };
  const o = G.fx.mk(g, `in vec3 position; uniform vec4 uF[12]; out vec2 vQ; out float vW; flat out vec2 vK; void main(){ vec4 f=uF[gl_InstanceID]; vQ=vec2(position.x,position.y*.5+.5); vK=vec2(f.w,float(gl_InstanceID)*3.7); if(f.w<.01){ gl_Position=vec4(2,2,2,1); vW=1.0; return; } vec3 e=uCam-f.xyz; vec3 X=normalize(vec3(e.z,0,-e.x)+vec3(1e-4)); vec3 p=f.xyz+X*position.x*(.34+.30*f.w)+vec3(0,vQ.y*(1.2+2.9*f.w),0); gl_Position=projectionMatrix*viewMatrix*vec4(p,1); vW=gl_Position.w; }`,
    `in vec2 vQ; in float vW; flat in vec2 vK; uniform sampler2D tNoise; void main(){ float y=vQ.y,t=uTime*1.9+vK.y; float a=texture(tNoise,vec2(vQ.x*.20+vK.y,y*.42-t)).r-.5,b=texture(tNoise,vec2(vQ.x*.55,y*1.1-t*1.7)).g-.5; float x=vQ.x+(a*1.5+b*.7)*y*(1.2-.3*y),w=.62*sqrt(max(y,0.0))*pow(max(1.0-y,0.0),.62)*1.9; float m=smoothstep(w,w*.35,abs(x))*smoothstep(0.0,.05,y)*(1.0-smoothstep(.72,1.0,y+b*.3)); float core=smoothstep(w*.55,0.0,abs(x))*smoothstep(1.0,.25,y);
     vec3 c=mix(vec3(.16,.36,1.05),mix(vec3(1.0,.78,.42),vec3(1.0,.36,.07),smoothstep(.35,1.0,y+a*.4)),smoothstep(.02,.30,y+a*.25)); float L=max(1.7,luma(uSunL)*1.5); o=vec4(c*(m*.55+core*1.25)*L*(.35+.65*vK.x)*soft(vW,.1),0); }`, { uF: u });
  o.frustumCulled = false; return { o, u: u.value };
}
