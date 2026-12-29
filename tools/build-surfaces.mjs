// Builds the surfaces only one city is made of (OWN in src/world/surfaces.js) from photographs in the public domain: Poly Haven and ambientCG, both CC0.
// Some are only recoloured, others are finished here: moss in joints, rust under paint, shards, tiles, weaves, stars, a hedge of single leaves.
// node tools/build-surfaces.mjs [name…]    RAW: folder for the downloads (raw/surfaces), OUT: where the pictures go (assets)
// Each becomes <name>_c2.webp (colour) and <name>_n2.webp (normal.x, normal.y, roughness), 2048 pixels wide for computers, and _c, _n with 1024 for phones.
// Whatever can be painted is a pure grey here: there the game puts its own colour. What has a colour of its own (rust, grout, bare lime) keeps it.
import fs from 'node:fs'; import sharp from 'sharp'; import { execFileSync } from 'node:child_process';
const RAW = process.env.RAW || 'raw/surfaces', OUT = process.env.OUT || 'assets', S = 2048, N = S * S, W = S - 1, PI = Math.PI, H = { 'User-Agent': 'texture-fetch/1.0' };

// ---- small tools: a plane is one number per pixel, a picture is three planes, everything wraps round at the edges
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const plane = f => { const a = new Float32Array(N); if (f) for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) a[i] = f(i, x, y); return a; };
const colour = f => { const c = [plane(), plane(), plane()];
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const q = f(i, x, y); c[0][i] = q[0]; c[1][i] = q[1]; c[2][i] = q[2]; } return c; };
const luma = (c, i) => c[0][i] * .3 + c[1][i] * .59 + c[2][i] * .11, mean = a => { let s = 0; for (let i = 0; i < N; i++) s += a[i]; return s / N; };
const grey = c => plane(i => luma(c, i)), blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
// cloudy noise, 0 to 1, nx by ny lumps at first and finer from step to step
function noise(seed, nx, ny = nx, oct = 5, gain = .5) { const out = plane(); let a = 1, w = 0;
  for (let o = 0; o < oct && nx <= S && ny <= S; o++, nx *= 2, ny *= 2, a *= gain) { const g = Float32Array.from({ length: nx * ny }, rng(seed * 7919 + o)), X = new Int32Array(S),
    K = new Int32Array(S), T = new Float32Array(S); w += a;
    for (let x = 0; x < S; x++) { const f = x / S * nx, i = Math.floor(f), t = f - i; X[x] = i; K[x] = (i + 1) % nx; T[x] = t * t * (3 - 2 * t); }
    for (let y = 0, i = 0; y < S; y++) { const f = y / S * ny, j = Math.floor(f), t = f - j, v = t * t * (3 - 2 * t), p = j * nx, q = (j + 1) % ny * nx;
      for (let x = 0; x < S; x++, i++) { const u = T[x], l = X[x], k = K[x], m = g[p + l] + (g[p + k] - g[p + l]) * u, n = g[q + l] + (g[q + k] - g[q + l]) * u; out[i] += a * (m + (n - m) * v); } } }
  for (let i = 0; i < N; i++) out[i] = clamp(.5 + (out[i] / w - .5) * 1.7); return out; }
// soft focus over r pixels across and ry up and down
function blur(a, r, ry = r) { let s = Float32Array.from(a), d = plane();
  for (let n = 0; n < 2 && r > 0; n++) { for (let y = 0; y < S; y++) { const o = y * S; let v = 0; for (let x = -r; x <= r; x++) v += s[o + (x & W)];
    for (let x = 0; x < S; x++) { d[o + x] = v / (2 * r + 1); v += s[o + (x + r + 1 & W)] - s[o + (x - r & W)]; } } [s, d] = [d, s]; }
  for (let n = 0; n < 2 && ry > 0; n++) { const v = new Float64Array(S); for (let y = -ry; y <= ry; y++) for (let x = 0, o = (y & W) * S; x < S; x++) v[x] += s[o + x];
    for (let y = 0; y < S; y++) { const o = y * S, p = (y + ry + 1 & W) * S, q = (y - ry & W) * S;
      for (let x = 0; x < S; x++) { d[o + x] = v[x] / (2 * ry + 1); v[x] += s[p + x] - s[q + x]; } } [s, d] = [d, s]; }
  return s; }
// slopes of a height given in pixels: they add up, and only save() makes a normal of them
const bumps = (h, k = 1) => [plane((i, x, y) => (h[y * S + (x - 1 & W)] - h[y * S + (x + 1 & W)]) * .5 * k), plane((i, x, y) => (h[(y + 1 & W) * S + x] - h[(y - 1 & W) * S + x]) * .5 * k)];
const add = (...l) => [0, 1].map(k => plane(i => { let v = 0; for (const [b, f] of l) v += b[k][i] * f; return v; }));
// The plane cut into cells round g x g points, moved by up to jit of their distance; wx, wy bend the borders.
// id: whose cell, d: pixels to the nearest border, ox, oy: from the point, r: pixels to the point
function cells(seed, g, jit = .9, wx, wy, gy = g) { const R = rng(seed), P = S / g, Q = S / gy, px = [], py = [], id = new Int32Array(N), d = plane(), ox = plane(), oy = plane(), r = plane();
  for (let j = 0; j < gy; j++) for (let i = 0; i < g; i++) { px.push((i + .5 + (R() - .5) * jit) * P); py.push((j + .5 + (R() - .5) * jit) * Q); }
  const X = new Float32Array(25), Y = new Float32Array(25), D = new Float32Array(25);
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const fx = x + .5 + (wx ? wx[i] : 0), fy = y + .5 + (wy ? wy[i] : 0), bx = Math.floor(fx / P), by = Math.floor(fy / Q);
    let best = 1e9, b = 0, who = 0, k = 0;
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++, k++) { const cx = bx + u, cy = by + v, wi = (cx % g + g) % g, wj = (cy % gy + gy) % gy, q = wj * g + wi,
      dx = fx - px[q] - (cx - wi) * P, dy = fy - py[q] - (cy - wj) * Q, e = dx * dx + dy * dy; X[k] = dx; Y[k] = dy; D[k] = e; if (e < best) { best = e; b = k; who = q; } }
    let m = 1e9; for (k = 0; k < 25; k++) if (k !== b) { const ux = X[b] - X[k], uy = Y[b] - Y[k], e = (D[k] - best) / (2 * Math.sqrt(ux * ux + uy * uy) + 1e-6); if (e < m) m = e; } id[i] = who;
      d[i] = m; ox[i] = X[b]; oy[i] = Y[b]; r[i] = Math.sqrt(best); }
  return { id, d, ox, oy, r, n: g * gy }; }

