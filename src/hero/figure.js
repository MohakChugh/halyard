// The other heroes. One shader paints skin, hair, cloth, ceramic and brass, told apart by a number every corner carries.
import * as THREE from 'three'; import { surface } from '../render/mats.js'; import { U, DEF, HEAD, LIGHT, SKYFN } from '../render/glsl.js'; import { Body, SKIN, SOAK } from './model.js'; import { Cloth, PLEAT } from './cloth.js'; import { STUFF } from './stuff.js'; import { stuffOf } from './heroes.js'; import { lin, shed } from '../core/util.js';
const VS = /* glsl */`in vec4 position,normal; in vec2 uv; ${SKIN}out vec3 vP,vN,vR,vRn; out vec2 vU,vO; out vec4 vC0,vC1; flat out int vK,vB;
vec3 place(){ vec4 p=vec4(position.xyz/15000.0,1),a,b,c; int k=int(position.w+.5); vK=vB=k&31; vO=vec2(float(k>>5)/255.0,normal.w); vR=p.xyz; vRn=normal.xyz; vU=uv; sk(0,a,b,c); vP=vec3(dot(a,p),dot(b,p),dot(c,p)); vN=vec3(dot(a.xyz,vRn),dot(b.xyz,vRn),dot(c.xyz,vRn)); vC0=uVP*vec4(vP,1.0); vC1=vC0;
#ifndef SHADOWPASS
 sk(1,a,b,c); vC1=uPrevVP*vec4(mix(vec3(dot(a,p),dot(b,p),dot(c,p)),vP,uStill),1.0);
#endif
 return vP; }`;
