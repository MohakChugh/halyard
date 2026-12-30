// Where a road or a railway leaves a land through a tunnel: the hill it goes into, the gate, and what stands before it. Which ways these are is written in ../atlas.js.
// raise() cuts the ground for the roads, settle() builds what stands outside the towns, gates() comes when the streets are done.
import { EDGE, LINKS, link } from '../atlas.js';
import { hypot } from '../../core/exact.js';
import * as THREE from 'three';
import { surface } from '../../render/mats.js';
import { rng, shed } from '../../core/util.js';
import { atan2 } from '../../core/exact.js';
import { GEO, SPAN, NH as N } from './geo.js';
import { gate } from './mouthshapes.js';
import { Ways } from './ways.js';
import { Country } from './country.js';
const { min, max, abs, floor, ceil, round, PI } = Math, CELL = SPAN / N;
const DEEP = 165, TRACK = 120, NEAR = 420; // metres of tunnel behind a mouth; metres of new way between a station or a village at the end of the old one and the mouth; how far from a mouth the ground may change
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// soft hills and hollows, about one per metre of x and z, from -1 to 1
const dice = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 2147483648 - 1; };
const waves = (x, z) => { const i = floor(x), j = floor(z), u = step(0, 1, x - i), v = step(0, 1, z - j); return lerp(lerp(dice(i, j), dice(i + 1, j), u), lerp(dice(i, j + 1), dice(i + 1, j + 1), u), v); };

