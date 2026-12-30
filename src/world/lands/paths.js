// Footpaths, trodden yards and cart tracks in the open country. Whoever builds there pushes them into country.paths while the land is made:
// { p: [[x, z], ...], w: metres wide, k: 0 trodden earth (up to .45: damp and darker, for soil in the shade), 1 gravel, 2 sand, 3 two ruts with grass between them, 4 nothing is drawn: a floor, a bed or a pool of somebody's own lies there, and no grass must look through it }. A single point is a round place, w metres across. Hundreds of them, coarser and few meshes: on: 1 while the next one belongs to the same mesh, 0 for the last of them. Those are for level ground, and small plants keep off them by the plots alone.
// They lie on the very triangles the ground is drawn with; their edges break up into crumbs and pebbles by the relief of the photographs, and grass grows right up to them,
// because the same strips are stamped into its small map (flora.js). Small plants, stones and fallen trunks keep off, too (on). Trees and bushes are kept off with country.plots.push([x, z, r, 1]).
import * as THREE from 'three';
import { U, DEF, HEAD } from '../../render/glsl.js';
import { surface } from '../../render/mats.js';
import { hash2, lerp } from '../../core/util.js';
import { SPAN } from './geo.js';
import { HGT } from './land.js';
const REACH = 1100, PART = 60, { hypot, min, max, round, ceil, floor, cos, sin, PI } = Math; // how far one sees a path; pieces of it, in metres
// aP: x, z, metres to the side of the middle, half the width. aK: metres along, kind, which path (two that cross lie on top of each other)
const IN = 'in vec4 aP; in vec3 aK; out vec4 vW;';
const EDGE = 'bool ruts(){ return vW.w>2.5&&vW.w<3.5; } float edge(){ float a=abs(vW.x); return ruts()?.42-abs(a-.74):vW.y-a; }'; // metres from here to where the path ends
const VS = HGT + IN + /* glsl */`uniform float uCell; out vec3 vP,vN;
// the height of the ground as it is drawn: the triangles of the patches in land.js, not the curve they follow
vec3 facet(vec2 p,float d){ float c=uCell*exp2(max(0.0,ceil(log2(d/260.0)))); vec2 g=(p-uLd.xy)/c,i=floor(g),f=g-i,o=uLd.xy; vec3 b=land(o+(i+vec2(1,0))*c,d),e=land(o+(i+vec2(0,1))*c,d),a;
 if(f.x+f.y<1.0){ a=land(o+i*c,d); return a+(b-a)*f.x+(e-a)*f.y; } a=land(o+(i+1.0)*c,d); return a+(e-a)*(1.0-f.x)+(b-a)*(1.0-f.y); }
vec3 place(){ float d=length(vec3(aP.x-uCam.x,uCty.w,aP.y-uCam.z)); vW=vec4(aP.zw,aK.xy); vP=vN=vec3(0); if(d>${REACH}.0) return vec3(0,-1e4,0); vec3 h=facet(aP.xy,d); vP=vec3(aP.x,h.x,aP.y); vN=normalize(vec3(-h.y,1.0,-h.z));
 vec3 e=uCam-vP; float l=length(e); return vP+e*min(.5,(.02+aK.z*.0015)/l+.0015+.02*smoothstep(170.0,300.0,l)); } // a hand's breadth nearer to the eye, along the line of sight
`;
const FS = 'in vec3 vP,vN; in vec4 vW; ' + EDGE + /* glsl */`
uniform sampler2D tNoise,tLM; uniform sampler2DArray tLC,tGC,tGN; uniform vec3 uMean[14]; uniform vec4 uYard; // the colour of trodden earth in this land, and how much of it (LAYOUT.yard)
void tap(int l,vec2 p,float s,out vec3 c,out vec3 n){ vec3 q=vec3(p/s,l); vec2 a=dFdx(p)/s,b=dFdy(p)/s; c=textureGrad(tGC,q,a,b).rgb; n=textureGrad(tGN,q,a,b).rgb; n.xy=n.xy*2.0-1.0; }
void main(){ vec2 p=vP.xz; vec3 V=uCam-vP,N=normalize(vN); float d=length(V),e=edge(); V/=d; vec4 a=texture(tNoise,p/9.0),b=texture(tNoise,p/2.3); bool sand=vW.w>1.5&&vW.w<2.5; int l=sand?3:11;
 vec3 c,n,g,m; tap(l,p,1.9,c,n); tap(12,p+vec2(7.3,3.1),1.5,g,m); float h=luma(c)/luma(uMean[l]),q=luma(g)/luma(uMean[12]);
 float cov=e/.42+(a.g-.5)*1.5+(b.r-.5)*1.7+(h-1.0)*.6+(texture(tNoise,p/.53).b-.5)*1.5*smoothstep(50.0,12.0,d); /* the edge crumbles */ if(cov<.5+(ign(gl_FragCoord.xy)-.5)*min(.9,.12+d*.012)) discard;
 // feet go in the middle: it is lighter, smoother and dry; loose stones roll to the edges
 float mid=smoothstep(.1,.65,e/(vW.w>2.5?.4:vW.y)),w=vW.w>.5&&vW.w<1.5?.35+.5*smoothstep(.3,.6,b.g)+.3*(1.0-mid):smoothstep(.60,.80,b.g)*.55+.28*(1.0-mid); float A=(1.0-w)*(.05+h*h),B=w*(.05+q*q),k=B/(A+B);
 vec3 al=mix(sand?c:mix(vec3(luma(c)),c,.5)*vec3(1.12,1.0,.86),g*vec3(.62,.60,.56),k),ph=textureLod(tLC,vec3(ldM(p),0),2.0).rgb; { float g=smoothstep(.0,.25,(ph.g-ph.r)/(ph.g+.004)); ph.b=min(ph.b,mix(ph.b,.44*ph.g,g)); ph.r=max(ph.r,.64*ph.g*g); } /* no plant is teal: as in earth.js */ al*=(.86+.28*a.r)*mix(.80,1.12,mid); { float mud=vW.w<.5?vW.w*2.0:0.0,wd=max(smoothstep(.04,.32,texture(tLM,ldM(p)).r),mud); al*=(1.0-.58*wd*(sand?0.0:1.0-.40*k))*mix(vec3(1),vec3(.70,.57,.41),mud); ph=mix(ph,luma(ph)*vec3(1.25,1.0,.70),wd*.8); } /* in a wood it is damp and dark, and where k says so */ al=mix(al,ph*luma(al)/max(luma(ph),.01),.22); al=mix(mix(ph*.5,al*.62,.5),al,smoothstep(.5,1.6,cov)); /* turf and soil at the rim, both darker than what is trodden */ if(vW.w<.01||vW.w>2.5) al=mix(al,uYard.rgb*luma(al)/max(luma(uYard.rgb),.01),uYard.a*(1.0-.7*k)); // the colour of the land
 vec3 t=mix(n,m,k),Ns=normalize(N+vec3(t.x,0,-t.y)*mix(1.0,.6,mid)); float ro=t.z,wet=.75*uWet*uWet,pool=smoothstep(.44,.32,a.r+.12*(h-1.0))*mid*sat(uWet*1.3-.3); al*=mix(1.0,.55,max(wet,pool)); ro=mix(mix(ro,.36,wet*.8),.05,pool); Ns=normalize(mix(Ns,N,pool));
 Surf s=surf(vP,Ns,V); s.alb=min(al,vec3(.8)); s.rough=clamp(ro,.05,1.0); s.spec=mix(.025,.04,max(wet,pool)); emit(shade(s,N),Ns,s.rough,vec2(0),0.0); }`;

