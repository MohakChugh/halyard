// The giant map: all five cities on one chart. It lies under the map of the city one is in: zooming out of that one leads into the wide world, zooming in again into any other city.
// Every city can be visited from here, and so can its masts: in the story those that were synced, in Explore all of them.
// Chart of the world: tools/build-world.mjs. Streets, masts, names and roads of the cities: tools/build-maps.mjs.
import { PLACES } from '../game/cast.js';
import { here } from '../world/here.js';
import { PLACE, W, H, apart } from '../world/atlas.js';
import { CHART } from '../world/chart.js';
import { COL, ICON } from './map.js';
import { km } from '../game/border.js';
import { assetImage, clamp, smooth } from '../core/util.js';

const { min, max, PI } = Math, IDS = ['carillon', 'valdorne', 'meridian', 'hanlu', 'ravipura'];
const FAR = .05; // below this scale (pixels per metre) there are several lands on the screen, and only the cities count
const KEEP = { way: 1, story: 1, goal: 1 }; // marks that stay when one looks at the whole world
ICON.city = ['M12 1 23 12 12 23 1 12ZM12 6 6 12l6 6 6-6Z', 'sig'];

export class WorldMap {
  constructor(G, map) {
    this.G = G; this.map = map; this.pics = {}; const b = PLACE[here.id], o = this.o = [b.from[0] - b.at[0], b.from[1] - b.at[1]]; // the north-west corner of the world, in the measure of this land
    // where each land's own measure begins, seen from this one; the middle of its city
    this.all = IDS.map(id => {
      const { at, from } = PLACE[id], c = CHART[id], [x0, z0, x1, z1] = c.box, dx = o[0] + at[0] - from[0], dz = o[1] + at[1] - from[1], home = id === here.id;
      return { id, dx, dz, home, ...c, x: (x0 + x1) / 2 + dx, z: (z0 + z1) / 2 + dz, half: (z1 - z0) / 2, name: PLACES[id].name, lines: c.ways.map(([kind, , w, p]) => { const l = new Path2D(); for (let i = 0; i < p.length; i += 2) l.lineTo(p[i], p[i + 1]); return [kind === 'road', w, l]; }) };
    });
    this.others = this.all.filter(l => !l.home);
    const { sheet, names, big } = map; map.lim = [0, 0, 0, 0, .01];
    map.sheet = (g, x, z, q) => { if (q) return sheet.call(map, g, x, z, q); this.under(g); const a = smooth(.03, .07, map.view.k); if (a > 0) { g.save(); g.globalAlpha = a; sheet.call(map, g); g.restore(); } };
    map.names = () => this.names(names.call(map));
    map.big = (cv, S, yaw, pois, sel, dpr) => { big.call(map, cv, S, yaw, map.view.k < FAR ? pois.filter(p => KEEP[p.icon]) : pois, sel, dpr); this.over(cv.width / dpr, cv.height / dpr, sel); };
  }

  // ---- how far the map can be moved and zoomed out: the whole chart fits on the screen, and nobody gets lost beside it
  fit(w, h) {
    const { view: v, lim } = this.map, [x, z] = this.o; lim[4] = min(w / W, h / H) * .93; v.k = max(v.k, lim[4]);
    const a = min(W / 2, w / 2 / v.k), b = min(H / 2, h / 2 / v.k); lim[0] = x + a; lim[1] = z + b; lim[2] = x + W - a; lim[3] = z + H - b;
    clearTimeout(this.idle); this.idle = setTimeout(() => this.rest(), 20000);
  }
  // pictures come when they are needed, and go some time after the map was closed
  pic(id) { return this.pics[id] ??= this.load(id); }
  load(id) { const p = { img: null, t: 0 }; assetImage(id === 'world' ? 'world.webp' : `map_${id}.webp`, false, id === 'world' && this.G.touch && [2048, 1366]).then(i => { p.img = i; p.t = performance.now(); }, () => { }); return p; }
  rest() { for (const id in this.pics) this.pics[id].img?.close(); this.pics = {}; }