// the ways of a land that lead into the next one
const mine = id => LINKS.flat().filter(e => e[0] === id).map(e => e[1]);
// metres along a way, at each of its points
const along = ({ n, p }) => { const L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + hypot(p[i * 4] - p[i * 4 - 4], p[i * 4 + 2] - p[i * 4 - 2])); return L; };
// the way goes straight on behind its end. A track stays level, a road comes to the ground there, if that is not too steep
function longer(land, w, l) {
  const { n, p } = w, k = 6, a = (n - 1) * 4, b = a - k * 4, m = hypot(p[a] - p[b], p[a + 2] - p[b + 2]), ux = (p[a] - p[b]) / m, uz = (p[a + 2] - p[b + 2]) / m, q = ceil(l / 9), y = p[a + 1], to = w.kind === 'road' ? clamp(land.h(p[a] + ux * TRACK, p[a + 2] + uz * TRACK) + .3, y - 6, y + 6) : y;
  const P = new Float32Array((n + q) * 4); P.set(p); for (let i = 1; i <= q; i++) { const s = i * l / q; P.set([p[a] + ux * s, lerp(y, to, step(0, TRACK, s)), p[a + 2] + uz * s, 0], a + i * 4); }
  w.p = P; w.n = n + q;
}
// which point of the way is the mouth: far enough from its end and from the border, where the way runs straightest
function mouth({ n, p }, L, [x0, z0, x1, z1]) {
  let i = n - 2; const inside = i => min(p[i * 4] - x0, x1 - p[i * 4], p[i * 4 + 2] - z0, z1 - p[i * 4 + 2]); while (i > 9 && (L[n - 1] - L[i] < DEEP || inside(i) < 130)) i--;
  const dir = k => [p[k * 4 + 4] - p[k * 4], p[k * 4 + 6] - p[k * 4 + 2]], bend = k => { let s = 0; for (let j = k - 5; j < k + 4; j++) { const [a, b] = dir(j), [c, d] = dir(j + 1); s += abs(a * d - b * c) / (hypot(a, b) * hypot(c, d)); } return s; };
  let b = i, bs = 1e9; for (let k = i; k > i - 9; k--) { const s = bend(k) + (i - k) * .004; if (s < bs) { bs = s; b = k; } } return b;
}
// a hill over the tunnel, where there is none that is high enough: out of the ground that is there, higher than the gate right behind it, broad and nowhere quite even, steeper where it stands in water
function hill(land, { n, p }, L, m) {
  const { H, x0, z0 } = land, l = L[n - 1] - L[m], R = 190, X = [], Z = []; for (let i = m; i < n; i++) { X.push(p[i * 4]); Z.push(p[i * 4 + 2]); }
  const lo = (a, o) => max(0, floor((min(...a) - R - o) / CELL)), hi = (a, o) => min(N - 1, ceil((max(...a) + R - o) / CELL));
  for (let j = lo(Z, z0); j <= hi(Z, z0); j++) for (let i = lo(X, x0); i <= hi(X, x0); i++) {
    const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL; let d = 1e9, a = 0, y = 0;
    for (let k = m; k + 1 < n; k++) { const q = k * 4, ux = p[q + 4] - p[q], uz = p[q + 6] - p[q + 2], s = hypot(ux, uz), t = ((x - p[q]) * ux + (z - p[q + 2]) * uz) / (s * s);
      const u = clamp(t, k === m ? -9 : 0, k === n - 2 ? 99 : 1), e = hypot(x - p[q] - ux * u, z - p[q + 2] - uz * u); if (e < d) { d = e; a = L[k] - L[m] + u * s; y = lerp(p[q + 1], p[q + 5], clamp(u)); } }
    // how far it reaches to the sides and to the back is different everywhere
    const k = j * N + i, far = waves(x / 95 + 3.7, z / 95), big = waves(x / 47, z / 47 + 5), wet = land.water(x, z) > -90, side = wet ? 46 : 104 + 58 * far, g = (1 - step(15, side, d)) * step(-36 - 14 * step(25, 80, d), 12, a) * (1 - step(l - 10, l + (wet ? 50 : 105 + 45 * big), a)); if (g <= 0) continue;
    const top = y + 11.5 + 12 * step(6, 78, a) * (1 - .3 * step(20, 90, d)) + (4 * far + 3 * big + 1.4 * waves(x / 21, z / 21 + 9)) * step(6, 40, max(a, d - 8)); H[k] = max(H[k], lerp(H[k], top, g));
  }
}
// Cuts the ground for the roads. Before that the last stretch of each of these ways goes underground; one that ends at a station or in a village goes on for a while first, so that they stay as they are. What the ground and the ways would be without tunnels is kept for settle()
export function raise(land) {
  const { H, x0, z0 } = land, ways = land.ways.map(w => ({ ...w, p: w.p.slice() })), hills = [];
  land.mouths = mine(land.id).map(name => {
    const w = land.ways.find(q => q.name === name), e = w.n * 4 - 4; if (w.kind !== 'road' || GEO[land.id].villages.some(v => hypot(v.x - w.p[e], v.z - w.p[e + 2]) < 160)) longer(land, w, TRACK + DEEP);
    const L = along(w), m = mouth(w, L, EDGE[land.id]), a = m * 4; let n = m + 1; while (n < w.n && L[n - 1] - L[m] < DEEP) n++;
    const p = w.p = w.p.slice(0, n * 4); w.n = L.length = n; for (let i = m; i < n; i++) p[i * 4 + 3] = 2; hills.push([w, L, m]);
    return { ...link(land.id, name), way: name, kind: w.kind, h: w.w / 2, s: L[m], len: L[n - 1], x: p[a], y: p[a + 1], z: p[a + 2] };
  });
  // the rows of a square round every mouth, r metres to each side
  const copy = r => land.mouths.flatMap(m => { const at = (v, o) => clamp(floor((v - o) / CELL), 0, N - 1), i = at(m.x - r, x0), k = at(m.x + r, x0) + 1, l = []; for (let j = at(m.z - r, z0); j <= at(m.z + r, z0); j++) l.push([j * N + i, H.slice(j * N + i, j * N + k)]); return l; });
  const now = land.ways, raw = copy(NEAR), y = new Map(); land.ways = ways; land.carve(); land.ways = now; const old = copy(NEAR + 60); for (const [k, l] of raw) H.set(l, k);
  for (const h of hills) hill(land, ...h); land.carve((x, z) => land.mouths.some(m => abs(x - m.x) < NEAR + 50 && abs(z - m.z) < NEAR + 50));
  for (const [k, l] of old) l.forEach((v, i) => { if (H[k + i] !== v) y.set(k + i, v); }); land.was = { ways, y };
}

