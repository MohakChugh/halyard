// Facade shader: windows are carved into flat walls by ray-tracing two recess levels, with traced rooms behind the glass
// and reflections that march the real skyline height map.
import * as THREE from 'three'; import { surface } from '../render/mats.js'; import { U } from '../render/glsl.js'; import { CH, clearDesk } from './mesh.js'; import { K as KIND } from './city.js'; import { RELIEF, PARTS, BITS } from './lands/relief.js'; import { INSIDE } from './lands/inside.js'; import { shed } from '../core/util.js';
const FAR = 2 ** 26, HERE = '#ifdef LAND\n#define uCity CITY\n#endif\n' /* which city it is, is known when the program is made (buildFacades) */, VS = HERE + /* glsl */`in vec3 position; in vec4 aN,aK,aC; out vec3 vP; out vec2 vC; flat out vec3 vN; flat out vec4 vK; flat out vec3 vB;
#if defined LAND && defined MAINPASS && PART==2
${BITS}
#endif
vec3 place(){
#if defined LAND && defined MAINPASS && PART==2
 int v=gl_VertexID-${FAR}; if(v>=0) return bit(v); /* numbers that high: a small part, it has no corners */
#endif
 vP=position; vN=aN.xyz; vK=floor(aK*255.0+.5); vC=aC.xy; vB=vec3(aC.zw,aN.w*127.0); return position; }`;
