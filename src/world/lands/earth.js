// What the ground of a land looks like. Close up it is a scan of whatever lies there; seen from the air it is a scan that was itself taken from the air, 80 m of it in one picture;
// on level ground lie the parcels of farmers; and where trees are too far away to be drawn one by one, the ground wears the woods as they look from above (tools/build-canopy.mjs).
import { hash2, clamp } from '../../core/util.js'; import { SPAN, NM, NW } from './geo.js'; import { SAND } from '../../render/sand.js'; import { FACE } from '../../render/waves.js';

// the pictures, the same places in the row for every land: 0 grass, 1 floor of the woods, 2 dry grass, 3 sand, 4 loose stones, 5 rock close up, 6 steep ground from the air, 7 snow, 8 bark,
// 9 open ground from the air where it is green, 10 woods from the air, 11 soil, 12 pebbles, 13 open ground where it is dry
const ROW = (floor, rock, steep, dry, id) => ['grass', floor, 'straw', 'sand', 'scree', rock, steep, 'snow', 'bark', 'down', 'crowns_' + id, 'dirt', 'gravel', dry];
export const GROUND = { hanlu: ROW('mould', 'crack', 'fell', 'fell', 'hanlu'), carillon: ROW('autumn', 'crack', 'fell', 'fell', 'carillon'), valdorne: ROW('needles', 'crack', 'crag', 'fell', 'valdorne'),
  ravipura: ROW('litter', 'crack', 'slabs', 'stony', 'ravipura'),
  meridian: [, , , , , 'cliff', 'crag', , , 'down', 'crowns_hanlu', , , 'fell'] }; // only what the hills on the horizon need (horizon.js)

// how it is laid out. air: metres in the picture of open ground, of steep ground, how much of a slope is overgrown, metres in the picture of the woods
// aer: how thick the haze is on a clear day (a city: 1), how blue the distance
// cap: how many times brighter than usual the photograph may show open ground. farm: metres across a region of parcels, how wide a parcel is (1: 38 to 84 m), share of borders with a hedge, share of the level ground that is farmed; steep: farmed up to this slope; top: up to this height. wood: colour of what lies under the trees, how much moss there is; fall: how many leaves lie about one by one, how colourful
// crops: red, green, blue, kind (0 hay, 1 rows of leaves, 2 ploughed, 3 stubble, 4 rice, 5 corn)
export const LAYOUT = {
  hanlu: { fall: [0, 0], cap: 1.05, wood: [.064, .046, .027, .35], air: [84, 78, 1, 128], farm: [360, .5, .3, .62], aer: [.62, 1.1], steep: .15, top: 140, crops: [[.050, .112, .020, 4], [.150, .148, .034, 4], [.040, .084, .020, 1], [.060, .122, .024, 4], [.070, .100, .030, 0], [.056, .092, .026, 1], [.105, .074, .045, 2], [.054, .116, .022, 4]] },
  carillon: { fall: [.42, 1], cap: 1.9, wood: [.070, .055, .028, .75], air: [80, 74, .55, 128], farm: [560, 1, .75, .74], aer: [.40, 1.3], steep: .13, top: 210, crops: [[.052, .092, .020, 0], [.104, .116, .044, 0], [.225, .170, .082, 3], [.068, .048, .033, 2], [.044, .092, .018, 5], [.080, .100, .031, 0], [.215, .165, .070, 5], [.064, .092, .028, 0]] },
  valdorne: { fall: [.16, .6], cap: 1.4, wood: [.058, .042, .027, .55], air: [88, 62, .45, 128], farm: [600, 1.1, .35, .92], aer: [.34, 1.4], steep: .10, top: 700, crops: [[.054, .104, .021, 0], [.096, .140, .038, 0], [.032, .070, .017, 1], [.232, .180, .085, 3], [.250, .195, .076, 5], [.082, .058, .038, 2], [.066, .110, .027, 0], [.076, .106, .033, 0]] },
  // wild: what people visit there (more/ravipura_land.js): the well, the dunes, the lake, the sundials, the fair, the banyan, the quarry, the potters' village
  ravipura: { fall: [.30, .12], cap: 2.1, wood: [.080, .062, .036, .12], air: [80, 82, .12, 128], farm: [520, .8, .4, .55], wild: [[-1010, -5090, 190], [-3650, -8330, 480], [5680, 1440, 440], [4850, -4450, 130], [-92, 2904, 68], [-28, 2900, 28], [8, 2900, 28], [36, 2900, 24], [-2850, -1700, 110, 34, .8], [2486, -2420, 210], [-4950, -600, 60]], yard: [.38, .235, .135, .8], aer: [.60, .8], steep: .09, top: 200, crops: [[.340, .275, .032, 5], [.062, .110, .023, 5], [.250, .178, .092, 2], [.142, .122, .044, 1], [.195, .122, .064, 2], [.290, .218, .118, 3], [.078, .116, .029, 5], [.232, .164, .083, 2]] },
};

// ---- numbers by chance, and a smooth hill and dale made of them (height, and its two slopes)
export const VNG = /* glsl */`float ih(ivec2 p){ uint h=uint(p.x)*374761393u+uint(p.y)*668265263u; h=(h^(h>>13u))*1274126177u; h^=h>>16u; return float(h)/4294967296.0; }
vec3 vng(vec2 p){ vec2 i=floor(p),f=p-i,u=f*f*(3.0-2.0*f),du=6.0*f*(1.0-f); ivec2 q=ivec2(i); float a=ih(q),b=ih(q+ivec2(1,0)),c=ih(q+ivec2(0,1)),d=ih(q+ivec2(1,1)),x=mix(a,b,u.x),y=mix(c,d,u.x);
 return vec3(mix(x,y,u.y),mix(b-a,d-c,u.y)*du.x,(y-x)*du.y); }
`;
export const WATER = /* glsl */`
uniform highp sampler2D tLW; uniform vec3 uBack,uEat; uniform vec4 uDam,uDamC;
float lvl(vec2 p){ vec2 m=ldM(p)*${NW}.0; float w=texelFetch(tLW,min(ivec2(m),${NW - 1}),0).r; if(uDam.w>0.0&&w>uDamC.z&&length(p-uDamC.xy)<uDam.w&&dot(p,uDam.xy)<uDam.z) return -1e4; return w; }
vec3 tone(vec3 alb,float sh){ return alb/PI*(irr(vec3(0,1,0))+uSunCol*sh*max(uSun.y,0.0)); }
`;
// waves run up the beach and back, each stretch of it in its own time. x: how much higher than usual the water stands here now, y: how high it comes at most, z: how long ago it was up there last (0 just now, 1 it comes again)
export const SWASH = /* glsl */`uniform float uCalm;
vec3 swash(vec2 p,float w){ float b=uSea.x*mix(.22,1.0,smoothstep(-150.0,150.0,p.y-uCalm))*smoothstep(6.0,1.0,w),A=b*.50,q=fract(uTime/(4.4+7.0*b)+.42*sin(p.x*.021+1.4*sin(p.y*.012))+.38*sin(p.y*.025-.8*sin(p.x*.018)));
 float r=q<.30?sin(q*5.236):cos((q-.30)*2.244); return vec3(A*r*r-.12*A,A,q<.30?0.0:(q-.30)/.70); }
`;

