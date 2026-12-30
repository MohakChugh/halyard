// The hoop on the small island in the pond. It stands on the only point that lies in the same place in the large city, in the small one and in the smallest: they stand exactly behind one another there, house for house.
// Whoever draws back from it in a straight line therefore sees the same picture again and again, each time twenty-five times larger: somebody as long as a finger who lies on a board and looks through a hoop, then themselves,
// and then somebody forty-five metres long who lies in the sea and looks through a hoop at all of this. That one stays for a while and does whatever they do.
import * as THREE from 'three';
import { FIX } from './spots.js';
import { smooth } from '../../core/util.js';
import { KIND } from '../../game/fx.js';
const { PI, exp, log, hypot, min, max, cos, sin } = Math, [X, Y, Z] = FIX;
// the board they lie on: the middle of the body, the height of the wood
const BOARD = { x: X - 1.45, y: Y - .108, up: X - 2.6 };
// where the camera is one metre away from the hoop, how it looks (this never changes), and how far away it is when it sees the smallest, themselves, the largest
const EYE = [-.90, .33, -.29], TURN = 17 * PI / 180, DOWN = -9.5 * PI / 180, SEE = [cos(TURN) * cos(DOWN), sin(DOWN), sin(TURN) * cos(DOWN)], ME = 4.6, TINY = ME / 25, HUGE = ME * 25, LONG = 15;

export function hoop(G, small) {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PI / 2); let known = false, fell = false, t = 0;
  // they lie down on the board, chin on the hands; nothing of what they were doing goes on
  const lie = () => {
    const { S, view } = G; G.pow?.rest(); view.flip = null; view.lines.forEach((l, i) => { view.lines[i] = null; view.m.line(i, null); }); S.reset(BOARD.x, BOARD.y, Z); S.set('drive');
    S.seat = { clip: 'peer', q, at: [0, 0, 0] }; S.f.set(1, 0, 0); S.prev.copy(S.p); G.combat.at = S.faceTo = null; view.key = '';
  };
  const rise = () => {
    const { S, view, P, cam } = G; P.peep = 0; S.seat = S.cam = null; view.m.first = true; S.reset(BOARD.up, BOARD.y, Z); S.f.set(1, 0, 0); S.set('ground'); cam.yaw = PI / 2 - TURN; cam.pitch = -.14; cam.fresh = true; P.flags.cut = 1;
  };
  // how far from the hoop the camera is after so many seconds: it waits at the smallest, slows down at themselves, stays with the largest, and then it is where it has been before
  const far = t => t > LONG - 1.1 ? ME : exp(log(TINY) + log(25) * (smooth(1.7, 6, t) + smooth(6.6, 11.8, t))) * (1 + .02 * min(t, 1.7));
  // what is heard on the way: the same note three times, each time two octaves lower
  const cues = [[.2, () => G.audio.note('chime', 1318, 2, { v: .8 })], [1.7, () => G.audio.play('whoosh', { v: .35, r: .9 })], [5.7, () => G.audio.note('bell', 329.6, 3, { v: .7 })], [6.8, () => G.audio.play('whoosh', { v: .6, r: .5 })], [10.6, () => G.audio.note('gong', 82.4, 5, { v: 1 })]];
  const foam = [.80, .86, .88];
  // water that runs off somebody very large, at their feet
  const surge = s => {
    const h = G.S.p, x = X + (h.x - X) * 25, z = Z + (h.z - Z) * 25; for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI + G.R(), r = 3 + G.R() * 9; G.fx.add(KIND.DUST, x + cos(a) * r, -1.2, z + sin(a) * r, cos(a) * 5 * s, 2 + G.R() * 5 * s, sin(a) * 5 * s, 2.5 + G.R() * 3, 1.6 + G.R(), foam, .30, { dr: .9, gr: 3, g: 4 }); }
    G.fx.ring({ x, y: -1.55, z }, [.14, .15, .15], 8, 26, 2.2);
  };

  return {
    run() {
      let n = 0, up = 0; known = true; small.big = 1; lie();
      G.cine(LONG, (now, c) => {
        while (n < cues.length && now > cues[n][0]) cues[n++][1](); const r = small.hold ?? far(now), P = G.P;
        c.position.set(X + EYE[0] * r, Y + EYE[1] * r, Z + EYE[2] * r); c.lookAt(c.position.x + SEE[0], c.position.y + SEE[1], c.position.z + SEE[2]); c.fov = 50; P.peep = max(.03, min(.25, r * .2));
        // back at the size of their own, in the same picture as before: they get up
        if (now > LONG - 1.1 && !up) { up = 1; P.flags.cut = 1; } if (now > LONG - .55 && up < 2) { up = 2; G.S.seat.clip = 'work'; }
      });
      const done = () => { rise(); G.ui.toast?.('Somebody is standing behind you. No need to be afraid. It is only you.', 'Dot', 6500); };
      return { update() { if (G.cineOn) return false; done(); return true; }, stop() { rise(); } };
    },
    // whoever has seen the largest once meets them again on the board: they come up out of the sea, copy every move, and go down again when nobody is there to copy
    update(dt) {
      const { S } = G, d = hypot(S.p.x - X, S.p.z - Z), here = known && d < 8 && S.p.y < 9 ? 1 : 0, was = small.big; t += dt; if (!here && !was) return;
      if (!G.cineOn) small.big = here ? min(1, was + dt / 2.6) : max(0, was - dt / 1.6); if (here && was < .02) { surge(1.3); G.audio.play('splash', { v: .5, r: .45 }); }
      // when they jump, the one behind them jumps, too. The sound of it takes a moment
      const air = S.state === 'air'; if (fell && S.state === 'ground' && was > .9) { surge(1); G.later(.28, () => { G.audio.note('drum', 44, 1.8, { v: 1 }); G.cam.shake(.3); G.input.rumble?.(.5, .7, 260); }); } fell = air;
    },
  };
}