export const REFL = /* glsl */`
uniform sampler2D tNoise;
float reflB=0.0; // width of the reflected cone: 0 for glass and still water
#ifdef LAND
const float GT=.85,GF=.8;
#else
const float GT=.55,GF=0.0; // how much a tower's glass colours what it mirrors, near and far
#endif
// the windows of a mirrored front: every block of 46 m has its own spacing, its own share of lit windows and its own lamps. x = how much window, yzw = their light
vec4 mirWin(float a,float y,float bh,float t){ vec2 m=vec2(2.2+2.1*fract(bh*7.3),3.2+.9*fract(bh*13.7)),p=vec2(a,y)/m,c=floor(p),f=fract(p),e=vec2(.04+t*.0007),lo=vec2(.20+.28*fract(bh*3.1),.28+.20*fract(bh*5.9)),w=smoothstep(lo-e,lo+e,f)*(1.0-smoothstep(1.0-e,vec2(1),f)); float h=hash12(c+bh*91.0),k=fract(h*57.0),on=step(.52+.38*fract(bh*23.0),h); on*=(.18+1.5*k*k)*mix(1.0,.45,step(1.0-.55*fract(h*17.0),f.y)); return vec4(w.x*w.y,mix(vec3(1.0,.60,.28),vec3(.86,.88,.86),step(.66,fract(h*131.0)))*on); }
#ifdef LAND
// the same in open country: hills, fields and water stand in the mirror as well
bool mFar=false; /* the mirror is small on the screen: half as many steps do */
vec3 inCity(vec3 P,vec3 R){ float j=ign(gl_FragCoord.xy); float t=3.0+2.4*j,st=mFar?5.0+3.0*j:3.6,gr=mFar?1.36:1.17; int N=mFar?13:28; vec3 q=P; bool h=false; float pt=0.0; for(int i=0;i<N;i++){ q=P+R*t; if(q.y>uGIH) break; vec2 u=worldUV(q.xz),e=min(u,1.0-u); float H=min(e.x,e.y)>0.0?textureLod(tHeight,u,0.0).r:gnd(q.xz); if(q.y<H){ h=true; break; } pt=t; t+=st; st*=gr; }
 if(!h&&R.y<.7){ t=max(t,500.0); for(int i=0;i<6;i++){ q=P+R*t; if(q.y<gnd(q.xz)){ h=true; break; } t*=1.0+.62*(1.0+.2*j); } if(h){ vec2 s=textureLod(tLS,lsM(q.xz),0.0).rg; vec3 c=uLA*(uSunCol*max(uSun.y,.0)*smoothstep(s.r-20.0,s.r+20.0,q.y+9.0)+irr(vec3(0,1,0))*.8)/PI; return mix(c,skyGas(normalize(vec3(R.x,.03,R.z))),1.0-exp(-t*.00017*uHaze)); } }
 if(!h) return skyFull(vec3(R.x,max(R.y,.004),R.z));
 for(int k=0;k<5;k++){ float m=(pt+t)*.5; q=P+R*m; if(q.y<textureLod(tHeight,worldUV(q.xz),0.0).r) t=m; else pt=m; } q=P+R*t; float gy=gnd(q.xz); if(gy<-1.75&&q.y<-.9){ vec3 u=skyGas(normalize(vec3(R.x,abs(R.y)+.04,R.z))); return mix(vec3(.010,.030,.034)*(irr(vec3(0,1,0))/PI*1.6+uSunCol*max(uSun.y,0.0)*.12),u,.02+.6*pow(1.0-abs(R.y),5.0)); } bool g=q.y<gy+2.1; vec3 n=g?vec3(0,1,0):(abs(R.x)>abs(R.z)?vec3(-sign(R.x),0,0):vec3(0,0,-sign(R.z))); n=normalize(mix(n,vec3(-R.x,.05,-R.z),g?0.0:.35));
 vec2 sh=textureLod(tShH,worldUV(q.xz-R.xz*5.0),0.0).rg; float lit=smoothstep(sh.r-4.0,sh.r+4.0,q.y+1.0)*max(dot(n,uSun),0.0)*landShadow(q); float bh=hash12(floor(q.xz/46.0)); vec3 al=g?(abs(gy+.6)<.12?vec3(.085):uLA):mix(vec3(.36,.29,.23),vec3(.32,.33,.34),bh); float a=abs(R.x)>abs(R.z)?q.z:q.x; vec4 mw=mirWin(a,q.y,bh,t); float fd=(1.0-smoothstep(120.0,380.0,t))*(1.0-sat(reflB*t*.3)); if(!g) al*=mix(.72,mix(1.0,.30,mw.x),fd);
 GRID(q.xz) vec3 c=al*(uSunCol*lit+irr(n)*.55)/PI; if(!g) c+=uLit*mix(vec3(.09,.06,.034),mw.x*mw.yzw*.85,fd)*.55; else c+=uNight*uPow*textureLod(tNightL,nightUV(q.xz),1.0).rgb*.05; vec3 hz=skyGas(normalize(vec3(R.x,.03,R.z))); return mix(c,hz,1.0-exp(-t*.00028*uHaze)); }
#else
vec3 inCity(vec3 P,vec3 R){ float j=ign(gl_FragCoord.xy); float t=3.0+2.4*j,st=3.6; vec3 q=P; bool h=false; float pt=0.0,fl=R.y<0.0?.1:-1e3; for(int i=0;i<28;i++){ q=P+R*t; if(q.y>uGIH) break; float H=textureLod(tHeight,worldUV(q.xz),0.0).r; if(q.y<(H<.5?fl:H)){ h=true; break; } pt=t; t+=st; st*=1.17; } if(!h) return skyFull(vec3(R.x,max(R.y,.004),R.z));
 for(int k=0;k<5;k++){ float m=(pt+t)*.5; q=P+R*m; if(q.y<max(textureLod(tHeight,worldUV(q.xz),0.0).r,fl)) t=m; else pt=m; } q=P+R*t; bool g=q.y<1.5; vec3 n=g?vec3(0,1,0):(abs(R.x)>abs(R.z)?vec3(-sign(R.x),0,0):vec3(0,0,-sign(R.z))); n=normalize(mix(n,vec3(-R.x,.05,-R.z),g?0.0:.35));
 vec2 sh=textureLod(tShH,worldUV(q.xz-R.xz*5.0),0.0).rg; float lit=smoothstep(sh.r-4.0,sh.r+4.0,q.y+1.0)*max(dot(n,uSun),0.0); float bh=hash12(floor(q.xz/46.0)); vec3 al=g?vec3(.075):mix(vec3(.36,.27,.21),vec3(.30,.31,.33),bh); float a=abs(R.x)>abs(R.z)?q.z:q.x; vec4 mw=mirWin(a,q.y,bh,t); float fd=(1.0-smoothstep(120.0,380.0,t))*(1.0-sat(reflB*t*.3)); if(!g) al*=mix(.72,mix(1.0,.30,mw.x),fd);
 vec3 c=al*(uSunCol*lit+irr(n)*.55)/PI; if(!g) c+=uLit*mix(vec3(.09,.06,.034),mw.x*mw.yzw*.85,fd)*.55; else c+=uNight*uPow*textureLod(tNightL,nightUV(q.xz),1.0).rgb*.05; vec3 hz=skyGas(normalize(vec3(R.x,.03,R.z))); return mix(c,hz,1.0-exp(-t*.00028*uHaze)); }
#endif
vec3 cityRefl(vec3 P,vec3 R){ return fogOn(P.y,R.y,inCity(P,R)); }
`;
const FS = HERE + REFL + /* glsl */`
uniform sampler2D tRec,tSign; uniform vec3 uPaint[4]; uniform sampler2DArray tCol,tNor; in vec3 vP; in vec2 vC; flat in vec3 vN; flat in vec4 vK; flat in vec3 vB; // vB: width of a bay, record, and in the four lands how many bays the wall is wide
#define REC(k) texelFetch(tRec,ivec2((id&255)*8+k,id>>8),0)
#define TS(l) (l<3.5?2.1:l<7.5?3.0:2.6)
vec3 T,N,V; int id;
void layer(float l,vec2 uv,vec2 dx,vec2 dy,float bump,inout Surf s,vec3 tint){ vec3 c=textureGrad(tCol,vec3(uv,l),dx*uMip.y,dy*uMip.y).rgb; vec3 n=textureGrad(tNor,vec3(uv,l),dx*uMip.y,dy*uMip.y).rgb; if((l>2.5&&l<7.5)||l>17.5&&l<20.5){ vec3 m=textureLod(tCol,vec3(.5,.5,l),99.0).rgb; c=mix(c/m,vec3(luma(c)/luma(m)),.35)*.56; } else c*=1.12; s.alb=c*tint; vec2 t=(n.xy*2.0-1.0)*bump; s.N=normalize(s.N+T*t.x+vec3(0,1,0)*t.y); s.rough=clamp(n.z,.08,1.0); }
// exact box-filtered coverage of a repeating slot
float cov(float p,float per,float lo,float hi,float w){ w=max(w,1e-4); float a=(p-w*.5),b=(p+w*.5); float ia=floor(a/per),ib=floor(b/per); float A=ia*(hi-lo)+clamp(a-ia*per-lo,0.0,hi-lo),B=ib*(hi-lo)+clamp(b-ib*per-lo,0.0,hi-lo); return sat((B-A)/w); }
bool inWin(vec2 f,vec4 r,float arch){ if(f.x<r.x||f.x>r.z||f.y<r.y||f.y>r.w) return false; if(arch>.5){ float R=(r.z-r.x)*.5; vec2 c=vec2((r.x+r.z)*.5,r.w-R); if(f.y>c.y&&length(f-c)>R) return false; } return true; }
uniform float uSort[64];
// a photographed room behind the glass: f = metres from its corner at the window, b = how wide, high and deep it is; picture k of n x n in that layer, some of them mirrored; mpp = metres a pixel covers on the glass. z = how deep the ray went. tools/build-rooms.mjs paints them the same way
vec3 pic(vec2 f,vec3 b,vec3 rd,float layer,float n,float k,float mir,float mpp,float dist,out float z){ vec3 d=vec3(rd.xy,max(rd.z,.02)); vec2 e=vec2((d.x>0.0?b.x-f.x:-f.x)/(abs(d.x)<1e-4?1e-4:d.x),(d.y>0.0?b.y-f.y:-f.y)/(abs(d.y)<1e-4?1e-4:d.y)); float t=min(min(e.x,e.y),b.z/d.z); vec3 h=(vec3(f,0)+d*t)/b; z=h.z*b.z; vec2 u=(h.xy-.5)/(1.0+h.z); if(mir>.5) u.x=-u.x; float S=float(textureSize(tCol,0).x)/n,l=max(log2(mpp*(1.0+z/dist)*S/(b.x*(1.0+h.z)))+uMip.x,0.0),q=exp2(l)*.75/S; u=clamp(.5+u,q,1.0-q); return textureLod(tCol,vec3((vec2(mod(k,n),n-1.0-floor(k/n))+u)/n,layer),l).rgb; }
// blinds and curtains: w = place in the window (0..1), p = the same in metres, h = which kind and how far drawn. Colour, and how much they hide
vec4 drape(vec2 w,vec2 p,vec3 h,bool office,float px){ float fine=1.0-smoothstep(.012,.05,px); vec3 c=mix(vec3(.74,.71,.65),mix(vec3(.60,.52,.42),vec3(.50,.54,.56),step(.5,h.z)),step(.62,h.y)*.8); float k=h.x*(office?1.35:1.0),dn=1.0-(.12+.62*h.y*h.y+.26*step(.86,h.z));
 if(k<.22){ float e=w.y-dn; return vec4(c*(1.0-.35*fine*smoothstep(.03,.0,abs(e-.018)))*(.94+.06*sin(p.y*9.0+h.z*40.0)),step(0.0,e)); }
 if(k<.44){ float y=p.y/.05,s=fract(y),o=.18+.5*h.z; return vec4(vec3(.66,.66,.63)*mix(.80,.62+.42*s,fine),step(dn-.10,w.y)*mix(1.0-o*.7,step(o,s),fine)); }
 if(office||k>.86) return vec4(0);
 float q=p.x*(19.0+9.0*h.z)+1.9*sin(p.x*6.1+h.y*40.0)+.5*sin(p.y*1.7+h.x*30.0),s=sin(q),fold=mix(.80,.66+.24*s+.12*sin(q*2.3+1.0),fine);
 if(k<.68){ float l=.10+.30*h.y,r=.10+.30*fract(h.y*7.3),b=1.0-.45*step(.5,h.z)*smoothstep(.95,.35,w.y)*smoothstep(.0,.35,w.y+.12); float a=max(step(w.x,l*b),step(1.0-w.x,r*b)); return vec4(c*fold,a); }
 return vec4(vec3(.80,.79,.75)*fold,.60+.22*s*fine); }
#if PART==0
float bx(vec2 p,vec2 c,vec2 h,vec2 w){ vec2 d=clamp((h-abs(p-c))/w+.5,0.0,1.0); return d.x*d.y; }
// the ground floor of a side without windows: a plinth, a ledge on top, joints in stone and concrete, and here and there a steel door with its lamp, a louvre, a rain pipe, a hose connection. p = metres along the wall and above the ground, up = metres below the first floor
void side(vec2 p,float up,vec2 w,float lay,float seed,vec4 mid,vec3 tt,inout Surf s){ w=max(w,vec2(.004)); float fine=1.0-sat(w.x*3.0);
 if(lay>2.5&&lay<20.5){ vec2 g=lay>16.5&&lay<19.5?vec2(1.5,2.9):lay>3.5&&lay<5.5?vec2(2.4,1.2):vec2(1.5,.8); s.alb*=(1.0-.5*max(cov(p.x,g.x,0.0,.016,w.x),cov(p.y,g.y,0.0,.016,w.y)))*(1.0+.16*(hash12(floor(p/g)+seed*31.0)-.5)*fine); }
 float pl=sat((.62-p.y)/w.y+.5); s.alb=mix(s.alb,vec3(.10,.095,.09)*(.7+.7*mid.r),pl*.8); s.rough=mix(s.rough,.55,pl); s.alb*=1.0+.45*bx(p,vec2(p.x,.62),vec2(1.0,.02),w);
 float le=sat((.36-up)/w.y+.5); s.alb=mix(s.alb,tt*.5*(.8+.4*mid.g),le*.85); s.alb*=1.0-.42*smoothstep(.80,.36,up)*(1.0-le);
 float c=floor(p.x/4.3),h=hash11(c*1.7+seed*37.0),k=fract(h*13.0); vec2 q=vec2(p.x-(c+.5)*4.3+(k-.5)*1.6,p.y);
 if(h<.22){ float f=bx(q,vec2(0,1.13),vec2(.60,1.15),w),d=bx(q,vec2(0,1.09),vec2(.51,1.05),w); s.alb=mix(s.alb,vec3(.035),f); vec3 dc=k<.4?vec3(.085,.09,.095):k<.7?vec3(.13,.035,.03):vec3(.035,.075,.065);
#ifdef LAND
  if(uCity==2) dc=vec3(.15,.082,.045)*mix(1.0,.55+.5*step(.09,fract(q.x/.17)),fine); /* boards */
#endif
  s.alb=mix(s.alb,dc*(.75+.5*mid.b),d); s.N=mix(s.N,N,f); s.rough=mix(s.rough,.40,f); float hd=bx(q,vec2(.39,1.02),vec2(.035,.10),w); s.alb=mix(s.alb,vec3(.45),hd); s.metal=mix(s.metal,.8,hd); float kp=bx(q,vec2(0,.20),vec2(.46,.13),w); s.alb=mix(s.alb,vec3(.30),kp*.7);
  float l=bx(q,vec2(0,2.66),vec2(.17,.07),w),r=length(q-vec2(0,2.45)); vec3 lc=mix(vec3(1.0,.66,.34),vec3(.85,.95,1.0),step(.6,fract(k*7.0)))*uLit*uPow; s.alb=mix(s.alb,vec3(.55),l); s.emi+=lc*(l*5.0+s.alb*3.0*pow(sat(1.0-r/2.1),2.0)*smoothstep(3.1,2.5,q.y)); }
 else if(h<.42){ vec2 o=vec2(0,2.75),b=vec2(.45+.55*k,.40); float g=bx(q,o,b+.05,w),i=bx(q,o,b,w),y=fract(q.y/.09); s.alb*=1.0-.32*sat((b.x-abs(q.x))*4.0+.5)*smoothstep(2.0,0.0,o.y-b.y-q.y)*step(q.y,o.y-b.y)*(.4+.6*mid.b); s.N=mix(s.N,N,g); s.alb=mix(s.alb,vec3(.24,.245,.25),g); s.alb=mix(s.alb,vec3(.20)*mix(.10+.9*y*y,.45,sat(w.y/.07)),i); s.rough=mix(s.rough,.45,g); }
 else if(h<.60){ float r=.065,i=sat((r-abs(q.x))/w.x+.5); s.alb*=1.0-.35*smoothstep(.24,.05,abs(q.x-.05)); s.alb=mix(s.alb,vec3(.15,.145,.135)*(.7+.6*mid.r),i); s.N=normalize(s.N+T*clamp(q.x/r,-1.0,1.0)*1.2*i); s.rough=mix(s.rough,.45,i); s.alb*=1.0+.5*i*bx(q,vec2(0,floor(q.y/1.6)*1.6+.8),vec2(.08,.03),w); }
#ifdef LAND
 else if(h<.90){ /* a gate for a cart, or a shutter that rolls up */ vec2 o=vec2(0,1.36),b=vec2(1.32,1.34),a=q-o+b; bool wd=uCity==1||uCity==2; float f=bx(q,o,b+vec2(.13,.13),w),i=bx(q,o,b,w); s.N=mix(s.N,N,f); s.alb=mix(s.alb,(wd?tt*.8:vec3(.21,.212,.205))*(.7+.5*mid.r),f);
  if(i>0.0){ vec3 e; float y=fract(a.y/.085),n=floor(a.x/.165),j=fract(a.x/.165); if(wd){ e=(uCity==1?(k<.5?vec3(.030,.075,.060):vec3(.11,.028,.025)):vec3(.135,.075,.042))*(.65+.6*hash11(n+c*7.0))*(.7+.6*mid.b)*mix(1.0,.35,fine*step(j,.06)); float st=min(abs(a.y-.42),abs(a.y-2.05)); if(st<.035) e=vec3(.028)*(.8+.6*mid.r); if(abs(q.x)<.012) e*=.3; }
   else { e=(uCity==0?(k<.6?vec3(.30,.31,.31):vec3(.10,.19,.16)):k<.5?vec3(.085,.18,.26):vec3(.10,.22,.15))*(.70+.5*mid.r)*mix(.82,.45+.72*y,fine); e=mix(e,vec3(.20,.095,.045),.7*smoothstep(.55,.75,mid.g*.6+.42*smoothstep(.9,.0,a.y))); }
   s.alb=mix(s.alb,e*(1.0-.5*fine*smoothstep(.16,.0,b.y*2.0-a.y)),i); s.rough=mix(s.rough,wd?.6:.45,i); } }
#endif
 else if(h<.68){ vec2 a=vec2(abs(q.x)-.13,q.y-.98); float pt=bx(q,vec2(0,.98),vec2(.30,.16),w),cp=sat((.085-length(a))/w.x+.5); s.alb=mix(s.alb,vec3(.30,.02,.015),pt); s.alb=mix(s.alb,vec3(.62,.42,.16),cp); s.metal=mix(s.metal,.85,cp); s.rough=mix(s.rough,.35,pt); } }
#endif
#if defined LAND && PART<2 && !defined ENVPASS
${RELIEF}
#endif
#if defined LAND && PART==0 && !defined ENVPASS
#ifdef LEAN
#define THINGS .012
#else
#define THINGS .03
#endif
#define FCOL fcol
${INSIDE}
#else
#define FCOL sP
#endif
#if defined LAND && PART==2 && !defined ENVPASS
${PARTS}
#endif
void main(){ GRID(vP.xz) id=int(vB.y+.5); int kind=int(vK.x+.5); N=normalize(vN); V=cameraPosition-vP; float dist=length(V); V/=dist; vec4 r0=REC(0),r1=REC(1); float seed=r0.w; Surf s=surf(vP,N,V); vec3 wt=unpackRGB(r1.z),tt=unpackRGB(r1.w); vec4 r7=REC(7);
#ifdef ENVPASS
 vec4 r2e=REC(2),r3e=REC(3); vec3 base=((r1.x>2.5&&r1.x<7.5)||r1.x>17.5&&r1.x<20.5)?wt*.56:textureLod(tCol,vec3(.5,.5,r1.x),99.0).rgb*wt; float g=(kind<=3||kind==10)?r2e.x*r2e.y*(r0.z==2.0?1.25:1.0):0.0; if(kind==5) base=tt*.56; if(kind==6||kind==11) base=vec3(.16); s.alb=mix(base,vec3(.03),sat(g)); s.rough=.8; vec4 c=shade(s,N); if(g>0.0){ vec3 R=reflect(-V,N); c.rgb+=g*skyFull(normalize(vec3(R.x,abs(R.y)+.02,R.z)))*r3e.y*.6*(r0.z==2.0?mix(vec3(1),unpackRGB(r3e.x)*1.4,GF):vec3(1)); c.rgb+=g*uLit*vec3(1.0,.68,.38)*r3e.z*.45*step(.45,hash12(floor(vC)+seed*77.0)); } if(kind==1||kind==2){ float h=hash12(vec2(floor(vC.x*.5),seed*77.0)),y=fract(vC.y),in1=step(abs(fract(vC.x)-.5),.43)*step(.10,y)*step(y,.80); c.rgb=mix(c.rgb,c.rgb*.45,in1)+uLit*in1*mix(vec3(1.0,.78,.52),vec3(.86,.95,1.0),step(.72,h))*(.15+1.25*h)*mix(.40,1.30,y); } if(kind==8) c.rgb+=uLit*vec3(1.0,.72,.42)*2.0; emit(c,N,1.0,vec2(0),0.0);
#else
 vec2 nuv=(abs(N.y)>.7?vP.xz:vec2(dot(vP.xz,vec2(N.z,-N.x)),vP.y)); vec4 mac=texture(tNoise,nuv*.011+seed); vec4 mid=texture(tNoise,nuv*.061+seed*3.0);
#if PART==2
 if(kind==6||kind==11){ // roofs: l = metres along and across the longest side, D and W how deep and long they are, e to the nearest edge
   T=vec3(1,0,0); vec2 uv=vP.xz,l=vC; float D=floor(vB.x/1024.0)*.5,W=mod(vB.x,1024.0),m=vK.w/255.0,fl=(fwidth(l.x)+fwidth(l.y))*uMip.y+1e-4,fine=1.0-smoothstep(.10,.70,fl),e=min(min(l.y,D-l.y),min(l.x,W-l.x)),bz=mac.g+mid.r*.12; e=max(e,0.0);
   #define LN(d,w) ((1.0-smoothstep((w),(w)+fl,abs(d)))*min(1.0,(w)*2.2/fl))
   #define TL(x,p) ((.5-abs(fract((x)/(p))-.5))*(p))
   if(kind==6){ bool tar=m<.35,film=m<.55; float lay=film?11.0:m<.8?10.0:4.0; vec3 tint=film?mix(vec3(.75),vec3(1.5,1.45,1.38),step(.35,m)):m<.8?vec3(.85,.82,.78):vec3(1.05,1.03,1.0); float ts=lay==11.0?5.0:lay==10.0?3.0:4.0; 
#ifdef LAND
    float pk=hash11(seed*13.1+.37); bool painted=vK.w>10.5&&pk<.52; if(painted){ lay=11.0; ts=5.0; film=true; tar=false; m=.45; } /* in the towns of Amaranth many people paint the roof they live under */
#endif
    vec3 c=texture(tCol,vec3(uv/ts,lay),uMip.x).rgb,n=texture(tNor,vec3(uv/ts,lay),uMip.x).rgb;
#ifdef LAND
    if(painted){ float g=luma(c)/luma(textureLod(tCol,vec3(.5,.5,11.0),99.0).rgb); c=mix(uPaint[int(pk*7.69)],vec3(.24,.23,.21),.12+.7*smoothstep(.56,.80,mid.r+mac.b*.4-.16))*mix(1.0,g,.6); tint=vec3(1); }
#endif
    s.alb=c*tint*(.62+.75*mac.r)*(.75+.5*mid.g); s.N=normalize(vec3((n.x*2.0-1.0)*.8,1.0,-(n.y*2.0-1.0)*.8)); s.rough=n.z; s.spec=.04;
    if(m<.55||m>.8){ /* sheets, or slabs with joints: no two quite the same colour */ vec2 z=tar?vec2(1.05,9.0):film?vec2(2.3,17.0):vec2(4.2,4.2); float row=floor(l.y/z.x),x=l.x+row*z.y*(film?.37:0.0); s.alb*=.88+.24*hash12(vec2(row,floor(x/z.y))+seed*51.0); float j=max(LN(TL(l.y,z.x),tar?.035:.018),LN(TL(x,z.y),tar?.035:.018)); s.alb*=1.0-(tar?.45:.34)*j; s.rough=mix(s.rough,.5,j*.5); }
    else s.alb=mix(s.alb,vec3(.060,.058,.056)*(.7+.6*mid.g),smoothstep(.62,.80,mid.r+mac.b*.35-.12)*.75); /* gravel the wind has thinned out */
    { vec2 g=vec2(7.0,5.4),z=l/g+seed*9.0,i=floor(z),h=hash22(i+seed*77.0); if(h.x>.60){ /* mended places, with a bead of tar round them */ vec2 p=(fract(z)-.5)*g-(hash22(i*1.7+3.0)-.5)*vec2(3.2,2.4),b=vec2(.45+1.7*h.y,.35+.95*fract(h.y*7.3)),d=abs(p)-b; float q=max(d.x,d.y),k=smoothstep(fl*.5+.01,-fl*.5,q); s.alb=mix(s.alb,h.y>.45||tar?vec3(.050,.049,.048)*(.75+.5*mid.r):s.alb*1.35+.02,k*.85); s.alb*=1.0-.45*LN(q,.045); s.rough=mix(s.rough,.55,k*.6); } }
    { vec2 g=vec2(15.0,11.0),p=(fract(l/g+.31)-.5)*g; float r=length(p); s.alb*=1.0-.38*exp(-r*.75)*(.5+mid.g); s.alb=mix(s.alb,vec3(.015),smoothstep(.15+fl,.13,r)); } /* where the rain runs off */
    s.alb*=1.0-.26*smoothstep(.045,.0,abs(bz-.60)); s.alb*=1.0-.16*smoothstep(.60,.68,bz); /* the rim a puddle leaves, and the dirt inside it */
    if(hash11(seed*5.3+.1)>.40&&D>8.0){ float y=l.y-D*(.30+.4*hash11(seed*3.1)),k=smoothstep(.42+fl,.42,abs(y))*mix(.75,smoothstep(.47,.45,abs(fract(l.x/.98)-.5)),fine); s.alb=mix(s.alb,(tar?vec3(.17,.165,.155):vec3(.12,.118,.112))*(.7+.6*mid.g),k*.8); } /* pads to walk on */
    s.alb*=mix(tar?.72:.50,1.0,smoothstep(.26,.30+fl,e))*(.74+.26*smoothstep(.2,2.6,e+1.2*mid.r));
    float pud=smoothstep(.60,.72,bz)*step(.02,uWet)*smoothstep(.12,.40,uWet+.10),w=pud*sat(.35+uWet); s.alb*=mix(1.0,.45,w); s.rough=mix(s.rough,.05,w); s.N=normalize(mix(s.N,vec3(0,1,0),w)); }
   else { int q=int(vK.z+.5); vec2 h=vec2(W,D)*.5,c=l-h,a=abs(c); float t=.70+.5*mac.r,r=hash11(seed*7.7+.3),g0=luma(texture(tCol,vec3(uv/3.2,4.0),uMip.x).rgb)/.27; s.alb=texture(tCol,vec3(uv/3.2,4.0),uMip.x).rgb*.9*t; s.rough=.85;
    if(q==1){ /* paving on the deck between the towers */ vec2 z=floor(l/.6),b=step(mod(z,vec2(9.0)),vec2(.5)); s.alb=mix(mix(vec3(.31,.285,.255),vec3(.27,.225,.195),r),vec3(.17,.155,.145),max(b.x,b.y)*.8)*(.86+.28*hash12(z+seed*9.0))*mix(1.0,g0,.6)*(.75+.5*mid.g); s.alb*=1.0-.35*max(LN(TL(l.x,.6),.006),LN(TL(l.y,.6),.006)); s.alb*=.70+.30*smoothstep(.2,2.4,e+mid.r); s.alb*=1.0-.22*smoothstep(.045,.0,abs(bz-.60)); s.rough=.78; }
    else if(q==2){ /* a court for ball games */ vec3 o=r<.4?vec3(.045,.13,.085):r<.7?vec3(.035,.085,.17):vec3(.22,.075,.045),i=r<.4?vec3(.25,.085,.05):r<.7?vec3(.045,.15,.105):vec3(.04,.115,.17); vec2 b=h-vec2(1.6,1.1),k=vec2(b.x-a.x,a.y); float d=max(a.x-b.x,a.y-b.y),in1=smoothstep(fl,-fl,d),w=max(LN(d,.028),in1*max(LN(c.x,.028),max(LN(length(c)-1.8,.028),max(LN(max(k.x-5.8,k.y-2.45),.028)*step(-.1,b.x-a.x),LN(length(k-vec2(1.57,0.0))-5.9,.028)*step(.9,k.x+.4))))); s.alb=mix(mix(o,i,in1),vec3(.62,.61,.57),w*.85)*(.72+.5*mid.r)*mix(1.0,g0,.35); s.rough=.72; }
    else if(q==3){ /* a lawn with a kerb */ vec3 g=texture(tCol,vec3(uv/2.4,12.0),uMip.x).rgb*1.15; g=mix(vec3(luma(g)),g,.72)*mix(vec3(.46,.84,.36),vec3(.74,.88,.44),smoothstep(.35,.8,mac.b+.25*mid.r)); s.alb=mix(vec3(.30,.29,.27)*(.8+.4*mid.g),g,smoothstep(.20,.22+fl,e)); s.alb*=mix(1.0,.75+.25*smoothstep(.2,.7,e),step(.2,e)); s.rough=.9; }
    else if(q==4){ /* rubber to fall on */ vec2 z=l/4.4,i=floor(z),j=hash22(i+seed*17.0); float d=length((fract(z)-.5-(j-.5)*.4)*4.4)-(.9+.9*j.x); vec3 b=mix(vec3(.30,.13,.055),vec3(.34,.24,.10),step(.5,r)),k=j.y<.33?vec3(.05,.16,.24):j.y<.66?vec3(.10,.22,.08):vec3(.42,.30,.07); s.alb=mix(b,k,smoothstep(fl,-fl,d))*(.75+.5*mid.r)*(.86+.28*hash12(floor(l*14.0))*fine); s.alb=mix(vec3(.28,.27,.25),s.alb,smoothstep(.16,.18+fl,e)); s.rough=.9; }
    else if(q==5){ /* a pool: pale stone, a line of blue tiles, water */ float in1=smoothstep(.95,.97+fl,e); vec2 y=l*1.7+vec2(uTime*.23,-uTime*.17); float f=pow(1.0-abs(vnoise(y+1.6*vnoise(y*.7-uTime*.2))*2.0-1.0),5.0); vec3 wa=mix(vec3(.045,.27,.31),vec3(.02,.15,.22),smoothstep(0.0,W,l.x))*(1.0+.9*f*fine); wa*=1.0-.45*LN(c.y-D*.16,.10)-.45*LN(c.y+D*.16,.10); s.alb=mix(mix(vec3(.40,.38,.34)*(.8+.4*mid.g)*(1.0-.3*max(LN(TL(l.x,.5),.008),LN(TL(l.y,.5),.008))),vec3(.04,.13,.24),smoothstep(.76,.78+fl,e)),wa,in1); s.rough=mix(.7,.06,in1); s.N=normalize(vec3(vnoise(l*3.1+uTime*.9)-.5,mix(1e3,14.0,in1),vnoise(l*3.1-uTime*.8+9.0)-.5)); }
   }
   vec4 c=shade(s,N); emit(c,s.N,s.rough,vec2(0),0.0); return; }
 T=abs(N.y)>.9?vec3(1,0,0):normalize(cross(vec3(0,1,0),N)); 
#ifdef LAND
 if(kind==12){ // pitched roofs: courses run along the eaves
  float ly=r7.y,ts=ly==22.0||ly==24.0?3.0:ly==23.0?2.5:TS(ly),cut=ly==22.0?.9297:1.0; /* the picture of the slates ends in a ridge: that row is left out */ vec2 uv=vC/ts+vec2(vK.w*.37,0.0),dx=dFdx(uv)*uMip.y,dy=dFdy(uv)*uMip.y; float row=floor(uv.y/cut); uv=vec2(uv.x+row*.37,uv.y-row*cut);
  vec3 c=textureGrad(tCol,vec3(uv,ly),dx,dy).rgb,n=textureGrad(tNor,vec3(uv,ly),dx,dy).rgb,B=cross(N,T); vec4 mo=texture(tNoise,vC*vec2(.10,.07)+vK.w),st=texture(tNoise,vec2(vC.x*.41,vC.y*.045)+vK.w*.13),fi=texture(tNoise,vC*.83+vK.w); vec3 av=textureLod(tCol,vec3(.5,.5,ly),99.0).rgb; c*=mix(vec3(1),av/max(textureLod(tCol,vec3(uv,ly),6.0).rgb,.015),.8); /* the picture's own light and dark stripes would come back every three metres */ float jo=1.0-smoothstep(.35,1.05,luma(c)/max(luma(av),.01));
  s.alb=c*1.15*tt*(.70+.5*mac.r)*(.80+.34*mid.g)*(1.0-.24*smoothstep(.45,.85,st.b)); s.N=normalize(N+(T*(n.x*2.0-1.0)+B*(n.y*2.0-1.0))*1.15); s.rough=n.z*.92;
  /* moss begins in the joints and likes the side without sun; yellow and grey lichen on tiles; dust in Ravipura, black streaks of algae in Hanlu Bay */ float nor=smoothstep(-.35,.65,-N.z),ms=mo.g*.62+fi.r*.34+jo*.16+nor*.13-(ly==22.0?.03:.0)+(ly==18.0||ly==19.0?-9.0:0.0);
  if(uCity==1||uCity==2){ float k=smoothstep(.70,.80,ms); s.alb=mix(s.alb,vec3(.055,.066,.020)*(.55+.9*fi.g),k*.8); s.rough=mix(s.rough,.95,k); s.N=normalize(mix(s.N,N,k*.6)); if(ly!=22.0){ /* spots of lichen, no two alike */ vec2 p=vC/.19+vK.w+1.4*(fi.rb-.5),i=floor(p); vec3 z=hash32(i); float R=.07+.25*z.z*z.z,d=length(p-i-.5-(z.yz-.5)*.5)+.24*(fi.g-.5),w=(fwidth(vC.x)+fwidth(vC.y))/.19,q=.38*smoothstep(.42,.80,mo.r+.2*nor); s.alb=mix(s.alb,z.y<.35?vec3(.30,.235,.085):vec3(.27,.275,.225),mix(step(z.x,q)*smoothstep(R,R*.5,d),q*.09,smoothstep(.16,.8,w))*.6); } }
  else if(uCity==3) s.alb=mix(s.alb,vec3(.40,.27,.17),.30*smoothstep(.35,.75,mo.r+.3*jo)); else s.alb*=1.0-.55*smoothstep(.50,.78,st.g*.75+nor*.2+fi.r*.12); s.alb*=mix(1.0,.55,uWet*.8); s.rough=mix(s.rough,.34,uWet*.8); s.spec=.04; vec4 o=shade(s,N); emit(o,s.N,s.rough,vec2(0),0.0); return; }
#endif
 if(kind==5){ vec2 uv=abs(N.y)>.7?vP.xz/2.4:vec2(dot(vP.xz,T.xz),vP.y+dot(vP.xz,N.xz))/2.4; layer(r7.y,uv,dFdx(uv),dFdy(uv),.55,s,tt); s.alb*=(.72+.5*mac.r)*(.82+.3*mid.g); if(r7.y>17.5&&r7.y<18.5){ s.rough=mix(.38,.62,mid.r); s.spec=.05; } float st=smoothstep(.45,.8,texture(tNoise,vec2(dot(vP.xz,T.xz)*.35,vP.y*.02)+seed).b); if(abs(N.y)<.7) s.alb*=1.0-.28*st*REC(6).w;
#ifdef LAND
  if(vK.z>1.5) piece(int(vK.z+.5),vC,(fwidth(vP.x)+fwidth(vP.y)+fwidth(vP.z))*.6,tt,r7.y,mid,mac,s);
#endif
  vec4 c=shade(s,N); emit(c,s.N,s.rough,vec2(0),0.0); return; }
 if(kind==7){ float y=vP.y/.16; float f=fract(y); s.alb=wt*.42*(.8+.4*mac.r); s.N=normalize(N+vec3(0,mix(-.9,.9,f)*(1.0-smoothstep(.3,.8,fwidth(y))),0)); s.alb*=mix(mix(.35,1.0,smoothstep(.0,.35,f)),.72,smoothstep(.3,.8,fwidth(y))); s.rough=.45; s.metal=.35; s.spec=.05; vec4 c=shade(s,N); emit(c,s.N,s.rough,vec2(0),0.0); return; }
 { vec2 f=fract(vC*vec2(max(1.0,floor(vB.x*0.0+4.0)),1.0)); float m=step(.12,f.x)*step(f.x,.88); s.alb=tt*.6; s.rough=.4; s.spec=.05; vec4 c=shade(s,N); vec3 R=reflect(-V,N); vec3 w=mix(vec3(1.0,.70,.38),vec3(1.0,.52,.22),step(200.0,0.0)); vec2 pn=vec2(f.x,fract(vP.y/1.35)); float py=floor(vP.y/1.35),seam=smoothstep(.0,.05+fwidth(vP.y)*.7,min(pn.y,1.0-pn.y)),rib=.72+.28*smoothstep(.10,.30,abs(pn.x-.5)),lampg=.42+1.5*pow(1.0-fract(vC.y),2.2)+.28*exp(-abs(fract(vP.y/8.1)-.12)*9.0); float br=lampg*rib*mix(.45,1.0,seam)*(.86+.28*hash12(vec2(py,floor(vC.x*4.0)+seed*31.0)))*(.8+.4*texture(tNoise,vP.xy*.11+vP.z*.07).r); c.rgb=mix(c.rgb,cityRefl(vP,R)*.22+uLit*w*br*1.5,m); emit(c,N,.3,vec2(0),0.0); }
#else
 T=abs(N.y)>.9?vec3(1,0,0):normalize(cross(vec3(0,1,0),N)); float bw=vB.x; vec4 r2=REC(2),r3=REC(3),r4=REC(4),r5=REC(5),r6=REC(6); int st=int(r0.z+.5); float sh=dot(N,uSun)>0.0?sunShadow(vP,N):0.0; vec3 v=vec3(dot(V,T),V.y,max(dot(V,N),.05)),l=vec3(dot(uSun,T),uSun.y,dot(uSun,N)); vec2 slope=clamp(v.xy/v.z,-9.0,9.0),ls=l.z>.01?l.xy/l.z:vec2(0);
#if PART==1
 bool shop=kind==1,lobby=!shop;
#else
 const bool shop=false,lobby=false;
#endif
 vec2 sz=shop||lobby?vec2(bw,r6.y):vec2(bw,r0.y); vec2 P=vC*sz; vec2 dPx=dFdx(P),dPy=dFdy(P); vec2 fw=(abs(dPx)+abs(dPy)); float lod=smoothstep(.35,.85,max(fw.x/sz.x,fw.y/sz.y));
#ifdef LAND
 #define VC vc
 gS=min(vec2(1.0),v.z/max(abs(v.xy),vec2(.02))); bool box=false; vec2 vc=vC; float px=max(fw.x,fw.y); bd=mod(r7.z,8.0); lk=0.0;
#if PART==0
 float lz=floor(r7.z*.125); lk=mod(lz,16.0); if(lk<.5&&bd>1.5) lk=bd<3.5?6.0:11.0; if(st==1||st==2||kind==10) lk=0.0;
 gb=0.0; if(lk>.5){ if(kind==4){ /* many sides of houses have windows as well, in some of their bays */ float g=hash11(seed*13.0); gb=uCity==2?(g<.78?.55:0.0):uCity==3?(g<.6?.6:0.0):0.0; if(gb>0.0) kind=P.y<0.0?3:0; } bool yd=kind==0&&vK.y>1.5; if(kind==0&&vK.z>.5&&vK.z<1.5) kind=3; /* ground floors without shops all have doors */ float w=r2.x*bw; cS=sz; nW=vB.z*bw; nF=kind==3||vK.z<.5?999.0:vK.z-2.0; cV=yd?0.0:r7.x; cQ=seed; cG=r6.y; cA=st==5?1.0:0.0; cW=yd?vec4(bw*.27,sz.y*.26,bw*.73,sz.y*.78):vec4((bw-w)*.5,r2.z*sz.y,(bw+w)*.5,(r2.z+r2.y)*sz.y); rE=lz>15.5?.115:DEEP[int(lk)]; rl=1.0-smoothstep(.30*rE,.85*rE,px);
  if(lod<.98){ stand(P,slope,kind,px); if(kind==3&&P.y>=0.0) kind=0; box=hI>.5; vc=P/sz; } }
#else
 if(kind==1){ /* a shop */ float l=floor(r7.z*.125),k=mod(l,16.0); dU=l>15.5?.115:k>.5?DEEP[int(k)]:.04; rE=.34; cS=sz; nW=vB.z>.5?vB.z*bw:9e3; cQ=seed; wLay=r1.x; wRep=r1.y; wCol=wt; rl=1.0-smoothstep(.30*rE,.85*rE,px); if(lod<.98){ stand(P,slope,kind,px); box=hI>.5; } else { cX=P.x; shopOf(floor(P.x/bw)); } vc=vec2(P.x/bw,.5); }
#endif
#else
 #define VC vC
#endif
 vec2 wuv=P/r1.y+vec2(seed*7.3,seed*3.1); vec2 wx=dPx/r1.y,wy=dPy/r1.y;
 vec2 cell=floor(VC); vec4 rc; float dB=r2.w,dA=0.0,arch=st==5?1.0:0.0,pier=0.0; float cw=1.0-r7.x*step(.5,hash11(cell.x*1.37+seed*57.0)); if(st==1&&!shop&&!lobby){ pier=r5.x*bw*.5; dA=r5.y; float w=r2.x*(bw-2.0*pier); rc=vec4((bw-w)*.5,r2.z*sz.y,(bw+w)*.5,(r2.z+r2.y)*sz.y); } else { float w=r2.x*bw*cw; rc=vec4((bw-w)*.5,r2.z*sz.y,(bw+w)*.5,(r2.z+r2.y)*sz.y); }
 float has=1.0; if(kind==9||kind==10) has=0.0; if(kind==4) has=step(.86,hash12(cell+seed*31.0))*step(.5,hash11(seed*13.0)); if(kind==3&&vC.y<-1.0) has=0.0; if(kind==0&&vK.y>1.5) rc=vec4(bw*.27,sz.y*.26,bw*.73,sz.y*.78);
 
#if defined LAND && PART==0
 #define DOORS isDoor(cell,3)
#else
 #define DOORS mod(cell.x,3.0)==1.0
#endif
 float door=0.0; if(kind==3){ has=step(-1.0,vC.y); if(DOORS){ door=1.0; rc=vec4(bw*.5-.62,-3.0,bw*.5+.62,sz.y*.80); has=1.0; } }
#if defined LAND && PART==0
 if(lk>.5){ if(kind==3){ has=1.0; if(door>.5){ rc=doorway(); dB=max(dB,.17); arch=0.0; } } if(vB.z>.5&&(P.x<0.0||P.x>nW)||kind==0&&cell.y>=nF||kind==4||blind(cell.x)) has=0.0; if(box) has=0.0; }
#endif

 float shut=0.0; vec4 sg=vec4(0); float signId=0.0; if(shop){ float hs=hash12(vec2(cell.x,seed*91.0)); shut=step(.88,hs); rc=vec4(.32,.0,bw-.32,sz.y-1.35); dB=.32; arch=0.0; signId=mod(r7.w+cell.x*7.0+floor(seed*40.0),64.0); has=1.0; } if(lobby){ rc=vec4(.38,.12,bw-.38,sz.y-.9); dB=.45; arch=0.0; has=1.0; }
 vec4 rw=rc; // the opening as it is seen from far away
#if defined LAND && PART==1
 if(shop){ float x=P.x-cell.x*bw; shut=0.0; dB=.06; rw=vec4(pw,sY,bw-pw,sB); bool cl=sC&&uCity!=1; if(sO) rc=rw; else if(abs(x-sD)<.55){ door=1.0; rc=vec4(sD-.5,.045,sD+.5,sB); dB=.40; } else { rc=x<sD?vec4(pw,sY,sD-.55,sB):vec4(sD+.55,sY,bw-pw,sB); if(rc.z-rc.x<.45) has=0.0; } if(cl||box) has=0.0; }
#endif
 // ---- trace the recesses
 int part=0; vec2 q=P; vec3 n=vec3(0,0,1); float sunv=1.0,ao=1.0,dep=0.0; float gm=0.0; vec2 f=P-cell*sz; vec2 gc=cell;
 if(lod<.999
#ifdef LAND
  &&!box
#endif
  ){ if(dA>0.0&&kind==0){ float x=P.x-cell.x*bw,lo=pier,hi=bw-pier; if(x>lo&&x<hi){ float x1=x-slope.x*dA; if(x1>lo&&x1<hi){ q=P-slope*dA; part=1; dep=dA; float xs=x1+ls.x*dA; sunv=smoothstep(lo-.03,lo+.03,xs)*(1.0-smoothstep(hi-.03,hi+.03,xs)); ao=.45+.55*sat(min(x1-lo,hi-x1)/(dA*.9)); } else { float e=x1<=lo?lo:hi,t=(x-e)/slope.x; q=P-slope*t; n=vec3(x1<=lo?1.0:-1.0,0,0); part=3; dep=t; float xs=e+ls.x*t; sunv=step(lo-.001,xs)*step(xs,hi+.001); ao=1.0-.5*t/dA; } } }
  if(part!=3&&has>.5){ vec2 c2=vec2(cell.x,floor(q.y/sz.y)); f=q-c2*sz; gc=c2; if(shop||lobby||kind==3) f=vec2(q.x-cell.x*bw,shop||lobby?q.y:q.y+sz.y); if(kind==3) gc.y=-1.0; if(kind==0&&dA==0.0) gc=cell; if(inWin(f,rc,arch)){ vec2 f1=f-slope*dB; if(inWin(f1,rc,arch)){ f=f1; part=2; gm=1.0; dep+=dB; vec2 e=f1+ls*dB; float so=.02+dB*.06; sunv*=smoothstep(rc.x-so,rc.x+so,e.x)*(1.0-smoothstep(rc.z-so,rc.z+so,e.x))*smoothstep(rc.y-so,rc.y+so,e.y)*(1.0-smoothstep(rc.w-so,rc.w+so,e.y)); vec2 m=min(f1-rc.xy,rc.zw-f1); ao*=(.5+.5*sat(m.x/(dB*1.1)))*(.45+.55*sat((rc.w-f1.y)/(dB*1.4))); }
    else { vec2 tt2=vec2(slope.x>0.0?(f.x-rc.x)/slope.x:(f.x-rc.z)/min(slope.x,-1e-4),slope.y>0.0?(f.y-rc.y)/slope.y:(f.y-rc.w)/min(slope.y,-1e-4)); float t=min(tt2.x,tt2.y); bool sd=tt2.x<tt2.y; if(arch>.5&&t>dB) sd=false; t=min(t,dB); f-=slope*t; n=sd?vec3(sign(slope.x),0,0):vec3(0,sign(slope.y),0); part=3; vec2 e=f+n.xy*.01+ls*t; sunv*=inWin(e,rc,arch)?1.0:0.0; ao*=mix(1.0,.42,t/dB)*(n.y<0.0?.6:1.0); dep+=t; } } } }
#ifdef LAND
 if((lk>.5&&(kind==0||kind==3)||shop)&&lod<.98){ if(box){ part=4; n=hN; } if(px<.3){ vec2 k=among(part==2||part==3?f+gc*sz:P,box?rE-hT:part==2?-dB:part==3?-dep:0.0,ls,sh>0.0&&l.z>.01); sunv*=k.x; ao*=mix(1.0,k.y,1.0-smoothstep(.15,.3,px)); } }
#endif
 float cx=cov(P.x,bw,rw.x,rw.z,fw.x),cy=(shop||lobby)?step(rw.y,P.y)*step(P.y,rw.w):cov(P.y,sz.y,rw.y,rw.w,fw.y); float mask=has*mix(gm,cx*cy,lod); if(kind==4) mask*=1.0-lod*.9;
 // ---- solid parts
 vec4 col=vec4(0); vec3 outN=N; float outR=.8; vec2 fc=P-cell*sz; bool spG=false; if(mask<.995){ s.N=normalize(T*n.x+vec3(0,1,0)*n.y+N*n.z); vec3 gN=s.N; float dirt=r6.w; bool trimP=false; float bump=.9; if(part==1){ spG=false; }
#if defined LAND && PART==0
  if(lk>.5){ float yg=kind==4?min(P.y+cG,vP.y):P.y+cG; vec3 ac=unpackRGB(r6.z); if(box) thing(P,yg,dPx,dPy,px,mid,tt,ac,s);
   else { vec2 sc=part==3?(abs(n.x)>.5?vec2(gS.x,1.0):vec2(1.0,gS.y)):vec2(1.0),uv=part==3?abs(n.x)>.5?vec2(q.x+dep*2.0,f.y+gc.y*sz.y):vec2(f.x+gc.x*sz.x,q.y+dep*2.0):P; float RR=(rc.z-rc.x)*.5; vec2 a=fc-vec2((rc.x+rc.z)*.5,rc.w-RR); float ar=length(a),aw=lk==4.0?.26:lk==3.0?.13:max(BAND[int(lk)].x,.10); bool ring=arch>.5&&part==0&&has>.5&&a.y>0.0&&ar<RR+aw&&lod<.9,cut=part==3&&(lk==5.0||lk==7.0||lk==13.0||door>.5&&n.y>.5);
    if(ring&&(lk>4.5||lk<2.5)||cut){ layer(4.0,(ring?vec2(atan(a.x,a.y)*RR,ar):uv)/1.9+seed,dPx*sc/1.9,dPy*sc/1.9,.6,s,tt); if(ring){ float g=abs(fract(atan(a.x,a.y)*RR/.24)-.5)*.24; s.alb*=mix(1.0,.55,smoothstep(.012,.004,.12-g)*(1.0-smoothstep(.006,.03,px))); } }
    else { layer(r1.x,(ring?vec2(ar,atan(a.x,a.y)*RR):uv)/r1.y+vec2(seed*7.3,seed*3.1),wx*sc,wy*sc,bump,s,wt); if(px<.14&&part==0) aged(P,yg,dPx,dPy,px,r1.x,mid,mac,wt,tt,kind,s); }
    if(kind==9&&lk==12.0&&vK.z<.5&&vP.y<6.3) rim(P.x,P.y,px,mid,mac,s); if((kind==4||gb>0.0)&&part==0) gable(P,yg,dPx,dPy,px,r1.xy,mid,mac,wt,tt,ac,kind==4,s); if(kind==4&&vc.y<0.0&&lod<.98) side(vec2(P.x,yg-.16),-P.y,fw,r1.x,seed,mid,tt,s); }
   if(kind==3&&lod<.5&&uLit>.01&&h7.y==11.0&&hI!=11.0){ vec2 d=P-(b7.xy+b7.zw)*.5; s.emi+=s.alb*vec3(1.0,.70,.40)*uLit*uPow*1.1/(.12+dot(d,d)*1.7); }
  } else {
#endif
#if defined LAND && PART==1
  if(shop){ if(box){ if(hI==16.0) board(P,dPx,dPy,signId,1.0-smoothstep(.006,.03,px),mid,s); else thing(P,P.y,dPx,dPy,px,mid,tt,unpackRGB(r6.z),s); } else if(part==3&&n.y>.5) layer(4.0,vec2(q.x,dep)/1.9,dPx/1.9,dPy/1.9,.5,s,vec3(.8)); else { s.alb=sP*(.72+.4*mid.g); s.rough=.4; s.spec=.05; } }
  else {
#endif
  float isSp=(part==1)?1.0:((st==2||st==3)&&(kind==0||kind==10)&&part==0&&fc.x>rc.x&&fc.x<rc.z&&(fc.y<rc.y||fc.y>rc.w))?1.0:0.0; if(st==2&&lod>.5) isSp=1.0;
  if(shop){ float yb=sz.y-1.35; if(P.y>yb+.10&&P.y<sz.y-.28&&fc.x>.12&&fc.x<bw-.12&&part==0){ vec2 su=vec2((fc.x-.12)/(bw-.24),(P.y-yb-.10)/(sz.y-.38-yb)); float asp=(bw-.24)/(sz.y-.38-yb)/4.0; vec2 k=vec2((su.x-.5)*max(asp,1.0)+.5,(su.y-.5)*max(1.0/asp,1.0)+.5); float sx=mod(signId,4.0),sy=floor(signId/4.0); vec2 g=vec2(clamp(k.x,.004,.996),clamp(k.y,.02,.98)); vec2 a=(vec2(sx,15.0-sy)+g)/vec2(4.0,16.0); sg=textureGrad(tSign,a,uMip.y*dPx/vec2(4.0*bw,99.0),uMip.y*dPy/vec2(bw*4.0,16.0)); s.alb=sg.rgb; s.rough=.4; s.spec=.05; s.emi=sg.rgb*uLit*(sg.a*3.2+.55)*step(.25,hash11(signId+seed)); s.N=N; } else { trimP=true; } }
  else if(lobby) trimP=true; else if(isSp>.5&&st!=3){ vec3 sc=unpackRGB(r5.w); if(st==2){ s.alb=sc*.8; s.rough=.14; s.spec=.05; spG=true; } else { vec2 uv=q/2.4+seed; layer(r5.z,uv,dPx/2.4,dPy/2.4,.5,s,sc); if(r5.z>17.0) { s.rough=.42; s.metal=.3; } float rib=abs(fract(q.x/bw*3.0)-.5); s.alb*=.72+.4*smoothstep(.02,.08,rib); } }
  else if(st==2&&part==0&&kind==0){ s.alb=unpackRGB(r1.w); s.rough=.32; s.metal=.65; s.spec=.05; }
  else { if(kind==3||(part==3&&st!=5)) trimP=true; }
  bool sill=false; if(part==0&&kind==0&&has>.5&&st!=2&&st!=3&&lod<.9){ float dy=rc.y-fc.y; if(dy>0.0&&dy<.15&&fc.x>rc.x-.09&&fc.x<rc.z+.09){ trimP=true; sill=true; s.N=normalize(s.N+vec3(0,dy<.04?.9:dy>.11?-.6:0.0,0)); } float sl=.075*max(ls.y,0.0); if(dy>.15&&dy<.15+sl&&fc.x>rc.x-.09&&fc.x<rc.z+.09) sunv*=.12; float uy=fc.y-rc.w; if(arch<.5&&uy>0.0&&uy<.24&&fc.x>rc.x-.12&&fc.x<rc.z+.12) trimP=mod(r7.z,8.0)>.5||st==4||hash11(seed*71.0)>.5; if(st==4&&(fc.x<rc.x-.02||fc.x>rc.z+.02)){ float cxn=fc.x<rc.x?fc.x/rc.x:(fc.x-bw)/(bw-rc.z); s.N=normalize(s.N+T*cxn*.9); } }
  if(isSp<.5||st==3||kind==4||kind==9){ if(!(shop&&sg.a+luma(sg.rgb)>0.0)&&!(st==2&&kind==0)){ if(trimP){ vec2 uv=(part==3?vec2(dep*2.0,q.y):q)/2.4+seed; vec3 em=s.emi; layer(r7.y,uv,dPx/2.4,dPy/2.4,.5,s,tt); s.emi=em; } else if(kind==10){ s.alb=vec3(.02); s.rough=.05; } else { vec2 uv=wuv; layer(r1.x,uv,wx,wy,bump,s,wt); }
#if PART==0
   if(kind==4&&vC.y<0.0&&lod<.98) side(vec2(P.x,vP.y-.16),-P.y,fw,r1.x,seed,mid,tt,s);
#endif
  } }
#ifdef LAND
  }
#endif
#ifdef LAND
 #define WIDE vB.z
 #define ADS (uCity==0||uCity==3)&&vB.z>1.5&&vK.z>4.5
#else
 #define WIDE vK.z
 #define ADS vK.z>2.5
#endif
  if(kind==4&&ADS&&hash11(seed*19.0+vK.y)<.42){ float wd=WIDE*bw; vec2 k=vec2((P.x-wd*.5)/(min(wd*.8,15.0))+.5,(vC.y-2.0-floor(seed*3.0))*sz.y/(min(wd*.8,15.0)*.26)); if(k.x>0.0&&k.x<1.0&&k.y>0.0&&k.y<1.0){ float si=floor(seed*63.0); vec2 a=(vec2(mod(si,4.0),15.0-floor(si/4.0))+vec2(k.x,.03+k.y*.94))/vec2(4.0,16.0); vec4 g=texture(tSign,a,uMip.x); float wear=smoothstep(.25,.62,mid.r+mac.g*.4); s.alb=mix(s.alb,mix(g.rgb*.5,vec3(.55,.53,.48),g.a)*(.5+luma(s.alb)),.62*wear); } }
  float grime=smoothstep(.42,.85,texture(tNoise,vec2(P.x*.21,vP.y*.017)+seed).b); s.alb*=(.70+.55*mac.r)*(.86+.28*mid.g)*(1.0-.38*grime*dirt); s.alb*=mix(1.0,.72+.28*smoothstep(0.0,3.5,vP.y),dirt); if(part==0&&has>.5&&lod<.9&&kind!=1){ float bx=smoothstep(.5,0.0,abs(abs(fc.x-bw*.5)-(rc.z-rc.x)*.5)); float by=sat((rc.y-.15-fc.y)/.9); s.alb*=1.0-.30*dirt*bx*step(fc.y,rc.y-.15)*(1.0-by)*mid.b*1.6; } s.sun=sunv; s.sh=sh; s.ao=ao; if(part==3&&n.z<.5||part==4&&n.z<.95) { s.sh=dot(s.N,uSun)>0.0?sh:0.0; }
  col=shade(s,gN); if(spG&&dist<1e5){ float fr=.05+.95*pow(1.0-v.z,5.0); vec3 R=reflect(-V,N); col.rgb=mix(col.rgb,cityRefl(vP,R),fr*.9+.10); } if(kind==10){ float fr=.12+.8*pow(1.0-v.z,5.0); vec3 R=reflect(-V,N); vec3 bk=mix(skyFull(normalize(vec3(-V.x,max(-V.y,.02),-V.z))),irr(vec3(0,1,0))*.16,smoothstep(.0,.16,V.y))*unpackRGB(r3.x)*.8; /* from above one looks through it at the roof, not at the sky */ col.rgb=mix(bk,cityRefl(vP,R),fr+.2)+uLit*vec3(.5,.7,1.0)*(.004+step(.66,hash11(seed*7.3+.7))*.085*exp(-max(vC.y,0.0)*2.2)); /* some are lit from the roof up */ vec2 k=abs(fract(vC*vec2(1,2))-.5); if(max(k.x,k.y)>.475&&lod<.8) { s.alb=vec3(.3); s.metal=.6; s.rough=.4; col=shade(s,N); } } outN=s.N; outR=s.rough; }
 // ---- glass
 if(mask>.005){ vec3 gt=unpackRGB(r3.x); float refl=r3.y,type=r3.w; vec2 rs=rc.zw-rc.xy; vec2 w=(f-rc.xy)/rs; float fwm=r4.w; vec2 pn=max(r4.xy,vec2(1)); if(shop){ pn=vec2(max(1.0,floor(bw/1.7)),1.0); fwm=.05; refl=.10; type=2.0; gt=vec3(.86,.9,.88); } if(lobby){ pn=vec2(2,2); fwm=.05; refl=.14; type=3.0; gt=vec3(.85,.9,.9); }
#if defined LAND && PART==1
  if(shop){ pn.x=max(1.0,floor(rs.x/1.3+.35)); fwm=uCity==0?.036:.052; }
#endif
  vec2 pc=w*pn,pi=floor(pc),pf=fract(pc)*rs/pn; vec2 pe=min(pf,rs/pn-pf); vec2 oe=min(f-rc.xy,rc.zw-f); float fr=min(pe.x,pe.y); bool frame=(fr<fwm*.5||min(oe.x,oe.y)<fwm)&&lod<.6; if(arch>.5){ float RR=rs.x*.5; vec2 c=vec2((rc.x+rc.z)*.5,rc.w-RR); if(f.y>c.y&&length(f-c)>RR-fwm) frame=lod<.6; }
  bool bulk=shop&&f.y<.50&&lod<.9; float dz=bw*(.2+.5*hash12(vec2(cell.x,seed*7.0))); bool dr=(shop||lobby)&&abs(f.x-dz)<.55&&f.y<2.35; 
#if defined LAND && PART==0
  Surf dg; bool solid=false,own=false; vec2 bn=vec2(0); float bar=0.0; vec3 fcol=unpackRGB(r4.z); if(lk>.5&&(uCity==0||uCity==3)){ float z=hash12(gc*3.1+seed*19.0); if(z>.52) fcol=z<.70?vec3(.44,.45,.45):z<.84?vec3(.60,.59,.55):z<.93?vec3(.15,.095,.055):vec3(.05,.12,.09); } if(lk>.5&&shut<.5){ /* thin bars: how much of the pixel they cover, not whether its middle hits one. From far away: their share of the window */ vec2 p=max(fw,vec2(1e-4)),h=vec2(fwm*.5),k=max(max(min(pe+p*.5,h)-max(pe-p*.5,-h),0.0)/p,sat((fwm-oe)/p+.5)); k=mix(k,sat((pn+1.0)*fwm/rs),smoothstep(.5,1.4,p*pn/rs)); if(arch>.5){ float RR=rs.x*.5; vec2 c=f-vec2((rc.x+rc.z)*.5,rc.w-RR); if(c.y>0.0) k.x=max(k.x,sat((length(c)-RR+fwm)/px+.5)); } bar=1.0-(1.0-k.x)*(1.0-k.y); frame=bar>.985; }
  if(lk>.5&&lod<.9){ if(door>.5){ own=true; float h=hash12(vec2(cell.x,seed*71.0)); dg=surf(vP-N*dB,N,V); solid=leaf(f-rc.xy,rs,px,h,h<.45?unpackRGB(r6.z):h<.75?unpackRGB(r4.z)*.55:vec3(.13,.062,.035),mid,dg)<.5; frame=false; bar=0.0; }
   else { /* bars and frames have a slope to the glass */ vec2 mp=rs/pn*.5; bn=oe.x<fwm||oe.y<fwm?(oe.x<oe.y?vec2(f.x<rc.x+rs.x*.5?1:-1,0)*step(fwm*.45,oe.x):vec2(0,f.y<rc.y+rs.y*.5?1:-1)*step(fwm*.45,oe.y)):pe.x<pe.y?vec2(pf.x<mp.x?1:-1,0):vec2(0,pf.y<mp.y?1:-1);
    if(kind==3&&(uCity==0||uCity==3)&&px<.05){ /* a grille on the ground floor */ vec2 u=f+slope*(dB-.03)-rc.xy; float k=bars(uCity==0?u:vec2(u.x+u.y,u.x-u.y)*.72,max(px,.002)); if(k>ign(gl_FragCoord.xy)){ own=solid=true; dg=surf(vP-N*(dB*.3),N,V); dg.alb=mix(uCity==0?vec3(.33,.34,.33):vec3(.10,.12,.12),vec3(.18,.085,.04),smoothstep(.5,.7,mid.g)); dg.rough=.45; dg.metal=.4; bn=vec2(0); } } } }
  #define SOLID own?solid:(shut>.5||bulk&&!dr||frame)
#elif defined LAND
  Surf dg; bool solid=false,own=false; float bar=0.0; if(shop&&lod<.9){ own=true; if(sO) ; else if(door>.5){ dg=surf(vP-N*dB,N,V); solid=entry(f-rc.xy,rs,1.0-smoothstep(.008,.03,px),mid,dg)<.5; }
   else { vec2 p=max(fw,vec2(1e-4)),h=vec2(fwm*.5),k=max(max(min(pe+p*.5,h)-max(pe-p*.5,-h),0.0)/p,sat((fwm-oe)/p+.5)); const float yt=2.28; if(uCity>0&&rc.w-yt>.32){ /* small panes above the large ones */ k.y=max(k.y,sat((.03-abs(f.y-yt))/p.y+.5)*min(1.0,.06/p.y)); if(f.y>yt&&uCity!=3){ float m=rs.x/max(1.0,floor(rs.x/.34+.5)); k.x=max(k.x,sat((.012-abs(fract((f.x-rc.x)/m+.5)-.5)*m)/p.x+.5)*min(1.0,.024/p.x)); } }
    bar=1.0-(1.0-k.x)*(1.0-k.y); if(bar>.985){ solid=true; dg=surf(vP-N*dB,N,V); dg.alb=sP*(.8+.35*mid.g); dg.rough=.38; dg.spec=.05; if(oe.x<fwm||oe.y<fwm) dg.N=normalize(N+(oe.x<oe.y?T*(f.x<(rc.x+rc.z)*.5?1.0:-1.0)*step(fwm*.5,oe.x):vec3(0,f.y<(rc.y+rc.w)*.5?1.0:-1.0,0)*step(fwm*.5,oe.y))*.7*(1.0-smoothstep(.006,.02,px))); } } }
  #define SOLID own?solid:(shut>.5||bulk&&!dr||frame)
#else
  #define SOLID shut>.5||bulk&&!dr||frame||door>.5&&f.y<2.3+max(0.0,sz.y*.8-2.9)&&abs(f.x-bw*.5)<.52
#endif
  if(SOLID){ Surf g=surf(vP-N*dB,N,V);
#ifdef LAND
  if(own) g=dg; else
#endif
  if(shut>.5){ float y=fract(f.y/.09); g.N=normalize(N+vec3(0,cos(y*6.283)*.7*(1.0-lod),0)); g.alb=vec3(.42,.43,.44)*(.6+.6*mac.r); g.rough=.45; g.metal=.4; vec2 k=(f-vec2(bw*.5,1.4))*vec2(.9,1.4); float gf=smoothstep(.02,.0,abs(sin(k.x*4.0+sin(k.y*5.0+seed*40.0)*1.3+texture(tNoise,k*.12+seed).r*9.0)*.35+k.y*.6)-.06)*step(length(k*vec2(.6,1.0)),1.0); g.alb=mix(g.alb,hash32(vec2(cell.x,seed*50.0))*.8,gf*step(.35,hash11(seed*9.0+cell.x))); } else if(door>.5&&!frame){ vec2 e=abs(vec2(f.x-bw*.5,mod(f.y,1.1)-.55)); g.alb=mix(unpackRGB(r4.z),vec3(.10,.05,.03),.6); if(max(e.x-.18,e.y-.12)<.2&&max(e.x-.18,e.y-.12)>.16) g.alb*=.5; g.rough=.35; } else if(bulk){ g.alb=mix(vec3(.05),unpackRGB(r6.z),.7); g.rough=.4; } else { g.alb=shop||lobby?vec3(.12):unpackRGB(r4.z); g.rough=.45; g.spec=.05; if(st==2){ g.metal=.5; }
#if defined LAND && PART==0
     if(lk>.5){ g.alb=fcol; g.N=normalize(N+(T*bn.x+vec3(0,bn.y,0))*.75*(1.0-smoothstep(.006,.02,px))); g.alb*=(.80+.35*mid.g)*(1.0+.18*bn.y); g.alb=mix(g.alb,vec3(.30,.27,.22),.35*smoothstep(.55,.8,texture(tNoise,f*1.7+gc*.31).b)); }
#endif
     }
    g.sun=sunv; g.sh=sh; g.ao=ao; vec4 c=shade(g,N); col+=c*mask; outN=mix(outN,g.N,step(.5,mask)); outR=g.rough; }
  else { bool ajar=false; float dim=1.0;
#if defined LAND && PART==0
   if(lk>.5){ gt=vec3(.80,.84,.82); dim=.46; vec3 z=hash32(gc*1.7+seed*29.0); if(lod<.5&&kind==0&&z.x<(uCity==3?.27:uCity==0?.24:.12)) ajar=uCity==1?pi.y<.5:pi.x==floor(z.y*pn.x); mFar=px>.045; }
#elif defined LAND
   mFar=px>.06;
#endif
   vec2 ph=hash22(gc*7.0+pi+seed*51.0)-.5; float wob=st==2||lobby?.0045:.017; vec2 wv=(texture(tNoise,gc*.279+w*.018+seed).rg-.5)*(st==2?.010:.045); vec3 gN=normalize(N+T*(ph.x*wob*2.0+wv.x)+vec3(0,1,0)*(ph.y*wob*2.0+wv.y)); float nv=max(dot(gN,V),.03); float F=ajar?0.0:mix(max(refl*(st==2||lobby?1.0:.72),.05),1.0,pow(1.0-nv,5.0)); if(ajar) gt=vec3(1); float vis; vec3 bo; giAt(vP,N,vis,bo); vec3 am=(irr(N)*vis+bo+nightLight(vP,N))*ao; float sl=max(l.z,0.0)*sh*sunv;
   vec3 rd=vec3(-v.xy,v.z),day=am*.30+uSunCol*sl*.045,in3; float mpp=sqrt(fw.x*fw.y),z;
   if(shop||lobby){ float nb=bw>4.2?1.0:2.0,g=floor(cell.x/nb); vec3 h=hash32(vec2(g+3.0,seed*91.0)); vec2 q=vec2(f.x+(cell.x-g*nb)*bw,f.y); vec3 bx=vec3(bw*nb,shop?sz.y-.75:sz.y-.5,shop?8.0:9.0); float k=shop?uSort[int(signId)]:8.0+floor(h.x*3.999);
#ifdef LAND
    float kw=shop?floor(k*.125):0.0; k-=8.0*kw;
    if(lobby) k=uCity==0?h.x<.45?9.0:h.x<.70?8.0:h.x<.85?10.0:11.0:h.x<.62?8.0:11.0; /* halls of old houses, only a few of the other kind in Hanlu Bay */
#endif
    vec3 c=pic(q,bx,rd,ROOM+floor(k*.25),2.0,mod(k,4.0),step(.5,h.y),mpp,dist,z);
#ifdef LAND
    if(lobby){ c=mix(vec3(luma(c)),c,k==8.0?.75:k==10.0?.14:.42)*(uCity==0?vec3(1.02,1.0,.96):vec3(1.08,1.0,.88)); /* lamps of one colour through a camera set for another: green and yellow like nothing in a real street */ }
#endif
    c*=mix(vec3(1),vec3(.84,.96,1.16),h.z*.6); in3=c*(day*.55*exp(-z*.26)+mix(.13,lobby?1.0:1.35,uLit)*(.8+.5*uNight)*uPow);
#if defined LAND && PART==1
    if(shop){ if(sO){ F=0.0; in3+=c*day*.4*exp(-z*.4); } if(sC) in3=vec3(.60,.53,.40)*(.93+.07*sin(f.x*37.0))*((am*.5+uSunCol*sl*.7)/PI+vec3(.05,.035,.02)*uLit*uPow); else { vec3 em; vec4 o=goods(f,rd,kw>.5?7.0+kw:k,sO?(uCity==0?.52:.64):sY,fract(hash12(vec2(cell.x,seed*13.0))),mpp,em); in3=mix(in3,o.rgb*((am*(sO?.9:.62)+uSunCol*sl*.85)/PI+vec3(1.0,.80,.56)*(.05+.85*uLit)*uPow),o.a)+em; } }
#endif
   }
   else { bool office=type>.5&&type<1.5; float nb=max(1.0,floor((office?7.0:5.2)/bw+.5)); vec2 g=vec2(floor(gc.x/nb),gc.y); vec3 h=hash32(g*1.9+seed*77.0+3.0),h2=hash32(gc*2.3+seed*41.0+9.0); vec3 bx=vec3(bw*nb,sz.y-.10,office?8.0:5.2); float k=office?10.0+floor(h.x*3.999):floor(h.x*9.999); if(type>1.5&&fract(h.x*17.3)<.7) k=14.0+floor(h.x*1.999);
    float on=uPow*step(1.0-r3.z*mix(.30,1.0,uLit),hash12(g+seed*123.0+floor(uTime*.004+hash12(g)*9.0)))*(.13+.65*uLit+1.75*uNight); vec3 lamp=mix(vec3(1.05,.86,.66),office?vec3(.90,1.0,1.06):vec3(1.0,.93,.84),h.z);
    vec3 c=pic(vec2(f.x+(gc.x-g.x*nb)*bw,f.y),bx,rd,ROOM+3.0,4.0,k,step(.5,h.y),mpp,dist,z)*(.62+.6*h.z); on*=dim; in3=c*(day*.55*dim*exp(-z*.36)+on*lamp*1.5);
    vec3 far3=vec3(.05)*day; if(lod>.4&&uLit>.02) far3+=r3.z*uLit*uPow*glitter(P/vec2(bw,sz.y),fw/vec2(bw,sz.y),seed)*mix(vec3(1.0,.66,.36),vec3(.95,.92,.86),hash12(floor(P/vec2(bw,sz.y)*.25)+seed*17.0))*(.45+1.05*uNight)*dim;
#if defined LAND && PART==0
    if(lk>.5) far3+=vec3(.62,.60,.55)*.30*(am*.5+uSunCol*sl*.75)/PI; /* the curtains, from far away */
#endif
    in3=mix(in3,far3,smoothstep(.5,1.0,lod));
#if defined LAND && PART==0
    if(lk>.5){ if(lk!=13.0&&lod<.98){ vec2 sl2=rd.xy/max(rd.z,.12),p=f-rc.xy; vec3 lt=(am*.60+uSunCol*sl*.80)/PI*(.55+.45*smoothstep(0.0,.35,(rs.y-p.y)/rs.y+.1)); vec4 d=hang((p+sl2*.09)/rs,p+sl2*.09,rs,vec3(mix(fract(h.x*7.13),h2.x,.45),h2.yz),px); vec2 g=(p/rs-vec2(.25+.5*h2.y,.40+.45*h2.x))*rs; in3=mix(in3,d.rgb*(lt+on*lamp*vec3(1.0,.74,.50)*(.22+.62*exp(-1.3*dot(g,g)))),d.a*(ajar?.35:1.0)*(1.0-.6*smoothstep(.6,1.0,lod)));
      if(px<THINGS&&fract(h2.x*31.7)<.40){ vec3 em; vec4 o=still(p+sl2*.05,rs,vec3(fract(h2.y*17.3),h2.z,fract(h2.x*53.1)),on,px,em); in3=mix(in3,o.rgb*(lt*1.15+on*lamp*.5),o.a)+em; } } }
    else
#endif
    if(st!=5){ vec2 p=f-rc.xy+rd.xy/max(rd.z,.12)*.09; vec4 d=drape(p/rs,p,vec3(mix(h.x*7.13-floor(h.x*7.13),h2.x,.35),h2.yz),office,fw.x); vec3 l=(am*.50+uSunCol*sl*.75)/PI*(.55+.45*smoothstep(0.0,.35,(rs.y-p.y)/rs.y+.1))+on*lamp*vec3(1.0,.74,.50)*.30; in3=mix(in3,d.rgb*l,d.a*(1.0-.6*smoothstep(.6,1.0,lod))); } }
   vec3 R=reflect(-V,gN); vec3 rf=F>0.0?cityRefl(vP,R):vec3(0); float a=.0016; vec3 H=normalize(uSun+V); float nh=max(dot(gN,H),0.0); vec3 gl=uSunCol*sl*min(D_GGX(nh,.022)*.25/max(nv,.12),1400.0)*F; vec3 c=in3*gt*(1.0-F)+rf*F*mix(vec3(1),gt*1.15,st==2?GT:.1)*mix(.55,1.0,ao)+gl;
#ifdef LAND
   if(bar>0.0) c=mix(c,FCOL*.95*(am+uSunCol*sl)/PI,bar);
#endif
   col+=vec4(c,.0)*mask; if(mask>.5){ outN=gN; outR=.06;
#ifdef LAND
    if(shop&&sO) outR=.9;
#endif
   } } }
 emit(vec4(col.rgb,col.a),outN,outR,vec2(0),0.0);
#endif
#endif
}`;
// what roofs are painted with in each city
const PAINT = { hanlu: [[.085, .19, .135], [.27, .105, .06], [.33, .35, .34], [.14, .17, .085]], ravipura: [[.58, .56, .50], [.33, .145, .075], [.20, .31, .40], [.42, .29, .14]], carillon: [[.15, .16, .175], [.19, .10, .075], [.24, .24, .22], [.12, .15, .13]], valdorne: [[.28, .30, .30], [.30, .13, .08], [.36, .33, .27], [.13, .18, .13]] };
// A call costs the main thread as much as ten blocks cost the chip. So blocks lie one behind the other in a few large shapes, and one call draws the wanted parts of all blocks in sight. In each block the triangles are sorted:
// walls, shops and lobbies, large bits, thin bits (ledges and sills: three fifths of all triangles, and thinner than a pixel a few blocks away). all: every block of the city, for whoever asks what is in sight
// They go to the graphics chip block by block and are never all here: two copies of 130 MB were more than some phones have. big: what of them is kept, see large()
function shape(gl, cs, all, big) {
  let n = 0, m = 0, v = 0, i = 0, ix = new Uint32Array(1 << 16); for (const c of cs) { n += c.n; m += c.m; } const A = gl.ARRAY_BUFFER, E = gl.ELEMENT_ARRAY_BUFFER, room = (T, bytes) => { const b = gl.createBuffer(); gl.bindBuffer(T, b); gl.bufferData(T, bytes, gl.STATIC_DRAW); return b; }, put = (T, b, at, a) => { gl.bindBuffer(T, b); gl.bufferSubData(T, at, a); };
  const g = new THREE.BufferGeometry(), cut = g.userData.cut = [] /* walls, shops, large bits of every block (more/small.js) */, P = room(A, n * 12), N = room(A, n * 4), K = room(A, n * 4), C = room(A, n * 16), I = room(E, m * 4);
  for (const c of cs) {
    const w = c.whole(), k = w.K, sort = v => { const q = k[v * 4]; return q === KIND.trim ? k[v * 4 + 1] === 9 ? 2 : 3 : q === KIND.shop || q === KIND.lobby ? 1 : q > KIND.trim && q < KIND.plain || q >= KIND.deck ? 2 : 0; }, n = [0, 0, 0, 0];
    put(A, P, v * 12, w.P); put(A, N, v * 4, w.N); put(A, K, v * 4, k); put(A, C, v * 16, w.C); for (let j = 0; j < c.m; j += 3) n[sort(w.I[j])] += 3;
    const a = n[0], b = a + n[1], body = b + n[2], at = [0, a, b, body]; all.push({ g, box: new THREE.Box3().setFromArray(w.P), at: i, a: i + a, b: i + b, body: i + body, end: i + c.m, d: 0, on: false }); cut.push([i, i + a, i + b, i + body]);
    if (ix.length < c.m) ix = new Uint32Array(c.m * 1.5 | 0); for (let j = 0; j < c.m; j += 3) { const q = sort(w.I[j]), o = at[q]; ix[o] = w.I[j] + v; ix[o + 1] = w.I[j + 1] + v; ix[o + 2] = w.I[j + 2] + v; at[q] += 3; } put(E, I, i * 4, ix.subarray(0, c.m)); if (big) large(w, ix, v, [0, a, b, body], big); v += c.n; i += c.m; }
  for (const [k, b, t, s, f] of [['position', P, 'FLOAT', 3], ['aN', N, 'BYTE', 4, true], ['aK', K, 'UNSIGNED_BYTE', 4, true], ['aC', C, 'FLOAT', 4]]) g.setAttribute(k, new THREE.GLBufferAttribute(b, gl[t], s, t === 'FLOAT' ? 4 : 1, n, f)); /* aK as well: whole numbers have to be turned into fractions for Apple's chips, and take four times the room there */
  g.setIndex(new THREE.GLBufferAttribute(I, gl.UNSIGNED_INT, 1, 4, m)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; }
// Of a block the walls and roofs of more than `least` square metres, and smaller ones high up: what is left of 1700 houses when a tower is as high as a cup (more/small.js). ix: its corner numbers, v too large, sorted; cut: where walls, shops and large bits begin
function large(w, ix, v, cut, big) {
  const X = w.P, map = new Int32Array(X.length / 3).fill(-1), used = [], tri = [[], [], []];
  for (let q = 0; q < 3; q++) for (let i = cut[q], e = cut[q + 1]; i < e; i += 3) {
    const a = (ix[i] - v) * 3, b = (ix[i + 1] - v) * 3, c = (ix[i + 2] - v) * 3, x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], u = X[c] - X[a], s = X[c + 1] - X[a + 1], t = X[c + 2] - X[a + 2], nx = y * t - z * s, ny = z * u - x * t, nz = x * s - y * u;
    const top = Math.max(X[a + 1], X[b + 1], X[c + 1]) / 50, m = 2 * big.least / (1 + top * top); if (nx * nx + ny * ny + nz * nz < m * m) continue; /* what is high up stands before the sky: a spire keeps its needle */ for (let j = 0; j < 3; j++) { const p = ix[i + j] - v; if (map[p] < 0) { map[p] = big.n++; used.push(p); } tri[q].push(map[p]); }
  }
  const some = (A, s) => { const o = new A.constructor(used.length * s); used.forEach((p, i) => { for (let j = 0; j < s; j++) o[i * s + j] = A[p * s + j]; }); return o; };
  big.l.push({ P: some(X, 3), N: some(w.N, 4), K: some(w.K, 4), C: some(w.C, 4), tri: tri.map(t => Uint32Array.from(t)) }); }