const FS = /* glsl */`in vec3 vP,vN,vR,vRn; in vec2 vU,vO; in vec4 vC0,vC1; flat in int vK,vB;
#ifdef CLOTH
in vec3 vH; in vec4 vG; flat in int vT;
${PLEAT}
#endif
 uniform vec4 uMA[20],uMB[20]; uniform vec3 uGlow,uInk; uniform float uFade,uHit,uHot,uDry; uniform sampler2D tC,tF,tNoise; ${SOAK}
vec3 tri(vec3 p,vec3 w){ return texture(tNoise,p.zy).rgb*w.x+texture(tNoise,p.xz).rgb*w.y+texture(tNoise,p.xy).rgb*w.z; }
vec3 relief(vec3 N,vec2 uv,vec3 n){ vec3 a=dFdx(vP),b=dFdy(vP),p=cross(b,N),q=cross(N,a); vec2 c=dFdx(uv),d=dFdy(uv); vec3 T=p*c.x+q*d.x,B=p*c.y+q*d.y; float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-24)); return normalize(T*m*n.x+B*m*n.y+N*n.z); }

#ifdef CLOTH
#define vG_w vG.w
#define DOWN -1.0
#else
#define vG_w 1.0
#define DOWN 1.0
#endif
void main(){ bool gone=uFade>.01&&ign(gl_FragCoord.xy)<uFade; int k=gl_FrontFacing?vK:vB;
#ifdef CLOTH
 if(vH.x>0.0){ float e=vH.z-vH.y; if(e<vH.x&&e>vH.x*.18) k=vT&63; if(vT>63){ vec2 g=vR.xy*11.0,h=hash22(floor(g)); if(h.x>.45&&length(fract(g)-.2-.6*h)<.03+.045*h.y*h.y) k=vT&63; } }
#endif
 vec4 A=uMA[k],M=uMB[k]; float gather=0.0;
#ifdef CLOTH
 gather=vG.w>0.0?pleat(vG.xy,vG.zw):0.0; if(!gl_FrontFacing) gather=-gather;
#endif
 vec3 V=normalize(cameraPosition-vP),N=normalize(gl_FrontFacing?vN:-vN),G=N; vec3 alb=A.rgb; float ro=A.a,ao=vO.x*(gather==0.0?1.0:mix(.45,1.0,smoothstep(-.9,.5,gather/max(vG_w,1e-4)))),ed=vO.y,h=gather*.9,fw=length(fwidth(vR));
 if(k<=2){ vec4 t=texture(tC,vU); gone=gone||k==1&&t.a<.2+.5*ign(gl_FragCoord.xy+vec2(3,11)); alb*=t.rgb; } if(gone) discard;
 vec3 w=pow(abs(normalize(vRn)),vec3(4.0)); w/=w.x+w.y+w.z; vec3 n1=tri(vR*2.7,w),n2=tri(vR*9.0,w); int wv=int(M.y+.5); vec2 q=w.x>.5?vR.zy:w.y>.5?vR.xz:vR.xy;
 if(k>=3&&k<=6||k==14||k>15){ vec3 f=texture(tF,vU).rgb; N=relief(N,vU,vec3((f.xy*2.0-1.0)*vec2(1,-1)*1.15,max(.25,f.z*0.0+sqrt(max(0.0,1.0-dot(f.xy*2.0-1.0,f.xy*2.0-1.0)))))); ao*=mix(1.0,f.z,.8); G=N; }
 if(wv==1||wv==2){ float s=wv==1?900.0:430.0; vec2 e=abs(fract(q*s+vec2(.5*mod(floor(q.y*s),2.0),0.0))-.5); float fa=1.0-smoothstep(.25,.8,fw*s); h+=(e.x+e.y)*(wv==1?.00015:.0005)*fa; alb*=1.0+(e.x+e.y-.5)*(wv==1?.45:.7)*fa; if(wv==2) alb*=.82+.36*n2.g; float c=smoothstep(.18,.82,n1.r*.8+n1.b*.2); h+=.0065*c*uFold; ao*=mix(1.0,.80+.25*c,uFold); alb*=.92+.16*n2.r; }
 if(wv==3){ float c=abs(n2.r-.5)+abs(tri(vR*31.0,w).g-.5); h-=.0007*smoothstep(.20,.0,c); ro+=.16*(n2.g-.5); alb*=.84+.32*n1.g+.2*smoothstep(.10,.5,ed); }
 if(wv==4){ float s=q.y*240.0; h+=.0004*abs(fract(s)-.5)*(1.0-smoothstep(.3,.9,fw*240.0)); }
 if(k==7||k==8){ vec3 m=texture(tC,vU).rgb; alb=mix(alb,uMA[8].rgb,smoothstep(.3,.7,m.r)); alb=mix(alb,uInk,smoothstep(.3,.7,m.g)*.94); h-=.0011*m.b*(1.0-smoothstep(.0012,.004,fw)); ao*=1.0-.45*m.b; float chip=smoothstep(.40,.62,ed+(n2.r-.5)*.5)*smoothstep(.44,.60,n2.g*.7+n1.g*.3); alb=mix(alb,vec3(luma(alb))*.42+.02,chip*.75); ro+=.18*(n1.b-.5)+.12*(n2.g-.5)+.3*chip; h+=chip*-.0004; alb*=.93+.14*n1.r; alb=mix(alb*vec3(.50,.47,.43),alb,smoothstep(.05,.62,ao)); M.w*=1.0-.8*chip; }
 if(k==9||k==10){ ro+=.26*(n2.b-.5)+.12*(n1.r-.5); alb*=.78+.44*n1.g; alb=mix(alb*.35,alb,smoothstep(.1,.7,ao)); alb*=1.0+.5*smoothstep(.2,.6,ed); } if(k==11) alb*=.7+.6*n2.r;
 Surf s=surf(vP,N,V); s.mono=0.0; s.alb=alb; s.rough=clamp(ro,.04,1.0); s.metal=M.x; s.trans=M.z; s.ao=ao; s.N=N=bump(vP,N,h); if(k==0){ s.spec=.032; s.rough=.44+.20*n2.r; } if(k==1) s.spec=.045;
 vec3 W=N; float lie=0.0; if(uSoak>0.0&&(vR.y<uDry||k>6&&k<11)) W=soak(s,vec3(vR.x,vR.y*DOWN,vR.z),vRn,G,k==0?0.0:k==1||wv==3?.75:wv>0?1.0:0.0,lie); lie=max(lie,M.w); // what is under glass stays dry
 s.emi=(k==12?uGlow*uHot*(1.6+2.4*uNight):vec3(0))+uHit*vec3(1.6,.35,.12)*pow(1.0-max(dot(N,V),0.0),2.0); vec4 c=shade(s,G); c.rgb+=filmLight(s); float nv=max(dot(N,V),0.0),vis; vec3 bo; giAt(vP,G,vis,bo);
 if(k==0){ float d=dot(N,uSun); c.rgb+=alb*vec3(.90,.36,.20)*uSunCol*sunShadow(vP,normalize(G+uSun*.6))*smoothstep(-.35,.05,d)*(1.0-smoothstep(.02,.40,d))*.018; c.rgb+=irr(N)*vis*ao*.030*pow(1.0-nv,3.0); }
 if(k==1){ vec3 t=normalize(cross(G,cross(vec3(0,1,0),G)+1e-4)),H=normalize(uSun+V); float a=dot(t,H); c.rgb+=(uSunCol*sunShadow(vP,G)*.05*pow(sqrt(max(0.0,1.0-a*a)),46.0)+irr(N)*vis*.05*pow(sqrt(max(0.0,1.0-dot(t,V)*dot(t,V))),8.0)*(1.0-nv))*(.15+alb)*ao; }
 if(wv==1||wv==2) c.rgb+=irr(N)*vis*ao*(.018+.06*alb)*pow(1.0-nv,3.0);
 if(lie>0.0) c.rgb=shine(c.rgb,W,V,vP,G,lie,ao*sat(vis*1.6+.12));
 emit(c,N,s.rough,velOf(vC0,vC1),1.0); }`.replaceAll('uFold', 'fold').replace('uniform sampler2D tC', 'uniform float fold; uniform sampler2D tC');
