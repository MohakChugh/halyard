// Photographed surfaces for everything made with the prefab builder, b.scan() in prefabs.js: which picture, how large it is in life, how it lies on a thing and how it ages.
// The pictures are layers of tCol and tNor (textures.js): first those every city uses, in the order below, then up to six that belong to one city. docs/surfaces.md shows how to use and add them.

// m: metres across one picture. lie: 0 any way, 1 courses stay level, 2 boards run up the picture, 3 boards run across it.
// own: a tint gives the colour and the picture only the grain (otherwise it dyes the picture). metal: 0 to 1.
// joints: where in the picture one board ends and the next begins, so that a narrow piece shows a single one
// EVEN: without courses or joints. On a large face the picture is laid on from another place every few metres, so that nobody sees it repeat.
// SOFT: loose or grown as well, it has no edges that could be rubbed or catch the light. WOOD: where it is sawn across one sees the rings of the tree
const T = (m, lie = 0, own = 0, metal = 0, joints) => ({ m, lie, own, metal, joints }), EVEN = { even: 1 }, SOFT = { even: 1, soft: 1 }, WOOD = { tree: 1 };
export const SCAN = {
  brickRed: T(1, 1), brickMix: T(1.1, 1), brickPale: T(2, 1), ashlar: T(2.4, 1, 1), concrete: { ...T(2.7, 1, 1), ...EVEN }, boardform: T(2, 1, 1),
  stucco: { ...T(1.8, 0, 1), ...EVEN }, stoneRough: T(3, 1, 1),
  asphalt: { ...T(3), ...EVEN }, asphaltFine: { ...T(2.1), ...EVEN }, gravel: { ...T(2), ...SOFT }, bitumen: T(3.2, 1), grass: { ...T(2), ...SOFT }, dirt: { ...T(3), ...SOFT },
  planks: { ...T(2, 2, 1, 0, [.0605, .168, .2798, .3936, .5039, .6162, .729, .8418, .9507, 1.0605]), ...WOOD },
  bark: { ...T(1, 2), ...WOOD }, rock: { ...T(2.4), ...EVEN }, rust: { ...T(1, 1, 0, .3), ...EVEN }, paintedMetal: { ...T(1, 1, 1), ...EVEN },
  corrugated: T(2.7, 1, 1, .4), granite: T(2.3, 1, 1), brickOrange: T(2.2, 1), slate: T(3, 1), tile: T(2.5, 1), shingle: T(3, 1), sandstone: T(2, 1, 1), cobble: T(2, 1),
  siding: { ...T(1.57, 3, 1, 0, [.0342, .1108, .1792, .2534, .3232, .3955, .4673, .5396, .6089, .6816, .7529, .8213, .8979, .9624, 1.0342]), ...WOOD },
  facadeTile: T(1.27, 1, 1),
};
const LIST = Object.values(SCAN), N = LIST.length;
LIST.forEach((q, i) => { q.at = i; });
// the same picture under other names. sheet: painted sheet metal, clean, in panels with a joint between them and screws along it, for air conditioning, ducts and switch boxes.
// louvre: slats of it with dark gaps
const MORE = { sheet: { ...SCAN.paintedMetal, panels: 1 }, louvre: { ...SCAN.paintedMetal, panels: 1, slats: 1 } };

