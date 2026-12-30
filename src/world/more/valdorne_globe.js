// The snow globe: a glass ball of forty metres on a turned wooden foot, and inside it Small Valdorne, knee-high, where it never stops snowing.
import { asin, atan2 } from '../../core/exact.js';
import * as THREE from 'three';
import { PB, M } from '../prefabs.js';
import { rng, clamp, smooth, damp } from '../../core/util.js';
import { Spot } from './valdorne_kit.js';
import { AT } from './valdorne_at.js';
import { TAU, turned, disc, ball, hoop, tube, hut, pane, fence, stairs, archFrame, sin, cos, hypot, lerp } from './valdorne_shapes.js';
const P = 5, CY = 17, R0 = 21.5, WOOD = 0x6b1f1a, BRASS = 0xd2a13c, SNOW = 0xeef3f8;
const round = y => Math.sqrt(Math.max(0, R0 * R0 - (y - CY) ** 2));
// the small mountains: [x, z, height, how wide]
const PEAKS = [[-4.4, -9.6, 9.5, 5.4], [3.4, -9.4, 12.4, 6.2], [9.4, -5.6, 7.2, 4.6], [-10, -4.2, 6.8, 4.6], [-.6, -5.4, 4.6, 3.4], [11.4, -.6, 2.6, 2.7], [-6.4, -5.2, 3.8, 3]];
const hill = (x, z) => { let h = .12; for (const [a, b, t, w] of PEAKS) { const d = hypot(x - a, z - b) / w; if (d < 1) h = Math.max(h, .12 + t * (1 - d) ** 1.25 * (.86 + .14 * sin(x * 2.3 + z * 1.7) * cos(z * 2.9 - x))); } return h * smooth(14.4, 12.6, hypot(x, z)) + .02; };
// the line of the small railway: once round the town
const rail = t => [.3 + cos(t * TAU) * 9.2, 4.2 + sin(t * TAU) * 8];
const COL = [0xf1dfae, 0xe8b7a0, 0xc9d8e2, 0xe9e3d2, 0xb9d3b4, 0xe6c678, 0xd99a86, 0xdcd0ea];

// rows of small houses with streets a visitor can walk through: [x0, x1, z]
const ROWS = []; for (const [z, l] of [[-1.7, [[-4.9, -1.9], [-.5, 3.4], [4.7, 5.9]]], [1.2, [[-6.6, -3], [-1.6, 1.4], [2.9, 6.6]]], [4.2, [[-6.6, -3.3], [3.4, 7]]], [7.1, [[-5.8, -3.1], [3.2, 6.4]]], [9.9, [[-4.6, -2.2], [2.4, 4.8]]]]) for (const [a, b] of l) ROWS.push([a, b, z]);