// ---- what is downloaded once: ph('id') and acg('Id') give { c: colour, n: slopes, h: height, r: roughness, a: shade } as they are asked for
const get = async (url, f) => { if (!fs.existsSync(f)) { const r = await fetch(url, { headers: H }); if (!r.ok) throw new Error(r.status + ' ' + url);
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); } return f; };
const read = async (f, ch) => { const { data, info } = await sharp(f).resize(S, S).removeAlpha().toColourspace(ch === 1 ? 'b-w' : 'srgb').raw().toBuffer({ resolveWithObject: true }),
  k = info.channels; return Array.from({ length: ch }, (_, c) => plane(i => data[i * k + c] / 255)); };
const parts = file => ({ file, get c() { return file('c').then(f => read(f, 3)); },
  get n() { return file('n').then(f => read(f, 3)).then(([x, y, z]) => [x, y].map(a => plane(i => (a[i] * 2 - 1) / Math.max(.25, z[i] * 2 - 1)))); },
  get h() { return file('h').then(f => read(f, 1)).then(a => a[0]); }, get r() { return file('r').then(f => read(f, 1)).then(a => a[0]); } });
const PH = { c: ['d', 'Diffuse', 'diffuse', 'col_1', 'coll1', 'col1'], n: ['n', 'nor_gl'], r: ['r', 'Rough', 'rough'], h: ['h', 'Displacement', 'displacement'] };
const ph = id => parts(async k => { const f = `${RAW}/ph/${id}_${PH[k][0]}.jpg`; if (fs.existsSync(f)) return f; fs.mkdirSync(RAW + '/ph', { recursive: true });
  const j = await (await fetch('https://api.polyhaven.com/files/' + id, { headers: H })).json(); return get(j[PH[k].find(n => j[n])]['2k'].jpg.url, f); });
const acg = (id, res = '2K') => parts(async k => { const d = `${RAW}/acg/${id}`;
  if (!fs.existsSync(d)) { fs.mkdirSync(d, { recursive: true }); await get(`https://ambientcg.com/get?file=${id}_${res}-JPG.zip`, d + '.zip');
  execFileSync('unzip', ['-qo', d + '.zip', '-d', d, '*.jpg']); } return `${d}/${id}_${res}-JPG_${{ c: 'Color', n: 'NormalGL', h: 'Displacement', r: 'Roughness', o: 'Opacity' }[k]}.jpg`; });
async function save(name, c, n, r, qc = 74, qn = 76) { const a = Buffer.alloc(N * 3), b = Buffer.alloc(N * 3), raw = { raw: { width: S, height: S, channels: 3 } };
  for (let i = 0; i < N; i++) { const x = n[0][i], y = n[1][i], l = 1 / Math.sqrt(x * x + y * y + 1); for (let k = 0; k < 3; k++) a[i * 3 + k] = clamp(c[k][i]) * 255 + .5;
  b[i * 3] = (x * l * .5 + .5) * 255 + .5; b[i * 3 + 1] = (y * l * .5 + .5) * 255 + .5; b[i * 3 + 2] = clamp(r[i], .03) * 255 + .5; }
  for (const [end, size, more] of [['2', S, 0], ['', S / 2, 3]]) { await sharp(a, raw).resize(size, size).webp({ quality: qc + more }).toFile(`${OUT}/${name}_c${end}.webp`);
    await sharp(b, raw).resize(size, size).webp({ quality: qn + more }).toFile(`${OUT}/${name}_n${end}.webp`); }
  console.log(name, ['_c2', '_n2', '_c', '_n'].map(e => (fs.statSync(`${OUT}/${name}${e}.webp`).size / 1024).toFixed(0) + ' KB').join(' ')); }

// ---- the surfaces, city by city
const MOSS = [.20, .24, .09], EARTH = [.17, .145, .105], RUST = [[.24, .125, .07], [.47, .25, .11], [.62, .37, .17]];
const rusty = t => t < .5 ? blend(RUST[0], RUST[1], t * 2) : blend(RUST[1], RUST[2], t * 2 - 1);
// strokes of a chisel in rows, two hand's widths apart, and pits: their height in pixels; the grain of a fine sandstone round 1; large lumps
async function dressed() { const R = rng(41), s = plane(), big = noise(44, 5, 5, 4), l = grey(await ph('worn_rock_natural_01').c), lo = blur(l, 40), g = plane(i => l[i] / lo[i]), rows = 22;
  for (let r = 0; r < rows; r++) { const lean = (r % 2 ? 1 : -1) * (.35 + R() * .25);
  for (let x = 0; x < S; x += 9 + R() * 13) { const y0 = (r + R() * .3) * S / rows, len = S / rows * (.6 + R() * .45), w = 2.2 + R() * 2.6,
  deep = (.6 + R() * 1.5) * sm(.15, .5, big[(Math.floor(y0) & W) * S + (Math.floor(x) & W)]), tilt = lean + (R() - .5) * .25;
    for (let t = 0; t < len; t++) for (let u = -5; u <= 5; u++) { const i = (Math.floor(y0 + t) & W) * S + (Math.floor(x + t * tilt + u) & W),
      d = deep * Math.max(0, 1 - Math.abs(u / w)) * Math.sin(t / len * PI); if (d > s[i]) s[i] = d; } } }
  for (let q = 0; q < 2600; q++) { const x = R() * S, y = R() * S, r = 1 + R() * R() * 5;
    for (let v = -6; v <= 6; v++) for (let u = -6; u <= 6; u++) { const d = sm(r + 1, r - 1, Math.hypot(u, v)) * (1 + r * .5), i = (Math.floor(y + v) & W) * S + (Math.floor(x + u) & W);
    if (d > s[i]) s[i] = d; } } return { s: plane(i => -s[i]), g, big }; }
