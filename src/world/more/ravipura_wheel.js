// The potter's wheel of Mittipur. Whoever sits down at it turns a pot out of a lump of clay: hands apart make it wide, hands together make it tall and thin. There is only so much clay, and what gets too thin lies down.
// The last four pots stay on the board in the shed until somebody makes a fifth
import * as THREE from 'three';
import { TAU, known } from './ravipura_kit.js'; import { SEAT, WHEEL, SHELF } from './ravipura_huts.js';
import { clamp, damp, smooth } from '../../core/util.js';
const { PI, min, max, abs, floor, round, sin, cos, hypot } = Math;
const N = 26, S = 28, WALL = .010, POTS = 4, BIG = 1.32, DRY = 1.12; // rings from the foot to the rim, corners round one, how thick the clay is; how much larger than the numbers here a pot on the wheel is, and one that has dried
// the shape everybody starts from: as wide as a hand, a belly, a neck, a lip
const usual = t => .088 + .036 * sin(min(1, t * 1.25) * PI) ** 1.2 - .020 * max(0, t - .62) + .10 * max(0, t - .86);
for (let k = 0; k < POTS; k++) known('rvTurned' + k, b => { // rings of corners, outside and inside; the numbers come later, from the hands of whoever sits there
  b.s(0xffffff, .55, 0, 0, 1); if (!b.I) return; const o = b.n; for (let j = 0; j <= N; j++) for (let i = 0; i <= S; i++) { const a = i / S * TAU, r = usual(j / N); b.v([sin(a) * r, j / N * .36, cos(a) * r], [sin(a), 0, cos(a)], i / S, j / N); } for (let j = 0; j <= N; j++) for (let i = 0; i <= S; i++) { const a = i / S * TAU, r = usual(j / N) - WALL; b.v([sin(a) * r, max(.012, j / N * .36), cos(a) * r], [-sin(a), 0, -cos(a)], i / S, j / N); }
  const w = S + 1, q = o + (N + 1) * w; for (let i = 0; i < S; i++) { for (let j = 0; j < N; j++) { const a = o + j * w + i, c = q + j * w + i; b.I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w, c, c + w, c + 1, c + 1, c + w, c + w + 1); } const a = o + N * w + i, c = q + N * w + i; b.I.push(a, a + 1, c, a + 1, c + 1, c); } const m = b.v([0, .012, 0], [0, 1, 0], 0, 0); for (let i = 0; i < S; i++) b.I.push(m, q + i, q + i + 1);
}, 46, 46, { one: 1 });
// puts the numbers of one pot into its shape: R how wide each ring is, H how tall, bend how far the rim leans
function press(g, R, H, bend = 0, dir = 0) {
  const p = g.attributes.position, n = g.attributes.aN, P = p.array, Q = n.array, w = S + 1, q = (N + 1) * w; for (let j = 0; j <= N; j++) { const t = j / N, y = t * H, r = R[j], up = (R[min(N, j + 1)] - R[max(0, j - 1)]) / max(.004, H / N * (j && j < N ? 2 : 1)), l = 1 / Math.sqrt(1 + up * up), e = bend * t * t, ox = sin(dir) * e, oz = cos(dir) * e; for (let i = 0; i <= S; i++) { const a = i / S * TAU, s = sin(a), c = cos(a), k = (j * w + i) * 3, m = q * 3 + k, u = (j * w + i) * 4, v = q * 4 + u, ri = max(.004, r - WALL); P[k] = s * r + ox; P[k + 1] = y; P[k + 2] = c * r + oz; P[m] = s * ri + ox; P[m + 1] = max(.012, y); P[m + 2] = c * ri + oz; Q[u] = s * l * 127; Q[u + 1] = -up * l * 127; Q[u + 2] = c * l * 127; Q[v] = -Q[u]; Q[v + 1] = -Q[u + 1]; Q[v + 2] = -Q[u + 2]; } }
  p.needsUpdate = n.needsUpdate = true;
}
// what the village has to say about it
function verdict(R, H, fell) {
  if (fell) return 'It lay down. Potters call that a plate.'; let top = 0, wide = 0, slim = 1, bends = 0, was = 0; for (let j = 0; j <= N; j++) { if (R[j] > wide) { wide = R[j]; top = j / N; } if (j > N * .4) slim = min(slim, R[j]); if (j > 1) { const d = R[j] - R[j - 1], s = abs(d) < .0012 ? 0 : d > 0 ? 1 : -1; if (s && s !== was) { bends++; was = s; } } }
  if (H > .5) return 'Tall and thin. It can hold one flower and one secret.'; if (wide > H * .72) return 'A bowl. Enough soup for one and a half.'; if (bends > 5) return 'It has more bends than the Hill Road. Somebody will fall in love with it.'; if (top > .92) return 'A bucket, or a hat. The village is still talking about it.'; if (slim < wide * .5) return 'A neck like a heron. The water will have to queue.'; if (top < .3) return 'It sits there like a frog that has eaten well.'; if (top > .66) return 'Broad shoulders. This one wants to carry something.'; return 'A proper pot. Nobody says so, but they all looked twice.';
}

