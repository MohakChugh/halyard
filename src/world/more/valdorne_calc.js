// What a warm spring builds and fills: two materials of their own for the Nine Basins and for other pools in the mountains.
// calc: limestone. Cream, white and rust, covered with small rims, shining where water runs over it. Below the water line it is seen through the water, with the net of light the waves throw on it.
// The four numbers of its pen: how wet, how rusty, how green, and 255 inside a basin (outside: how deep in the shade, up to 200). Its corners carry the height of the water that belongs to them.
// film: the surface of such water. It mirrors the sky, runs in rings from where water falls in, and gives what stands in it the colour of the depth
import * as THREE from 'three';
import { surface } from '../../render/mats.js';
import { coat } from './valdorne_kit.js';

const NOISE = /* glsl */`vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.0-2.0*f); vec2 e=vec2(0,1);
 return mix(mix(mix(h3(i).x,h3(i+e.yxx).x,f.x),mix(h3(i+e.xyx).x,h3(i+e.yyx).x,f.x),f.y),mix(mix(h3(i+e.xxy).x,h3(i+e.yxy).x,f.x),mix(h3(i+e.xyy).x,h3(i+e.yyy).x,f.x),f.y),f.z); }
/* round hollows that share sharp rims: which way it goes up, and how near the rim one is */
vec4 cups(vec3 p){ vec3 i=floor(p),f=p-i,g=vec3(0); float w=0.0; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
 vec3 o=vec3(x,y,z),r=o+.12+.76*h3(i+o)-f; float e=exp2(-17.0*dot(r,r)); w+=e; g-=e*r; } return vec4(g/max(w,1e-6),clamp(-log2(max(w,1e-6))/7.0,0.0,1.0)); }
/* the colour of deep water: from milky green in the valley to blue at the spring */
vec3 depths(float y){ return mix(vec3(.13,.50,.42),vec3(.035,.36,.50),smoothstep(4.0,62.0,y)); }`;

const VS = /* glsl */`in vec3 position; in vec4 aN,aC; in vec2 aU; uniform vec3 uAt; uniform vec2 uTurn; out vec3 vP,vN; out vec4 vC; out vec2 vU;
vec3 turn(vec3 v){ return vec3(v.x*uTurn.x+v.z*uTurn.y,v.y,-v.x*uTurn.y+v.z*uTurn.x); }
vec3 place(){ vC=aC; vU=aU; vN=turn(aN.xyz); vP=turn(position)+uAt; return vP; }`;

