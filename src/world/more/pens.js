// What the things on the islands are made of: one small function per surface. Each sets the pen of a prefab builder; tint colours it, white leaves it as it is.
// b.scan (surfaces.js) lays real scanned surfaces on whatever is drawn after it. Two names: the second one and its colour stand in where the first is not there.
import { M } from '../prefabs.js';
import { OWN, SCAN } from '../surfaces.js';
const mul = (c, t) => [16, 8, 0].reduce((v, s) => v | Math.round((c >> s & 255) * (t >> s & 255) / 255) << s, 0);
const scan = (b, name, tint, o, other, dye = 0xffffff) => SCAN[name] || OWN.meridian[name] ? b.scan(name, tint, o) : b.scan(other, mul(dye, tint), o);
// ---- wood
export const oldwood = (b, t = 0xffffff, o) => scan(b, 'oldplanks', t, { wear: .5, moss: .15, ...o }, 'planks', 0x9a9082);
export const deck = (b, t = 0xffffff, o) => scan(b, 'oldplanks', t, { wear: .6, ...o }, 'planks', 0xa89c88);
export const timber = (b, t = 0xffffff, o) => scan(b, 'planks', mul(0x8a6a4a, t), { wear: .5, ...o });
// boards under many coats of paint
export const painted = (b, t = 0xe9e4d6, o) => scan(b, 'paintedMetal', t, { wear: .35, rough: .5, metal: 0, ...o });
export const siding = (b, t = 0xe9e4d6, o) => scan(b, 'siding', t, { wear: .5, ...o });
// ---- metal
export const steel = (b, t = 0xdedbd0, o) => scan(b, 'paintedMetal', t, { wear: .4, metal: 0, ...o });
export const iron = (b, t = 0x2b3033, o) => scan(b, 'paintedMetal', t, { wear: .3, rough: .5, metal: .3, ...o });
export const rust = (b, t = 0xffffff, o) => scan(b, 'rust', t, { wear: .5, ...o });
export const hull = (b, t = 0x8a2f24, o) => scan(b, 'shipsteel', t, { wear: .9, ...o }, 'paintedMetal');
export const brass = b => b.s(0xc09a4a, .26, 1, M.plain);
export const zinc = (b, t = 0x9a9d9c) => b.s(t, .45, .8, M.metal);
export const copper = (b, t = 0x6f9a88, o) => scan(b, 'paintedMetal', t, { wear: .7, metal: 0, rough: .6, ...o });
// ---- stone
export const ashlar = (b, t = 0xb3a996, o) => scan(b, 'stoneRough', t, { wear: .7, moss: .35, ...o });
export const dressed = (b, t = 0xbdb4a2, o) => scan(b, 'granite', t, { wear: .5, moss: .1, ...o });
export const brick = (b, t = 0xffffff, o) => scan(b, 'brickRed', t, { wear: .6, moss: .2, ...o });
export const concrete = (b, t = 0xffffff, o) => scan(b, 'concrete', t, { wear: .6, moss: .1, ...o });
export const plaster = (b, t = 0xf0ece2, o) => scan(b, 'stucco', t, { wear: .7, moss: .1, ...o });
export const slate = (b, t = 0xffffff, o) => scan(b, 'slate', t, { wear: .5, moss: .4, ...o });
export const shingle = (b, t = 0xffffff, o) => scan(b, 'shingle', t, { wear: .5, moss: .35, ...o });
export const cliff = (b, t = 0xffffff, o) => scan(b, 'crack', t, { wear: .5, moss: .35, ...o }, 'rock');
export const tiles = (b, t = 0xffffff, o) => scan(b, 'whitetile', t, { wear: .3, ...o }, 'facadeTile', 0xe6e4da);
// ---- cloth and rope
export const canvas = (b, t = 0xffffff) => b.s(t, .95, 0, M.canvas);
// what the wind moves
export const flying = (b, t, i = 0) => b.s(t, .92, 0, M.cloth, i);
export const rope = (b, t = 0xb49a6c) => b.s(t, .95, 0, M.plain);
// ---- small and shining. i: which instance colour shows (1: the one it was given)
export const gloss = (b, t = 0xffffff, i = 0) => b.s(t, .3, 0, M.paint, i);
export const plain = (b, t, rough = .8, i = 0) => b.s(t, rough, 0, M.plain, i);
export const glass = b => b.s(0x101418, .05, 0, M.glass);
// glass one really looks through: it is drawn over what lies behind it (kind 40, craft/shade.js). dark: how much it holds back
export const clear = (b, dark = .1, t = 0xdfeee8) => b.s(t, .05, 0, 40, 0, dark);
export const pane = (b, t = 0xffd9a0, on = 1) => b.s(t, .1, 0, M.window, 0, on);
export const lit = (b, t = 0xffe2b0, on = 1) => b.s(t, .4, 0, M.lamp, 0, on);
export const RED = 0xb8392e, CREAM = 0xeee4cb, BLUE = 0x2f5d7c, GREEN = 0x3e6b52, GOLD = 0xc9a24a, TEAL = 0x3b8783;
