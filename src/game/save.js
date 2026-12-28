// Progress, skills and settings. Everything lives in this browser's localStorage and nowhere else.
import { clamp } from '../core/util.js'; import { ROLES } from './roles.js';
const KEY = 'halyard.save', OPT = 'halyard.settings';
const read = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window or full disk: the game still plays */ } };
export const DEFAULTS = { quality: 'high', res: 'auto', fps: 'steady', fov: 0, sens: 1, invert: false, shake: 1, mb: true, follow: true, release: true, help: true, gentle: false, rumble: true, volume: .8, music: .65, sfx: 1, time: 'cycle', sky: 'change', subs: true };
export const TOP = 12, need = lv => 110 + 50 * (lv - 1);
const OWN = ['xp', 'lv', 'pts', 'sk', 'suit', 'done', 'stat'], FOUND = ['best', 'mast', 'tok', 'seen', 'at', 'tod'], SUITS = who => ROLES[who].suits ?? [0, 0, 0], { halyard: _, ...OTHERS } = ROLES, LANDS = Object.fromEntries(Object.values(OTHERS).map(r => [r.land, r]));
const num = v => typeof v === 'number' && Number.isFinite(v), blank = () => ({ v: 1, xp: 0, lv: 1, pts: 0, sk: {}, suit: 0, done: {}, best: {}, mast: {}, tok: {}, seen: {}, stat: { m: 0, swings: 0, perfect: 0, ko: 0, crimes: 0, top: 0, time: 0 }, at: null, tod: 15.6 });
// a progress code can come from anybody, so only numbers in known places are taken from it. Where the hero stood is left out: the game goes on from the first roof
const sift = (s, keys, who) => { const e = blank(), b = {}; for (const k of keys) { b[k] = e[k]; if (num(b[k])) { if (num(s?.[k])) b[k] = s[k]; } else if (b[k]) for (const [i, v] of Object.entries(s?.[k] ?? {})) if (/^\w{1,24}$/.test(i) && num(v)) b[k][i] = v; } if (who) { b.lv = clamp(Math.round(b.lv), 1, TOP); b.pts = clamp(Math.round(b.pts), 0, TOP); b.xp = clamp(b.xp, 0, need(TOP)); if (!(b.suit in SUITS(who))) b.suit = 0; if (s?.suits) b.suits = 1; } if ('tod' in b) b.tod = (b.tod % 24 + 24) % 24; return b; };
export const decode = t => { try { const s = JSON.parse(atob(t.trim().replace(/^HALYARD\s/, ''))); if (s.v !== 1) return null; const b = { ...blank(), ...sift(s, OWN, 'halyard'), ...sift(s, FOUND) }; for (const [box, known, f] of [['heroes', OTHERS, k => sift(s.heroes[k], OWN, k)], ['lands', LANDS, k => sift(s.lands[k], FOUND)]]) for (const k in known) if (Object.hasOwn(s[box] ?? {}, k)) (b[box] ??= {})[k] = f(k); return b; } catch { return null; } };
const some = d => d.xp > 0 || d.lv > 1 || !!d.at || ['done', 'best', 'mast', 'tok'].some(k => Object.keys(d[k] ?? {}).length);
export class Save {
  constructor() { this.set = { ...DEFAULTS, ...read(OPT) }; const s = read(KEY); this.all = !(s && s.v === 1) ? blank() : { ...blank(), ...s, stat: { ...blank().stat, ...s.stat } }; this.view(); }
  // d: what this hero has learned and what has been found in this city. Halyard's and New Meridian's part is the stored object itself, as it always was; the others sit beside it
  view(hero = 'halyard', land = 'meridian') { const a = this.all, b = blank(), part = (box, k, keys) => { const o = (a[box] ??= {})[k] ??= {}; for (const n of keys) o[n] ??= b[n]; return o; }, h = this.h = hero === 'halyard' ? a : part('heroes', hero, OWN), l = land === 'meridian' ? a : part('lands', land, FOUND); this.key = [hero, land]; this.role = ROLES[hero]; this.d = h === a && l === a ? a : Object.defineProperties({}, Object.fromEntries([...OWN.map(k => [k, h]), ...FOUND.map(k => [k, l]), ['v', a], ['suits', h]].map(([k, o]) => [k, { enumerable: true, get: () => o[k], set: v => { o[k] = v; } }]))); }
  // a new game clears this hero and this city, not what others have done elsewhere
  wipe() { const a = this.all, b = blank(), [hero, land] = this.key; if (hero === 'halyard') { for (const k of OWN) a[k] = b[k]; delete a.suits; } else delete a.heroes[hero]; if (land === 'meridian') for (const k of FOUND) a[k] = b[k]; else delete a.lands[land]; this.view(hero, land); this.put(); }
  // has this hero done anything here yet, and has anybody anywhere?
  get begun() { return some(this.d); } get fresh() { const a = this.all; return ![a, ...Object.values(a.heroes ?? {}), ...Object.values(a.lands ?? {})].some(some); }
  put() { write(KEY, this.all); } opt() { write(OPT, this.set); }
  get code() { return 'HALYARD ' + btoa(JSON.stringify(this.all)); }
  // returns the number of levels gained
  gain(xp) { const d = this.d; d.xp += xp; let n = 0; while (d.lv < TOP && d.xp >= need(d.lv)) { d.xp -= need(d.lv); d.lv++; d.pts++; n++; } if (d.lv >= TOP) d.xp = Math.min(d.xp, need(TOP)); this.put(); return n; }
  buy(id) { const d = this.d; if (d.pts < 1 || d.sk[id]) return false; d.pts--; d.sk[id] = 1; this.put(); return true; }
  suitOpen(i) { const q = this.role.suits?.[i], d = this.d; return !q || d.suits ? true : q.q ? !!d.done[q.q] : q.lv ? d.lv >= q.lv : q.tok ? Object.keys(this.all.tok).length >= q.tok : q.tri ? q.tri.every(k => this.all.best[k]) : true; } // tokens and trials of New Meridian count, wherever the game is open
  apply(S, combat) { const u = { cap: 0, zip: 0, window: 0, launch: 0, pump: 0 }; for (const k of this.role.skills) if (this.d.sk[k.id]) k.fx(u); S.up = u; if (combat.G?.pow) combat.G.pow.up = u; combat.max = 100 + (u.hp || 0); combat.dmg = u.dmg || 1; combat.gadMax = 3 + (u.snare || 0); combat.gain = u.focus || 1; }
}