// a point u metres in front of a mouth and t metres to the side; right is where somebody has the ditch who drives in
const front = (ways, m, u, t, o = {}) => { ways.pos(m.l, clamp(m.s + m.d * u, 0, m.l.len), -m.d * t, o); o.tx = o.nz * m.d; o.tz = -o.nx * m.d; return o; };

// Everything outside the towns is laid out as it was before there were tunnels, on the ground and along the ways of that time: one row of numbers says where it all stands, and one house less would move everything that comes after it.
// Then the hills rise: lone houses and small things go up with the ground, only what stands in the way of a mouth is taken away
export function settle(id, plan, land, ways, city) {
  const { H, was, x0, z0 } = land, first = city.prisms.length, up = [], gone = new Set(), key = (x, z) => x * 1e5 + z, o = {};
  const turn = () => { [land.ways, was.ways] = [was.ways, land.ways]; for (const [k, y] of was.y) { was.y.set(k, H[k]); H[k] = y; } };
  const cell = (x, z) => clamp(round((z - z0) / CELL - .5), 0, N - 1) * N + clamp(round((x - x0) / CELL - .5), 0, N - 1);
  // how low and how high the ground is within r metres to each side
  const span = (x, z, r) => { let lo = 1e9, hi = -1e9; for (const a of [-r, 0, r]) for (const b of [-r, 0, r]) { const y = land.h(x + a, z + b); lo = min(lo, y); hi = max(hi, y); } return [lo, hi]; };
  turn(); const old = new Ways(land, plan, ways), country = new Country(id, plan, land, old); country.build(city);
  for (const [k, l] of country.lists) { const r = k.startsWith('home') ? 5 : 0; for (let i = 0; i < l.length; i += 9) if (was.y.has(cell(l[i], l[i + 2]))) up.push([l, i, r, span(l[i], l[i + 2], r)[1]]); }
  turn(); ways.list.forEach((l, i) => { l.stops = old.list[i].stops; }); country.ways = ways;
  const near = ways.mouths.flatMap(m => Array.from({ length: 16 }, (_, i) => { const u = i * 24 - 190, { x, z } = front(ways, m, u, 0); return [x, z, u > 90 ? 12 : u > 0 ? 24 : 38]; }));
  for (const [l, i, r, y] of up.reverse()) {
    const x = l[i], z = l[i + 2], [lo, hi] = span(x, z, r), d = hi - y; if (!r) { l[i + 1] += d; continue; }
    let k = city.prisms.length - 1; while (k >= first && abs(city.prisms[k].bb[0] + city.prisms[k].bb[2] - 2 * x) + abs(city.prisms[k].bb[1] + city.prisms[k].bb[3] - 2 * z) > .1) k--;
    const p = city.prisms[k]; if (hi - lo > 2.6 || near.some(q => hypot(q[0] - x, q[1] - z) < q[2] + 6)) { gone.add(key(x, z)); l.splice(i, 9); city.prisms.splice(k, 1); continue; }
    l[i + 1] += d; p.y0 += d; p.y1 += d; p.roof += d; if (p.slope) p.slope.y += d;
  }
  land.homes = land.homes.filter(([x, z]) => !gone.has(key(x, z))); delete land.was;
  // from here on nobody builds on the last stretch of the way, and nothing grows on the lid behind the gate
  for (const [x, z, r] of near) country.take(x, z, r, 0);
  for (const m of ways.mouths) for (let t = -m.h - 16; t <= m.h + 16; t += 5) for (const u of [-13, -7, -1, 4]) { front(ways, m, 0, t, o); country.plots.push([o.x + m.tx * u, o.z + m.tz * u, 4.5]); }
  return country;
}

