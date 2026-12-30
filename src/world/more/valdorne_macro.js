// What everyday things look like when they are forty times too large: a material of its own for the Giant's Breakfast. One sees every thread of the cloth, the pores of the bread, the twist of the wool.
// The four numbers of its pen: a colour, and which stuff it is (eight times its number, plus which kind of it). Its corners carry metres across and along; what has a grain has it along the second one
import * as THREE from 'three';
import { surface } from '../../render/mats.js';
import { coat } from './valdorne_kit.js';

const ID = { glaze: 0, linen: 1, wood: 2, crust: 3, crumb: 4, pancake: 5, wax: 6, wool: 7, paper: 8, sugar: 9, amber: 10, cocoa: 11, petal: 12, metal: 13, felt: 14, shell: 15 };
// a pen for each: pen(builder, colour, kind)
const pen = n => (b, hex, k = 0) => { b.k = [0, 0, 0, 0]; b.c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255, n * 8 + k]; return b; };
export const glaze = pen(ID.glaze), linen = pen(ID.linen), wood = pen(ID.wood), crust = pen(ID.crust), crumb = pen(ID.crumb), pancake = pen(ID.pancake), wax = pen(ID.wax), wool = pen(ID.wool),
  paper = pen(ID.paper), sugar = pen(ID.sugar), amber = pen(ID.amber), cocoa = pen(ID.cocoa), petal = pen(ID.petal), metal = pen(ID.metal), felt = pen(ID.felt), shell = pen(ID.shell);

const VS = /* glsl */`in vec3 position; in vec4 aN,aC; in vec2 aU; uniform vec3 uAt; uniform vec2 uTurn; out vec3 vP,vN,vL; out vec4 vC; out vec2 vU;
vec3 turn(vec3 v){ return vec3(v.x*uTurn.x+v.z*uTurn.y,v.y,-v.x*uTurn.y+v.z*uTurn.x); }
vec3 place(){ vC=aC; vU=aU; vL=position; vN=turn(aN.xyz); vP=turn(position)+uAt; return vP; }`;

// what is stitched on the hem in red wool: a fir, a heart, a stag. Every row is a number, one bit for each of its 32 stitches
const HEM = [
  '...#..............#..#.#.......',
  '..###.............##.#.#.......',
  '...#...............#####.......',
  '..###.....##.##.....##.........',
  '.#####...#######..#####......#.',
  '..###....#######..######....##.',
  '.#####....#####......#########.',
  '#######....###.......#########.',
  '..###.......#........#########.',
  '...#.................#.#..#..#.',
  '..###................#.#..#..#.'
].reverse().map(r => [...r].reduce((s, c, i) => s + (c === '#' ? 2 ** i : 0), 0));

