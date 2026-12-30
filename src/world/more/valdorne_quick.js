// The prefab builder for large structures: the same pen and the same shapes as PB, but what it draws goes straight into packed numbers.
// A house of a hundred thousand corners is made in a tenth of the time, and it can be made in steps while the game runs.
import { PB, M } from '../prefabs.js';
const pack = h => { const v = Math.round((Math.log2(h) + 7) * 8); return v < 0 ? 0 : v > 127 ? 127 : v; };
export class Quick extends PB {
  constructor(n = 4096) { super(); this.room(n); }
  // room for n corners; what is there stays
  room(n) { const g = (T, k, o) => { const a = new T(n * k); if (o?.length) a.set(o); return a; }; this.P = g(Float32Array, 3, this.P); this.N = g(Int8Array, 4, this.N); this.C = g(Uint8Array, 4, this.C); this.K = g(Uint8Array, 4, this.K); this.U = g(Float32Array, 2, this.U); this.E = g(Int8Array, 4, this.E); this.size = n; }
  v(p, n, u = 0, w = 0, e = null) {
    const i = this.n; if (i >= this.size) this.room(this.size * 2);
    let x = p[0], y = p[1], z = p[2], a = n[0], b = n[1], c = n[2]; const t = this.t, k = this.k, C = this.c, j = i * 4;
    if (t) { const y1 = y * t[5] - z * t[6], z1 = y * t[6] + z * t[5], b1 = b * t[5] - c * t[6], c1 = b * t[6] + c * t[5], a1 = a; y = y1 + t[1]; z = -x * t[4] + z1 * t[3] + t[2]; x = x * t[3] + z1 * t[4] + t[0]; a = a1 * t[3] + c1 * t[4]; b = b1; c = -a1 * t[4] + c1 * t[3]; }
    this.P[i * 3] = x; this.P[i * 3 + 1] = y; this.P[i * 3 + 2] = z; this.N[j] = a * 127; this.N[j + 1] = b * 127; this.N[j + 2] = c * 127;
    for (let q = 0; q < 4; q++) { const g = C[q]; this.C[j + q] = g < 0 ? 0 : g > 255 ? 255 : g + .5; }
    let kind = k[3]; if (kind >= M.scan) { this.scans = true; if (!this.on) { kind += 64; u = 1 / this.q.m; w = this.q.seed * .37; } if (this.q.soft) e = null; }
    this.K[j] = k[0] + .5; this.K[j + 1] = k[1] + .5; this.K[j + 2] = k[2] + .5; this.K[j + 3] = kind; this.U[i * 2] = u; this.U[i * 2 + 1] = w;
    if (e) { this.E[j] = e[0] * 127; this.E[j + 1] = e[1] * 127; this.E[j + 2] = pack(e[2]); this.E[j + 3] = pack(e[3]); } else this.E[j + 2] = this.E[j + 3] = 127;
    return this.n++;
  }
  data() { const n = this.n; return { P: this.P.slice(0, n * 3), N: this.N.slice(0, n * 4), C: this.C.slice(0, n * 4), K: this.K.slice(0, n * 4), U: this.U.slice(0, n * 2), E: this.scans ? this.E.slice(0, n * 4) : null, I: n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I) }; }
}
