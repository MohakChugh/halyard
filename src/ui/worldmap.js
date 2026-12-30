// The giant map: all five cities on one chart. It lies under the map of the city one is in: zooming out of that one leads into the wide world, zooming in again into any other city.
// Every city can be visited from here, and so can its masts: in the story those that were synced, in Explore all of them.
// Chart of the world: tools/build-world.mjs. Streets, masts, names and roads of the cities: tools/build-maps.mjs.
import { PLACES } from '../game/cast.js';
import { here } from '../world/here.js';
import { PLACE, W, H, SIDE, LINKS } from '../world/atlas.js';
import { CHART } from '../world/chart.js';
import { COL, ICON, isles } from './map.js';
import { km } from '../game/border.js';
import { assetImage, clamp, smooth } from '../core/util.js';

const { min, max, abs, hypot, sqrt, log, cosh, sinh, tanh, floor, PI } = Math, IDS = ['carillon', 'valdorne', 'meridian', 'hanlu', 'ravipura'];
const KEEP = { way: 1, story: 1, goal: 1, city: 1 }; // signs that stay when one looks at the whole world
// names of the waters, in the measure of the world
const SEAS = [['Kite Strait', 9000, 15100], ['Bell Sea', 18900, 12700], ['Lantern Bay', 21300, 28000], ['The Quiet Sea', 45000, 8600], ['The Long Swell', 14800, 30000]];
const DARK = 'rgba(11,15,18,.85)', PALE = 'rgba(242,235,221,.7)', HD = 'px HY Display,sans-serif', TX = 'px HY Text,sans-serif';
ICON.city = ['M12 1 23 12 12 23 1 12ZM12 6 6 12l6 6 6-6Z', 'sig'];

export class WorldMap {
  constructor(G, map) {
    this.G = G; this.map = map; this.pics = {}; const b = PLACE[here.id];
    // at: the button that is lit, one of the cities or -1 for the world. hat: the cross of the gamepad. trip: the picture is on its way somewhere
    this.at = this.hat = this.trip = null;
    // the north-west corner of the world, in the measure of this land
    const o = this.o = [b.from[0] - b.at[0], b.from[1] - b.at[1]];
    this.all = IDS.map(id => this.land(id, o)); this.others = this.all.filter(l => !l.home); this.home = this.all.find(l => l.home);
    // the tunnels from one land into another: where their two mouths are, the short way from one to the other (it may run over the edge of the sheet), and whether trains use them
    this.links = LINKS.map(L => {
      const [p, q] = L.map(([id, , x, z]) => { const l = this.all.find(l => l.id === id); return { x: x + l.dx, z: z + l.dz, name: l.name }; }), short = (d, m) => d - Math.round(d / m) * m;
      return { p, q, dx: short(q.x - p.x, W), dz: short(q.z - p.z, H), rail: CHART[L[0][0]].ways.some(w => w[1] === L[0][1] && w[0] !== 'road') };
    });
    // the map of the city goes on to draw itself; the world comes in below, between and on top
    const { sheet, names, big } = map; map.lim = [0, 0, 0, 0, .01];
    map.sheet = (g, x, z, q) => {
      if (q) return sheet.call(map, g, x, z, q);
      this.under(g); const a = smooth(.03, .07, map.view.k), { base } = map; if (a <= 0) return;
      g.save(); g.globalAlpha = a; if (here.land) map.base = this.soft(); sheet.call(map, g); map.base = base; g.restore();
    };
    map.names = () => this.names(names.call(map));
    map.big = (cv, S, yaw, pois, sel, dpr) => {
      const { far } = this, { fog } = map; if (far) map.fog = null;
      big.call(map, cv, S, yaw, far ? pois.filter(p => KEEP[p.icon]) : pois, sel, dpr); map.fog = fog;
      this.over(cv.width / dpr, cv.height / dpr, sel);
    };
  }
  // One of the lands. dx, dz: where its own measure begins, seen from the present one. x, z: where somebody arrives.
  // cx, cz: the middle of the city, half: from there to its southern end
  land(id, o) {
    const { at, from } = PLACE[id], c = CHART[id], [x0, z0, x1, z1] = c.box, dx = o[0] + at[0] - from[0], dz = o[1] + at[1] - from[1];
    const lines = c.ways.filter(([kind]) => kind !== 'metro' /* the picture of the town has it */).map(([kind, , w, p]) => { const l = new Path2D(); for (let i = 0; i < p.length; i += 2) l.lineTo(p[i], p[i + 1]); return [kind === 'road', w, l]; });
    return {
      id, dx, dz, home: id === here.id, ...c, x: c.at[0] + dx, z: c.at[1] + dz,
      cx: (x0 + x1) / 2 + dx, cz: (z0 + z1) / 2 + dz, half: (z1 - z0) / 2, name: PLACES[id].name, lines };
  }