// what a sign looks like in each land: ground, letters, a second colour, typeface
const SIGN = { hanlu: ['#0d5a4a', '#f3f7f2', '#f3f7f2', '700 %px "Avenir Next", "Helvetica Neue", Arial, sans-serif'], carillon: ['#16191c', '#f0ead8', '#b98a3a', '700 %px Georgia, serif'], valdorne: ['#123f7c', '#f7f8f8', '#f7f8f8', '700 %px "Helvetica Neue", Arial, sans-serif'], ravipura: ['#e8b32c', '#1c1712', '#7c1f16', '700 %px Georgia, serif'], meridian: ['#1d3b34', '#f3ead2', '#c9a24a', '700 %px "Avenir Next", "Helvetica Neue", Arial, sans-serif'] };
const BUSH = { hanlu: ['bush', 'fern', 'fern2', 'shrub'], carillon: ['heath', 'bush', 'fern', 'shrub'], valdorne: ['shrub', 'fern', 'bush', 'heath'], ravipura: ['bush', 'shrub', 'heath', 'shrub'] };
const W = 1024, ROW = 256, BOARD = 672; // the sheet: a row for every mouth, the board on the left, the plaque over the arch on the right

// the names on the boards and in the stone, all on one sheet
function sheet(id, mouths, name) {
  const c = document.createElement('canvas'), [bg, fg, edge, font] = SIGN[id]; c.width = W; c.height = ROW * mouths.length; const g = c.getContext('2d'), R = rng(77);
  const say = (t, x, y, w, px, f = font) => { do g.font = f.replace('%', px--); while (g.measureText(t).width > w); g.fillText(t, x, y); };
  mouths.forEach((m, i) => {
    g.save(); g.translate(0, i * ROW); g.textBaseline = 'middle';
    if (m.to) {
      g.fillStyle = bg; g.fillRect(0, 0, BOARD, ROW); g.strokeStyle = edge; g.lineWidth = 9; g.beginPath(); g.roundRect(13, 13, BOARD - 26, ROW - 26, 22); g.stroke();
      // the hill with the way going in
      g.save(); g.translate(114, 128); g.fillStyle = fg; g.beginPath(); g.moveTo(-68, 62); g.lineTo(-68, 4); g.bezierCurveTo(-62, -78, 62, -78, 68, 4); g.lineTo(68, 62); g.fill(); g.fillStyle = bg; g.beginPath(); g.moveTo(-42, 62); g.lineTo(-42, 8); g.bezierCurveTo(-40, -48, 40, -48, 42, 8); g.lineTo(42, 62); g.fill(); g.fillStyle = fg; g.beginPath(); g.moveTo(-34, 62); g.lineTo(-7, -4); g.lineTo(7, -4); g.lineTo(34, 62); g.fill(); g.strokeStyle = bg; g.lineWidth = 5; g.setLineDash([13, 9]); g.beginPath(); g.moveTo(0, 62); g.lineTo(0, 0); g.stroke(); g.restore();
      g.fillStyle = fg; g.textAlign = 'left'; say(name(m.to), 206, 100, 436, 86); say(`${(m.far / 1000).toFixed(1)} km`, 206, 184, 300, 58); g.textAlign = 'right'; g.globalAlpha = .8; say(m.way, BOARD - 34, 188, 210, 30);
      // years of rain and dust
      for (let n = 0; n < 70; n++) { g.globalAlpha = .02 + .05 * R(); g.fillStyle = R() < .5 ? '#201a14' : '#e8e2d4'; g.fillRect(R() * BOARD, R() * 120, 2 + R() * 5, 60 + R() * 170); } g.globalAlpha = .5; g.fillStyle = '#5c3a22'; for (const x of [40, BOARD - 40]) for (const y of [34, ROW - 34]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillRect(x - 2, y, 3, 14 + R() * 26); }
    }
    g.globalAlpha = 1; g.fillStyle = '#000'; g.textAlign = 'center'; const x = (BOARD + W) / 2; say(m.to ? name(m.to) : m.l.name, x, 44, W - BOARD - 24, 60); say(m.to ? m.way : `${round(m.long)} m`, x, 98, W - BOARD - 70, 34); g.fillRect(x - 150, 97, 22, 3); g.fillRect(x + 128, 97, 22, 3);
    g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.onUpdate = shed; return t;
}

// the signs of a land: board() hangs the picture of a row on what carries it (mouthsign), plaque() puts the name over an arch, both in front of a place with a direction
export function signs(id, all, name) {
  const pos = [], uv = [], nor = [], n = all.length, plate = (m, y, z, w, h, u0, v0, u1, v1) => { const P = (a, b) => [m.x + m.tz * a + m.tx * z, m.y + b, m.z - m.tx * a + m.tz * z], c = [P(-w / 2, y - h / 2), P(w / 2, y - h / 2), P(w / 2, y + h / 2), P(-w / 2, y + h / 2)], t = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...c[i]); uv.push(...t[i]); nor.push(m.tx, 0, m.tz); } };
  return {
    board: (i, m) => plate(m, 3.05, .09, 4.2, 1.6, 0, 1 - (i + 1) / n, BOARD / W, 1 - i / n), plaque: (i, m, y, z, w = 3.6) => plate(m, y, z, w, w / 3, BOARD / W, 1 - (i + 125 / ROW) / n, 1, 1 - (i + 8 / ROW) / n),
    done(P) {
      const geo = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), q)); geo.computeBoundingSphere();
      const neon = id === 'hanlu', s = surface({ uniforms: { tSign: { value: sheet(id, all, name) } }, defines: { INK: neon ? 'vec3(.86)' : 'vec3(.05,.045,.04)', GLOW: neon ? 'vec3(.62,.72,.74)' : 'vec3(0)' }, vs: 'in vec3 position,normal; in vec2 uv; out vec3 vP,vN; out vec2 vT; vec3 place(){ vP=position; vN=normal; vT=uv; return vP; }', fs: SIGNFS });
      for (const [scene, mat] of [[P.scene, s.main], [P.env, s.env]]) { Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }); /* it lies close in front of a panel */ const o = new THREE.Mesh(geo, mat); o.renderOrder = 6; scene.add(o); }
    },
  };
}