// the small parts of the houses lie behind the records, in the same texture, sorted by squares of 64 m
function small(pr, B, all) {
  if (!B?.n) return pr; const D = B.d, W = pr.w, M = new Map(), first = Math.ceil(W * pr.h / 3), h = Math.ceil((first + B.n) * 3 / W), data = new Float32Array(W * h * 4), v = new THREE.Vector3(), key = i => Math.floor((D[i] + D[i + 4]) / 128) * 4096 + Math.floor((D[i + 2] + D[i + 6]) / 128);
  data.set(pr.data); for (let i = 0; i < B.n * 12; i += 12) { let c = M.get(key(i)); if (!c) M.set(key(i), c = { box: new THREE.Box3(), at: 0, end: 0 }); c.end++; c.box.expandByPoint(v.fromArray(D, i)).expandByPoint(v.fromArray(D, i + 4)); }
  let at = first; for (const c of M.values()) { c.at = at; at += c.end; c.end = c.at; c.box.expandByScalar(1); all.push(c); }
  for (let i = 0; i < B.n * 12; i += 12) for (let j = 0, o = M.get(key(i)).end++ * 12; j < 12; j++) data[o + j] = D[i + j];
  for (const c of all) { c.at = FAR + c.at * 42; c.end = FAR + c.end * 42; } return { data, w: W, h }; }