// ---- farmland. Regions with straight sides, each cut its own way into strips and those into parcels. The same twice: for the eye here, for hedges and trees in plot() below
// u: metres along and across the parcel, sz: its length and width, mid: its middle, a: which way it runs; e: metres to its edge, t: to the track round the region, h: to a hedge; id: a number by chance
export const PLOT = /* glsl */`
uniform vec4 uFarm; struct Plot{ vec2 u,sz,mid,a; float e,t,h,id; };
Plot plot(vec2 p0){ vec3 wv=vng(p0/83.0); vec2 p=p0+(wv.x-.5)*vec2(9.0,-7.0),g=p/uFarm.x,i=floor(g),o1=vec2(9),o2=vec2(9); ivec2 c0=ivec2(0); float A=99.0,B=99.0;
 for(int k=0;k<9;k++){ ivec2 c=ivec2(i)+ivec2(k%3-1,k/3-1); vec2 o=vec2(c)+.15+.7*vec2(ih(c+ivec2(911,-37)),ih(c+ivec2(-53,613)))-g; float l=dot(o,o);
  if(l<A){ B=A; o2=o1; A=l; o1=o; c0=c; } else if(l<B){ B=l; o2=o; } }
 Plot f; f.t=dot(.5*(o1+o2),normalize(o2-o1))*uFarm.x; float r=ih(c0+ivec2(77,5))*3.14159; f.a=vec2(cos(r),sin(r)); vec2 b=vec2(-f.a.y,f.a.x),q=-o1*uFarm.x; float W=mix(38.0,84.0,ih(c0+ivec2(19,43)))*uFarm.y;
 float x=dot(q,f.a),y=dot(q,b),k=floor(y/W); ivec2 s=c0*31+ivec2(int(k)*17,int(k)*5); float L=mix(110.0,250.0,ih(s))*uFarm.y,sh=ih(s+9)*L,j=floor((x+sh)/L); f.u=vec2(x+sh-j*L,y-k*W); f.sz=vec2(L,W);
 f.e=min(min(min(f.u.x,L-f.u.x),min(f.u.y,W-f.u.y)),f.t-2.1); f.id=ih(s+ivec2(int(j)*7+3,int(j)*13-1)); f.mid=p0+f.a*(L*.5-f.u.x)+b*(W*.5-f.u.y);
 int up=f.u.y>W*.5?1:0; ivec2 z=s+ivec2(up*17,up*5); f.h=ih(z+21)<uFarm.z?(up>0?W-f.u.y:f.u.y):99.0; return f; }
// how thickly trees stand where the photograph shows a share q of them: thick() in flora.js
float thick(vec2 p,float q){ return smoothstep(.82-q,1.18-q,smoothstep(.24,.76,vng((p+vec2(-310,170))/37.0).x*.7+vng((p+vec2(90,-60))/15.0).x*.3)); }
`;
const ih = hash2, wave = (x, z, s) => { x /= s; z /= s; const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = ih(i, j), b = ih(i + 1, j), c = ih(i, j + 1), d = ih(i + 1, j + 1); return a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v; };
const P = { x: 0, y: 0, L: 0, W: 0, mx: 0, mz: 0, ax: 0, az: 0, e: 0, t: 0, h: 0, id: 0, rx: 0, rz: 0, r: 0, up: 1 }; // rx, rz, r: middle of the region and its own number; up: on which side the hedge is
export function plot(px, pz, F) {
  const w = wave(px, pz, 83) - .5, S = F[0], gx = (px + w * 9) / S, gz = (pz - w * 7) / S, i = Math.floor(gx), j = Math.floor(gz); let A = 99, B = 99, ax = 9, az = 9, bx = 9, bz = 9, cx = 0, cz = 0;
  for (let k = 0; k < 9; k++) { const c = i + k % 3 - 1, d = j + (k / 3 | 0) - 1, ox = c + .15 + .7 * ih(c + 911, d - 37) - gx, oz = d + .15 + .7 * ih(c - 53, d + 613) - gz, l = ox * ox + oz * oz;
    if (l < A) { B = A; bx = ax; bz = az; A = l; ax = ox; az = oz; cx = c; cz = d; } else if (l < B) { B = l; bx = ox; bz = oz; } }
  const l = Math.hypot(bx - ax, bz - az), r = ih(cx + 77, cz + 5) * 3.14159, co = Math.cos(r), si = Math.sin(r), qx = -ax * S, qz = -az * S, W = (38 + 46 * ih(cx + 19, cz + 43)) * F[1], x = qx * co + qz * si, y = qz * co - qx * si, k = Math.floor(y / W);
  const s = cx * 31 + k * 17, t = cz * 31 + k * 5, L = (110 + 140 * ih(s, t)) * F[1], sh = ih(s + 9, t + 9) * L, n = Math.floor((x + sh) / L), u = x + sh - n * L, v = y - k * W, up = v > W / 2 ? 1 : 0;
  P.rx = px + ax * S; P.rz = pz + az * S; P.r = ih(cx + 5, cz + 99); P.x = u; P.y = v; P.L = L; P.W = W; P.ax = co; P.az = si; P.t = ((ax + bx) * (bx - ax) + (az + bz) * (bz - az)) / (2 * l) * S; P.e = Math.min(u, L - u, v, W - v, P.t - 2.1); P.id = ih(s + n * 7 + 3, t + n * 13 - 1);
  P.mx = px + co * (L / 2 - u) - si * (W / 2 - v); P.mz = pz + si * (L / 2 - u) + co * (W / 2 - v); P.h = ih(s + up * 17 + 21, t + up * 5 + 21) < F[2] ? up ? W - v : v : 99; P.up = up ? 1 : -1; return P;
}
// where the ground is farmed: level, open, dry and not too high. Written into the fourth number of every point of the mask (trees, bare rock, open sky, farmed)
// wild, if there is one: circles [x, z, r, r2, share] that nobody farms; within r2 of the middle the ground is what lies under trees, as much as share says
export function farm(land, D, photo) {
  const { M } = land, n = 4, m = NM / n, w = SPAN / m, A = new Uint8Array(m * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const x = land.x0 + (i + .5) * w, z = land.z0 + (j + .5) * w; let tr = 0, rk = 0;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = ((j * n + b) * NM + i * n + a) * 4; tr += M[k]; rk += M[k + 1]; }
    const y = land.at(x, z), sl = Math.max(Math.hypot(land.at(x + 40, z) - land.at(x - 40, z), land.at(x, z + 40) - land.at(x, z - 40)) / 80, Math.abs(land.at(x + 60, z + 60) - y) / 90, Math.abs(land.at(x - 60, z - 60) - y) / 90), wl = land.level(x, z);
    if (D.wild?.some(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2])) continue;
    if (sl > D.steep || tr > .30 * 255 * 16 || rk > .35 * 255 * 16 || y < Math.max(wl + 1.1, -4) || y > D.top) continue; // some fields in Ravipura lie lower than the sea, behind dikes
    const q = plot(x, z, D.farm), o = (j * m + i) * 4, r = photo[o], g = photo[o + 1], vivid = (Math.max(g - r, (Math.min(r, g) - photo[o + 2]) * .5) / (g + 9) - .06) * 5; // whole regions are farmed or left alone, and rather farmed where the photograph is green or yellow
    A[j * m + i] = q.r < D.farm[3] + (wave(q.rx, q.rz, 1900) - .5) * .6 + clamp(vivid, 0, 1) * .8 ? 1 : 0; }
  for (const [x, z, , r, k] of D.wild || []) if (r) { const c = SPAN / NM, a = (x - land.x0) / c, b = (z - land.z0) / c, q = r / c; for (let j = Math.floor(b - q); j <= b + q; j++) for (let i = Math.floor(a - q); i <= a + q; i++) { const d = Math.sqrt((i + .5 - a) ** 2 + (j + .5 - b) ** 2) / q, o = (j * NM + i) * 4; if (d < 1) M[o] = Math.max(M[o], 255 * k * Math.min(1, (1 - d) * 3)); } }
  const near = (i, j) => { let c = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) c += A[clamp(j + b, 0, m - 1) * m + clamp(i + a, 0, m - 1)]; return c; }; // no parcel lies all alone
  land.F = new Uint8Array(m * m); land.Fn = m;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const on = A[j * m + i] && near(i, j) > 12 ? 255 : 0; if (on) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) land.F[clamp(j + b, 0, m - 1) * m + clamp(i + a, 0, m - 1)] = 1; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) M[((j * n + b) * NM + i * n + a) * 4 + 3] = on; }
}

