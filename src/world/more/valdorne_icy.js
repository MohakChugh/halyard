// What old ice looks like: a material of its own for the glacier. Hollows with sharp rims that the air has melted into the walls, cracks and strings of bubbles at several depths,
// daylight that turns bluer the more ice it has come through, lanterns that glow inside, snow on what looks up.
// The four numbers of the pen: how thick the ice is between here and the sky (255: 16 m), snow, 255 inside the cave and 0 outside, how dirty (outside) or 255 for clear ice that somebody carved (inside)
import * as THREE from 'three';
import { surface } from '../../render/mats.js';
import { coat, COAT } from './valdorne_kit.js';
export const MAX = 16;
const FS = /* glsl */`in vec3 vP,vN,vL,vM; in vec4 vC; uniform vec4 uGlow[8]; uniform vec3 uGate,uSkyH; uniform vec2 uTurn;
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.0-2.0*f); vec2 e=vec2(0,1); return mix(mix(mix(h3(i).x,h3(i+e.yxx).x,f.x),mix(h3(i+e.xyx).x,h3(i+e.yyx).x,f.x),f.y),mix(mix(h3(i+e.xxy).x,h3(i+e.yxy).x,f.x),mix(h3(i+e.xyy).x,h3(i+e.yyy).x,f.x),f.y),f.z); }
/* round hollows that share sharp rims: which way it goes up, and how near the rim one is (0 to 1) */
vec4 cups(vec3 p){ vec3 i=floor(p),f=p-i,g=vec3(0); float w=0.0; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z),r=o+.12+.76*h3(i+o)-f; float e=exp2(-17.0*dot(r,r)); w+=e; g-=e*r; } return vec4(g/max(w,1e-6),clamp(-log2(max(w,1e-9))/17.0*2.2,0.0,1.0)); }
/* cracks: thin sheets that go straight through the ice, each a different way and only for a while */
float sheet(vec3 q,vec3 d,float f,float w,float k){ float v=dot(q,d)*f+k*7.3,c=floor(v),u=abs(fract(v)-.5)/f; return smoothstep(w,w*.2,u)*step(.42,h3(vec3(c,k,3.0)).x)*smoothstep(.46,.60,n3(q*.42+vec3(c*7.1,k*3.7,c))); }
float cracks(vec3 q,float w){ vec3 k=q+.22*vec3(n3(q*1.3),n3(q*1.3+5.0),n3(q*1.3+11.0)); return sheet(k,vec3(.80,.36,.48),.40,w,1.0)+sheet(k,vec3(-.42,.30,.86),.52,w*.8,2.0)*.8+sheet(k,vec3(.10,.88,-.46),.33,w*.7,3.0)*.6; }
/* air that was caught long ago: small balls on upright strings */
float bubbles(vec3 q){ vec3 p=q*vec3(11.0,17.0,11.0),i=floor(p),r=h3(vec3(i.xz,7.0)); if(r.x<.84) return 0.0; vec3 o=h3(i),f=p-i-vec3(.3+.4*r.y,.5,.3+.4*r.z); return smoothstep(.28,.10,length(f*vec3(1,.55,1))*(1.1+.9*o.x))*step(.40,o.y); }
void main(){ vec3 V=normalize(uCam-vP),N0=normalize(vN),M=normalize(vM); float dist=length(uCam-vP),near=1.0-smoothstep(16.0,60.0,dist),T=vC.r*${MAX.toFixed(1)},in1=vC.b,snow=vC.g,dirt=vC.a*(1.0-in1),carved=step(.5,vC.a)*in1;
 vec3 Vl=vec3(V.x*uTurn.x-V.z*uTurn.y,V.y,V.x*uTurn.y+V.z*uTurn.x); /* the same in the axes of the ice */
 vec3 w=vL+vec3(n3(vL*.7),n3(vL*.7+9.0),n3(vL*.7+17.0))*.8; float rim=.35; vec3 n=M; float ice=1.0-snow;
 if(ice>.02){ vec3 sc=mix(vec3(.62,.95,.62),vec3(.95,1.35,.70),in1); vec4 a=cups(w*sc); rim=a.w; vec3 g=a.xyz*sc*mix(.42,.72,in1)*(1.0-.75*carved);
 #ifndef LEAN
  if(near>0.0){ vec4 b=cups(w*vec3(3.1,3.9,2.5)+5.0); g+=b.xyz*.36*near*(1.0-.5*carved); rim=mix(rim,rim*.70+b.w*.42,near); }
 #endif
  if(in1<.5){ vec3 q=vL*vec3(1.4,.12,1.4); float e=.05,v=n3(q); g+=vec3(n3(q+vec3(e,0,0))-v,0,n3(q+vec3(0,0,e))-v)*7.0*(1.0-in1); } /* water has run down here all summer */
  g-=M*dot(g,M); n=normalize(M-g*ice); }
 vec3 N=vec3(n.x*uTurn.x+n.z*uTurn.y,n.y,-n.x*uTurn.y+n.z*uTurn.x); float nv=max(dot(N,V),0.0);
 /* what lies inside, seen through the surface: sheets of cracks one behind the other, and bubbles */
 vec3 R=refract(-Vl,n,.76); float white=0.0; if(near>0.0&&ice>.02){ white+=cracks(vL+R*.05,.010)*.75;
 #ifndef LEAN
  white+=cracks(vL+R*.45+2.7,.030)*.34; white+=(bubbles(vL+R*.08)*.7+bubbles(vL+R*.30+3.3)*.4)*smoothstep(.46,.66,n3(vL*vec3(.35,.12,.35)+4.0));
 #endif
  white*=near; }
 float lay=vL.y*.8+2.4*n3(vL*vec3(.13,.09,.13))+.5*n3(vL*.7),u1=fract(lay*.42),ash=smoothstep(.09,.0,abs(u1-.5))*smoothstep(.35,.60,n3(vL*.23+9.0)),band=ash*.85+smoothstep(.12,.0,abs(fract(lay*1.6+.3)-.5))*.22; /* a summer and a winter for every line, and ash from a fire long ago */
 float milk=smoothstep(.42,.70,n3(vL*vec3(.17,.22,.17)+31.0))*.75+.08; /* some of it is full of air and white, most is clear and blue */
 /* daylight that came through the ice, blue by its way */
 vec3 day=irr(vec3(0,1,0))/PI+uSunCol*max(uSun.y,0.0)*.10,ab=vec3(.34,.095,.045); vec3 thro=exp(-ab*(T*.80+.5)),blue=vec3(.012,.062,.135)*(1.0-exp(-.25*T)); float edge=smoothstep(.50,.95,rim);
 vec3 glow=day*(thro*(.24+.62*edge)+blue*(.7+1.5*edge)); glow=mix(glow,day*(thro*.30+vec3(.10,.17,.21)*exp(-.05*T))*(.6+.6*edge),milk*.62);
 glow*=.80+.42*n.y; glow*=1.0-.80*band; glow+=day*white*(thro*.50+vec3(.035,.06,.075));
 /* light that comes in through the gate and the hole and dies away in the hall */
 vec3 e0=uGate-vL,e1=uSkyH-vL; float g0=1.0/(1.0+dot(e0,e0)*.0060),g1=1.0/(1.0+dot(e1,e1)*.0075); vec3 hall=day*(vec3(.035,.10,.15)+vec3(.80,.92,1.0)*(g0*max(dot(n,normalize(e0))*.7+.3,0.0)*.55+g1*max(dot(n,normalize(e1))*.7+.3,0.0)*.55));
 /* the lanterns that stand in niches and shine into the walls */
 vec3 lamp=vec3(0); float k=mix(.40,1.25,uNight); for(int i=0;i<8;i++){ vec4 q=uGlow[i]; if(q.w<=0.0) continue; vec3 e=q.xyz-vL; float l=length(e); lamp+=q.w*exp(-vec3(.55,.30,.22)*l)/(1.0+.35*l*l)*(.75+.5*max(dot(e/l,n),0.0))*vec3(1.55,1.12,.80); } lamp*=k*(.55+.8*edge+white*1.2);
 vec3 inside=(glow+lamp)*(1.0-sat(snow*1.4)); 
 if(carved>.5){ /* clear ice somebody has carved: one looks through it, bent, into the hall */ vec3 q=normalize(R+.35*(vec3(n3(vL*4.0),n3(vL*4.0+7.0),n3(vL*4.0+13.0))-.5)); float up=smoothstep(-.35,.85,q.y); vec3 far=mix(vec3(.010,.050,.095),vec3(.16,.40,.56),up*up)+vec3(.75,.88,.95)*(smoothstep(.80,.985,dot(q,normalize(e0)))*g0*3.0+smoothstep(.70,.97,dot(q,normalize(e1)))*g1*2.2); inside=day*far*(.55+.45*thro)+day*white*.30+lamp*.8+day*vec3(.10,.17,.21)*pow(1.0-nv,2.0); }
 /* the outside: weathered, pale, with blue in the hollows and cracks and grey dust; snow with a little glitter */
 Surf s=surf(vP,N,V); vec3 pale=mix(vec3(.13,.40,.60),vec3(.56,.74,.83),smoothstep(.12,.62,rim)); pale=mix(vec3(.05,.24,.44),pale,smoothstep(-.35,.55,N0.y+.45*abs(N0.z)+.35*n3(vL*.33))); pale=mix(pale,vec3(.82,.88,.91),sat(white*.6+milk*.45)); pale=mix(pale,vec3(.17,.155,.14),clamp(dirt*(.2+1.1*n3(vL*2.3))+band*.50,0.0,.88));
 s.alb=mix(pale,vec3(.04,.10,.14)*(.5+rim),in1); float rough=mix(.38,.10+.12*band,in1); float sn=clamp(snow*1.5-.35*n3(vL*1.7),0.0,1.0); sn=smoothstep(.30,.62,sn);
 if(sn>0.0){ vec3 c=vec3(.80,.84,.90); float fine=n3(vL*9.0)*.5+n3(vL*31.0)*.5; s.N=normalize(mix(s.N,normalize(N0+(vec3(n3(vL*5.0),n3(vL*5.0+7.0),n3(vL*5.0+13.0))-.5)*.35),sn)); s.alb=mix(s.alb,c*(.90+.16*fine),sn); rough=mix(rough,.80,sn); s.trans=.5*sn; }
 s.rough=mix(rough,.9,in1); s.spec=.03*(1.0-in1); s.ao=mix(1.0,.16,in1); s.sh=in1>.5?0.0:-1.0; vec4 c=shade(s,N0); float w1=c.a*luma(c.rgb); vec3 add=(inside+hall*s.alb*(sn>.5?1.0:.35))*mix(.10,1.0,in1);
 /* wet walls mirror the bright gate and the hole, the glow around them and the lanterns */
 float fr=.025+.975*pow(1.0-nv,5.0); vec3 Q=reflect(-Vl,n); float gate=smoothstep(.86,.995,dot(Q,normalize(e0)))*g0*2.6+smoothstep(.80,.99,dot(Q,normalize(e1)))*g1*2.0+smoothstep(.2,.9,dot(Q,normalize(e0)))*g0*.25; vec3 mir=day*(mix(vec3(.02,.075,.13),vec3(.09,.26,.38),sat(Q.y*.6+.5))+vec3(.95,1.02,1.08)*gate*3.4); for(int i=0;i<8;i++){ vec4 q=uGlow[i]; if(q.w<=0.0) continue; vec3 e=q.xyz-vL; float l=length(e); mir+=vec3(1.9,1.25,.70)*q.w*smoothstep(.93,.998,dot(Q,e/l))*k*5.0/(1.0+.10*l*l); }
 add+=mir*fr*in1*(1.0-sn)*(1.0-.4*band); c.rgb+=add; w1+=luma(add)*.85; /* light from inside counts as light from all sides, or the shadows of the sun would lie on it */
 #ifndef ENVPASS
 if(sn>.2&&dist<45.0){ vec3 g=floor(vL*140.0); vec3 h=h3(g); float t=pow(max(dot(normalize(h-.5+N*.9),normalize(uSun+V)),0.0),90.0)*step(.80,h.y); c.rgb+=uSunCol*t*1.6*sn*(1.0-smoothstep(15.0,45.0,dist))*max(dot(N0,uSun),0.0)*(1.0-in1); }
 #endif
 emit(vec4(c.rgb,w1/max(luma(c.rgb),1e-5)),s.N,mix(rough,.3,in1*(1.0-sn)),vec2(0),0.0); }`;
// glows: lanterns [x, y, z, strength], gate and hole: where the light comes in from, all in the axes of the spot
export const icy = (glows, gate, hole) => coat(P => surface({ vs: COAT, fs: FS, defines: P.lean ? { LEAN: 1 } : {}, uniforms: { uGlow: { value: Array.from({ length: 8 }, (_, i) => new THREE.Vector4(...(glows[i] ?? [0, 0, 0, 0]))) }, uGate: { value: new THREE.Vector3(...gate) }, uSkyH: { value: new THREE.Vector3(...hole) } } }));