function town(b, full) {
  const R = rng(4711);
  for (const [a, e, z] of ROWS) for (let x = a; x < e - .3;) {
    const w = Math.min(e - x, .85 + R() * .5), h = .62 + R() * .5, d = 1.15 + R() * .15, wall = [COL[R.int(0, 7)], .8], v = R(); b.at(x + w / 2, P + .12, z, 0);
    if (!full) { b.s(...wall).box(-w / 2, 0, -d / 2, w / 2, h, d / 2, 'b'); b.s(SNOW, .8).box(-w / 2, h, -d / 3, w / 2, h + .3, d / 3, 'b'); x += w; continue; }
    hut(b, w - .03, d, h, .38 + v * .24, { wall, roof: [SNOW, .85], gable: [0x8a5a3a, .9, 0, M.wood], over: .07, along: R() < .3 ? 'z' : 'x', thick: .06 });
    for (const s of [1, -1]) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { b.at(x + w / 2 + (i - .5) * w * .5 * s, P + .12 + .12 + j * h * .46, z + s * d / 2, s > 0 ? 0 : Math.PI); b.s(0xffdca0, .3, 0, M.lamp, 0, .22 + .5 * R()); b.quad([-.09, 0, .008], [.09, 0, .008], [.09, .2, .008], [-.09, .2, .008]); }
    x += w;
  }
  b.t = null;
}
function landscape(b, n = 48, m = 15) {
  // snow on the gentle parts, rock where it is steep
  const at = (i, j) => { const r = 14.4 * (j / m) ** .9, a = i / n * TAU, x = cos(a) * r, z = sin(a) * r; return [x, P + hill(x, z), z]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = at(i, j), q = at(i, j + 1), r = at(i + 1, j + 1), s = at(i + 1, j), e = [0, 2].map(k => q[k] - p[k]), g = Math.abs(q[1] - p[1]) / hypot(...e), k = smooth(.95, 1.5, g + .3 * sin(p[0] * 9 + p[2] * 7)); b.s(k > .5 ? 0x7d828a : SNOW, .85); b.quad(p, s, r, q); }
}
function near(b) {
  // forecourt and foot
  b.s(0xb9b1a2, .9, 0, M.stone); turned(b, [[33.6, -1.4], [30.4, -.02], [30, 0]], 40); disc(b, 0, 0, 0, 30.05, 40, 1, 24);
  b.s(WOOD, .32); turned(b, [[25, -.6], [25, .7], [24.2, 1.1], [23.7, 1.5], [23.7, 3], [24, 3.3]], 56); turned(b, [[22.8, 3.75], [21.6, 4.2], [19.8, 4.55], [18.7, 4.75]], 56);
  b.s(BRASS, .28, 1); turned(b, [[24, 3.3], [24.25, 3.42], [24.25, 3.62], [22.8, 3.75]], 56); turned(b, [[18.7, 4.75], [18.7, 5.06], [17.7, 5.06]], 56); turned(b, [[25, .7], [25.12, .82], [24.2, 1.1]], 56);
  for (let i = 0; i < 40; i++) { const a = (i + .5) / 40 * TAU; if (Math.abs(a - TAU / 4) < .2) continue; ball(b, [cos(a) * 23.75, 2.25, sin(a) * 23.75], .26, 6, 4); }
  // the way in: steps between two cheeks, a landing, a brass arch in the glass
  b.s(0xcfc7b6, .85, 0, M.stone, 0, 1); stairs(b, 0, 5.6, 0, P, 35, 25, 16); b.quad([-2.8, P, 25], [2.8, P, 25], [2.8, P, 17.4], [-2.8, P, 17.4], [0, 0, 5.6, 7.6]);
  for (const s of [1, -1]) { b.s(WOOD, .35); b.quad([s * 2.8, 0, 35.4], [s * 3.4, 0, 35.4], [s * 3.4, .9, 35.4], [s * 2.8, .9, 35.4]); for (const u of [2.8, 3.4]) { b.quad([s * u, -1.2, 35.4], [s * u, -1.2, 18], [s * u, P + .9, 18], [s * u, P + .9, 25]); b.tri([s * u, -1.2, 35.4], [s * u, P + .9, 25], [s * u, .9, 35.4]); } b.quad([s * 2.8, .9, 35.4], [s * 3.4, .9, 35.4], [s * 3.4, P + .9, 25], [s * 2.8, P + .9, 25]); b.quad([s * 2.8, P + .9, 25], [s * 3.4, P + .9, 25], [s * 3.4, P + .9, 18], [s * 2.8, P + .9, 18]);
    b.s(BRASS, .28, 1); tube(b, [[s * 3.1, 1.25, 35.2], [s * 3.1, P + 1.3, 25], [s * 3.1, P + 1.3, 18.4]], .09, 8); ball(b, [s * 3.1, 1.3, 35.3], .32, 10, 6); b.s(0xffe2a8, .3, 0, M.lamp, 0, .9); ball(b, [s * 3.1, P + 1.9, 25], .34, 10, 6); b.s(BRASS, .3, 1); b.cyl([s * 3.1, P + .9, 25], [s * 3.1, P + 1.6, 25], .1, .08, 8); }
  b.s(BRASS, .25, 1); archFrame(b, 0, P, 17.2, 5.4, 5.6, .45, 1.6, 12);
  // inside: a boarded walk all round, then the small land behind a low rail
  b.s(0x9b6a40, .7, 0, M.wood); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, c = (i + 1) / 48 * TAU, p = (r, t) => [cos(t) * r, P + .03, sin(t) * r]; b.quad(p(17.75, a), p(14.3, a), p(14.3, c), p(17.75, c), [a * 16, 0, c * 16, 3.4], [0, 1, 0]); }
  landscape(b); town(b, true);
  // the frozen lake with its dam, the square with the tree, the church, the observatory
  b.s(0x9fc4d6, .06); disc(b, -11.4, P + .2, 1.6, 2.1, 20); b.s(0xdfe7ee, .8); hoop(b, -11.4, P + .16, 1.6, 2.2, .14, 24, 6);
  b.s(0xe9dfc6, .8); b.box(-1, P + .1, 3.1, .4, P + 1.5, 5.3); b.box(-.9, P + .1, 5.2, .3, P + 2.6, 6); b.s(0x5d8f7d, .5, .3); b.cyl([-.3, P + 2.6, 5.6], [-.3, P + 4.1, 5.6], .62, .02, 4); b.s(SNOW, .85); b.quad([-1.1, P + 1.5, 5.3], [-.3, P + 2.1, 5.3], [-.3, P + 2.1, 3], [-1.1, P + 1.5, 3]); b.quad([-.3, P + 2.1, 5.3], [.5, P + 1.5, 5.3], [.5, P + 1.5, 3], [-.3, P + 2.1, 3]); b.s(0xffcf80, .3, 0, M.lamp, 0, .7); for (let i = 0; i < 4; i++) for (const s of [1, -1]) { b.quad([-.3 + s * .71, P + .5, 3.5 + i * .5], [-.3 + s * .71, P + .5, 3.7 + i * .5], [-.3 + s * .71, P + 1.1, 3.7 + i * .5], [-.3 + s * .71, P + 1.1, 3.5 + i * .5]); } disc(b, -.3, P + 2.15, 5.6, .001, 4);
  b.s(0x2f5a3c, .9); for (let i = 0; i < 5; i++) b.cyl([1.5, P + .3 + i * .46, 5.6], [1.5, P + 1.15 + i * .46, 5.6], .95 - i * .17, .03, 10); const R = rng(8); for (let i = 0; i < 34; i++) { const h = i / 34, a = i * 2.4; b.s([0xffd060, 0xff6a4a, 0x7ab8ff, 0x9be08a][i & 3], .3, 0, M.lamp, 0, 1); ball(b, [1.5 + cos(a) * (.92 - h * .8), P + .5 + h * 2.1, 5.6 + sin(a) * (.92 - h * .8)], .045, 5, 3); } b.s(0xffe27a, .3, 0, M.lamp, 0, 1); ball(b, [1.5, P + 3.05, 5.6], .13, 6, 4);
  b.s(0xe7e2d4, .7); b.cyl([11.4, P + 2.2, -.6], [11.4, P + 3.3, -.6], .8, .8, 16); b.s(0x6f9f90, .4, .5); ball(b, [11.4, P + 3.3, -.6], .82, 14, 7); b.s(BRASS, .3, 1); b.cyl([11.4, P + 3.6, -.6], [12.2, P + 4.4, -.2], .12, .16, 8);
  // small trees
  for (let i = 0; i < 230; i++) { const a = R() * TAU, r = 3 + R() * 11, x = cos(a) * r, z = sin(a) * r, h = hill(x, z); if (h > 5.4 || ROWS.some(([p, q, w]) => x > p - .5 && x < q + .5 && Math.abs(z - w) < 1.1) || z > -2.6 && hypot((x - .3) / 9.2, (z - 4.2) / 8) < 1 || hypot(x + 11.4, z - 1.6) < 2.6 || Math.abs(hypot((x - .3) / 9.2, (z - 4.2) / 8) - 1) < .1 || hypot(x + 9.8, z - 8.6) < 1.2) continue; const s = .5 + R() * .6; b.s(R() < .4 ? 0xdfe9ee : 0x3b6148, .9); b.cyl([x, P + h - .05, z], [x, P + h + s, z], s * .3, .01, 5, 0); }
  // the railway: a bed, two rails
  b.s(0x6a5a4a, .9); const N = 90; for (let i = 0; i < N; i++) { const [x, z] = rail(i / N), [u, w] = rail((i + 1) / N), l = hypot(u - x, w - z) || 1, nx = (w - z) / l, nz = -(u - x) / l, h = P + .2; for (const [e, f, g] of [[-.2, .2, 0], [-.13, -.1, .04], [.1, .13, .04]]) { b.s(g ? 0xb8bcc0 : 0x6a5a4a, g ? .35 : .9, g ? 1 : 0); b.quad([x + nx * e, h + g, z + nz * e], [u + nx * e, h + g, w + nz * e], [u + nx * f, h + g, w + nz * f], [x + nx * f, h + g, z + nz * f]); } }
  // and in its meadow a snow globe with a smaller Valdorne in it
  b.s(WOOD, .3); turned(b, [[.62, P], [.62, P + .22], [.5, P + .4], [.42, P + .46]], 18, -9.8, 8.6); b.s(0xffffff, .2, 0, M.neon, 1, .5); ball(b, [-9.8, P + .86, 8.6], .5, 16, 10); b.s(BRASS, .3, 1); hoop(b, -9.8, P + .44, 8.6, .46, .045, 18, 6);
  // the crank that shakes everything
  b.s(WOOD, .35); b.cb(6.6, P, 14.7, .9, 1.05, .7); b.s(BRASS, .25, 1); b.cb(6.6, P + 1.05, 14.7, 1.02, .07, .82); hoop(b, 6.6, P + 1.65, 14.7, .55, .05, 20, 6, 0); b.bar([6.05, P + 1.65, 14.7], [7.15, P + 1.65, 14.7], .05); b.bar([6.6, P + 1.1, 14.7], [6.6, P + 2.2, 14.7], .05); b.s(0xb3372a, .4); ball(b, [7.15, P + 1.65, 15], .11, 8, 6);
}
function far(b) {
  b.s(WOOD, .35); turned(b, [[25.5, -1.4], [25, .7], [23.7, 1.4], [24, 3.4], [18.7, 4.8], [17.7, P]], 24); b.s(BRASS, .3, 1); turned(b, [[24, 3.3], [24.3, 3.5], [22.8, 3.75]], 24); b.s(0xcfc7b6, .85); b.quad([-2.8, 0, 35], [2.8, 0, 35], [2.8, P, 25], [-2.8, P, 25]); b.quad([-2.8, P, 25], [2.8, P, 25], [2.8, P, 17.4], [-2.8, P, 17.4]);
  landscape(b, 20, 7); town(b, false); b.s(0x2f5a3c, .9); b.cyl([1.5, P, 5.6], [1.5, P + 3, 5.6], .95, .03, 6);
}
export function build(c) {
  const s = new Spot(c, ...AT.globe); s.free(0, 0, 44); s.free(0, 34, 8);
  s.disc(0, 0, 33.2, -2, -.75, 20); s.disc(0, 0, 31.8, -2, -.35, 20); s.disc(0, 0, 30.2, -2, 0, 20); s.disc(0, 0, 25, -1, .9, 20); s.disc(0, 0, 24, -1, 3.5, 20); s.disc(0, 0, 21.8, 0, 4.4, 20); s.disc(0, 0, 18.6, 0, P, 20);
  s.ramp(0, 35, 0, 0, 25, P, 5.6); s.box(0, 21.5, 5.6, 7.4, -1, P); for (const e of [1, -1]) { s.ramp(e * 3.1, 35.4, .9, e * 3.1, 25, P + .9, .6); s.box(e * 3.1, 21.6, .6, 6.8, 0, P + .9); }
  // the glass: with a gap at the door
  const q = TAU / 4, g = .16; s.curve(0, 0, 18.4, 20.4, q + g, q + TAU - g, P, 10.4, 20); for (const [a, d] of [[10.4, 15], [15, 20], [20, 25], [25, 28.5], [28.5, 31.5], [31.5, 34], [34, 36]]) s.curve(0, 0, Math.min(round(a), round(d)) - .35, Math.max(round(a), round(d)), 0, TAU, a, d, 20); s.disc(0, 0, 9.2, 36, 37.3, 14); s.disc(0, 0, 5.4, 37.3, 38.2, 12);
  // what is solid in the small land: the rows, the church, the mountains as round steps
  for (const [a, b, z] of ROWS) s.box((a + b) / 2, z, b - a, 1.2, P, P + 1.05); s.box(-.3, 4.5, 1.4, 2.9, P, P + 1.9); s.disc(1.5, 5.6, .5, P, P + 2.6, 6); s.disc(-9.8, 8.6, .6, P, P + .5, 8); s.box(6.6, 14.7, .9, .7, P, P + 1.1);
  for (const [x, z, t, w] of PEAKS) for (let h = .7; h < t - .4; h += .9) { const r = w * (1 - (h / t) ** .8); if (r > .35) s.disc(x, z, r, P, P + h, 8); }
  s.draw(near, far, 42, { split: 300 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16, x = cos(a) * 27.6, z = sin(a) * 27.6; if (Math.abs(x) < 7 && z > 0) continue; s.put(i & 1 ? 'bench' : 'lampOld', x, i & 1 ? -.16 : 0, z, TAU / 4 - a); }
  for (const e of [1, -1]) { s.put('lampOld', e * 5.2, 0, 28.6, e * TAU / 4); s.put('planter', e * 8, -.16, 28); s.put('planter', e * 11, -.16, 26.8); }
  for (const a of [.5, 2.64, 3.9, 5.5]) s.put('bench', cos(a) * 16.9, P - .13, sin(a) * 16.9, -a - TAU / 4);
  s.lamp(0, P + 9, 6, 1.1, 24); s.lamp(-7, P + 6, 8, .7, 18); s.lamp(8, P + 6, 6, .7, 18); s.lamp(0, P + 14, -6, .9, 26);
  s.body(3.6, P, 15.8, Math.PI, 'point'); s.body(-6, P, 14.8, 2.7, 'look'); s.body(-12.4, P, -9.4, .9, 'phone'); s.body(8, 0, 29, 3.4, 'look');
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .2; if (Math.abs(a - TAU / 4) > .55) s.tree(cos(a) * (38 + i % 3 * 4), sin(a) * (38 + i % 3 * 4), 'fir', .7 + i % 4 * .16); }
}

