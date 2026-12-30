// What grows on the ground round the camera, blade by blade: meadows in tussocks, with seed heads and flowers between them, and on farmed parcels the crop that stands there, in its rows.
// Nothing is stored: every blade grows out of its own number. A small map round the camera says how high the ground lies, how it slopes, how much grows there and what is sown.
import * as THREE from 'three'; import { U, LIGHT } from '../../render/glsl.js'; import { surface } from '../../render/mats.js'; import { mat, blit, rt } from '../../render/pass.js';
import { HGT } from './land.js'; import { PLOT, STRAW } from './earth.js'; import { NM, NW } from './geo.js';
const val = v => ({ value: v }), GN = 18, GB = 121; // clumps along the side of a block, most blocks in a ring

// the map. o: height, its two slopes, how much grows; oF: number of the crop with a number by chance behind the point (-1: none), metres across the parcel, which way it runs, metres to its edge. Number 8: reeds at the edge of a lake
const MAP = HGT + PLOT + /* glsl */`uniform sampler2D tLN,tLM,tNoise; uniform highp sampler2D tLW; uniform vec4 uGm,uLoose; uniform vec3 uSnow; layout(location=0) out vec4 o; layout(location=1) out vec4 oF;
void main(){ vec2 w=uGm.xy+vUv*uGm.z,m=ldM(w); vec4 mk=textureLod(tLM,m,0.0); float free=(textureLod(tLN,m,0.0).b*255.0-128.0)/16.0; vec3 h=land(w,0.0); vec4 ns=texture(tNoise,w/430.0),nt=texture(tNoise,(w+(ns.rg-.5)*70.0)/61.0);
 float sod=smoothstep(.90,.975,1.0/sqrt(1.0+dot(h.yz,h.yz)))*smoothstep(.47,.60,nt.g*.45+nt.a*.25+texture(tNoise,w/11.3).r*.3); // turf on level rock: as in earth.js
 float wl=texelFetch(tLW,min(ivec2(m*${NW}.0),${NW - 1}),0).r,a=(1.0-smoothstep(.35,.75,mk.r)*.72)*max(max(1.0-smoothstep(.25,.6,mk.g),.8*sod),.26*smoothstep(.55,.66,vng(w/7.3).x*.7+vng(w/2.1).x*.3)) /* on bare rock tufts in its cracks */,g=smoothstep(-.70,-.05,free)*smoothstep(.95,.75,length(h.yz));
 float snow=1.0-smoothstep(uSnow.x-uSnow.y,uSnow.x,h.x)*min(1.0,uSnow.z*1.4),reed=wl>1.5&&free>.5?smoothstep(-.55,-.25,h.x-wl)*smoothstep(.66,.40,h.x-wl)*smoothstep(.50,.57,vng(w/21.0).x*.8+vng(w/5.3).x*.2)*snow:0.0;
 g*=smoothstep(wl>1.5?wl+.04:wl+(uLoose.x>3.5?.25:.80),wl>1.5?wl+.35:wl+(uLoose.x>3.5?.75:2.0),h.x)*smoothstep(-4.2,-4.0,h.x)*snow; oF=vec4(reed>.05?8.0:-1.0,mk.r>.05?smoothstep(.08,.40,mk.r)*(.45+.55*thick(w,smoothstep(.06,.5,mk.r))):0.0,smoothstep(2.4,.5,h.x-wl),0); /* where nothing is sown: how much sky the trees keep away, how close the water is */
 if(free>1.9&&reed<.05&&h.x-wl>(uLoose.x>3.5?2.1:1.2)&&textureLod(tLM,m,3.5).a>.02&&mk.r<.46){ Plot f=plot(w); if(texelFetch(tLM,ivec2(ldM(f.mid)*${NM}.0),0).a>.5){ float t=abs(f.t); a=1.0;
  if(t<1.8) g*=smoothstep(.50,.30,t)+smoothstep(1.2,1.5,t); else if(f.e>.55) oF=vec4(floor(f.id*7.999)+.98*fract(f.id*97.31),f.u.y,atan(f.a.y,f.a.x),f.e); } }
 o=vec4(h.x-uGm.w,h.yz,max(a*g,reed)); }`;

