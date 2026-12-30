// The chart of a land: the whole country with its hills, woods, waters and roads, and a finer sheet for the streets of its towns.
import { CityMap, COL, metro } from './map.js'; import { here } from '../world/here.js'; import { SPAN } from '../world/lands/geo.js'; import * as G from '../world/poly.js'; import { clamp, lerp } from '../core/util.js';
const N = 1024, SEA = '#0e1921', TILES = 56, TILE = SPAN / TILES; // the shore is found in pieces of 250 m
const poly = (g, p) => { g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); };
// the country from above: hills lit from the north-west, darker under trees, grey where it is bare, and quiet water. It asks for a million heights, longer than all the rest of the map takes, so this device keeps it (ready() in ui.js)
export const relief = () => { const L = here.land, D = new Uint8ClampedArray(N * N * 4), k = SPAN / N, M = N + 2, H = new Float32Array(M * M); for (let j = 0, q = 0; j < M; j++) for (let i = 0; i < M; i++) H[q++] = L.h(L.x0 + (i - .5) * k, L.z0 + (j - .5) * k);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = L.x0 + (i + .5) * k, z = L.z0 + (j + .5) * k, o = (j * N + i) * 4, q = (j + 1) * M + i + 1, h = H[q], wet = L.water(x, z) > -90; if (wet) { D[o] = 14; D[o + 1] = 25; D[o + 2] = 33; } else { const s = clamp(.92 + (H[q - M - 1] - H[q + M + 1]) / k * -.34, .38, 1.75), t = L.mask(x, z, 0), r = L.mask(x, z, 1), up = clamp(h / 1400) * 26; D[o] = (35 + r * 26 - t * 9 + up) * s; D[o + 1] = (44 + r * 20 + t * 5 + up) * s; D[o + 2] = (45 + r * 27 - t * 9 + up * 1.15) * s; } D[o + 3] = 255; } return { D: new Uint8Array(D.buffer) }; };
// Where water and land meet in one of these pieces: the line itself, and all the water. The heights are asked for every eight metres; between two of them the shore lies where the ground comes through the surface
const coast = (x, z) => {
  const L = here.land, n = 32, m = n + 1, S = TILE / n, f = new Float32Array(m * m), y = new Float32Array(m * m), line = new Path2D(), wet = new Path2D();
  for (let j = 0, q = 0; j < m; j++) for (let i = 0; i < m; i++, q++) { f[q] = L.water(x + i * S, z + j * S); y[q] = L.h(x + i * S, z + j * S); }
  for (let j = 0; j < n; j++) for (let i = 0, run = 0; i <= n; i++) {
    const q = j * m + i, c = i < n ? [q, q + 1, q + m + 1, q + m] : [], on = c.filter(o => f[o] > -90), X = x + i * S, Z = z + j * S;
    if (on.length === 4) { run++; continue; }
    if (run) { wet.rect(X - run * S, Z, run * S, S); run = 0; }
    if (!on.length) continue;
    const l = on.reduce((s, o) => s + f[o], 0) / on.length, d = c.map(o => f[o] > -90 ? Math.max(.03, f[o] - y[o]) : Math.min(-.03, l - y[o])), P = [[X, Z], [X + S, Z], [X + S, Z + S], [X, Z + S]], out = [], cut = [];
    for (let k = 0; k < 4; k++) {
      const e = (k + 1) % 4, t = d[k] / (d[k] - d[e]); if (d[k] > 0) out.push(P[k]);
      if (d[k] > 0 !== d[e] > 0) { const p = [lerp(P[k][0], P[e][0], t), lerp(P[k][1], P[e][1], t)]; out.push(p); cut.push(p); }
    }
    poly(wet, out); if (d[0] < 0) cut.push(cut.shift());
    for (let k = 0; k < cut.length; k += 2) { line.moveTo(...cut[k]); line.lineTo(...cut[k + 1]); }
  }
  return [line, wet];
};
export class LandMap extends CityMap {
  lim = [here.land.x0, here.land.z0, here.land.x0 + SPAN, here.land.z0 + SPAN, .05];
  chart(plan, city, { D }) { const L = here.land, c = this.base = document.createElement('canvas'), g = c.getContext('2d'), k = SPAN / N; c.width = c.height = N; g.putImageData(new ImageData(new Uint8ClampedArray(D.buffer), N), 0, 0); this.sort(D); g.setTransform(1 / k, 0, 0, 1 / k, -L.x0 / k, -L.z0 / k); this.ways(g, 1.6);
    const bb = plan.outlines.filter(o => !o.works).map(o => G.bbox(o.poly)), b = this.box = [Math.min(...bb.map(v => v[0])) - 40, Math.min(...bb.map(v => v[1])) - 40, Math.max(...bb.map(v => v[2])) + 40, Math.max(...bb.map(v => v[3])) + 40], q = this.k = Math.min(1 / 1.6, 3600 / Math.max(b[2] - b[0], b[3] - b[1])) * (this.s > 1 ? .7 : 1), t = this.town = document.createElement('canvas'), u = t.getContext('2d'); t.width = Math.ceil((b[2] - b[0]) * q); t.height = Math.ceil((b[3] - b[1]) * q); u.setTransform(q, 0, 0, q, -b[0] * q, -b[1] * q); this.streets(u); for (const l of this.g.values()) for (const o of l) { u.fillStyle = o.c; u.beginPath(); poly(u, o.p); u.fill(); } u.globalCompositeOperation = 'destination-in'; u.beginPath(); for (const o of plan.outlines) poly(u, o.poly); u.fill(); u.globalCompositeOperation = 'source-over'; this.metros(u); void city; }
  streets(g, l = this.plan.blocks) { g.fillStyle = '#11191e'; g.beginPath(); for (const o of this.plan.outlines) poly(g, o.poly); g.fill(); g.fillStyle = '#26313a'; g.beginPath(); for (const b of l) if (b.kind !== 'garden' && !(b.kind === 'belt' && !b.wet)) poly(g, b.poly); g.fill(); g.fillStyle = '#20352b'; g.beginPath(); for (const b of l) if (b.kind === 'garden' || b.kind === 'belt' && !b.wet) poly(g, b.poly); g.fill(); g.fillStyle = '#0e1921'; for (const c of this.plan.canals) { g.beginPath(); poly(g, [[c.a, -c.h], [c.b, -c.h], [c.b, c.h], [c.a, c.h]].map(([t, s]) => [c.x + c.ux * t - c.uz * s, c.z + c.uz * t + c.ux * s])); g.fill(); } }
  // The metros of a town stand on bridges of their own, so they are drawn on top of its streets, once in the picture of the town
  metros(g) {
    this.lines ??= here.ways.list.filter(l => l.kind === 'metro').map(l => [l, l.stops.map(({ s }) => { const { x, z } = here.ways.pos(l, s, 0, {}); return [x, z]; })]);
    for (const [{ n, p }, stops] of this.lines) metro(g, () => { for (let i = 0; i < n; i++) g.lineTo(p[i * 4], p[i * 4 + 2]); }, stops);
  }
  ways(g, f = 1) { g.lineCap = g.lineJoin = 'round'; for (const w of here.land.ways) { if (w.kind === 'metro') continue; g.strokeStyle = w.kind === 'road' ? '#77858d' : '#c9b48a'; g.lineWidth = (w.kind === 'road' ? w.w : 6) * f; g.setLineDash(w.kind === 'road' ? [] : [26 * f, 14 * f]); g.beginPath(); for (let i = 0; i < w.n; i++) g.lineTo(w.p[i * 4], w.p[i * 4 + 2]); g.stroke(); } g.setLineDash([]); for (const b of this.plan.bridges) { g.strokeStyle = '#77858d'; g.lineWidth = b.w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(b.x + b.ux * b.a, b.z + b.uz * b.a); g.lineTo(b.x + b.ux * b.b, b.z + b.uz * b.b); g.stroke(); } }
  // one piece of the chart, or all of it
  sheet(g, x, z, q) { const b = this.box, { x0, z0 } = here.land; if (q) { const k = N / SPAN, c = this.k; g.drawImage(this.base, (x - x0) * k, (z - z0) * k, q * k, q * k, x, z, q, q); this.shore(g, x, z, x + q, z + q); this.near(g, x, z, x + q, z + q); if (x < b[2] && z < b[3] && x + q > b[0] && z + q > b[1]) g.drawImage(this.town, (x - b[0]) * c, (z - b[1]) * c, q * c, q * c, x, z, q, q); } else { g.drawImage(this.base, x0, z0, SPAN, SPAN); const { x: X, z: Z, k } = this.view, w = g.canvas.width / g.getTransform().a / 2, h = w * g.canvas.height / g.canvas.width; if (k > .18) { this.shore(g, X - w, Z - h, X + w, Z + h, 3 /* at its edges this chart melts into the one of the world */); this.near(g, X - w, Z - h, X + w, Z + h, k > .75); } g.drawImage(this.town, b[0], b[1], b[2] - b[0], b[3] - b[1]); } }
  // What the pieces of the country hold, 1 water, 2 land, 3 both, and the colour the land has there. D: the picture of the relief
  sort(D) {
    const M = this.mixed = new Uint8Array(TILES * TILES), C = this.soil = new Float32Array(TILES * TILES * 4), at = i => Math.floor((i + .5) / N * TILES);
    for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
      const q = at(j) * TILES + at(i); if (D[o] === 14 && D[o + 1] === 25 && D[o + 2] === 33) { M[q] |= 1; continue; }
      M[q] |= 2; for (let k = 0; k < 3; k++) C[q * 4 + k] += D[o + k]; C[q * 4 + 3]++;
    }
  }
  // From close by that picture is too coarse for a shore, it has a point every fourteen metres. So a strip of land goes over the steps, then the water with its true edge.
  // Two pieces are found out for one picture on the screen, the others for the next. m: how many to leave out at the borders
  shore(g, x, z, X, Z, m = 0) {
    const T = this.tiles ??= new Map(), { x0, z0 } = here.land, on = [], cell = v => clamp(Math.floor(v / TILE), m, TILES - 1 - m), { a, b } = g.getTransform(); let left = 2; g.lineCap = g.lineJoin = 'round'; g.setLineDash([]); g.beginPath();
    for (let j = cell(z - z0); j <= cell(Z - z0); j++) for (let i = cell(x - x0); i <= cell(X - x0); i++) {
      const n = j * TILES + i, u = x0 + i * TILE, v = z0 + j * TILE; if (this.mixed[n] === 1) g.rect(u, v, TILE, TILE); if (this.mixed[n] !== 3) continue;
      let t = T.get(n); if (!t && left-- > 0) { const C = this.soil.subarray(n * 4, n * 4 + 4); T.set(n, t = [...coast(u, v), `rgb(${[0, 1, 2].map(k => Math.round(C[k] / C[3])).join()})`]); } if (t) on.push(t);
    }
    if (!on.length) return; g.lineWidth = 44; for (const [l, , c] of on) { g.strokeStyle = c; g.stroke(l); }
    g.fillStyle = SEA; g.fill(); for (const [, w] of on) g.fill(w); g.strokeStyle = '#64757e'; g.lineWidth = 1.5 / Math.hypot(a, b); for (const [l] of on) g.stroke(l);
  }
  // round the hero the roads, tracks and houses of the open country are drawn sharp
  near(g, x, z, X, Z, houses = true) { const S = 16; this.boxes ??= here.land.ways.map(w => { const B = []; for (let a = 0; a < w.n - 1; a += S) { const e = Math.min(a + S, w.n - 1), o = [1e9, 1e9, -1e9, -1e9]; for (let i = a; i <= e; i++) { const u = w.p[i * 4], v = w.p[i * 4 + 2]; o[0] = Math.min(o[0], u); o[1] = Math.min(o[1], v); o[2] = Math.max(o[2], u); o[3] = Math.max(o[3], v); } B.push([a, e, ...o]); } return B; }); g.lineCap = g.lineJoin = 'round';
    here.land.ways.forEach((w, j) => { if (w.kind === 'metro') return; const L = this.boxes[j].filter(o => o[2] < X && o[4] > x && o[3] < Z && o[5] > z); if (!L.length) return; const line = (c, s, dash = []) => { g.strokeStyle = c; g.lineWidth = s; g.setLineDash(dash); g.beginPath(); let at = -1; for (const [a, e] of L) { if (a !== at) g.moveTo(w.p[a * 4], w.p[a * 4 + 2]); for (let i = a + 1; i <= e; i++) g.lineTo(w.p[i * 4], w.p[i * 4 + 2]); at = e; } g.stroke(); }; if (w.kind === 'road') line('#0f171b', w.w + 5), line('#77858d', w.w); else line('#0f171b', 8), line('#c9b48a', 4.5, [14, 8]); }); g.setLineDash([]); if (!houses) return;
    const C = 128, b = this.box; for (let i = Math.floor(x / C); i <= Math.floor(X / C); i++) for (let j = Math.floor(z / C); j <= Math.floor(Z / C); j++) for (const o of this.g.get(i * 512 + j) ?? []) if (o.cx < b[0] || o.cx > b[2] || o.cz < b[1] || o.cz > b[3]) { g.fillStyle = o.c; g.beginPath(); poly(g, o.p); g.fill(); } }
  rail(g) { this.ways(g); this.metros(g); } veil(masts) { this.masts = masts; this.fog = null; }
  names() { const b = this.box; return [...this.view.k < .17 ? [[here.city, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 1]] : Object.entries(this.acc).filter(([k]) => k !== 'wild').map(([k, a]) => [here.names[k], a[0] / a[2], a[1] / a[2], 1]), ...here.sights.map(p => [p[0], p[1], p[2], 1, 1])]; }
}
void COL;
