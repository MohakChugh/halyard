// What moves on Gull Rock: the lens and its two arms of light, the trolley, the weather telegraph, the load on the crane, cups in the wind, smoke, the hole that breathes, and the stairs in the tower.
import * as THREE from 'three';
import { AT, on, RAILS } from './spots.js';
import { ISLES, isleY } from '../isles.js';
import { sin, cos, atan2, hypot, exp } from '../../core/exact.js';
import { angDiff, damp, lerp, smooth } from '../../core/util.js';
import { KIND } from '../../game/fx.js';
import { U } from '../../render/glsl.js';
import * as L from './light_parts.js';
import { Track } from './track.js';
const { PI, max, min, abs, floor } = Math, TAU = PI * 2, WHITE = 0xffffff;

// two arms of light from one point, and the glare when one of them looks at you. uB: angle, brightness, length, glare
const VS = `in vec3 position; uniform vec3 uO; uniform vec4 uB; out vec2 vQ; out float vW,vA;
void main(){ vA=position.z; vec3 w; if(position.z<1.5){ float a=uB.x+position.z*3.14159265; vec3 d=normalize(vec3(sin(a),-.012,cos(a))); float s=position.y*position.y*uB.z; vec3 c=uO+d*(1.1+s); vec3 e=normalize(cross(d,cameraPosition-c)); w=c+e*position.x*(.5+s*.02); vQ=vec2(position.x,s); }
 else { vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),T=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); w=uO+(R*position.x+T*position.y)*(1.6+uB.w*11.0); vQ=position.xy; } gl_Position=projectionMatrix*viewMatrix*vec4(w,1); vW=gl_Position.w; }`;
const FS = `in vec2 vQ; in float vW,vA; uniform vec4 uB; void main(){ if(vA<1.5){ float e=1.0-vQ.x*vQ.x,k=e*sqrt(max(e,0.0))*(exp(-vQ.y*.0036)*.45+exp(-vQ.y*.03)*.55)*smoothstep(2.0,14.0,vW)*soft(vW,5.0); o=vec4(vec3(1.0,.88,.62)*k*uB.y,0); }
 else { float r=length(vQ),k=exp(-r*6.0)+.2*exp(-abs(vQ.y)*26.0)*(1.0-abs(vQ.x)); k*=smoothstep(1.0,.55,r)*uB.w*uB.y*soft(vW,1.5); o=vec4(vec3(1.0,.92,.74)*k*7.0,0); } }`;
