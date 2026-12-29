// Photographed surfaces for everything made with the prefab builder (b.scan() in prefabs.js): which picture, how large it is in life, how it lies on a thing and how it ages.
// The pictures are layers of tCol and tNor (textures.js): first those every city uses, in this order, then a few of the city's own.
// Each: metres across one picture, how it lies (0 any way, 1 courses stay level, 2 boards run up the picture, 3 boards run across it), metal, own: the tint gives the colour and the picture only the grain, bump, boards across the picture and where the first one begins
const T = (m, lie = 0, own = 0, metal = 0, bump = 1, n = 0, n0 = 0) => ({ m, lie, own, metal, bump, n, n0 });
export const SCAN = {
  brickRed: T(1, 1), brickMix: T(1.1, 1), brickPale: T(2, 1), ashlar: T(2.4, 1, 1), concrete: T(2.7, 1, 1), boardform: T(2, 1, 1), stucco: T(1.8, 0, 1), stoneRough: T(3, 1, 1),
  asphalt: T(3), asphaltFine: T(2.1), gravel: T(2), bitumen: T(3.2, 1), grass: T(2), dirt: T(3), planks: T(2, 2, 1, 0, 1, 9, .06), bark: T(1, 2), rock: T(2.4), rust: T(1, 1, 0, .3), paintedMetal: T(1, 1, 1),
  corrugated: T(2.7, 1, 1, .4), granite: T(2.3, 1, 1), brickOrange: T(2.2, 1), slate: T(3, 1), tile: T(2.5, 1), shingle: T(3, 1), sandstone: T(2, 1, 1), cobble: T(2, 1), siding: T(1.57, 3, 1, 0, 1, 14, .03), facadeTile: T(1.27, 1, 1),
};
const N = Object.values(SCAN).length; Object.values(SCAN).forEach((q, i) => { q.at = i; });
// What only one city is built of, at most six each. They take the places after the ones above and are exchanged when the city changes (textures.js). like: what is shown instead where a thing made of it stands in another city
export const OWN = { meridian: {}, hanlu: {}, carillon: {}, valdorne: {}, ravipura: {} };
let mine = OWN.meridian; export const surfacesOf = id => { mine = OWN[id]; }; // told by whoever opens a city, before anything is built
export const surfaceOf = name => { if (SCAN[name]) return SCAN[name]; if (mine[name]) return { ...mine[name], at: N + Object.keys(mine).indexOf(name) }; const o = Object.values(OWN).find(l => l[name]); if (!o) console.warn('no surface called', name); return SCAN[o?.[name].like ?? 'concrete']; };
// In the shader of props.js. A pen of this kind has the layer in its last byte: 64 + layer where the builder knew how the picture lies (aU: pictures along and up), 128 + layer where it is laid on here, from the side a face looks at most (aU: pictures per metre, a shift).
// vK: metal in 7 bits and 1 for own, share of the single thing's colour, wear and moss in 3 bits each. vC: the tint, how rough it is on average (0: as in the picture)
export const SCANF = /* glsl */`uniform sampler2DArray tCol,tNor; in vec4 vE;
void scan(int m,vec3 tint,vec4 nz,vec4 nf,inout vec3 N,inout Surf s){ float l=float(m&63); int kx=int(vK.x*255.0+.5),kz=int(vK.z*255.0+.5); float wear=float(kz&7)/7.0,moss=float((kz>>3)&7)/7.0;
 vec3 px=dFdx(vP),py=dFdy(vP),lx=dFdx(vL),ly=dFdy(vL); vec2 uv=vU,dx=dFdx(vU),dy=dFdy(vU);
 if(m>127){ vec3 g=abs(cross(lx,ly)),q=vL*vU.x+vU.y; lx*=vU.x; ly*=vU.x; g*=1.0+.35*(vec3(ign(gl_FragCoord.xy),ign(gl_FragCoord.yx+3.0),ign(gl_FragCoord.xy+9.0))-.5); if(g.y>g.x&&g.y>g.z){ uv=q.xz; dx=lx.xz; dy=ly.xz; } else if(g.x>g.z){ uv=q.zy; dx=lx.zy; dy=ly.zy; } else { uv=q.xy; dx=lx.xy; dy=ly.xy; } }
 vec2 gx=dx*uMip.y,gy=dy*uMip.y; vec3 c=textureGrad(tCol,vec3(uv,l),gx,gy).rgb,n=textureGrad(tNor,vec3(uv,l),gx,gy).rgb,mean=textureLod(tCol,vec3(.5,.5,l),99.0).rgb,nm=textureLod(tNor,vec3(.5,.5,l),99.0).rgb;
 vec3 a=cross(py,N),b=cross(N,px),T=a*dx.x+b*dy.x,B=a*dx.y+b*dy.y; float q=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-14)); vec2 t=(n.xy-nm.xy)*2.0; vec3 N0=N; N=normalize(N+(T*t.x+B*t.y)*q);
 vec4 ma=texture(tNoise,(vL.xz+vL.y*vec2(.37,.61))*.043+vI.y*3.7); float g=luma(c)/luma(mean),wall=1.0-abs(N0.y); vec3 pen=vC.rgb*vC.rgb*mix(vec3(1),tint,vK.y);
 vec3 al=kx>127?pen*mix(c/mean,vec3(g),.6):c*pen; float ro=clamp(vC.w>0.0?n.z+vC.w-nm.z:n.z,.05,1.0);
 al*=(.80+.40*ma.r)*(.88+.24*nz.g); /* no two places are quite the same */
 float st=smoothstep(.5,.85,texture(tNoise,vec2((vL.x+vL.z)*.45+vI.y,vL.y*.035)).b)*wall; al*=1.0-.34*st*wear; /* what the rain has washed down */
 float ft=smoothstep(.75,.0,vL.y+.5*(nz.r-.5))*wear*(.35+.65*wall); al=mix(al,vec3(.085,.072,.055)*(.6+.8*nf.r),ft*.55); ro=mix(ro,.92,ft*.6);
 al*=1.0-.45*wear*smoothstep(.85,.45,g); /* dirt stays in the joints */
 if(moss>0.0){ float k=smoothstep(.62,.86,N0.y*.42+(1.0-g)*.22+ma.b*.42+nz.b*.30+moss*.42-.12); vec3 mc=vec3(.055,.075,.020)*(.45+1.1*nf.g)*(.7+.7*nz.g); al=mix(al,mc,k*.88); ro=mix(ro,.96,k); N=normalize(mix(N,N0+(nf.rgb-.5)*.9,k*.8)); }
 float w=.75*uWet*uWet*(.55+.45*max(N0.y,0.0)); al*=mix(1.0,.58,w*ro); ro=mix(ro,.30,w);
 s.alb=al; s.rough=ro; s.metal=float(kx&127)/127.0; s.N=N; }
`;