const FS = /* glsl */`in vec3 vP,vN; in vec4 vC; in vec2 vU; uniform vec3 uBase,uAt; uniform vec4 uGlow[6]; uniform sampler2D tNoise; ${NOISE}
/* light that small waves gather on the floor: the seams between cells that wander */
float web(vec2 p){ vec2 i=floor(p),f=p-i; float a=9.0,b=9.0; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){
 vec2 o=vec2(x,y),h=hash22(i+o),r=o+.5+.40*sin(uTime*(.8+.6*h.yx)+h*6.2831)-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else b=min(b,d); } return smoothstep(.20,.0,sqrt(b)-sqrt(a)); }
void main(){ vec3 V=normalize(uCam-vP),N0=normalize(vN),w=vP-uBase; float dist=length(uCam-vP),near=1.0-smoothstep(16.0,60.0,dist);
 float in1=step(.9,vC.a),wet=vC.r,steep=1.0-abs(N0.y),deep=(vU.x+uAt.y-vP.y)*in1,shade1=vC.a*(1.0-in1)*1.25;
 /* lying hollows on the flat, standing ones on the walls; the change between them runs along a crooked line that nobody sees */
 float bl=n3(w*.35+3.0)*.6+n3(w*1.7)*.4,wall=step(.50,steep+(bl-.5)*.5+(n3(w*4.3)-.5)*.3),mid=1.0-smoothstep(60.0,170.0,dist); vec3 sc=mix(vec3(1.7,2.6,1.7),vec3(1.9,.75,1.9),wall); vec4 a=mid>0.0?cups(w*sc):vec4(0,0,0,.55); float rim=mix(.55,a.w,mid); vec3 g=a.xyz*sc*.42*mid;
 #ifndef LEAN
 if(near>0.0){ vec3 s2=mix(vec3(5.6,9.0,5.6),vec3(6.5,4.2,6.5),wall); vec4 b=cups(w*s2+3.0); g+=b.xyz*s2*.075*near; rim=mix(rim,rim*.55+b.w*.52,near); }
 #endif
 g-=N0*dot(g,N0); vec3 N=normalize(N0-g*(deep>0.0?.5:1.0));
 float st=n3(w*vec3(1.3,.13,1.3))*.55+n3(w*vec3(4.1,.30,4.1)+7.0)*.45,fine=n3(w*9.0)*.5+n3(w*23.0)*.5;
 vec3 c=mix(vec3(.74,.70,.62),vec3(.86,.85,.81),smoothstep(.32,.68,bl+.12*rim));
 c=mix(c,vec3(.72,.53,.33),smoothstep(.40,.80,st*steep+bl*.25+vC.g*.9-.22)*.85);
 c=mix(c,vec3(.44,.22,.09),smoothstep(.55,.95,st+vC.g*.6-.12)*vC.g);
 c=mix(c,vec3(.47,.46,.43),(1.0-wet)*.50*smoothstep(.25,.75,bl+.2-.25*rim));
 float gr=vC.b*smoothstep(.30,.62,n3(w*1.9)*.6+n3(w*7.0)*.4+vC.b*.35-.12); c=mix(c,mix(vec3(.075,.13,.03),vec3(.24,.29,.07),fine),gr);
 c*=(.66+.44*rim)*(.90+.18*fine);
 Surf s=surf(vP,N,V); s.ao=(1.0-.78*shade1)*(.62+.38*rim); s.metal=0.0;
 if(deep<=0.0){
  float film=smoothstep(.25,.75,wet+.35*(st-.5)); vec2 q=vec2(dot(w.xz,vec2(.71,.70)),w.y);
  vec2 f1=texture(tNoise,vec2(q.x*.80,q.y*.16+uTime*.20)).rg-.5,f2=texture(tNoise,vec2(q.x*2.7,q.y*.42+uTime*.55)).rg-.5;
  s.N=normalize(N+vec3(f1.x+f2.x*.7,(f1.y+f2.y)*.4,f1.y-f2.x*.4)*.42*film*(1.0-gr));
  s.alb=c*mix(1.0,.80,film); s.rough=mix(.86,.17,film*(1.0-.6*gr)); vec4 r=shade(s,N0); vec3 lamp=vec3(0); float over=0.0;
  for(int i=0;i<6;i++){ vec4 q=uGlow[i]; if(q.w<=0.0) continue; vec3 e=q.xyz-vP; float l=length(e); 
   #ifdef CAVE
   lamp+=q.w*vec3(1.25,.66,.24)*(.93+.07*sin(uTime*9.0+q.x)*sin(uTime*5.3+q.z))/(1.0+l*l*.55)*(.30+.70*max(dot(s.N,e/l),0.0)); }
  lamp*=s.alb*(.55+.45*uNight);
   #else
   lamp+=q.w*vec3(.16,.62,.60)/(1.0+l*l*.30)*(.35+.65*max(dot(s.N,e/l),0.0)); }
  lamp*=s.alb*uNight*.30;
   #endif
 float w1=r.a*luma(r.rgb)+luma(lamp); r.rgb+=lamp; emit(vec4(r.rgb,w1/max(luma(r.rgb),1e-5)),s.N,s.rough,vec2(0),0.0);
 } else {
  /* the way the light takes through the water, down to the stone and up to the eye, bent where it enters */
  float c1=sqrt(1.0-(1.0-V.y*V.y)/1.77),way=deep/max(c1,.25)+deep*.75; vec3 T=exp(-vec3(.42,.055,.040)*way);
  c=mix(c,vec3(.84,.86,.80),.45)*(1.0-.35*smoothstep(.35,.75,n3(w*vec3(.9,.9,.9)+21.0))*smoothstep(.8,2.2,deep)); s.alb=c; s.rough=1.0; s.spec=0.0; s.N=normalize(N0-g*.5);
  vec2 q=w.xz+(uSun.xz/max(uSun.y,.25))*deep*.7; float k=0.0; if(near>0.0||dist<140.0) k=web(q*.95+.35*sin(q.yx*1.7+uTime*.6))*.75+web(q*2.1+vec2(4.0,uTime*.10))*.45;
  vec4 r=shade(s,N0); float amb=r.a*luma(r.rgb*T); r.rgb*=T*(1.0+(1.0-r.a)*(k*1.7-.30)*exp(-deep*.16)*smoothstep(150.0,40.0,dist)); vec3 lamp=vec3(0);
  for(int i=0;i<6;i++){ vec4 q=uGlow[i]; if(q.w<=0.0) continue; vec3 e=q.xyz-vP; float l=length(e); lamp+=q.w*exp(-vec3(.55,.10,.08)*l*1.4)/(1.0+l*l*.55)*(.45+.55*max(dot(s.N,e/l),0.0)); }
  lamp*=c*T*vec3(1.35,1.20,1.0)*uNight*(.9+.5*k); amb+=luma(lamp); r.rgb+=lamp; emit(vec4(r.rgb,amb/max(luma(r.rgb),1e-5)),s.N,1.0,vec2(0),0.0); } }`;

const four = l => ({ value: Array.from({ length: 6 }, (_, i) => new THREE.Vector4(...(l[i] ?? [0, 0, 0, 0]))) });
// base: the origin of the pattern in the country, glows: lamps under water [x, y, z in the country, strength]; o = { CAVE: 1 }: candles in a dark place instead, they burn by day too
export const calc = (base, glows = [], o = {}) => coat(P => surface({ vs: VS, fs: FS, defines: { ...o, ...(P.lean ? { LEAN: 1 } : {}) }, uniforms: { uBase: { value: new THREE.Vector3(...base) }, uGlow: four(glows) } }), true);

