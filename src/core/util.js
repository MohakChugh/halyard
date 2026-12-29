import * as THREE from 'three';
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt)); // frame-rate independent smoothing
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function rng(seed) { let s = seed >>> 0 || 1; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f(); f.int = (a, b) => Math.floor(f.range(a, b + 1)); f.pick = a => a[Math.floor(f() * a.length)]; f.chance = p => f() < p; return f; }
export const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Safari's engine counts everything on the graphics chip as the page's own memory, and lets rubbish pile up in proportion: 1.5 GB of it on a phone, several on a computer. Asking for huge blocks makes it tidy now; nobody ever writes to them, so they take no memory themselves. The small one at the end is needed: right after a large one it waits
const APPLE = /^Apple/.test(globalThis.navigator?.vendor); export function tidy() { if (!APPLE) return; for (let n = tidy.phone ? 1 : 3, z = 2 ** (tidy.phone ? 31 : 32); n && z > 2 ** 27;) try { new ArrayBuffer(z); n--; } catch { z /= 2; } new ArrayBuffer(65536); }
export const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }; // sRGB hex -> linear
export const packRGB = ([r, g, b]) => { const q = x => Math.round(Math.sqrt(clamp(x)) * 255); return q(r) * 65536 + q(g) * 256 + q(b); }; // gamma-2 packed, exact in float32
// ---- assets: embedded in the single-file build, fetched otherwise
// The published game knows the fingerprint and size of each of its files (FILES, written by tools/build.mjs) and asks for them by that fingerprint, so an update never mixes old and new. What has arrived stays in the browser's storage: a file crosses the network once, and again only when it has changed
const ME = globalThis.document?.currentScript?.src, LIST = typeof FILES === 'undefined' ? null : FILES, SITE = 'https://mohakchugh.github.io/halyard/', soon = new Map(), saving = [], inside = n => document.getElementById('asset:' + n);
export const web = !!LIST, solo = () => !!inside('hero.bin'); // the single file. The walkthrough clips are too large to embed, so it asks the published copy for them
const full = n => new URL(n + (LIST?.[n] ? '?v=' + LIST[n][0] : ''), solo() ? SITE : document.baseURI).href; if (LIST) LIST['game.js'] = [new URL(ME).searchParams.get('v'), 0];
const shelf = LIST && globalThis.caches ? caches.open('halyard').then(async c => ({ c, has: new Set((await c.keys()).map(q => q.url)) })).catch(() => null) : null; // null: a browser without storage, or one that will not give any to a private window
export const thin = () => { const n = navigator.connection; return !!n && (n.saveData || /[23]g/.test(n.effectiveType)); }; // a slow line, or one that is paid by the megabyte
export const kept = async n => !!(await shelf)?.has.has(full(n));
// only what the list means is kept: the network can still be handing out the copy from before an update
const keep = async (n, b, type) => { const s = await shelf, u = full(n), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()), 0, 5)].map(x => x.toString(16).padStart(2, '0')).join(''); if (h !== LIST[n][0]) return false; await s.c.put(u, new Response(b, { headers: { 'content-type': type } })); s.has.add(u); return true; };
const get = async (n, tick, left = 3) => { const s = await shelf, u = full(n); try { const r = s?.has.has(u) && await s.c.match(u); if (r) return await r.arrayBuffer(); } catch { /* the storage has lost it: once more from the network */ }
  try { const r = await fetch(u); if (!r.ok) throw new Error(r.status); const l = [], rd = r.body.getReader(); let k = 0; for (let q; !(q = await rd.read()).done;) { l.push(q.value); tick?.(k += q.value.length, LIST?.[n][1] || +r.headers.get('content-length')); } const b = new Blob(l); if (s) saving.push(keep(n, b, r.headers.get('content-type')).catch(() => false)); return await b.arrayBuffer(); }
  catch { if (!--left) throw new Error(`${n.split('/').pop()} did not arrive. Check the connection and reload.`); await new Promise(r => setTimeout(r, 900)); return get(n, tick, left); } };
// asks for every file at once and counts the bytes in, so a slow line shows one honest wait instead of a stop at every step. tick: how far, and if anything has to come over the network, how much of it is here and how much it is
export async function fetchAll(names, tick) { if (solo()) return; const at = {}; let k = 0, all = 0; const tell = () => { const b = Object.values(at).reduce((s, v) => s + v, 0); tick(all ? b / all : k / names.length, b, all); };
  names = names.map(n => 'assets/' + n); const l = names.map(n => { const p = get(n, b => { at[n] = b; tell(); }); soon.set(n, p); return p.then(() => { k++; tell(); }); }); if (LIST) for (const n of names) if (!await kept(n)) all += LIST[n][1]; await Promise.all(l); }
// a walkthrough clip as something a <video> can play
export async function clip(name, tick) { return URL.createObjectURL(new Blob([await get(`clips/${name}.mp4`, (k, all) => all && tick(Math.min(1, k / all)), 1)], { type: 'video/mp4' })); }
// Once the title is up: puts the code and, last of all, the page itself next to the files, and from then on the game starts without a connection (sw.js hands them out). Only then does what an older release left behind go. Returns how many bytes are kept here, 0 if it cannot start from them
export async function settle() { const s = await shelf; if (!s) return 0; const here = full('./'), code = full('game.js'); try { await Promise.all(['game.js', 'licenses.txt'].map(n => get(n))); if (!(await Promise.all(saving)).includes(false)) { const r = await fetch(here, { cache: 'no-cache' }), t = await r.text(); if (r.ok && t.includes(code.split('/').pop())) { await s.c.put(here, new Response(t, { headers: { 'content-type': 'text/html; charset=utf-8' } })); s.has.add(here); const good = new Set([here, ...Object.keys(LIST).map(full)]); for (const u of [...s.has]) if (!good.has(u)) { s.has.delete(u); await s.c.delete(u); } } } } catch { /* no connection: what is here stays as it is */ }
  return s.has.has(here) && s.has.has(code) ? Object.keys(LIST).reduce((n, k) => n + (s.has.has(full(k)) ? LIST[k][1] : 0), 0) : 0; }
// the rest, for those who have made it an app, one after the other: first what the other cities and heroes need (names), then the pictures to choose them by and every clip
export async function stock(names) { for (const n of new Set([...names.map(n => 'assets/' + n), ...Object.keys(LIST).filter(n => /^(assets\/(pick|map)_|clips\/)/.test(n))])) if (!await kept(n)) await get(n, null, 1); await Promise.all(saving); }
const b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
export async function asset(name) { const el = inside(name); if (el) return b64(el.textContent.trim()); const n = 'assets/' + name, p = soon.get(n) ?? get(n); soon.delete(n); return p; }
export async function assetImage(name, flip, size) { return createImageBitmap(new Blob([await asset(name)]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: flip ? 'flipY' : 'from-image', ...(size && { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'high' }) }); }
const TA = { Float32Array, Int8Array, Uint8Array, Int16Array, Uint16Array, Uint32Array };
export const inflate = buf => new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
export async function assetPack(name) { const buf = await inflate(await asset(name)), n = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); const out = { meta };
  for (const [k, d] of Object.entries(meta.arrays)) out[k] = new TA[d.t](buf.slice(4 + n + d.o, 4 + n + d.o + d.n * TA[d.t].BYTES_PER_ELEMENT)); return out; }
