// Real people in whatever is close by. A carriage, a cabin, a boat or a car within 15 m gets people of the crowd (../crowd.js) on the places its shape names (person in deck.js); further away the simple figures of the model sit there.
// They belong to their vehicle: whoever comes back to it finds the same ones.
import { rng } from '../../core/util.js';
const { sin, cos } = Math, N = 7;
// what they do: standing, on a seat, at the wheel of a car, a hand round a pole, a hand at a strap, at the wheel of a bus. See SIT and STAND in crowd.js. LOW: how far below the seat they put their feet (a cushion gives way, and a car has a roof)
const DO = [['idle', 'look', 'pockets', 'folded', 'phone', 'look'], ['ride', 'ride', 'ride', 'ride', 'ridePhone', 'rideNap'], ['drive'], ['grab'], ['strap'], ['driveBus']], LOW = [0, .46, .15, 0, 0, .46];
export class Riders {
  constructor(crowd, lean) { this.c = crowd; this.lean = lean; this.max = lean ? 14 : 40; this.clear(); }
  // another land is opened: the list of the crowd is empty then
  clear() { this.n = this.t = this.no = 0; this.on = new Map(); this.kept = new WeakMap(); this.first = this.next = null; this.d = 1e9; }
  // who rides in a vehicle that nobody has looked into yet. The crowd's own dice stay where they are
  hire(F) {
    const { c } = this, R = c.R, l = []; c.R = rng(977 * ++this.no);
    for (let i = 0; i < F.length; i += N) { const how = F[i + 5], a = c.add({ clip: c.R.pick(DO[how]), sc: how === 2 ? .95 : 1, see: 0 }); c.list.pop(); a.t = c.R() * 9; a.how = how; l.push(a); }
    c.R = R; return l;
  }
  // a vehicle stands at q (x, y, z, way), d away, and leans by pitch and roll. F: its places, own: what stays the same from one picture to the next, v: its lamps. false: there is no room for so many, or (on a phone) another one is nearer
  take(F, own, q, pitch, roll, v, d) {
    if (this.lean) { if (own === this.first) d -= 2; if (d < this.d) { this.d = d; this.next = own; } if (own !== this.first) return false; }
    let l = this.on.get(own); const c = this.c, fresh = !l;
    if (fresh) { const n = F.length / N; if (this.n + n > this.max) return false; l = this.kept.get(own); if (l?.length !== n) this.kept.set(own, l = this.hire(F)); this.n += n; this.on.set(own, l); }
    const cr = cos(roll), sr = sin(roll), cp = cos(pitch), sp = sin(pitch), cy = cos(q[3]), sy = sin(q[3]); l.t = this.t;
    for (let k = 0, i = 0; k < l.length; k++, i += N) {
      const a = l[k], x = F[i], y = F[i + 1], z = F[i + 2], h = x * sr + y * cr, X = x * cr - y * sr, Z = h * sp + z * cp, e = F[i + 6];
      a.x = q[0] + X * cy + Z * sy; a.y = q[1] + h * cp - z * sp - LOW[a.how]; a.z = q[2] - X * sy + Z * cy; a.yaw = q[3] + F[i + 3];
      a.room = e || a.how === 2 ? .02 + (v > .02 ? e : 0) : 0; if (a.how === 5) a.sc = own[1] > 250 ? 0 : 1; // the hero drives this bus
      if (fresh) { a.px = a.x; a.py = a.y; a.pz = a.z; a.see = 0; c.list.push(a); }
    }
    return true;
  }
  // once a picture, after all vehicles: whose vehicle was not close this time is gone
  sweep() { for (const [own, l] of this.on) if (l.t !== this.t) { for (const a of l) this.c.remove(a); this.n -= l.length; this.on.delete(own); } this.t++; this.first = this.next; this.next = null; this.d = 1e9; }
}