// ---- the wheel itself. at: where the shed stands and where it looks
const LUMP = t => .125 * Math.sqrt(max(0, 1 - (t * .96) ** 2.6)), FULL = .10, CLAY = 12, MIST = 60; // the lump on the wheel; how many seconds the clay lasts at the usual width; from how far one sees any of this
export function live(G, [HX, HY, HZ, HA]) {
  const c = cos(HA), s = sin(HA), put = (x, z) => [HX + x * c + z * s, HZ - x * s + z * c], P = G.P.camera.position, pots = [], q = [0, 0, 0, 0], T = new Float32Array(N + 1), prof = new Float32Array(260), [wx, wz] = put(...WHEEL), top = HY + .366;
  let disc = null, spin = 0, turn = 0, made = 0, clean = true;
  // everything is made when somebody comes near for the first time. Two pots stand on the board already
  const ready = () => { if (disc) return; disc = G.props.dynamic('rvWheelDisc', null, 1); for (let k = 0; k < POTS; k++) { const g = G.props.g('rvTurned' + k), [x, z] = put(SHELF[k][0], SHELF[k][2]); for (const a of ['position', 'aN']) g.attributes[a].setUsage(THREE.DynamicDrawUsage); pots.push({ d: G.props.dynamic('rvTurned' + k, null, 1), g, on: 0, tint: 0xffffff, at: [x, HY + SHELF[k][1], z, k * 2.1] }); } for (const [k, f, H] of [[0, t => .11 + .05 * sin(t * 2.6) - .03 * t, .24], [1, t => .10 + .07 * t ** 1.4, .15]]) { for (let j = 0; j <= N; j++) T[j] = f(j / N); press(pots[k].g, T, H); pots[k].on = 1; pots[k].tint = [0xb9684a, 0xc67a58][k]; } made = 2; };
  return {
    update(dt) {
      const d = hypot(P.x - wx, P.z - wz); if (d > MIST) { if (!clean) { disc.flush(); for (const p of pots) p.d.flush(); clean = true; } return; } ready(); clean = false; turn = damp(turn, pots.some(p => p.on === 2) ? 7.6 : 0, .9, dt); spin = (spin + turn * dt) % TAU;
      q[0] = wx; q[1] = HY; q[2] = wz; q[3] = spin; disc.push(q, q, 0xffffff, .5, false); disc.flush(); for (const p of pots) { if (p.on === 2) { q[1] = top; p.d.push(q, q, p.tint, .5, false, BIG); } else if (p.on) p.d.push(p.at, p.at, p.tint, .5, false, DRY); p.d.flush(); }
    },
    run(id) {
      if (id !== 'potwheel') return; ready(); const K = G.doings, I = G.input, { S } = G, slot = made++ % POTS, p = pots[slot], [x, z] = put(...SEAT), ear = [wx, top + .2, wz]; let t = 0, h = .02, r = .118, used = 0, thin = 1, fell = 0, done = 0, lean = 0, beat = 0; p.on = 2; p.tint = 0x7d4c38; prof.fill(r);
      const show = () => { // the wall as far as it is, and above it the ring of clay between the hands
        if (t < 1) { const k = smooth(.45, 1, t); for (let j = 0; j <= N; j++) { const u = j / N; T[j] = LUMP(u) * (1 - k) + (.118 - .012 * u) * k; } return press(p.g, T, FULL + (.05 - FULL) * k); } const H = max(.05, h); for (let j = 0; j <= N; j++) { const y = j / N * H, i = min(258, y * 250), f = i % 1; T[j] = prof[i | 0] * (1 - f) + prof[(i | 0) + 1] * f; } T[N] += .003; T[N - 1] += .0045; if (fell) { const k = smooth(0, .8, fell); for (let j = 0; j <= N; j++) T[j] = T[j] * (1 - k) + (.13 + .07 * sin(j / N * PI)) * k; return press(p.g, T, H * (1 - k) + .07 * k, .5 * k * (1 - k) + .03 * k, 1.1); } press(p.g, T, H, lean, t * 5.2); };
      const way = { id, n: 'The potter\'s wheel', x: wx, y: HY, z: wz, to: [...(([a, b]) => [a, HY, b])(put(-.95, 1.5)), HA + PI], K: {
        move(_, m, dt) {
          t += dt; if (!done && t > 1) {
            const k = clamp((I.mx ?? 0) - (I.my ?? 0), -1, 1); if (abs(k) < .06) r = damp(r, usual(h / .36), 1.5, dt); else r = clamp(r + k * .125 * dt * (k < 0 ? clamp((r - .026) / .07, .06, 1) : 1), .03, .235); const old = h; h = min(.98, h + .031 * (.115 / r) * dt); used += dt / CLAY; thin = min(thin, r); for (let i = floor(old * 250); i < 260; i++) prof[i] = r;
            const tall = h / thin; lean = .045 * smooth(5.4, 9, tall); if (tall > 9.2) { fell = .001; done = .001; G.audio.play('splash', { v: .3, r: .7 }); I.rumble?.(.4, .3, 200); } else if (used > 1) { done = .001; G.audio.note('chime', 1500 - 1100 * min(1, h / .6), 1.6, { at: ear, v: .8 }); }
          } if (fell) fell += dt; if (done) { done += dt; lean = damp(lean, 0, 3, dt); } beat += turn * dt; if (beat > TAU) { beat -= TAU; G.audio.note('drum', 62, .16, { at: ear, v: .16 }); } show();
          K.put(m, x, HY, z, HA, .10 + .02 * sin(t * 1.7), .015 * sin(t * 2.3), dt); S.cam.yaw = HA + PI - .42 + .12 * sin(t * .21); S.cam.d = 1.5; S.cam.p = -.36; S.cam.h = -.50; if (done > (fell ? 1.9 : 1.5)) K.leave('step', 1);
        },
        end() { if (!done && h < .09) { p.on = 0; made--; return; } p.on = 1; p.tint = [0xb9684a, 0xc67a58, 0xa85a3e, 0xd08c68][slot]; lean = 0; show(); const H = fell ? .07 : h, cm = round(H * BIG * 100), say = verdict(T, H, fell); if (fell) K.say(way.n, say); else K.score(way, cm, `${cm} cm high. ${say}`); } } };
      const m = K.take(way, 'helm', { d: 1.5, h: -.50, k: 6, p: -.36 }); return { update: () => K.cur !== m, stop() { } };
    } };
}
