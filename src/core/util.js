import * as THREE from 'three'; import { APPLE } from './store.js';
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt)); // frame-rate independent smoothing
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function rng(seed) { let s = seed >>> 0 || 1; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f(); f.int = (a, b) => Math.floor(f.range(a, b + 1)); f.pick = a => a[Math.floor(f() * a.length)]; f.chance = p => f() < p; return f; }
// for texture.onUpdate: the graphics chip has the picture, so main memory lets go of it. It stands out here on purpose: a function made next to a canvas would keep that canvas
export const shed = t => { const d = t.source.data; if (!d) return; if ('data' in d) d.data = null; else { d.close?.(); t.source.data = null; } };

// waits until the page has drawn a picture, but no longer than a quarter of a second: in the background it draws none, and the game goes on getting ready there
export const drawn = () => new Promise(r => { const t = setTimeout(r, 250); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });
// in the middle of long work: lets the page draw a picture if its last breath is more than 100 ms ago
let rested = 0; export const breath = async () => { if (performance.now() - rested < 100) return; await drawn(); rested = performance.now(); sweep(); };

export const kind = t => t.split(':')[0]; // things in the street may look different from place to place: 'kiosk:2' is a kiosk to everybody who asks

export const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Safari's engine counts everything on the graphics chip as the page's own memory, and lets rubbish pile up in proportion: 1.5 GB of it on a phone, several on a computer. Asking for huge blocks makes it tidy now; nobody ever writes to them, so they take no memory themselves. The small one at the end is needed: right after a large one it waits
export function tidy() { if (!APPLE) return; for (let n = tidy.phone ? 1 : 3, z = 2 ** (tidy.phone ? 31 : 32); n && z > 2 ** 27;) try { new ArrayBuffer(z); n--; } catch { z /= 2; } new ArrayBuffer(65536); }
// the same in the middle of long work, where shapes are drawn one after the other, but no more than five times a second
let swept = 0; export const sweep = () => { const t = performance.now(); if (t - swept > 200) { swept = t; tidy(); } };
export const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }; // sRGB hex -> linear
export const packRGB = ([r, g, b]) => { const q = x => Math.round(Math.sqrt(clamp(x)) * 255); return q(r) * 65536 + q(g) * 256 + q(b); }; // gamma-2 packed, exact in float32
// the files of the game: fetched, kept on this device, taken apart
export * from './store.js';