// ---- the ground itself
// beside a road: where loose stones lie (1) and where something grows (0), frayed close up. e: metres from the edge of the asphalt, how much is ballast. fp: metres to a point
export const LOOSE = /* glsl */`float verge(vec2 p,vec2 e,float fp){ float w=mix(.07,.35,smoothstep(.015,.12,fp)); return smoothstep(w,-w,e.x-mix(.15+texture(tNoise,p/7.0).g,1.55,e.y)+.65*(texture(tNoise,p/1.3).r-.5)+.5*(texture(tNoise,p/.37).g-.5)*smoothstep(.10,.02,fp)); }`;
// what is pale in the photograph is dry grass there, not dust: the colour of straw. k: how sure that is
export const STRAW = /* glsl */`vec3 straw(vec3 c,float k){ return mix(c,luma(c)*vec3(.98,.84,.46),k*smoothstep(.60,.88,c.b/max(c.g,.004))); }`;
// how bright bare rock is: photographs show the sunny side of a mountain as white as milk. And how many times larger than usual its picture lies there: twice for every doubling of the distance, one grain sooner than the next
export const WIDE = /* glsl */`float stone(float l){ return .19*pow(max(l,.01)/.19,.55); } float wide(float d,float from,float most,float by){ return exp2(floor(clamp(log2(d/from),0.0,most)+.25+.5*by)); }
`;
// where the eye meets ground that is not flat: it goes on below the smooth surface until it is deeper than the scan is high there. l: which picture, u: where it starts, w: how far it moves in it over the whole depth, s: the same for a ray to the sun that climbs as much, x, y: a pixel, j: by chance
// the depth there, from 0 at the highest places to 1, and how much of the sun gets down to it
export const DIG = /* glsl */`vec2 side(vec3 p,int a){ return a==1?p.xz:a==0?vec2(p.z,-p.y):vec2(p.x,-p.y); }
vec2 dig(float l,vec2 u,vec2 w,vec2 s,vec2 x,vec2 y,float j){ float h=0.0,a=0.0,b=1.0,lit=1.0; for(int i=0;i<DIGS;i++){ h=(float(i)+j)/float(DIGS); float e=1.0-textureGrad(tGN,vec3(u+w*h,l),x,y).b-h; if(e<=0.0){ h=mix(a,h,b/(b-e)); break; } a=h; b=e; }
 u+=w*h; for(int i=1;i<4;i++){ float k=h*(float(i)-.7*j)/3.6; lit=min(lit,1.0-7.0*(h-k-1.0+textureGrad(tGN,vec3(u+s*k,l),x,y).b)); } return vec2(h,max(lit,0.0)); }
`;
export const EARTH = WATER + 'uniform vec3 uSea; uniform sampler2D tNoise;' + SWASH + VNG + PLOT + FACE + WIDE + /* glsl */`
#ifndef Q
#define Q 1.0
#endif
in vec3 vP,vN; uniform sampler2D tLN,tLM; uniform sampler2DArray tLC,tGC,tGN; uniform vec4 uLoose,uSnow,uTurf,uAir,uCrop[8]; uniform float uTree,uGk,uCap,uMoss; uniform vec2 uFall; uniform vec3 uWd[3],uMean[14]; uniform vec4 uHole[8];${SAND}
// leaves that have come down, each by itself in a shadow of its own: ovals and, where the woods are colourful, leaves with five points. fp: metres of ground in a pixel; further off only their colour is left
void leaves(inout vec3 al,inout vec3 n,vec2 p,float w,float fp){ float k=smoothstep(.024,.008,fp); vec3 far=mix(vec3(.130,.088,.048),vec3(.250,.135,.045),uFall.y); al=mix(al,far*(luma(al)/.06*.4+.6),w*.34*(1.0-k)); if(k<=0.0) return;
 for(int i=0;i<(Q>1.5?2:3);i++){ float z=float(i),a=1.1*z+.4,c=cos(a),s=sin(a); vec2 q=mat2(c,s,-s,c)*p*(10.2+2.6*z)+z*17.3,f=floor(q); ivec2 g=ivec2(f)+i*379; if(ih(g)>w) continue;
  float h=ih(g+71),h3=fract(h*57.31),h4=fract(h*313.7),t=h*43.98,l=.24+.15*h3,e; q=q-f-.5-.30*(vec2(fract(h*13.7),h3)-.5); q=mat2(cos(t),sin(t),-sin(t),cos(t))*q;
  if(h4<.5*uFall.y){ float A=atan(q.y,q.x); e=min(length(q)-l*(.22+.72*(1.0-abs(fract(A*.79577+.5)*2.0-1.0))+.10*abs(fract(A*2.3873)*2.0-1.0))*(.72+.28*cos(A)),max(abs(q.y)-.012,max(q.x,-q.x-l))); /* five points, small teeth, a stalk */ } else { float x=q.x/l; e=abs(q.y-.5*l*(h3-.5)*(1.0-x*x))-.48*l*(1.0-x*x)*(1.0-.25*x)+max(abs(x)-1.0,0.0)*l; }
  float in_=smoothstep(.022,-.022,e)*k; al*=1.0-.42*smoothstep(.10,.0,e)*(k-in_); if(in_<=0.0) continue;
  vec3 d=mix(vec3(.150,.100,.056),h<.34?vec3(.36,.215,.050):h<.58?vec3(.30,.115,.028):h<.72?vec3(.205,.056,.019):h<.86?vec3(.43,.30,.055):vec3(.20,.18,.055),uFall.y*(.08+.92*fract(h3*7.7)))*(.55+.55*h4)*(1.0+.5*(h3-.5)*sign(q.y));
  al=mix(al,d*(1.0-.3*smoothstep(.03,.0,abs(q.y))),in_); n=mix(n,vec3(q.y*3.0*(h3-.3)+.35*(h-.5),0,q.x*1.6*(h3-.5)),in_*.8); } }

// what has been laid so far: share of light against the picture's mean, its own colour, tilt, roughness, weight. Where two things meet, what sticks out of each covers the other
#define DIGS 9
` + DIG + /* glsl */`struct G{ vec3 r,o,n; float ro,w; };
void put(inout G g,float w,int l,vec3 c,vec3 n,vec3 U1,vec3 V1){ vec3 m=uMean[l]; bool t=l==1||l==4||l==5; /* these carry their height where the others have their roughness */ float h=t?.35+1.2*n.z:luma(c)/luma(m); w*=.05+h*h; g.r+=w*c/m; g.o+=w*c; g.n+=w*(n.x*U1-n.y*V1); g.ro+=w*(t?.87:n.z); g.w+=w; }
void tap(inout G g,float w,int l,vec2 p,vec2 dx,vec2 dy,vec3 U1,vec3 V1){ vec3 q=vec3(p,l),c=textureGrad(tGC,q,dx,dy).rgb,n=textureGrad(tGN,q,dx,dy).rgb; put(g,w,l,c,vec3(n.xy*2.0-1.0,n.z),U1,V1); }
void flatTap(inout G g,float w,int l,vec2 p,vec2 px,vec2 pz,float s){ if(w>.04) tap(g,w,l,p/s,px/s,pz/s,vec3(1,0,0),vec3(0,0,1)); }
void rockTap(inout G g,float w,int l,vec3 p,vec3 a,vec3 b,vec3 t,float s){ if(w<.02) return; const vec2 k=vec2(1,-1); if(t.x>.0) tap(g,w*t.x,l,p.zy*k/s,a.zy*k/s,b.zy*k/s,vec3(0,0,1),vec3(0,-1,0));
 if(t.y>.0) tap(g,w*t.y,l,p.xz/s,a.xz/s,b.xz/s,vec3(1,0,0),vec3(0,0,1)); if(t.z>.0) tap(g,w*t.z,l,p.xy*k/s,a.xy*k/s,b.xy*k/s,vec3(1,0,0),vec3(0,-1,0)); }
// a picture laid in hexagons, every one turned and shifted by chance: no rows to be seen from the air
void hx(inout vec3 c,inout vec3 n,float w,float l,ivec2 v,vec2 p,vec2 dx,vec2 dy){ if(w<=0.0) return; float a=ih(v)*6.2832,k=cos(a),s=sin(a); mat2 R=mat2(k,s,-s,k); vec2 o=vec2(float(v.x)+.5*float(v.y),.8660254*float(v.y))/3.4641;
 vec3 q=vec3(R*(p-o)+vec2(ih(v+77),ih(v-131)),l); vec2 x=R*dx,y=R*dy; c+=w*textureGrad(tGC,q,x,y).rgb; vec3 t=textureGrad(tGN,q,x,y).rgb; vec2 e=t.xy*2.0-1.0; e=vec2(e.x,-e.y)*R; n+=w*vec3(e.x,-e.y,t.z); }
void hexT(float l,vec2 p,vec2 dx,vec2 dy,out vec3 c,out vec3 n){ vec2 u=p*3.4641,s=vec2(u.x-.57735*u.y,1.1547*u.y),i=floor(s),f=s-i; float z=1.0-f.x-f.y,k=step(0.0,-z),j=2.0*k-1.0; ivec2 b=ivec2(i),e=ivec2(int(k)); vec3 w=vec3(-z*j,k-f.y*j,k-f.x*j);
 w*=w; w*=w*w; w/=w.x+w.y+w.z; w=max(w-.09,0.0); w/=w.x+w.y+w.z; c=n=vec3(0); hx(c,n,w.x,l,b+e,p,dx,dy); hx(c,n,w.y,l,b+ivec2(e.x,1-e.x),p,dx,dy); hx(c,n,w.z,l,b+ivec2(1-e.x,e.x),p,dx,dy); }
void hexFlat(inout G g,float w,int l,vec2 p,vec2 px,vec2 pz,float s){ if(w<.02) return; vec3 c,n; hexT(float(l),p/s,px/s,pz/s,c,n); put(g,w,l,c,n,vec3(1,0,0),vec3(0,0,1)); }
void hexRock(inout G g,float w,int l,vec3 p,vec3 a,vec3 b,vec3 t,float s){ if(w<.02) return; const vec2 k=vec2(1,-1); vec3 c,n; if(t.x>.0){ hexT(float(l),p.zy*k/s,a.zy*k/s,b.zy*k/s,c,n); put(g,w*t.x,l,c,n,vec3(0,0,1),vec3(0,-1,0)); }
 if(t.y>.0){ hexT(float(l),p.xz/s,a.xz/s,b.xz/s,c,n); put(g,w*t.y,l,c,n,vec3(1,0,0),vec3(0,0,1)); } if(t.z>.0){ hexT(float(l),p.xy*k/s,a.xy*k/s,b.xy*k/s,c,n); put(g,w*t.z,l,c,n,vec3(1,0,0),vec3(0,-1,0)); } }

// a parcel and what grows on it: rows, swaths, the wheels of whoever works there, a margin of grass, the track round the region. fp: metres of ground in a pixel, fv: the same across the rows
/* wind lies in patches on far water, kilometres wide: how strong the ripples are there */
float wind(vec2 p,float d){ float g=smoothstep(.30,.70,texture(tNoise,p/7100.0).g*.5+texture(tNoise,vec2(p.x+p.y*.4,p.y*3.0-p.x*.7)/2300.0).r*.3+texture(tNoise,p.yx/900.0).b*.2); return mix(1.0,.55+.9*g,smoothstep(1500.0,4000.0,d)*smoothstep(14000.0,5000.0,d)); }

void crop(inout vec3 al,inout vec3 n,inout float ro,inout float sp,Plot f,float w,float fp,float fv,float d,vec4 nt,vec4 ns,float lum,vec3 nr){ vec4 c=uCrop[int(f.id*7.999)]; float k=c.a,v=f.u.y,by=fract(f.id*97.31); vec2 b=vec2(-f.a.y,f.a.x); vec3 soil=uMean[11]*(.85+.3*by);
 vec4 K=k<.5?vec4(0,0,4.6,.13):k<1.5?vec4(.76,.75,0,0):k<2.5?vec4(.62,.42,5.2,.07):k<3.5?vec4(.24,.30,6.4,.14):k<4.5?vec4(.32,.55,0,0):vec4(.17,.16,0,0); // width and strength of the rows, of the swaths
 vec3 col=c.rgb*(.80+.40*by)*(.86+.28*nt.g)*mix(1.0,clamp(lum/luma(uLA),.80,1.7),.35)*(.88+.24*smoothstep(.3,.7,ns.r)); // nr: the grain of the soil close up
 if(k<.5) col=mix(col,uMean[2]*.62,.42*smoothstep(.44,.66,nt.r*.5+ns.a*.5))*(.84+.32*nt.b); /* hay: yellowish where the soil is thin */
 if(K.x>0.0){ float q=v*6.2832/K.x,z=smoothstep(.55,.22,fv/K.x),r=cos(q+1.2*(nt.a-.5)); col=mix(col,soil*.8,(k<1.5||k>3.5?.55:.30)*K.y*smoothstep(.1,-.8,r)*z); col*=1.0+.30*K.y*r*z; n+=vec3(b.x,0,b.y)*sin(q)*K.y*.55*z; }
 if(K.z>0.0){ float z=smoothstep(K.z*.6,K.z*.25,fv); col*=1.0+K.w*(2.0*smoothstep(-.35,.35,sin(v*3.14159/K.z))-1.0)*z; }
 if(k>.5&&k<4.5&&k!=2.0||k>4.5){ float a=abs(mod(v+f.sz.y*.5,16.0)-8.0),l=smoothstep(.34+fv*.6,.12,abs(a-.95))*min(1.0,.55/max(fv,.05)); col=mix(col,soil*.9,l*.7); }
 if(k>3.5&&k<4.5){ float wet=smoothstep(.62,.35,by+.25*nt.r); ro=mix(ro,.14,wet*.75*w); sp=mix(sp,.05,wet*w); col*=1.0-.35*wet; } else ro=mix(ro,.9,w);
 float rice=step(3.5,k)*step(k,4.5),m=smoothstep((1.1-.5*rice)+.7*nt.r+fp*.4,.3,f.e); vec3 gr=mix(uMean[0]*vec3(.80,.95,.70),uMean[2]*.8,.30*by)*(.80+.40*nt.b); col=mix(col,gr,m*min(1.0,(1.5-.6*rice)/max(fp,.1))); // margin
 { float a=abs(f.t),l=smoothstep(1.8+fp*.4,1.2,a)*min(1.0,2.6/max(fp,.1)); vec3 tr=mix(soil*1.05,gr,.8*smoothstep(.42,.12,a)+.5*smoothstep(1.15,1.6,a)); col=mix(col,tr,l); } // two ruts with grass between them
 float hw=1.25+.9*nt.g,hd=smoothstep(hw+fp*.4,hw*.4,f.h)*smoothstep(.22,.36,nt.r+.35*ns.b)*min(1.0,3.0/max(fp,.1))*smoothstep(uTree*.5,uTree*.8,d); col=mix(col*nr,uWd[0]*(.35+.55*nt.b),hd); al=mix(al,col,w); n*=1.0-.5*hd; }

` + STRAW + /* glsl */`
#ifdef VERGE
in vec2 vE; /* beside a road: metres from the edge of the asphalt, how much is ballast */
` + LOOSE + /* glsl */`
#endif
void main(){ vec3 V=uCam-vP; float d=length(V); V/=d;
#if defined(VERGE)||defined(HOLES) /* a way out in the shader, and the chip has to colour in what a hill hides as well: so only the pieces with the mouth of a tunnel have one */
 if(d<3000.0){ bool gone=false; for(int i=0;i<8;i++){ vec2 e=vP.xz-uHole[i].xy; gone=gone||dot(e,e)<uHole[i].w*uHole[i].w&&vP.y<uHole[i].z; }
#ifdef VERGE
 gone=gone||vE.x<mix(.0,-.24*smoothstep(.35,.75,texture(tNoise,vP.xz/1.9).r*.6+texture(tNoise,vP.xz/9.0).g*.4),smoothstep(60.0,25.0,d)); /* earth creeps over the edge of the asphalt */
#endif
 if(gone) discard; }
#endif
 vec2 m=ldM(vP.xz),mir=1.0-2.0*step(1.0,mod((vP.xz-uLd.xy)/uLd.z,2.0)); vec4 q=texture(tLN,m); vec3 F=vec3((q.x*2.0-1.0)*mir.x,0.0,(q.y*2.0-1.0)*mir.y); F.y=sqrt(max(.02,1.0-dot(F,F))); vec3 N=normalize(mix(normalize(vN),F,smoothstep(450.0,1000.0,d)));
#ifdef MAINPASS
 { float w=lvl(vP.xz); if(vP.y<w-3.0&&uCam.y>w&&d<1500.0){ emit(vec4(uBack,.5),N,.9,vec2(0),0.0); return; } } // the bed of a lake or of the sea, seen from above: the water that is laid over it (land.js) lets nothing through
#endif
#ifdef ENVPASS
 vec3 ph=texture(tLC,vec3(m,0)).rgb; Surf s=surf(vP,N,V); s.alb=ph; s.rough=.95; s.ao=q.w; s.spec=.02; emit(shade(s,N),N,.9,vec2(0),0.0);
#else
 vec4 ns=texture(tNoise,vP.xz/430.0),nt=texture(tNoise,(vP.xz+(ns.rg-.5)*70.0)/61.0),mk=texture(tLM,m); /* bent by the larger one, or its squares would show in the fields */ if(uAir.z>.9) mk.g*=smoothstep(.985,.93,N.y); /* on level ground in Hanlu what looked like rock were villages */ vec2 p=vP.xz; vec3 dx=dFdx(vP),dy=dFdy(vP); vec2 px=dx.xz,pz=dy.xz; float fp=sqrt(length(px)*length(pz));
#ifdef VERGE
 float gv=verge(vP.xz,vE,fp); /* loose stones, then what grows there */
#else
 const float gv=0.0;
#endif
 // the photograph, seven metres to a point: its edges are frayed, and what it shows is set off against what lies around it
 vec3 lo=textureLod(tLC,vec3(m,0),3.3).rgb,ph=textureGrad(tLC,vec3(m+(fp<4.0?textureLod(tNoise,vP.xz/19.0,max(0.0,log2(fp*13.5))).rg-.5:vec2(0))*.0007,0),dFdx(m),dFdy(m)).rgb; ph=max(lo*.4,lo+(ph-lo)*(1.45+.6*mk.g)); ph=mix(ph,lo*(luma(ph)/max(luma(lo),.003)),.35+.6*max(mk.g,smoothstep(.85,.6,N.y))); { float g=smoothstep(.0,.25,(ph.g-ph.r)/(ph.g+.004)); ph.b=min(ph.b,mix(ph.b,.44*ph.g,g)); ph.r=max(ph.r,.64*ph.g*g); } /* no plant is teal */
 { float l=luma(ph); ph=mix(ph,l*uTurf.rgb,uTurf.a*smoothstep(-.02,.12,(ph.g-ph.r)/(l+.004))*(1.0-mk.g)); } // haze has turned some photographs blue
 { float l=luma(ph),c=uCap*luma(uLA); ph=mix(ph,l*vec3(1.06,1.0,.86),smoothstep(.80,1.05,ph.b/max(ph.g,.004))*.9); if(l>c) ph*=mix((c+(l-c)*.16)/l,1.0,max(smoothstep(.05,.3,mk.g)*(1.0-.8*uAir.z),uSnow.z*smoothstep(.93,.85,N.y))); ph=straw(ph,(1.0-smoothstep(.10,.35,mk.g))*(1.0-mk.r)*(1.0-uSnow.z*smoothstep(uSnow.x-1.5*uSnow.y,uSnow.x-.5*uSnow.y,vP.y))); } // and shows white villages where there are none here
 float und=mk.r*(1.0-smoothstep(uTree*.55,uTree*.95,d)); ph=mix(ph,mix(uWd[2],uWd[0]*.9,uAir.z*.85*smoothstep(50.0,180.0,d))*(.78+3.0*min(luma(ph),.12)),smoothstep(.06,.36,und)*.9); // under trees lies what falls from them; the photograph only saw their tops. From further off it is the undergrowth that one sees between them
 ph*=1.0-.55*smoothstep(.15,.6,und)*smoothstep(40.0,220.0,d); /* hardly any light gets down there */
 float lum=luma(ph),wl=lvl(p),up=vP.y-wl,sd=uSand.z>0.0?1.0-smoothstep(.80,1.0,length(p-uSand.xy)/uSand.z+.16*(ns.r-.5)):0.0; // dunes: nothing but sand
 if(sd>0.0){ ph=mix(ph,vec3(.62,.345,.140),sd); mk.rg*=1.0-sd; lum=luma(ph); }
 // how much of the ground is rock, floor of the woods, loose stuff, snow, bushes, grass. can: how much of the sky the trees overhead keep away
 float green=smoothstep(-.02,.10,(ph.g-ph.r)/(lum+.004)),steep=smoothstep(.80,.60,N.y+.12*(nt.r-.5)),over=uAir.z*green*smoothstep(.40,.60,N.y+.16*(ns.g-.5)),sod=smoothstep(.90,.975,N.y)*smoothstep(.47,.60,nt.g*.45+nt.a*.25+texture(tNoise,p/11.3).r*.3) /* on level rock turf lies in patches; meadow.js knows them, too */,rock=max(mk.g*.9*(1.0-.85*sod),steep*(1.0-sd)*(1.0-over)),f=mk.r*(1.0-rock),tk=mk.r>.05?thick(p,smoothstep(.06,.5,mk.r)):0.0,can=mk.r>.05&&d<uTree?smoothstep(.08,.40,mk.r)*(.45+.55*tk):0.0,hu=0.0;
 if(mk.g*sod>.05){ ph=mix(ph,uMean[2]*(lum/luma(uMean[2])),.6*sod*smoothstep(.1,.5,mk.g)*(1.0-mk.r)); lum=luma(ph); }
 if(rock>.01){ ph*=mix(1.0,stone(lum)/max(lum,.01),rock); lum=luma(ph); if(uAir.z>.9) ph=mix(ph,lum*vec3(1.07,1.0,.88),.6*rock); } /* granite in Hanlu: grey, not brown */
 if(rock*green>.01){ ph=mix(ph,uMean[5]*(1.35*lum/luma(uMean[5])),.8*rock*green); lum=luma(ph); } // what is bare is not green, even if the photograph saw a veil of plants there
 if(f>.02&&d<160.0){ vec4 e=texture(tNoise,p/13.7); float k=smoothstep(160.0,60.0,d),mo; hu=f*k*smoothstep(.56,.66,e.r*.65+nt.g*.35)*.9*(1.0-.8*smoothstep(.05,.35,uFall.x)); mo=(f*k-hu)*smoothstep(.52,.64,e.g*.65+nt.b*.35); { vec4 g=texture(tNoise,p/2.9); ph*=mix(1.0,.52+.96*smoothstep(.28,.72,g.r*.55+e.b*.45),f*k*.85); } ph*=mix(vec3(1),vec3(.44,.37,.32),hu); ph=mix(ph,luma(ph)*vec3(.94,1.20,.30),mo*uMoss); lum=luma(ph); } // bare black earth between the leaves, and moss
 float shore=smoothstep(2.4,.5,up+1.6*(nt.g-.5)); if(shore>.0){ bool pb=uLoose.x>3.5; vec3 c=pb?uMean[4]*clamp(1.3*lum/luma(uMean[4]),.55,1.15):mix(vec3(.41,.325,.215),vec3(.50,.42,.30),uAir.z)*(.80+.25*ns.b+.20*nt.g); ph=mix(ph,c,shore*(pb?.88:.94)); lum=luma(ph); } // a photograph shows water there: a beach is made of sand or of pebbles
 float loose=max(shore,(1.0-f)*smoothstep(.93,.83,N.y)*(1.0-rock)*(1.0-over)*.8*uLoose.y)*(1.0-rock); loose=max(loose,sd);
 if(rock>.05&&uAir.z<.9&&N.y>.72){ float w=smoothstep(.72,.88,N.y)*smoothstep(.47,.57,nt.r*.45+texture(tNoise,p/8.3).g*.55); loose+=rock*w; rock*=1.0-w; } // where bare rock lies level, rubble or sand has gathered between the slabs
 float sn=uSnow.z*smoothstep(uSnow.x-uSnow.y,uSnow.x+uSnow.y,vP.y+(ns.g-.5)*500.0+(q.w-.5)*700.0); if(sn>.0){ float e=.5+.95*(nt.b-.5)+.55*(ns.a-.5)+.55*(texture(tNoise,p/14.3).g-.5)+.40*(texture(tNoise,p/3.7).r-.5); float w=mix(.035,.10,smoothstep(3.0,60.0,d)); sn=smoothstep(e-w,e+w,sn*1.24-.12)*smoothstep(.52,.62,N.y+.30*(nt.r-.5)+.16*(e-.5)); } // snow lies or it does not: patches, no veil
 float turf=max(0.0,1.0-rock-f-loose),scrub=over*smoothstep(.93,.80,N.y+.1*(nt.b-.5))*(1.0-f)*(1.0-loose)*(1.0-rock);
 vec3 al=ph,Ns=N,n=vec3(0),nr=vec3(1); float ro=.93,sp=.025; const mat2 R=mat2(.8,.6,-.6,.8),R3=mat2(.342,.940,-.940,.342); vec3 t=pow(abs(N),vec3(5)); t/=t.x+t.y+t.z; t=max(t-.1,0.0); t/=t.x+t.y+t.z; /* fading out, not cut off: a hard limit drew circles on round hills */
 // farmland
 Plot fd; float fw=0.0,bank=smoothstep(2.7,1.3,(q.b*255.0-128.0)/16.0+.9*(nt.g-.5)); /* beside roads and houses nobody ploughs */ if(d<9000.0&&turf>.02&&F.y>.94&&textureLod(tLM,m,3.5).a>.02){ fd=plot(p); if(texelFetch(tLM,ivec2(ldM(fd.mid)*${NM}.0),0).a>.5){ float k=1.0-smoothstep(.38,.55,mk.r); fw=max(turf,k*(1.0-rock)*(1.0-loose))*k*smoothstep(1.0,1.8,up-.8*step(3.5,uLoose.x))*(1.0-shore*step(3.5,uLoose.x))*(1.0-bank); f*=1.0-fw; } } /* a few trees in the photograph do not stop a farmer */
 // close up. rp: what the eye really sees of rock, stones and dead leaves, a hand's breadth below or above the smooth ground; dug: how deep that is, dep: the same in metres, lit: how much sun gets there
 vec3 rp=vP; float dug=0.0,dep=0.0,lit=1.0,n1=smoothstep(.45,.55,nt.a),n2=1.0-n1; int ax=1; if(rock>.01&&d<26.0){ float z=ign(gl_FragCoord.yx+17.0); ax=z<t.y?1:z<t.y+t.x?0:2; t=ax==1?vec3(0,1,0):ax==0?vec3(1,0,0):vec3(0,0,1); } /* of the sides of a rock one is taken, by chance */
 if(Q<1.5&&d<26.0){ float na=max(n1,n2),wr=rock*(1.0-gv),wl=uLoose.x>3.5?loose*(1.0-sd)*na:0.0,wf=(f-hu)*na,wt=max(wr,max(wl,wf)),vn=dot(N,V); int L=wr==wt?5:wl==wt?4:1; if(L<5) ax=1; bool two=L<5&&n1>n2;
  float D=(L==5?.36*smoothstep(26.0,14.0,d):L==4?.12*smoothstep(16.0,8.0,d):.05*smoothstep(9.0,5.0,d))*smoothstep(.25,.65,wt)*smoothstep(.0,.15,vn)*(1.0-sn),S=L==5?7.6:L==4?uLoose.z*(two?1.43:1.0):two?2.5:1.7;
  D=min(D,.85*vn)*smoothstep(.5,3.0,d); /* right at the eye the side of a ledge would be a smear */ if(D>.003){ 
   mat2 T=two?R:mat2(1); vec2 u=T*side(vP,ax)/S+(two?17.3/S:0.0),w=T*side(V,ax)*(-D/(max(vn,.12)*S)),r=dig(float(L),u-.45*w,w,T*side(uSun,ax)*(D/(max(dot(N,uSun),.2)*S)),T*side(dx,ax)/S,T*side(dy,ax)/S,ign(gl_FragCoord.xy+41.0)); float k=min(1.0,D/(L==5?.2:L==4?.07:.03));
   dep=(r.x-.45)*D; rp-=V*(dep/max(vn,.12)); dug=k*smoothstep(.35,.95,r.x); lit=mix(1.0,r.y,k*step(.0,dot(N,uSun))); } }
 if(d<160.0){ G g; g.r=g.o=g.n=vec3(0); g.ro=g.w=0.0; float tf=turf*(1.0-fw)*(1.0-gv),fr=smoothstep(.36,.64,green+.5*(nt.b-.5)),dr=1.0-fr; /* few pictures at a time: that is what this costs */ float zc=1.0/wide(d,15.0,2.0,ign(gl_FragCoord.xy+9.0)); vec2 p1=rp.xz*zc,x1=px*zc,z1=pz*zc,p2=R*p1+17.3,x2=R*x1,z2=R*z1;
  flatTap(g,tf*fr*n2,0,p1,x1,z1,2.3); flatTap(g,tf*fr*n1,0,p2,x2,z2,3.1); flatTap(g,tf*dr*n2,2,p1,x1,z1,2.4); flatTap(g,tf*dr*n1,2,p2,x2,z2,3.3); flatTap(g,fw,11,p1,x1,z1,2.2);
  { float e=f-hu; flatTap(g,e*n2,1,p1,x1,z1,1.7); flatTap(g,e*n1,1,p2,x2,z2,2.5); flatTap(g,hu,11,p2,x2,z2,1.9); } { float sa=loose*sd,lo=loose-sa; g.r+=sa; g.o+=sa*ph; g.ro+=sa*.93; g.w+=sa; flatTap(g,lo*n2,int(uLoose.x),p1,x1,z1,uLoose.z); flatTap(g,lo*n1,int(uLoose.x),p2,x2,z2,uLoose.z*1.43); } { float z=wide(d,18.0,2.0,ign(gl_FragCoord.xy+3.0)); if(z<1.5) rockTap(g,rock*(1.0-gv),5,rp,dx,dy,t,7.6); else { float q=ign(gl_FragCoord.yx+17.0); hexRock(g,rock*(1.0-gv),5,vP,dx,dy,q<t.y?vec3(0,1,0):q<t.y+t.x?vec3(1,0,0):vec3(0,0,1),7.6*z); } } flatTap(g,gv,12,p1,x1,z1,1.5);
  float iw=1.0/max(g.w,1e-4); g.r*=iw; g.o*=iw; g.r=mix(g.r,g.r*g.r,.5*f); if(rock>.0){ vec3 e=mix(g.r,max(pow(max(g.r,vec3(0)),vec3(.75)),sqrt(max(.5*g.r,vec3(0)))),rock); g.o*=e/max(g.r,vec3(1e-3)); g.r=e; } /* cracks are dark, but not ink */ g.n*=iw; g.ro*=iw; float k=1.0-smoothstep(50.0,160.0,d),od=.42*k*(1.0-smoothstep(8.0,160.0,d)*.5); al=mix(ph*mix(vec3(1),g.r,k),g.o*(lum/max(luma(g.o/max(g.r,vec3(.01))),.01)),od); ro=mix(.93,g.ro,k); n=g.n*k; nr=mix(vec3(1),vec3(luma(g.r)),k*.8);
#ifdef VERGE
 al=mix(al,mix(uMean[12],uMean[11],.30+.3*nt.g)*mix(.50,.30,vE.y)*mix(vec3(1),g.r,k)*(.8+.4*ns.b),gv);
#endif
 }
 if(rock>.03&&d<26.0){ vec2 e=(t.y>max(t.x,t.z)?rp.xz:t.x>t.z?rp.zy:rp.xy)+dep*vec2(.8,.6); /* the side of a block has a grain of its own, or it would be drawn out */ vec4 a=texture(tNoise,e/.53),b=texture(tNoise,e.yx/2.1+.37); float k=rock*smoothstep(26.0,7.0,d); al*=1.0+k*((a.r-.52)*.60+(b.g-.52)*.42); n+=k*(.34*(a.gbr-.52)+.22*(b.brg-.52)); } // the grain of rock underfoot, finer than any picture of eight metres can show
 if(rock>.05&&d<12.0){ G h; h.r=h.o=h.n=vec3(0); h.ro=h.w=0.0; rockTap(h,1.0,5,rp+dep*vec3(.8,.7,.6),dx,dy,t,2.1); float iw=1.0/max(h.w,1e-4),k=rock*(1.0-gv)*smoothstep(12.0,5.0,d); al*=mix(1.0,clamp(luma(h.r)*iw,.45,1.5),.7*k); n+=h.n*iw*.6*k; } // and the same rock once more, four times as fine: small cracks between the large ones
 if(rock>.05&&d<900.0&&N.y<.75){ float w=smoothstep(.54,.70,texture(tNoise,vec2(p.x*.7+p.y*.7,vP.y*.05)/3.7).b)*smoothstep(.75,.35,N.y)*rock; al*=1.0-.34*w; ro=mix(ro,.6,w); } // where water runs down a wall
 if(uFall.x>0.0&&d<60.0){ float w=uFall.x*smoothstep(.015,.22,mk.r)*(1.0-rock)*(1.0-sn)*(1.0-gv)*step(.05,up)*smoothstep(.22,.62,nt.b*.4+ns.a*.2+texture(tNoise,p/5.3).g*.4)*(1.0-.7*hu); if(w>.02) leaves(al,n,p,w,fp); }
 // from the air
 if(d>12.0&&d<7000.0&&up>-3.0){ float y=ign(gl_FragCoord.xy+5.0),z=wide(d,300.0,3.0,y),k=smoothstep(12.0,48.0,d)*smoothstep(12.0*z,6.0*z,fp); vec2 e2=vec2(length(px),length(pz)),ax=px*min(1.0,3.0*e2.y/e2.x),az=pz*min(1.0,3.0*e2.x/e2.y); /* seen from the side a picture is read many times over along the way: three times will do, the pictures before this one do the rest */ G b; b.r=b.o=b.n=vec3(0); b.ro=b.w=0.0; float a=(1.0-f)*(1.0-rock)*(1.0-scrub)*(1.0-.8*shore)*(1.0-.75*fw)*(1.0-sd); if(k>.02){ bool gw=green+.5*(nt.b-.5)>.43+.14*y; hexFlat(b,a*k,gw?9:13,p,ax,az,gw?uAir.x*z:uAir.x*.95*z); } /* where two kinds meet, and of the sides of a rock, one is taken, by chance */ if(rock*k>.02){ if(y<t.y) hexFlat(b,rock*k,6,p,ax,az,uAir.y*z); else hexRock(b,rock*k,5,vP,dx,dy,y<t.y+t.x?vec3(1,0,0):vec3(0,0,1),uAir.y*.62*z); } hexFlat(b,scrub*k,10,p,ax,az,46.0*min(z,2.0));
  if(b.w>.0001){ float iw=1.0/b.w,all=min(1.0,(a+rock+scrub))*k*(1.0-.4*rock*smoothstep(400.0,60.0,d)); vec3 r=b.r*iw; r=mix(r,vec3(luma(r)),.55); r=mix(r,max(r,sqrt(max(.5*r,vec3(0)))),.8*rock*smoothstep(200.0,40.0,d)); nr*=mix(vec3(1),vec3(luma(r)),.6*fw*k); al*=mix(vec3(1),r,all); n+=b.n*iw*all*1.15; }
 }
 if(d<7000.0&&up>-3.0){ if(rock>.02&&d>12.0){ vec2 w2=p+(nt.ga-.5)*9.0+(texture(tNoise,vec2((p.x+p.y)*.7,vP.y)/19.0).rg-.5)*4.4; /* they wind on their way down */ float w=rock*smoothstep(12.0,42.0,d),fa=smoothstep(14.0,6.0,fp),fb=smoothstep(6.0,2.4,fp),fc=smoothstep(2.6,fp>2.6?5.0:1.0,fp),dk=0.0; vec2 g=vec2(0); vec3 a; /* the third size: small close by, a hundred metres far away */
   if(fa>.0){ a=vng(w2/36.0); a.x=a.x*2.0-1.0; g+=sign(a.x)*a.yz*(4.2/36.0)*fa; dk+=.30*smoothstep(.30,.0,abs(a.x))*fa; } if(fb>.0){ a=vng(R*w2/15.0); a.x=a.x*2.0-1.0; g+=sign(a.x)*(a.yz*R)*(1.9/15.0)*fb; dk+=.26*smoothstep(.30,.0,abs(a.x))*fb; } if(fc>.0){ a=vng(R3*(fp>2.6?p+(ns.gb-.5)*80.0:w2)/(fp>2.6?97.0:6.3)); a.x=a.x*2.0-1.0; g+=sign(a.x)*(a.yz*R3)*(fp>2.6?.10:.127)*fc; dk+=.2*smoothstep(.3,.0,abs(a.x))*fc; } n.xz+=w*2.0*g; al*=1.0-w*dk;
   if(d<90.0){ vec3 e=vng(R*w2/2.3); e.x=e.x*2.0-1.0; w=rock*smoothstep(90.0,40.0,d); n.xz+=w*2.0*sign(e.x)*(e.yz*R)*(.24/2.3); al*=1.0-w*.20*smoothstep(.28,.0,abs(e.x)); } } // ribs with dark gullies between them, of three sizes, close by of four
  float w=(turf+scrub)*(1.0-fw)*.8*smoothstep(40.0,200.0,d); if(w>.01){ float a=vng(R*p/93.0).x,b=smoothstep(.36,.64,vng(R3*p/340.0).x*.62+a*.38); al*=mix(1.0,.70+.30*vng(R3*p/37.0).x+.30*a,w); al*=mix(vec3(1),mix(vec3(.76,.93,.82),vec3(1.24,1.03,.70),b),w*.75*(1.0-shore)); } } // wet hollows are darker and bluer, dry backs yellow
 if(fw>.01){ vec2 b=vec2(-fd.a.y,fd.a.x); crop(al,n,ro,sp,fd,fw*smoothstep(60.0,20.0,max(length(px),length(pz))),fp,length(vec2(dot(px,b),dot(pz,b))),d,nt,ns,luma(lo),nr); }
 float damp=0.0; if(sd>0.0){ damp=smoothstep(.95,.22,up+.55*(nt.g-.5)+.45*(texture(tNoise,p*.19).b-.5)); vec3 m=N; float r; vec3 c=sandy(p,fp,damp,m,r); al=mix(al,c,sd); n=mix(n,m-N,sd); ro=mix(ro,r,sd); damp*=sd; } // damp round a pool
 al*=1.0-.42*turf*(1.0-gv)*(1.0-.72*smoothstep(.35,.75,mk.r))*(1.0-smoothstep(uGk*.3,uGk,d)); // the blades shade the soil they stand in
 Ns=normalize(N+n*(.95-.25*f)); if(rock>.0){ float a=dot(Ns,uSun),b=dot(N,uSun)*.45; if(a<b) Ns=normalize(Ns+uSun*(b-a)*rock); } /* what is turned away from a low sun still gets light from the rock around it: grey, not ink */
 // woods too far for single trees: the crowns from above. Where few trees stand only the tallest come through, so the edge of a wood is ragged and lone trees stay alone
 float cov=smoothstep(.03,.12,mk.r)*tk*(1.0-.9*rock); if(mk.r>.05&&d>uTree*.55&&(fp<7.0||cov>.38)){ float k=smoothstep(uTree*.55,uTree*.95,d); vec3 c,e; hexT(10.0,p/uAir.w,px/uAir.w,pz/uAir.w,c,e); float h=e.z*1.75,T=1.0-cov; k*=smoothstep(T-.10,T+.10,mix(h,.5,smoothstep(2.0,7.0,fp))+.02);
  vec3 wc=mix(uWd[0],uWd[1],smoothstep(.35,.7,vng((p+vec2(900,-400))/210.0).x*.6+ns.b*.4)); wc=mix(wc,ph*luma(wc)/max(lum,.004),.30)*(.82+.36*nt.b); al=mix(al,wc*c/uMean[10]*.52,k); can*=1.0-k; /* half: the mean counts the dark gaps, too */ Ns=normalize(mix(Ns,normalize(N+vec3(e.x,0,-e.y)*1.25),k)); f=max(f,k); }
 if(sn>.01){ G c; c.r=c.o=c.n=vec3(0); c.ro=c.w=0.0; if(d<900.0) flatTap(c,1.0,7,p,px,pz,3.4); float iw=1.0/max(c.w,1e-4); al=mix(al,vec3(.80,.83,.88)*mix(1.0,.9+.1*c.r.r*iw,step(d,900.0)),sn); Ns=normalize(mix(Ns,normalize(N+c.n*iw*.5),sn)); ro=mix(ro,.62,sn); }

 float wet=.75*uWet*uWet*(1.0-sn);
 if(up<3.0&&sd<.5){ // the beach: where the last wave has been a film of water lies on it and dries from the edges, above that it stays damp; at the upper end lies what the sea has left
  vec3 sw=swash(p,wl); float g=up-.10*(nt.g-.5)-.05*(texture(tNoise,p/6.7).r-.5),film=smoothstep(sw.y*.95,sw.y*.45,g+sw.y*.5*sw.z)*step(-.05,up),damp=smoothstep(sw.y*1.25+.12,sw.y*.85,g); wet=max(wet,damp);
  float top=sw.y*1.5+.16+.22*(ns.a-.5),b=abs(g-top)/(.05+.12*nt.b),wr=smoothstep(1.0,.2,b)*smoothstep(.42,.62,texture(tNoise,p/2.9).g*.55+texture(tNoise,p/.61).r*.45)*loose*smoothstep(150.0,50.0,d)*step(.02,sw.y); if(wr>.01) wr*=mix(1.0,smoothstep(.42,.58,texture(tNoise,p/.19).r*.6+texture(tNoise,p/.71).b*.4),smoothstep(.05,.012,fp)*.8); // the wrack line: shreds of weed, no stain
  al=mix(al,mix(vec3(.035,.030,.012),vec3(.11,.085,.05),smoothstep(.4,.7,texture(tNoise,p/.37).b)),wr*.92); n+=vec3(.8,0,.8)*wr*(texture(tNoise,p/.5).rgb-.5); ro=mix(ro,.55,wr);
  ro=mix(ro,.07+.10*sw.z,film*(1.0-wr)); sp=mix(sp,.055,film); Ns=normalize(mix(Ns,N,film*.92)); al*=1.0-.12*film; }
 wet=sat(max(wet,damp*.9)); al*=mix(1.0,mix(.52,.70,loose*step(uLoose.x,3.5)),wet*(1.0-damp)); ro=min(ro,mix(ro,.36,wet*.8)); al=min(al,vec3(.86));
 if(up<0.0&&d>1750.0){ vec3 P=uCam-V*d*(uCam.y-wl)/max(uCam.y-vP.y,.1); /* where the eye meets the water, not the bed */ float sh=farShadow(vec3(vP.x,wl,vP.z)); vec3 c=tone(mix(uBack*(.5+texture(tNoise,P.xz/2300.0).g),al,exp(uEat*up*2.6)),sh); // water, too far away for a surface of its own: no pictures of waves, only what they do to it
  emit(vec4(seen(rough(P.xz,uSea.x*mix(1.0,3.0,smoothstep(5.0,22.0,-up)),uSea.y*wind(P.xz,d)),P,V,c,sh),.3),vec3(0,1,0),.2,vec2(0),0.0); return; }
 Surf s=surf(vP,Ns,V); s.alb=al; s.rough=clamp(ro,.12,1.0); s.sun=lit; s.ao=mix(1.0,sat(q.w*1.5+.1),.55*(1.0-.8*sd))*(1.0-.62*can)*(1.0-.6*dug); s.spec=mix(sp,.04,wet); s.trans=.16*turf*green+.30*f*smoothstep(uTree*.6,uTree,d);
 if(sn>.4&&d<60.0){ float w=exp2(ceil(log2(max(fp*1.4,.006)))); ivec2 c=ivec2(floor(p/w)); float a=ih(c),b=ih(c+71); // crystals that lie at the right angle flash in the sun
  s.emi=uSunCol*farShadow(vP)*smoothstep(.994,1.0,dot(normalize(Ns+1.6*(vec3(a,b,fract(a*57.3+b*13.7))-.5)),normalize(uSun+V)))*(sn-.4)*1.6*smoothstep(60.0,15.0,d); }
 emit(shade(s,N),Ns,s.rough,vec2(0),0.0);
#endif
}`;