function arms(G, at) {
  const p = [], ix = [], n = 18; for (let a = 0; a < 2; a++) for (let i = 0; i <= n; i++) { const o = p.length / 3; p.push(-1, i / n, a, 1, i / n, a); if (i < n) ix.push(o, o + 1, o + 3, o, o + 3, o + 2); } { const o = p.length / 3; p.push(-1, -1, 2, 1, -1, 2, 1, 1, 2, -1, 1, 2); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const uB = { value: new THREE.Vector4(0, 0, 620, 0) }, m = G.fx.mk(g, VS, FS, { uO: { value: new THREE.Vector3(...at) }, uB }); m.visible = false; return { m, b: uB.value };
}
const SAYS = ['Fair. The sea has been informed.', 'Fine. It says so on the dial.', 'Mist. The gulls have been told.', 'Grey. A good day for soup.', 'Rain. You did ask for it.'];

export function lightLive(G, stage, gulls) {
  const by = id => stage.sites.find(s => s.id === id), T = by('light'), K = by('keeper'), H = by('horn'), O = by('orders'), A = by('airs'), Q = by('quay'), D = (n, f, k = 1) => G.props.dynamic(n, f, k); if (!T) return {};
  const isle = ISLES.find(i => i.id === 'gullrock'), line = new Track(RAILS).roll(), lens = D(L.lens, null), car = D(L.trolley, null), lev = D(L.lever, null), cup = D(L.cups, null), net = D(L.netload, null), q = [0, 0, 0, 0], p = [0, 0, 0, 0];
  const lamp = [T.x, T.y + L.TOWER.lens, T.z], beam = arms(G, lamp), at = (id, ...o) => { const [x, y, z, yaw] = on(id, ...o); return { x, y, z, yaw }; }; let turn = 1, fly = 0, spin = 0;
  // the lens goes round once in sixteen seconds, day and night; at night, and in thick weather, it is lit
  stage.at(T, 4600, (dt, t, d) => { const was = turn; turn = (turn + dt * TAU / 16) % TAU; if (d < 420) { q[0] = lamp[0]; q[1] = lamp[1]; q[2] = lamp[2]; q[3] = turn; p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; p[3] = was; lens.push(q, abs(was - turn) > 1 ? q : p, WHITE, .5, false); }
    const c = G.P.camera.position, dark = max(U.uNight.value, smooth(1.4, 3, U.uHaze.value) * .16), e = angDiff(turn, atan2(c.x - lamp[0], c.z - lamp[2])), h = min(abs(e), PI - abs(e)), far = hypot(c.x - lamp[0], c.y - lamp[1], c.z - lamp[2]);
    beam.m.visible = dark > .02; beam.b.x = turn; beam.b.y = dark * .5; beam.b.w = exp(-((h / .06) ** 2)) * (1 + far * .0022) + .16; }, lens);
  // ---- the trolley: it waits at the top, rolls when somebody sits in it, and is pulled up again afterwards
  let s = 0, ride = 0, joint = 0; const o = [], old = [0, 0, 0, 0], place = (k, h = 0, back = 0) => { line.at(k, o); const c = cos(o[4]); return [isle.x + o[0] + sin(o[3]) * back * c, o[1] + h - back * sin(o[4]), isle.z + o[2] + cos(o[3]) * back * c, o[3], o[4], o[5]]; };
  stage.at({ x: isle.x, y: 8, z: isle.z }, 420, dt => { if (ride > 0) ride -= dt; else if (s > 0) s = max(0, s - 5.5 * dt); const r = place(s); q[0] = r[0]; q[1] = r[1]; q[2] = r[2]; q[3] = r[3]; if (abs(old[0] - q[0]) + abs(old[2] - q[2]) > 4) for (let i = 0; i < 4; i++) old[i] = q[i]; car.push(q, old, WHITE, .5, false, 1, r[4], r[5]); for (let i = 0; i < 4; i++) old[i] = q[i]; const j = floor(s / 3.2); if (j !== joint) { joint = j; if (ride > 0) { G.audio.note('drum', 130, .07, { v: .35, at: { x: q[0], y: q[1], z: q[2] } }); G.audio.note('drum', 118, .07, { v: .2, at: { x: q[0], y: q[1], z: q[2] } }); } } }, car);
  // ---- the telegraph: the handle goes over, somewhere a bell answers, and so does the sky
  const names = L.DIAL.map(d => d[1]); let want = max(0, names.indexOf(G.sky.name)), lean = (want - 2) * L.STEP;
  stage.at(O, 160, dt => { lean = damp(lean, (want - 2) * L.STEP, 5, dt); q[0] = O.x; q[1] = O.y + 1.16; q[2] = O.z; q[3] = O.yaw; lev.push(q, q, WHITE, .5, false, 1, 0, -lean); }, lev);
  // ---- cups, the load on the crane
  stage.at(A, 220, dt => { spin = (spin + dt * 5.2) % TAU; const [x, z] = A.w(.9, 1.1); q[0] = x; q[1] = A.y + 5.24; q[2] = z; q[3] = spin; p[0] = x; p[1] = q[1]; p[2] = z; p[3] = spin - dt * 5.2; cup.push(q, p, WHITE, .5, false); }, cup);
  stage.at(Q, 260, (dt, t) => { const [x, z] = Q.w(4.4 + 4.86, -5.8), a = .05 * sin(t * .9), b = .035 * sin(t * 1.13 + 1); q[0] = x; q[1] = Q.y + 4.1; q[2] = z; q[3] = .5 * sin(t * .21); net.push(q, q, WHITE, .5, false, 1, a, b); }, net);
  // ---- smoke from the kitchen, and every nine seconds the rock breathes out
  let puff = 0, sigh = 4, blow = 0; const [sx, sz] = K.w(L.HOUSE.w / 2 - .55, 0), pot = { x: sx, y: K.y + L.HOUSE.h + L.HOUSE.rise + 1.6, z: sz }, B = at('breath', 0, .3, 0);
  stage.at(K, 240, dt => { if ((puff -= dt) > 0) return; puff = .34; G.fx.add(KIND.DUST, pot.x, pot.y, pot.z, .5 + G.R() * .3, .7 + G.R() * .3, .3 * (G.R() - .3), .22, 4.5, [.30, .30, .31], .14, { gr: .42, dr: .1 }); });
  const gush = k => { blow = .7 * k; if (hypot(G.S.p.x - B.x, G.S.p.z - B.z) < 120) { G.audio.note('pipe', 58, 1.2, { v: .5 * k, at: B }); G.audio.play('splash', { v: .5 * k, r: .8, at: B }); } };
  stage.at({ x: B.x, y: B.y, z: B.z }, 620, dt => { if ((sigh -= dt) < 0) { sigh = 8 + G.R() * 3; gush(1); } if (blow <= 0) return; blow -= dt; for (let i = 0; i < 5; i++) { const v = 9 + G.R() * 8, a = G.R() * TAU, w = .5 + G.R() * 1.1; G.fx.add(KIND.DROP, B.x, B.y, B.z, cos(a) * w, v, sin(a) * w, .05 + G.R() * .05, 1.6 + G.R(), [.8, .86, .88], .6, { g: 9.8 }); } G.fx.add(KIND.DUST, B.x, B.y + .4, B.z, (G.R() - .5) * .8, 7 + G.R() * 4, (G.R() - .5) * .8, .5, 1.3, [.62, .66, .68], .2, { gr: 1.5, dr: 1.6, g: 2 }); });
  // ---- birds: on the railings, the roofs, the arch; some never come down
  const seat = (id, x, y, z, yaw) => on(id, x, y, z, yaw), ridge = L.HOUSE.h + L.HOUSE.rise + .12, seats = [seat('keeper', -3.4, ridge, 0, 1.2), seat('keeper', -2.6, ridge, 0, 1.6), seat('keeper', 1.4, ridge, 0, -.4), seat('light', cos(1.2) * 4.28, L.TOWER.deck + 1.12, sin(1.2) * 4.28, .6), seat('light', cos(2.3) * 4.28, L.TOWER.deck + 1.12, sin(2.3) * 4.28, -.8), seat('horn', 1, 2.7, -.9, 2), seat('horn', -1.3, 2.7, .1, 1.1), seat('quay', 7.3, .64, 8.6, 1.4), seat('quay', 7.3, .64, 0, 1.9), seat('quay', -7.2, 2.5, -3.4, -1.2), seat('quay', 4.4, 6.45, -5.8, .6)];
  for (const [x, z, a] of [[-34, -50, .4], [-31, -55, 2.2], [-24, -56, 1.2], [-36, -44, -.6], [-20, -58, .2], [-40, -58, 1.8], [-44, -50, -1.4], [-38, -62, 2.8]]) seats.push([isle.x + x, isleY(isle.x + x, isle.z + z) - .02, isle.z + z, a]);
  gulls.add({ x: T.x + 4, y: T.y - 2, z: T.z - 6, r: 36, h: 20, seats, air: 7 }); gulls.add({ x: AT.arch2[0], y: 6, z: AT.arch2[2], r: 24, h: 9, seats: [[AT.arch2[0] - .4, AT.arch2[1] + 11.3, AT.arch2[2] + .4, .8], [AT.arch2[0] + .3, AT.arch2[1] + 11.1, AT.arch2[2] - 1.8, 2.1]], air: 3 });
  // ---- the stairs inside: up through the door, down through the lantern
  const go = (a, b, text) => G.world.act({ x: a.x, y: a.y, z: a.z, r: 2.1, text, fn: () => { G.audio.play('step', { v: .8 }); G.warp([b.x, b.y, b.z], null, b.yaw); } }), foot = at('light', 7, 0, 0, PI / 2), top = at('light', -3.0, L.TOWER.deck, .8, -1.31); go(foot, top, 'Climb the stairs'); go(top, foot, 'Down the stairs');
  // ---- boats at the quay
  G.rails.moor?.({ k: 'boat', x: Q.x + 10.6, y: 0, z: Q.z + 1.2, yaw: PI, tint: 0xd8d2c4, ride: 'boat' }); void lerp; void fly;
  return {
    paths: { trolley(t) { if (t > line.time + .9) return null; s = line.when(t); ride = .3; return place(s, .32, -.34); } },
    on: { foghorn() { gulls.scare(H.x, H.z, 90); for (const x of [-.72, .72]) { const [X, Z] = H.w(x, 3.2); G.fx.puff({ x: X, y: H.y + 3.1, z: Z }, 6, 2.4, .5, [.5, .52, .54], .2, 1.6, 1.4); } }, breath() { gush(1.3); } },
    run: { telegraph() { want = (want + 1) % names.length; G.audio.note('bell', 1180, .7, { at: O }); G.later(.28, () => G.audio.note('bell', 1180, .9, { at: O })); G.sky.setWeather(names[want]); G.ui.toast?.(SAYS[want]); } },
  };
}
