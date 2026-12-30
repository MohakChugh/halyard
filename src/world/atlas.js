// The one map all five cities lie on: where the square of each land is, and what lies beyond each border.
// World measure: metres, x runs east and z south, like in the lands. The world is round: what leaves it on one side comes back on the other.
export const SIDE = 14000, W = 48000, H = 32000, GAP = 2000; // GAP: how far the squares lie apart. That stretch is crossed in cloud, fog or a tunnel
// at: the north-west corner of the square in the world; from: the same corner in the land's own measure
export const PLACE = {
  carillon: { at: [8000, 0], from: [-6400, -10100] }, valdorne: { at: [24000, 0], from: [-6800, -9600] },
  meridian: { at: [0, 16000], from: [-6500, -7000] }, hanlu: { at: [16000, 16000], from: [-7000, -7300] }, ravipura: { at: [32000, 16000], from: [-7000, -9300] },
};
const mod = (v, m) => ((v % m) + m) % m, near = (v, a, m) => mod(v - a + m / 2, m) - m / 2; // from a to v, the short way round
export const toWorld = (id, x, z) => { const { at, from } = PLACE[id]; return [mod(x - from[0] + at[0], W), mod(z - from[1] + at[1], H)]; };
export const toLand = (id, wx, wz) => { const { at, from } = PLACE[id]; return [near(wx, at[0] + SIDE / 2, W) + SIDE / 2 + from[0], near(wz, at[1] + SIDE / 2, H) + SIDE / 2 + from[1]]; };
const out = (id, wx, wz) => { const { at } = PLACE[id], dx = Math.abs(near(wx, at[0] + SIDE / 2, W)) - SIDE / 2, dz = Math.abs(near(wz, at[1] + SIDE / 2, H)) - SIDE / 2; return Math.hypot(Math.max(0, dx), Math.max(0, dz)); };
export const landAt = (wx, wz) => Object.keys(PLACE).find(id => out(id, wx, wz) === 0) ?? null;
// How far anybody gets in each land, in its own measure: west, north, east, south. Behind that line the way into the next one begins
export const EDGE = Object.fromEntries(Object.entries(PLACE).map(([id, { from: [x, z] }]) => [id, [x + 250, z + 250, x + SIDE - 250, z + SIDE - 250]]));
// Where boats come in from the sea: stretches inside the border with deep water, wide enough and with more of it ahead (measured in the heights of the lands)
export const SEA = {
  meridian: [[-6000, 6600, 7000, 6600], [-6000, -6600, 7000, -6600], [-6100, -6500, -6100, 6500], [7100, -6500, 7100, 6500]], ravipura: [[-6600, -2720, -6600, -2500], [6080, 4350, 6260, 4350]], hanlu: [[-6600, 6300, 4300, 6300], [-6650, 5050, -6650, 6350]],
  carillon: [[-900, 3500, 400, 3500], [2700, 3500, 7200, 3500], [7200, 400, 7200, 3500]], valdorne: [[5200, 4000, 6800, 4000], [6800, 2850, 6800, 4000]],
};
// metres between a place in one land and a place in another, the short way round
export const apart = (a, x, z, b, u, v) => { const [p, q] = toWorld(a, x, z), [r, s] = toWorld(b, u, v); return Math.hypot(near(r, p, W), near(s, q, H)); };
// Where somebody comes out who leaves a land at (x, z) in the direction (dx, dz): the land and the place in its own measure, `keep` metres inside its border.
// The first square that lies ahead, or else the one next to where the gap ends
export const beyond = (id, x, z, dx, dz, keep = 350) => { const l = Math.hypot(dx, dz) || 1, [wx, wz] = toWorld(id, x, z); let to = null, px = wx, pz = wz;
  for (let s = 200; s <= 20000 && !to; s += 200) { px = wx + dx / l * s; pz = wz + dz / l * s; const n = landAt(px, pz); if (n && n !== id) to = n; else if (n === id && s > 2 * keep + GAP) break; }
  if (!to) { px = wx + dx / l * GAP; pz = wz + dz / l * GAP; to = Object.keys(PLACE).filter(n => n !== id).sort((a, b) => out(a, px, pz) - out(b, px, pz))[0]; }
  const [lx, lz] = toLand(to, px, pz), [x0, z0, x1, z1] = EDGE[to], fit = (v, a, b) => Math.min(b - keep, Math.max(a + keep, v)); return { to, x: fit(lx, x0, x1), z: fit(lz, z0, z1) }; };
// The same for boats: the nearest way in from the sea. One that lies ahead is better than one behind, and one that leads on in the same direction better than one that turns the boat round
export const port = (id, x, z, dx, dz) => { const l = Math.hypot(dx, dz) || 1, [wx, wz] = toWorld(id, x, z); let b = null, bd = 1e9;
  for (const to in SEA) if (to !== id) for (const [x0, z0, x1, z1] of SEA[to]) for (let i = 0; i <= 8; i++) {
    const px = x0 + (x1 - x0) * i / 8, pz = z0 + (z1 - z0) * i / 8, [u, v] = toWorld(to, px, pz), ex = near(u, wx, W), ez = near(v, wz, H), d = Math.hypot(ex, ez), e = EDGE[to];
    const by = [px - e[0], pz - e[1], e[2] - px, e[3] - pz], s = by.indexOf(Math.min(...by)), on = [dx, dz, -dx, -dz][s] / l; // from which side it leads in, and how well that fits
    const q = d * (1.7 - .7 * (ex * dx + ez * dz) / (d * l || 1)) + 4000 * (1 - on); if (q < bd) { bd = q; b = { to, x: px, z: pz }; }
  }
  return b; };
// Roads and railways that go on into the next land, through a tunnel: both ends, [land, name of the way there, where its mouth is: x, z]. They are dug by lands/mouths.js and more/meridian_tube.js
export const LINKS = [
  [['hanlu', 'Pass Road', 6481, -666], ['ravipura', 'Field Road', -6258, -4478]],
  [['hanlu', 'Coast Road', 4576, 5752], ['carillon', 'North Road', 1578, -8101]],
  [['hanlu', 'Valley Road', -5939, -1601], ['meridian', 'The Tube', 2562, 504]],
  [['valdorne', 'River Road', -6384, 558], ['carillon', 'Cliff Road', 5595, -8066]],
  [['valdorne', 'South Road', 6706, 1374], ['ravipura', 'Tower Road', 5527, -1000]],
  [['valdorne', 'Lake Road', 5762, -815], ['ravipura', 'Hill Road', 4837, -1897]],
  [['hanlu', 'Coast Line', 4591, 5372], ['ravipura', 'Desert Mail', -6018, -5114]],
];
// where a way of a land leads to: the land, the way there, and how many metres lie between the two mouths
export const link = (id, way) => { for (const l of LINKS) for (const k of [0, 1]) { const [a, w, x, z] = l[k], [b, on, u, v] = l[1 - k]; if (a === id && w === way) return { to: b, on, far: apart(a, x, z, b, u, v), at: [u, v] }; } return null; };
// New Meridian has no roads into the country (lands/ways.js); its only one goes under the sea, through a tunnel that has everything the mouths in there have: the middle of the road where it begins (x, y, z), out of it (t), across it (n, d), half the road (h), how far in it goes (deep), and where it leads
export const TUBE = { way: 'The Tube', x: 2562, y: .012, z: 504, tx: -1, tz: 0, nx: 0, nz: -1, d: 1, s: 0, h: 4.5, deep: 148, ...link('meridian', 'The Tube') };
