// What the prop shader (props.js) draws on ships, trains and aircraft, how their parts move, and the glass one looks through.
// The corners come from tools.js: aN.w says which part turns and how, aU is then the point it turns about; everywhere else aU is the place on the surface in metres.
import { DYE } from './art.js'; const f5 = v => v.toFixed(5);
const OURS = `bool OURS(float c){ return min(floor(c/65536.0),min(mod(floor(c/256.0),256.0),mod(c,256.0)))>200.0; } // a white lorry is that firm's, any other colour belongs to somebody else
`;
export const RIGV = /* glsl */`
uniform float uFirm; // which city's firm drives here
${OURS}#ifdef DYN
#ifndef CAR
in vec4 iS; // metres rolled or an angle, steering, undercarriage, one more
#endif
#define TURN iS
#else
#define TURN vec4(0)
#endif
vec3 rot(vec3 p,float a);
void spin(inout vec2 p,inout vec2 n,vec2 c,float a){ float x=cos(a),y=sin(a); mat2 m=mat2(x,y,-y,x); p=c+m*(p-c); n=m*n; }
vec3 rig(int k,vec3 p,vec2 c,vec4 s,inout vec3 n){ vec2 a,b;
 if(k==26||k==27){ /* two kinds of doors at the back of a lorry: 26 two leaves with bars, and a cooler over the cab, 27 one that rolls up. What there is not shrinks to a point */ if((uFirm>2.5)!=OURS(iC.x)==(k==26)) p=vec3(0,1.2,0); return p; }
 float g=1.0-smoothstep(.8,1.05,s.z); /* a leg that is up draws in to its joint, then the doors close over it */
 if(k<3||k==5||k==10){ /* about the axle: wheels on rails, on the ground, a tail rotor, a leg that folds */ float t=k==1?s.x/max(c.x-.15,.05):k==2?s.x/max(c.x,.05):k==5?s.x:min(s.z*1.6,1.5); a=p.yz; b=n.yz; spin(a,b,c,t); p.yz=a; n.yz=b; if(k==5&&s.w>.6) p=vec3(p.x,c); if(k==10) p=vec3(p.x*g,c+(p.yz-c)*g); }
 else if(k==3) p.yz+=c.x*vec2(cos(s.x/.82+c.y),sin(s.x/.82+c.y)); /* rods on the pins of the big wheels */
 else if(k==4) p.z+=c.x*sin(s.x/.82+c.y); /* what slides to and fro at their other end */
 else if(k==6||k==11||k==25){ /* about the length: propellers, a leg that folds inwards, the door of a wheel bay */ a=p.xy; b=n.xy; spin(a,b,c,k==6?s.x:-sign(c.x)*(k==11?min(s.z*1.6,1.5):1.5*smoothstep(.9,1.42,s.z))); p.xy=a; n.xy=b; if(k==11) p.xy=c+(p.xy-c)*g; if(k==6&&s.w>.6) p.xy=c; }
 else if(k==7||k==8){ /* about the upright: a radar, the motor at the stern */ a=p.zx; b=n.zx; spin(a,b,c.yx,k==7?uTime*1.7:s.y); p.zx=a; n.zx=b; }
 else if(k==9){ /* a steering wheel on its slanting column, right of the middle */ vec3 o=vec3(-.5,c),x=vec3(0,.42,-.9075),q=p-o; float t=-s.y*3.2,C=cos(t),S=sin(t); p=o+q*C+cross(x,q)*S+x*dot(x,q)*(1.0-C); n=n*C+cross(x,n)*S+x*dot(x,n)*(1.0-C); }
 else if(k==13||k==14){ /* a turning rotor: a veil when it is fast, blades when it is not */ if((s.w>.6)==(k==14)) p=vec3(0,p.y,0); }
 else if(k==12){ /* a flag: aK.x tells how far from its staff */ float d=aK.x,t=uTime*6.5-d*7.0+iA.x; p.x+=sin(t)*d*.17+sin(t*.53)*d*.12; p.y-=d*d*.10; n=normalize(n+vec3(0,0,cos(t)*.75)); }
 else if(k==15){ /* smoke: clouds that always face the eye, rise, spread and stay behind when the thing moves on. n.xy: which corner, n.z: which cloud, c: how large it begins, how long it lives */ float h=n.z*1.016,a=fract(uTime/c.y+h),t=a*c.y,r=c.x*(1.0+t*1.5+.5*fract(h*7.3)); vec2 q=n.xy;
  p+=vec3(sin(h*47.0)*.16*t,1.5*(1.0-exp(-t*2.4))+.75*t,cos(h*61.0)*.12*t-s.w*(t-(1.0-exp(-t*4.0))*.25)); vec3 E=normalize(rot(uCam-iA.xyz,-iA.w)-p),R=normalize(vec3(E.z,0,-E.x)); n=E; vU=q; vL=vec3(h,t,smoothstep(0.0,.06,a)*pow(1.0-a,1.5)*mix(.35,1.0,min(1.0,abs(s.w)*.2))); p+=(R*q.x+cross(E,R)*q.y)*r; }
 return p; }
`;
// how each surface looks. g: its slope along u and v
export const RIGF = /* glsl */`uniform sampler2D tArt;
#ifdef CAR
#define OWN vW.z /* a number every car has for itself */
#else
#define OWN fract(vI.x*.0137)
#endif
uniform float uFirm;
${OURS}vec3 dye(float k){ return textureLod(tArt,vec2(${f5(DYE.x)}+uFirm*${f5(DYE.step)},k<.5?${f5(DYE.y[0])}:${f5(DYE.y[1])}),0.0).rgb; } // the colours of the firm: its box, the stripe along the foot
float hem(float x){ float f=uFirm,z=abs(fract(x*1.35)-.5)*2.0; return f<.5?.27:f<1.5?.26+.065*sin(x*3.6)+.035*sin(x*8.3+1.0):f<2.5?.24+.12*abs(sin(x*6.07)):f<3.5?.10+max(.40*abs(fract(x*.53)-.5)*2.0,.33*abs(fract(x*.91+.3)-.5)*2.0):.20+.17*z; } // the upper edge of that stripe: straight, waves, the rim of a biscuit, mountains, points
float grime(vec3 l,float id){ float t=step(l.z,-3.7); vec2 q=mix(l.zy,l.xy+9.0,t); float a=texture(tNoise,q*vec2(.31,.27)+id*7.0).g,b=texture(tNoise,q*vec2(2.3,.11)+id*3.0).r,c=texture(tNoise,q*1.7+id).b,h=smoothstep(mix(1.9,3.2,t),.95,l.y); return sat(mix(.05+.50*h*h,.10+.85*h,t)*(.40+.9*a)*(.50+.55*b+.40*c)*(.70+.6*id)); } // road dirt on the box of a lorry: from the foot up, most of it on the doors at the back, where the wind draws it in; rain has run through it
float seam(float d,float w,float px){ return clamp((w+px*.5-abs(d))/max(px,1e-5),0.0,1.0)*min(1.0,2.0*w/max(px,1e-5)); } // a line 2w wide, thinner than a pixel: fainter
void knob(vec2 d,float r,float w,inout vec2 g,inout Surf s){ float l=length(d),k=smoothstep(r+w*.6,r-w*.6,l)*smoothstep(r*1.4,r*.5,w); g-=d/r*1.1*k; s.alb*=1.0-.40*smoothstep(r*.45,.0,abs(l-r*1.08))*smoothstep(r*1.4,r*.5,w); } // the round head of a rivet, dirt round its foot
float scab(vec2 p,float b){ return b+texture(tNoise,vec2(p.x*.31,p.y*.47+.3)).g*.30+texture(tNoise,vec2(p.x*1.31+p.y*.37,p.y*1.17-p.x*.29)).b*.24; } // how thin the paint of a ship is at a place
void gear(int m,vec3 tint,float v,float lit,vec4 nz,vec4 nf,inout vec3 N,inout Surf s,inout float clear,inout bool gone){ float id=OWN;
 vec3 px=dFdx(vP),py=dFdy(vP); vec2 dx=dFdx(vU),dy=dFdy(vU); vec3 a=cross(py,N),b=cross(N,px),T=a*dx.x+b*dy.x,B=a*dx.y+b*dy.y; float q=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); T*=q; B*=q;
 float w=max(length(vec2(dx.x,dy.x)),length(vec2(dx.y,dy.y))),y=vL.y; vec2 u=vU,g=vec2(0);
 if(m==52){ /* bare metal, wiped now and then. vK.z .4: painted iron out in the weather, .9: it hangs under a train, in the brown dust of the brakes */ s.alb*=.86+.20*nz.r; s.rough=clamp(vC.w*(.70+.75*nz.g),.04,1.0);
  if(vK.z>.1){ vec2 q=abs(N.y)>.7?vL.xz:vec2(vL.x+vL.z*.97,vL.y); vec4 D=texture(tNoise,q*vec2(.9,1.1)+.3),E=texture(tNoise,q*3.7+.1),F=texture(tNoise,q*vec2(2.9,.4)); float du=smoothstep(.55,.85,vK.z),e=.01+.05*smoothstep(.01,.08,w),f=D.r*.42+E.g*.40+nf.b*.18-.05*du,R=smoothstep(.70-e,.70+e,f),O=smoothstep(.65,.70,f)*(1.0-R),k=du*sat(.34+.5*max(N.y,0.0)+.7*(D.b-.5)+.5*(F.g-.5));
   s.alb=mix(s.alb,vec3(.088,.062,.043)*(.7+.6*E.r),k); s.alb=mix(s.alb,vec3(.13,.052,.020),O*.45); s.alb=mix(s.alb,vec3(.062,.025,.012)*(.5+nf.g),R*.92); s.metal*=1.0-max(R,k); s.rough=mix(mix(s.rough,.92,k),.9,R); } }
 else if(m==56){ /* a ship's side. vK.z: 0 smooth, .5 riveted, 1 welded. vK.x: how old */
  float st=vK.z,old=vK.x*(.3+.7*smoothstep(.05,.75,abs(vL.x))),lie=step(.7,abs(N.y)); s.metal=0.0; float sd=step(vL.x,0.0)*.37; vec2 Q=vec2(u.x+id*31.0+sd*11.0,mix(y,u.y,lie)); vec4 A=texture(tNoise,Q*vec2(.043,.11)); float k=0.0,dn=9.0;
  if(st<.25){ s.alb*=.93+.10*nz.r; s.rough=mix(vC.w*.7,vC.w*1.5,nz.g); clear=.7; }
  else { bool weld=st>.75; vec2 P=weld?vec2(5.6,2.1):vec2(3.2,1.02),c=u/P; float r=floor(c.y); c.x+=.5*mod(r,2.0)+.13*r; vec2 id=floor(c),f=fract(c),e=min(f,1.0-f)*P,o=sign(.5-f); s.alb*=.90+.18*hash12(id+7.0); s.rough=vC.w+.16*(nz.g-.4); dn=(1.0-f.y)*P.y;
   float near=smoothstep(.12,.03,w); g.x-=sin(9.817*u.x)*(.2+1.5*A.g)*(weld?.030:.016)*near; g.y-=sin(7.4*u.y)*(.2+1.2*A.b)*(weld?.020:.008)*near; /* hollow between the frames */
   if(weld){ k=max(seam(e.x,.010,w),seam(e.y,.010,w)); g-=o*e/.010*.55*vec2(step(e.x,.010),step(e.y,.010))*smoothstep(.012,.004,w); s.alb*=1.0-.20*k; }
   else { k=max(seam(e.x,.0022,w),seam(e.y,.0022,w)); s.alb*=1.0-.6*k; if(w<.02){ vec2 h=(fract(u/.078)-.5)*.078; if(e.y<.075) knob(vec2(h.x,abs(e.y-.038)-.0),.0115,w,g,s); if(e.x<.075) knob(vec2(e.x-.038,h.y),.0115,w,g,s); } }
   k=smoothstep(.06,.0,min(e.x,e.y)); }
  /* where the paint has come off: patches with broken edges, most of them at the seams. Rust runs down from there, narrow, paler the further it has come */
  float bare=A.r*.40+old*.20,f=scab(Q,bare)+texture(tNoise,vec2(Q.x*5.3+Q.y*1.9,Q.y*4.7-Q.x*1.3)).r*.14+k*.09,e=.0075+.05*smoothstep(.015,.15,w),yes=st<.25?smoothstep(.36,.40,vK.x):1.0,R=smoothstep(.8575-e,.8575+e,f)*yes,O=smoothstep(.81,.85,f)*(1.0-R)*yes,run=0.0; vec4 G=texture(tNoise,Q*vec2(2.3,.13));
  if(w<.06&&lie<.5){ float L=.08+1.8*G.a*G.a; run=smoothstep(.38,.72,G.g*.5+texture(tNoise,Q*vec2(7.1,.21)).b*.5)*max(max(smoothstep(.75,.86,scab(Q+vec2(0,.16),bare)+.07),.75*smoothstep(.77,.88,scab(Q+vec2(0,.50),bare)+.07)),smoothstep(L,0.0,dn)*smoothstep(.50,.74,A.b*.5+G.b*.5))*sat(old*1.4)*yes*smoothstep(.06,.03,w); }
  s.alb*=.94+.12*G.r; s.alb=mix(s.alb,s.alb*vec3(.45,.26,.16)+vec3(.024,.0075,.002),run); s.alb=mix(s.alb,vec3(.12,.048,.018),O*.55); s.alb=mix(s.alb,vec3(.060,.023,.011)*(.5+1.2*nf.g),R*.95); s.rough=mix(s.rough,.9,max(R,run*.4)); clear*=1.0-R;
  float salt=smoothstep(.75,.25,y)*smoothstep(.02,.30,y)*G.b; s.alb=mix(s.alb,vec3(.42,.41,.38),salt*.14); float weed=smoothstep(.24+.30*(A.b-.5),-.02,y); s.alb=mix(s.alb,vec3(.030,.040,.018)*(.5+nf.r),weed*(.45+.35*old)); float wet=smoothstep(.20,.02,y+.10*(nz.b-.5)); s.alb*=1.0-.30*wet; s.rough=mix(s.rough,.12,wet); clear=max(clear,wet*.6); }
 else if(m==57){ /* a laid deck: narrow planks, black caulking, butts with two plugs. u across, v along */
  float P=.056,x=u.x/P,id=floor(x),f=(fract(x)-.5)*P,h=hash11(id*1.37+3.0),t=u.y/1.9+h*7.0,j=(fract(t)-.5)*1.9,n=hash12(vec2(id,floor(t))),k=max(seam(P*.5-abs(f),.0021,w),seam(.95-abs(j),.0014,w));
  vec4 G=texture(tNoise,vec2(u.x*4.3+id*.37,u.y*.42+n*5.0)),W=texture(tNoise,u*.17+.3); s.alb*=(.80+.36*n)*(.72+.56*G.r); s.alb=mix(s.alb,vec3(luma(s.alb))*vec3(1.05,1.02,.96),.18+.6*smoothstep(.40,.75,W.g)); s.alb=mix(s.alb,vec3(.010),k); s.rough=mix(vC.w+.2*(G.g-.4),.75,k); g.x-=sign(f)*seam(P*.5-abs(f)-.003,.0016,w)*.5;
  if(w<.01){ vec2 d=vec2(abs(f)-.013,abs(abs(j)-.92)); float l=length(d); s.alb*=1.0-.5*seam(l-.0048,.0007,w)-.12*step(l,.0048); } }
 else if(m==58){ /* cloth. vK.z: 0 canvas, .5 a sail, 1 a mat woven of split cane */
  if(vK.z>.75){ float P=.034; vec2 c=u/P,i=floor(c),f=fract(c)-.5; bool o=mod(i.x+i.y,2.0)<.5; float x=o?f.x:f.y,l=o?f.y:f.x,h=hash12(o?vec2(i.x,floor(c.y*.25)):vec2(floor(c.x*.25),i.y)),fd=smoothstep(.030,.008,w); s.alb*=(.66+.62*h)*(.80+.35*nf.r)*mix(.80,1.0-.55*smoothstep(.34,.5,abs(x))-.25*l*l*4.0*.5,fd); vec2 z=vec2(x*1.1,l*.8)*fd; g-=(o?z:z.yx); s.rough=.62; }
  else { float fd=smoothstep(.0045,.0012,w); vec2 c=u/.0032,i=floor(c),f=fract(c)-.5; bool o=mod(i.x+i.y,2.0)<.5; g-=(o?vec2(f.x*1.1,0):vec2(0,f.y*1.1))*fd; bool sail=vK.z>.25; vec4 A=texture(tNoise,u*.21+id),C=texture(tNoise,u*.83); g+=((A.rg-.5)*.30+(C.gb-.5)*.16)*(sail?.22:1.0); s.alb*=sail?.965+.05*(A.b-.5):.84+.22*A.b+.10*(C.r-.5); s.rough=.85; s.trans=sail?.62:.18; if(dot(N,uSun)<0.0) s.sh=sunShadow(s.P+uSun*.30,uSun); /* thin: it does not stand in its own shadow */
   if(vK.z>.25){ float e=(fract(u.y/.92)-.5)*.92,k=max(seam(.46-abs(e)-.018,.0012,w),seam(.46-abs(e),.0012,w)); s.alb*=1.0-.30*k; s.alb*=1.0-.10*smoothstep(.020,.016,.46-abs(e)); } } }
 else if(m==59){ /* rope of three strands. u once round, v along; vK.z: metres to one full twist, halved */
  float h=max(vK.z*.5,.02),t=fract(u.x*3.0+u.y/h*3.0)-.5,fd=smoothstep(.10,.02,w/h); s.alb*=mix(.72,.30+.90*smoothstep(.5,.18,abs(t)),fd)*(.70+.6*texture(tNoise,vec2(u.x*2.0+u.y*9.0,u.y*3.0)).r); g.x-=t*2.6*fd; g.y-=t*1.5*fd; s.rough=.92; }
 else if(m==45){ /* rubber. vK.z>.5: a tyre, u metres round it, v once round its body */
  s.alb*=.75+.5*nz.r;
#ifdef CAR
  if(vK.z>.5){ /* blocks and grooves where it rolls, rings and raised letters on its side; vU: where the axle is, how high it lies */ vec2 c=vL.yz-vU.yx; float R=max(vU.y,.1),r=length(c)/R,a=atan(c.x,c.y),l=length(px)+length(py),nr=smoothstep(.011,.003,l),tr=smoothstep(.972,.985,r),f=abs(fract(vL.x/.046)-.5)*.046,b=abs(fract(a*R/.036+abs(fract(vL.x/.092)-.5)*1.7)-.5)*.036,k=max(smoothstep(.0048+l*.5,.0030-l*.5,.023-f),.8*smoothstep(.0030+l*.5,.0014-l*.5,.018-b))*tr*nr; s.alb*=1.0-.72*k;
   float sd=(1.0-tr)*nr,m2=step(.35,hash11(floor(a*R/.0085)))*step(abs(r-.875),.020)*step(.62,abs(sin(a*1.5+.6))); s.alb*=1.0+sd*(.55*m2+.40*seam(r-.945,.004,l/R)-.45*seam(r-.815,.004,l/R)+.25*seam(r-.775,.003,l/R)); }
#else
  if(vK.z>.5){ float t=(fract(u.y+.5)-.5)*2.0,tr=smoothstep(.30,.26,abs(t)),x=u.x/.050+abs(t)*2.4*sign(t),f=fract(x)-.5,k=max(smoothstep(.36,.42,abs(f)),smoothstep(.028,.020,abs(abs(t)-.10)))*tr*smoothstep(.03,.006,w); s.alb*=1.0-.75*k; g.x-=sign(f)*smoothstep(.34,.40,abs(f))*(1.0-smoothstep(.42,.46,abs(f)))*tr*.8*smoothstep(.02,.006,w); s.alb*=1.0+.35*(1.0-tr)*seam(abs(t)-.55,.012,w*.5); }
#endif
  s.alb=mix(s.alb,vec3(.075,.066,.055),smoothstep(.45,.8,nz.g+.2*nf.r)*(vK.z>.5?.28:.40)); s.rough=vC.w+.12*(nf.g-.5); }
 else if(m==46){ /* a window with a room behind it nobody enters. u and v in metres */ s.alb=vec3(.010,.012,.014); s.rough=.05; s.metal=0.0; clear=1.0; float h=hash11(floor(vL.z*.55)+id*7.0+floor(vL.y*.4)*3.1),k=texture(tNoise,vec2(vL.x+vL.z,vL.y)*.36+h).r; s.emi=mix(vec3(1.0,.70,.36),vec3(1.0,.88,.66),h)*(.35+.9*k)*vK.z*lit*step(.02,v)*(.55+.45*step(.22,h)); }
 else if(m==47){ /* the skin of an aircraft: sheets with butted edges, two rows of flush rivets, dirt drawn out along the wind. u along, v round */
  vec2 P=vec2(1.46,.64); float r=floor(u.y/P.y),x=u.x/P.x+.37*r,id=floor(x),h=hash12(vec2(id,r)+3.0); vec2 f=vec2(fract(x),fract(u.y/P.y)),e=min(f,1.0-f)*P; s.alb*=.955+.07*h; s.rough=clamp(vC.w+.10*(h-.5)+.14*(nz.g-.5),.06,1.0); float k=max(seam(e.x,.0013,w),seam(e.y,.0013,w)); s.alb*=1.0-.55*k;
  if(w<.008){ vec2 c=(fract(u/.027)-.5)*.027; float l=min(length(vec2(c.y,abs(e.x-.016))),length(vec2(c.x,abs(e.y-.016)))); s.alb*=1.0-.28*smoothstep(.0034+w*.6,.0034-w*.6,l)*smoothstep(.008,.003,w)*step(min(e.x,e.y),.03); }
  g+=(vec2(sin(6.283*f.x),sin(6.283*f.y))*(.006+.010*h)+(nz.rg-.5)*.012); float d=texture(tNoise,vec2(u.x*.10+id,u.y*2.3)).r*.6+texture(tNoise,vec2(u.x*.31,u.y*7.0)).g*.4; s.alb*=1.0-.09*smoothstep(.46,.78,d)*(1.0-vK.x); clear=.75*(1.0-vK.x); s.rough+=.05*smoothstep(.46,.78,d); }
 else if(m==48){ /* upholstery: stitched pleats along v, 8 cm wide. vK.x: how much of the cabin's light falls on it */
  float P=.080,x=abs(dx.x)+abs(dy.x),f=fract(u.x/P)-.5,fd=smoothstep(.05,.015,x),k=smoothstep(.5,.36,abs(f)); vec4 L=texture(tNoise,vL.xz*6.0+vL.y*vec2(5.1,6.3)); g.x-=-sin(3.1416*f)*-.62*fd; g+=(L.rg-.5)*.16*smoothstep(.02,.003,w); s.alb*=mix(.84,mix(.45,1.0,k),fd)*(.88+.22*nz.r)*(.93+.14*L.b); s.rough=vC.w+.18*(L.b-.5); s.metal=0.0;
  if(w<.006) s.alb=mix(s.alb,s.alb*1.7+.03,seam(abs(f)*P-.0335,.0009,w)*step(.35,fract(u.y/.0075))); s.emi=s.alb*vec3(1.0,.86,.66)*vK.x*lit*step(.02,v)*(.62+.38*N.y); }
 else if(m==49){ /* the lining of a cabin, lit from its own lamps */ float e=min(abs(fract(u.x/1.22)-.5)*1.22,abs(fract(u.y/1.22+.5)-.5)*1.22); s.alb*=(.90+.16*nz.r)*(1.0-.30*seam(e,.0018,w))*(1.0-.14*smoothstep(.5,.85,texture(tNoise,vec2(u.x*1.3,y*.09)).b)); s.emi=s.alb*vec3(1.0,.86,.66)*vK.z*lit*step(.02,v)*1.5; if(N.y<-.5) s.emi+=s.alb*(irr(vec3(1,0,0))+irr(vec3(-1,0,0)))*.10; /* a ceiling gets its daylight through the windows */ }
 else if(m==53){ /* things in a lit cabin */ s.alb*=.90+.16*nz.r; s.emi=s.alb*vec3(1.0,.86,.66)*vK.z*lit*step(.02,v)*(.62+.38*N.y)*1.2; }
 else if(m==54){ /* lamps at the ends of a train. The last digit of v tells what shines there: front + 3 * rear, 1 white, 2 red */ float c=mod(floor(v*1000.0+.5),10.0),e=vL.z>0.0?mod(c,3.0):floor(c/3.0),on=step(abs(e-1.0-step(.5,vK.x)),.5); s.emi=s.alb*s.alb*on*mix(2.2,7.0,lit); s.alb*=vK.x>.5?.35:.75; s.rough=.08; s.metal=0.0; clear=1.0; }
 else if(m==55){ /* painted scales that lie over each other, tips along v. vK.x: a quarter of their width */
  float P=max(vK.x*.25,.01); vec2 c=u/P,e=vec2(0); float r=floor(c.y*2.0),l=1.0; for(int i=0;i<2;i++){ float R=r+float(i); e=vec2(fract(c.x+.5*mod(R,2.0))-.5,c.y-R*.5); l=length(e); if(l<.5) break; }
  float q=w/P,fd=smoothstep(.45,.12,q),k=seam(.455-l,.040,q); s.metal=0.0; s.alb*=mix(.78,.50+.75*smoothstep(-.35,.5,e.y),fd); s.alb=mix(s.alb,vec3(.68,.40,.07),k*.9); s.rough=mix(vC.w,.28,k); g+=e*vec2(.5,.9)*fd; clear=.6; }
 else if(m==50){ /* pressed ribs, 5 cm apart along v */ float P=.052,x=u.y/P,fd=1.0-smoothstep(.22,.55,w/P); g.y-=sin(6.2832*x)*.62*fd; s.alb*=(.90+.14*nz.r)*mix(.92,.78+.22*smoothstep(-.9,-.2,cos(6.2832*x)),fd); s.rough=mix(vC.w*(.8+.6*nz.g),.52,.75*(1.0-fd)); }
 else if(m==51){ /* pictures and letters from the sheet (art.js). vK.y 1: the firm's, .5: written into the dust with a finger, on one box in four */ bool ours=vK.y>.9,fin=vK.y>.4&&!ours; vec4 t=texture(tArt,ours?u+vec2(uFirm*${f5(DYE.step)},0):u,uMip.x); gone=gone||t.a<mix(.5,ign(gl_FragCoord.xy+5.0),smoothstep(.0,.004,w))||ours&&!OURS(vI.x)||fin&&fract(id*7.0)>.25; vec3 c=t.rgb/max(t.a,.05); s.alb=c*vC.rgb; s.emi=c*vK.z*mix(.06,1.25,lit)*step(.02,v); s.metal=0.0; if(vC.w<.2) clear=.8;
  if(ours){ float d=grime(vL,id)*.85; s.alb=mix(s.alb,vec3(.105,.094,.080),d); clear=1.0-d*.9; s.rough=mix(.40,.75,d); } if(fin){ s.alb=OURS(vI.x)?dye(0.0):tint; s.alb*=.9; } }
 else if(m==63){ /* the paint of a car: colour with fine flakes under clear varnish, dust along the sills. vK.z>.5: where two sheets meet, u runs across and is 0 in the gap */
  bool box=vK.z>.1&&vK.z<.5; if(box){ /* the box of a lorry. vK.z .15: the colour of the firm, .3: its own, .45: the stripe, two pale lines on those that belong to nobody */ bool ours=OURS(vI.x); if(vK.z>.4){ gone=gone||(ours?u.y>hem(u.x)&&!(uFirm<.5&&abs(u.y-.345)<.022):abs(u.y-.24)>.055&&abs(u.y-.34)>.014); if(!ours) s.alb=mix(tint,vec3(.62,.60,.54),.8); } if(ours&&abs(vK.z-.3)>.1) s.alb=dye(step(.4,vK.z)); }
  s.metal=.55*vK.x; s.rough=mix(.42,.34,vK.x); clear=1.0; vec2 q=vec2(vL.z+vL.x*.7,y); float n=texture(tNoise,q*1.3+id).g,h=texture(tNoise,vec2(vL.z-vL.x,y+vL.x*.5)*.37+id*3.0).b,l=length(px)+length(py),fl=smoothstep(.004,.001,l)*vK.x; if(fl>0.0) s.alb*=1.0+(texture(tNoise,(vL.zy+vL.xx*vec2(.61,.83))*31.0).r-.5)*.55*fl;
  float d=sat(smoothstep(.64,.12,y)*(.06+.42*n)*(.45+id)+.07*h*(.4+id)); s.alb=mix(s.alb,vec3(.105,.094,.080),d*.65); clear*=1.0-d*.85; s.rough=mix(s.rough,.7,d); s.metal*=1.0-d*.6; if(box){ d=grime(vL,id); s.alb=mix(s.alb,vec3(.105,.094,.080)*(.75+.5*h),d*.9); clear*=1.0-d*.9; s.rough=mix(s.rough,.75,d); }
  if(vK.z>.5){ float x=abs(u.x),wu=length(vec2(dx.x,dy.x)),k=seam(x,.0023,wu); g.x+=sign(u.x)*smoothstep(.0078,.0026,x)*.75*smoothstep(.014,.003,wu); s.alb=mix(s.alb,vec3(.0025),k); s.metal*=1.0-k; clear*=1.0-k; s.ao*=1.0-.8*k; } }
 else if(m==39){ /* the lamps of a car. vK.x: 0 day light, .25 the beam, .5 tail, .75 brake, 1 amber; v: .3 on the move, .9 braking, 0 left standing. vK.z>.5: u and v run over it from 0 to 1, and what is inside is drawn (vK.y: how many lenses) */
  float q=floor(vK.x*4.0+.5),on=step(.02,v),brk=smoothstep(.5,.8,v),wv=max(length(vec2(dx.y,dy.y)),1e-4),wx=max(length(vec2(dx.x,dy.x)),1e-4); vec3 e=vec3(0),red=vec3(1.0,.020,.010),wh=vec3(1.0,.97,.92); s.metal=0.0; s.rough=.10; clear=.9;
  if(vK.z<.5){ float f=max(dot(N,s.V),0.0); if(q<.5){ s.alb=vec3(.56); e=vec3(1.0,.985,.95)*on*mix(2.4,7.0,lit); } else if(q<1.5){ s.alb=vec3(.050,.055,.065)+.30*(1.0-f)*(1.0-f); s.rough=.05; e=wh*on*lit*(3.0+25.0*f*f*f); } else if(q<2.5){ s.alb=vec3(.28,.010,.007); e=red*on*(mix(1.2,4.2,lit)+brk*mix(7.0,4.0,lit)); } else if(q<3.5){ s.alb=vec3(.22,.008,.006); e=red*on*brk*mix(15.0,10.0,lit); } else s.alb=vec3(.55,.19,.012); }
  else if(q<1.5){ /* a dark case, lenses in rings, a line of light below, amber at the side */ float n=max(floor(vK.y*12.75+.5),1.0),A=wv/wx,i=clamp(floor(u.x*(n+1.0)-.3),0.0,n-1.0),c=(i+.8)/(n+1.0),l=length(vec2((u.x-c)/max(wx,1e-4)*wv,u.y-.57)),R=min(.34,.40*A/(n+1.0)),k=sat(.5-(abs(l-R*1.12)-R*.12)/wv),b=sat(.5-(l-R)/wv),r=sat(.5-(abs(u.y-.15)-.035)/wv)*step(.05,u.x)*step(u.x,.95),am=sat(.5-(abs(u.y-.33)-.05)/wv)*step(.80,u.x)*step(u.x,.94);
   s.alb=vec3(.020); s.rough=.28; s.alb=mix(s.alb,vec3(.60),k); s.metal=.95*k; s.alb=mix(s.alb,vec3(.055,.06,.07),b); s.metal*=1.0-b; s.alb=mix(s.alb,vec3(.5,.17,.012),am); s.alb=mix(s.alb,vec3(.58),r); e=wh*on*lit*26.0*smoothstep(R,0.0,l)*b+vec3(1.0,.985,.95)*r*on*mix(2.6,7.0,lit); }
  else if(q<2.5){ /* red glass: a line of light all round, a field of small lamps for the brake, amber beside it */ float A=wv/wx,x=min(u.x,1.0-u.x)*A,z=min(u.y,1.0-u.y),l=min(x,z),k=sat(.5-(abs(l-.13)-.035)/wv),r=step(.30,u.y)*step(u.y,.70),c=r*step(.34,u.x)*step(u.x,.90),f=mix(smoothstep(.46,.34,abs(fract(u.x*26.0)-.5)),.75,smoothstep(.01,.03,wx)),am=r*step(.10,u.x)*step(u.x,.29); s.alb=mix(vec3(.13,.005,.004),vec3(.30,.011,.008),max(k,c*f)); s.alb=mix(s.alb,vec3(.42,.14,.010),am); e=red*on*(k*(mix(1.2,4.2,lit)+brk*3.0)+c*f*brk*mix(15.0,10.0,lit)+.05*lit); }
  else { float f=mix(smoothstep(.47,.36,abs(fract(u.x*26.0)-.5))*smoothstep(.0,.10,min(u.y,1.0-u.y)),.8,smoothstep(.01,.03,wx)); s.alb=(q<3.5?vec3(.26,.010,.007):vec3(.55,.19,.012))*(.45+.65*f); if(q<3.5) e=red*f*on*(brk*mix(15.0,10.0,lit)+.10*lit); }
  s.emi=e; }
 float r=.8*uWet*uWet*max(N.y,0.0)*(1.0-vK.x); if(m!=49&&m!=48){ s.alb*=mix(1.0,.62,r*s.rough); s.rough=mix(s.rough,.14,r); } /* rain lies on what is level */
 N=normalize(N-T*g.x-B*g.y); s.N=N; }
`;
// Glass to look through. Drawn into the effects after everything solid, so what is behind it is already there: it adds what the pane mirrors and takes away what it holds back. vK.z: how dark it is
export const PANE = /* glsl */`in vec3 vP,vN,vL; in vec2 vU; flat in vec4 vC,vK; flat in vec3 vI; flat in float vF; uniform sampler2D tFx,tNoise; out vec4 o;
void main(){ float z=texture(tFx,gl_FragCoord.xy*uRes.zw).r*2.0-1.0,d=uProj[3][2]/(z+uProj[2][2]),me=1.0/gl_FragCoord.w; if(d<me-.004-me*.0004||vF<.5) discard;
 if(vK.x>.5&&vK.y>.5){ /* smoke and steam: lit from above, soft where it touches something. vL: which cloud, its age, how thick it still is */ float r=length(vU); if(r>1.0) discard; vec2 q=vU*.5; float n=texture(tNoise,q*.42+vL.x*7.3).r*.6+texture(tNoise,q*1.1+vL.x*3.1-vec2(0,vL.y*.06)).g*.4,a=smoothstep(1.0,.25,r+(n-.5)*1.3)*vL.z*vC.a*sat((d-me)/.8)*smoothstep(.5,3.0,me); vec3 c=vC.rgb*vC.rgb*(irr(vec3(0,1,0))*(.8+.25*vU.y)+uSunCol*.24*sunShadow(vP,vec3(0,1,0))*(.7+.5*vU.y+.8*(n-.5))); o=vec4(c*a,a); return; }
 if(vK.x>.5){ /* blades that turn too fast to be seen: four soft sweeps that wander slowly round as they do on film, thicker towards the hub, a light rim where the tips are painted; the sun glides over them. vU.y: 0 at the hub, 1 at the tip, vK.z: under .3 the rotor at the tail */ float r=vU.y,w=fwidth(r),q=.5+.5*sin((vU.x*6.2832-vI.z)*4.0+uTime*13.0),a=min(.6,(.07+.36*q*q*(3.0-2.0*q))/(.45+.9*r)),t=smoothstep(.935,.955,r); a*=1.0-.4*t; a*=smoothstep(1.0,1.0-max(w,.012),r)*smoothstep(.0,.05,r); vec3 X=normalize(vN),H=normalize(uSun+normalize(cameraPosition-vP)),S=uSunCol*sunShadow(vP,vec3(0,1,0)),c=mix(vC.rgb*vC.rgb,vK.z<.3?vec3(.45,.16,.12):vec3(.55,.40,.05),t)*(irr(vec3(0,1,0))+S*.25)+S*.05*pow(abs(dot(X,H)),14.0); o=vec4(c*a,a); return; }
 vec3 V=normalize(cameraPosition-vP),N=normalize(vN); if(!gl_FrontFacing) N=-N;
 float rub=0.0; if(vK.x>.2){ /* a pane with round corners in black rubber. vU: how far it is to its two nearest edges */ vec2 q=.095-min(vU,.095); float e=.095-length(q),w=fwidth(e); rub=1.0-smoothstep(.013-w,.013+w,e); if(e<.0135-w*2.0){ o=vec4(irr(N)*vec3(.011)*(1.0+smoothstep(.007,.0,abs(e-.005))*1.6),1.0); return; } }
 float nv=max(dot(N,V),0.0),F=.043+.957*pow(1.0-nv,5.0),R=2.0*F/(1.0+F),vis; vec3 b; giAt(vP,N,vis,b); vec3 c=envSample(reflect(-V,N),mix(.02,.26,uLit))*R*sat(vis*1.6+.12);
 float n=max(dot(N,normalize(uSun+V)),0.0); c+=uSunCol*sunShadow(vP,N)*F*.16*D_GGX(n,.012);
 vec4 A=texture(tNoise,vL.xy*.9+vL.z*vec2(.7,.4)),C=texture(tNoise,vec2((vL.x+vL.z)*2.6,vL.y*.35)); float dust=.014+.048*smoothstep(.48,.82,A.r*.6+C.g*.4),k=1.0-vK.z; c+=vC.rgb*vC.rgb*irr(N)*(dust*.55+vK.z*.05);
 o=mix(vec4(c,1.0-(1.0-R)*k*(1.0-dust)),vec4(irr(N)*.011,1.0),rub); }`;