export class Paths {
  constructor(P, land, list) { const R = { P: [], K: [], I: [] }, parts = this.parts = [], near = this.near = new Map(); let D = R, shown = true;
    for (const { p, w, on } of list) if (on === undefined) p.forEach((a, i) => { const c = p[i + 1]; if (!c && i) return; const [x, z] = a, [u, v] = c ?? a, r = w / 2 + 3; for (let j = floor((min(z, v) - r) / 8); j <= floor((max(z, v) + r) / 8); j++) for (let k = floor((min(x, u) - r) / 8); k <= floor((max(x, u) + r) / 8); k++) { const n = j * 8192 + k, l = near.get(n); l ? l.push([x, z, u - x, v - z, w / 2]) : near.set(n, [[x, z, u - x, v - z, w / 2]]); } });
    this.map = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const m = surface({ vs: VS, fs: FS, uniforms: { ...land.un, uCell: { value: SPAN / 128 / (P.lean ? 32 : 64) } } }).main, stamp = this.stampM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, uGm: { value: new THREE.Vector4() } }, defines: DEF,
      vertexShader: HEAD + IN + 'uniform vec4 uGm; void main(){ vW=vec4(aP.zw,aK.xy); gl_Position=vec4((aP.xy-uGm.xy)/uGm.z*2.0-1.0,0.0,1.0); }', fragmentShader: HEAD + 'in vec4 vW; layout(location=0) out vec4 o; layout(location=1) out vec4 oF; ' + EDGE + 'void main(){ oF=vec4(0); /* what is sown there stays as it is */ o=vec4(0,0,0,max(smoothstep(.0,.35,edge()),ruts()&&abs(vW.x)<.74?.45:0.0)); }',
      side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    const close = () => { const n = D.P.length / 4; if (!n) return; const g = new THREE.BufferGeometry(); g.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(D.P), 4)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(D.K), 3)); g.setIndex(D.I); let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
      for (let i = 0; i < n; i++) { const x = D.P[i * 4], z = D.P[i * 4 + 1]; a = min(a, x); b = min(b, z); c = max(c, x); d = max(d, z); } const x = (a + c) / 2, z = (b + d) / 2, r = hypot(c - a, d - b) / 2; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, land.h(x, z), z), r + 25);
      const o = new THREE.Mesh(g, m), s = new THREE.Mesh(g, stamp); o.renderOrder = 7; s.frustumCulled = false; if (shown) P.scene.add(o); this.map.add(s); parts.push({ x, z, r, o, s }); D = { P: [], K: [], I: [] }; };
    const put = (x, z, a, w, l, k, i) => { D.P.push(x, z, a, w); D.K.push(l, k, i); }, wob = (i, l) => { const q = l / 3.1, j = floor(q), f = q - j; return .86 + .28 * lerp(hash2(i, j), hash2(i, j + 1), f * f * (3 - 2 * f)); };
    list.forEach(({ p, w, k = 0, on }, i) => { const o = i % 12, h = w / 2, far = h + .45; shown = k < 4;
      if (p.length < 2) { const [x, z] = p[0], few = on === undefined ? .9 : 3.5, n = max(12, round(far * 3.6 / few)), m = max(2, ceil(far / few)), b = D.P.length / 4; put(x, z, 0, h, 0, k, o); for (let j = 1; j <= m; j++) for (let e = 0; e < n; e++) { const a = e / n * 2 * PI, r = far * j / m; put(x + cos(a) * r, z + sin(a) * r, r, h * wob(i, e / n * 18.6), a * h, k, o); if (j === 1) D.I.push(b, b + 1 + (e + 1) % n, b + 1 + e); else { const q = b + 1 + (j - 1) * n, u = (e + 1) % n; D.I.push(q - n + e, q - n + u, q + e, q + e, q - n + u, q + u); } } if (!on) close(); return; }
      const L = []; for (let j = 0; j + 1 < p.length; j++) { const [a, b, c, d] = [p[max(0, j - 1)], p[j], p[j + 1], p[min(p.length - 1, j + 2)]], n = max(1, round(hypot(c[0] - b[0], c[1] - b[1]) / .85)); for (let e = 0; e < n; e++) { const t = e / n; L.push([0, 1].map(v => .5 * (2 * b[v] + (c[v] - a[v]) * t + (2 * a[v] - 5 * b[v] + 4 * c[v] - d[v]) * t * t + (3 * b[v] - a[v] - 3 * c[v] + d[v]) * t ** 3))); } } L.push(p[p.length - 1]);
      const C = max(4, ceil(far * 2 / .8)), all = L.reduce((s, q, j) => j ? s + hypot(q[0] - L[j - 1][0], q[1] - L[j - 1][1]) : 0, 0), end = l => { const t = min(1, min(l, all - l) / h); return Math.sqrt(max(0, t * (2 - t))); }; let l = 0, from = 0; L.forEach(([x, z], j) => { const a = L[max(0, j - 1)], b = L[min(L.length - 1, j + 1)], q = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (a[1] - b[1]) / q, nz = (b[0] - a[0]) / q; if (j) l += hypot(x - a[0], z - a[1]);
        const row = () => { for (let e = 0; e <= C; e++) { const s = (e / C * 2 - 1) * far; put(x + nx * s, z + nz * s, s, h * wob(i, l) * end(l), l, k, o); } }; row(); const n = D.P.length / 4 - (C + 1) * 2; if (n >= 0) for (let e = 0; e < C; e++) D.I.push(n + e, n + e + 1, n + C + 1 + e, n + C + 1 + e, n + e + 1, n + C + 2 + e); if (l - from > PART && j < L.length - 1) { close(); from = l; row(); } }); close(); }); }
  // is (x, z) on one of them, or nearer than r (up to 3 m) to one?
  on(x, z, r = .3) { for (const [a, b, u, v, h] of this.near.get(floor(z / 8) * 8192 + floor(x / 8)) ?? []) { const q = u * u + v * v, t = q ? max(0, min(1, ((x - a) * u + (z - b) * v) / q)) : 0; if (hypot(x - a - u * t, z - b - v * t) < h + r) return true; } return false; }
  // into the map of the grass: nothing grows where people walk. M: its corner and how wide it is
  stamp(r, M) { for (const q of this.parts) q.s.visible = hypot(q.x - M.x - M.z / 2, q.z - M.y - M.z / 2) < q.r + M.z * .75; this.stampM.uniforms.uGm.value.copy(M); const a = r.autoClear; r.autoClear = false; r.render(this.map, this.cam); r.autoClear = a; }
  update(p) { for (const q of this.parts) q.o.visible = hypot(q.x - p.x, q.z - p.z) < REACH + q.r; }
}