  // ---- what lies under the city's own chart
  under(g) {
    const { map: { view: v }, o } = this, cw = g.canvas.width / g.getTransform().a, ch = g.canvas.height / g.getTransform().a, x0 = v.x - cw / 2, z0 = v.z - ch / 2, now = performance.now();
    const put = (p, x, z, w, h, a) => { // only the piece that is on the screen
      const l = max(x, x0), t = max(z, z0), r = min(x + w, x0 + cw), b = min(z + h, z0 + ch), i = p.img; if (!i || r <= l || b <= t) return;
      g.globalAlpha = a * min(1, (now - p.t) / 300); g.drawImage(i, (l - x) / w * i.width, (t - z) / h * i.height, (r - l) / w * i.width, (b - t) / h * i.height, l, t, r - l, b - t); g.globalAlpha = 1;
    };
    put(this.pic('world'), o[0], o[1], W, H, 1); if (v.k < FAR * .8) return;
    for (const l of this.others) {
      const [a, b, c, d] = l.box, X = a + l.dx, Z = b + l.dz; if (l.x - 9000 > x0 + cw || l.x + 9000 < x0 || l.z - 11000 > z0 + ch || l.z + 11000 < z0) continue;
      g.save(); g.translate(l.dx, l.dz); g.lineJoin = g.lineCap = 'round'; g.globalAlpha = smooth(.04, .08, v.k);
      for (const [road, w, line] of l.lines) { const s = max(road ? w * 1.6 : 10, 1.3 / v.k); g.lineWidth = s; g.strokeStyle = road ? '#77858d' : '#c9b48a'; g.setLineDash(road ? [] : [s * 2.6, s * 1.5]); g.stroke(line); }
      g.restore(); if (X < x0 + cw && X + c - a > x0 && Z < z0 + ch && Z + d - b > z0) put(this.pic(l.id), X, Z, c - a, d - b, smooth(.04, .08, v.k));
    }
  }
  // names of the other lands: the city from afar, its quarters from close by, places in the country always
  names(own) {
    const { k } = this.map.view; if (k < FAR) return [];
    const l = k < .12 && here.id === 'meridian' ? [[here.city, this.home.x, this.home.z, 1], ...own.filter(n => n[4])] : own.slice();
    for (const o of this.others) { if (k < .17) l.push([o.name, o.x, o.z, 1]); for (const [n, x, z, place] of o.names) if (place || k >= .17) l.push([n, x + o.dx, z + o.dz, 1, place]); }
    return l;
  }
  get home() { return this.all.find(l => l.home); }
  far(l) { const p = this.G.S.p; return apart(here.id, p.x, p.z, l.id, l.x - l.dx, l.z - l.dz); }