const FILM = /* glsl */`in vec3 vP; in vec4 vE; uniform sampler2D tFx,tNoise; uniform vec3 uBase; uniform vec4 uWho; out vec4 o; ${NOISE}
void main(){ float z=texture(tFx,gl_FragCoord.xy*uRes.zw).r*2.0-1.0,d=uProj[3][2]/(z+uProj[2][2]),me=1.0/gl_FragCoord.w; if(d<me-.01-me*.0004) discard;
 vec3 V=uCam-vP; float l=length(V); V/=l; vec2 p=vP.xz-uBase.xz; float near=smoothstep(70.0,15.0,l);
 vec2 e1=(texture(tNoise,p*.093+uTime*vec2(.011,.017)).rg-.5),e2=(texture(tNoise,p*.31-uTime*vec2(.027,.019)).rg-.5),e3=(texture(tNoise,p*.90+uTime*vec2(-.05,.06)).rg-.5)*near; vec2 g=e1*1.1+e2*.8+e3*.35;
 float r=length(vE.zw); /* rings run from where water falls in */ g+=vE.zw/max(r,.05)*(sin(r*5.2-uTime*7.0)*exp(-r*.42)*.55+sin(r*11.0-uTime*11.0+e1.x*9.0)*exp(-r*.9)*.35)*near;
 if(uWho.w>.01&&abs(vP.y-uWho.y)<.3){ /* and round whoever stands in it */ vec2 q=vP.xz-uWho.xz; float k=length(q); g+=q/max(k,.05)*sin(k*9.0-uTime*9.0)*exp(-k*.75)*uWho.w*2.2; r=min(r,k*1.6+3.0-2.4*min(uWho.w,1.0)); }
 vec3 N=normalize(vec3(g.x*.17,1.0,g.y*.17)); if(V.y<0.0) N=-N; float nv=max(dot(N,V),0.0),F=.02+.98*pow(1.0-nv,5.0),vis; vec3 b; giAt(vP,vec3(0,1,0),vis,b);
 vec3 R=reflect(-V,N); R.y=abs(R.y); float sh=sunShadow(vP,vec3(0,1,0)),n=max(dot(N,normalize(uSun+V)),0.0); vec3 c=envSample(R,.03)*F*sat(vis*1.5+.15)+uSunCol*sh*F*.16*D_GGX(n,.010);
 vec3 day=irr(vec3(0,1,0))/PI+uSunCol*max(uSun.y,0.0)*sh*.11; float q=max(d-me,0.0)*l/me,y=vP.y-uBase.y; vec3 body=depths(y);
 float a=(1.0-exp(-q*.27))*step(0.0,uCam.y-vP.y); /* night: what the lamps below have lit */ c+=a*body*(day*1.05+uNight*vec3(.020,.060,.055));
 float foam=smoothstep(.55,.95,(e2.x+e3.y*.8+.5)+exp(-r*1.5)*.75)*exp(-r*.55)+smoothstep(.955,1.0,vE.x+(e2.y+e3.x)*.05)*.35; foam=sat(foam)*vE.y; c+=foam*.55*(irr(N)/PI*2.2+uSunCol*sh*max(uSun.y,0.0)*.16);
 o=vec4(c,1.0-(1.0-F)*(1.0-a)*(1.0-foam*.55)); }`;
const FVS = /* glsl */`in vec3 position; in vec4 aE; out vec3 vP; out vec4 vE; vec3 place(){ vP=position; vE=aE; return position; }`;
// uWho of its material: who stands in it (x, height of the water, z) and how much they stir it.
// pools: [{ at: [x, y, z] of the middle in the country, edge: a => [x, z] of the rim in direction a from 0 to 1, fall: [x, z] where water comes in (or none) }], all in one mesh
export function film(G, base, pools, n = 48) {
  const P = [], E = [], I = [];
  for (const { at: [x, y, z], edge, fall } of pools) {
    const o = P.length / 3, add = (X, Z, k) => { P.push(X, y, Z); E.push(k, 1, ...(fall ? [X - fall[0], Z - fall[1]] : [40, 0])); }; add(x, z, 0);
    for (let j = 1; j <= 3; j++) for (let i = 0; i < n; i++) { const [X, Z] = edge(i / n), t = [0, .5, .86, 1][j]; add(x + (X - x) * t, z + (Z - z) * t, t); }
    for (let i = 0; i < n; i++) { const e = (i + 1) % n; I.push(o, o + 1 + e, o + 1 + i); for (let j = 0; j < 2; j++) { const a = o + 1 + j * n; I.push(a + i, a + e, a + n + e, a + i, a + n + e, a + n + i); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 4)); g.setIndex(I);
  const m = surface({ vs: FVS, fs: 'void main(){}', fxFs: FILM, uniforms: { tFx: G.P.fxDepth, uBase: { value: new THREE.Vector3(...base) }, uWho: { value: new THREE.Vector4() } } }); m.main.dispose(); m.env.dispose(); m.shadow.dispose();
  const o = new THREE.Mesh(g, m.fx); o.frustumCulled = false; o.renderOrder = -2; G.P.fx.add(o); return o;
}