// clear glass goes over the finished picture: sky and sun on it, a little grey where it is thick
const GLASS = /* glsl */`in vec3 vP,vN,vR,vRn; in vec2 vU,vO; in vec4 vC0,vC1; flat in int vK,vB; uniform sampler2D tFx,tNoise; uniform float uFade; out vec4 o; ${SOAK} void main(){ vec3 V=normalize(cameraPosition-vP),N=normalize(vN),W=N; float wet=0.0; if(uSoak>0.0){ vec2 w=beads(vR,vRn); W=bump(vP,N,uSoak*(.0006*w.x+.0005*w.y)); wet=uSoak*max(w.x,w.y*.6); } float z=texture(tFx,gl_FragCoord.xy*uRes.zw).r*2.0-1.0,d=uProj[3][2]/(z+uProj[2][2]); if(d<gl_FragCoord.w*0.0+1.0/gl_FragCoord.w-.004) discard; float nv=max(dot(N,V),0.0),F=.04+.96*pow(1.0-max(dot(W,V),0.0),5.0),vis; vec3 b; giAt(vP,N,vis,b); vec3 c=envSample(reflect(-V,W),.03)*F*sat(vis*1.6+.12); float n=max(dot(W,normalize(uSun+V)),0.0); c+=uSunCol*sunShadow(vP,N)*F*.10*D_GGX(n,.012); float a=F*.9+.05+.22*pow(1.0-nv,3.0)+.10*wet; c+=vec3(.016,.017,.018)*a*irr(N); o=vec4(c,a)*(1.0-uFade); }`;
export class Figure extends Body {
  constructor(P, pack, sheets, hero) { const v = () => Array.from({ length: 20 }, () => new THREE.Vector4()), t = (im, srgb) => { const x = new THREE.Texture(im); x.flipY = false; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = P.lean ? 2 : 8; x.needsUpdate = true; x.onUpdate = shed; return { value: x }; }, flat = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); flat.needsUpdate = true;
    super(P, { uMA: { value: v() }, uMB: { value: v() }, uGlow: { value: new THREE.Vector3() }, uInk: { value: new THREE.Vector3() }, uHot: { value: 1 }, uDry: { value: 99 }, fold: { value: 1 }, tC: t(sheets[0], true), tF: sheets[1] ? t(sheets[1]) : { value: flat } }); this.hero = hero; this.at = pack.meta.at; const g = new THREE.BufferGeometry(), at = (n, a, s, nz) => g.setAttribute(n, new THREE.BufferAttribute(a, s, nz)); at('position', pack.P, 4); at('normal', pack.N, 4, true); at('uv', pack.U, 2, true); at('aJ', pack.J, 4); at('aW', pack.W, 4, true); g.setIndex(new THREE.BufferAttribute(pack.I, 1)); const { near, far, glass, ...rest } = pack.meta.draw, part = r => { const q = new THREE.BufferGeometry(); q.attributes = g.attributes; q.index = g.index; q.setDrawRange(...r); return q; };
    const m = surface({ vs: VS, fs: FS, uniforms: this.un, side: THREE.DoubleSide }), put = (s, r, k) => { const o = new THREE.Mesh(part(r), k); o.frustumCulled = false; o.layers.enable(1); s.add(o); this.meshes.push(o); return o; }; put(P.scene, P.lean ? far : near, m.main); put(P.shadow, far, m.shadow); this.parts = {}; for (const k in rest) this.parts[k] = [put(P.scene, rest[k], m.main), put(P.shadow, rest[k], m.shadow)]; this.hid = {}; this.show('held', false);
    if (glass) this.un.uDry.value = pack.I.subarray(glass[0], glass[0] + glass[1]).reduce((y, i) => Math.min(y, pack.P[i * 4 + 1]), 1e9) / 15000; if (glass) put(P.fx, glass, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HEAD + 'uniform mat4 viewMatrix,projectionMatrix; uniform vec3 cameraPosition;\n' + VS + '\nvoid main(){ gl_Position=projectionMatrix*viewMatrix*vec4(place(),1.0); }', fragmentShader: HEAD + 'uniform vec3 cameraPosition;\n' + SKYFN + LIGHT + GLASS, uniforms: { ...U, ...this.un, tFx: P.fxDepth }, defines: { ...DEF, MAINPASS: 1 }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })).renderOrder = -1; if (pack.meta.dress.length) this.dress = new Cloth(P, this, pack.meta.dress, pack.meta.hull, FS, this.un); this.un.fold.value = sheets[1] ? .18 : .6; }
  setSuit(i) { const s = this.hero.suits[i] ?? this.hero.suits[0], u = this.un; STUFF.forEach((k, n) => { const [c, r, ...m] = stuffOf(s, k); u.uMA.value[n].set(...lin(c), r); u.uMB.value[n].set(...m); }); u.uGlow.value.set(...lin(s.glow)); u.uInk.value.set(...lin(s.ink)); }
  // parts such as a weapon in the hand
  show(k, on) { this.hid[k] = !on; for (const o of this.parts[k] ?? []) o.visible = on && this.seen !== false; } setVisible(v) { this.seen = v; super.setVisible(v); if (v) for (const k in this.hid) this.show(k, !this.hid[k]); }
  // a named spot on the outfit, in the world
  spot(n, o) { return this.point(...this.at[n], o); }
  update(M, pos, q, dt, wind) { if (this.first && this.dress) this.dress.fresh = true; super.update(M, pos, q, dt, wind); this.dress?.update(dt, pos, wind, this.floor ?? -99, this.bed); } cloth() { }
}