  // ---- what is drawn on top when one looks at the whole world: a frame like on a printed map, the cities and how far they are
  over(w, h, sel) {
    const { map, o } = this, g = map.bg, { k } = map.view, a = 1 - smooth(.035, .06, k), S = (x, z) => map.toScreen(x, z, w, h); g.save();
    if (a > 0) {
      g.globalAlpha = a; const [X0, Y0] = S(o[0], o[1]), [X1, Y1] = S(o[0] + W, o[1] + H), n = 2000 * k;
      g.fillStyle = '#0b0f12'; for (const r of [[0, 0, w, Y0], [0, Y1, w, h - Y1], [0, Y0, X0, Y1 - Y0], [X1, Y0, w - X1, Y1 - Y0]]) if (r[2] > 0 && r[3] > 0) g.fillRect(...r);
      g.strokeStyle = 'rgba(242,235,221,.07)'; g.lineWidth = 1; g.beginPath(); for (let i = 4; i < 24; i += 4) { g.moveTo(X0 + i * n, Y0); g.lineTo(X0 + i * n, Y1); } for (let i = 4; i < 16; i += 4) { g.moveTo(X0, Y0 + i * n); g.lineTo(X1, Y0 + i * n); } g.stroke();
      g.fillStyle = 'rgba(242,235,221,.8)'; for (let i = 0; i < 24; i += 2) { g.fillRect(X0 + i * n, Y0 - 6, n, 4); g.fillRect(X0 + (i + 1) * n, Y1 + 2, n, 4); } for (let i = 0; i < 16; i += 2) { g.fillRect(X0 - 6, Y0 + i * n, 4, n); g.fillRect(X1 + 2, Y0 + (i + 1) * n, 4, n); }
      g.strokeStyle = 'rgba(242,235,221,.7)'; g.strokeRect(X0 - 7.5, Y0 - 7.5, X1 - X0 + 15, Y1 - Y0 + 15); g.strokeRect(X0 - 1, Y0 - 1, X1 - X0 + 2, Y1 - Y0 + 2);
      this.rose(g, X0 + 2600 * k, Y1 - 2700 * k, clamp(1500 * k, 18, 44));
      const goal = this.all.find(l => 'city_' + l.id === sel?.id); if (goal && !goal.home) { const p = this.G.S.p, [ax, ay] = S(p.x, p.z), [bx, by] = S(goal.x, goal.z); g.strokeStyle = COL.sig; g.lineWidth = 2; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]); }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const fs = clamp(900 * k, 17, 34);
      for (const l of this.all) {
        const e = this.entry(l), [x, y] = S(l.x, l.z), Y = y + l.half * k + fs * .7, on = sel?.id === e.id, t = l.name.toUpperCase(), s = l.home ? 'You are here' : km(this.far(l));
        g.strokeStyle = 'rgba(11,15,18,.85)'; g.lineWidth = 5; g.font = `800 ${fs}px HY Display,sans-serif`; g.strokeText(t, x, Y); g.fillStyle = on ? COL.sig : COL.bone; g.fillText(t, x, Y); const b = g.measureText(t).width / 2;
        g.font = `600 ${clamp(fs * .6, 12, 17)}px HY Text,sans-serif`; g.lineWidth = 4; g.strokeText(s, x, Y + fs * .82); g.fillStyle = COL.bone; g.fillText(s, x, Y + fs * .82);
        for (const q of [-b, -b / 2, 0, b / 2, b]) map.shown?.push([e, x + q, Y]); map.shown?.push([e, x, y]);
      }
    }
    // how long a kilometre is
    { const m = 110 / k, q = 10 ** Math.floor(Math.log10(m)), s = q * (m / q >= 5 ? 5 : m / q >= 2 ? 2 : 1), L = s * k, x = this.bar?.[0] ?? 24, y = h - (this.bar?.[1] ?? 24); g.globalAlpha = .9; g.lineWidth = 4; g.strokeStyle = 'rgba(11,15,18,.8)'; const d = () => { g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x, y); g.lineTo(x + L, y); g.lineTo(x + L, y - 5); g.stroke(); }; d(); g.lineWidth = 1.6; g.strokeStyle = COL.bone; d();
      g.font = '600 12px HY Text,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const t = s < 1000 ? s + ' m' : s / 1000 + ' km'; g.lineWidth = 3; g.strokeStyle = 'rgba(11,15,18,.8)'; g.strokeText(t, x + 6, y - 5); g.fillStyle = COL.bone; g.fillText(t, x + 6, y - 5); }
    g.restore();
  }
  rose(g, x, y, r) {
    g.save(); g.translate(x, y); for (let i = 0; i < 16; i++) { const long = i % 2 === 0 ? (i % 4 === 0 ? 1 : .62) : 0; if (!long) continue; const t = i / 16 * 2 * PI; for (const s of [1, -1]) { g.save(); g.rotate(t); g.beginPath(); g.moveTo(0, -r * long); g.lineTo(s * r * .15 * long, -r * .16); g.lineTo(0, 0); g.closePath(); g.fillStyle = s > 0 ? COL.bone : '#3b464d'; g.fill(); g.restore(); } }
    g.strokeStyle = 'rgba(242,235,221,.5)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r * .8, 0, 7); g.stroke(); g.fillStyle = COL.sig; g.font = `800 ${max(12, r * .42)}px HY Display,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('N', 0, -r * 1.1); g.restore();
  }

  // ---- marks one can pick: the cities, and masts of other lands
  entry(l) { return l.entry ??= { id: 'city_' + l.id, icon: 'city', x: l.x, z: l.z, y: 0, name: l.name, sub: PLACES[l.id].line, jump: () => this.go(l) }; }
  // told by World.build() at its end
  add(list) {
    const { G } = this, all = G.save.all; for (const l of this.others) {
      const own = l.id === 'meridian' ? all.mast : all.lands?.[l.id]?.mast;
      for (const [id, n, x, z] of l.masts) { const on = G.roam || own?.[id]; list.push(on ? { id: `${l.id}_${id}`, icon: 'mast', x: x + l.dx, z: z + l.dz, y: 0, dim: true, name: `${n} mast`, sub: `${l.name}. You can go there.`, jump: () => this.go(l, id) } : { id: `${l.id}_${id}`, icon: 'mast', x: x + l.dx, z: z + l.dz, y: 0, name: `${n} mast`, sub: `${l.name}. Not synced yet.` }); }
    }
  }
  // off to another city: behind its picture everything is exchanged. mast: the id of one there, else where its story begins
  go(l, mast) { const { G } = this; G.ui.tab = 0; if (l.home) { G.setMode('play'); return G.warp(here.start, null, here.yaw); } G.audio.play('ok', { ui: 1 }); G.cross(l.id, { veil: 'plain', mast }); }

  // ---- straight to one of the cities (1 to 5, the buttons), or a look at everything (0)
  show(i) {
    const { chart } = this.G.ui, l = this.all[i], w = innerWidth, h = this.G.ui.bc.clientHeight; if (!l) { this.at = -1; return this.fly(this.o[0] + W / 2, this.o[1] + H / 2, 0); }
    this.at = i; const [a, b, c, d] = l.box; this.fly(l.x, l.z, min(w / (c - a), h / (d - b)) * .8); chart?.pick?.(this.entry(l));
  }
  fly(x, z, k) { const c = this.G.ui.chart; if (c) c.fly = { x, z, k: max(k, this.map.lim[4]) }; }
  step(d) { this.show(((this.at ?? this.all.findIndex(l => l.home)) + d + 6) % 6); } // all five, then the world, then from the start
  key(e) { const n = /^(Digit|Numpad)([0-5])$/.exec(e.code); if (n) this.show(+n[2] - 1); return !!n; }
}
