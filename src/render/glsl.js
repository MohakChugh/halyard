// Shared GLSL: frame constants, BRDF, shadows, city-scale GI, fog, screen-space reflections.
import * as THREE from 'three';
// Apple's chips run short loops slower than the same lines written out one after the other, so those of a fixed length are written out here, as long as nothing leaves them early.
export function unroll(s) { const re = /for\s*\(\s*int (\w+)\s*=\s*(-?\d+)\s*;\s*\1\s*(<=?)\s*(\d+)\s*;\s*\1\+\+\s*\)\s*\{/g; let m, o = '', at = 0; while ((m = re.exec(s))) { let i = re.lastIndex, d = 1; while (d) { const c = s[i++]; d += c === '{' ? 1 : c === '}' ? -1 : 0; } const b = unroll(s.slice(re.lastIndex, i - 1)), n = +m[4] + (m[3] === '<' ? 0 : 1); o += s.slice(at, m.index); if (/#|\b(break|continue)\b/.test(b) || (n - m[2]) * b.length > 12000) o += m[0] + b + '}'; else { o += '{'; for (let k = +m[2]; k < n; k++) o += `{ const int ${m[1]}=${k}; ${b}}\n`; o += '}'; } at = re.lastIndex = i; } return o + s.slice(at); }
export const DEF = { LAND: false }; // switches set before the first shader is written, always in this order: three.js knows a compiled shader by them. LAND: the city lies in measured country, fourteen kilometres across
export const LSM = 112 / 1024; // how far the picture of the country's own shadow (tLS) reaches past its square, in squares: 1.5 km, as far as trees are drawn one by one
export const U = {}; // every material references these same uniform objects, so one write updates all shaders
export const u = (n, v) => (U[n] = { value: v });
u('uTime', 0); u('uFrame', 0); u('uCam', new THREE.Vector3()); u('uVP', new THREE.Matrix4()); u('uPrevVP', new THREE.Matrix4()); u('uInvVP', new THREE.Matrix4()); u('uRep', new THREE.Matrix4()); /* this frame's clip space to last frame's */ u('uView', new THREE.Matrix4()); u('uProj', new THREE.Matrix4());
u('uJit', new THREE.Vector4()); u('uRes', new THREE.Vector4()); u('uMip', new THREE.Vector2(0, 1)); /* textures are read as fine as the finished picture is, not as the smaller one it is gathered from */ u('uDt', 1 / 60); u('uStill', 0); // 1 while the world stands still: what was moving must not be drawn as if it still did
u('uSun', new THREE.Vector3(0, 1, 0)); u('uSunCol', new THREE.Vector3(10, 9, 8)); u('uNight', 0); u('uHour', 12); u('uEcl', 0); u('uLit', 0); u('uWet', 0.25); u('uRain', 0); u('uHaze', 1); u('uFog', new THREE.Vector3(0, 52, 9)); /* a bank of fog: how thick, how high, how soft on top */
u('tShadow', null); u('uShM', [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()]); u('uShR', [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()]);
u('tHeight', null); u('tShH', null); u('tGI', null); u('tGIb', null); u('tNightL', null); u('uWorld', new THREE.Vector4(-1536, -3072, 4096, 6144)); u('uGIH', 420);
u('tSky', null); u('tIrr', null); u('tEnv', null); u('tClouds', null); u('tClouds2', null); u('uCloudMix', 0); u('tPrevCol', null); u('tPrevDepth', null); u('tCol', null); u('tNor', null); u('tNoise', null); u('uHero', new THREE.Vector3()); u('uExposure', 1); u('uLawn', 0); /* how far from the camera lawns have blades */ u('uGain', 1); /* how bright the whole of what is being drawn looks (world/more/small_day.js) */ u('uMini', 0); /* above 0 while the same world is drawn once more, smaller: metres of it in one of ours (world/more/small.js) */ u('uPow', 1); // uPow: 0 when the grid is down
u('uGrid', [0, 1, 2].map(() => new THREE.Vector3())); // and the places it is fed from again: x, z, how far the light has got
u('uGap', [0, 1, 2].map(() => new THREE.Vector4())); u('uGapK', 0); u('uBow', 0); u('uCov', new THREE.Vector4(1, .6, .45, 1)); u('uWind', new THREE.Vector2(3, 7)); u('uShade', 0); u('uClA', new THREE.Vector3()); u('uClB', new THREE.Vector3()); u('uSunHi', new THREE.Vector3()); /* clouds: how many, how far the wind has blown them (km), how dark their shade is, how far from here the two maps of them were taken, the sun up where the ice clouds are */ // holes in a closed sky: a point on the shaft of sun each lets through and its radius; how many times brighter it is in there; a rainbow
u('tLS', null); u('tGC', null); u('tGN', null); u('uLd', new THREE.Vector4(-7000, -7000, 14000, 1536)); u('uCty', new THREE.Vector4(15000, 19500, 14000, 20)); u('uLA', new THREE.Vector3(.1, .1, .09)); // the country: how high its own shadows reach, how far they come from, height of the ground, share of open sky; its square; where it dissolves, where haze ends, height of the camera; its mean colour

u('uSq', new THREE.Vector4(-7000, -7000, 7000, 7000)); u('uHz', new THREE.Vector3(4e-5, .002, 1)); // the square of the place that is open; haze beyond it: see HAZE
u('uSand', new THREE.Vector4()); u('uPool', new THREE.Vector4()); u('uPoolC', new THREE.Vector4()); u('uHush', new THREE.Vector4()); // the country again: middle and width of a sea of dunes; of a pool whose water looks different, and its colour; of one that lies as still as a mirror; 0 wide: none
u('uNite', new THREE.Vector3(1, 0, 0)); // the night map: the share of its height that is the world, the row where the strip under it begins, how wide the picture of moving lights in there is
u('uBeam', new THREE.Vector4(0, 0, 1, 0)); // moving lights: corner of the square they are drawn in, its width, whether there are any
u('uLampN', 0); u('uLampP', Array.from({ length: 8 }, () => new THREE.Vector4())); u('uLampC', Array.from({ length: 8 }, () => new THREE.Vector3())); // lanterns, fires and magic close by: place and 1/reach² (negative: a floodlight), colour
u('uBore', new THREE.Vector4()); u('uBoreB', new THREE.Vector4()); u('uBoreC', new THREE.Vector3()); // the tunnel whose mouth is nearest: the mouth (x, z) and its direction, out of the hill; height of the road, half its width (0: none), length if both ends are open, how far in it goes; light of its lamps. Set by game/border.js

export const HEAD = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DArray; precision highp samplerCube; precision highp usampler2D;
#define PI 3.14159265359
#define sat(x) clamp(x,0.0,1.0)
uniform float uTime,uHour,uFrame,uStill,uNight,uEcl,uLit,uPow,uWet,uRain,uHaze,uGIH,uDt,uExposure,uCloudMix,uLawn,uMini,uGain; uniform vec3 uCam,uSun,uSunCol,uFog,uHero,uNite; uniform vec4 uBeam; uniform mat4 uVP,uPrevVP,uInvVP,uRep,uView,uProj; uniform vec4 uJit,uRes,uWorld; uniform vec2 uMip,uWind; uniform vec4 uCov,uSand; uniform vec3 uClA,uClB,uSunHi; uniform float uShade; uniform vec4 uBore,uBoreB; uniform vec3 uBoreC; uniform int uLampN; uniform vec4 uLampP[8]; uniform vec3 uLampC[8];
#ifdef LAND
#define LSM ${LSM}
uniform sampler2D tLS; uniform vec4 uLd,uCty,uPool,uPoolC,uHush; uniform vec3 uLA;
vec2 ldM(vec2 p){ return 1.0-abs(mod((p-uLd.xy)/uLd.z,2.0)-1.0); } // past its edge the country goes on as in a mirror
vec2 lsM(vec2 p){ vec2 q=(p-uLd.xy)/uLd.z,e=abs(q-.5); return ((max(e.x,e.y)<.5+LSM?q:ldM(p))+LSM)/(1.0+2.0*LSM); } // tLS reaches further: it knows what lies next to the land, too
float gnd(vec2 p){ return textureLod(tLS,lsM(p),0.0).b; }
#endif
float hash11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 hash32(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
// lit windows too small to see one by one: keeps their average but still glitters. w = position counted in windows, fw = windows per pixel
float glitter(vec2 w,vec2 fw,float sd){ float L=max(log2(max(fw.x,fw.y))+1.0,0.0),e=exp2(floor(L)); return 6.0*mix(pow(hash12(floor(w/e)+sd*61.0),5.0),pow(hash12(floor(w/e*.5)*1.7+sd*37.0+9.0),5.0),fract(L)); }
float ign(vec2 p){ p+=5.588238*mod(uFrame,64.0); return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y); }
// how thick the clouds stand over a place (km): one field for the sky and for the shade on the ground
float cover(vec2 w){ w+=.45*vec2(vnoise(w*.8+3.1),vnoise(w*.8+18.7)); return (vnoise(w*.31+11.3)*.40+vnoise(w*.83)*.38+vnoise(w*2.1+4.7)*.22-uCov.y)/.17; }
float fogUp(float h){ float x=(h-uFog.y)/uFog.z; return uFog.z*(max(-x,0.0)+log(1.0+exp(-abs(x)))); } // metres of fog above a height
float cloudShade(vec3 P){ float f=uFog.x>0.0?exp(-uFog.x*.45*fogUp(P.y)/max(uSun.y,.12)):1.0; if(uShade<=0.0) return f; return f-f*uShade*smoothstep(.10,.70,cover(P.xz*.001+uWind+uSun.xz*(2.0-P.y*.001)/uSun.y)); }
float fbm(vec2 p){ return vnoise(p)*.5+vnoise(p*2.03+7.1)*.25+vnoise(p*4.1+3.3)*.125+vnoise(p*8.3+1.7)*.0625+.03; }
float luma(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
vec3 fogSun(){ return mix(vec3(luma(uSunCol)),uSunCol,.42)*uSun.y; } // light scattered many times loses the colour of a low sun
vec3 unpackRGB(float p){ vec3 c=vec3(floor(p/65536.0),mod(floor(p/256.0),256.0),mod(p,256.0))/255.0; return c*c; }
vec2 octE(vec3 n){ n/=abs(n.x)+abs(n.y)+abs(n.z); vec2 o=n.y>=0.0?n.xz:(1.0-abs(n.zx))*vec2(n.x>=0.0?1.0:-1.0,n.z>=0.0?1.0:-1.0); return o*.5+.5; }
vec3 octD(vec2 e){ e=e*2.0-1.0; vec3 n=vec3(e.x,1.0-abs(e.x)-abs(e.y),e.y); if(n.y<0.0) n.xz=(1.0-abs(n.zx))*vec2(n.x>=0.0?1.0:-1.0,n.z>=0.0?1.0:-1.0); return normalize(n); }
#ifdef LAND
// after a power cut the lights come back house by house, outwards from wherever the grid is fed
uniform vec3 uGrid[3]; float powAt(vec2 p){ float k=uPow; if(k<.995){ float j=36.0*hash12(floor(p/19.0)); for(int i=0;i<3;i++) k=max(k,step(distance(p,uGrid[i].xy)+j,uGrid[i].z)); } return k; } float litAt(vec2 p){ return uLit*powAt(p); }
#define GRID(p) float uPow=powAt(p),uLit=litAt(p);
// where a hole in the clouds lets the sun through
uniform vec4 uGap[3]; uniform float uGapK,uBow; float gapAt(vec3 P){ if(uGapK<=0.0) return 1.0; float k=0.0; for(int i=0;i<3;i++){ float w=uGap[i].w; if(w<=0.0) continue; vec3 d=P-uGap[i].xyz; d-=uSun*dot(d,uSun); k=max(k,smoothstep(w,max(w*.80,w-600.0),length(d))); } return 1.0+uGapK*k; }
#else
#define gapAt(P) 1.0
#define GRID(p)
#endif
`;
export const SKYFN = /* glsl */`
uniform sampler2D tSky,tClouds;
#ifdef CLOUDMIX
uniform sampler2D tClouds2;
#endif
vec2 skyUV(vec3 d){ float el=asin(clamp(d.y,-1.0,1.0)); return vec2(atan(d.z,d.x)/(2.0*PI)+.5, .5+.5*sign(el)*sqrt(abs(el)/(PI*.5))); }
vec3 skyGas(vec3 d){ return textureLod(tSky,skyUV(d),0.0).rgb; }

vec3 skyLow(vec3 d){ return skyGas(d.y<.015?normalize(vec3(d.x,.015,d.z)):d)*mix(vec3(1),vec3(.80,.90,1.02),sat(-d.y*11.0)); } /* below the horizon is haze: it hides where the world stops, and is a little darker and bluer the nearer it is */
// the deck hangs 2 km up: a map of it taken from a little further on is looked up under another angle.
// It is never taken from higher than 1.4 km (sky.js): on a peak above that one sees the sky as it is from there, not the deck from its other side

vec2 clUV(vec3 d,vec3 o){ float y=2.0-min(uCam.y*.001,1.4),b=6360.0*max(d.y,0.0),c=12720.0*y+y*y; vec3 q=normalize(d*(c/(b+sqrt(b*b+c)))+o); return q.xz/(1.0+max(q.y,0.0))*.5+.5; }
vec4 cloudAt(vec3 d){ vec4 a=textureLod(tClouds,clUV(d,uClA),0.0);
#ifdef CLOUDMIX
 a=mix(a,textureLod(tClouds2,clUV(d,uClB),0.0),uCloudMix);
#endif
 return mix(vec4(0,0,0,1),a,smoothstep(0.0,.045,d.y)); } // thins out into the haze at the horizon
vec3 skyFull(vec3 d){ vec3 c=skyGas(d); if(d.y>0.0){ vec4 k=cloudAt(d); c=c*k.a+k.rgb; } return c; }
`;
export const LIGHT = /* glsl */`
uniform sampler2D tShadow,tHeight,tShH,tIrr,tNightL; uniform sampler3D tGI,tGIb; uniform samplerCube tEnv; uniform mat4 uShM[3]; uniform vec4 uShR[3];
vec2 worldUV(vec2 p){ return (p-uWorld.xy)/uWorld.zw; } vec2 nightUV(vec2 p){ vec2 u=worldUV(p); return vec2(u.x,min(u.y,.999)*uNite.x); }
// ---- sun visibility: three contact-hardening cascades, then a height-field shadow for the whole skyline
#ifdef LAND
float ridge(vec3 P){ vec2 s=textureLod(tLS,lsM(P.xz),0.0).rg; float w=5.0+s.g*.012; return smoothstep(s.r-w,s.r+w,P.y+7.0); }
float inWorld(vec2 u,float w){ vec2 e=min(u,1.0-u); return smoothstep(0.0,w,min(e.x,e.y)); }
float skyline(vec3 P){ vec2 u=worldUV(P.xz),s=textureLod(tShH,u,0.0).rg; float w=1.3+s.g*.012; return mix(1.0,smoothstep(s.r-w,s.r+w,P.y+.9),inWorld(u,.02))*ridge(P); }
#else
#define ridge(P) 1.0
float skyline(vec3 P){ vec2 s=textureLod(tShH,worldUV(P.xz),0.0).rg; float w=.8+s.g*.012; return smoothstep(s.r-w,s.r+w,P.y+.4); }
#endif
float landShadow(vec3 P){ return ridge(P)*cloudShade(P); } float farShadow(vec3 P){ return skyline(P)*cloudShade(P); }
float cascade(int i,vec3 P,vec3 N,float nd){ vec4 r=uShR[i]; P+=N*r.x*(1.5+2.0*sqrt(max(0.0,1.0-nd*nd))); /* leaves pass the sun itself as N: rounding made this the root of less than nothing, and trees in the shade flashed */ vec4 q=uShM[i]*vec4(P,1.0); vec3 c=q.xyz*.5+.5; vec2 lo=vec2(float(i)/3.0,0.0), sc=vec2(1.0/3.0,1.0);
  float a=ign(gl_FragCoord.xy)*6.2831853; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); float z=c.z-r.z; float bl=0.0,bn=0.0; float sr=r.y*6.0;
  for(int k=0;k<6;k++){ float t=(float(k)+.5)/6.0; vec2 o=R*vec2(cos(float(k)*2.39996),sin(float(k)*2.39996))*sqrt(t)*sr; float d=textureLod(tShadow,lo+clamp(c.xy+o,.002,.998)*sc,0.0).r; if(d<z){ bl+=d; bn+=1.0; } }
  if(bn<.5) return 1.0; float pen=clamp((z-bl/bn)*r.w*.0105/(r.x*2048.0),r.y*1.15,r.y*7.0); /* never sharper than a texel: seen from close by, the edge would be a staircase */ float s=0.0;
  for(int k=0;k<10;k++){ float t=(float(k)+.5)/10.0; vec2 o=R*vec2(cos(float(k)*2.39996+1.0),sin(float(k)*2.39996+1.0))*sqrt(t)*pen; s+=step(z,textureLod(tShadow,lo+clamp(c.xy+o,.002,.998)*sc,0.0).r); }
  return s*.1; }
float sunShadow(vec3 P,vec3 N){ float nd=dot(N,uSun); if(nd<=0.0) return 0.0; float g=cloudShade(P),f=skyline(P+N*1.2)*g;
#ifdef ENVPASS
  return f;
#else
  float j=ign(gl_FragCoord.yx+7.0)*.12; for(int i=0;i<3;i++){ vec3 c=abs((uShM[i]*vec4(P,1.0)).xyz); float m=max(max(c.x,c.y),c.z); if(m<.95-j){ float q=cascade(i,P,N,nd)*ridge(P)*g; return uMini>0.0?min(f,q):q; } } return f;
#endif
}
// ---- city-scale global illumination: directional sky visibility + one-bounce sunlight, stored in a 3D volume
void giAt(vec3 P,vec3 N,out float vis,out vec3 bounce){ vec3 q=P+N*5.0;
#ifdef LAND
 q.y-=gnd(q.xz);
#endif
 vec3 c=vec3(worldUV(q.xz),pow(sat(max(q.y,.5)/uGIH),1.0/1.7)); c.z=c.z*(31.0/32.0)+.5/32.0; vec4 g=textureLod(tGI,c,0.0); vec3 b=g.gba*2.0-1.0; vis=sat(g.r+dot(b,N)*.75*g.r*2.0*(1.0-g.r)); bounce=textureLod(tGIb,c,0.0).rgb; bounce*=bounce*4.0;
#ifdef LAND
 float k=inWorld(c.xy,.03); if(k<1.0){ vec4 l=textureLod(tLS,lsM(P.xz),0.0); float o=mix(l.a,1.0,smoothstep(0.0,80.0,q.y)); vis=mix(o,vis,k); bounce=mix(uLA*(uSunCol*max(uSun.y,0.0)*smoothstep(l.r-9.0,l.r+9.0,l.b+7.0)*.34+uNight*.01),bounce,k); }
#endif
 }
// cameras white-balance towards shade: pull skylight part-way to neutral
vec3 irr(vec3 n){ vec3 c=textureLod(tIrr,octE(n)*(15.0/16.0)+.5/16.0,0.0).rgb; return mix(c,vec3(luma(c))*vec3(1.03,1.0,.96),.46)*mix(1.38,1.0,uNight); }
// what is seen in a mirror that lies in the fog
vec3 fogOn(float h,float up,vec3 c){ return uFog.x>0.0?mix(c,irr(vec3(0,1,0))/PI*.90+fogSun()*.17,1.0-exp(-uFog.x*fogUp(h)/max(up,.07))):c; }
// near: how much of the lamplight is worked out lamp by lamp (street), so only what is left over of it comes from the map
vec3 nightLight(vec3 P,vec3 N,float near){ if(uNight<.01) return vec3(0); GRID(P.xz) vec4 m=textureLod(tNightL,nightUV(P.xz+N.xz*2.5),0.0); vec3 e=m.rgb*(1.0-.86*near*sat(m.a/max(luma(m.rgb),1e-4)));
#ifdef LAND
 float h=max(0.0,P.y-gnd(P.xz)-5.0),in1=inWorld(worldUV(P.xz),.05); e*=in1; e+=vec3(.040,.036,.034)*(mix(.24,1.0,uPow)*(in1-1.0)*exp(-h*.024));
#else
 float d=P.x>886.0&&P.x<1550.0?abs(P.z-1480.0)<14.0?26.0:abs(P.z+1560.0)<14.0?30.0:0.0:0.0,h=P.y<d-1.0?99.0:max(0.0,P.y-d-5.0); /* the decks of the two bridges have lamps of their own (street.js), whose light stays up there */
#endif
 return (e*uPow*exp(-h*.16)+vec3(.040,.036,.034)*mix(.24,1.0,uPow)*exp(-h*.024))*(.65+.35*max(N.y,0.0)+.25*max(-N.y,0.0))*uNight; } vec3 nightLight(vec3 P,vec3 N){ return nightLight(P,N,0.0); }
// lamplight from sodium (0) over warm white (.5) to daylight (1), equally bright
vec3 lampCol(float c){ return c<.5?mix(vec3(1.62,.86,.28),vec3(1.20,.97,.66),c*2.0):mix(vec3(1.20,.97,.66),vec3(.90,1.02,1.14),c*2.0-1.0); }
vec2 envBRDF(float r,float nv){ vec4 c0=vec4(-1,-.0275,-.572,.022),c1=vec4(1,.0425,1.04,-.04); vec4 q=r*c0+c1; float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; return vec2(-1.04,1.04)*a+q.zw; }
float D_GGX(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.0)+1.0; return a2/(PI*d*d); }
float V_Smith(float nv,float nl,float a){ float k=a*.5; return .25/((nv*(1.0-k)+k)*(nl*(1.0-k)+k)); }
struct Surf{ vec3 P,N,V,alb,emi; float rough,metal,ao,spec,sun,trans,sh,mono,room; }; // mono: share of colour lost by moonlight; room: share of the sky's light that does not get in here (lamps and sun still do)
Surf surf(vec3 P,vec3 N,vec3 V){ Surf s; s.P=P; s.N=N; s.V=V; s.alb=vec3(.5); s.emi=vec3(0); s.rough=.7; s.metal=0.0; s.ao=1.0; s.spec=.04; s.sun=1.0; s.trans=0.0; s.sh=-1.0; s.mono=.62; s.room=0.0; return s; }
// the street lamps close by, each one a light of its own: a cone on the ground, a bow on the wall, a streak on wet asphalt. For every 8 m square the strip under the night map holds the four that count there (lamps.js): where, how high, and a number: 16 for a mast that shines downwards only, its colour, half its strength. far: 0 where the map has to do
#ifndef ENVPASS
// (four calls and no loop: a loop with ways out of it made the whole shader half as slow again on Apple's chips)
void post(Surf s,float nv,vec3 F0,float a,vec2 o,vec4 l,inout vec3 e,inout vec3 sp){  if(l.w<0.0) return; vec3 d=vec3(l.x-o.x,l.z-s.P.y,l.y-o.y); float big=step(16.0,l.w),w=1.0-dot(d.xz,d.xz)/mix(210.0,420.0,big); if(w<=0.0) return; float q=l.w-16.0*big,r2=dot(d,d)+.05; d*=inversesqrt(r2);
  float E=fract(q)*2.0*w*w*mix(70.0*smoothstep(-1.0,.35,d.y),345.0*smoothstep(.10,.66,d.y),big)/(r2+.5); if(E<=1e-4) return; float nl=dot(s.N,d),n1=max(nl,0.0); vec3 L=lampCol(floor(q)/15.0)*E; e+=L*(n1*.97+.03+s.trans*.45*max(0.0,.4-nl)); vec3 H=normalize(d+s.V); float b=max(a,.022); sp+=L*n1*(F0+(1.0-F0)*pow(1.0-max(dot(s.V,H),0.0),5.0))*(D_GGX(max(dot(s.N,H),0.0),b)*V_Smith(nv,n1,b));  }
vec3 street(Surf s,float nv,vec3 F0,float a,out vec3 sp,out float near){ vec3 e=vec3(0); sp=e; near=0.0; if(uNight<.01||uNite.z<=0.0) return e; near=1.0-smoothstep(200.0,240.0,distance(s.P.xz,uCam.xz)); if(near<=0.0) return e; vec2 g=floor(s.P.xz*.125),o=s.P.xz-(g+.5)*8.0; ivec2 t=(ivec2(g)&63)*2+ivec2(0,int(uNite.y));
 post(s,nv,F0,a,o,texelFetch(tNightL,t+ivec2(0,0),0),e,sp); post(s,nv,F0,a,o,texelFetch(tNightL,t+ivec2(1,0),0),e,sp); post(s,nv,F0,a,o,texelFetch(tNightL,t+ivec2(0,1),0),e,sp); post(s,nv,F0,a,o,texelFetch(tNightL,t+ivec2(1,1),0),e,sp);
 GRID(s.P.xz) float k=near*uNight; sp*=k*uPow; e*=uPow;
 if(uBeam.w>0.0){ vec2 u=(s.P.xz-uBeam.xy)/uBeam.z; if(u.x>0.0&&u.y>0.0&&u.x<1.0&&u.y<1.0){ vec4 b=textureLod(tNightL,(vec2(256.0,uNite.y)+u*uNite.z)/vec2(textureSize(tNightL,0)),0.0); float h=s.P.y-b.a+100.0; e+=b.rgb*(smoothstep(-2.4,-1.2,h)*exp(-1.4*max(0.0,h-.7))*(.7+.3*abs(s.N.y))); } } // headlights
 return e*k; }
#endif
#ifdef ENVPASS
vec3 envSample(vec3 R,float rough){ return skyGas(normalize(vec3(R.x,max(R.y,.03),R.z)))*.8; }
#else
vec3 envSample(vec3 R,float rough){ return textureLod(tEnv,R,sqrt(rough)*6.5).rgb; }
#endif
// the few lamps, fires and spells close by. They cast no shadows, so none of them reaches far
vec3 lamps(Surf s,float nv,vec3 F0,float a,out vec3 sp){ vec3 e=vec3(0); sp=e; for(int i=0;i<uLampN;i++){ vec3 d=uLampP[i].xyz-s.P; float l=dot(d,d),w=uLampP[i].w,q=1.0-l*abs(w); if(q>0.0){ d*=inversesqrt(max(l,1e-4)); float nl=max(dot(s.N,d),0.0); vec3 E=uLampC[i]*(q*q/(w<0.0?1.0:1.0+l*.35)); /* below nothing: a floodlight, as bright far away as close by */ e+=E*(.12+.88*nl); sp+=E*nl*F0*(D_GGX(max(dot(s.N,normalize(d+s.V)),0.0),max(a,.02))*V_Smith(nv,nl,a)); } } return e; }
// in a tunnel: how much of the daylight is gone (added to room), and what its lamps give instead, brighter below each of them. Walls and road there know that by themselves (world/tunnel.js)
vec3 bore(inout Surf s){ if(uBoreB.y<=0.0||s.room>0.0) return vec3(0); vec2 q=s.P.xz-uBore.xy; float d=-dot(q,uBore.zw),h=s.P.y-uBoreB.x; if(d<0.0||d>uBoreB.w||h>6.6||h<-1.5||abs(dot(q,vec2(uBore.w,-uBore.z)))>uBoreB.y+d*.25) return vec3(0); if(uBoreB.z>0.0) d=min(d,uBoreB.z-d); float k=1.0-1.0/(1.0+d*d*.035),p=.5+.5*cos(6.28319*(d/12.0-.5)); s.room=k; return uBoreC*k*(.35+.65*p*p)*(.6+.4*s.N.y); }
// returns radiance; w = share that came from ambient light (lets screen-space AO darken only that part)
vec4 shade(Surf s,vec3 gN){ vec3 tl=bore(s); float nv=max(dot(s.N,s.V),.02); vec3 F0=mix(vec3(s.spec),s.alb,s.metal),dif=s.alb*(1.0-s.metal),dm=mix(dif,vec3(luma(dif)),s.mono*uNight); float vis; vec3 bo; giAt(s.P,gN,vis,bo);
  float nl=dot(s.N,uSun); float sh=nl>0.0||s.trans>0.0?s.sun*(s.sh>=0.0?s.sh:sunShadow(s.P,gN)):0.0; vec3 L=uSunCol*(sh*gapAt(s.P)); vec3 H=normalize(uSun+s.V); float a=max(s.rough*s.rough,.002),nh=max(dot(s.N,H),0.0),vh=max(dot(s.V,H),0.0); float ss=sat(s.spec*25.0+s.metal); vec3 F=(F0+(1.0-F0)*pow(1.0-vh,5.0))*ss;
  float nlp=max(nl,0.0); vec3 dir=L*nlp*(dm/PI*(1.0-F)+F*D_GGX(nh,a)*V_Smith(nv,nlp,a)); if(s.trans>0.0) dir+=L*dm/PI*s.trans*max(0.0,.35-.65*nl);
  vec3 ls,sl=vec3(0),sq=sl; float near=0.0;
#ifndef ENVPASS
  sl=street(s,nv,F0,a,sq,near);
#endif
  vec3 ng=nightLight(s.P,gN,near); if(s.mono<.5){ ng=mix(ng,vec3(luma(ng)),.55); sl=mix(sl,vec3(luma(sl)),.55); } /* the eye takes the lamplight off a face */ vec3 amb=(irr(s.N)*vis+bo*(1.0+.25*s.N.y)*(1.0-.3*vis))*(1.0-s.room)+ng+sl+tl; /* the lamps cast no shadows: what the corners take off the rest of the light they take off theirs, too */ amb+=lamps(s,nv,F0,a,ls); dir+=(ls+sq)*ss; vec3 aD=(amb*dif+uNight*(1.0-s.room)*vec3(.058,.082,.138)/(1.0+9.0*luma(ng+sl))*(.3+.7*vis)*dm)/PI*s.ao; /* moonlight, which nobody notices beside a lamp */
  vec3 R=reflect(-s.V,s.N); R=normalize(mix(R,s.N,a)); vec2 ab=envBRDF(s.rough,nv); float so=sat(pow(nv+s.ao,exp2(-16.0*s.rough-1.0))-1.0+s.ao); vec3 sp=envSample(R,s.rough)*(F0*ab.x+ab.y)*so*mix(1.0,sat(vis*1.6+.12),s.rough)*(1.0-s.room);
  sp=mix(sp,vec3(luma(sp)),.45*s.rough)*ss; vec3 am=aD+sp; vec3 c=dir+am+s.emi; return vec4(c,luma(am)/max(luma(c),1e-5)); }
vec3 bump(vec3 P,vec3 N,float h){ vec3 a=dFdx(P),b=dFdy(P),r1=cross(b,N),r2=cross(N,a); float det=dot(a,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*N-g); }
// people carry their own film light after dark: warm fill, cool edge from the sky; the street lamps take over near the ground
vec3 filmLight(Surf s){ float e=1.0-max(dot(s.N,s.V),0.0); return uNight*s.ao*mix(.3,1.0,smoothstep(5.0,30.0,s.P.y))*(s.alb*vec3(.105,.088,.072)*(1.0-.45*e)+vec3(.022,.030,.044)*pow(e,2.5)*(.65+.35*s.N.y)); }
`;
// The haze pass (VOL in pipeline.js) sees to the first few kilometres of the way. Further on the same air is worked out here; and beyond the edge of this land there is a little more of it down in the valleys,
// so that one ridge stands before the next. For everything drawn out there, and for the sea round New Meridian. uSq: the square of this land; uHz: extra haze per metre, how fast it thins out with height, share of the usual
export const HAZE = /* glsl */`uniform vec4 uSq; uniform vec3 uHz;
#ifdef LAND
uniform vec2 uAer;
#else
#define uAer vec2(1)
#endif
float thin(float a,float b,float k){ a*=k; b*=k; return abs(b-a)>.001?(exp(-a)-exp(-b))/(b-a):exp(-a); } // of exp(-height*k) on a straight way from height a to height b
// what is left of the light (w), and what the air adds to it. D: which way one looks, d: how far
vec4 airy(vec3 D,vec3 P,float d){
#ifdef LAND
 float f=min(d,uCty.z),b=.000105*(uHaze+uAer.x-1.0)+uRain*.0005;
#else
 float f=min(d,5200.0),b=.000105*uHaze+uRain*.0005;
#endif
 vec2 s=(uSq.xy-uCam.xz)/D.xz,t=(uSq.zw-uCam.xz)/D.xz; float e=clamp(min(max(s.x,t.x),max(s.y,t.y)),0.0,d),l=d-e,y=max(P.y,0.0),h=max(uCam.y+D.y*f,0.0); l*=l/(l+2500.0);
 float T=exp(-(d-f)*b*uHz.z*(thin(h,y,.0052)+.72*thin(h,y,.045))-l*uHz.x*(.4+.6*uHaze)*thin(max(uCam.y+D.y*e,0.0),y,uHz.y)),c=dot(D,uSun);
 vec3 L=skyGas(normalize(vec3(D.x,max(D.y,.03)+.02,D.z)))*(1.0-T),k=1.0-exp(-vec3(.0000058,.0000135,.0000331)*uAer.y*(d-f)); T*=1.0-dot(k,vec3(.30,.59,.11));
 return vec4(L+k*(uSunCol*.0507*(1.0+c*c)+irr(vec3(0,1,0))*.175),T); }
vec3 air(vec3 P,vec3 c,float d){ vec4 a=airy((P-uCam)/d,P,d); return c*a.w+a.rgb; }
`;

export const SSR = /* glsl */`
uniform sampler2D tPrevCol,tPrevDepth;
// marches last frame's image; returns rgb + confidence. blur = width of the reflected cone, so rough surfaces read a softer copy the further away the thing is
vec4 ssr(vec3 P,vec3 R,float maxD,float blur){ float j=ign(gl_FragCoord.xy); float t=.25+.4*j; float st=.5; vec4 o=vec4(0); vec3 pp=P;
  for(int i=0;i<26;i++){ vec3 q=P+R*t; vec4 c=uPrevVP*vec4(q,1.0); if(c.w<=0.0) break; vec3 n=c.xyz/c.w; if(abs(n.x)>1.0||abs(n.y)>1.0) break; vec2 uv=n.xy*.5+.5; float z=textureLod(tPrevDepth,uv,0.0).r*2.0-1.0; float A=uProj[2][2],B=uProj[3][2]; float ds=B/(z+A), dr=c.w; float df=dr-ds;
    if(df>dr*.003){ /* the margin keeps rays that skim a distant surface from hitting that same surface */ if(df<max(st*1.6,.35)){ float lo=t-st,hi=t; for(int k=0;k<4;k++){ float m=(lo+hi)*.5; vec4 e=uPrevVP*vec4(P+R*m,1.0); vec2 w=e.xy/e.w*.5+.5; float zz=textureLod(tPrevDepth,w,0.0).r*2.0-1.0; if(e.w>B/(zz+A)) hi=m; else lo=m; uv=w; } vec2 ed=smoothstep(vec2(0),vec2(.08),uv)*smoothstep(vec2(0),vec2(.08),1.0-uv); return vec4(min(textureLod(tPrevCol,uv,log2(max(1.0,blur*t/dr*uRes.y))).rgb,vec3(40))/uGain /* it is in there already */,ed.x*ed.y*(1.0-smoothstep(maxD*.6,maxD,t))); } }
    st*=1.17; t+=st; if(t>maxD) break; } return o; }
`;
// water mirrors what is up to five kilometres off
export const SSRFAR = SSR.replace('st*=1.17', 'st*=1.36').replace('df<max(st*1.6,.35)', 'df<max(st*1.3,.35)');
export const OUT = /* glsl */`
#ifdef ENVPASS
layout(location=0) out vec4 oCol; void emit(vec4 c,vec3 N,float r,vec2 v,float dyn){ oCol=vec4(min(c.rgb,vec3(60)),1.0); }
#else
layout(location=0) out vec4 oCol; layout(location=1) out vec4 oNor; layout(location=2) out vec4 oVel;
void emit(vec4 c,vec3 N,float r,vec2 v,float dyn){ oCol=vec4(min(max(c.rgb*uGain,vec3(0)),vec3(3000)),c.a); oNor=vec4(N*.5+.5,r); oVel=vec4(v,dyn,1.0); }
#endif
vec2 velOf(vec4 a,vec4 b){ return (a.xy/a.w-b.xy/b.w)*.5; }
`;
