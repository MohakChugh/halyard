// A tunnel from inside: the shape of its arch, what is drawn there, and how its lamps light the walls and the road. The ways of the four lands use it (lands/ways.js), and the tube of New Meridian.
import { sin, cos, hypot } from '../core/exact.js';
const { sqrt, min, PI } = Math;
// The wall stands WALL metres beside the road and goes straight up to SPRING; above that it is half an ellipse, RISE high. A lamp hangs on both sides every GAP metres; where a tunnel has no other end, there are none further in than LIT
export const WALL = .7, SPRING = 3.4, RISE = 3.1, GAP = 12, LIT = 124;
// so deep goes what stands round a mouth: on a bank the way lies up to 3.8 m above the ground beside it
export const FOOT = -5;
// The steel door beside the mouths of Hanlu Bay: how far from the wall of the tunnel its middle is, and the steps from it down to the ground: how many, how high and deep, and how far they stand out from the wall
export const DOOR = 3.25, STAIR = { n: 9, up: .19, go: .27, out: 1.65 };
// how far from the middle of the road the wall is at a height above it; h: half the width of the road. Less than nothing: there is only rock
export const room = (h, y) => y >= SPRING + RISE ? -1 : (h + WALL) * (y < SPRING ? 1 : sqrt(1 - ((y - SPRING) / RISE) ** 2));

// One stretch of tunnel. cell(x, z, solid): the mesh a piece goes into (GB in ground.js); at(s, o): the middle of the road there, with the direction to its right-hand side; T: the places of its cross-sections; h: half the width of the road.
// style: 0 Hanlu Bay, 1 Carillon, 2 Valdorne, 3 Ravipura, 4 New Meridian; L: how long it is if both ends are open, otherwise 0; tracks: where the rails lie, for a railway
export function lining(cell, at, T, h, { style, L = 0, tracks = null }) {
  const w = h + WALL, s0 = T[0], end = T[T.length - 1] - s0, ON = .2 + style * .04, N = 14, KERB = .07, both = f => [-1, 1].flatMap(f);
  // a strip of faces between the cross-sections a and b. rows: [side, height, looks to the side, looks up, how far across (see bored())]
  const band = (g, a, b, sa, sb, rows, k, W, sd) => {
    const o = g.c, n = rows.length, dx = b.x - a.x, dz = b.z - a.z;
    for (const [q, s] of [[a, sa], [b, sb]]) for (const [x, y, nx, ny, u] of rows) g.v(q.x + q.nx * x, q.y + y, q.z + q.nz * x, q.nx * nx, ny, q.nz * nx, s, u, L, W, k, sd);
    for (let i = 0; i + 1 < n; i++) {
      const [x0, y0, nx, ny] = rows[i], [x1, y1] = rows[i + 1], ux = a.nx * (x1 - x0), uy = y1 - y0, uz = a.nz * (x1 - x0), A = o + i, B = A + n;
      uy * dz * a.nx * nx + (uz * dx - ux * dz) * ny - uy * dx * a.nz * nx > 0 ? g.quad(A, A + 1, B + 1, B) : g.quad(A, B, B + 1, A + 1);
    }
  };
  const wall = [[-w, 0, 1, 0, 0]];
  for (let i = 0; i <= N; i++) { const t = PI - PI * i / N, c = cos(t), s = sin(t), m = 1 / hypot(c / w, s / RISE); wall.push([c * w, SPRING + s * RISE, -c / w * m, -s / RISE * m, 1 + i / N]); }
  wall.push([w, 0, -1, 0, 3]);
  const parts = [wall, ...both(e => [[[e * w, KERB, 0, 1, 10 + e * w], [e * h, KERB, 0, 1, 10 + e * h]], [[e * h, KERB, -e, 0, 30 + e * h], [e * h, 0, -e, 0, 30 + e * h]]]),
    // the tray that carries the cables: floor, lip and underside
    ...both(e => [[[e * w, 3.05, 0, 1, 40], [e * (w - .28), 3.05, 0, 1, 40.28]], [[e * (w - .28), 3.13, -e, 0, 45], [e * (w - .28), 3.04, -e, 0, 45]], [[e * (w - .28), 3.04, 0, -1, 45], [e * w, 3.04, 0, -1, 45]]])];
  const rails = (tracks ?? []).flatMap(c => [-.72, .72].flatMap(e => [[[c + e - .035, 0, -1, 0, c], [c + e - .035, .15, -1, 0, c]], [[c + e - .035, .15, 0, 1, c], [c + e + .035, .15, 0, 1, c]], [[c + e + .035, .15, 1, 0, c], [c + e + .035, 0, 1, 0, c]]]));
  let a = at(s0, {});
  for (let i = 1; i < T.length; i++) {
    const b = at(T[i], {}), g = cell(a.x, a.z, 1), draw = (rows, k, W, sd) => band(g, a, b, T[i - 1] - s0, T[i] - s0, rows, k, W, sd);
    draw([[-h, 0, 0, 1, -h], [h, 0, 0, 1, h]], tracks ? 17 : 18, h * 2, ON); for (const r of parts) draw(r, 19, w, style); for (const r of rails) draw(r, 21, h * 2, ON); a = b;
  }
  // the lamps: long boxes under the haunch, their glass turned towards the road. P: so far from the wall, so far down along it
  const t = .585, m = 1 / hypot(cos(t) / w, sin(t) / RISE), ex = cos(t) / w * m, ey = sin(t) / RISE * m, X = cos(t) * w, Y = SPRING + sin(t) * RISE;
  for (let S = GAP / 2; S < min(end - 1, L ? end : LIT); S += GAP) for (const e of [-1, 1]) {
    const p = at(s0 + S - .62, {}), q = at(s0 + S + .62, {}), g = cell(p.x, p.z, 1), P = (d, v) => [e * (X - ex * d + ey * v), Y - ey * d - ex * v];
    const side = (A, B, nx, ny, part) => band(g, p, q, S - .62, S + .62, [[...A, e * nx, ny, 50], [...B, e * nx, ny, 50]], 19, w, part + style);
    side(P(.17, -.13), P(.17, .13), -ex, -ey, 10); side(P(0, -.16), P(.17, -.13), -ey, ex, 20); side(P(.17, .13), P(0, .16), ey, -ex, 20);
    for (const [o, z] of [[p, -1], [q, 1]]) { const n = g.c; for (const [x, y] of [P(0, -.16), P(.17, -.13), P(.17, .13), P(0, .16)]) g.v(o.x + o.nx * x, o.y + y, o.z + o.nz * x, o.nz * z, 0, -o.nx * z, S, 50, L, w, 19, 20 + style); g.quad(n, n + 1, n + 2, n + 3); g.quad(n, n + 3, n + 2, n + 1); }
  }
  // nobody gets to see the end of one that leads into another land: it is black
  if (!L) { const g = cell(a.x, a.z, 1), o = g.c; for (const [x, y] of wall) g.v(a.x + a.nx * x, a.y + y, a.z + a.nz * x, -a.nz, 0, a.nx, end, 50, L, w, 19, 30); for (let i = 1; i + 1 < wall.length; i++) { g.quad3(o, o + i, o + i + 1); g.quad3(o, o + i + 1, o + i); } }
}