// a blade: position.x left or right, y how far up (2: middle of a flower, 3: its rim, x is then the corner), z which blade of the clump. uGr: metres between clumps, from, to, least width by distance
// Its light is worked out at its corners, not in every point: blades cover each other many times over. vA: what comes from the sky, from around and from lamps; vB.z: how much of the sun gets there
const CORNER = LIGHT.slice(0, LIGHT.indexOf('vec2 envBRDF')).replace(/gl_FragCoord/g, 'vec4(0)') + /* glsl */`
float sunAt(vec3 P){ float g=cloudShade(P); if(uSun.y<=0.0||g<=.004) return 0.0; for(int i=0;i<3;i++){ vec4 r=uShR[i]; vec3 c=(uShM[i]*vec4(P+vec3(0,r.x*2.0,0),1.0)).xyz; if(max(max(abs(c.x),abs(c.y)),abs(c.z))<.94){ c=c*.5+.5; float s=0.0;
  for(int k=0;k<4;k++) s+=step(c.z-r.z,textureLod(tShadow,vec2(float(i)/3.0,0)+clamp(c.xy+(vec2(k&1,k>>1)-.5)*r.y*3.0,.002,.998)*vec2(1.0/3.0,1),0.0).r); return s*.25*ridge(P)*g; } } return skyline(P+vec3(0,1.2,0))*g; }
// the lamps close by, one by one as in street() of glsl.js: grass under a lamp is as bright as the path beside it
vec3 postsAt(vec3 P){ vec3 e=vec3(0); if(uNight<.01||uNite.z<=0.0) return e; GRID(P.xz) vec2 g=floor(P.xz*.125),o=P.xz-(g+.5)*8.0; ivec2 t=(ivec2(g)&63)*2+ivec2(0,int(uNite.y)); for(int i=0;i<4;i++){ vec4 l=texelFetch(tNightL,t+ivec2(i&1,i>>1),0); if(l.w<0.0) continue;
 vec3 d=vec3(l.x-o.x,l.z-P.y,l.y-o.y); float big=step(16.0,l.w),w=1.0-dot(d.xz,d.xz)/mix(210.0,420.0,big); if(w<=0.0) continue; float q=l.w-16.0*big,r2=dot(d,d)+.05; d*=inversesqrt(r2); e+=lampCol(floor(q)/15.0)*(fract(q)*2.0*w*w*mix(70.0*smoothstep(-1.0,.35,d.y),345.0*smoothstep(.10,.66,d.y),big)/(r2+.5)*(.3+.65*max(d.y,0.0))); } return e*uPow*uNight; }
vec3 skyAt(vec3 P,vec3 N){ const vec3 up=vec3(0,1,0); float v; vec3 b; giAt(P,up,v,b); vec3 l=nightLight(P,up,1.0)+postsAt(P),a=irr(N)*v+b*(1.0+.25*N.y)*(1.0-.3*v)+l;
 for(int i=0;i<uLampN;i++){ vec3 d=uLampP[i].xyz-P; float q=dot(d,d),w=uLampP[i].w,e=1.0-q*abs(w); if(e>0.0) a+=uLampC[i]*e*e/(w<0.0?1.0:1.0+q*.35)*.6; } return a+uNight*vec3(.058,.082,.138)/(1.0+9.0*luma(l))*(.3+.7*v); }
`;
const VS = CORNER + STRAW + /* glsl */`in vec3 position; out vec3 vP,vN,vC,vA,vB; out vec4 vC0,vC1; uniform sampler2D tGm,tGf,tNoise; uniform sampler2DArray tLC; uniform vec4 uGm,uGr,uGt,uFl[4],uCrop[8]; uniform float uCap; uniform vec2 uBl[${GB}];
vec3 place(){ int id=gl_InstanceID,b=id/${GN * GN},k=id-b*${GN * GN}; vec2 ic=uBl[b]+vec2(k%${GN},k/${GN}); float bl=position.z,H=min(position.y,1.0),head=max(position.y-1.0,0.0); const vec3 gone=vec3(0,-1e4,0);
 vec2 r=hash22(ic*1.31+7.0),w=(ic+r)*uGr.x; vec3 r2=hash32(ic+91.7),q=hash32(ic*1.7+bl*vec2(7.31,3.77)+uGr.x*53.0); vec2 mp=(w-uGm.xy)/uGm.z,gs=vec2(textureSize(tGf,0)); vec4 gm=textureLod(tGm,mp,0.0); ivec2 gi=ivec2(mp*gs); vec4 fd=texelFetch(tGf,gi,0);
 float d=length(vec3(w.x,uGm.w+gm.r,w.y)-uCam),dens=gm.a*smoothstep(uGr.z,uGr.z*.70,d)*(uGr.y>0.0?smoothstep(uGr.y*.62,uGr.y,d):1.0)-r2.x; if(dens<0.0) return gone;
 // what is sown here: kd as in LAYOUT (-1: meadow), K: metres between the rows
 float kd=-1.0,K=0.0,wf=1.0,soft=1.0; vec3 cc=vec3(0); if(fd.x>7.99) kd=6.0; else if(fd.x>=0.0){ vec4 c=uCrop[int(fd.x)]; kd=c.a; cc=c.rgb*(.8+.41*fract(fd.x)); K=kd<.5?0.0:kd<1.5?.76:kd<2.5?.62:kd<3.5?.24:kd<4.5?.32:.17; if(kd>1.5&&kd<2.5&&r2.y>.03) return gone; }
 float p1=smoothstep(.30,.70,textureLod(tNoise,w/23.0,0.0).g),p2=smoothstep(.28,.72,textureLod(tNoise,w/3.7,0.0).r),p3=smoothstep(.32,.68,textureLod(tNoise,w/9.1+.3,0.0).b),an=q.x*6.2832;
 float tall=kd<-.5?uGt.w*(.34+.86*q.y*q.y+.12*q.x)*(.34+.70*p1+.72*p2):kd<.5?.17*(.45+.9*q.y)*(.45+.6*p1+.5*p2):kd>5.5?1.45*(.62+.5*q.y)*(.75+.4*p2):kd<1.5?.25*(.6+.7*q.y):kd<2.5?.12:kd<3.5?.13*(.8+.4*q.y):kd<4.5?.44*(.72+.42*q.y):.80*(.84+.24*q.y); tall*=min(1.0,kd>5.5?.60+dens*3.0:.35+dens*4.0);
 if(kd>5.5){ wf=2.6; soft=.30; } else if(kd>.5){ wf=kd<1.5?6.0:kd<3.5?1.1:kd<4.5?1.5:1.7; soft=kd<1.5?1.5:kd<3.5?.15:.6; }
 vec2 dir=vec2(cos(an),sin(an)),cx=w+dir*(.12+.75*q.z)*uGr.x; if(K>0.0){ vec2 n=vec2(-sin(fd.z),cos(fd.z)); float v=fd.y+dot(cx-uGm.xy-(vec2(gi)+.5)/gs*uGm.z,n); cx+=n*((floor(v/K+.5)-v/K)*K+(q.y-.5)*K*.30); }
 vec2 fw=normalize(cx-uCam.xz+1e-4),sd=mix(vec2(-dir.y,dir.x),vec2(-fw.y,fw.x),.65); float t=uTime,gu=textureLod(tNoise,w/47.0-t*vec2(.050,.037),0.0).r;
 float bend=(.16+.85*q.z*q.z)*H*H*soft+((gu-.38)*(.9+uRain)*H*H+sin(t*2.7+r.x*6.3+bl)*.05*H)*min(soft,1.0); vec2 dh=cx-uHero.xz; float y0=uGm.w+gm.r+dot(cx-w,gm.gb),nr=smoothstep(1.0,.2,length(dh))*smoothstep(1.6,.4,abs(uHero.y-y0));
 vec2 off=(dir*.6+vec2(.8,.6)*max(gu-.2,0.0)*1.1*min(soft,1.0))*bend*tall+normalize(dh+1e-3)*nr*tall*H*.9;
 // one blade of a clump may carry something: a flower (they grow in patches) or a head of seeds
 float carries=0.0; if(bl<.5&&(kd<.5||kd>5.5)&&r2.y>.03){ carries=kd<5.5&&r2.y>1.0-uFl[0].w*(.08+3.4*p3*p3*p1)*clamp(uGr.x*3.7,.6,2.0)?1.0:r2.y<(kd>5.5?.5:kd>-.5?.05:.10+.30*p2)?2.0:0.0; tall*=carries>1.5?kd>5.5?1.12:1.55:carries>.5?1.12:1.0; } if(head>0.0&&carries<.5) return gone;
 float wd=max(.0016+.0018*q.y,uGr.w*d)*(1.0-H*.5)*wf*(carries>.5?.55:1.0); vec3 p=vec3(cx.x+off.x,0.0,cx.y+off.y); p.y=y0+dot(off,gm.gb)+tall*H*(1.0-.30*bend-.75*nr)-.02; if(head<.5) p.xz+=sd*position.x*wd;
 vN=normalize(vec3(-gm.g,1.0,-gm.b)+vec3(dir.x*.4,.0,dir.y*.4)+vec3(sd.x,0,sd.y)*position.x*.35); 
 // colour: that of the photograph, but fresh and bluish here, yellow there, and dead blades between them; dark where they come out of the ground
 vec3 ph=textureLod(tLC,vec3(ldM(w),0),1.0).rgb; { float g=smoothstep(.0,.25,(ph.g-ph.r)/(ph.g+.004)); ph.b=min(ph.b,mix(ph.b,.44*ph.g,g)); ph.r=max(ph.r,.64*ph.g*g); } /* no plant is teal: as in earth.js */ ph=straw(ph,1.0); float l=max(luma(ph),.004),lm=clamp(l,.018,uCap*luma(uLA)*1.15),wa=kd<-.5?fd.z:0.0; lm=mix(lm,max(lm,.125),wa); /* beside water the photograph shows the water */ vec3 g=mix(ph*lm/l,uGt.rgb*lm,.62+.34*wa)*(.74+.52*q.x)*mix(vec3(1.20,1.04,.74),vec3(.84,1.0,.94),p3*.6+p2*.4);
 g=mix(g,lm*vec3(2.35,1.90,1.02),.85*step(uFl[1].w-.16*(1.0-p1),q.y*.35+q.z*.65)); if(kd>5.5){ float a=smoothstep(1.0,1.2,uGt.r); g=mix(mix(vec3(.066,.098,.028),vec3(.098,.108,.036),a),vec3(.25,.195,.092),step(mix(.74,.45,a),q.z))*(.7+.6*q.x); } else if(kd>-.5) g=(kd<.5?mix(cc,mix(g,cc,.45),.25+.55*p2):cc)*(.80+.40*q.x)*(kd>4.5?mix(1.0,1.35,H):1.1); float thin=kd<-.5?smoothstep(.60,.15,gm.a):0.0; g=mix(g,lm*vec3(2.10,1.72,1.0),.6*thin); vC=g*mix(mix(mix(.34,.86,thin),1.52,H),1.02,smoothstep(20.0,64.0,d)*.85); /* where it grows thinly it is dry, and no blade shades the next */
 if(head>.5){ float a=position.x*1.0472,rim=step(1.5,head); if(carries<1.5){ float s=max(.010+.010*r2.z,d*uGr.w*1.5); vec3 n=normalize(vec3(r.x-.5,.75,r.y-.5)+.55*normalize(uCam-p)),u=normalize(cross(n,vec3(0,0,1))),v=cross(n,u);
   p+=(u*cos(a)+v*sin(a))*s*rim; vN=n; vec3 fc=uFl[int(r.y*3.999)].rgb; vC=rim>.5?fc*.72:(fc.r>.8&&fc.b<.5?vec3(.50,.22,.02):vec3(.60,.42,.05)); }
  else { p+=vec3(sd.x,0,sd.y)*cos(a)*max(kd>5.5?.013:.0036,d*uGr.w*.8)*rim+(vec3(off.x,0,off.y)*.9+vec3(0,tall,0))*(kd>5.5?.06:.13)*(sin(a)*rim+.6); vC=kd>5.5?vec3(.075,.045,.022)*(.7+.6*q.x):lm*vec3(2.5,1.95,1.15)*(.8+.4*q.x); } }
 vP=p; vN=normalize(vN); vA=skyAt(p,vN)*(fd.x<0.0?1.0-.62*fd.y:1.0); vB=vec3(mix(H,1.0,.6*thin),step(.5,head),sunAt(p+vec3(0,.05,0))); vC0=uVP*vec4(p,1); vec2 bk=dir*.6*cos(t*2.7+r.x*6.3+bl)*.135*H*tall*uDt*min(soft,1.0); vC1=uPrevVP*vec4(p-vec3(bk.x,0,bk.y),1); return vP; }`;