// when the streets are done: the gates, the lamps, the signs and everything else that stands at the mouths. name(id): what the city of a land is called. Says what the crossings have to know (see game/border.js)
export function gates(P, country, st, name) {
  const { land, ways, id } = country, R = rng(4100), q = {}, B = BUSH[id], neon = id === 'hanlu', own = (...l) => st.lamps.push(Object.assign(l, { a: null }));
  const put = (n, m, u, t, yaw = 0, o = {}) => { front(ways, m, u, t, q); if (o.free) q.y = land.h(q.x, q.z); country.prop(n, q.x, q.y, q.z, atan2(q.tx, q.tz) + yaw, { v: .5 }); return { ...q }; };
  const all = ways.mouths; for (const m of all) { const a = land.mouths.find(e => e.way === m.l.name && abs(e.s - m.s) < 2); if (a) Object.assign(m, { to: a.to, on: a.on, far: a.far, at: a.at, way: a.way }); else { const e = all.find(e => e !== m && e.l === m.l && !land.mouths.some(a => a.way === e.l.name && abs(a.s - e.s) < 2)); m.long = e ? abs(e.s - m.s) : 0; } }
  const S = signs(id, all, name);
  all.forEach((m, row) => {
    const { h } = m, road = m.l.kind === 'road', k = h > 3 ? 1 : .82;
    put(gate(id, h), m, 0, 0); S.plaque(row, m, neon ? 9.64 : 9.02, neon ? .93 : .685);
    // lanterns beside the mouth
    for (const s of [-1, 1]) if (neon) own(m.x + m.tx * 2, m.y + 5.2, m.z + m.tz * 2, .5, 16); else { front(ways, m, 0, s * (h + .7 + 1.35 * k), q); const z = .5, y = 1.35; country.prop('lampWall', q.x + m.tx * z, m.y + y, q.z + m.tz * z, atan2(m.tx, m.tz), { v: .5 }); own(q.x + m.tx, m.y + y + 3.4, q.z + m.tz, .5, 14); }
    if (road) {
      for (const s of [-1, 1]) { for (let u = 1.6; u < 14; u++) put('mouthkerb', m, u, s * (h + .13)); for (let u = 20; u < 86; u += 13) put(id === 'valdorne' ? 'snowpost' : 'edgepost', m, u, s * (h + .85), 0, { free: 1 }); }
      const L = id === 'carillon' || id === 'ravipura' ? 'lampOld' : 'lamp'; for (const [u, s] of [[17, 1], [43, -1]]) { put(L, m, u, s * (h + 1.5), s * PI / 2, { free: 1 }); }
    }
    // a line of poles that brings the current, down to an iron box on the wall
    if (!neon) { const at = []; for (let u = 12; u < 120; u += 33) { front(ways, m, u, -h - 5.2, q); if (land.water(q.x, q.z) > -90 || land.h(q.x, q.z) - m.y > 9) break; const y = land.h(q.x, q.z); at.push([q.x, y, q.z]); country.prop('wirepole', q.x, y, q.z, atan2(m.tx, m.tz), { v: .5 }); } if (at.length > 1) { front(ways, m, 0, -h - .7 - 4.2, q); const o = at[0], line = (a, b, sag) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [a[0] + (b[0] - a[0]) * t - o[0], a[1] + (b[1] - a[1]) * t - o[1] - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t - o[2]]; });
      const nx = m.nx, nz = m.nz, L = []; at.forEach((a, i) => { for (const e of [-.62, 0, .62]) { const up = e ? 7.0 : 7.55, top = [a[0] + nx * e, a[1] + up, a[2] + nz * e]; if (i) { const b = at[i - 1]; L.push(line([b[0] + nx * e, b[1] + up, b[2] + nz * e], top, .55)); } else L.push(line(top, [q.x + m.tx * .7 + nx * e * .5, m.y + 7.0, q.z + m.tz * .7 + nz * e * .5], .16)); } }); country.fixed.push([b => wires(b, L), ...o, 420]); } }
    // the board: on the right of those who go in, with a lamp of its own
    if (m.to) { const b = put('mouthsign', m, road ? 74 : 62, h + 3.1, 0, { free: 1 }); S.board(row, b); own(b.x + b.tx * 1.1, b.y + 4.1, b.z + b.tz * 1.1, .35, 9); }
    // the banks are green again
    for (let i = 0; i < 46; i++) { const s = R() < .5 ? -1 : 1, u = 1.5 + 70 * R() ** 1.4, t = s * (h + 5.5 + 13 * R()); front(ways, m, u, t, q); if (land.water(q.x, q.z) > -90 || ways.at(q.x, q.z, 1e9, 1.5)) continue; st.shrubs.push([q.x, land.h(q.x, q.z), q.z, R() < .16 ? 'rock' + floor(R() * 7) : B[floor(R() * 4)], .5 + .7 * R()]); }
  });
  S.done(P);
  return all.filter(m => m.to);
}
// the boards throw back the light that falls on them at night; the names over the arches are cut into the stone, or stand on it as letters of metal
const SIGNFS = /* glsl */`in vec3 vP,vN; in vec2 vT; uniform sampler2D tSign;
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); vec4 t=texture(tSign,vT); bool board=vT.x<${(BOARD / W).toFixed(5)}; if(!board&&t.a<.45) discard; Surf s=surf(vP,N,V); s.alb=board?t.rgb*.92:INK; s.rough=board?.34:.8; s.emi=board?s.alb*uNight*.25:GLOW*uNight; vec4 c=shade(s,N); emit(c,N,s.rough,vec2(0),0.0); }`;
// wires that hang from pole to pole
const wires = (b, L) => { b.s(0x15171a, .6, .2, 21); for (const l of L) for (let i = 1; i < l.length; i++) b.cyl(l[i - 1], l[i], .016, .016, 4, 0); };