// What only one city is built of, at most six each; built by tools/build-surfaces.mjs. They take the places after the ones above and are exchanged when the city changes.
// like: the surface above that is shown instead where such a thing stands in another city. file: the picture, if it is not called like the surface.
// paint: pure grey in the picture takes the tint, whatever has a colour there keeps it (rust, grout, bare lime, wood under lacquer). flakes: the more wear, the more of that shows.
// pole: anything round and thin is a single pole
const Q = (like, t, more) => ({ ...t, like, ...more }), PAINT = { paint: 1 }, FLAKES = { paint: 1, flakes: 1 };
export const OWN = {
  meridian: {
    oldplanks: Q('planks', T(1.25, 2, 1, 0, [.0205, .1626, .3135, .4561, .5967, .7397, .8779, 1.0205]), WOOD),
    seasand: Q('gravel', T(2), SOFT),
    crack: Q('rock', T(4.6, 1), { ...EVEN, file: 'seacliff' }),
    shipsteel: Q('paintedMetal', T(3.2, 1, 1), { ...FLAKES, ...EVEN }),
    verdigris: Q('paintedMetal', T(2, 1, 0, .1), EVEN),
    whitetile: Q('facadeTile', T(.9, 1, 1), PAINT),
  },
  hanlu: {
    mosaic: Q('facadeTile', T(1, 0, 1), PAINT),
    lacquer: Q('paintedMetal', T(1.2, 2, 1), FLAKES),
    bamboo: Q('planks', T(3.2, 2, 1, 0, [.0605, .0811, .1021, .1216, .1426, .1655, .187, .2095, .23, .249]), { pole: 1 }),
    crackle: Q('facadeTile', T(.8, 0, 1), PAINT),
    mossStone: Q('stoneRough', T(2, 1, 1)),
    mat: Q('planks', T(1.2, 1, 1), { soft: 1 }),
  },
  carillon: {
    drystone: Q('stoneRough', T(1.8, 1, 1)),
    flagstone: Q('cobble', T(3.2, 1, 1)),
    verdigris: Q('paintedMetal', T(2, 1, 0, .1), EVEN),
    tarred: Q('siding', T(1.6, 3, 1, 0, [.0991, .2202, .3496, .4741, .6021, .7202, .8413, .9707, 1.0991]), WOOD),
    oldoak: Q('bark', T(.8, 2, 1), WOOD),
    hedge: Q('grass', T(1.5), SOFT),
  },
  valdorne: {
    larch: Q('planks', T(1.55, 2, 1, 0, [.001, .1226, .2417, .3496, .4585, .5601, .6631, .7749, .8828, 1.001]), WOOD),
    snow: Q('stucco', T(2.5), { ...SOFT, file: 'firn' }),
    ice: Q('stucco', T(2), EVEN),
    alpstone: Q('stoneRough', T(3, 1, 1)),
    copper: Q('paintedMetal', T(2, 1, 0, .1), { ...EVEN, file: 'verdigris' }),
    fresco: Q('stucco', T(2.5, 1, 1), FLAKES),
  },
  ravipura: {
    cutstone: Q('ashlar', T(2, 1, 1), PAINT),
    mudwall: Q('stucco', T(2, 1, 1), { ...PAINT, ...EVEN }),
    limewash: Q('stucco', T(2.5, 1, 1), { ...FLAKES, ...EVEN }),
    marble: Q('stucco', T(2.5, 0, 1), EVEN),
    carved: Q('sandstone', T(.8, 1, 1), PAINT),
    saltcrust: Q('gravel', T(4), SOFT),
  },
};
let mine = OWN.meridian;
// told by whoever opens a city, before anything is built
export const surfacesOf = id => { mine = OWN[id]; };
// moss on what stands in every city: none where it hardly ever rains
export const damp = moss => mine === OWN.ravipura ? 0 : moss;
// what is known about a surface, and its layer: at
export function surfaceOf(name) {
  if (SCAN[name] || MORE[name]) return SCAN[name] || MORE[name];
  if (mine[name]) return { ...mine[name], at: N + Object.keys(mine).indexOf(name) };
  const o = Object.values(OWN).find(l => l[name]);
  if (!o) console.warn('no surface called', name);
  return SCAN[o?.[name].like ?? 'concrete'];
}