const MAKE = {
  // ---- Carillon
  // dry stone wall of the moors: 1.8 m. Grey instead of brown, black gaps, moss where a stone looks up, pale rings of lichen
  async drystone() { const p = ph('rock_wall_10'), c = await p.c, n = await p.n, h = await p.h, r = await p.r, lo = blur(h, 50), moss = noise(5, 7, 7, 6), li = noise(9, 26, 26, 5),
    big = noise(12, 4, 4, 3);
    return [colour(i => { const l = luma(c, i), gap = sm(.01, -.14, h[i] - lo[i]), g = Math.pow(l * 2.15, .9) * mix(.86, 1.1, big[i]);
      let q = [g + (c[0][i] - l) * .55, g * .985 + (c[1][i] - l) * .55, g * .94 + (c[2][i] - l) * .5];
      q = blend(q, blend([.60, .61, .50], [.42, .45, .33], big[i]), sm(.70, .80, li[i]) * (1 - gap) * .75);
      q = blend(q, blend(MOSS, [.30, .33, .12], li[i]), sm(.62, .86, moss[i] * .8 + clamp(n[1][i], -.5, .8) * .22 + gap * .12) * .85); return blend(q, [.045, .04, .032], gap * .78); }), n,
        plane(i => mix(r[i], .95, .3))]; },
  // worn paving slabs: 3.2 m. Earth and moss in the joints, the slabs hollow and smooth where people walk
  async flagstone() { const p = ph('floor_tiles_02'), c = await p.c, n = await p.n, h = await p.h, r = await p.r, near = blur(h, 9), j = plane(i => sm(.018, .07, near[i] - h[i])), dent = blur(j, 10),
    m = noise(3, 9, 9, 6), big = noise(4, 5, 5, 4), pit = noise(8, 90, 90, 4), b = bumps(plane(i => -dent[i] * 9 - j[i] * 5 + pit[i] * 1.1 + big[i] * 14));
    return [colour(i => { const l = luma(c, i), k = mix(.60, .84, big[i]) * (1 - .30 * sm(.1, .6, dent[i])) * mix(.93, 1.05, pit[i]),
      q = [(l + (c[0][i] - l) * .75) * k, (l + (c[1][i] - l) * .7) * k, (l + (c[2][i] - l) * .75) * k];
      return blend(q, blend(EARTH, MOSS, sm(.42, .62, m[i])), clamp(j[i] * 1.1 + sm(.6, .9, m[i]) * dent[i] * .9)); }), add([n, 1], [b, 1]),
      plane(i => mix(mix(.34, .74, clamp(r[i] * 1.1 + (big[i] - .5) * .5)), .95, Math.max(j[i], dent[i] * .5)))]; },
  // old copper: 2 m. Green where the rain has been, brown metal where it runs off
  async verdigris() { const p = acg('Metal058C'), c = await p.c, h = await p.h, run = noise(5, 44, 3, 6), big = noise(6, 4, 4, 5), fine = noise(7, 160, 160, 3),
    b = bumps(plane(i => h[i] * 9 + fine[i] * .8 + big[i] * 10));
    const far = blur(plane(i => (c[1][i] + c[2][i]) / 2 - c[0][i]), 26), l0 = grey(c), l1 = blur(l0, 9), drip = noise(8, 36, 3, 6), spot = noise(9, 26, 20, 5),
      t = plane(i => clamp(sm(-.07, .08, far[i]) * .9 + (big[i] - .5) * .5 - sm(.64, .84, run[i]) * .46 + (fine[i] - .5) * .3 + (spot[i] - .5) * .5 + .32));
    return [colour(i => { const l = mix(l1[i], l0[i], .4) + (drip[i] - .5) * .30 + (spot[i] - .5) * .16 + (fine[i] - .5) * .08, k = blend([.25, .41, .355], [.60, .73, .65], clamp((l - .28) * 1.55)),
      g = [0, 1, 2].map(j => mix(k[j], c[j][i] * [.80, .84, .80][j], .08)), a = [.33, .225, .155].map(v => v * (.45 + .72 * l) * mix(.8, 1.15, fine[i])); return blend(a, g, t[i]); }), b,
      plane(i => mix(.40 + .15 * fine[i], .80, t[i]))]; },
  // the side of an upturned boat: 1.6 m, eight boards. Tar, grey where the wind has rubbed it off
  async tarred() { const p = ph('dark_planks'), c = await p.c, n = await p.n, h = await p.h, r = await p.r, w = noise(3, 5, 26, 6), f = noise(4, 14, 200, 4), lo = blur(plane(i => luma(c, i)), 40);
    return [colour(i => { const l = luma(c, i), q = l / (lo[i] + .02), wear = clamp(sm(.70, .97, h[i]) * sm(.35, .75, w[i]) + sm(.74, .86, w[i]) * .5) * sm(.3, .6, f[i]),
      a = Math.pow(q, 1.5) * mix(.75, 1.2, f[i]), k = [.150 * a, .118 * a, .098 * a]; return blend(k, [.42 * q, .39 * q, .345 * q], wear * .8); }), n,
      plane(i => clamp(mix(.50, .86, sm(.5, .9, w[i])) + r[i] * .15))]; },
  // weathered oak: 0.8 m, grain up and down, no joints
  async oldoak() { const p = ph('rough_wood'), c = await p.c, n = await p.n, r = await p.r, big = noise(3, 9, 3, 4), lo = blur(grey(c), 90, 240), m = mean(lo);
    return [colour(i => { const l = luma(c, i), k = 1.10 * mix(.95, 1.05, big[i]) * Math.pow(m / lo[i], .85), s = mix(.7, 1.15, big[i]);
    return [(l + (c[0][i] - l) * s) * k, (l + (c[1][i] - l) * s) * k, (l + (c[2][i] - l) * s) * k]; }), n, plane(i => .30 + r[i] * .85)]; },
  // a clipped hedge: 1.5 m, about eleven thousand beech leaves laid one over the other, deep ones first
  async hedge() { const p = acg('LeafSet024', '1K'), T = 512,
    at = async (k, f) => (await sharp(await p.file(k)).resize(T, T).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })), C = await at('c'), A = await at('o'),
    B = await at('n'), R = rng(77), z = plane(() => 0), cr = plane(() => .035), cg = plane(() => .04), cb = plane(() => .02), nx = plane(), ny = plane(), ro = plane(() => .9), big = noise(4, 5, 5, 4),
    M = 11000;
    for (let q = 0; q < M; q++) { const deep = q / M, X = R() * S, Y = R() * S, top = big[(Y & W) * S + (X & W)], a = (R() + R() - 1) * 1.5 + PI, len = 62 + R() * 26, tx = (R() - .5) * 1.5,
      ty = (R() - .35) * 1.4, ca = Math.cos(a), sa = Math.sin(a), sx = 1 / Math.hypot(1, tx), sy = 1 / Math.hypot(1, ty), l = q % 9, lu = (l % 3 + .5) / 3 * T, lv = (Math.floor(l / 3) + .5) / 3 * T,
      k = T / 3 / len, H0 = deep * 60 + top * 26, sh = (.14 + .86 * Math.pow(deep, 1.6)), hue = R(), warm = hue > .985 ? 1 : 0, lift = .8 + R() * .4, m = Math.ceil(len * .6);
      for (let v = -m; v <= m; v++) for (let u = -m; u <= m; u++) { const e = (u * ca + v * sa) / sx, f = (-u * sa + v * ca) / sy, iu = Math.floor(lu + e * k), iv = Math.floor(lv + f * k);
        if (Math.abs(e * k) > T / 6 - 1 || Math.abs(f * k) > T / 6 - 1) continue; const o = (iv * T + iu) * 3; if (A.data[o] < 128) continue;
        const hh = H0 + (e * tx + f * ty) * .55, i = (Math.floor(Y + v) & W) * S + (Math.floor(X + u) & W); if (hh < z[i]) continue; z[i] = hh;
        const s = sh * lift, r0 = C.data[o] / 255, g0 = C.data[o + 1] / 255, b0 = C.data[o + 2] / 255; cr[i] = r0 * (.50 + .20 * hue + warm * .35) * s; cg[i] = g0 * (.55 + .12 * hue - warm * .12) * s;
          cb[i] = b0 * .62 * s; const px = B.data[o] / 127.5 - 1, py = B.data[o + 1] / 127.5 - 1; nx[i] = (px * ca + py * sa) * .8 - (tx * ca - ty * sa) * .55;
          ny[i] = (-px * sa + py * ca) * .8 + (tx * sa + ty * ca) * .55; ro[i] = .50 + .2 * R() * .5 + (1 - deep) * .3; } }
    const s1 = blur(z, 7), s2 = blur(z, 26), ao = plane(i => clamp(1 - Math.max(0, s1[i] - z[i]) * .045) * clamp(1 - Math.max(0, s2[i] - z[i]) * .022));
      return [colour(i => [cr[i] * ao[i], cg[i] * ao[i], cb[i] * ao[i]]), [nx, ny], ro]; },
  // ---- Hanlu Bay
  // shards of glazed tiles in pale grout: 1 m, shards of 4 to 12 cm. Each lies a little askew, so each catches the light at another moment
  async mosaic() { const G = 9, wx = noise(1, 60, 60, 2), k = cells(11, G, .95), R = rng(5), first = Array.from({ length: G * G }, () => R() * PI),
    cut = first.map((_, q) => Array.from({ length: R() < .35 ? 1 : 2 }, (_, j) => { const a = first[q] + j * (1.1 + .9 * R()); return [Math.cos(a), Math.sin(a), (R() - .5) * 46]; })), g = plane(),
    d = plane(), tx = plane(), ty = plane(), lot = new Map();
    for (let i = 0; i < N; i++) { let m = k.d[i], q = k.id[i] * 4;
      for (const [j, [a, b, o]] of cut[k.id[i]].entries()) { const t = k.ox[i] * a + k.oy[i] * b - o; m = Math.min(m, Math.abs(t)); if (t > 0) q += 1 << j; } let v = lot.get(q);
      if (!v) lot.set(q, v = [.50 + .42 * R(), (R() - .5) * .16, (R() - .5) * .16, R()]); g[i] = v[0]; tx[i] = v[1]; ty[i] = v[2]; d[i] = m + (wx[i] - .5) * 3; }
    const top = plane(i => sm(3.2, 8, d[i])), clay = noise(7, 220, 220, 4), wave = noise(8, 34, 34, 3), dust = noise(9, 12, 12, 6),
      b = bumps(plane(i => top[i] * 3.4 + (1 - top[i]) * clay[i] * 2 + wave[i] * 2.2));
    return [colour(i => { const q = g[i] * mix(.94, 1.04, wave[i]) * mix(.80, 1, sm(4, 22, d[i])), e = sm(.66, .9, dust[i]) * .25, c = clay[i] * .3 + .74;
      return blend([.77 * c, .72 * c, .585 * c], [q * (1 - e) + .5 * e, q * (1 - e) + .5 * e, q * (1 - e) + .49 * e], top[i]); }),
      [plane(i => b[0][i] + tx[i] * top[i]), plane(i => b[1][i] + ty[i] * top[i])], plane(i => mix(.93, .10 + .34 * sm(.55, .9, dust[i]) + .06 * wave[i], top[i]))]; },
  // old lacquer over wood: 1.2 m, grain up and down. Hair cracks along it, brown wood where hands have rubbed it through
  async lacquer() { const p = ph('walnut_veneer'), c = await p.c, l0 = grey(c), m = mean(l0), cr = noise(3, 420, 7, 3), where = noise(4, 5, 4, 4), rub = noise(6, 12, 5, 6),
    brush = noise(5, 300, 5, 3), cloud = noise(8, 6, 6, 4);
    const crack = plane(i => sm(.80, .90, cr[i]) * sm(.52, .72, where[i])), bare = plane(i => sm(.71, .82, rub[i] + (brush[i] - .5) * .16) * .95),
      b = bumps(plane(i => -crack[i] * 1.7 - bare[i] * 1.6 + brush[i] * .5 + cloud[i] * 8 + (l0[i] - m) * 2));
    return [colour(i => { const g = l0[i] / m, q = .60 * mix(1, g, .45) * mix(.88, 1.08, cloud[i]) * (1 - .34 * crack[i]), w = .62 * Math.pow(g, 1.5);
      return blend([q, q, q], [.60 * w, .40 * w, .235 * w], bare[i] * .92); }), b, plane(i => mix(.17 + .14 * cloud[i] + .3 * crack[i], .66, bare[i]))]; },
  // poles side by side, as photographed: about 7 cm each on 3.2 m
  async bamboo() { const p = ph('bamboo_wall'), c = await p.c, n = await p.n, r = await p.r, big = noise(3, 14, 3, 4);
    return [colour(i => { const l = luma(c, i), k = 1.22 * mix(.88, 1.1, big[i]), g = sm(.5, .8, big[i]) * .10;
    return [(c[0][i] * 1.04 - g * l) * k, c[1][i] * 1.04 * k, (c[2][i] * .88 - g * l * .6) * k]; }), n, plane(i => r[i] * .62)]; },
  // celadon: 0.8 m. Thick glaze with a net of fine cracks, deep in some places, with pinholes
  async crackle() { const wx = plane(), wy = plane(), a = noise(1, 26, 26, 2), b0 = noise(2, 26, 26, 2);
    for (let i = 0; i < N; i++) { wx[i] = (a[i] - .5) * 30; wy[i] = (b0[i] - .5) * 30; } const k = cells(4, 15, .95, wx, wy), f = cells(6, 44, .95, wx, wy), cloud = noise(8, 4, 4, 5),
    some = noise(9, 7, 7, 4), pin = cells(12, 26, 1), wave = noise(10, 9, 9, 3), b = bumps(plane(i => wave[i] * 5 - (pin.r[i] < 3.5 ? 2 : 0)));
    return [colour(i => { const q = .64 + .08 * cloud[i], line = Math.max(1 - sm(.4, 2.2, k.d[i]), (1 - sm(.2, 1.4, f.d[i])) * sm(.25, .60, some[i]) * .45), hole = 1 - sm(1.5, 4.5, pin.r[i]),
      v = q * (1 - .68 * line) * (1 - .55 * hole * (pin.id[i] % 3 ? 0 : 1)) * mix(.99, 1.01, some[i]); return [v, v, v]; }), b, plane(i => .055 + .06 * cloud[i])]; },
  // old steps and blocks of granite: 2 m, moss and damp in the joints
  async mossStone() { const p = acg('Rock064'), c = await p.c, n = await p.n, h = await p.h, r = await p.r, lo = blur(h, 40), big = noise(3, 5, 5, 4);
    return [colour(i => { const l = luma(c, i), green = sm(.03, .22, c[1][i] - c[2][i] - .02), k = mix(.92, 1.15, big[i]), a = [l * 1.12 * k, l * 1.10 * k, l * 1.03 * k];
    return blend(a, [l * .66 + .02, l * .74 + .02, l * .30], green * .82).map(v => v * mix(1, .55, sm(.02, .22, lo[i] - h[i]))); }), n, plane(i => clamp(r[i] * 1.25 + .12))]; },
  // split bamboo woven two over, two under, turning every ten bands: 1.2 m, bands of 1.5 cm
  async mat() { const B = 80, w = S / B, p = ph('bamboo_veneer'), c = await p.c, R = rng(9),
    sh = Array.from({ length: B * 2 }, () => [Math.floor(R() * S), .80 + .28 * R(), Math.floor(R() * S), R() < .10 ? .84 : 1]), z = plane(), dirt = noise(4, 8, 8, 6), fib = noise(6, 1000, 24, 2),
    fib2 = noise(7, 24, 1000, 2), who = new Int32Array(N), along = plane();
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const a = Math.floor(x / w), b = Math.floor(y / w), u = x / w - a - .5, v = y / w - b - .5, turn = Math.floor(b / 10) % 2,
      q = (((turn ? a + b : a - b + B) % 4) + 4) % 4, up = q < 2, s = up ? u : v, t = up ? v + (q - (turn ? (q ? 0 : 1) : (q ? 0 : 1)) * 0) : u; const edge = 1 - sm(.42, .5, Math.abs(s));
      z[i] = edge * (1 - s * s * 1.1) * 3.4 + (up ? fib[i] : fib2[i]) * .6 - (1 - edge) * 4 - (Math.abs(up ? v : u) > .40 ? sm(.40, .5, Math.abs(up ? v : u)) * .9 : 0); who[i] = up ? a : B + b;
      along[i] = up ? 1 : 0; }
    const low = blur(z, 3), at = (k, i) => { const x = i & W, y = i >> 11, q = sh[who[i]];
      return along[i] ? c[k][((y + q[0]) & W) * S + ((x + q[2]) & W)] : c[k][((x + q[0]) & W) * S + ((y + q[2]) & W)]; };
      return [colour(i => { const q = sh[who[i]], g = q[1] * q[3] * 1.12 * mix(.93, 1.04, dirt[i]) * clamp(1 - (low[i] - z[i]) * .17, .25, 1.08);
      return [at(0, i) * g, at(1, i) * g * mix(.92, 1, q[3]), at(2, i) * g * mix(.70, .92, q[3])]; }), bumps(z, .9), plane(i => .50 + .25 * dirt[i])]; },

  // ---- New Meridian
  // boards of a pier: 1.25 m, seven of 18 cm, silver from sun and salt, rust round the nails
  async oldplanks() { const p = ph('old_planks_02'), c = await p.c, n = await p.n, r = await p.r, big = noise(3, 14, 3, 5);
    return [colour(i => { const l = luma(c, i), ru = sm(.10, .24, c[0][i] - c[2][i]), s = mix(.35, .95, big[i]), k = 1.32 * mix(.9, 1.12, big[i]),
    a = [(l + (c[0][i] - l) * s) * k, (l * 1.0 + (c[1][i] - l) * s) * k, (l * 1.02 + (c[2][i] - l) * s) * k]; return blend(a, [c[0][i] * 1.25, c[1][i] * 1.05, c[2][i] * .8], ru * .7); }),
    add([n, 1.25]), plane(i => clamp(.45 + r[i] * .5))]; },
  // beach: 2 m. Ripples, broken shells here and there, a few black shreds of weed
  async seasand() { const a = acg('Ground052'), q = acg('Ground056'), c = await a.c, n = await a.n, d = await q.c, m = await q.n, r = await a.r, big = noise(3, 3, 3, 4), wx = noise(4, 5, 5, 4),
    patch = noise(6, 4, 4, 3), M = [0, 1, 2].map(k => mean(d[k])), lay = plane((i, x, y) => Math.sin((y / S * 22 + (wx[i] - .5) * 2.6 + Math.sin(x / S * 2 * PI) * .3) * 2 * PI)),
    rip = plane(i => Math.pow(lay[i] * .5 + .5, 1.6) * 9 * sm(.25, .6, big[i])), b = bumps(rip),
    shell = plane(i => sm(.05, .13, Math.abs(luma(d, i) - (M[0] * .3 + M[1] * .59 + M[2] * .11))) * sm(.58, .70, patch[i]));
    return [colour(i => { const l = luma(c, i) * 1.22 * mix(.94, 1.06, big[i]) * (1 + (rip[i] - 4) * .008), s = [l * 1.04, l * .985, l * .885];
      return blend(s, [d[0][i] * 1.22, d[1][i] * 1.18, d[2][i] * 1.15], shell[i]); }), [0, 1].map(k => plane(i => mix(n[k][i] * .42 + b[k][i] * .9, m[k][i], shell[i]))),
      plane(i => mix(.94, .55, shell[i]) - (1 - r[i]) * .1)]; },
  // rock at the shore: 4.6 m, as photographed. The open country of the lands has the same scan at half the size (crack)
  async seacliff() { const p = ph('marble_cliff_06'); return [await p.c, await p.n, await p.r]; },
  // the side of an old freighter: 3.2 m. Plates with welds and rivets, blisters, rust running down; the paint is grey, to be coloured
  async shipsteel() { const p = ph('blue_metal_plate'), c = await p.c, n = await p.n, h = await p.h, r = await p.r, l0 = grey(c), m = mean(l0), seam = bumps(h, 40), f = noise(3, 40, 40, 5),
    big = noise(4, 5, 5, 5), fine = noise(5, 200, 200, 4), blis = cells(9, 60, 1), wl = y => { const d = Math.min(Math.abs(y - 511), Math.abs(y - 1535)); return d; }, src = plane(), run = plane();
    const weld = plane((i, x, y) => Math.exp(-((wl(y + (f[i] - .5) * 5) / 6) ** 2)) * (.6 + .4 * Math.sin(x * .55 + f[i] * 5)));
    for (let i = 0; i < N; i++) { const e = Math.min(1, Math.abs(seam[0][i]) * .5), w = weld[i];
      src[i] = sm(.56, .80, f[i] * .62 + big[i] * .30 + Math.max(e, w) * .26) * (Math.max(e, w) > .18 ? 1 : 0) + sm(.77, .87, f[i] * .55 + big[i] * .45); }
    const col = new Float32Array(S), slow = noise(12, 260, 4, 3);
      for (let t = 0; t < 2; t++) for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { col[x] = Math.max(col[x] * (.9945 + .004 * slow[i]), Math.min(1, src[i]) * slow[i]);
      run[i] = col[x]; } const soft = blur(run, 2, 6), bl = plane(i => blis.id[i] % 5 ? 0 : sm(16, 4, blis.r[i]) * sm(.45, .6, big[i])),
      b = bumps(plane(i => weld[i] * 7 + bl[i] * 5 + Math.min(1, src[i]) * fine[i] * 5 + big[i] * 22));
    return [colour(i => { const g = l0[i] / m, q = .60 * mix(1, g, .62) * mix(.92, 1.06, fine[i]) * (1 - .10 * weld[i]), rs = clamp(Math.min(1, src[i]) + soft[i] * .62 * mix(.7, 1.1, fine[i]));
      return blend([q, q, q], rusty(clamp(fine[i] * .75 + (1 - src[i]) * .3)), clamp(rs)); }), add([n, 1], [b, 1]),
      plane(i => mix(.36 + .25 * r[i] + .1 * fine[i], .88, clamp(src[i] + soft[i] * .6)))]; },
  // sailcloth: 1.2 m, a sewn seam every 60 cm, a little dirt
  // glazed tiles of a station: 0.9 m, 15 by 7.5 cm, fine cracks in the glaze, two chipped corners, dirt in the joints
  async whitetile() { const X = 6, Y = 12, w = S / X, v = S / Y, R = rng(31), tl = Array.from({ length: X * Y }, () => [.93 + .07 * R(), (R() - .5) * .035, (R() - .5) * .035, R()]), d = plane(),
    id = new Int32Array(N), wx = plane(), wy = plane(), a = noise(1, 40, 40, 3), e = noise(2, 40, 40, 3), wave = noise(3, 16, 16, 3), dirt = noise(4, 6, 6, 6), run = noise(5, 70, 4, 5),
    clay = noise(6, 260, 260, 3); for (let i = 0; i < N; i++) { wx[i] = (a[i] - .5) * 46; wy[i] = (e[i] - .5) * 46; } const cr = cells(8, 52, .95, wx, wy), chip = plane();
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const b = Math.floor(y / v), q = x + (b % 2 ? w / 2 : 0), c = Math.floor(q / w) % X, u = q % w, t = y % v; id[i] = b * X + c;
      d[i] = Math.min(u, w - u, t, v - t); const k = tl[id[i]][3];
      if (k < .07) { const r = Math.hypot(k < .035 ? u : w - u, k < .02 || k > .05 ? t : v - t) + (a[i] - .5) * 26 + (clay[i] - .5) * 8; chip[i] = sm(46, 42, r); } }
    const top = plane(i => sm(3.5, 11, d[i])), b = bumps(plane(i => top[i] * 4.5 * (1 - chip[i] * .8) + wave[i] * 2.4 + (1 - top[i]) * clay[i] * 2.2 + chip[i] * clay[i] * 3));
    return [colour(i => { const t = tl[id[i]], hair = t[3] > .45 ? (1 - sm(.2, 1.3, cr.d[i])) * .22 : 0,
      q = t[0] * .90 * (1 - hair) * mix(.97, 1.01, wave[i]) * (1 - .03 * sm(.6, .9, dirt[i]) - .07 * sm(26, 8, d[i]) * sm(.35, .75, dirt[i])),
      j = (.36 + .16 * clay[i]) * (1 - .35 * sm(.45, .8, dirt[i])), g = blend([q, q * .995, q * .975], [.70, .60, .47], chip[i]), s = sm(.66, .88, run[i]) * .10 * sm(.35, .6, dirt[i]);
      return blend(blend([j, j * .97, j * .92], g, top[i]), [.42, .33, .22], s); }), [plane(i => b[0][i] + tl[id[i]][1] * top[i]), plane(i => b[1][i] + tl[id[i]][2] * top[i])],
      plane(i => mix(.92, mix(.09 + .10 * sm(.5, .9, dirt[i]), .85, chip[i]), top[i]))]; },

  // ---- Ravipura
  // sandstone dressed by hand: 2 m. No joints; faint bedding along the picture, strokes of the chisel in rows, pits, dark weather stains
  async cutstone() { const { s: tool, g, big } = await dressed(), p = ph('worn_rock_natural_01'), n = await p.n, bed = grey(await acg('Travertine009').c), mb = mean(bed), stain = noise(5, 26, 4, 6),
    b = bumps(plane(i => tool[i] + (bed[i] - mb) * 10 + big[i] * 14));
    return [colour(i => { const q = .62 * mix(1, g[i], .75) * (1 + (bed[i] - mb) * .85) * mix(.90, 1.06, big[i]) * (1 - .13 * sm(.60, .95, stain[i])) * (1 + tool[i] * .018); return [q, q, q]; }),
      add([n, .7], [b, 1]), plane(i => .82 + .1 * (1 - big[i]))]; },
  // mud and straw smoothed by hand: 2 m, a few places mended with lighter mud
  async mudwall() { const p = ph('clay_floor_001'), c = await p.c, n = await p.n, h = await p.h, l0 = grey(c), m = mean(l0), lo = blur(l0, 5), fix = noise(4, 5, 5, 6), big = noise(5, 4, 4, 4),
    wx = plane(), wy = plane(), a = noise(1, 18, 18, 3), e = noise(2, 18, 18, 3);
    for (let i = 0; i < N; i++) { wx[i] = (a[i] - .5) * 60; wy[i] = (e[i] - .5) * 60; } const cr = cells(8, 12, .95, wx, wy),
    crack = plane(i => (1 - sm(.3, 2, cr.d[i])) * sm(.52, .68, a[i] * .5 + big[i] * .5)), patch = plane(i => sm(.70, .73, fix[i])),
    b = bumps(plane(i => (lo[i] - m) * 60 + (l0[i] - lo[i]) * 16 + patch[i] * 2 - crack[i] * 2.5 + big[i] * 30));
    return [colour(i => { const g = l0[i] / m, q = .58 * Math.pow(g, 1.25) * mix(.90, 1.08, big[i]) * (1 + .13 * patch[i]) * (1 - .45 * crack[i]); return [q, q, q]; }), add([n, 2.5], [b, 1]),
      plane(i => .90 - .05 * patch[i])]; },
  // walls painted and painted again: 2.5 m. The last coat is grey, to be coloured; under it bare lime, under that brick
  async limewash() { const p = ph('red_plaster_weathered'), l0 = grey(await p.c), m = mean(l0), n = await ph('painted_plaster_wall').n, br = ph('red_brick_03'), bc = await br.c, bn = await br.n,
    a = noise(3, 5, 5, 8, .56), run = noise(4, 80, 4, 5), big = noise(5, 4, 4, 4), fine = noise(6, 120, 120, 4), T = i => (((i >> 11) * 5 >> 1) & W) * S + ((i & W) * 5 >> 1 & W);
    const top = plane(i => 1 - sm(.735, .755, a[i] + (fine[i] - .5) * .05)), lime = plane(i => 1 - sm(.845, .870, a[i] + (fine[i] - .5) * .06)), edge = blur(top, 5),
      b = bumps(plane(i => top[i] * 3 + lime[i] * 9 + fine[i] * 1.5 + big[i] * 26));
    return [colour(i => { const g = l0[i] / m, q = .64 * mix(1, g, 1.1) * mix(.90, 1.08, big[i]) * (1 - .20 * sm(.58, .9, run[i])) * mix(1, .84, clamp((1 - edge[i]) * 2)),
      w = mix(.80, 1, fine[i]) * mix(.86, 1, big[i]) * mix(.8, 1, sm(0, .5, lime[i])), t = T(i), bare = [bc[0][t] * .95, bc[1][t] * .92, bc[2][t] * .88];
      return blend(blend(bare, [.845 * w, .80 * w, .70 * w], lime[i]), [q, q, q], top[i]); }), [0, 1].map(k => plane(i => n[k][i] + b[k][i] + bn[k][T(i)] * (1 - lime[i]) * .8)),
      plane(i => mix(.94, .80, top[i]))]; },
  // white marble, honed: 2.5 m
  async marble() { const p = acg('Marble001'), c = await p.c, n = await p.n, r = await p.r, cloud = noise(3, 4, 4, 5), b = bumps(plane(i => cloud[i] * 10));
    return [colour(i => { const l = luma(c, i), v = clamp((.90 - l) * 1.5, 0, .5), k = 1.03 * mix(.95, 1.02, cloud[i]);
    return [(l + (c[0][i] - l) * .55 - v * .20) * k, (l + (c[1][i] - l) * .55 - v * .18) * k, (l + (c[2][i] - l) * .5 - v * .13) * k]; }), add([n, .5], [b, 1]),
    plane(i => .27 + .22 * r[i] + .06 * cloud[i])]; },
  // carved frieze: 0.8 m, two by two stars of eight points with a flower in each and a bud in the crosses between them
  async carved() { const { s: tool, g } = await dressed(), P = S / 2, a = .3536 * P, wear = noise(3, 14, 14, 5),
    h = plane((i, x, y) => { const u = (x + .5) % P - P / 2, v = (y + .5) % P - P / 2, au = Math.abs(u), av = Math.abs(v), star = Math.min(Math.max(au, av), (au + av) * .7071) - a,
    r = Math.hypot(u, v), t = Math.atan2(v, u), cu = P / 2 - au, cv = P / 2 - av, cr = Math.hypot(cu, cv), ct = Math.atan2(cv, cu);
      const strap = sm(20, 11, Math.abs(star)), line = sm(9, 4, Math.abs(star + 48)) * .55, petal = r - (.150 + .055 * Math.cos(8 * t)) * P,
        fl = sm(3, -14, petal) * (.55 + .45 * sm(.02 * P, .16 * P, r)) * (1 - .35 * sm(6, 1, Math.abs(((t / PI * 4 + 8.5) % 1) - .5) * r * .4)), eye = sm(.045 * P, .032 * P, r) * .9,
        bud = sm(3, -12, cr - (.085 + .040 * Math.cos(4 * ct)) * P) * .8, be = sm(.022 * P, .013 * P, cr) * .3; return Math.max(strap, line, fl, eye, bud + be); });
    const w1 = blur(h, 2), w2 = blur(h, 7), hh = plane(i => mix(w1[i], w2[i], sm(.35, .8, wear[i]))), sh = blur(hh, 16), b = bumps(plane(i => hh[i] * 26 + tool[i] * .8 + wear[i] * 5));
    return [colour(i => { const deep = clamp((sh[i] - hh[i]) * 1.6), q = .63 * mix(1, g[i], .7) * (1 - .58 * deep) * mix(.92, 1.06, wear[i]) * (1 + .10 * sm(.6, 1, hh[i])) + .035 * (1 - hh[i]);
      return [q, q, q]; }), b, plane(i => .80 + .12 * (1 - hh[i]))]; },
  // a dry salt lake: 4 m. White rims round the cells, beige dust in them
  async saltcrust() { const p = ph('mud_cracked_dry_03'), n = await p.n, wx = plane(), wy = plane(), a = noise(1, 10, 10, 4), e = noise(2, 10, 10, 4), puff = noise(3, 70, 70, 4),
    big = noise(4, 5, 5, 4), fine = noise(5, 400, 400, 2), dust = noise(6, 14, 14, 6);
    for (let i = 0; i < N; i++) { wx[i] = (a[i] - .5) * 150; wy[i] = (e[i] - .5) * 150; } const k = cells(8, 5, .85, wx, wy), f = cells(9, 15, .9, wx, wy),
    rim = plane(i => Math.exp(-((k.d[i] / (13 + 26 * a[i])) ** 2))), small = plane(i => Math.exp(-((f.d[i] / 6) ** 2)) * sm(.4, .65, big[i]) * .45),
    h = plane(i => rim[i] * (15 + 16 * puff[i]) + small[i] * 8 + puff[i] * 6 * (rim[i] + .25) + fine[i] * 1.6), b = bumps(h);
    return [colour(i => { const w = clamp(Math.max(rim[i] * 1.25, small[i]) + sm(.42, .62, dust[i]) * .75), q = mix(.80, 1, puff[i]) * mix(.96, 1.02, fine[i]);
      return blend([.80 * q, .725 * q, .61 * q], [.965 * q, .955 * q, .935 * q], w); }), add([n, .22], [b, .5]), plane(i => mix(.92, .62 + .3 * fine[i], rim[i]))]; },

  // ---- Valdorne
  // boards of a hut: 1.55 m, nine of 17 cm, silver grey and a little warm
  async larch() { const p = ph('brown_planks_03'), c = await p.c, n = await p.n, r = await p.r, big = noise(3, 18, 3, 5);
    return [colour(i => { const l = luma(c, i), k = 1.12 * mix(.88, 1.1, big[i]), t = mix(.6, 1.4, big[i]);
    return [(l + (c[0][i] - l) * 1.1 + .030 * t * l * 2) * k, (l + (c[1][i] - l) * 1.1 + .004 * t * l * 2) * k, (l + (c[2][i] - l) * 1.1 - .030 * t * l * 2) * k]; }), add([n, 1.2]),
    plane(i => .34 + r[i] * .8)]; },
  // packed snow: 2.5 m, a crust with ripples of the wind, blue in the hollows, single grains that glitter
  async firn() { const p = acg('Snow006'), n = await p.n, h = await p.h, q = acg('Snow014'), m = await q.n, wx = noise(4, 4, 4, 4), big = noise(3, 3, 3, 4),
    lay = plane((i, x, y) => Math.sin((y / S * 12 + x / S * 3 + (wx[i] - .5) * 3) * 2 * PI) * .5 + .5), rip = plane(i => Math.pow(lay[i], 1.5) * 10 * sm(.35, .7, big[i])), b = bumps(rip),
    grain = noise(8, 512, 512, 2), R = rng(5), g = plane(() => R()), lo = blur(h, 24);
    return [colour(i => { const d = clamp(.5 + (h[i] - lo[i]) * 2.2 + (rip[i] - 4) * .05), k = mix(.955, 1, grain[i]); return blend([.80 * k, .87 * k, .955 * k], [.965 * k, .975 * k, .985 * k], d);
      }), [0, 1].map(k => plane(i => n[k][i] * .9 + m[k][i] * .5 + b[k][i] * .8)), plane(i => g[i] > .9975 ? .10 : .66 - .16 * grain[i])]; },
  // ice of a glacier seen from inside: 2 m. Hollows of a hand's width with sharp ridges, white cracks, rows of bubbles
  async ice() { const wx = plane(), wy = plane(), a = noise(1, 9, 9, 3), e = noise(2, 9, 9, 3);
    for (let i = 0; i < N; i++) { wx[i] = (a[i] - .5) * 120; wy[i] = (e[i] - .5) * 120; } const k = cells(3, 10, .8, wx, wy, 8), deep = noise(6, 4, 4, 5), net = grey(await acg('Ice004').c),
    n2 = blur(net, 10), hol = plane(i => Math.min(1, k.r[i] * k.r[i] / 26000)), ridge = plane(i => Math.exp(-k.d[i] / 14)), soft = blur(hol, 5), b = bumps(plane(i => soft[i] * 54 + a[i] * 20)),
    bub = plane(), R = rng(19), fine = noise(7, 90, 90, 4);
    const c0 = cells(12, 4, .9, plane(i => (a[i] - .5) * 260), plane(i => (e[i] - .5) * 260)), c1 = cells(13, 9, .9, plane(i => (e[i] - .5) * 200), plane(i => (a[i] - .5) * 200)),
      crack = plane(i => Math.max(Math.exp(-c0.d[i] / (1.6 + 7 * sm(.45, .8, fine[i]))) * sm(.36, .60, a[i]), Math.exp(-c1.d[i] / 1.6) * sm(.56, .74, deep[i]) * .5));
    for (let l = 0; l < 46; l++) { const x = R() * S, y = R() * S, t = -PI / 2 + (R() - .5) * .7, m = 14 + R() * 40, gap = 7 + R() * 14;
      for (let q = 0; q < m; q++) { const cx = x + Math.cos(t) * q * gap + (R() - .5) * 8, cy = y + Math.sin(t) * q * gap + (R() - .5) * 5, r = 1.2 + R() * R() * 5;
      for (let v = -7; v <= 7; v++) for (let u = -7; u <= 7; u++) { const d = Math.hypot(u, v * .8), i = (Math.floor(cy + v) & W) * S + (Math.floor(cx + u) & W);
      bub[i] = Math.max(bub[i], sm(r + .8, r - .8, d) * (.45 + .55 * sm(r * .3, r, d))); } } }
    return [colour(i => { const w = clamp((deep[i] - .5) * 1.5 + .42 + ridge[i] * .10 + soft[i] * .12 + sm(.05, .30, net[i] - n2[i]) * .12), q = blend([.235, .475, .580], [.600, .790, .850], w);
      return blend(blend(q, [.86, .92, .945], crack[i] * .62), [.88, .94, .96], bub[i] * .55).map(v => v * mix(.94, 1.04, fine[i])); }), b, plane(i => .07 + .07 * fine[i] + .4 * crack[i])]; },
  // rough granite of the summits: 3 m, broken faces, some lichen in yellow green and black
  async alpstone() { const p = ph('mossy_rock'), c = await p.c, n = await p.n, r = await p.r, gr = acg('Rock045'), g0 = grey(await gr.c), gm = mean(g0), m = await gr.n, some = noise(3, 5, 5, 5);
    return [colour(i => { const l = luma(c, i), li = sm(.05, .20, Math.max(c[0][i], c[1][i]) - c[2][i]), keep = li * sm(.50, .80, some[i]), e = luma(c, i), g = g0[i] / gm,
    st = [.47 * mix(1, g, .9), .465 * mix(1, g, .9), .45 * mix(1, g, .9)].map(v => v * mix(1, clamp(l * 2.6, .35, 1.4), .62));
    return blend(st, [mix(c[0][i], e, .35) * 1.1, mix(c[1][i], e, .35) * 1.08, mix(c[2][i], e, .35)], keep * .75); }), add([n, 1], [m, .35]), plane(i => clamp(.45 + r[i] * .5))]; },
  // painted lime plaster, very old: 2.5 m. The paint is grey, to be coloured; hair cracks, strokes of the brush, worn places with the older coat
  async fresco() { const p = ph('painted_plaster_wall'), l0 = grey(await p.c), m = mean(l0), n = await p.n, wx = plane(), wy = plane(), a = noise(1, 14, 14, 4), e = noise(2, 14, 14, 4),
    old = noise(3, 6, 6, 8, .56), s1 = noise(4, 6, 110, 4), s2 = noise(5, 110, 6, 4), pick = noise(6, 7, 7, 3), fine = noise(7, 140, 140, 4), big = noise(8, 4, 4, 4);
    for (let i = 0; i < N; i++) { wx[i] = (a[i] - .5) * 90; wy[i] = (e[i] - .5) * 90; }
    const c1 = cells(8, 7, .95, wx, wy), c2 = cells(9, 19, .95, wx, wy),
      crack = plane(i => Math.max((1 - sm(.3, 1.8, c1.d[i])) * sm(.42, .56, pick[i]), (1 - sm(.2, 1.3, c2.d[i])) * sm(.60, .74, pick[i]) * .7)),
      brush = plane(i => mix(s1[i], s2[i], sm(.44, .56, pick[i]))), bare = plane(i => sm(.755, .785, old[i] + (fine[i] - .5) * .06)),
      b = bumps(plane(i => -bare[i] * 3 - crack[i] * 2 + brush[i] * 1.6 + fine[i] * 1.2 + big[i] * 30));
    return [colour(i => { const g = l0[i] / m, q = .68 * mix(1, g, 1.1) * mix(.93, 1.05, brush[i]) * mix(.90, 1.05, big[i]) * (1 - .5 * crack[i]), w = mix(.92, 1.04, fine[i]) * mix(.94, 1.03, s1[i]);
      return blend([q, q, q], [.800 * w, .752 * w, .662 * w], bare[i]); }), add([n, 1.2], [b, 1]), plane(i => mix(.84, .95, bare[i]))]; },
};

fs.mkdirSync(OUT, { recursive: true }); const only = process.argv.slice(2);
for (const [name, f] of Object.entries(MAKE)) if (!only.length || only.includes(name)) { const t = Date.now(), [c, n, r, ...q] = await f(); await save(name, c, n, r, ...q);
  if (process.env.TIME) console.log(' ', Date.now() - t, 'ms'); }