export function buildFacades(P, city, tex) {
  const cells = [], R = city.packRecs(), pr = small(R, city.bits, cells), t = new THREE.DataTexture(pr.data, pr.w, pr.h, THREE.RGBAFormat, THREE.FloatType); city.bits = null; t.needsUpdate = true; t.onUpdate = shed;
  // how this city builds: its walls have programs of their own, without what only others need. BANDS: a bit for every value of bd that occurs, ARCHED: there are windows with round heads (relief.js)
  const CITY = ['hanlu', 'carillon', 'valdorne', 'ravipura'].indexOf(city.id); let BANDS = 0, ARCHED = false; for (let i = 0; i < R.data.length; i += 32) { const l = R.data[i + 30]; BANDS |= 1 << l % 8; ARCHED ||= R.data[i + 2] === 5 && l > 1.5; }
  const un = { uPaint: { value: (PAINT[city.id] ?? PAINT.hanlu).map(c => new THREE.Vector3(...c)) }, tRec: { value: t }, tSign: { value: tex.signs }, uSort: { value: tex.signs.sorts } };
  const [m, shops, bits] = [0, 1, 2].map(PART => surface({ vs: VS, fs: FS, uniforms: un, defines: { PART, CITY, BANDS, ARCHED: `${ARCHED}`, ...(P.lean && { LEAN: 1 }) } })); /* three programs: with the shop interiors in the same one, every wall pixel paid for them */
  const hm = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out float h; void main(){ h=position.y; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0); }', fragmentShader: 'precision highp float; in float h; out vec4 o; void main(){ o=vec4(h,0,0,1); }', side: THREE.DoubleSide }), hs = new THREE.Scene();
  // The houses close by hide most of the city, and the chip works out every wall it is given, seen or not. So their bare depth goes first: then each pixel of a wall (and of the ground, the cars, the trees behind it) is worked out only where it shows. A fifth to a half of the whole picture's time in the streets of a land; New Meridian's walls are cheap enough to do without. Close: 80 m, and further from high up, where one looks over the roofs
  const first = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: hm.vertexShader, fragmentShader: 'precision highp float; void main(){}', colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 });
  const all = [], shapes = [], gl = P.r.getContext(), big = CITY < 0 ? city.large = { least: P.lean ? 240 : 100, n: 0, l: [] } : null; gl.bindVertexArray(null); { let l = [], n = 0; for (const c of city.mesh.chunks.values()) { const s = c.n * 36 + c.m * 4; if (l.length && n + s > 2 ** 26) { shapes.push(shape(gl, l, all, big)); l = []; n = 0; } l.push(c); n += s; } shapes.push(shape(gl, l, all, big)); } P.r.resetState(); clearDesk();
  // what the camera of this moment sees, nearest first: worked out once for everything that is drawn with it
  const F = new THREE.Frustum(), M = new THREE.Matrix4(), at = new THREE.Vector3(); let now = -1;
  const look = (r, cam) => { if (now === r.info.render.frame) return; now = r.info.render.frame; F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), THREE.WebGLCoordinateSystem, cam.reversedDepth); at.setFromMatrixPosition(cam.matrixWorld);
    for (const b of all) { b.on = F.intersectsBox(b.box); b.d = b.box.distanceToPoint(at); } if (cam === P.camera) for (let i = 1; i < all.length; i++) { const b = all[i]; let j = i; for (; j && all[j - 1].d > b.d; j--) all[j] = all[j - 1]; all[j] = b; } };
  // a mesh that draws many ranges of its shape with one call, which three.js does for whatever says it is a BatchedMesh. l: the blocks, from, to: which part of one, unit: how a range counts its beginning, in bytes or corners
  const many = (scene, g, k, l, from, to, unit = 4) => { const s = new Int32Array(l.length), c = new Int32Array(l.length), o = Object.assign(new THREE.Mesh(g, k), { isBatchedMesh: true, _multiDrawStarts: s, _multiDrawCounts: c, _multiDrawCount: 0, _colorsTexture: null, _matricesTexture: null, _indirectTexture: null, matrixAutoUpdate: false, frustumCulled: false });
    o.onBeforeRender = (r, _, cam) => { look(r, cam); let n = 0; for (const b of l) { if (l === all ? !b.on || b.g !== g : b.box.distanceToPoint(at) > (P.lean ? 60 : 140) || !F.intersectsBox(b.box)) continue; const i = b[from], e = to(b, cam); if (e > i) { s[n] = i * unit; c[n++] = e - i; } } o._multiDrawCount = n; }; scene.add(o); return o; };
  const far = b => b.d > P.ih * .8 ? b.body : b.end;
  for (const g of shapes) { many(P.scene, g, m.main, all, 'at', b => b.a); many(P.scene, g, shops.main, all, 'a', b => b.b); many(P.scene, g, bits.main, all, 'b', far); many(P.shadow, g, m.shadow, all, 'at', (b, cam) => cam.R > 200 ? b.body : b.end); many(P.env, g, m.env, all, 'at', b => b.body); many(hs, g, hm, all, 'at', far);
    if (CITY >= 0) many(P.scene, g, first, all, 'at', b => b.d < 80 + 5 * Math.max(0, U.uCty.value.w) ? b.body : 0).renderOrder = -50; }
  if (cells.length) { const g = new THREE.BufferGeometry(); g.setDrawRange(0, 3); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); many(P.scene, g, bits.main, cells, 'at', b => b.end, 1); }
  return { heightScene: hs }; }