// In the shader of props.js. A pen of this kind has the layer in the last byte of vK: 64 + layer where the builder knew how the picture lies (aU: pictures along and up),
// 128 + layer where it is laid on here, from the side a face looks at most (aU: pictures per metre, a shift). vC: the tint, and how rough it is on average (0: as in the picture).
// vK.x: metal in 6 bits, 64: flakes (without paint: sheet metal), 128: the tint is the colour.
// vK.y: share of the single thing's colour in 5 bits, 32: a large face of something even, 64: paint (see above), 128: boards run up the picture (on sheet metal: slats).
// vK.z: wear and moss in 3 bits each, and in the two above them how much it stands inside a room, which props.js reads.
// vE: where on its face a place lies, -1 to 1 along both sides, and half the length of each in metres; the last one next to nothing: wood sawn across, aU counts from the heart of the tree in metres.
// The slates have one odd row, the ridge of the roof they were photographed on: it is left out
export const SCANF = /* glsl */`uniform sampler2DArray tCol,tNor; in vec4 vE;
float chroma(vec3 c){ float a=max(max(c.r,c.g),c.b); return (a-min(min(c.r,c.g),c.b))/max(a,1e-4); }
void scan(int m,vec3 tint,vec4 nz,vec4 nf,inout vec3 N,inout Surf s){
 int at=m&63,kx=int(vK.x*255.0+.5),ky=int(vK.y*255.0+.5),kz=int(vK.z*255.0+.5); bool cut=vE.w<1e-4,tin=(kx&64)>0&&(ky&64)==0; vec4 ve=cut?vE.xyzz:vE;
  float l=float(at),wear=float(kz&7)/7.0,moss=float((kz>>3)&7)/7.0,me=float(kx&63)/63.0;
 vec3 px=dFdx(vP),py=dFdy(vP),lx=dFdx(vL),ly=dFdy(vL); vec2 uv=vU,dx=dFdx(vU),dy=dFdy(vU),ex=dFdx(ve.xy),ey=dFdy(ve.xy);
 if(m>127){ vec3 g=abs(cross(lx,ly)),q=vL*vU.x+vU.y; lx*=vU.x; ly*=vU.x;
  g*=1.0+.35*(vec3(ign(gl_FragCoord.xy),ign(gl_FragCoord.yx+3.0),ign(gl_FragCoord.xy+9.0))-.5);
  if(g.y>g.x&&g.y>g.z){ uv=q.xz; dx=lx.xz; dy=ly.xz; } else if(g.x>g.z){ uv=q.zy; dx=lx.zy; dy=ly.zy; } else { uv=q.xy; dx=lx.xy; dy=ly.xy; } }
#ifndef DYN
 if(!cut) uv[ky>>7]+=fract(vI.y*7.31); /* no two things of a kind show the same place */
#endif
 if(at==${SCAN.slate.at}) uv.y=.0015+fract(uv.y*1.0728)*.9321;
 vec2 gx=dx*uMip.y,gy=dy*uMip.y,mp=(vL.xz+vL.y*vec2(.37,.61))*.043+vI.y*3.7; float far=0.0; vec2 uw=uv;
 if((ky&32)>0){ /* patches of some metres, each from another place in the picture, that melt into each other */ float f=textureLod(tNoise,mp.yx+.31,4.0).g*7.0,i=floor(f); f-=i;
  uw+=hash22(vec2(i+1.0,7.0)); uv+=hash22(vec2(i,7.0)); if(f>.8) uv=uw; else if(f>.2) far=f; }
 vec3 c=textureGrad(tCol,vec3(uv,l),gx,gy).rgb,n=textureGrad(tNor,vec3(uv,l),gx,gy).rgb;
 if(far>0.0){ vec3 c1=textureGrad(tCol,vec3(uw,l),gx,gy).rgb; float f=smoothstep(.25,.75,far-.1*clamp(dot(c-c1,vec3(1)),-.5,.5)); c=mix(c,c1,f); n=mix(n,textureGrad(tNor,vec3(uw,l),gx,gy).rgb,f); }
 vec3 mean=textureLod(tCol,vec3(.5,.5,l),99.0).rgb,nm=textureLod(tNor,vec3(.5,.5,l),99.0).rgb;
 if(cut){ /* rings of a year, and a few cracks that run out from the heart */ float r=length(vU),p=(length(dx)+length(dy))*.7; vec4 w=texture(tNoise,vU*1.7+vI.y*5.3);
  float ring=mix(pow(.5+.5*sin(r*(1.0+.3*(w.r-.5))*780.0+2.5*sin(r*95.0)+w.b*3.0),.7),.58,smoothstep(2.4,4.4,p*780.0));
  float o=atan(vU.y,vU.x)*.79577+vI.y*9.0+w.g*.22,ray=abs(fract(o)-.5)*r*1.2566,
   crack=smoothstep(.0012+p,.0,ray)*step(.62,hash11(mod(floor(o),5.0)+floor(vI.y*97.0)))*smoothstep(.004,.02,r)*min(1.0,.0025/p);
  c=mean*(.60+.62*ring)*(.84+.32*w.b)*mix(.74,1.08,smoothstep(.30,.60,r/ve.z+.2*(w.g-.5)))*(1.0-.72*crack); n=nm; }
 /* edges are round and catch the light: over 14 mm close by, over one pixel further away, where they get weaker with it */
 vec3 a=cross(py,N),b=cross(N,px); vec2 e=(1.0-abs(ve.xy))*ve.zw,fp=sqrt(ex*ex+ey*ey)*ve.zw,r0=min(vec2(.014),ve.zw*.6),r1=max(r0,fp*1.3),k=clamp(1.0-e/r1,0.0,1.0)*r0/r1; k*=k*sign(ve.xy);
 float gap=0.0; if(tin){ /* sheet metal is clean and even */ c=mix(mean,c,.15+.5*wear); n=mix(nm,n,.15+.5*wear); float w=max(fp.x,fp.y);
  if(ky>127){ /* slats, 55 mm apart: each leans outwards, the lip of the next one shades more than half of it */ float y=ve.y*ve.w/.055,o=fract(y),f=smoothstep(1.3,.5,fp.y/.055);
   gap=mix(.52,.95*smoothstep(.26,.76,o)+.25*smoothstep(.10,.0,o),f); k.y+=.34*mix(.93,smoothstep(.98,.90,o),f); }
  else if(ve.z<50.0&&min(ve.z,ve.w)>.2){ /* a joint between two panels, screws along it. Each panel lies a little differently and is a little hollow: the sky breaks in it */
   vec2 np=max(floor(ve.zw*vec2(2.2,1.5)+.5),1.0),pw=2.0*ve.zw/np,h=(ve.xy*.5+.5)*np,j=floor(h+.5),i=floor(h),d=abs(h-j)*pw,o=h*pw/.21,
    g=smoothstep(.0035+fp,vec2(0),d)*min(vec2(1),.0035/fp)*step(.5,j)*step(j,np-.5);
   k+=(vec2(hash11(i.x*17.0+i.y*5.0+vI.y*91.0),hash11(i.x*7.0+i.y*29.0+vI.y*57.0))-.5)*.05-(h-i-.5)*.05; o=(fract(o)-.5)*.21;
    gap=max(.7*max(g.x,g.y),.5*smoothstep(.0055+w,.004,min(length(vec2(d.x-.02,o.y)),length(vec2(d.y-.02,o.x))))*smoothstep(.009,.004,w)); } }
 vec3 ax=a*ex.x+b*ey.x,ay=a*ex.y+b*ey.y; ax*=inversesqrt(max(dot(ax,ax),1e-20)); ay*=inversesqrt(max(dot(ay,ay),1e-20));
 vec3 N1=normalize(N+ax*k.x+ay*k.y),t0=a*dx.x+b*dy.x,b0=a*dx.y+b*dy.y; float q=inversesqrt(max(max(dot(t0,t0),dot(b0,b0)),1e-14)); vec2 t=(n.xy-nm.xy)*2.0; N=normalize(N1+(t0*t.x+b0*t.y)*q);
 vec4 ma=texture(tNoise,mp); float g=luma(c)/luma(mean),wall=1.0-abs(N1.y); vec3 pc=vC.rgb;
#ifdef INDOORS
 if(vS.x>-.5) pc=vS.rgb;
#endif
 vec3 pen=pc*pc*mix(vec3(1),tint,float(ky&31)/31.0),al=c*pen;
 if((ky&64)>0){ /* paint: it lies on what is grey; a stain lets it through, pale ground and brick do not. How much has come off depends on the wear, and differs from place to place */
  float lo=min(c.r,min(c.g,c.b)),gm=luma(mean),ch=chroma(c),bare=smoothstep(.10,.22,ch); if(kx>127) al=mix(c-lo+pen*lo/gm,c,max(smoothstep(.70,.95,g)*bare,smoothstep(.45,.70,ch)));
  al=mix(al,kx>127?pen*1.05:pen*gm*1.05,(kx&64)>0?bare*smoothstep(-.05,.05,nz.b*.65+ma.g*.35-.27-.42*wear):0.0); }
 else if(kx>127){ vec3 r=c/mean; al=mix(pen*mix(r,vec3(g),.6),c,smoothstep(.45,.65,chroma(r))); }
 if(cut&&at==${SCAN.bark.at}) al=vec3(.40,.27,.155)*c/mean; /* under the bark it is pale */
 float ro=clamp(vC.w>0.0?n.z+vC.w-nm.z:n.z,.05,1.0);
 al*=mix((.80+.40*ma.r)*(.88+.24*nz.g),1.0,.8*me)*(1.0-gap); /* no two places are quite the same, on bare metal less so */
 float st=smoothstep(.5,.85,texture(tNoise,vec2((vL.x+vL.z)*.45+vI.y,vL.y*.035)).b)*wall; al*=1.0-.34*st*wear; /* what the rain has washed down */
 float ft=smoothstep(.75,.0,vL.y+.5*(nz.r-.5))*wear*(.35+.65*wall); al=mix(al,vec3(.085,.072,.055)*(.6+.8*nf.r),ft*.55); ro=mix(ro,.92,ft*.6);
 al*=1.0-.45*wear*smoothstep(.85,.45,g); /* dirt stays in the joints */
 float ed=min(e.x,e.y),w0=max(fp.x,fp.y),wr=min(.005+.055*wear*smoothstep(.35,.75,nf.g*.5+nz.r*.3+nf.b*.2),min(ve.z,ve.w)*.6),
  rub=smoothstep(wr+w0,wr*.3,ed)*min(1.0,wear*1.8)*clamp(.03/(w0+1e-4),0.0,1.0)*smoothstep(.22,.60,nf.g*.6+nz.r*.4);
 if(cut){ rub*=.2; if(at==${SCAN.bark.at}) al*=mix(.30,1.0,smoothstep(.003,.009+w0,ed)); } /* a log has its bark round the edge */
 al=mix(al,mix(al*1.25+.012,vec3(luma(al)*1.2+.045),.45),rub*.75); ro=mix(ro,.78,rub*.4); /* rubbed off by everybody who came past */
 if(moss>0.0){ float k=smoothstep(.62,.86,N1.y*.42+(1.0-g)*.22+ma.b*.42+nz.b*.30+moss*.54-.22); vec3 mc=vec3(.055,.075,.020)*(.45+1.1*nf.g)*(.7+.7*nz.g); al=mix(al,mc,k*.88); ro=mix(ro,.96,k);
  N=normalize(mix(N,N1+(nf.rgb-.5)*.9,k*.8)); }
 float w=.75*uWet*uWet*(.55+.45*max(N1.y,0.0)); al*=mix(1.0,.58,w*ro); ro=mix(ro,.30,w);
 s.alb=al; s.rough=ro; s.metal=me; s.N=N; }
`;
