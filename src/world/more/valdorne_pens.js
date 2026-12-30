// What the places of Valdorne are made of. One small function for each material: it sets the pen of the prefab builder b, t is a tint.
// Photographed surfaces where there are some (b.scan, surfaces.js; larch, snow, ice, alpstone, copper and fresco are Valdorne's own), else what the prop shader draws by itself.
import { M } from '../prefabs.js';
const scan = (b, name, t, o, old) => b.scan ? b.scan(name, t, o) : b.s(...old);
// ---- wood: larch, silver from sun and snow; fresh: sawn lately; dark: old beams; planed: floors and furniture; painted: the grain shows through
export const larch = (b, t = 0xb3a08a, o) => scan(b, 'larch', t, { wear: .5, ...o }, [t, .9, 0, M.bark]);
export const fresh = (b, t = 0xd6b486, o) => scan(b, 'planks', t, { wear: .2, ...o }, [t, .8, 0, M.bark]);
export const dark = (b, t = 0x5d4634, o) => scan(b, 'larch', t, { wear: .6, ...o }, [t, .85, 0, M.bark]);
export const planed = (b, t = 0xb98a5a, o) => scan(b, 'planks', t, { wear: .3, rough: .6, ...o }, [t, .6, 0, M.bark]);
export const painted = (b, t = 0xb8322a, o) => scan(b, 'planks', t, { wear: .5, rough: .55, ...o }, [t, .55, 0, M.bark]);
export const barked = (b, t = 0x9a8570, o) => scan(b, 'bark', t, { wear: .2, own: true, ...o }, [t, .95, 0, M.bark]);
export const shake = (b, t = 0xa39c90, o) => scan(b, 'larch', t, { wear: .15, size: 1.3, ...o }, [t, .92, 0, M.bark]);
export const endgrain = (b, t = 0xd9bb8c) => b.s(t, .9);
// ---- stone
export const granite = (b, t = 0xa7a49c, o) => scan(b, 'alpstone', t, { wear: .1, ...o }, [t, .9, 0, M.rock]);
export const masonry = (b, t = 0xb4aa98, o) => scan(b, 'stoneRough', t, { wear: .4, moss: .1, ...o }, [t, .92, 0, M.stone]);
export const dressed = (b, t = 0xc4b8a4, o) => scan(b, 'stucco', t, { wear: .3, ...o }, [t, .85, 0, M.stone, 0, 1]);
export const slate = (b, t = 0xffffff, o) => scan(b, 'slate', t, { wear: .3, ...o }, [t, .75, 0, M.bark]);
export const plaster = (b, t = 0xe9dfc8, o) => scan(b, 'stucco', t, { wear: .5, ...o }, [t, .9]);
// painted on lime a hundred years ago: the more wear, the more of it has come off
export const fresco = (b, t, o) => scan(b, 'fresco', t, { wear: .3, ...o }, [t, .9]);
export const gravel = (b, t = 0xf0e8d8, o) => scan(b, 'gravel', t, { wear: 0, ...o }, [t, .95, 0, M.rock]);
export const moss = (b, t = 0xc4cc8c, o) => scan(b, 'grass', t, { wear: 0, ...o }, [t, .98, 0, M.rock]);
export const soil = (b, t = 0xe8dccb, o) => scan(b, 'dirt', t, { wear: 0, ...o }, [t, .98, 0, M.rock]);
// ---- snow and ice
export const snowy = (b, t = 0xffffff, o) => scan(b, 'snow', t, { wear: 0, ...o }, [t, .82]);
export const icy = (b, t = 0xffffff, o) => scan(b, 'ice', t, { wear: 0, ...o }, [t, .2]);
// ---- metal
export const iron = (b, t = 0x34383c, o) => scan(b, 'paintedMetal', t, { wear: .2, metal: .4, ...o }, [t, .55, .7]);
export const rusty = (b, t = 0x7a4a30, o) => scan(b, 'rust', t, { wear: 0, own: true, ...o }, [t, .85, .3, M.metal]);
export const steel = (b, t = 0xb9bec2) => b.s(t, .32, 1);
export const brass = (b, t = 0xd9ab4c) => b.s(t, .27, 1);
export const bronze = (b, t = 0x9a7440) => b.s(t, .4, 1);
export const copper = (b, t = 0xc4683a) => b.s(t, .3, 1);
export const patina = (b, t = 0xffffff, o) => scan(b, 'copper', t, { wear: .3, ...o }, [t, .7, .3, M.metal]);
// ---- the rest: enamel shines like a painted car, glaze like a cup; glow is light that is seen (e: how strong)
export const enamel = (b, t) => b.s(t, .3, 0, M.paint);
export const glaze = (b, t) => b.s(t, .16);
export const wool = (b, t) => b.s(t, .97);
export const cloth = (b, t) => b.s(t, .9);
export const canvas = (b, t) => b.s(t, .95, 0, M.canvas); // the sun shines through it
export const leather = (b, t = 0x6b4226) => b.s(t, .55);
export const glow = (b, t = 0xffd59a, e = 1) => b.s(t, .3, 0, M.lamp, 0, e);
export const jar = (b, t = 0xffffff) => b.s(t, .2, 0, M.neon, 1, .5);
export const mirror = b => b.s(0xffffff, .05, 0, M.glass);
// everything f draws is inside a room: only so much (1 - k) of the sky's light gets there, lamps and sun as everywhere
export const inside = (b, k, f) => {
  const { s, scan } = b; b.s = (c, r, m, n = 0, t, e) => s.call(b, c, r, m, n, t, n < 2 && !e ? k : e); if (scan) b.scan = (n, t, o) => scan.call(b, n, t, { room: k, ...o });
  try { f(); } finally { b.s = s; b.scan = scan; }
};
export { M };