// For the shader of the ground (ground.js). under(): how the lamps of a tunnel light a place in it, and how little daylight gets there. o: metres into the tunnel, to the side and above the road; n, v: where it looks, and from where it is looked at, in the same measure.
// frame(): the direction in which the metres into the tunnel grow. bored(): walls, kerbs, trays and lamps. S: metres in; how far across (0 to 3: up, over and down the wall, 10 + side: a kerb, 30 + side: its front, 40: a tray, 50: a lamp)
export const TUNNEL = /* glsl */`
vec3 glow(int st){ return st==1?vec3(1.0,.60,.25):st==0?vec3(.86,1.0,1.04):st==3?vec3(1.0,.74,.42):st==4?vec3(1.0,.86,.62):vec3(1.0,.80,.54); }
void under(vec3 o,vec3 n,vec3 v,float w,float L,int st,inout Surf s){
 float d=L>0.0?min(o.x,L-o.x):o.x,on=L>0.0?1.0:smoothstep(${LIT + 6}.0,${LIT - 34}.0,o.x),e=.020,g=0.0,al=max(s.rough*s.rough,.014),nv=max(dot(n,v),.03);
 for(int i=-1;i<2;i++) for(int j=-1;j<2;j+=2){ vec3 l=vec3((floor(o.x/${GAP}.0)+.5+float(i))*${GAP}.0-o.x,float(j)*w*.79-o.y,4.93-o.z); float r=dot(l,l)+.30; l*=inversesqrt(r); float c=max(dot(n,l),0.0),q=c/r; e+=q; g+=q*min(D_GGX(max(dot(n,normalize(l+v)),0.0),al)*V_Smith(nv,c,al),40.0); }
 vec3 c=glow(st)*on*mix(12.0,7.0,uNight); s.emi+=c*(s.alb*e*(1.0-s.metal)+mix(vec3(.045),s.alb,s.metal)*g); s.room=max(s.room,1.0-1.0/(1.0+d*d*.035)); }
vec3 frame(float a,vec3 N){ return normalize(cross(dFdy(vP),N)*dFdx(a)+cross(N,dFdx(vP))*dFdy(a)+1e-7); }
void bored(vec2 S,float w,float L,int st,vec3 V,inout vec3 N,inout Surf s){
 int part=st/10; st-=part*10; float a=S.x,u=S.y,px=max(fwidth(a),fwidth(vP.y))+1e-4; if(part==3){ s.alb=vec3(0); s.spec=0.0; s.room=1.0; return; } if(part==1){ s.alb=vec3(.02); s.emi=(L==0.0&&a>${LIT - 20}.0?.4:1.0)*mix(glow(st),vec3(1),.35)*3.4; s.room=1.0; return; }
 float al=(u-1.0)*3.14159265,bow=1.5708*(1.5*(w+3.1)-sqrt(w*3.1)),x=u<1.0?-w:u>2.0?w:-w*cos(al),y=u<1.0?u*3.4:u>2.0?(3.0-u)*3.4:3.4+3.1*sin(al),p=u<1.0?y:u>2.0?6.8+bow-y:3.4+(u-1.0)*bow; /* where this is, and how many metres of wall lie before it */
 vec3 T=frame(a,N); vec2 q=vec2(a,p); vec4 big=texture(tNoise,vec2(a/41.0,p/23.0)),mid=texture(tNoise,q*.077+.3),fin=texture(tNoise,q*.31+.7);
 if(part==2||u>39.0){ x=(part==2?.80:.97)*sign(dot(N,cross(T,vec3(0,1,0))))*-w; y=3.1; s.alb=part==2?vec3(.05,.055,.055):vec3(.17,.175,.175)*(.7+.5*mid.r); s.metal=.7; s.rough=.5; if(u<44.0){ s.alb=mix(vec3(.012),vec3(.05,.018,.014),step(.72,fract((u-40.0)*9.0)))*(.6+.8*fin.r); s.metal=0.0; } }
 else if(u>9.0){ /* a kerb of slabs a metre long, and its front */ bool top=u<20.0; x=u-(top?10.0:30.0); y=.05; vec3 c=texture(tCol,vec3(vec2(a,top?x:vP.y)/2.4,4.0),uMip.x).rgb; s.alb=c*(st==1?vec3(.40,.37,.34):st==3?vec3(.74,.60,.46):vec3(.62))*(.55+.5*mid.g)*mix(.3,1.0,smoothstep(.5,.485-px,abs(fract(a)-.5))); if(top) s.alb*=.6+.4*smoothstep(.0,.16,w-abs(x)); else if(st==0) s.alb=mix(s.alb,fract(a/1.2)>.5?vec3(.62,.44,.03):vec3(.02),.8*(.6+.5*fin.g)); s.rough=.8; }
 else { // water runs down (drip), salt grows out of the joints between the rings, which are eight metres long
  float r=abs(fract(a/8.0+.5)-.5)*8.0,ring=1.0-smoothstep(.012,.022+px,r); vec4 r1=texture(tNoise,vec2(a*.31,p*.022+.4)),r2=texture(tNoise,vec2(a*1.27,p*.05+.1)); float drip=smoothstep(.55,.80,r1.b*.7+r2.r*.3),salt=smoothstep(.56,.72,r2.b*.6+r1.r*.4)*smoothstep(1.3,.0,r)*smoothstep(1.2,3.6,y),lo; vec3 c,n0,n1;
  if(st==0||st==4){ /* enamelled plates or tiles up to three metres, plain concrete over them */ lo=step(y,3.0); vec2 g=st==4?vec2(.30,.15):vec2(1.5,1.0),k=vec2(a,y)/g; if(st==4) k.x+=.5*mod(floor(k.y),2.0); vec2 f=min(fract(k),1.0-fract(k))*g; vec3 h=hash32(floor(k)+7.0); float w0=st==4?.003:.006,jt=smoothstep(w0,w0+.004+px,min(f.x,f.y)); vec3 pan=(st==4?vec3(.66,.63,.53):vec3(.60,.63,.62))*(.90+.13*h.x)*(.80+.28*mid.g);
   pan=st==4?mix(pan,vec3(.10,.17,.20),bar(y,2.40,2.70)):mix(pan,vec3(.03,.16,.26),bar(y,2.3,2.55)); pan*=mix(.40,1.0,smoothstep(.0,1.2,y+.5*(mid.r-.5)))*(1.0-.35*drip)*mix(mix(.35,1.0,jt),1.0,smoothstep(.01,.08,px)*.7);
   vec3 up=texture(tCol,vec3(q/3.2,4.0),uMip.x).rgb*vec3(.42,.41,.39)*(.50+.62*big.g)*(1.0-.45*drip)*mix(1.0,.35,ring); n0=vec3(.5,.5,1); n1=texture(tNor,vec3(q/3.2,4.0),uMip.x).rgb; c=mix(mix(up,vec3(.46,.45,.42),salt*.4),pan,lo)*(1.0-.7*bar(y,2.97,3.05)); s.rough=mix(.86,mix(.6,.20,jt)+.3*smoothstep(1.2,.0,y)+.15*mid.r,lo); }
  else if(st==1){ /* brick, black from a hundred years of smoke, on a foot of stone */ lo=step(y,1.25); vec3 b=texture(tCol,vec3(q/2.05,1.0),uMip.x).rgb,z=texture(tCol,vec3(q/2.6,3.0),uMip.x).rgb; n1=texture(tNor,vec3(q/2.05,1.0),uMip.x).rgb; n0=texture(tNor,vec3(q/2.6,3.0),uMip.x).rgb; c=mix(b*vec3(.80,.66,.56),z*.62,lo)*(.55+.55*big.g)*mix(1.0,.28,smoothstep(2.0,6.0,y+2.2*(big.r-.5))); c=mix(c,vec3(.40,.38,.34)*(.5+.6*mid.r),salt*.6)*(1.0-.4*drip)*(1.0-.55*bar(y,1.2,1.3))*mix(1.0,.5,ring); s.rough=.88-.45*drip; }
  else if(st==2){ /* blasted rock, sprayed with concrete, granite blocks at its foot; much water finds its way through */ lo=step(y,1.7); vec3 z=texture(tCol,vec3(q/2.9,7.0),uMip.x).rgb,k=texture(tCol,vec3(q/4.6,16.0),uMip.x).rgb,k2=texture(tCol,vec3(q.yx/7.7+.3,4.0),uMip.x).rgb; n1=texture(tNor,vec3(q/4.6,16.0),uMip.x).rgb; n0=texture(tNor,vec3(q/2.9,7.0),uMip.x).rgb; c=mix(mix(k*.75,k2*.62,.45)*(.45+.7*big.r),z*.66*(.6+.5*big.g),lo); c=mix(c,vec3(.50,.47,.40)*(.6+.6*mid.g),salt*.7)*(1.0-.55*drip); s.rough=mix(.9,.22,drip); }
  else { /* sandstone up to the height of a rider, over it lime wash, yellow from lamps and dust, that comes off in places */ lo=step(y,2.2); vec3 z=texture(tCol,vec3(q/2.4,25.0),uMip.x).rgb,m=texture(tCol,vec3(q/3.0,6.0),uMip.x).rgb; n1=texture(tNor,vec3(q/3.0,6.0),uMip.x).rgb; n0=texture(tNor,vec3(q/2.4,25.0),uMip.x).rgb; c=mix(mix(m*vec3(.92,.80,.60),z*vec3(.95,.74,.56),smoothstep(.56,.66,big.b*.6+mid.r*.4)),z*vec3(1.02,.76,.56),lo)*(.62+.5*big.g)*(1.0-.4*drip); c=mix(c,vec3(.45,.12,.05),bar(y,2.02,2.2)*.8); s.rough=.9; }
  s.alb=c*mix(.40,1.0,smoothstep(.0,.6,y+.3*(mid.g-.5))); /* what the wheels throw up */ vec2 b=mix(n1,n0,lo).rg*2.0-1.0; N=normalize(N+(T*b.x+frame(p,N)*b.y)*smoothstep(70.0,20.0,length(cameraPosition-vP))*(st==2?1.3:.8)); }
 s.N=N; vec3 W=cross(T,vec3(0,1,0)); under(vec3(a,x,y),vec3(dot(N,T),dot(N,W),N.y),vec3(dot(V,T),dot(V,W),V.y),w,L,st,s);
}
`;