// the glass, the snow in it, the small train; and what happens when somebody turns the crank
export function live(G) {
  const [X, Y, Z, yaw] = AT.globe, un = { uAt: { value: new THREE.Vector3(X, Y + CY, Z) }, uGo: { value: new THREE.Vector2(0, 0) }, uYaw: { value: yaw } };
  const b = new PB(), n = 40, m = 26, y0 = asin((P - CY) / R0); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = lerp(y0, Math.PI / 2, j / m), t = i / n * TAU, p = [cos(a) * cos(t), sin(a), cos(a) * sin(t)]; b.v([p[0] * R0, p[1] * R0, p[2] * R0], p); if (i && j) { const q = b.n - 1; b.I.push(q, q - 1, q - n - 1, q - 1, q - n - 2, q - n - 1); } }
  const g = new THREE.BufferGeometry(), d = b.data(); g.setAttribute('position', new THREE.BufferAttribute(d.P, 3)); g.setIndex(new THREE.BufferAttribute(d.I, 1));
  const glass = G.fx.mk(g, `in vec3 position; uniform vec3 uAt; uniform float uYaw; out vec3 vP,vN,vL; out float vW; void main(){ vL=position; float c=cos(uYaw),s=sin(uYaw); vN=vec3(position.x*c+position.z*s,position.y,-position.x*s+position.z*c)/${R0.toFixed(1)}; vP=vN*${R0.toFixed(1)}+uAt; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1); vW=gl_Position.w; }`,
    `in vec3 vP,vN,vL; in float vW; uniform sampler2D tNoise; void main(){ if(abs(vL.x)<2.7&&vL.y<-6.4&&vL.z>0.0) discard; vec3 V=normalize(uCam-vP),N=normalize(vN); float s=soft(vW,.02),c=abs(dot(N,V)),f=pow(1.0-c,2.6),far=smoothstep(3600.0,2200.0,distance(uCam,vP)); bool out_=dot(N,V)>0.0;
     vec3 day=max(uSunL,vec3(0)),R=reflect(-V,N); vec3 sky=mix(vec3(.62,.72,.80),vec3(.42,.60,.92),sat(R.y)); vec3 c3=sky*day*f*.62; float a=f*.34;
     if(out_){ vec3 X=normalize(cross(vec3(0,1,0),V)),U=cross(V,X); vec2 q=vec2(dot(N,X),dot(N,U)); /* the window every glass ball mirrors */ float w=smoothstep(.0,.05,.30-abs(q.x+.42))*smoothstep(.0,.05,.22-abs(q.y-.46-q.x*.12))*smoothstep(.012,.03,abs(q.x+.42))*smoothstep(.012,.03,abs(q.y-.46)); c3+=day*w*.20; float h=pow(sat(dot(R,uSun)),700.0); c3+=day*h*9.0; c3+=vec3(1.0,.72,.40)*uNight*(.030*c+.05*f); }
     float dust=smoothstep(.55,.9,texture(tNoise,vL.xz*.05+vL.y*.03).r)*smoothstep(-6.0,-12.0,vL.y)*.5; c3+=day*dust*.30; a+=dust*.3; o=vec4(c3,a)*s*far; }`, un);
  const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.instanceCount = G.P.lean ? 900 : 1500;
  const snow = G.fx.mk(q, `in vec3 position; uniform vec3 uAt; uniform vec2 uGo; out vec2 vQ; out float vA,vW; void main(){ float id=float(gl_InstanceID); vec2 h=hash22(vec2(id,3.0)),k=hash22(vec2(id*1.7,11.0)); float r=20.6*sqrt(h.x),a=h.y*6.2832+uGo.y*(1.2+k.x*2.2)*(1.0-.5*h.x),v=.55+.8*k.y,y=mod(k.x*33.0-uTime*v+uGo.y*(3.0+5.0*k.y),33.0)-12.0; vec3 p=vec3(cos(a)*r,y,sin(a)*r)+vec3(sin(uTime*.7+id),0,cos(uTime*.6+id*1.3))*.5; vA=smoothstep(20.9,19.6,length(p)); float D=distance(p+uAt,uCam); if(vA<=0.0||h.y>.42+uGo.x&&k.y>.4) { gl_Position=vec4(2,2,2,1); return; } float s=.030+.035*k.x+D*.00035; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(p+uAt+(X*position.x+Up*position.y)*s,1); vW=gl_Position.w; }`,
    `in vec2 vQ; in float vA,vW; void main(){ float a=smoothstep(1.0,.3,length(vQ))*vA*soft(vW,.05); o=vec4((uSunL*vec3(.95,.98,1.0)+vec3(1.0,.80,.55)*uNight*.55)*a*.9,a*.9); }`, un);
  let go = 0, spin = 0, T = 0, k = 0; const cars = [0, 1, 2].map(i => Object.assign(G.world.thing('vdTrain', X, Y + P, Z, 0, i ? 1 : 1.12), { keep: 1 }));
  const s = sin(yaw), c = cos(yaw), put = (o, t) => { const [x, z] = rail(((t % 1) + 1) % 1), [u, w] = rail((((t + .004) % 1) + 1) % 1); o.x = X + x * c + z * s; o.z = Z - x * s + z * c; o.y = Y + P + .22; o.yaw = atan2(u - x, w - z) + yaw; };
  return {
    update(dt) {
      const d = hypot(G.P.camera.position.x - X, G.P.camera.position.z - Z), on = d < 520; glass.visible = d < 3600; snow.visible = on; T += dt;
      if (on) cars.forEach((o, i) => put(o, T * .02 - i * .021));
      spin = damp(spin, go > 0 ? 2.4 : 0, go > 0 ? 3 : .5, dt); go -= dt; un.uGo.value.x = damp(un.uGo.value.x, go > 0 ? .6 : 0, go > 0 ? 4 : .35, dt); un.uGo.value.y += spin * dt;
    },
    run: { globe() { go = 6; k = 0; let t = 0; const l = [784, 988, 1175, 880, 1319, 1175, 988, 1480, 1319, 1175, 880, 784], p = { x: X, y: Y + P + 6, z: Z }; G.audio.play('whoosh', { v: 1, r: .5 }); G.cam.shake?.(.25); return { update(dt) { t += dt; if (k < l.length && t > k * .42) G.audio.note('chime', l[k++], 2.4, { at: p, ref: 60, v: .8 }); return t > 6; }, stop() { go = 0; } }; } },
    dispose() { for (const e of [glass, snow]) { e.parent?.remove(e); e.geometry.dispose(); e.material.dispose(); } for (const o of cars) G.world.unthing(o); }
  };
}
