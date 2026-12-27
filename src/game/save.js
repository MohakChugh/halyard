// Progress, skills and settings. Everything lives in this browser's localStorage and nowhere else.
import { clamp } from '../core/util.js';
const KEY = 'halyard.save', OPT = 'halyard.settings';
const read = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window or full disk: the game still plays */ } };
export const DEFAULTS = { quality: 'high', res: 'auto', fps: 'steady', fov: 0, sens: 1, invert: false, shake: 1, mb: true, follow: true, release: true, help: true, gentle: false, rumble: true, volume: .8, music: .65, sfx: 1, time: 'cycle', sky: 'change', subs: true };
export const SKILLS = [
  { id: 'reel', b: 0, name: 'Long reel', text: 'Swing faster and pull harder through the bottom of each arc.', fx: u => { u.cap = 7; u.pump = 1.8; } },
  { id: 'spool', b: 0, name: 'Spare spool', text: 'Carry a third line-zip.', fx: u => { u.zip = 1; } },
  { id: 'sling', b: 0, name: 'Slingshot', text: 'Point launches throw you harder and the timing is kinder.', fx: u => { u.launch = 9; u.window = .2; } },
  { id: 'clean', b: 1, name: 'Clean hands', text: 'A perfect release gives back one line-zip.', fx: u => { u.refund = 1; } },
  { id: 'show', b: 1, name: 'Showboat', text: 'Air tricks fill your focus.', fx: u => { u.show = 1; } },
  { id: 'sail', b: 1, name: 'Ribbed sail', text: 'The sail sinks slower and holds its speed.', fx: u => { u.sail = 1; } },
  { id: 'grit', b: 2, name: 'Thick skin', text: 'Forty more health.', fx: u => { u.hp = 40; } },
  { id: 'fist', b: 2, name: 'Heavy knuckles', text: 'Every hit lands a quarter harder.', fx: u => { u.dmg = 1.25; } },
  { id: 'snare', b: 2, name: 'Double snare', text: 'Hold five snares and focus builds faster.', fx: u => { u.snare = 2; u.focus = 1.35; } },
];
export const BRANCH = ['Line', 'Air', 'Fists'], TOP = 12, need = lv => 110 + 50 * (lv - 1);
export const SUITLOCK = [{ t: 'Yours from the start' }, { t: 'Finish Nest Watch', q: 'nest' }, { t: 'Reach level 4', lv: 4 }, { t: 'Find 15 brass tokens', tok: 15 }, { t: 'Finish Blackout', q: 'blackout' }, { t: 'Win a medal on every line trial', tri: 6 }];
const OWN = ['xp', 'lv', 'pts', 'sk', 'suit', 'done', 'stat'], FOUND = ['best', 'mast', 'tok', 'seen', 'at', 'tod'];
const num = v => typeof v === 'number' && Number.isFinite(v), blank = () => ({ v: 1, xp: 0, lv: 1, pts: 0, sk: {}, suit: 0, done: {}, best: {}, mast: {}, tok: {}, seen: {}, stat: { m: 0, swings: 0, perfect: 0, ko: 0, crimes: 0, top: 0, time: 0 }, at: null, tod: 15.6 });
// a progress code can come from anybody, so only numbers in known places are taken from it. Where the hero stood is left out: the game goes on from the first roof
export const decode = t => { try { const s = JSON.parse(atob(t.trim().replace(/^HALYARD\s/, ''))), b = blank(); if (s.v !== 1) return null; for (const k in b) if (num(b[k])) { if (num(s[k])) b[k] = s[k]; } else if (b[k]) for (const [i, v] of Object.entries(s[k] ?? {})) if (/^\w{1,24}$/.test(i) && num(v)) b[k][i] = v;
  if (s.suits) b.suits = 1; b.lv = clamp(Math.round(b.lv), 1, TOP); b.pts = clamp(Math.round(b.pts), 0, TOP); b.xp = clamp(b.xp, 0, need(TOP)); b.suit = SUITLOCK[b.suit] ? b.suit : 0; b.tod = (b.tod % 24 + 24) % 24; return b; } catch { return null; } };
export class Save {
  constructor() { this.set = { ...DEFAULTS, ...read(OPT) }; const s = read(KEY); this.fresh = !(s && s.v === 1); this.all = this.fresh ? blank() : { ...blank(), ...s, stat: { ...blank().stat, ...s.stat } }; this.view(); }
  // d: what this hero has learned and what has been found in this city. Halyard's and New Meridian's part is the stored object itself, as it always was; the others sit beside it
  view(hero = 'halyard', land = 'meridian') { const a = this.all, b = blank(), part = (box, k, keys) => { const o = (a[box] ??= {})[k] ??= {}; for (const n of keys) o[n] ??= b[n]; return o; }, h = this.h = hero === 'halyard' ? a : part('heroes', hero, OWN), l = land === 'meridian' ? a : part('lands', land, FOUND); this.key = [hero, land]; this.d = h === a && l === a ? a : Object.defineProperties({}, Object.fromEntries([...OWN.map(k => [k, h]), ...FOUND.map(k => [k, l]), ['v', a], ['suits', h]].map(([k, o]) => [k, { enumerable: true, get: () => o[k], set: v => { o[k] = v; } }]))); }
  wipe() { this.all = blank(); this.view(...this.key); this.fresh = true; this.put(); } put() { write(KEY, this.all); } opt() { write(OPT, this.set); }
  get code() { return 'HALYARD ' + btoa(JSON.stringify(this.all)); }
  // returns the number of levels gained
  gain(xp) { const d = this.d; d.xp += xp; let n = 0; while (d.lv < TOP && d.xp >= need(d.lv)) { d.xp -= need(d.lv); d.lv++; d.pts++; n++; } if (d.lv >= TOP) d.xp = Math.min(d.xp, need(TOP)); this.put(); return n; }
  buy(id) { const d = this.d; if (d.pts < 1 || d.sk[id]) return false; d.pts--; d.sk[id] = 1; this.put(); return true; }
  suitOpen(i) { const q = SUITLOCK[i], d = this.d; return d.suits ? true : q.q ? !!d.done[q.q] : q.lv ? d.lv >= q.lv : q.tok ? Object.keys(d.tok).length >= q.tok : q.tri ? Object.keys(d.best).length >= q.tri : true; }
  apply(S, combat) { const u = { cap: 0, zip: 0, window: 0, launch: 0, pump: 0 }; for (const k of SKILLS) if (this.d.sk[k.id]) k.fx(u); S.up = u; combat.max = 100 + (u.hp || 0); combat.dmg = u.dmg || 1; combat.gadMax = 3 + (u.snare || 0); combat.gain = u.focus || 1; }
}