const FS = /* glsl */`in vec3 vP,vN,vL; in vec4 vC; in vec2 vU; uniform sampler2D tNoise; uniform vec4 uFoot[14],uStain[4]; uniform float uFire; uniform vec3 uFlame;
const int HEM[${HEM.length}]=int[${HEM.length}](${HEM.join(',')});
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.0-2.0*f); vec2 e=vec2(0,1);
 return mix(mix(mix(h3(i).x,h3(i+e.yxx).x,f.x),mix(h3(i+e.xyx).x,h3(i+e.yyx).x,f.x),f.y),mix(mix(h3(i+e.xxy).x,h3(i+e.yxy).x,f.x),mix(h3(i+e.xyy).x,h3(i+e.yyy).x,f.x),f.y),f.z); }
/* round hollows that share rims: how near the rim one is, 0 in the middle of a hollow */
float pores(vec3 p,float k){ vec3 i=floor(p),f=p-i; float w=0.0; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z),h=h3(i+o),r=o+.12+.76*h-f; w+=exp2(-k*(.6+.8*h.y)*dot(r,r)); } return clamp(-log2(max(w,1e-6))/3.2+.42,0.0,1.0); }
/* the nearest of many grains: a number of its own, and how far off it is */
vec4 grains(vec3 p){ vec3 i=floor(p),f=p-i,b=vec3(0); float d=9.0; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z),h=h3(i+o),r=o+.15+.7*h-f; float e=dot(r,r); if(e<d){ d=e; b=h; } } return vec4(b,sqrt(d)); }
/* one thread out of three plies: x across it from -1 to 1, y along it in its own thickness. How high, and a line between the plies */
vec2 yarn(vec2 p){ float r=sqrt(max(0.0,1.0-p.x*p.x)),t=p.y*.55+asin(clamp(p.x,-1.0,1.0))*.55; return vec2(r,abs(fract(t)-.5)*2.0); }
/* painted by hand with a brush: a flower with eight petals, a leaf */
float daisy(vec2 p,float r){ float l=length(p),a=atan(p.y,p.x); return r*(.58+.42*sqrt(abs(cos(a*4.0))))-l; }
float leaf(vec2 p,vec2 d,float l){ float x=dot(p,d)/l,y=abs(dot(p,vec2(-d.y,d.x)))/l; return x<0.0||x>1.0?-.05:(.34*sqrt(x)*(1.0-x)*1.6-y)*l; }
void main(){ vec3 V=normalize(uCam-vP),N0=normalize(vN),N=N0,w=vL; int q=int(vC.a*255.0+.5),id=q>>3,k=q&7; vec3 c=pow(vC.rgb,vec3(2.2)),add=vec3(0); vec2 u=vU;
 float dist=length(uCam-vP),px=max(length(dFdx(vP)),length(dFdy(vP))),h=0.0,ao=1.0,rough=.6,tr=0.0,me=0.0,sheen=0.0,nv=max(dot(N0,V),0.0); vec4 t1=texture(tNoise,u*.031),t2=texture(tNoise,u*.17+.3),t3=texture(tNoise,u*.83+.6);
 Surf s=surf(vP,N,V);
 if(id==1){ /* linen: every thread goes over and under its neighbours. 0 red and white squares, 1 the hem with cross stitch, 2 one colour */
  const float P=.034; vec2 g=u/P,i=floor(g),f=g-i-.5; float up=mod(i.x+i.y,2.0),fine=smoothstep(P*.55,P*.16,px); bool warp=up<.5; vec2 m=warp?vec2(f.x,f.y):vec2(f.y,f.x); /* the thread on top: across it, along it */
  vec2 y=yarn(vec2(m.x*2.1,(warp?g.y:g.x)*1.7)); float arch=cos(m.y*2.9),H=y.x*(.45+.55*arch); vec3 white=vec3(.80,.775,.72),red=c; float S=1.7,jag=(t3.r-.5)*.05;
  float a=k==0?step(.5,fract(floor(i.x*P/S+.0001)*.5+.01)):0.0,b=k==0?step(.5,fract(floor(i.y*P/S+.0001)*.5+.01)):0.0; vec3 one=mix(white,red,warp?a:b),both=mix(white,red,(a+b)*.5); if(k==2) one=both=c;
  c=mix(both,one,fine); float lint=texture(tNoise,(warp?u.yx:u)*vec2(3.0,22.0)).g; c*=mix(1.0,(.86+.28*lint)*(.84+.24*y.y),fine);
  if(k==1){ const float Q=.17; vec2 e=u/Q; ivec2 z=ivec2(floor(e)); vec2 o=fract(e)-.5; float in1=0.0; if(z.y>=2&&z.y<2+${HEM.length}) in1=float((HEM[z.y-2]>>(((z.x%32)+32)%32))&1); if(z.y==0||z.y==${HEM.length + 3}) in1=1.0;
   float d1=abs(o.x-o.y)*.707,d2=abs(o.x+o.y)*.707,far=smoothstep(Q*.9,Q*.35,px); vec2 st=d2<.17?vec2(d2,o.x-o.y):vec2(d1,o.x+o.y); float on=in1*smoothstep(.175,.150,st.x),ro=sqrt(max(0.0,1.0-pow(st.x/.17,2.0))); float tw=abs(fract(st.y*2.6+st.x*3.0)-.5)*2.0;
   vec3 rd=vec3(.50,.022,.020)*(.55+.5*ro)*(.82+.3*tw); c=mix(mix(c,vec3(.50,.022,.020),in1*.62),mix(c,rd,on),far); h+=on*ro*.012*far; H*=1.0-on; }
  h+=H*P*.42*fine; ao=mix(.93,.42+.60*smoothstep(.05,.75,H),fine); rough=.92; sheen=.05; tr=.10;
  if(N0.y>.8){ /* what stands on it darkens it, and what was spilled stays */ for(int j=0;j<14;j++){ vec4 z=uFoot[j]; if(z.w<=0.0) continue; vec2 e=w.xz-z.xy; float d=length(vec2(max(abs(e.x)-z.z,0.0),e.y))-z.w; ao*=1.0-.50*exp(-max(d,0.0)*1.5); }
   for(int j=0;j<4;j++){ vec4 z=uStain[j]; if(z.z<=0.0) continue; vec2 e=w.xz-z.xy; float l=length(e)+(texture(tNoise,e*.13+z.xy).r-.5)*.34,r=z.w>.5?smoothstep(.20,.03,abs(l-z.z))*.8+smoothstep(z.z,z.z-.3,l)*.10:smoothstep(z.z,z.z-.10,l)*(.55+.45*smoothstep(z.z-.4,z.z-.05,l)); c*=mix(vec3(1),vec3(.60,.36,.17),r*.75*smoothstep(.22,.5,t2.g+.12)); }
   float cr=min(abs(abs(w.x)-9.3),abs(w.z)); h+=.05*exp(-cr*cr*9.0); /* where it lay folded in the drawer */ h+=(texture(tNoise,w.xz*.012).r-.5)*.5+(t1.g-.5)*.10; } }
 else if(id==2){ /* wood under an old varnish: 0 whole, 1 worn, 2 oiled and pale, 3 printed with numbers (a rule) */
  vec2 g=u; float kn=0.0,bend=0.0; vec2 C=vec2(6.1,11.3),z=floor(g/C); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 o=z+vec2(x,y),r=hash22(o+3.7); if(r.x>.55) continue; vec2 e=g-(o+.2+.6*r.yx)*C; float d=length(e*vec2(1.0,.42)); bend+=sign(e.x)*1.2*exp(-d*1.25)*min(1.0,abs(e.x)*2.0); kn=max(kn,smoothstep(.62+.3*r.y,.30,d)); }
  float R=g.x*.95+bend+2.6*(texture(tNoise,g*vec2(.013,.0021)).r-.5)+.6*(texture(tNoise,g*vec2(.055,.006)+.4).g-.5)+w.y*.05,x=R*4.6,f=fract(x),fine=smoothstep(.30,.05,px),late=f*f*f*smoothstep(1.0,.93,f); late=mix(.24,late,smoothstep(.24,.06,px));
  float po=texture(tNoise,vec2(g.x*4.1,g.y*.21)).r,fi=texture(tNoise,vec2(g.x*17.0,g.y*.55)).g,po1=smoothstep(.62,.80,po)*fine; vec3 dark=c*vec3(.40,.30,.24); c=mix(c,dark,late*.80); c*=(.80+.40*texture(tNoise,g*vec2(.03,.008)+.7).b)*mix(1.0,.78+.44*fi,fine); c=mix(c,dark*.55,po1*.65);
  c=mix(c,vec3(.075,.030,.012)*(.7+.9*abs(fract(length(g)*6.0)-.5)),kn*.85); h=-(late*.007+po1*.012+fi*.004)*fine; float old=smoothstep(.50,.74,t1.r*.6+t2.g*.4+(k==1?.18:0.0)),sc=smoothstep(.86,.90,texture(tNoise,vec2(dot(g,vec2(.9,.4))*.10,dot(g,vec2(-.4,.9))*2.7)).r)*fine; c=mix(c,c*1.22+.02,old*.6); c=mix(c,c*1.5+.03,sc*.5); rough=mix(.30,.66,old)+.12*fi+.1*sc; if(k==2) rough=.72+.1*fi; h-=sc*.006;
  if(k==3){ vec3 ye=vec3(.80,.50,.045); float chip=smoothstep(.70,.80,t2.r*.7+t3.g*.35)*smoothstep(.35,.0,min(abs(u.x),1.0)); c=mix(ye*(.88+.2*t2.g),c,chip); rough=mix(.22,.7,chip); float cm=abs(fract(u.y/.4+.5)-.5)*.4,mm=abs(fract(u.y/.2+.5)-.5)*.2,ln=smoothstep(.022+px,.022-px*.2,cm)*step(abs(u.x),.62)*step(.30,abs(u.x))+smoothstep(.014+px,.014-px*.2,mm)*step(.44,abs(u.x)); c=mix(c,vec3(.02),clamp(ln,0.0,1.0)*(1.0-chip)); } }
 else if(id==3){ /* crust. 0 baked brown with flour on it, 1 torn open, 2 shining (a pretzel) */
  float n=n3(w*.42)*.5+n3(w*1.1)*.3+n3(w*2.9)*.2,m=n3(w*6.3),fine=smoothstep(.22,.04,px); c*=mix(vec3(.52,.40,.30),vec3(1.28,1.18,1.02),smoothstep(.26,.74,n)); float bl=smoothstep(.62,.80,n3(w*1.9+7.0)); h=.16*n+.10*bl+.03*m*fine+.012*n3(w*19.0)*fine; rough=k==2?.24:.62; if(k==2) h=.045*n+.012*bl+.004*n3(w*13.0)*fine;
  if(k==0){ float fl=smoothstep(.40,.68,n3(w*.7+3.0)*.45+n3(w*3.7)*.30+t3.g*.25+(N0.y-.5)*.34); fl*=.55+.45*n3(w*14.0); c=mix(c,vec3(.80,.755,.68),fl*.86); rough=mix(rough,1.0,fl); } if(k==3){ /* a biscuit: golden, darker where the heat came from, with small pits and sugar on its back */ float e=smoothstep(.60,.05,N0.y),pit=smoothstep(.60,.78,n3(w*9.0+3.0)),q9=n3(w*23.0),ck=abs(n3(w*3.1+9.0)-.5)*2.0; c=mix(vec3(.62,.33,.10),vec3(.33,.125,.026),clamp(e*.9+(n-.5)*1.1+.25*(m-.5),0.0,1.0))*(1.0-.40*pit)*(.80+.34*q9); float pow1=smoothstep(.05,.16,ck)*smoothstep(.25,.8,N0.y)*smoothstep(.34,.62,n3(w*1.3+4.0)+.2*q9); c=mix(c,vec3(.80,.70,.54),pow1*.55); h=.03*n-.016*pit+.008*q9*fine+.008*pow1; rough=.82; vec4 su=grains(w*15.0); float sg=step(.74,su.x)*smoothstep(.36,.27,su.w)*smoothstep(.30,.75,N0.y)*fine; c=mix(c,vec3(.88,.86,.83),sg); h+=.02*sg; rough=mix(rough,.22,sg); } if(k==1){ float fb=texture(tNoise,vec2(u.x*.9,u.y*.12)).r; c=mix(c,vec3(.72,.52,.29),.7)*(.7+.6*fb); h+=.12*fb; rough=.95; ao=.7+.5*fb; } c*=.86+.28*m; }
 else if(id==4){ /* the inside of bread, and of cheese (kind 1: only a few small holes) */
  float fine=smoothstep(.30,.05,px); if(k==2) w*=3.4; float a=pores(w*vec3(1.05,1.25,1.05),15.0),b=fine>0.0?pores(w*3.7+5.0,13.0):.7; if(k==1){ a=1.0-smoothstep(.40,.15,a)*.8; b=.75+.25*b; } float r=a*(.55+.45*mix(.7,b,fine)); vec3 deep=c*vec3(.50,.34,.20); c=mix(deep,c*1.06,smoothstep(.10,.75,r)); c*=.92+.16*n3(w*9.0); h=.26*a+.07*b*fine; ao=.38+.62*smoothstep(.0,.8,r); rough=.95; tr=.25; }
 else if(id==5){ /* a pancake: 0 the top, 1 its side */
  float n=n3(w*.55+2.0)*.55+n3(w*1.6)*.30+n3(w*4.4)*.15,b=smoothstep(.30,.66,n+(k==0?.06:-.16)),e=pores(w*vec3(4.6,6.5,4.6),12.0),fine=smoothstep(.2,.04,px); vec3 pale=vec3(.74,.49,.19),brown=vec3(.33,.115,.026); if(k==1){ pale=vec3(.80,.60,.29); brown=vec3(.52,.25,.07); } c=mix(pale,brown,b)*(.88+.2*n3(w*11.0)); c*=mix(1.0,.55+.5*smoothstep(.1,.5,e),fine*(k==1?.9:.45)); h=(.05*n+(k==1?.10:.035)*e)*mix(.4,1.0,fine); rough=k==1?.8:.42; tr=.15; }
 else if(id==6){ /* butter, cheese, wax: light goes a little way into it. 1 cut with a knife, 2 the rind of a cheese, 3 wax that has run */
  float n=n3(w*.8),m=n3(w*4.7),fine=smoothstep(.2,.03,px); c*=.93+.12*n; h=.05*n+.012*m*fine; rough=.34+.12*m; tr=.42; if(k==1){ float l=texture(tNoise,vec2(u.x*.06,u.y*2.9)).r; h+=(l-.5)*.05; c*=.95+.09*l; rough=.42; } if(k==2){ vec2 g=u*3.4; float v=abs(sin(g.x*3.1))*abs(sin(g.y*3.1)); h+=v*.02*fine; c*=mix(.72,1.12,n3(w*1.7)*.7+.3*m)*(.9+.15*v); rough=.62; tr=.1; } if(k==3){ rough=.28; h=.03*n; } }
 else if(id==7){ /* knitted: rows of stitches, each a V of two strands. 1 ribbed, 2 only wound (a ball of wool) */
  if(k==2){ const float P=.17; float g=u.y/P,i=floor(g),x=(g-i-.5)*2.05,fine=smoothstep(P*.9,P*.25,px); vec2 y=yarn(vec2(x,u.x/P*1.3+hash11(i)*9.0)); c*=mix(.80,(.42+.62*y.x)*(.80+.28*y.y),fine)*(.88+.24*t3.g); h=y.x*P*.5*fine; ao=mix(.85,.35+.65*y.x,fine); }
  else { const vec2 Q=vec2(.40,.31); vec2 g=u/Q; float i=floor(g.x),x=fract(g.x)-.5,sd=sign(x); x=abs(x)*2.0; float y=g.y-x*.95,j=floor(y),f=fract(y),a=(x-.5)*2.05,fine=smoothstep(.30,.09,px); vec2 z=yarn(vec2(a,(f+j)*2.6*sd)); float H=z.x*(.50+.50*sin(f*3.14159)); if(k==1){ float r=abs(fract(g.x*.25)-.5)*2.0; H*=.55+.45*r; h+=r*.06; }
   c*=mix(.74,(.36+.70*H)*(.80+.30*z.y),fine)*(.86+.28*texture(tNoise,u*vec2(2.1,2.9)).g); h+=H*.085*fine; ao=mix(.85,.40+.60*H,fine); } rough=1.0; sheen=.22; tr=.10; }
 else if(id==8){ /* newspaper */ float a=t3.r,b=texture(tNoise,u*3.7).g,fine=smoothstep(.12,.03,px); c*=.93+.09*a+.05*(b-.5)*fine; h=.02*(t1.r+t2.g)+.002*b*fine; rough=.9; tr=.30; }
 else if(id==9){ /* sugar: nothing but crystals */ float fine=smoothstep(.09,.02,px); vec4 g=grains(w*38.0); vec3 n=normalize(N0+(g.xyz-.5)*.42*fine); N=n; float hol=smoothstep(.60,.78,n3(w*7.0)*.6+n3(w*17.0)*.4); c*=mix(.97,.93+.09*g.x,fine)*(1.0-.10*hol); h=0.0; rough=mix(.85,.55,fine*.8); tr=.62; ao=mix(1.0,.92+.10*g.w,fine)*(1.0-.20*hol); vec3 z=normalize(uSun+V); float gl=pow(max(dot(normalize(g.xyz-.5+N0*.8),z),0.0),60.0)*step(.45,g.y); add+=uSunCol*gl*1.1*fine*max(dot(N0,uSun),0.0); add+=uNight*vec3(.30,.24,.15)*pow(max(dot(normalize(g.zyx-.5+N0*.8),V),0.0),40.0)*fine; }
 else if(id==10){ /* honey, syrup, amber glass: what is behind it, seen through it. 1 clear glass, 2 a jar with a light in it at night */
  float wob=n3(w*.7+1.0)-.5; N=normalize(N0+.10*wob*vec3(1,.6,-1)); nv=max(dot(N,V),0.0); vec3 Rr=refract(-V,N,.70),T=pow(max(c,vec3(.001)),vec3(.25+1.5*nv)),back=envSample(normalize(Rr+vec3(0,.25,0)),.18)*(.55+.45*smoothstep(-.6,.4,Rr.y)); float sn=pow(max(dot(normalize(Rr+vec3(0,.2,0)),uSun),0.0),5.0); vec4 b=grains(w*2.6); float bub=smoothstep(.10,.06,b.w)*step(.75,b.x);
  add+=T*(back*.95+uSunCol*sn*.16+bub*back*.5); if(k==2) add+=uNight*c*vec3(3.4,2.4,1.6)*(.18+.82*nv*nv)*(.92+.08*sin(uTime*7.0+w.x)*sin(uTime*4.3)); c=vec3(.002); rough=.05; s.spec=.05; }
 else if(id==11){ /* cocoa with a skin of foam at its rim; u: from the middle, 0 to 1, and round */
  float r=u.x,a=texture(tNoise,w.xz*.045+uTime*.0015).r,b=texture(tNoise,w.xz*.19-uTime*.003).g,an=atan(w.z,w.x+.001)+uTime*.012,fine=smoothstep(.16,.03,px); /* somebody has stirred: two arms of milk that wind up towards the middle */
  float arm=.5+.5*cos(an*2.0-11.0*sqrt(r+.02)+3.4*(a-.5)+1.2*(b-.5)),milk=smoothstep(.62,1.0,arm)*smoothstep(.98,.55,r)*(.35+.65*smoothstep(.3,.65,b)); c=mix(c*(.82+.36*a),vec3(.46,.27,.15),milk*.75);
  vec4 g=grains(vec3(w.x*3.4,.5,w.z*3.4)),g2=grains(vec3(w.x*8.5,.5,w.z*8.5)); float rim=smoothstep(.945,.985,r+(b-.5)*.07+(a-.5)*.05),isle=smoothstep(.71,.76,b*.62+a*.40)*step(r,.9),fo=clamp(rim+isle,0.0,1.0);
  /* bubbles: each a small dome with a ring round its foot; the large ones stand alone */ float q=g.w/(.26+.20*g.y),q2=g2.w/(.34+.18*g2.y),d1=step(.62,g.x)*step(q,1.0),d2=step(q2,1.0)*(1.0-d1),bu=d1*sqrt(max(0.0,1.0-q*q))*.8+d2*sqrt(max(0.0,1.0-q2*q2))*.45; float ring=max(d1*smoothstep(.72,.98,q),d2*smoothstep(.7,.98,q2)*.7);
  c=mix(c,mix(vec3(.38,.23,.13),vec3(.60,.44,.29),ring),fo*mix(.8,.92,fine)); h=.010*texture(tNoise,w.xz*.23+uTime*.02).r+.02*texture(tNoise,w.xz*.07-uTime*.012).g+fo*(.02+.07*bu*fine)+.006*milk; rough=mix(.055,.20,fo); tr=.12; }
 else if(id==12){ /* petals (0) and leaves (1), stems (2), pollen (3); the sun shines through them */
  float fine=smoothstep(.16,.03,px); if(k==0){ float r=abs(fract(u.x*2.3+.25*(t2.r-.5))-.5)*2.0,v=texture(tNoise,vec2(u.x*2.6,u.y*.16)).g; c*=(.86+.16*r)*(.90+.2*v); c=mix(c*vec3(.86,.92,.52),c,smoothstep(.0,1.9,u.y)); h=.045*r+.02*v*fine; rough=.52; tr=.75; }
  else if(k==1){ float m=abs(u.x),v=abs(fract((u.y-m*.8)*1.15)-.5)/1.15,ve=max(smoothstep(.10,.02,m),smoothstep(.055,.012,v)*.8),ne=pores(vec3(u*3.4,1.0),12.0); c=mix(c*(.80+.36*t2.g),c*1.7+vec3(.03,.04,.0),ve*.75); c*=mix(1.0,.82+.25*ne,fine); h=-ve*.05+.03*ne*fine; rough=.40; tr=.60; }
  else if(k==2){ float l=texture(tNoise,vec2(u.x*2.4,u.y*.07)).r; c*=.75+.5*l; h=.05*l; rough=.6; tr=.2; float ha=texture(tNoise,u*vec2(7.0,2.0)).g; sheen=.15*ha; } else { c*=.62+.7*n3(w*7.0); h=.08*n3(w*7.0); rough=.8; tr=.3; } }
 else if(id==13){ /* pewter and steel (0), enamel on tin with a dark rim where it has chipped (1), brass (2) */
  float sc=texture(tNoise,vec2(u.x*.35,u.y*6.0)).r,sm=t2.g; if(k==1){ float ch=smoothstep(.735,.765,t2.r*.62+t3.b*.42),ed=smoothstep(.70,.735,t2.r*.62+t3.b*.42)-ch; c=mix(c*(.94+.1*t1.g),vec3(.018,.020,.026),ch); c=mix(c,vec3(.25,.12,.06),ed*.5); rough=mix(.09,.75,ch); h=-.012*ch+.01*t1.r; } else { me=.82; c*=.80+.3*sm; rough=.22+.22*sm+.12*sc; h=.0025*sc+.02*t1.r; } }
 else if(id==14){ /* felt */ float a=texture(tNoise,u*vec2(1.7,1.1)).r,b=n3(w*8.0),d=texture(tNoise,(u+u.yx*.4)*vec2(5.0,1.3)).g; c*=.62+.42*a+.36*(d-.4); h=.06*a+.03*b; rough=1.0; sheen=.25; tr=.05; }
 else if(id==15){ /* an egg */ float a=n3(w*1.6),b=n3(w*5.1),d=n3(w*13.0),fine=smoothstep(.16,.03,px); c=mix(c*(.90+.14*n3(w*.5)),c*vec3(.50,.34,.24),smoothstep(.66,.76,a*.35+b*.65)*.75+smoothstep(.70,.80,d)*.45*fine); h=.004*a+(-.0035*smoothstep(.55,.85,n3(w*21.0))+.0012*n3(w*39.0))*fine; rough=.44+.1*d; tr=.22; }
 else { /* a glaze: glass on clay. 0 plain, 1 painted with flowers, 2 with rows of dots, 3 with rings */
  vec3 bl=mix(vec3(.010,.035,.20),vec3(.03,.12,.42),t2.r); float fw=max(px*1.2,.012),pa=0.0,ru=0.0; if(k==1){ const float W=2.4; float y=u.y; vec2 p=vec2(mod(u.x,W)-W*.5,y-2.55),o=vec2(mod(u.x+W*.5,W)-W*.5,y-2.55); p+=(t3.rg-.5)*.05; pa=smoothstep(-fw,fw,daisy(p,.74)); float in0=smoothstep(.21+fw,.21-fw,length(p)); pa*=1.0-in0; ru=in0*smoothstep(.15+fw,.15-fw,length(p)); pa=max(pa,smoothstep(-fw,fw,max(leaf(o-vec2(0,-.42),vec2(.62,.78),.92),leaf(o-vec2(0,-.42),vec2(-.62,.78),.92)))); pa=max(pa,smoothstep(.035+fw,.035-fw,abs(o.x+.05*sin(y*4.0)))*step(-.95,o.y)*step(o.y,.35)); ru=max(ru,smoothstep(.11+fw,.11-fw,length(o-vec2(0,.62))));
   for(int r=0;r<2;r++){ vec2 e=vec2(mod(u.x+float(r)*.2,.4)-.2,y-(r==0?1.36:3.74)); pa=max(pa,smoothstep(.095+fw,.095-fw,length(e))); } pa=max(pa,smoothstep(.05+fw,.05-fw,abs(y-1.05))); pa=max(pa,smoothstep(4.02-fw,4.02+fw,y)); pa=max(pa,smoothstep(.55+fw,.55-fw,y)); }
  if(k==2){ vec2 g=u/vec2(.96,.90); g.x+=.5*mod(floor(g.y),2.0); vec2 e=(fract(g)-.5)*vec2(.96,.90); pa=smoothstep(.17+fw,.17-fw,length(e+(t3.rg-.5)*.04)); } if(k==3){ float y=u.y; pa=smoothstep(.09+fw,.09-fw,abs(fract(y*.5)-.5)*2.0-.35); }
  c*=.96+.07*t1.r; c=mix(c,bl,pa*.96); c=mix(c,vec3(.42,.055,.018),ru*.95); float cr=abs(texture(tNoise,u*.52).r-.5); c*=1.0-.10*smoothstep(.012,.002,cr)*smoothstep(.10,.03,px); rough=.055+.05*t2.g; h=.012*t1.g+.004*pa; }
 #ifndef ENVPASS
 if(id!=9&&id!=10) N=bump(vP,N0,h);
 #endif
 s.N=N; s.alb=c; s.rough=rough; s.metal=me; s.trans=tr; s.ao=ao; vec4 r=shade(s,N0); float a1=r.a*luma(r.rgb);
 if(sheen>0.0){ float e=pow(1.0-max(dot(N,V),0.0),3.0); vec3 f=c*e*sheen*2.2*irr(N)/PI*3.0; r.rgb+=f; a1+=luma(f); }
 if(tr>.3){ /* the candle shines into what stands close to it */ vec3 e=uFlame-w; float l=length(e); vec3 f=c*vec3(1.0,.52,.18)*uFire*uNight*tr*3.0/(6.0+l*l*.35); r.rgb+=f; a1+=luma(f); }
 r.rgb+=add; a1+=luma(add)*.9; emit(vec4(r.rgb,a1/max(luma(r.rgb),1e-5)),N,rough,vec2(0),0.0); }`;

const list = (l, n) => ({ value: Array.from({ length: n }, (_, i) => new THREE.Vector4(...(l[i] ?? [0, 0, 0, 0]))) });
// feet: what stands on the cloth [x, z, half its length or 0 if it is round, its radius], stains: [x, z, radius, 1 for a ring], 14 and 4 at most; flame: where the candle burns.
// All in the axes of the piece. fire: how bright it burns, one number for all pieces ({ value })
export const stuff = ({ feet = [], stains = [], flame = [0, 0, 0], fire = { value: 1 } } = {}) => () => surface({ vs: VS, fs: FS, uniforms: { uFoot: list(feet, 14), uStain: list(stains, 4), uFlame: { value: new THREE.Vector3(...flame) }, uFire: fire } });
export const macro = o => coat(stuff(o), true);
