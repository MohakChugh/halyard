// Instanced prop renderer: one shader, per-type instance lists sorted into 64 m cells and refilled around the camera every frame.
import * as THREE from 'three'; import { surface } from '../render/mats.js'; import { U } from '../render/glsl.js'; import { PREFABS, buildPrefab, PB, CARS } from './prefabs.js';
import { hypot, sin, cos } from '../core/exact.js'; import { breath, had, keep } from '../core/util.js'; import { CARV, CARF, CARM } from './carshade.js'; import { SCANF } from './surfaces.js'; import { SAND } from '../render/sand.js'; import { RIGV, RIGF, PANE } from './craft/shade.js'; import { artSheet } from './craft/art.js';
const WHEELED = /^(car_|bus)/; // these get the shader that draws what is on and in a vehicle
const RIGGED = /^(v_|longboat|matboat|rowboat|dragonboat|lorry|handcart|bus|car_)/; // and these the one for ships, trains and aircraft: craft/shade.js
const under = n => { const k = CARS[n.replace?.(/^car_/, '')]; return k ? [k.L / 2 - .12, k.W / 2 - .07] : n === 'bus' ? [5.9, 1.2] : null; }; // the ground it stands over
const CS = 64; let X0 = -1728, Z0 = -3456, CW = 70, CH = 108, Y0 = -3, Y1 = 420; // the grid covers New Meridian; the four lands ask for a wider one before the first Props is made
export const propGrid = (x = -1728, z = -3456, w = 70, h = 108, y0 = -3, y1 = 420) => { X0 = x; Z0 = z; CW = w; CH = h; Y0 = y0; Y1 = y1; };
// near prefab, far limit, then coarser stand-ins; s = casts shadows (2 = also in the far cascade)
export const LOD = { boardwalk: [['boardwalk', 70], ['boardwalkFar', 420]], ...Object.fromEntries(['sedan', 'hatch', 'suv', 'coupe', 'van', 'taxi', 'patrol', 'truck', 'tuk'].map(k => ['car_' + k, [...k === 'tuk' ? [] : [['car_' + k + 'Close', 15]], ['car_' + k, 62], ['car_' + k + 'Far', 420]]])), tank: [['tank', 190], ['tankFar', 1700]], potTree: [['potTree', 60], ['potTreeFar', 280]], clothesline: [['clothesline', 60], ['clotheslineFar', 300]], bags: [['bags', 34], ['bagsFar', 130]] };
export const RANGE = { boardwalk: 420, sigmast: 2600, mast: 4000, crane: 3000, billboard: 1500, clock: 1400, helipad: 900, pylon: 3000, hvacBig: 520, balcony: 420, escape: 240, escapeLow: 240, escapeTop: 240, antenna: 300, hvac: 260, fanUnit: 260, chimney: 300, skylight: 300, roofDoor: 260, coop: 280, roofDeck: 260, clothesline: 300, duct: 260, potTree: 280, awning: 300, blade: 300, canopy: 220, dish: 150, vent: 170, pipes: 170, lamp: 300, lampOld: 260, signal: 260, shelter: 240, metro: 240, kiosk: 240, shed: 260, stoop: 170, cafe: 180, cart: 170, hoop: 200, fence: 260, steam: 200, barrier: 160, dumpster: 170 }; export const BIG = new Set(['tank', 'crane', 'billboard', 'hvacBig', 'pylon', 'mast', 'shed', 'sigmast']), NOSH = new Set(['vent', 'cone', 'meter', 'dish', 'pipes', 'helipad', 'clock', 'skylight', 'antenna', 'coop']);
// Shadows of small things with many corners (two million triangles a frame in the lanes of Valdorne). name: [the plain version whose shadow will do farther than 28 m from the hero, up to how many metres it is thrown, the same on phones]; 0: only within those 28 m, -1: none at all
export const SHADE = {};
export const PVS = /* glsl */`in vec3 position; in vec4 aN,aC,aK; in vec2 aU; in vec4 iA; in vec3 iB; in vec2 iC; out vec3 vP,vN,vL; out vec2 vU; flat out vec4 vC,vK; flat out vec3 vI; flat out float vF; uniform vec2 uFar;
#ifdef SCAN
in vec4 aE; out vec4 vE;
#endif
#if !defined(CAR)&&!defined(RIG)
#define INDOORS /* vS.w: how much of the sky's light is missing at this corner, the fourth number of its normal (indoors() in more/carillon_kit.js). vS.xyz: colours that melt into each other from corner to corner (mellow() there), or less than nothing */
out vec4 vS;
#endif
#ifdef DYN
in vec4 iP; in vec2 iT; out vec4 vC0,vC1; vec3 tilt(vec3 p){ float c=cos(iT.y),s=sin(iT.y); p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c); c=cos(iT.x); s=sin(iT.x); p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c); return p; } // pitch and roll
#else
#define tilt(p) (p)
#endif
#ifdef CAR
${CARV}#endif
#ifdef RIG
${RIGV}#endif
#ifdef CAR
vec3 swing(vec3 p,vec2 a){ float c=cos(a.y),s=sin(a.y); p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c); c=cos(a.x); s=sin(a.x); p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c); return p; } vec3 unswing(vec3 p,vec2 a){ float c=cos(a.x),s=-sin(a.x); p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c); c=cos(a.y); s=-sin(a.y); p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c); return p; }
#endif
vec3 rot(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); }
vec3 hand(vec3 p){ float a=fract(uHour*aU.y)*6.2831853,c=cos(a),s=sin(a); vec3 o=vec3(0,aU.x,0),n=aN.xyz,q=p-o; return o+q*c-cross(n,q)*s+n*dot(n,q)*(1.0-c); } // the hands of every clock show the hour of the day
vec3 place(){ vec3 p=(int(aK.w*255.0+.5)==24?hand(position):position)*iB; if(int(aK.w*255.0+.5)==21) p+=aN.xyz*max(0.0,distance(rot(p,iA.w)+iA.xyz,uCam)*(aK.z>0.0?1.0/(uProj[1][1]*uRes.y):.00042)-.03*(1.0-aK.z)); /* a cable never gets thinner than the eye can see. A thin wire says with emi how much thinner than 3 cm it is; it is always one pixel wide, else it would look dotted */ vL=int(aK.w*255.0+.5)==23?position*iB:position; vU=aU; vC=aC; vK=aK; vI=vec3(iC,iA.w); vec3 nn=aN.xyz/iB;
#ifdef INDOORS
 vS=vec4(vec3(-1),aN.w);
#ifdef SCAN
 if(abs(aE.z*127.0-126.0)<.5) vS.xyz=aC.xyz;
#endif
#endif
#ifdef RIG
 vec3 was=p; int part=int(aN.w*127.0+.5); if(part>0){ vec3 n0=nn; p=rig(part,p,aU,TURN,nn);
#ifdef DYN
 was=rig(part,was,aU,TURN-vec4(dot(iA.xz-iP.xz,vec2(sin(iA.w),cos(iA.w))),0,0,0),n0);
#endif
 }
#endif
#ifdef SCAN
 if(aK.w>.25){ /* a scan keeps its true size on things that are stretched */ vec2 k=vec2(.5*(iB.x+iB.z),iB.y); vL=position*iB; if(aK.w<.5) vU*=k; vE=vec4(aE.xy,exp2(aE.zw*127.0/8.0-7.0)*k); } else vE=vec4(0,0,9,9);
#endif
#ifdef CAR
 vec3 E=rot(uCam-iA.xyz,-iA.w); float st,odo,dz=0.0,se,man=0.0; vec2 ln=vec2(0);
#ifdef DYN
 E=unswing(E,iT); se=floor(iS.y/4.0+.5); st=iS.y-4.0*se; float me=step(63.5,se); se-=64.0*me; man=se>0.0?step(.02,iC.y)*(1.0-me):0.0; se=fract(se*.6180339+fract(iC.x*.00137)*.9); odo=iS.x; ln=iS.zw; dz=dot(iA.xz-iP.xz,vec2(sin(iA.w),cos(iA.w)));
#else
 se=fract(sin(dot(iA.xz,vec2(12.9898,78.233)))*43758.5453); st=(se-.5)*.55*step(.5,fract(se*7.0)); odo=se*9.0;
#endif
#ifdef RIG
 if(part==24&&man<.5) p=was=vec3(0,.6,0); /* whoever drives */
 if(part>15&&part<24){ /* wheels. aU: where the axle is, how high it lies. 16 rolls, 17 rolls and steers, 18 only steers, 19 stands still, 20 and 21 what one sees of the spokes when they fly, 22 and 23 the spokes themselves */
  float r=max(aU.y,.1),t=odo/r,o=dz/r; if(part>19&&(part<22)==(abs(o)<.30)) p=was=vec3(p.x,aU.yx);
  if(part<18||part>21){ vec2 q=was.yz,k=nn.yz; spin(q,k,aU.yx,t-o); was.yz=q; q=p.yz; k=nn.yz; spin(q,k,aU.yx,t); p.yz=q; nn.yz=k; }
  if(part==17||part==18||part==21||part==23){ vec2 c=vec2(sign(position.x)*(aU.y>.41?.98:aU.y<.26?0.0:.78),aU.x); p.xz-=c; was.xz-=c; E.xz-=c; p=rot(p,st); was=rot(was,st); E=rot(E,-st); nn=rot(nn,st); p.xz+=c; was.xz+=c; E.xz+=c; } }
 else { p=swing(p,ln); was=swing(was,ln); nn=swing(nn,ln); E=unswing(E,ln); }
#else
 if(aN.w*aN.w>.001){ if(abs(aN.w)>.5){ /* a front wheel turns about its own upright */ vec2 c=vec2(abs(aN.w)<.53?0.0:sign(aN.w)*((abs(aN.w)-.55)/.45*.6+.6),aU.x); p.xz-=c; E.xz-=c; p=rot(p,st); E=rot(E,-st); nn=rot(nn,st); p.xz+=c; E.xz+=c; } } else { p=swing(p,ln); nn=swing(nn,ln); E=unswing(E,ln); }
#endif
 vEye=E/iB; vW=vec4(odo/max(aU.y,.1),dz/max(aU.y,.1),se,man);
#endif
#ifdef RIG
#define WAS tilt(was)
#else
#define WAS p
#endif
 p=tilt(p); vN=rot(tilt(nn),iA.w); vP=rot(p,iA.w)+iA.xyz; if(int(aK.w*255.0+.5)==6){ float t=uTime; vN=rot(aN.xyz,iA.w); vec3 q=vP*.35; float g=.6+.4*sin(t*.7+iA.x*.05+iA.z*.04); vP+=(sin(vec3(2.1,2.7,2.3)*t+q.zxy*3.0)*.035+vec3(sin(t*1.1+iA.x*.3),0,cos(t*.9+iA.z*.3))*.045)*g*min(p.y*.12,1.4); } if(int(aK.w*255.0+.5)==61){ float t=uTime,w=aU.x*aU.x*.6+aU.x*.4,k=dot(vP.xz,vec2(1.1,.7)); vec3 n=rot(aN.xyz,iA.w); vP+=n*(sin(t*3.1+aU.x*4.0+k)+.5*sin(t*5.3+aU.x*7.0+k*1.7))*.085*w+vec3(0,.03*w*sin(t*2.3+k),0); vN=normalize(n+vec3(.25,0,.2)*cos(t*3.1+aU.x*4.0+k)*w); } /* cloth in the wind: fast where aU.x is 0 */ float d=distance(iA.xyz,uCam); vF=min(1.0-smoothstep(uFar.y*.90,uFar.y,d),uFar.x>0.0?smoothstep(uFar.x*.94,uFar.x,d):1.0);
#ifdef DYN
 vC0=uVP*vec4(vP,1.0); vC1=uPrevVP*vec4(mix(rot(WAS,iP.w)+iP.xyz,vP,uStill),1.0);
#endif
 return vP; }`;
