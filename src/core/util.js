import * as THREE from 'three';
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt)); // frame-rate independent smoothing
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function rng(seed) { let s = seed >>> 0 || 1; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f(); f.int = (a, b) => Math.floor(f.range(a, b + 1)); f.pick = a => a[Math.floor(f() * a.length)]; f.chance = p => f() < p; return f; }
export const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }; // sRGB hex -> linear
export const packRGB = ([r, g, b]) => { const q = x => Math.round(Math.sqrt(clamp(x)) * 255); return q(r) * 65536 + q(g) * 256 + q(b); }; // gamma-2 packed, exact in float32
// ---- assets: embedded in the single-file build, fetched otherwise
// on the web game.js?v=... carries the version, and its files ask for the same one: an update never mixes old and new
const VER = new URL(globalThis.document?.currentScript?.src || 'x:').search, soon = new Map(), inside = n => document.getElementById('asset:' + n);
const get = async (n, left = 3) => { try { const r = await fetch('assets/' + n + VER); if (!r.ok) throw new Error(r.status); return await r.arrayBuffer(); } catch { if (!--left) throw new Error(`${n} did not arrive. Check the connection and reload.`); await new Promise(r => setTimeout(r, 900)); return get(n, left); } };
// asks for every file at once and counts them in, so a slow line shows one honest wait instead of a stop at every step
export async function fetchAll(names, tick) { if (inside(names[0])) return; let k = 0; await Promise.all(names.map(n => { const p = get(n).then(b => { tick(++k / names.length); return b; }); soon.set(n, p); return p; })); }
// a walkthrough clip as something a <video> can play. They are too large to embed, so the single file asks the published copy for them
export async function clip(name, tick) { const r = await fetch(`${inside('hero.bin') ? 'https://mohakchugh.github.io/halyard/' : ''}clips/${name}.mp4${VER}`); if (!r.ok) throw new Error(r.status); const n = +r.headers.get('content-length'), l = [], rd = r.body.getReader(); for (let k = 0; ;) { const { done, value } = await rd.read(); if (done) break; l.push(value); k += value.length; if (n) tick(Math.min(1, k / n)); } return URL.createObjectURL(new Blob(l, { type: 'video/mp4' })); }
const b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
export async function asset(name) { const el = inside(name); if (el) return b64(el.textContent.trim()); const p = soon.get(name) ?? get(name); soon.delete(name); return p; }
export async function assetImage(name, flip, size) { return createImageBitmap(new Blob([await asset(name)]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: flip ? 'flipY' : 'from-image', ...(size && { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'high' }) }); }
const TA = { Float32Array, Int8Array, Uint8Array, Int16Array, Uint16Array, Uint32Array };
export async function assetPack(name) { const buf = await asset(name), n = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); const out = { meta };
  for (const [k, d] of Object.entries(meta.arrays)) out[k] = new TA[d.t](buf.slice(4 + n + d.o, 4 + n + d.o + d.n * TA[d.t].BYTES_PER_ELEMENT)); return out; }
