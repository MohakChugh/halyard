// The one map all five cities lie on: where the square of each land is, and what lies beyond each border.
// World measure: metres, x runs east and z south, like in the lands. The world is round: what leaves it on one side comes back on the other.
export const SIDE = 14000, W = 48000, H = 32000, GAP = 2000; // GAP: how far the squares lie apart. That stretch is crossed in cloud, fog or a tunnel
// at: the north-west corner of the square in the world; from: the same corner in the land's own measure
export const PLACE = {
  carillon: { at: [8000, 0], from: [-6400, -10100] }, valdorne: { at: [24000, 0], from: [-6800, -9600] },
  meridian: { at: [0, 16000], from: [-6500, -7000] }, hanlu: { at: [16000, 16000], from: [-7000, -7300] }, ravipura: { at: [32000, 16000], from: [-7000, -9300] },
};
const mod = (v, m) => ((v % m) + m) % m, near = (v, a, m) => mod(v - a + m / 2, m) - m / 2; // the short way round
export const toWorld = (id, x, z) => { const { at, from } = PLACE[id]; return [mod(x - from[0] + at[0], W), mod(z - from[1] + at[1], H)]; };
export const toLand = (id, wx, wz) => { const { at, from } = PLACE[id]; return [near(wx, at[0] + SIDE / 2, W) + SIDE / 2 + from[0], near(wz, at[1] + SIDE / 2, H) + SIDE / 2 + from[1]]; };
const out = (id, wx, wz) => { const { at } = PLACE[id], dx = Math.abs(near(wx, at[0] + SIDE / 2, W)) - SIDE / 2, dz = Math.abs(near(wz, at[1] + SIDE / 2, H)) - SIDE / 2; return Math.hypot(Math.max(0, dx), Math.max(0, dz)); };
export const landAt = (wx, wz) => Object.keys(PLACE).find(id => out(id, wx, wz) === 0) ?? null;
// Where somebody comes out who leaves a land at (x, z) in the direction (dx, dz): the land and the place in its own measure, `keep` metres inside its square.
// The first square that lies ahead, or else the one next to where the gap ends
export const beyond = (id, x, z, dx, dz, keep = 600) => { const l = Math.hypot(dx, dz) || 1, [wx, wz] = toWorld(id, x, z); let to = null, px = wx, pz = wz;
  for (let s = 200; s <= 20000 && !to; s += 200) { px = wx + dx / l * s; pz = wz + dz / l * s; const n = landAt(px, pz); if (n && n !== id) to = n; else if (n === id && s > 2 * keep + GAP) break; }
  if (!to) { px = wx + dx / l * GAP; pz = wz + dz / l * GAP; to = Object.keys(PLACE).filter(n => n !== id).sort((a, b) => out(a, px, pz) - out(b, px, pz))[0]; }
  const [lx, lz] = toLand(to, px, pz), { from } = PLACE[to], fit = (v, a) => Math.min(a + SIDE - keep, Math.max(a + keep, v)); return { to, x: fit(lx, from[0]), z: fit(lz, from[1]) }; };