// Leaves of bamboo, by numbers instead of a picture: cards whose u starts at 2 or more. Every whole number of u and v is a twig that hangs down along v, with nine narrow leaves. Gives back: how deep inside a leaf (below 0: beside it), how far along it, which one, how far from its middle line
const LANCE = `vec4 lance(vec2 u){ vec2 c=floor(u),p=fract(u)-vec2(.5,0); float h=fract(c.x*.6180+c.y*.7548+.13); vec4 r=vec4(-1,0,0,0); for(int i=0;i<9;i++){ float f=float(i),s=(i&1)==0?1.0:-1.0,k=floor(f*.5),z=fract(h*7.0+f*.618); if(i==8){ s=.25; k=3.5; }
 float a=s*(1.06-.20*k)+(z-.5)*.45,l=.46-.02*k+.07*(z-.5); vec2 q=p-vec2(0,.03+k*.135),e=vec2(sin(a),cos(a)); float t=dot(q,e)/l; if(t<=0.0||t>=1.0) continue; float x=q.x*e.y-q.y*e.x+s*.07*t*t,d=.084*pow(t,.45)*(1.0-t)-abs(x); if(d>r.x) r=vec4(d,t,z,x); } return r; }
`;
export const PFS = /* glsl */`in vec3 vP,vN,vL; in vec2 vU; flat in vec4 vC,vK; flat in vec3 vI; flat in float vF; uniform sampler2D tNoise,tBoard,tSign,tLeaf;
#ifdef DYN
in vec4 vC0,vC1;
#endif

${LANCE}
#if !defined(CAR)&&!defined(RIG)
#define INDOORS
in vec4 vS;
#endif
vec4 tri(vec3 p,vec3 w){ return texture(tNoise,p.zy)*w.x+texture(tNoise,p.xz)*w.y+texture(tNoise,p.xy)*w.z; } // the same grain whichever way a face looks
${SAND}#ifdef CAR
#ifdef LAND
#define PLATE vec2(.26,.056)
#else
#define PLATE vec2(.152,.076)
#endif
CARCODE
#endif
#ifdef SCAN
SCANCODE#endif
#ifdef RIG
RIGCODE#endif
#if defined(CAR)||defined(RIG)
#define COAT mix(.05,.24,lit) /* at night the lit windows of a town are only blotches in the small picture of the surroundings */
#else
#define COAT .05
#endif
vec2 cell(float v,vec2 g,vec2 q){ float n=floor(v*g.x*g.y); return (vec2(mod(n,g.x),g.y-1.0-floor(n/g.x))+clamp(q,.004,.996))/g; }
void main(){ GRID(vP.xz) bool gone=vF<.99&&ign(gl_FragCoord.xy+7.0)>vF;
#ifdef MAINPASS
 { vec3 a=uHero-uCam,q=vP-uCam,n=normalize(vN); float e=dot(a,a),k=dot(q,a)/e,r=clamp(.13*sqrt(e),.5,1.4); gone=gone||k>0.0&&k<.9&&!(n.y>.8&&(q.y-a.y*k<-.2&&abs(dot(a,n))<.45*length(a)||int(vK.w*255.0+.5)==2))&&ign(gl_FragCoord.xy+3.0)>smoothstep(r,r+.2,length(q-a*k)); } // posts and branches between the camera and the hero turn see-through; a floor one looks along, below that line, hides nobody, and whoever dives into a pond is under water
#endif
 int m=int(vK.w*255.0+.5); vec3 N=normalize(vN),V=cameraPosition-vP; float dist=length(V); V/=dist; vec3 tint=unpackRGB(vI.x); if(m!=6&&m!=32&&!gl_FrontFacing) N=-N;
 Surf s=surf(vP,N,V); s.alb=vC.rgb*vC.rgb*mix(vec3(1),tint,m==12?0.0:vK.y); s.rough=vC.w; s.metal=vK.x; float v=vI.y,lit=uLit; vec4 nz=texture(tNoise,vL.xz*.31+vL.y*vec2(.23,.41)+v*7.0),nf=texture(tNoise,vL.xy*1.7+vL.z*.9); float clear=0.0,lens=0.0;
 if(m==0){ if(s.alb.r<1.2e-4) s.spec=0.0; /* foil that keeps all of it */ s.alb*=.78+.4*nz.r; }
 else if(m==1){ float g=vU.x/.145; float id=floor(g); float e=abs(fract(g)-.5); s.alb*=(.62+.6*hash11(id+v*13.0))*(.75+.5*texture(tNoise,vec2(vU.x*3.0,vU.y*.22)).g)*mix(.45,1.0,smoothstep(.5,.44,e)); }
 else if(m==32){ s.alb*=.74+.5*nz.r; s.trans=.55; s.spec=.014; } /* what grows, drawn as single faces: their normal says how the tuft stands and is not turned towards the eye; the sun shines through */
 else if(m==2){ s.alb=vec3(.008); s.rough=.05; clear=1.0; s.room=vK.z; clear*=1.0-vK.z; }
 else if(m==3) s.emi=s.alb*vK.z*mix(.10,5.5,lit);
 else if(m==4){ vec3 c=texture(tBoard,cell(fract(v+vK.y),vec2(4),vU),uMip.x).rgb; s.alb=c*.75; s.emi=c*mix(.05,1.9,lit)*vK.z; }
 else if(m==5){ vec4 g=texture(tSign,cell(v,vec2(4,16),vec2(1.0-vU.y,vU.x)),uMip.x); s.alb=mix(vec3(.02),g.rgb,.35); s.emi=(tint*g.a*3.0+g.rgb*.05)*mix(.22,1.0,lit)*uPow; }
 else if(m==6&&vU.x>1.5){ /* bamboo: colour from vC, vC.w is chance. Bright where the sun shines through, a pale line along the middle, old tips dry */ float fw=max(fwidth(vU.x),fwidth(vU.y)); vec4 L=lance(vU); float a=clamp(.5+L.x/max(fw,.003),0.0,1.0)*mix(1.0,smoothstep(.66,.34,length(fract(vU)-.5)),smoothstep(.12,.4,fw)); gone=gone||a<mix(.5,.12+.78*ign(gl_FragCoord.xy+13.0),smoothstep(.008,.04,fw)); float h=fract(L.z*5.0+vC.w*7.0+v); vec4 ln=texture(tNoise,vU*.31+vC.w*7.3+v); vec3 b=vC.rgb*vC.rgb*mix(vec3(.21,.27,.22),vec3(.33,.36,.20),h); b=mix(b,vec3(.30,.22,.07),smoothstep(.72,1.0,L.y+.5*(h-.6))*.7); b*=(.70+.6*ln.r)*(1.0+.30*smoothstep(.006,.0,abs(L.w))*(1.0-smoothstep(.004,.012,fw))); s.alb=b; s.rough=.52; s.spec=.012; s.trans=.88; s.ao=vC.g; vec3 fn=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(fn,V)<0.0) fn=-fn; N=normalize(N+fn*.45*smoothstep(120.0,20.0,dist)+(ln.gbr-.5)*.7); s.N=N; s.sh=max(sunShadow(vP+uSun*1.0,uSun),.14*farShadow(vP+vec3(0,3,0)))*mix(.5,1.0,vC.g); }
 else if(m==6){ vec4 g=texture(tLeaf,vU,-1.0); float Lm=max(0.0,log2(max(max(fwidth(vU.x)*1024.0,fwidth(vU.y)*512.0),1.0))),a=g.a*(1.0+.10*Lm); vec4 ln=texture(tNoise,vU*vec2(3.4,1.7)+vC.w*7.3+v); a-=smoothstep(.50,.64,ln.g*.6+ln.b*.4)*.95*smoothstep(.2,1.6,Lm); gone=gone||a<mix(.42,.10+.80*ign(gl_FragCoord.xy+13.0),smoothstep(.6,2.4,Lm)); float h=hash11(v*91.0+vI.z); vec3 au=h<.26?vec3(1.05,.52,.12):h<.50?vec3(1.05,.80,.22):h<.62?vec3(.86,.20,.09):h<.78?vec3(.66,.46,.20):vec3(.50,.66,.26); vec3 gr=mix(vec3(.62,.86,.50),vec3(.98,.94,.46),h); vec3 b=g.rgb*g.rgb; float lb=luma(b); s.alb=vU.x>.5?mix(vec3(lb),b,.55)*au*.62:mix(vec3(lb),b,.80)*gr*.46; s.alb*=mix(.55,1.0,vC.r)*(.35+1.35*ln.r)*(.72+.56*fract(vC.w*37.0)); s.rough=.7; s.trans=.80; s.spec=.006; s.ao=vC.r*vC.r; vec3 fn=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(fn,V)<0.0) fn=-fn; N=normalize(N+fn*.35*smoothstep(120.0,20.0,dist)+(texture(tNoise,vU*vec2(11.0,5.5)+vC.w*3.1,-1.0).rgb-.5)*1.5); s.N=N; s.sh=max(sunShadow(vP+uSun*1.0,uSun),.14*farShadow(vP+vec3(0,3,0)))*mix(.45,1.0,vC.r); }
 else if(m==18){ float k=texture(tNoise,vec2(vU.x*1.6,vU.y*.22+v)).r; s.alb*=.75+1.2*k*k*1.6; s.rough=.95; }
 else if(m==19){ bool hd=vC.b>.5; float on=step(.02,v),x=fract(vU.x*.60)-.5,d=length(vec2(x*1.25,(vU.y-.56)*.80)); if(hd){ float ring=smoothstep(.36,.33,d)-smoothstep(.27,.24,d),drl=smoothstep(.11,.05,abs(vU.y-.13)); s.alb=vec3(.03)+ring*.35+drl*.3; s.metal=.5; s.emi=vec3(1.0,.96,.90)*(drl*on*mix(1.4,4.0,lit)+smoothstep(.24,.08,d)*on*lit*22.0); } else { float b=smoothstep(.34,.22,abs(vU.y-.5)); s.alb=vec3(.26,.010,.008)*(.6+.5*step(.5,fract(vU.x*3.0))); s.emi=vec3(1.0,.028,.012)*(b*on*mix(.25,2.6,lit)); } s.rough=.12; clear=1.0; }
 else if(m==8){ clear=1.0; float rg=.30;
#ifdef CAR
  s.metal*=.55; rg=mix(.42,.34,vK.x);
#endif
  s.alb*=.92+.12*nz.r; float dirt=smoothstep(.50,.12,vL.y)*.45+nz.g*.10; s.alb=mix(s.alb,vec3(.10,.09,.08),dirt*.6); s.rough=mix(rg,.6,dirt); clear*=1.0-dirt*.7; }
 else if(m==9){ vec2 q=(abs(N.y)>.7?vL.xz:vec2(vL.x+vL.z*.97,vL.y))+v*9.0; vec4 a=texture(tNoise,q*vec2(.35,.22)),b=texture(tNoise,q*vec2(2.3,.8)+.3); float r=smoothstep(.60,.70,a.r*.45+b.g*.50+.09*smoothstep(.7,.0,vL.y)); s.alb*=(.74+.4*a.g)*(.86+.28*b.r); s.alb=mix(s.alb,vec3(.16,.070,.032)*(.5+b.b),r*.55); s.metal*=1.0-r; s.rough=mix(s.rough,.85,r*.7); }
 else if(m==10){ vec2 b=vU/vec2(.225,.075); b.x+=.5*mod(floor(b.y),2.0); vec2 e=min(fract(b),1.0-fract(b))*vec2(.225,.075); float w=fwidth(vU.y); s.alb*=.6+.7*hash12(floor(b)); s.alb=mix(vec3(.30,.28,.25),s.alb,smoothstep(.003,.009+w,min(e.x,e.y)+w*.6)); }
 else if(m==20){ vec3 w=abs(N); vec2 q=w.y>.7?vP.xz:w.x>w.z?vP.zy:vP.xy; vec2 b=q/vec2(1.7,.78); b.x+=.5*mod(floor(b.y),2.0); vec2 e=min(fract(b),1.0-fract(b))*vec2(1.7,.78); float fw=fwidth(q.y); float one=step(.5,vK.z); /* a single slab: no joints of its own */ vec4 mc=texture(tNoise,q*.021); s.alb*=mix(.62+.55*hash12(floor(b)),.95,one)*(.66+.55*mc.r)*(.8+.35*texture(tNoise,q*.4).g); s.alb*=mix(mix(.45,1.0,smoothstep(.012,.05+fw,min(e.x,e.y)+fw*.7)),1.0,one); s.alb*=1.0-.45*smoothstep(.5,.85,texture(tNoise,vec2(q.x*.23,q.y*.018)).b); s.alb=mix(s.alb,vec3(.045,.05,.035),smoothstep(3.0,-1.0,vP.y)*.8); s.rough=.9; }
 else if(m==23){ vec3 fn=normalize(cross(dFdx(vL),dFdy(vL))),w=pow(abs(fn),vec3(5)),q=vL+v*37.0; w/=w.x+w.y+w.z; vec4 A=tri(q*.045,w),B=tri(q*.19+.3,w),C=tri(q*.83+.7,w),D=tri(q*3.7,w); float seam=smoothstep(.10,.0,abs(B.r*.7+C.g*.3-.5)),h=A.r*.9+B.g*.34+C.r*.13+D.r*.045-seam*.16; N=bump(vP,N,h*.85); s.alb*=(.50+.85*A.g)*(.62+.62*C.b)*(.80+.40*D.g)*(1.0-.62*seam); s.alb=mix(s.alb,s.alb*vec3(1.35,1.08,.74),smoothstep(.45,.75,B.b)*.7); float lich=smoothstep(.60,.70,B.r*.55+C.b*.45)*smoothstep(-.3,.4,N.y); s.alb=mix(s.alb,vec3(.33,.33,.20)*(.6+.6*D.r),lich*.55); float moss=smoothstep(.35,.85,N.y+(A.b-.5)*1.1+(C.r-.5)*.5); s.alb=mix(s.alb,vec3(.060,.075,.022)*(.55+.9*D.b),moss*.75); s.rough=mix(.94,.55,smoothstep(.55,.8,A.b)*(1.0-moss)*.6); s.N=N; s.ao=.55+.45*smoothstep(-.6,.5,N.y)-.25*seam; }

 else if(m==41){ /* sandstone cut to size: courses of blocks that begin at the corner of each piece (U in metres), grain, weather. emi over .5: one smooth piece */ vec3 w=pow(abs(N),vec3(4)); w/=w.x+w.y+w.z; vec2 b=vU/vec2(.96,.40),r=fract(vec2(floor(b.y)*.5)); b.x+=.5*mod(floor(b.y),2.0); vec2 e=min(fract(b),1.0-fract(b))*vec2(.96,.40); float fw=fwidth(vU.x)+fwidth(vU.y),far=smoothstep(.02,.16,fw),jt=vK.z>.5?1.0:mix(smoothstep(.003,.016+fw,min(e.x,e.y)),.90,far),tone=vK.z>.5?1.0:mix(.86+.28*hash12(floor(b)+vC.r*7.0),1.0,far); vec4 A=tri(vP*.043,w),B=tri(vP*.31+.3,w),D=tri(vP*2.9,w);
  s.alb*=tone*(.70+.52*A.r)*(.84+.32*B.g)*(1.0-.10*far+.20*(D.g-.5)*(1.0-far)); s.alb*=mix(.52,1.0,jt); s.alb=mix(s.alb,s.alb*vec3(1.16,.92,.72),smoothstep(.45,.75,A.b)*.55); s.alb*=1.0-.30*smoothstep(.55,.82,texture(tNoise,vec2((vP.x+vP.z)*.27,vP.y*.024)).b)*(1.0-w.y); s.rough=min(vC.w,.9); s.room=vK.z>.5?max(0.0,vK.z*2.0-1.01):vK.z*2.0; if(far<1.0) N=s.N=bump(vP,N,(jt*.010+D.g*.0035+B.r*.006)*(1.0-far)); }
 else if(m==42&&vK.x>.5){ /* straw and thatch, its stalks along U (metres), which is up the roof: single ones close by, strands of them further off, in courses with ragged ends, gone grey here and there by rain. Rougher than .955: hay, without courses and more across one another. What is smaller than a pixel goes */
  float fw=fwidth(vU.x)+fwidth(vU.y),far=smoothstep(.004,.022,fw),mid=smoothstep(.10,.36,fw),hay=step(.955,vC.w),h=0.0,t=.5; vec2 u=vU+vec2(0,(texture(tNoise,vU*vec2(.31,.43)+v*5.0).g-.5)*mix(.14,.20,hay));
  if(far<1.0) for(int i=0;i<3;i++){ float a=(float(i)-1.0)*mix(.13,.40,hay)+.03,c=cos(a),e=sin(a); vec2 q=vec2(c*u.x+e*u.y,c*u.y-e*u.x)+float(i)*vec2(3.7,1.3); float r=floor(q.y/.0075),k=hash12(vec2(r,float(i)*7.0+1.0)),w=hash12(vec2(floor(q.x/(.15+.25*k)+k*9.0),r)+float(i)*31.0),f=abs(fract(q.y/.0075)-.5)*2.0,g=(1.0-f*f)*(.40+.60*w)*step(.18,w); if(g>h){ h=g; t=fract(w*7.3); } }
  vec4 a=texture(tNoise,u*vec2(.85,8.0)+v*3.0),b=texture(tNoise,u*vec2(.45,2.9)+v*9.0),w=texture(tNoise,u*vec2(.15,.95)+v*7.0),z=texture(tNoise,vP.xz*.075+vP.y*.06); if(hay>.5){ a.r=max(a.r,texture(tNoise,vec2(u.x+.36*u.y,u.y-.36*u.x)*vec2(1.2,9.0)+.3).r)*.92; b.r=mix(b.r,texture(tNoise,vec2(u.x-.45*u.y,u.y+.45*u.x)*vec2(.8,3.4)+.6).g,.5); }
  float k=fract(vU.x/.33+(a.g-.5)*.50+(b.b-.5)*.55+(w.b-.5)*.9),lip=(1.0-hay)*(1.0-mid),sh=mix(.80,(.36+.54*smoothstep(1.0,.60,k))*(1.0+.20*smoothstep(.25,.0,k)),lip);
  s.alb=mix(vec3(luma(s.alb)),s.alb,.80)*mix((.26+.95*h)*mix(vec3(.80,.67,.48),vec3(1.12,1.06,.90),t),vec3(.72,.65,.53),far)*(.34+1.12*a.r)*(.50+.86*b.r)*(.70+.54*w.r)*sh; s.alb=mix(s.alb,luma(s.alb)*vec3(1.06,1.0,.90),mix(.78,.35,hay)*smoothstep(.40,.66,z.g*.5+w.g*.5));
  s.rough=.94; s.metal=0.0; s.spec=.025; s.room=vK.z; if(mid<1.0) N=s.N=bump(vP,N,h*.004*(1.0-far)+(a.r*.014+b.r*.020+smoothstep(.0,.16,k)*(1.0-k)*.030*lip)*(1.0-mid)); }
 else if(m==42){ /* woven strips, over and under each other (U in metres) */ vec2 q=vU/.016,c=floor(q),f=abs(fract(q)-.5)*2.0; float fw=fwidth(vU.x)+fwidth(vU.y),far=smoothstep(.004,.02,fw),ov=mod(c.x+c.y,2.0),h=ov>.5?(1.0-f.x*f.x)*(1.0-.55*f.y*f.y*f.y*f.y):(1.0-f.y*f.y)*(1.0-.55*f.x*f.x*f.x*f.x); s.alb*=mix((.35+.85*h)*(.78+.44*hash12(c*vec2(ov,1.0-ov)+c.yx*vec2(.13)+vC.r*9.0)),.80,far)*(.75+.5*nz.r); s.rough=.85; s.room=vK.z; if(far<1.0) N=s.N=bump(vP,N,h*.0035*(1.0-far)); }
 else if(m==43){ /* sand, the same as the ground of the dunes; or, with its own colour, soot, dust, moss, whatever lies thinly on something */ if(vK.x>.5){ /* and where it trickles down */ float g=texture(tNoise,vec2(vL.x*5.0+vL.z*7.0,vP.y*.55+uTime*1.7)).r; gone=gone||g<.40; s.alb*=.55+.9*g; } else { if(vK.x>.2) gone=gone||vU.x*1.3+(nz.g-.5)*.9+(nf.r-.5)*.7<.25+.6*ign(gl_FragCoord.xy+11.0); /* it thins out: U says how thick it lies */ if(vK.y>.5) s.alb*=.70+.60*nf.g; else { vec3 n=N; s.alb=sandy(vP.xz,sqrt(length(dFdx(vP.xz))*length(dFdy(vP.xz))),0.0,n,s.rough); N=s.N=n; } } s.metal=0.0; s.spec=.025; s.room=vK.z; }

 else if(m==7||m==61||m==62){ /* cloth; the sun shines through it. Woven, a little dirty, in soft folds. 7: every other one has stripes, and a hem where vK.z says so (aU: 0 to 1 across the piece) */ vec3 w=pow(abs(N),vec3(4)); w/=w.x+w.y+w.z; float fw=length(fwidth(vP)),wv=1.0-smoothstep(.0015,.006,fw);
  if(m==7){ s.alb=mix(tint,vec3(.72,.69,.62),v>.45?smoothstep(-fw,fw,abs(fract(vL.x)-.5)-.25):0.0); if(vK.z>.5){ vec2 e=min(vU,1.0-vU)/max(fwidth(vU),vec2(1e-5)); s.alb*=1.0-.30*smoothstep(.003+fw,.0,abs(min(e.x,e.y)*fw*.7-.03))*min(1.0,.008/fw); } }
  vec3 q=vL*1050.0; float th=(sin(q.x)*sin(q.y)*w.z+sin(q.z)*sin(q.y)*w.x+sin(q.x)*sin(q.z)*w.y)*wv; vec4 dA=tri(vL*.42+v,w),dB=tri(vL*vec3(1.3,.35,1.3)+.4,w); s.alb*=(.80+.24*nz.r)*(.90+.16*th)*(1.0-.26*smoothstep(.50,.85,dA.g)-.16*smoothstep(.55,.9,dB.r)); s.rough=.95; s.trans=m==62?.62:m==7?.5:.45; s.spec=.02; s.sh=sunShadow(vP+uSun*.30,uSun); N=s.N=bump(vP,N,(dB.r*.014+dA.b*.034)*(1.0-smoothstep(.012,.06,fw))); }

 else if(m==44){ /* a crystal: one looks into it. Deep inside the colour is strong, along its edges it is nearly white, and veils and cracks run through it the way it has grown (V along it) */ float f=1.0-max(dot(N,V),0.0),ff=f*f; vec3 r=refract(-V,N,.66),p=vP+r*.05,q=vP+r*.22; vec2 g=vec2(vU.x*1.6+r.x*.12,vU.y*.17+r.y*.07); float a=texture(tNoise,g).g,b=texture(tNoise,q.zy*.33+q.xx*.27).r,c=texture(tNoise,vec2(g.x*3.1,g.y*2.3)+.3).b,veil=smoothstep(.52,.80,a*.62+b*.42),crack=smoothstep(.62,.70,c)*smoothstep(.40,.62,a); vec3 deep=s.alb*s.alb*(.55+.9*b),lit=mix(s.alb,vec3(1),.42); s.emi=(mix(deep,lit,clamp(.95*ff+.34*veil+.5*crack,0.0,1.0))*(.34+.95*ff+.30*veil+.45*crack))*vK.z; s.alb*=.38+.3*veil; s.rough=.06+.12*veil; s.ao=.7; s.room=.8; clear=.9; }
 else if(m==60){ /* fruit heaped up: balls lie close together, a second layer shows between them. vK.x: a quarter of how thick one is, vK.z: how much they differ, aU: metres along the heap */
  float P=max(vK.x*.25,.01),h1=0.0,h2=0.0,l=1.0,r=.5,deep=0.0; vec2 q=vU/P,S=vec2(1.0,1.7320508),c=vec2(0),dx=dFdx(q),dy=dFdy(q); float w=max(length(dx),length(dy)),fd=smoothstep(.62,.24,w);
  for(int i=0;i<2;i++){ vec2 a=mod(q,S)-.5*S,b=mod(q-.5*S,S)-.5*S; c=dot(a,a)<dot(b,b)?a:b; vec2 id=floor((q-c)*2.0+.5)+float(i)*37.0; h1=hash12(id+3.1); h2=hash12(id.yx*1.3+17.0); c+=(vec2(h1,h2)-.5)*.17; r=.47+.07*h2; l=length(c)/r; deep=float(i); if(l<1.0) break; q+=vec2(.5,.2886751); }
  l=min(l,1.0); vec3 px=dFdx(vP),py=dFdy(vP),a=cross(py,N),b=cross(N,px),T=a*dx.x+b*dy.x,B=a*dx.y+b*dy.y,n=vec3(c/r*min(1.0,1.0/max(length(c)/r,1e-4)),sqrt(1.0-l*l)); float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); T*=k; B*=k;
  float e=dot(n,normalize(vec3(h1-.5,h2-.5,.12+.5*fract(h1*7.0)))),o=mix(.60,mix(.13,1.0,smoothstep(1.0,.46,l))*mix(1.0,.36,deep),fd); s.alb*=mix(vec3(.95),vec3(.82+.36*h1,.60+.76*h2,.55+.8*h1),vK.z); s.alb=mix(s.alb,vec3(.055,.075,.020),smoothstep(.972,.984,e)*.85*fd); s.alb*=o; s.metal=0.0; s.ao*=o;
  vec4 g=texture(tNoise,vU*21.0); n.xy+=(g.rg-.5)*.34*smoothstep(.0016,.0004,w*P)*step(.05,vC.w-.2); N=s.N=normalize(mix(N,T*n.x+B*n.y+N*max(n.z,.16),fd)); s.rough=mix(.62,vC.w*(.85+.4*g.b),fd); }

 else if(m==11) s.emi=s.alb*7.0*smoothstep(.55,.75,sin(uTime*4.2+v*6.28+vL.x*9.0));
 else if(m==12){ float ph=fract(uTime/26.0+v),on=ph<.42?2.0:ph<.5?1.0:0.0; float id=floor(vK.y*255.0/102.0+.5); s.emi=s.alb*(abs(id-on)<.5?mix(3.5,7.0,lit):.03); s.alb*=.2; }
 else if(m==13){ bool hd=vC.r<vC.b*1.5; s.emi=s.alb*(hd?mix(.25,9.0,lit)*step(.02,v):mix(.12,1.6,lit)); s.alb*=.4; clear=.6; s.rough=.1; }
 else if(m==14){ float w=max(fwidth(vU.x),fwidth(vU.y))+1e-5,a; if(vK.z>.5){ vec2 e=.5-abs(fract(vec2(vU.x+vU.y,vU.x-vU.y)/.085)-.5); float d=min(e.x,e.y)*.0601,hw=max(.0024,w*.5); a=mix(smoothstep(hw+w*.5,hw-w*.5,d)*.0024/hw,.15,smoothstep(.015,.035,w)); } else { vec2 g=abs(fract(vU/vec2(.055,.11))-.5); float q=w*9.0; a=mix(smoothstep(.37-q,.37+q,max(g.x*1.1,g.y)),.5,smoothstep(.010,.028,w)); } gone=gone||a<=ign(gl_FragCoord.xy+3.0); } // wire mesh (chain link, or steel grating): exact up close, its average see-through further away
 else if(m==15){ if(abs(vK.z-.5)<.1){ float e=max(dot(N,V),0.0); s.emi=tint*mix(vec3(.55,.30,.13),vec3(2.1,2.2,2.5),e*e*e*(.86+.28*nf.r))*mix(.8,5.0,lit); s.alb=vec3(.01); } else s.emi=tint*(mix(.8,5.0,lit)*mix(1.0,mix(.004,1.0,uPow),vK.z)); } // emi .5: light in a jar, white in the middle and amber at its edge
 else if(m==22){ s.emi=tint*mix(26.0,3.0,lit); if(vK.z>.5){ s.emi*=.09+.91*vU.x*vU.x*vU.x*vU.x; s.alb=vec3(.006); s.rough=.06; clear=1.0; lens=1.0; } } // hotter than the day is bright
 else if(m==16){ s.alb*=.25; s.rough=.06; clear=1.0; s.emi=(vC.r>.35?vC.rgb*vC.rgb:vec3(1.0,.72,.38)*mix(.62,1.2,vU.y))*vK.z*lit*.7*step(.45,hash11(v*31.0)); } // a light colour is a curtain with the lamp behind it
 if(m<2&&vK.z>.2) s.room=vK.z; /* painted things and wood inside a room */
#ifdef SCAN
 if(m>=64){ scan(m,tint,nz,nf,N,s); s.room=float(int(vK.z*255.0+.5)>>6)*.31; } /* the two bits above wear and moss: inside a room */
#endif
#ifdef RIG

 else if(m==39||m==40||m==63||m>44&&m<60) gear(m,tint,v,lit,nz,nf,N,s,clear,gone); /* the others in this row are cloth, sand, fruit: they have had their turn */
#endif
#ifdef CAR
CARMAIN#endif
#ifdef INDOORS
 s.room=max(s.room,vS.w); clear*=1.0-vS.w;
#endif
 if(gone) discard; // one way out, after everything that makes a hole: with an earlier one as well, Safari's engine writes the depth of the holes too
 vec4 c=shade(s,m==6?normalize(mix(N,vec3(0,1,0),.35)):N); if(clear>0.0){ vec3 R=reflect(-V,N); float F=.045+.955*pow(1.0-max(dot(N,V),0.0),5.0); float up=smoothstep(-.25,.25,R.y); c.rgb+=envSample(-R,.05)*lens*.75; c.rgb+=envSample(R,COAT)*F*clear*mix(.35,1.0,up)*(m==2||m==16||m==26?1.6:1.0); vec3 H=normalize(uSun+V); c.rgb+=uSunCol*sunShadow(vP,N)*D_GGX(max(dot(N,H),0.0),.012)*.04*clear*max(dot(N,uSun),0.0)*.25; }
#ifdef DYN
 emit(c,s.N,s.rough,velOf(vC0,vC1),1.0);
#else
 emit(c,s.N,s.rough,vec2(0),0.0);
#endif
}`;
const SFS = `in vec2 vU; flat in vec4 vK; uniform sampler2D tLeaf; out vec4 o; ${LANCE}void main(){ int m=int(vK.w*255.0+.5); if(m==6&&(vU.x>1.5?lance(vU).x<0.0:texture(tLeaf,vU).a<.4)||m==14&&(vK.z>.5?fract(dot(floor(gl_FragCoord.xy),vec2(.7549,.5698)))>.2:mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.0)<.5)) discard; o=vec4(1); }`;
const geoFrom = fn => { const b = new PB(); fn(b); return geoOf(null, b.data()); };
const PART = { P: 'position', N: 'aN', C: 'aC', K: 'aK', U: 'aU', E: 'aE' };
// d: its numbers, drawn now or read from this device (then its glass is sorted out already)
export const geoOf = (name, d = buildPrefab(name)) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(d.N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(d.C, 4, true)); g.setAttribute('aK', new THREE.BufferAttribute(d.K, 4, true)); g.setAttribute('aU', new THREE.BufferAttribute(d.U, 2)); if (d.E) g.setAttribute('aE', new THREE.BufferAttribute(d.E, 4, true)); let { I, G } = d; if (!d.old && d.K.some((k, i) => k === 40 && i % 4 === 3)) { /* true glass is kept apart */ const A = I.constructor, a = [], p = []; for (let i = 0; i < I.length; i += 3) (d.K[I[i] * 4 + 3] === 40 ? p : a).push(I[i], I[i + 1], I[i + 2]); I = new A(a); G = new A(p); } if (G) g.userData.pane = new THREE.BufferAttribute(G, 1); if (d.F?.length) g.userData.folk = d.F; g.setIndex(new THREE.BufferAttribute(I, 1)); g.instanceCount = 0; return g; };
const share = g => { const o = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'aN', 'aC', 'aK', 'aU', 'aE']) if (g.attributes[k]) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); o.userData.pane = g.userData.pane; o.instanceCount = 0; return o; };
const stream = (g, n) => { const b = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 9), 9, 1); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 3, 4)); g.setAttribute('iC', new THREE.InterleavedBufferAttribute(b, 2, 7)); return b; };
const box = (P, id) => `shapes_${id}${P.lean ? '_s' : ''}`;
export class Props {
  // the shapes this device has drawn before in this land, by name, and what stands only once by its place (#). Drawing them anew is two seconds of a phone's start, and the more there is to see the longer it takes
  static async drawn(P, id) { const [b] = await Promise.all([had(box(P, id)), artSheet(P)]), l = new Map(); for (const k in b) { const i = k.lastIndexOf(':') /* 'kiosk:2' has one of its own */, name = k.slice(0, i), q = k.slice(i + 1); if (i > 0) { if (!l.has(name)) l.set(name, { old: true }); l.get(name)[q] = b[k]; } } return l; }
  // drawn: what that gave
  constructor(P, tex, drawn = new Map()) { this.P = P; this.drawn = drawn; this.ones = new Map(); this.rank = new Int32Array(CW * CH).fill(-1); this.cells = 0; /* the cells that hold something, numbered as they fill: an empty sea takes neither room nor time */ this.un = { tBoard: { value: tex.boards }, tSign: { value: tex.signs }, tLeaf: { value: tex.leaf }, tArt: { value: null }, uFirm: { value: tex.firm ?? 0 }, tFx: P.fxDepth }; this.types = []; this.geo = {}; this.made = new Map(); this.count = 0; this.box = new THREE.Box3(); this.fr = new THREE.Frustum(); this.m4 = new THREE.Matrix4(); this.vis = []; this.sp = new THREE.Vector3(1e9, 0, 0); this.ss = new THREE.Vector3(0, 1, 0); P.onShadowPass = (i) => this.cascade(i); this.extra = []; }
  // everything that stands around, kind by kind, with a breath in between: drawing up shapes this device has not kept takes a second and more
  async fill(lists) { for (const [name, a] of lists) { this.count += a.length / 9; this.add(name, a); await breath(); } return this; }
  mat(near, far, dyn, name, scan, pane) { const car = WHEELED.test(name), rig = RIGGED.test(name); if (rig) this.un.tArt.value ??= this.P.art; const un = { ...this.un, uFar: { value: new THREE.Vector2(near, far) } }; return surface({ vs: PVS, fs: (car ? PFS.replace('CARCODE', CARF.replaceAll('CABN', this.P.lean ? 8 : 14).replaceAll('SALN', this.P.lean ? 9 : 16)).replace('CARMAIN', CARM) : PFS.replace(/#ifdef CAR\nCARMAIN#endif\n/, '').replace('CARCODE', '')).replace('SCANCODE', scan ? SCANF : '').replace('RIGCODE', rig ? RIGF : ''), uniforms: un, defines: { ...dyn && { DYN: 1 }, ...scan && { SCAN: 1 }, ...rig && { RIG: 1 }, ...car && { CAR: 1 } }, side: THREE.DoubleSide, shadowFs: SFS, fxFs: pane ? PANE : null }); }
  // Kinds that are drawn alike and end equally far away share one material: the chip is told its hundred numbers once, and not again for every kind. With hundreds of kinds in sight that is a third of the frame
  same(near, far, name, scan, pane) { if (WHEELED.test(name) || RIGGED.test(name)) return this.mat(near, far, false, name, scan, pane); return (this.mats ??= {})[[near, far, !!scan, !!pane]] ??= this.mat(near, far, false, name, scan, pane); }
  // the true glass of a thing: drawn over the finished picture, with the same places as the thing itself
  panes(g, m) { if (!m.fx) return null; const p = share(g); p.setIndex(g.userData.pane); for (const k of ['iA', 'iB', 'iC', 'iP', 'iT', 'iS']) if (g.attributes[k]) p.setAttribute(k, g.attributes[k]); const o = new THREE.Mesh(p, m.fx); o.frustumCulled = false; o.renderOrder = -1; this.P.fx.add(o); return o; }
  // the shape of a prop by its name, or made by a function. Functions are told apart by who they are, not by their text: four colours of one shop front are the same words
  g(name) { if (typeof name !== 'function') return this.geo[name] ??= geoOf(name, this.drawn.get(name)); let g = this.made.get(name); if (!g) this.made.set(name, g = geoFrom(name)); return g; }
  // a structure that stands only once: its shape goes by its place (at). As this device kept it, or drawn now
  once(fn, at) { if (fn.data || !this.ones) return fn.data ? geoOf(null, fn.data()) : geoFrom(fn); let k = '#' + at; while (this.ones.has(k)) k += '+'; const old = this.drawn.get(k), g = old ? geoOf(null, old) : geoFrom(fn); this.ones.set(k, g); return g; }
  // the land stands: what had to be drawn anew is written down with the rest
  keep(id) { PB.done(); const l = [...Object.entries(this.geo).filter(([n]) => PREFABS[n]), ...this.ones], o = {}; if (l.some(([n]) => !this.drawn.has(n))) { for (const [n, d] of this.drawn) for (const q in d) if (q !== 'old') o[`${n}:${q}`] = d[q]; /* what another hero needed stays */ for (const [n, g] of l) { for (const k in PART) if (g.attributes[PART[k]]) o[`${n}:${k}`] = g.attributes[PART[k]].array; o[n + ':I'] = g.index.array; if (g.userData.pane) o[n + ':G'] = g.userData.pane.array; if (g.userData.folk) o[n + ':F'] = g.userData.folk; } keep(box(this.P, id), o); } this.drawn = new Map(); this.ones = null; }
  // what a prop covers at walking height: [centre x, centre z, half width, half depth, height], or null
  foot(name) { const p = this.g(LOD[name]?.[0][0] ?? name).attributes.position; let a = 1e9, b = 1e9, c = -1e9, d = -1e9, h = 0; for (let i = 0; i < p.count; i++) { const y = p.getY(i); h = Math.max(h, y); if (y > 1.7) continue; const x = p.getX(i), z = p.getZ(i); a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, z); d = Math.max(d, z); } return c < a ? null : [(a + c) / 2, (b + d) / 2, (c - a) / 2, (d - b) / 2, name === 'potTree' ? .75 : name === 'cart' ? 1.2 : h]; }
  add(name, a, own) { const n = a.length / 9; if (!n) return; const id = new Int32Array(n); for (let i = 0; i < n; i++) { const cx = Math.min(CW - 1, Math.max(0, Math.floor((a[i * 9] - X0) / CS))), cz = Math.min(CH - 1, Math.max(0, Math.floor((a[i * 9 + 2] - Z0) / CS))); const c = cz * CW + cx; id[i] = this.rank[c] < 0 ? this.rank[c] = this.cells++ : this.rank[c]; } const st = new Int32Array(this.cells + 1); for (const c of id) st[c + 1]++; for (let i = 0; i < this.cells; i++) st[i + 1] += st[i]; const at = st.slice(), d = new Float32Array(n * 9); for (let i = 0; i < n; i++) { const k = at[id[i]]++; for (let j = 0; j < 9; j++) d[k * 9 + j] = a[i * 9 + j]; }
    const { lean, lod } = this.P, lods = (own || lean && LOD[name]?.small /* a list of its own for phones */ || LOD[name] || [[name, (RANGE[name] || 130) * (BIG.has(name) ? Math.max(lod, .7) / lod : 1)]]).map(([p, far]) => [p, far * lod]); const T = { name, d, st, n, L: [], big: BIG.has(name), under: under(name) }; let near = 0; for (const [pf, far] of lods) { const g = this.geo[pf] ? share(this.geo[pf]) : this.g(pf), cap = Math.min(n, 9000), b = stream(g, cap), mt = this.same(near * .94, far, name, g.attributes.aE, g.userData.pane); const o = new THREE.Mesh(g, mt.main); o.frustumCulled = false; this.P.scene.add(o); const L = { g, b, near: near * .92, far, cap, mesh: o, pane: this.panes(g, mt), r: 0, lo: 0, hi: far * far }; if (g.index.count > 1500 || far < (lean ? 130 : 40)) { /* heavy, or only close by: every single one is looked at before it is drawn. r: how far it reaches from its origin; lo, hi: the squares of the distances at which the chip would show nothing of it any more */ const q = this.g(pf); if (!q.boundingBox) q.computeBoundingBox(); const { min, max } = q.boundingBox; L.r = hypot(Math.max(max.x, -min.x), Math.max(max.y, -min.y), Math.max(max.z, -min.z)); L.lo = T.under && lods.length > 2 && T.L.length === 1 ? 0 : (near * .88) ** 2; } T.L.push(L); near = far; } const far = SHADE[name], most = far?.[lean ? 2 : 1]; if (!NOSH.has(name) && !(most < 0)) { const pf = LOD[name]?.shade ?? lods[name.startsWith?.('car_') ? lods.length - 1 : Math.min(lean ? 2 : 1, lods.length - 1)][0], g = share(this.g(pf)), cap = Math.min(n, 4000), b = stream(g, cap), o = new THREE.Mesh(g, this.same(0, 1e6, name).shadow); o.frustumCulled = false; this.P.shadow.add(o); T.S = { g, b, cap, nn: 0, n0: 0, n1: 0, mesh: o, most }; if (most > 0) { const g2 = share(this.g(far[0])); for (const k of ['iA', 'iB', 'iC']) g2.setAttribute(k, g.attributes[k]); T.S.low = new THREE.Mesh(g2, o.material); T.S.low.frustumCulled = false; this.P.shadow.add(T.S.low); } const q = this.g(pf); if (!q.boundingBox) q.computeBoundingBox(); const { min, max } = q.boundingBox; T.h = max.y; T.r = hypot(Math.max(max.x, -min.x), Math.max(max.z, -min.z)); } T.max = near; this.types.push(T); return T; }
  // takes the one at (x, z) away for good and tells what it was: its nine numbers, and what its name says after pre
  pull(pre, x, z) { const c = this.rank[Math.min(CH - 1, Math.max(0, Math.floor((z - Z0) / CS))) * CW + Math.min(CW - 1, Math.max(0, Math.floor((x - X0) / CS)))]; for (const T of this.types) if (T.name.startsWith(pre)) for (let i = T.st[c] * 9; i < T.st[c + 1] * 9; i += 9) if (T.d[i + 4] && hypot(T.d[i] - x, T.d[i + 2] - z) < .6) { const r = Object.assign([...T.d.subarray(i, i + 9)], { type: T.name.slice(pre.length) }); T.d[i + 4] = T.d[i + 5] = T.d[i + 6] = 0; this.sp.set(1e9, 0, 0); return r; } return null; }
  // the pieces of one kind near a place, for whoever wants to move them: [the numbers, where theirs begin, how high they stood]
  held(name, x, z, r) { const l = []; for (const T of this.types) if (T.name === name) for (let i = 0; i < T.d.length; i += 9) if (hypot(T.d[i] - x, T.d[i + 2] - z) < r) l.push([T.d, i, T.d[i + 1]]); return l; }

  // one-off structures: a plain mesh with a single instance. fn draws it, or is a builder with everything in it; r, cz, cx: once the ball it lies in, now that is always measured (a guess 30 m too high made things vanish for whoever looked down on them); yaw: its direction; near, far: from where to where it is drawn, if it has a simpler double; name: 'v_...' if it is made with the pens for ships (craft/tools.js). Its shadow is .twin, its true glass .pane
  fixed(fn, x, y, z, r, cz = 0, cx = 0, { yaw = 0, near = 0, far = 1e6, name = '' } = {}) {
 const g = this.once(fn, [x, y, z, yaw, near, far]); g.computeBoundingSphere(); { const q = g.boundingSphere.center, c = cos(yaw), e = sin(yaw); q.set(x + q.x * c + q.z * e, y + q.y, z - q.x * e + q.z * c); } const b = stream(g, 1); b.array.set([x, y, z, yaw, 1, 1, 1, 16777215, .3]); b.needsUpdate = true; g.instanceCount = 1;
    const m = this.mat(near * .94, far, false, name, g.attributes.aE, g.userData.pane), o = new THREE.Mesh(g, m.main), s = o.twin = new THREE.Mesh(g, m.shadow); if (g.userData.pane) { o.pane = this.panes(g, m); o.pane.geometry.instanceCount = 1; } this.P.scene.add(o); this.P.shadow.add(s); return o; }
  cascade(i) { for (const T of this.types) if (T.S) { const S = T.S, low = S.low, n = S.g.instanceCount = i < 1 && !T.big ? S.nn : i < 2 ? S.most === 0 ? 0 : S.n0 : T.big ? S.n1 : 0; S.mesh.visible = n > 0 && !(low && i > 0); if (low) { low.geometry.instanceCount = n; low.visible = n > 0 && i > 0; } } for (const f of this.extra) f(i); } /* none there: not even asked for, that alone costs as much as a small one */
  // is this one of the copies in D near enough, not too near and somewhere in the picture? Three metres to spare, for a camera that turns
  sees(D, i, L, c) {
    const x = D[i], y = D[i + 1], z = D[i + 2], e = (x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2; if (e > L.hi || e < L.lo) return false; const s = -3 - L.r * Math.max(D[i + 4], D[i + 5], D[i + 6]), P = this.fr.planes;
    for (let k = 0; k < 4; k++) { const { normal: n, constant } = P[k]; if (n.x * x + n.y * y + n.z * z + constant < s) return false; } return true;
  }
  update(cam, focus) { this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const cx = cam.position.x, cz = cam.position.z, V = this.vis; V.length = 0; const B = this.box; const span = (c, r, o, n) => [Math.max(0, Math.floor((c - r - o) / CS) - 1), Math.min(n, Math.ceil((c + r - o) / CS) + 1)]; const [ja, jb] = span(cz, 2400, Z0, CH), [ia, ib] = span(cx, 4000, X0, CW); for (let j = ja; j < jb; j++) { const z = Z0 + j * CS; if (Math.abs(z + 32 - cz) > 2400) continue; for (let i = ia; i < ib; i++) { const c = this.rank[j * CW + i]; if (c < 0) continue; const x = X0 + i * CS, d = hypot(x + 32 - cx, z + 32 - cz); if (d > 4000) continue; B.min.set(x - 6, Y0, z - 6); B.max.set(x + CS + 6, Y1, z + CS + 6); if (d > 70 && !this.fr.intersectsBox(B)) continue; V.push([c, d]); } } V.sort((a, b) => a[1] - b[1]);
    /* only what is new goes to the graphics chip: two hundred lists a frame cost more than what they draw */
    for (const T of this.types) for (const L of T.L) { let n = 0, lo = 1e9, hi = 0; const A = L.b.array, D = T.d, far = L.far + 46, near = L.near - 46, cap = L.cap; for (let q = 0; q < V.length; q++) { const [c, d] = V[q]; if (d > far) break; if (d < near) continue; const a = T.st[c], b = T.st[c + 1]; if (!(b > a)) continue; if (L.r) { for (let i = a * 9, D = T.d; i < b * 9 && n < cap; i += 9) if (this.sees(D, i, L, cam.position)) { for (let k = 0, j = n * 9; k < 9; k++, j++) if (A[j] !== D[i + k]) { A[j] = D[i + k]; if (j < lo) lo = j; hi = j + 1; } n++; } continue; } const m = Math.min(b - a, cap - n); if (m <= 0) break; for (let i = a * 9, e = i + m * 9, j = n * 9; i < e; i++, j++) if (A[j] !== D[i]) { A[j] = D[i]; if (j < lo) lo = j; if (j >= hi) hi = j + 1; } n += m; } L.g.instanceCount = n; L.mesh.visible = n > 0; if (L.pane) { L.pane.geometry.instanceCount = n; L.pane.visible = n > 0; } if (T.under && L === T.L[T.L.length > 2 ? 1 : 0]) for (let i = 0; i < n * 9; i += 9) this.P.contact.put(A[i], A[i + 1], A[i + 2], A[i + 3], T.under[0] * A[i + 4], T.under[1] * A[i + 4], 1); if (hi) { const l = L.b.updateRanges; if (l.length > 6) { l.length = 0; lo = 0; hi = L.cap * 9; } /* not drawn for a while */ L.b.addUpdateRange(lo, hi - lo); L.b.needsUpdate = true; } }
    if (!focus) return; const sun = U.uSun.value; if (this.sp.distanceToSquared(focus) > 144 || this.ss.angleTo(sun) > .02) { this.sp.copy(focus); this.ss.copy(sun); const W = []; const fx = focus.x, fz = focus.z, sh = Math.max(.02, hypot(sun.x, sun.z)), ax = sun.x / sh, az = sun.z / sh;
      // what the finest shadow map can see: it looks from the sun at 28 m around the hero, and lies up to 20 m further on by the time this list is made again
      const close = (T, i) => { const D = T.d, x = D[i] - fx, z = D[i + 2] - fz, r = 48 + T.r * Math.max(D[i + 4], D[i + 6]), v = (D[i + 1] - focus.y) * sh - (x * ax + z * az) * sun.y; return Math.abs(x * az - z * ax) < r && v < r && v + T.h * D[i + 5] * sh > -r; };
       const [jc, jd] = span(fz, 520, Z0, CH), [ic, id] = span(fx, 520, X0, CW); for (let j = jc; j < jd; j++) for (let i = ic; i < id; i++) { const d = hypot(X0 + i * CS + 32 - fx, Z0 + j * CS + 32 - fz); const c = this.rank[j * CW + i]; if (d < 520 && c >= 0) W.push([c, d]); } W.sort((a, b) => a[1] - b[1]); for (const T of this.types) { const S = T.S; if (!S) continue; let n = 0, n0 = -1; const fill = (c, want) => { for (let i = T.st[c] * 9, e = T.st[c + 1] * 9; i < e && n < S.cap; i += 9) if (T.big || close(T, i) === want) { for (let k = 0; k < 9; k++) S.b.array[n * 9 + k] = T.d[i + k]; n++; } }; if (!T.big) for (const [c, d] of W) { if (d > 175) break; fill(c, true); } S.nn = n; for (const [c, d] of W) { if (d > (S.most ?? 175) && n0 < 0) { n0 = n; if (!T.big) break; } fill(c, false); } S.n0 = n0 < 0 ? n : n0; S.n1 = n; if (n) { S.b.clearUpdateRanges(); S.b.addUpdateRange(0, n * 9); S.b.needsUpdate = true; } } } }
  // the same things once more for a second pair of eyes (more/small.js): lists of their own, no shadows, no dark spots under them. cap: at most so many of a kind
  again(cap) { const o = Object.create(this); o.fr = new THREE.Frustum(); o.m4 = new THREE.Matrix4(); o.box = new THREE.Box3(); o.vis = []; o.types = this.types.map(T => ({ ...T, S: null, under: null, L: T.L.map(L => { const g = share(L.g), n = Math.min(cap, L.cap), b = stream(g, n), mesh = new THREE.Mesh(g, L.mesh.material); mesh.frustumCulled = false; mesh.layers.mask = L.mesh.layers.mask; return { ...L, g, b, cap: n, mesh, pane: null }; }) })); return o; }
  // moving things: caller fills arrays each frame. Returns {push(x,y,z,yaw,px,py,pz,pyaw,tint,v,far), flush()}
  dynamic(near, far, cap, split = 70) { const { P } = this, lean = P.lean, cars = this.P.cars, front = near === 'bus' ? 6 : near === 'car_truck' ? 3 : /^car_/.test(near) ? 2 : 0, mk = (pf, a, b, sf = pf) => { const g = share(this.g(pf)), B = stream(g, cap), p = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); p.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', p); const it = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2); it.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iT', it); let is = null; if (WHEELED.test(near) || RIGGED.test(near)) { is = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); is.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iS', is); } let gs = g; if (lean || sf !== pf) { /* its own count: the far shadow map of a phone leaves these out, the picture does not */ gs = share(this.g(sf)); for (const k of ['iA', 'iB', 'iC', 'iP', 'iT', 'iS']) if (g.attributes[k]) gs.setAttribute(k, g.attributes[k]); } const m = this.mat(a, b, true, near, g.attributes.aE, g.userData.pane), o = new THREE.Mesh(g, m.main), s = new THREE.Mesh(gs, m.shadow); for (const [k, sc] of [[o, this.P.scene], [s, this.P.shadow]]) { k.frustumCulled = false; sc.add(k); } const L = { g, gs, B, p, it, is, n: 0, o, s, pane: this.panes(g, m), folk: this.g(pf).userData.folk }; if (gs !== g) this.extra.push(i => { gs.instanceCount = i < 2 || !lean ? g.instanceCount : 0; }); return L; }; const dark = this.P.contact, un = under(near), A = mk(near, 0, 1e6, lean && far || near), F = far ? mk(far, 0, 1e6) : null, C = PREFABS[near + 'Close'] ? mk(near + 'Close', 0, 1e6, lean && far || near) : null, W = A.folk && PREFABS[near + 'Folk'] ? mk(near + 'Folk', 0, 1e6) : null, H = C?.folk ?? A.folk, reach = (lean ? 9 : 15) + (H ? Math.max(...H.filter((_, i) => i % 7 === 2).map(Math.abs)) : 0), crew = C?.folk; void split;
    /* what stands beside one has a version of its own: the few of its kind that are nearest. And there real people sit in it (craft/riders.js), further away the simple ones (W, or part of A) */
    const put = (L, q, pq, tint, v, s, pitch, roll, ride) => { if (L.n >= cap) return; const i = L.n++, a = L.B.array, k = i * 9; a[k] = q[0]; a[k + 1] = q[1]; a[k + 2] = q[2]; a[k + 3] = q[3]; a[k + 4] = a[k + 5] = a[k + 6] = s; a[k + 7] = tint; a[k + 8] = v; L.p.array.set(pq, i * 4); if (pitch || roll) L.tilt = true; L.it.array[i * 2] = pitch; L.it.array[i * 2 + 1] = roll; if (L.is) ride ? L.is.array.set(ride, i * 4) : L.is.array.fill(0, i * 4, i * 4 + 4); };
    return { meshes: [A, F, C, W].filter(Boolean).map(L => L.o), all: [A, F, C, W].filter(Boolean).flatMap(L => [L.o, L.s, L.pane].filter(Boolean)) /* with their shadows and their glass */, push(q, pq, tint, v, isFar, s = 1, pitch = 0, roll = 0, ride = null) { if (front && U.uNight.value > .01 && v > .02 && Math.abs(q[0] - U.uCam.value.x) < 130 && Math.abs(q[2] - U.uCam.value.z) < 130) cars.push(q[0], q[1], q[2], q[3], front + v * .999); if (un) dark.put(q[0], q[1], q[2], q[3], un[0] * s, un[1] * s, 1); let L = isFar && F ? F : A; if ((C || W) && L === A) { const c = U.uCam.value, d = hypot(q[0] - c.x, q[1] - c.y, q[2] - c.z), R = P.riders, near = d < reach + (ride && R?.on.has(ride) ? 1.5 : 0); if (near && C && C.n < (lean ? 2 : 10)) L = C; const on = L.folk && (!crew || ride && ride[1] > 2 && ride[1] < 250 && v > .02), real = near && on && ride && R?.take(L.folk, ride, q, pitch, roll, v, d); if (on && !real) L === C ? L = A : W && put(W, q, pq, tint, v, s, pitch, roll, ride); }
      put(L, q, pq, tint, v, s, pitch, roll, ride); }, flush() { for (const L of [A, F, C, W]) { if (!L) continue; L.g.instanceCount = L.n; L.o.visible = L.n > 0; L.s.visible = L.o.visible && L !== W; if (L.pane) { L.pane.geometry.instanceCount = L.n; L.pane.visible = L.n > 0; } if (L.n) { L.B.clearUpdateRanges(); L.B.addUpdateRange(0, L.n * 9); L.B.needsUpdate = true; L.p.clearUpdateRanges(); L.p.addUpdateRange(0, L.n * 4); L.p.needsUpdate = true; if (L.is) { L.is.clearUpdateRanges(); L.is.addUpdateRange(0, L.n * 4); L.is.needsUpdate = true; } if (L.tilt) { L.it.clearUpdateRanges(); L.it.addUpdateRange(0, L.n * 2); L.it.needsUpdate = true; } } L.n = 0; } } }; }
}