  // below this scale (pixels per metre) there are several lands on the screen, and only the cities count
  get FAR() { return this.G.touch ? .03 : .05; }
  // ---- every frame while the page is open: how far the map can be moved and zoomed out.
  // The whole chart fits beside card and buttons, and nobody gets lost next to it
  tick(w, h, dt) {
    const { map: { view: v, lim }, o: [x, z], box } = this, { chart } = this.G.ui;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.foot = [box.offsetLeft + 4, h - box.offsetTop + 14]; } // where the scale stands
    // room to leave free: left, right, above, below
    const [L, R, U, D] = this.G.touch ? [292, 22, 12, this.foot[1] - 4] : [300, 44, 18, this.foot[1] + 4], mx = v.x - x, mz = v.z - z;
    const l = this.all.find(l => { const [a, b] = PLACE[l.id].at; return mx > a && mx < a + SIDE && mz > b && mz < b + SIDE; });
    lim[4] = min((w - L - R) / W, (h - U - D) / H); v.k = clamp(v.k, lim[4], l && !l.home ? 1 : 9); // the streets of other cities are a picture, and not a very fine one
    this.swoop(dt); const { k } = v, fit = (a, b) => a < b ? [a, b] : [(a + b) / 2, (a + b) / 2];
    [lim[0], lim[2]] = fit(x + (w / 2 - L) / k, x + W - (w / 2 - R) / k); [lim[1], lim[3]] = fit(z + (h / 2 - U) / k, z + H - (h / 2 - D) / k);
    v.x = clamp(v.x, lim[0], lim[2]); v.z = clamp(v.z, lim[1], lim[3]); if (this.trip) this.trip.set = [v.x, v.z, v.k];
    const far = k < this.FAR, at = far ? -1 : this.all.indexOf(l); if (at !== this.at && !this.trip) { this.at = at; this.lit(); }
    if (this.far !== far) { this.far = far; chart.page.classList.toggle('far', far); if (!chart.sel) chart.card(); }
    clearTimeout(this.idle); this.idle = setTimeout(() => this.rest(), 20000);
  }
  // pictures come when they are needed, and go some time after the map was closed
  pic(id) { return this.pics[id] ??= this.load(id); }
  load(id) {
    const p = { img: null, t: 0 }, all = id === 'world'; // less of it on a phone
    assetImage(all ? 'world.webp' : `map_${id}.webp`, false, all && this.G.touch && [2048, 1366]).then(i => { p.img = i; p.t = performance.now(); }, () => { });
    return p;
  }
  rest() { for (const id in this.pics) this.pics[id].img?.close(); this.pics = {}; this.own = null; }
  // the chart of this land with soft edges, so that it lies on the world without a seam
  soft() {
    if (this.own) return this.own; const b = this.map.base, c = this.own = document.createElement('canvas'), g = c.getContext('2d');
    c.width = b.width; c.height = b.height; g.drawImage(b, 0, 0); g.globalCompositeOperation = 'destination-in';
    for (const [x, y] of [[c.width, 0], [0, c.height]]) {
      const f = g.createLinearGradient(0, 0, x, y); for (const [t, a] of [[0, 0], [.05, 1], [.95, 1], [1, 0]]) f.addColorStop(t, `rgba(0,0,0,${a})`);
      g.fillStyle = f; g.fillRect(0, 0, c.width, c.height);
    }
    return c;
  }

  // ---- what lies under the city's own chart
  under(g) {
    const { map: { view: v }, o } = this, s = g.getTransform().a, cw = g.canvas.width / s, ch = g.canvas.height / s, x0 = v.x - cw / 2, z0 = v.z - ch / 2;
    const now = performance.now(), near = smooth(.02, .06, v.k), put = (p, x, z, w, h) => { // only the piece that is on the screen
      const l = max(x, x0), t = max(z, z0), r = min(x + w, x0 + cw), b = min(z + h, z0 + ch), i = p.img; if (!i || r <= l || b <= t) return;
      g.globalAlpha = min(1, (now - p.t) / 300);
      g.drawImage(i, (l - x) / w * i.width, (t - z) / h * i.height, (r - l) / w * i.width, (b - t) / h * i.height, l, t, r - l, b - t); g.globalAlpha = 1;
    };
    put(this.pic('world'), o[0], o[1], W, H);
    for (const l of this.all) {
      const [a, b, c, d] = l.box, X = a + l.dx, Z = b + l.dz, in_ = (x, z, X, Z) => x < x0 + cw && X > x0 && z < z0 + ch && Z > z0;
      if (l.home && v.k > .07 || !in_(l.cx - 9000, l.cz - 11000, l.cx + 9000, l.cz + 11000)) continue;
      g.save(); g.translate(l.dx, l.dz); g.lineJoin = g.lineCap = 'round'; if (l.id === 'meridian') isles(g); g.globalAlpha = .35 + .65 * near;
      for (const [road, w, line] of l.lines) {
        const s = max(road ? w * 1.6 : 10, 1.2 / v.k); g.lineWidth = s; g.strokeStyle = road ? '#77858d' : '#c9b48a'; g.setLineDash(road ? [] : [s * 2.6, s * 1.5]); g.stroke(line);
      }
      g.restore(); if (in_(X, Z, X + c - a, Z + d - b)) put(this.pic(l.id), X, Z, c - a, d - b);
    }
    g.save(); g.beginPath(); g.rect(o[0], o[1], W, H); g.clip(); g.lineWidth = 1.6 / v.k; g.lineCap = 'butt'; g.globalAlpha = .55 + .45 * near; // as on any map: what runs below the ground is a broken line
    for (const { p, q, dx, dz, rail } of this.links) {
      g.strokeStyle = rail ? '#c9b48a' : '#a9b6bd'; g.setLineDash((rail ? [2, 4] : [7, 5]).map(n => n / v.k)); g.beginPath(); g.moveTo(p.x, p.z); g.lineTo(p.x + dx, p.z + dz);
      if (hypot(p.x + dx - q.x, p.z + dz - q.z) > 1) { g.moveTo(q.x, q.z); g.lineTo(q.x - dx, q.z - dz); } g.stroke();
    }
    g.restore();
  }
  // names of the other lands: the city from further away, its quarters from close by, places in the country always. A whole city has its name above it, inside stand too many signs
  names(own) {
    const { k } = this.map.view, { home } = this, { sel } = this.G.ui.chart, over = l => [l.name, l.cx, l.cz - l.half - 14 / k, 1]; if (this.far) return [];
    const l = k < .12 && home.id === 'meridian' ? [over(home), ...own.filter(n => n[4])] : own.map(n => n[0] === home.name ? over(home) : n);
    for (const o of this.others) {
      if (k < .17 && sel !== o.entry) l.push(over(o)); // whoever is picked has the name on the card
      for (const [n, x, z, place] of o.names) if (place || k >= .17) l.push([n, x + o.dx, z + o.dz, 1, place]);
    }
    return l;
  }
  // metres to the place where somebody arrives there, as they lie on the chart
  away(l) { const { p } = this.G.S; return hypot(l.x - p.x, l.z - p.z); }

  // ---- what is drawn on top when one looks at the whole world: a frame like on a printed map, the waters, the cities and how far they are
  over(w, h, sel) {
    const { map, o } = this, g = map.bg, { k } = map.view, F = this.FAR, a = 1 - smooth(.7 * F, .98 * F, k), S = (x, z) => map.toScreen(x, z, w, h); g.save();
    if (a > 0) {
      const [x, y] = S(o[0], o[1]), [X, Y] = S(o[0] + W, o[1] + H), { p } = this.G.S, goal = this.others.find(l => 'city_' + l.id === sel?.id);
      g.globalAlpha = a; this.frame(g, w, h, x, y, X, Y, 2000 * k); this.rose(g, x + 3300 * k, y + 4300 * k, clamp(1400 * k, 13, 40));
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.letterSpacing = '.2em'; g.fillStyle = 'rgba(128,162,184,.62)';
      if (k > .014) for (const [n, u, v] of SEAS) { g.font = `italic 500 ${clamp(620 * k, 12, 22)}${TX}`; g.fillText(n, ...S(o[0] + u, o[1] + v)); } // on a small sheet the cities need the room
      g.letterSpacing = '0px';
      if (goal) { g.strokeStyle = COL.sig; g.lineWidth = 2; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(...S(p.x, p.z)); g.lineTo(...S(goal.x, goal.z)); g.stroke(); g.setLineDash([]); }
      for (const l of this.all) this.label(g, l, sel, k, S, Y - 6);
    } else for (const { p, q, dx, dz } of this.links) { this.mouth(g, w, h, S(p.x, p.z), q.name, dx, dz); this.mouth(g, w, h, S(q.x, q.z), p.name, -dx, -dz); }
    this.scale(g, h, k); g.restore();
  }
  // a border in black and white, two kilometres each, with fine lines across the sheet and nothing outside
  frame(g, w, h, x, y, X, Y, n) {
    g.fillStyle = '#0b0f12'; for (const [a, b, c, d] of [[0, 0, w, y], [0, Y, w, h - Y], [0, y, x, Y - y], [X, y, w - X, Y - y]]) if (c > 0 && d > 0) g.fillRect(a, b, c, d);
    g.strokeStyle = 'rgba(242,235,221,.07)'; g.lineWidth = 1; g.beginPath();
    for (let i = 4; i < 24; i += 4) { g.moveTo(x + i * n, y); g.lineTo(x + i * n, Y); }
    for (let i = 4; i < 16; i += 4) { g.moveTo(x, y + i * n); g.lineTo(X, y + i * n); }
    g.stroke(); g.fillStyle = 'rgba(242,235,221,.8)';
    for (let i = 0; i < 24; i += 2) { g.fillRect(x + i * n, y - 6, n, 4); g.fillRect(x + (i + 1) * n, Y + 2, n, 4); }
    for (let i = 0; i < 16; i += 2) { g.fillRect(x - 6, y + i * n, 4, n); g.fillRect(X + 2, y + (i + 1) * n, 4, n); }
    g.strokeStyle = PALE; g.strokeRect(x - 7.5, y - 7.5, X - x + 15, Y - y + 15); g.strokeRect(x - 1, y - 1, X - x + 2, Y - y + 2);
  }
  // where a road or a railway goes into a tunnel that leads to another land: its arch, and what lies behind it, written where there is room, best on the side it leads to
  mouth(g, w, h, [x, y], name, dx, dz) {
    if (x < -9 || y < -9 || x > w + 9 || y > h + 9) return;
    g.globalAlpha = 1; g.fillStyle = '#0b0f12'; g.strokeStyle = COL.bone; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 5, y + 5); g.lineTo(x - 5, y); g.arc(x, y, 5, PI, 0); g.lineTo(x + 5, y + 5); g.closePath(); g.fill(); g.stroke();
    g.font = `600 13${TX}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = DARK; g.fillStyle = COL.bone;
    const { put, shown } = this.map, t = `${name}, ${km(hypot(dx, dz))}`, a = g.measureText(t).width / 2 + 4, b = 9, r = dx > 0 ? 1 : -1, u = dz > 0 ? 1 : -1, side = [[r, 0], [-r, 0]], over = [[0, u], [0, -u]];
    for (const [i, j] of abs(dx) > .5 * abs(dz) ? [...side, ...over] : [...over, ...side]) {
      const X = x + i * (a + 8), Y = y + j * 18; if (X - a < 4 || X + a > w - 4 || put.some(o => abs(o[0] - X) < o[2] + a && abs(o[1] - Y) < o[3] + b) || shown.some(([, p, q]) => abs(p - X) < a + 11 && abs(q - Y) < b + 11)) continue;
      put.push([X, Y, a, b]); g.strokeText(t, X, Y); g.fillText(t, X, Y); return;
    }
  }
  // the name of a city and how far it is; both can be picked like its sign. low: where the sheet ends. Who has no room below has them above
  label(g, l, sel, k, S, low) {
    const e = this.entry(l), [x, y] = S(l.cx, l.cz), fs = clamp(900 * k, 15, 34), r = l.half * k, Y = y + r + fs * 1.25 + 16 > low ? y - r - fs * 1.1 - 8 : y + r + fs * .75, t = l.name.toUpperCase(), s = l.home ? 'You are here' : km(this.away(l));
    g.strokeStyle = DARK; g.lineWidth = 5; g.font = `800 ${fs}${HD}`; g.strokeText(t, x, Y); g.fillStyle = sel?.id === e.id ? COL.sig : COL.bone; g.fillText(t, x, Y);
    const b = g.measureText(t).width / 2, z = Y + fs * .5 + 8; for (const q of [-b, -b / 2, 0, b / 2, b]) this.map.shown.push([e, x + q, Y + fs * .3]);
    g.font = `600 ${clamp(fs * .6, 12, 17)}${TX}`; g.lineWidth = 4; g.strokeText(s, x, z); g.fillStyle = COL.bone; g.fillText(s, x, z);
  }
  // how long a kilometre is
  scale(g, h, k) {
    const m = 110 / k, q = 10 ** floor(Math.log10(m)), s = q * (m / q >= 5 ? 5 : m / q >= 2 ? 2 : 1), x = this.foot[0], X = x + s * k, y = h - this.foot[1], t = s < 1000 ? s + ' m' : s / 1000 + ' km';
    g.globalAlpha = .9; for (const [c, w] of [[DARK, 4], [COL.bone, 1.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x, y); g.lineTo(X, y); g.lineTo(X, y - 5); g.stroke(); }
    g.font = `600 12${TX}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineWidth = 3; g.strokeStyle = DARK; g.strokeText(t, x + 6, y - 5); g.fillStyle = COL.bone; g.fillText(t, x + 6, y - 5);
  }
  // where north is
  rose(g, x, y, r) {
    g.save(); g.translate(x, y);
    for (let i = 0; i < 8; i++) for (const s of [1, -1]) {
      const l = i % 2 ? .62 : 1; g.save(); g.rotate(i / 4 * PI); g.beginPath(); g.moveTo(0, -r * l); g.lineTo(s * r * .15 * l, -r * .16); g.lineTo(0, 0); g.closePath();
      g.fillStyle = s > 0 ? COL.bone : '#3b464d'; g.fill(); g.restore();
    }
    g.strokeStyle = 'rgba(242,235,221,.5)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r * .8, 0, 7); g.stroke();
    g.fillStyle = COL.sig; g.font = `800 ${max(12, r * .42)}${HD}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('N', 0, -r * 1.1); g.restore();
  }

  // ---- signs one can pick: the cities, and masts of other lands
  entry(l) {
    return l.entry ??= { id: 'city_' + l.id, icon: 'city', x: l.x, z: l.z, y: 0, name: l.name, sub: l.home ? 'This is where you are.' : PLACES[l.id].line, jump: () => this.go(l) };
  }
  // told by World.build() at its end
  add(list) {
    const { G } = this, all = G.save.all;
    for (const l of this.others) {
      const own = l.id === 'meridian' ? all.mast : all.lands?.[l.id]?.mast; list.push(this.entry(l));
      for (const [id, n, x, z] of l.masts) {
        const on = G.roam || own?.[id], p = { id: `${l.id}_${id}`, icon: 'mast', x: x + l.dx, z: z + l.dz, y: 0, dim: on, name: `${n} mast`, sub: `${l.name}. ${on ? 'You can go there.' : 'Not synced yet.'}` };
        p.jump = on ? () => this.go(l, id) : null; list.push(p);
      }
    }
  }
  // Off to another city: behind its picture everything is exchanged. mast: the id of one there, else where its story begins. The marker goes along
  async go(l, mast) {
    const { G } = this; G.ui.tab = 0; if (l.home) { G.setMode('play'); return G.warp(here.start, null, here.yaw); }
    G.audio.play('ok', { ui: 1 }); if (await G.cross(l.id, { veil: 'plain', mast, way: G.border.way() }) !== false) return;
    G.setMode('play'); G.ui.toast(`${l.name} is not on this device yet`, 'Not today');
  }

  // ---- straight to one of the cities (1 to 5, the buttons), or a look at everything (0)
  mount(chart) {
    const b = this.box = document.createElement('div'); b.id = 'wmc'; this.w = 0; this.far = null; chart.page.append(b);
    b.innerHTML = this.all.map((l, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd><span>${l.name}</span></button>`).join('') + '<button data-i="-1"><kbd>0</kbd><span>World</span></button>';
    b.onclick = e => { const q = e.target.closest('button'); if (q) { q.blur(); this.show(+q.dataset.i); } };
  }
  lit() { for (const q of this.box.children) q.classList.toggle('on', +q.dataset.i === this.at); }
  // keyed: somebody plays with keys or a gamepad, so the card says which one goes there
  show(i, keyed) {
    const { chart: c } = this.G.ui, { lim } = this.map, l = this.all[i]; if (!this.w) this.tick(c.w, c.page.clientHeight, 0); /* a key came before the first picture */ this.at = l ? i : -1; this.lit(); if (l) this.G.ahead?.(l.id, 1); c.blip(); c.fly = null; c.aim = false;
    c.sel = l && !l.home ? this.entry(l) : null; c.held = c.sel ? keyed ? 2 : 1 : 0; c.said = 0; c.card(); if (!l) return this.fly(this.o[0] + W / 2, this.o[1] + H / 2, lim[4]);
    const [x0, z0, x1, z1] = l.box; this.fly(l.cx, l.cz, max(1.1 * this.FAR /* the longest city in a small window */, min((this.w - 60) / (x1 - x0), (this.h - 90) / (z1 - z0)) * .92));
  }
  // The way there: out until both places are in the picture, across, and in again. The path is the one of van Wijk and Nuij, "Smooth and efficient zooming and panning"
  fly(x, z, k) {
    const { view: v } = this.map, { x: X, z: Z } = v, w = this.w, a = w / v.k, b = w / k, d = max(1, hypot(x - X, z - Z)), q = 1.3, Q = q * q;
    const r = (p, s) => { const c = (b * b - a * a + s * Q * Q * d * d) / (2 * p * Q * d); return log(sqrt(c * c + 1) - c); }, r0 = r(a, 1), S = (r(b, -1) - r0) / q, c0 = cosh(r0);
    const at = s => { const g = q * s * S + r0, u = a / Q * (c0 * tanh(g) - sinh(r0)) / d; return [X + (x - X) * u, Z + (z - Z) * u, w * cosh(g) / a / c0]; };
    this.trip = { t: 0, T: clamp(S * .3, .3, 1.5), set: [X, Z, v.k], at };
  }
  // one step on that way. Somebody who takes hold of the map ends it
  swoop(dt) {
    const { trip: t, map: { view: v } } = this; if (!t) return;
    if ([v.x, v.z, v.k].some((n, i) => abs(n - t.set[i]) > 1e-6 * abs(n) + 1e-9)) { this.trip = null; return; }
    t.t += dt / t.T; [v.x, v.z, v.k] = t.at(smooth(0, 1, t.t)); if (t.t >= 1) this.trip = null;
  }
  // all five one after the other, then the world, then from the start
  step(d) { this.show((this.at + 1 + d + 6) % 6 - 1, true); }
  key(e) { const n = !e.repeat && /^(Digit|Numpad)([0-5])$/.exec(e.code); if (n) this.show(+n[2] - 1, true); return !!n; }
  pad({ buttons: b }) { const d = b[15]?.pressed || b[13]?.pressed ? 1 : b[14]?.pressed || b[12]?.pressed ? -1 : 0; if (d && d !== this.hat) this.step(d); this.hat = d; }
}
