// What is awake at Fort Contrary: a clock whose hands run backwards, the long swing, the letter cannons that shoot over the sea and back, water that climbs, a guard who snores, petals out of the umbrellas, gulls.
import * as THREE from 'three';
import { AT, on, bay } from './spots.js';
import { sin, cos, atan2, hypot, exp } from '../../core/exact.js';
import { KIND } from '../../game/fx.js';
import * as K from './fort_parts.js';
import * as Q from './fort_rooms.js';
const { PI, max, min, abs } = Math, TAU = PI * 2, WHITE = 0xffffff, PINK = [[.95, .42, .5], [1, .8, .82], [.98, .72, .3], [.6, .55, .9]], PAPER = [.9, .86, .76];

// ---- water that climbs out of the basin over the lip of the bowl: strands seen from the side, the pattern runs up them as fast as water would fall
const RISE = `in vec3 position; uniform vec3 uO; uniform vec4 uF; out vec2 vQ; out float vW,vK;
vec3 at(float s,vec2 d){ return uO+vec3(d.x,0,d.y)*mix(uF.z,uF.x,s)+vec3(0,mix(uF.w,uF.y,s*s),0); }
void main(){ float s=position.y,a=position.z*6.2831853; vec2 d=vec2(cos(a),sin(a)); vec3 c=at(s,d),e=normalize(cross(at(s+.03,d)-c,cameraPosition-c)); float w=mix(.19,.30,s)*(1.0+.16*sin(s*17.0+uTime*8.0+position.z*40.0)); vec3 p=c+e*position.x*w; vQ=vec2(position.x,s); vK=position.z*9.7; gl_Position=projectionMatrix*viewMatrix*vec4(p,1); vW=gl_Position.w; }`;
const WET = `in vec2 vQ; in float vW,vK; uniform sampler2D tNoise; void main(){ float x=abs(vQ.x),t=uTime*.62,n=texture(tNoise,vec2(vQ.x*.10+vK,vQ.y*.42+t)).r,m=texture(tNoise,vec2(vQ.x*.27-vK,vQ.y*1.15+t*2.6)).g,e=smoothstep(1.0,.25,x+(n-.5)*1.1*(.3+vQ.y)); float a=e*smoothstep(.30,.66,n*.6+m*.5+.16*(1.0-x))*soft(vW,.12)*smoothstep(1.0,.93,vQ.y)*smoothstep(0.0,.03,vQ.y); vec3 c=vec3(.70,.80,.84)*uSunL*(.30+1.5*m*m+.4*n); o=vec4(c*a,a*.72); }`;
function rising(G, at) {
  const { n, r0, y0, r1, y1 } = Q.FALL, p = [], ix = [], S = 12; for (let k = 0; k < n; k++) for (let i = 0; i <= S; i++) { const o = p.length / 3; p.push(-1, i / S, k / n, 1, i / S, k / n); if (i < S) ix.push(o, o + 1, o + 3, o, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return G.fx.mk(g, RISE, WET, { uO: { value: new THREE.Vector3(...at) }, uF: { value: new THREE.Vector4(r0, y0, r1, y1) } });
}
// ---- three letters Z that rise from somebody asleep. uK: how deep the sleep is
const ZV = `in vec3 position; uniform vec3 uO; uniform float uK; out vec2 vQ; out float vW,vA; void main(){ float k=fract(uTime/4.2+position.z/3.0); vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),T=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 c=uO+vec3(0,k*1.7,0)+R*(.16*sin(k*7.0+position.z)+k*.4); float s=mix(.05,.21,k),q=.3*sin(k*5.0+position.z*2.0); vec2 p=mat2(cos(q),sin(q),-sin(q),cos(q))*position.xy; vQ=position.xy; vA=smoothstep(0.0,.15,k)*smoothstep(1.0,.7,k)*uK; gl_Position=projectionMatrix*viewMatrix*vec4(c+(R*p.x+T*p.y)*s,1); vW=gl_Position.w; }`;
const ZF = `in vec2 vQ; in float vW,vA; float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*sat(dot(q,e)/dot(e,e))); } void main(){ float d=min(min(seg(vQ,vec2(-.6,.7),vec2(.6,.7)),seg(vQ,vec2(.6,.7),vec2(-.6,-.7))),seg(vQ,vec2(-.6,-.7),vec2(.6,-.7))),f=fwidth(d),a=smoothstep(.17+f,.17-f,d)*vA*soft(vW,.1); o=vec4(vec3(.95,.92,.82)*(uSunL*.55+.12)*a,a); }`;
function snore(G, at) { const p = [], ix = []; for (let k = 0; k < 3; k++) { const o = k * 4; p.push(-1, -1, k, 1, -1, k, 1, 1, k, -1, 1, k); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const uK = { value: 1 }; return { m: G.fx.mk(g, ZV, ZF, { uO: { value: new THREE.Vector3(...at) }, uK }), k: uK }; }
const SAYS = ['I was not asleep. I was guarding the inside of my eyes.', 'Is it Monday? Then wake me on the other Monday.', 'Halt! Who goes there? Good. Go there, then.', 'I dreamed that I was awake. Terrible.'];

export function fortLive(G, stage, gulls) {
  const by = id => stage.sites.find(s => s.id === id), F = by('fort'), W = by('swing'); if (!F) return {}; const D = n => G.props.dynamic(n, null, 1), q = [0, 0, 0, 0], p = [0, 0, 0, 0], v3 = (id, ...o) => { const [x, y, z, yaw] = on(id, ...o); return { x, y, z, yaw }; }, near = (o, r) => hypot(G.S.p.x - o.x, G.S.p.z - o.z) < r, { fx, audio } = G, R = G.R;
  // ---- the clock: its numbers run the wrong way round, and so do its hands. It is always right
  { const { t, tz, clock } = K.GATE, OUT = 62 * cos(PI / 48), H = G.props.dynamic(K.hand(1.0, .075), null, 4), M = G.props.dynamic(K.hand(1.52, .05), null, 4), faces = [[0, -OUT - tz - t, PI], [0, -OUT - tz + t, 0], [-t, -OUT - tz, -PI / 2], [t, -OUT - tz, PI / 2]];
    stage.at(F, 700, () => { const h = G.sky.tod; for (const [x, z, a] of faces) { q[0] = F.x + x; q[1] = F.y + clock; q[2] = F.z + z; q[3] = a; H.push(q, q, WHITE, .5, false, 1, 0, h / 12 * TAU); M.push(q, q, WHITE, .5, false, 1, 0, h % 1 * TAU); } }, H, M); }
  // ---- the long swing: a real pendulum. Whoever sits on it swings themselves up to sixty degrees; when they are gone the wind plays with it
  const seat = D(Q.swingSeat), { top, rope } = Q.SWING, [wx, wz] = W.w(0, 0); let th = .03, om = 0, ride = 0, was = th;
  stage.at(W, 900, (dt, t) => { was = th; const n = max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { const full = 1 - cos(th) + om * om * rope / 19.6; om -= 9.8 / rope * sin(th) * h; om += ride > 0 ? full < .56 ? (om < 0 ? -1 : 1) * .10 * h : 0 : (.016 * sin(t * .83) - om * .22) * h; th += om * h; } ride -= dt;
    q[0] = p[0] = wx; q[1] = p[1] = W.y + top; q[2] = p[2] = wz; q[3] = p[3] = W.yaw; seat.push(q, p, WHITE, .5, false, 1, -th, 0); }, seat);
  // ---- the letter cannons. from: a site, to: where one comes down; the way through the air follows from how the barrel stands
  const E = K.EXPRESS, su = sin(E.up), cu = cos(E.up), T0 = 1.75, T1 = 12.5;
  const shot = (from, to) => { const [X, Y, Z, yaw] = AT[from], s = sin(yaw), c = cos(yaw), P = k => [X + s * cu * k, Y + E.pivot + su * k, Z + c * cu * k], m = P(E.long), L = hypot(to[0] - m[0], to[2] - m[2]), a = atan2(to[0] - m[0], to[2] - m[2]), h = (L * su / cu + m[1] - to[1]) / 4;
    return { X, Y, Z, yaw, P, m, L, a, h, to, fired: false, post: 8 + R() * 20, at: { x: m[0], y: m[1], z: m[2] } }; };
  const out = shot('cannon', on('pillow', 0, 1.25, 0)), back = shot('cannon2', on('heap', 0, 1.65, 0)); let cur = null;
  // smoke, thunder and a few letters
  const bang = (o, k) => { const { x, y, z } = o.at, dx = sin(o.yaw) * cu, dz = cos(o.yaw) * cu; for (let i = 0; i < 34 * k; i++) { const v = 4 + R() * 13, r = 2.2; fx.add(KIND.DUST, x, y, z, dx * v + (R() - .5) * r, su * v + (R() - .5) * r, dz * v + (R() - .5) * r, .35 + R() * .5, 1.4 + R() * 2.4, [.62, .61, .58], .34, { dr: 2.6, gr: 1.3, g: -.35 }); }
    for (let i = 0; i < 26 * k; i++) { const v = 12 + R() * 16; fx.add(KIND.PAPER, x, y, z, dx * v + (R() - .5) * 7, su * v + (R() - .5) * 6, dz * v + (R() - .5) * 7, .07 + R() * .05, 4 + R() * 4, PAPER, 1, { g: 3.2, dr: 1.2, sp: 6 }); } fx.glow(o.at, [7, 3.6, 1.2], 1.6 * k, .14); audio.play('boom', { v: .95 * k, r: .8, at: o.at, ref: 26 }); audio.note('drum', 46, .9, { v: .9 * k, at: o.at }); gulls.scare(o.X, o.Z, 110); };
  for (const [id, o] of [['cannon', out], ['cannon2', back]]) stage.at(by(id), 320, dt => { if (o === cur || (o.post -= dt) > 0) return; o.post = 38 + R() * 30; bang(o, .38); });
  const fly = o => t => { cur = o; const c = G.doings.cur; o.c = c ?? o.c; const w = o.at; if (t < T0) { // in the barrel up to the chest, while the fuse burns
      const k = E.long + .25 - 1.35 * min(1, max(0, (t - .45) / .55)), f = o.P(k), b = o.P(-E.back + .2); if (t > .3) { const n = R; fx.add(KIND.SPARK, b[0], b[1] + .95, b[2], (n() - .5) * 2, 1.5 + n() * 2.5, (n() - .5) * 2, .012 + n() * .01, .3 + n() * .3, [8, 4.4, 1.4], 1, { g: 9, dr: 1 }); if ((o.tick = (o.tick ?? 0) + 1) % 7 === 1) audio.play('steam', { v: .22, r: 1.7, at: w }); } o.fired = false; if (G.S.seat) G.S.seat.clip = 'arrow'; return [f[0], f[1], f[2], o.yaw, PI / 2 - E.up, 0]; }
    if (!o.fired) { o.fired = true; bang(o, 1); G.cam.shake(.7); G.cam.kick = 14; G.input.rumble(1, .6, 320); audio.play('whoosh', { v: 1, r: .6 }); }
    const u = (t - T0) / T1; if (u >= 1) { cur = null; audio.play('whump', { v: 1 }); return null; } const dy = o.to[1] - o.m[1] + 4 * o.h * (1 - 2 * u), e = atan2(dy, o.L), k = PI / 2 - e, r = 2 * PI * max(0, min(1, (u - .44) / .1)); if (G.S.seat) G.S.seat.clip = r > 0 && r < 6.28 ? 'tuck' : u < .5 ? 'arrow' : 'swan';
    // the middle of the body is on the line, the feet are where that puts them
    const x = o.m[0] + (o.to[0] - o.m[0]) * u, y = o.m[1] + (o.to[1] - o.m[1]) * u + 4 * o.h * u * (1 - u), z = o.m[2] + (o.to[2] - o.m[2]) * u, n = k + r, b = .9 * (1 - max(0, u - .985) / .015); return [x - sin(o.a) * sin(n) * b, y - cos(n) * b, z - cos(o.a) * sin(n) * b, o.a, n, 0]; };
  const ends = (id, o) => n => { const d = G.doings.list.find(d => d.id === id); if (n) { if (d) { o.foot ??= d.to; d.to = [o.to[0], o.to[1], o.to[2], o.a]; } return; } cur = null; if (d && o.foot) G.later(.1, () => { d.to = o.foot; }); const c = o.c; if (!c) return; const v = hypot(c.vx, c.vz), k = v > 46 ? 46 / v : 1; c.vx *= k; c.vz *= k; c.vy = min(c.vy, 30); };
  // ---- the fountain, petals, steam from the soup, letters Z over the guard
  const [fx0, fz0] = F.w(0, 24), bowl = { x: fx0, y: F.y, z: fz0 }, wet = rising(G, [fx0, F.y, fz0]), G0 = bay(23, 4.75, 1.55, .75), zs = snore(G, G0), gp = { x: G0[0], y: G0[1], z: G0[2] }, soup = bay(3, 0, 3.1, .25), cups = G.city.alike?.get(Q.umbrella) ?? []; let drip = 0, leaf = 0, hot = 0, breath = 2, awake = 0, said = 0;
  stage.at(F, 1e9, (dt, t, d) => { const c = G.P.camera.position, e = hypot(c.x - F.x, c.z - F.z); wet.visible = e < 130; zs.m.visible = e < 90 && zs.k.value > .01; });
  stage.at(bowl, 90, dt => { if ((drip += dt) > .03) { drip = 0; const a = R() * TAU, { r0, y0, r1, y1 } = Q.FALL, k = 1 + R() * .05, s = r0 + R() * .1; fx.add(KIND.DROP, bowl.x + cos(a) * s, bowl.y + y0, bowl.z + sin(a) * s, cos(a) * (r1 - s) / .648, 6.35 * k, sin(a) * (r1 - s) / .648, .008 + R() * .014, .63, [.8, .86, .88], .7, { g: 9.8 }); }
    if ((leaf += dt) > .3 && cups.length) { leaf = 0; const i = (R() * cups.length / 9 | 0) * 9; fx.add(KIND.PAPER, cups[i] + R() - .5, cups[i + 1] - .3, cups[i + 2] + R() - .5, (R() - .5) * .8, -.2, (R() - .5) * .8, .035 + R() * .025, 9, PINK[R() * 4 | 0], 1, { g: .62, dr: .9, sp: 3 }); } });
  stage.at({ x: soup[0], y: soup[1], z: soup[2] }, 120, dt => { if ((hot -= dt) < 0) { hot = .22; fx.add(KIND.DUST, soup[0] + (R() - .5) * 1.4, soup[1], soup[2] + (R() - .5) * .3, .15, .5 + R() * .3, .1, .16, 2.8, [.72, .72, .70], .10, { gr: .4, dr: .3 }); } });
  stage.at(gp, 70, dt => { awake = max(0, awake - dt); zs.k.value += ((awake > 0 ? 0 : 1) - zs.k.value) * min(1, dt * 2); if (awake > 0 || (breath -= dt) > 0) return; breath = 4.2; if (near(gp, 34)) { audio.note('horn', 52, 1.3, { v: .10, at: gp }); G.later(2.0, () => { if (awake <= 0) audio.note('pipe', 740, .9, { v: .05, at: gp }); }); } });
  // ---- gulls on the merlons and the tower, a boat at the jetty
  { const seats = []; for (const i of [3, 4, 7, 12, 13, 20, 21, 27, 33, 38, 39, 43]) { const a = -PI / 2 + (i + .5 + (R() - .5) * .3) * TAU / 48; seats.push(v3('fort', cos(a) * 61.2, 12.92, sin(a) * 61.2, R() * TAU)); } gulls.add({ x: F.x, y: F.y + 9, z: F.z, r: 58, h: 16, seats: seats.map(s => [s.x, s.y, s.z, s.yaw]), air: 7 });
    const j = v3('jetty', 5.4, 0, -6, .04); G.rails.moor?.({ k: 'boat', x: j.x, y: 0, z: j.z, yaw: j.yaw, tint: 0x2f5d7c, ride: 'boat' }); }
  return {
    paths: { mailout: fly(out), mailback: fly(back),
      longswing(t) { ride = .3; const l = rope + .38, a = W.yaw, z = l * sin(th); return [wx + sin(a) * z, W.y + top - l * cos(th), wz + cos(a) * z, a, -th, 0]; } },
    on: { mailout: ends('mailout', out), mailback: ends('mailback', back), longswing(n) { if (n && abs(om) < .2) om = -.34; }, heap() { const h = v3('heap', 0, 1.7, 0); fx.feathers(h, 26); audio.play('whump', { v: .5, at: h }); } },
    run: { guard() { awake = 7; const f = stage.folk.find(f => f.name === 'guard'); if (f?.a) { G.crowd.play(f.a, 'sit', .2); G.later(6.5, () => f.a && G.crowd.play(f.a, 'sitBack', .8)); } G.ui.toast?.(SAYS[said++ % SAYS.length], 'The guard'); audio.note('drum', 150, .12, { v: .5, at: gp }); } },
  };
}