const FS = /* glsl */`in vec3 vP,vN,vC,vA,vB; in vec4 vC0,vC1; void main(){ vec3 V=normalize(uCam-vP),N=normalize(vN),H=normalize(uSun+V); float nl=dot(N,uSun),np=max(nl,0.0),nv=max(dot(N,V),.02),ao=.30+.70*vB.x,gl=.55*(1.0-vB.y); vec2 ab=envBRDF(.55,nv);
 vec3 dm=mix(vC,vec3(luma(vC)),.62*uNight),am=vA/PI*ao*(vC+gl*ao*(.022*ab.x+ab.y)); float F=gl*(.022+.978*pow(1.0-max(dot(V,H),0.0),5.0));
 vec3 c=am+uSunCol*vB.z*(.50+.50*vB.x)*gapAt(vP)*(dm/PI*(np*(1.0-F)+.55*max(0.0,.35-.65*nl))+F*np*D_GGX(max(dot(N,H),0.0),.3)*V_Smith(nv,np,.3)); emit(vec4(c,luma(am)/max(luma(c),1e-5)),N,.55,velOf(vC0,vC1),distance(vP,uCam)<20.0?.65:.75); }`;

export class Meadow {
  // kind: { h: height in metres, tint, fl: colours of its flowers, share: how many, dead: the smaller, the more dead blades }
  constructor(P, land, kind, lean) { this.P = P; this.land = land; const u = land.un, reach = this.reach = lean ? 15 : 70; u.uGk.value = reach; this.box = new THREE.Box3();
    this.size = (reach + 5) * 2; this.map = rt(lean ? 256 : 512, lean ? 256 : 512, { count: 2 }); this.at = val(new THREE.Vector4(1e9, 0, this.size, 0)); this.map.textures[1].minFilter = this.map.textures[1].magFilter = THREE.NearestFilter;
    this.draw = mat(MAP, { tLH: u.tLH, tLW: u.tLW, tLM: u.tLM, tLN: u.tLN, uSnow: u.uSnow, uFarm: u.uFarm, uLoose: u.uLoose, uGm: this.at, tNoise: U.tNoise });
    // metres between clumps, from, to, width by distance, blades in a clump, are they bent, blocks along a side
    this.rings = (lean ? [[.26, 0, 15, .0012, 7, 0, 7]] : [[.16, 0, 9, .0007, 10, 1, 7], [.30, 9, 27, .0009, 11, 0, 11], [.80, 27, 70, .0010, 14, 0, 11]]).map(([c, a, b, k, m, bent, n]) => {
      const g = new THREE.InstancedBufferGeometry(), v = [], x = [], bl = Array.from({ length: GB }, () => new THREE.Vector2());
      for (let j = 0; j < m; j++) { const i = v.length / 3; if (bent) { v.push(-1, 0, j, 1, 0, j, -1, .55, j, 1, .55, j, 0, 1, j); x.push(i, i + 1, i + 3, i, i + 3, i + 2, i + 2, i + 3, i + 4); } else { v.push(-1, 0, j, 1, 0, j, 0, 1, j); x.push(i, i + 1, i + 2); } }
      { const i = v.length / 3; if (b < 30 && !lean) { v.push(0, 2, 0); for (let e = 0; e < 6; e++) { v.push(e - .37, 3, 0, e + .37, 3, 0); x.push(i, i + 1 + 2 * e, i + 2 + 2 * e); } } else { for (const e of [0, 2, 3, 5]) v.push(e, 3, 0); x.push(i, i + 1, i + 2, i, i + 2, i + 3); } } // the head
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setIndex(x); g.instanceCount = 0;
      const s = surface({ vs: VS, fs: FS, side: THREE.DoubleSide, uniforms: { tGm: val(this.map.textures[0]), tGf: val(this.map.textures[1]), uGm: this.at, tLC: u.tLC, uCap: u.uCap, uCrop: u.uCrop, uGr: val(new THREE.Vector4(c, a, b, k)), uGt: val(new THREE.Vector4(...kind.tint, kind.h)),
        uFl: val([0, 1, 2, 3].map(i => new THREE.Vector4(...kind.fl[i % kind.fl.length], i === 1 ? kind.dead : kind.share))), uBl: val(bl) } }), o = new THREE.Mesh(g, s.main); o.frustumCulled = false; o.renderOrder = 6; P.scene.add(o); return { g, o, c, a, b, n, bl, d: new Float32Array(GB + 1) }; }); }
  // fr: what the camera sees. The map is drawn anew when the camera has come five metres. ways: the strips beside the roads (ways.js), where it grows, too. trod: the footpaths (paths.js), where nothing does
  update(p, fr, ways, trod) { trod?.update(p); const { box, land, at: { value: M } } = this, alt = U.uCty.value.w, S = this.size;
    if (alt * .6 < this.reach && Math.max(Math.abs(M.x + S / 2 - p.x), Math.abs(M.y + S / 2 - p.z)) > 4.5) { const r = this.P.r, old = r.getRenderTarget(); M.set(Math.round(p.x - S / 2), Math.round(p.z - S / 2), S, Math.round(land.h(p.x, p.z))); blit(r, this.draw, this.map); ways?.stamp(r, M); trod?.stamp(r, M); r.setRenderTarget(old); }
    for (const G of this.rings) { let n = 0; const w = G.c * GN, i0 = Math.floor(p.x / w) - (G.n >> 1), j0 = Math.floor(p.z / w) - (G.n >> 1);
      if (alt * .6 < G.b) for (let j = 0; j < G.n; j++) for (let i = 0; i < G.n; i++) { const x = (i0 + i) * w, z = (j0 + j) * w, ax = Math.abs(x + w / 2 - p.x), az = Math.abs(z + w / 2 - p.z), e = Math.max(ax - w / 2, 0) ** 2 + Math.max(az - w / 2, 0) ** 2, d = ax * ax + az * az;
        if (e > G.b * G.b || (ax + w / 2) ** 2 + (az + w / 2) ** 2 < (G.a * .62) ** 2) continue; const q = w / 4; if (Math.max(land.clear(x + q, z + q), land.clear(x + q * 3, z + q), land.clear(x + q, z + q * 3), land.clear(x + q * 3, z + q * 3)) < -2.6 - w * .354) continue; /* no free ground anywhere on it, as in the middle of a town */ const y = land.h(x + w / 2, z + w / 2); box.min.set(x - .3, y - w * .5, z - .3); box.max.set(x + w + .3, y + w * .5 + 1, z + w + .3); if (!fr.intersectsBox(box)) continue;
        let k = n++; for (; k && G.d[k - 1] > d; k--) { G.d[k] = G.d[k - 1]; G.bl[k].copy(G.bl[k - 1]); } G.d[k] = d; G.bl[k].set((i0 + i) * GN, (j0 + j) * GN); } // the nearest first: what they hide need not be coloured in
      G.g.instanceCount = n * GN * GN; G.o.visible = n > 0; } }
}
