// What the things on the islands are made of: one small function per surface. Each sets the pen of a prefab builder; tint colours it, white leaves it as it is.
// b.scan (surfaces.js) lays real scanned surfaces on whatever is drawn after it.
import { M } from '../prefabs.js';
const scan = (b, name, tint, o, ...plain) => b.scan ? b.scan(name, tint, o) : b.s(...plain);
const mul = (c, t) => [16, 8, 0].reduce((v, s) => v | Math.round((c >> s & 255) * (t >> s & 255) / 255) << s, 0);
// ---- wood
export const oldwood = (b, t = 0xffffff, o) => scan(b, 'oldplanks', t, { wear: .5, moss: .15, ...o }, mul(0x94897b, t), .92, 0, M.wood);
export const deck = (b, t = 0xffffff, o) => scan(b, 'oldplanks', t, { wear: .7, ...o }, mul(0x8f8371, t), .9, 0, M.wood);
export const timber = (b, t = 0xffffff, o) => scan(b, 'planks', t, { wear: .5, ...o }, mul(0x5d4633, t), .85, 0, M.wood);
// boards under many coats of paint
export const painted = (b, t = 0xe9e4d6, o) => scan(b, 'paintedMetal', t, { wear: .45, rough: .5, ...o }, t, .55, 0, M.plain);
export const siding = (b, t = 0xe9e4d6, o) => scan(b, 'siding', t, { wear: .5, ...o }, t, .7, 0, M.wood);
// ---- metal
export const steel = (b, t = 0xdedbd0, o) => scan(b, 'paintedMetal', t, { wear: .5, ...o }, t, .5, .1, M.metal);
export const iron = (b, t = 0x23282b, o) => scan(b, 'paintedMetal', t, { wear: .4, ...o }, t, .55, .3, M.metal);
export const rust = (b, t = 0xffffff, o) => scan(b, 'rust', t, { wear: .5, ...o }, mul(0x7a4630, t), .9, .2, M.metal);
export const hull = (b, t = 0x8a2f24, o) => scan(b, 'shipsteel', t, { wear: .9, ...o }, t, .6, .2, M.metal);
export const brass = b => b.s(0xc09a4a, .26, 1, M.plain);
export const zinc = (b, t = 0x9a9d9c) => b.s(t, .45, .8, M.metal);
export const copper = (b, t = 0x6f9a88, o) => scan(b, 'paintedMetal', t, { wear: .8, ...o }, t, .6, .2, M.plain);
// ---- stone
export const ashlar = (b, t = 0xffffff, o) => scan(b, 'stoneRough', t, { wear: .7, moss: .35, ...o }, mul(0xb3a996, t), .9, 0, M.stone);
export const dressed = (b, t = 0xffffff, o) => scan(b, 'ashlar', t, { wear: .6, moss: .2, ...o }, mul(0xbab09b, t), .85, 0, M.stone, 0, 1);
export const brick = (b, t = 0xffffff, o) => scan(b, 'brickRed', t, { wear: .6, moss: .2, ...o }, mul(0x8a4a3a, t), .9, 0, M.brick);
export const concrete = (b, t = 0xffffff, o) => scan(b, 'concrete', t, { wear: .6, moss: .1, ...o }, mul(0x9b978e, t), .9, 0, M.stone, 0, 1);
export const plaster = (b, t = 0xf0ece2, o) => scan(b, 'stucco', t, { wear: .7, moss: .1, ...o }, t, .85, 0, M.plain);
export const slate = (b, t = 0xffffff, o) => scan(b, 'slate', t, { wear: .5, moss: .4, ...o }, mul(0x565c62, t), .8, 0, M.wood);
export const shingle = (b, t = 0xffffff, o) => scan(b, 'shingle', t, { wear: .5, moss: .35, ...o }, mul(0x8a8274, t), .9, 0, M.wood);
export const cliff = (b, t = 0xffffff, o) => scan(b, 'cliff', t, { wear: .5, moss: .35, ...o }, mul(0x8c8b86, t), .9, 0, M.rock);
export const tiles = (b, t = 0xffffff, o) => scan(b, 'whitetile', t, { wear: .3, ...o }, mul(0xe6e4da, t), .2, 0, M.stone, 0, 1);
// ---- cloth and rope
export const canvas = (b, t = 0xffffff, o) => scan(b, 'canvas', t, { wear: .4, ...o }, mul(0xe8dfca, t), .95, 0, M.plain);
// what the wind moves
export const flying = (b, t, i = 0) => b.s(t, .92, 0, M.cloth, i);
export const rope = (b, t = 0xb49a6c) => b.s(t, .95, 0, M.plain);
// ---- small and shining. i: which instance colour shows (1: the one it was given)
export const gloss = (b, t = 0xffffff, i = 0) => b.s(t, .3, 0, M.paint, i);
export const plain = (b, t, rough = .8, i = 0) => b.s(t, rough, 0, M.plain, i);
export const glass = b => b.s(0x101418, .05, 0, M.glass);
export const pane = (b, t = 0xffd9a0, on = 1) => b.s(t, .1, 0, M.window, 0, on);
export const lit = (b, t = 0xffe2b0, on = 1) => b.s(t, .4, 0, M.lamp, 0, on);
export const RED = 0xb8392e, CREAM = 0xeee4cb, BLUE = 0x2f5d7c, GREEN = 0x3e6b52, GOLD = 0xc9a24a, TEAL = 0x3b8783;
