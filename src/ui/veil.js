// What is on the screen while one land makes room for the next: clouds, fog at sea, a tunnel, or a picture of the place ahead.
// All of it moves by transform and opacity alone. Such movement goes on evenly while the page is busy building a city.
// show(kind, text) covers the screen and is done once nothing else can be seen, progress(0..1, text) says how far it is, hide() clears it again
import { PLACES } from '../game/cast.js';
import { picture } from './pick.js';
import { assetImage, clamp, lerp, smooth, rng } from '../core/util.js';

const { sin, cos, max, min, abs, round, hypot, PI } = Math, PUFF = 512, OPEN = 1200, LATE = .8; // LATE: seconds until the end of a tunnel has come near, see #veil.out in index.html
// tunnels of each land: walls below and above, their colours, and the light of the lamps
const BORE = { hanlu: ['facadeTile', 'concrete', [205, 226, 218], [176, 180, 178], [.88, 1, 1.02]], carillon: ['ashlar', 'brickMix', [138, 128, 114], [150, 128, 112], [1, .66, .32]], valdorne: ['granite', 'concrete', [160, 158, 152], [172, 170, 164], [1, .84, .60]], ravipura: ['sandstone', 'concrete', [214, 176, 142], [214, 200, 176], [1, .78, .48]], meridian: ['facadeTile', 'concrete', [236, 226, 204], [196, 190, 176], [1, .88, .66]] };
const el = (tag, cls = '') => Object.assign(document.createElement(tag), { className: cls });
const rgb = (c, k = 1, add = 0) => c.map(v => round(clamp(v * k + add, 0, 255))), css = c => `rgb(${c.join()})`;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export class Veil {
  constructor(G, root) {
    this.G = G; this.on = false; this.k = 0;
    this.el = el('div'); this.el.id = 'veil'; this.el.setAttribute('role', 'status');
    this.el.innerHTML = '<div class="sky"></div><div class="vt"><h1 class="hd"></h1><p></p><u><b></b></u><i></i></div>';
    [this.sky, this.words] = this.el.children; [this.name, this.line, this.bar, this.note] = this.words.children;
    root.append(this.el);
  }
  // The picture with the four clouds (tools/build-clouds.mjs). The bank at the border shows the same ones
  clouds() { return this.pic ??= assetImage('clouds.webp'); }
  // Fetched and cut up when a border comes near. Of every cloud one picture says how light it is in each point, another how thick; colours come later
  ready() { return this.got ??= this.clouds().then(i => this.cut(i)).catch(() => { this.got = this.pic = null; }); }
  async cut(img) {
    this.light = []; this.thick = [];
    for (let n = 0; n < 4; n++) {
      const [a, b] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: PUFF, height: PUFF }).getContext('2d')), h = img.width / 2;
      b.drawImage(img, n % 2 * h, (n >> 1) * h, h, h, 0, 0, PUFF, PUFF); const im = b.getImageData(0, 0, PUFF, PUFF), p = im.data, o = a.createImageData(PUFF, PUFF), q = o.data;
      for (let i = 0; i < p.length; i += 4) { q[i] = q[i + 1] = q[i + 2] = min(255, (p[i] * p[i] * .74 + p[i + 1] * p[i + 1] * .52) / 255); q[i + 3] = 255; } // sun and sky
      a.putImageData(o, 0, 0); this.light.push(a.canvas); this.thick.push(b.canvas); await new Promise(r => setTimeout(r, 40)); // a little at a time: the game goes on
    }
  }

  // The colours of the picture on the screen, top, middle and bottom, so that the veil grows out of the haze that is there already
  tones() {
    const night = this.G.U?.uNight.value ?? 0, was = [[176, 192, 208], [196, 204, 210], [150, 160, 168]].map(c => mix(c, rgb(c, .13, 4), night));
    const c = this.eye ??= Object.assign(document.createElement('canvas'), { width: 6, height: 6 }), g = c.getContext('2d', { willReadFrequently: true });
    try {
      g.clearRect(0, 0, 6, 6); g.drawImage(this.G.P.r.domElement, 0, 0, 6, 6);
      const p = g.getImageData(0, 0, 6, 6).data;
      if (p[3] > 250) return [0, 2, 4].map((y, i) => [0, 1, 2].map(k => { let s = 0; for (let x = 0; x < 12; x++) s += p[(y * 6 + x) * 4 + k]; return lerp(s / 12, was[i][k], .45); }));
    } catch { /* no picture yet: the colours of the hour will do */ }
    return was;
  }
  // One of the clouds in the colours of the moment
  dye(n, tone, cls = '') {
    const c = el('canvas', cls), g = c.getContext('2d'), a = rgb(tone, 1.2, 10), b = rgb(tone, .7), q = this.small ? 384 : PUFF, op = (o, f) => { g.globalCompositeOperation = o; f(); }; c.width = c.height = q; n %= 4;
    const fill = v => { g.fillStyle = css(v); g.fillRect(0, 0, q, q); }; fill(a.map((v, i) => v - b[i])); op('multiply', () => g.drawImage(this.light[n], 0, 0, q, q));
    op('lighter', () => fill(b)); op('destination-in', () => g.drawImage(this.thick[n], 0, 0, q, q)); return c;
  }

  // ---- what each kind looks like. It is given the three colours and how long one round takes
  // one flies through a heap of clouds: they come up from far away and pass on all sides
  cloud([top, mid, low], s, _, flat = 1) {
    const R = rng(7), n = this.small ? 8 : 12;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + R(), r = 26 + 46 * R(), y = sin(a) * r * .62 * flat, c = this.dye(i, mix(y < 0 ? top : low, mid, .5), 'puff'), S = c.style, turn = `${R() < .5 ? -1 : 1},${flat < 1 ? .5 : 1}`;
      for (const [k, v] of [['--x', cos(a) * r + 'vmax'], ['--y', y + 'vmax'], ['--f', turn], ['--o', .82 + .16 * R()]]) S.setProperty(k, v);
      S.animationDelay = -(i + .5 * R()) / n * s + 's'; this.sky.append(c);
    }
  }
  // sea fog: it comes slowly, lies low and wide, and long banks of it drift across
  fog(tones, s) {
    this.cloud(tones, s * 3, 0, .5); this.el.style.setProperty('--s', s * 3 + 's'); const R = rng(3), Q = 256;
    for (let i = 0; i < 3; i++) {
      const c = el('canvas', 'bank'), g = c.getContext('2d'), one = [2, 3].map(k => this.dye(k, mix(tones[1], tones[2], i * .25))); c.width = 1024; c.height = Q;
      for (let k = 0; k < 14; k++) { const w = 330 + 150 * R(), x = R() * 512, y = -40 + R() * 70; for (const q of [-512, 0, 512, 1024]) g.drawImage(one[k & 1], x + q - w / 2, y, w, w * .7); }
      Object.assign(c.style, { width: '260vmax', height: '65vmax', left: 0, top: `calc(${34 + i * 13}% - 20vmax)`, animationDuration: 60 - i * 14 + 's', animationDelay: -i * 9 + 's', opacity: .5 });
      this.sky.append(c);
    }
  }
  // A tunnel: road, walls and vault as strips of canvas that lie in depth, all with the pictures of the surfaces of the game. Everything repeats from lamp to lamp, so it comes nearer by that much, again and again.
  // look: the walls below and above, the light of the lamps; metres everywhere, as in world/tunnel.js
  async tunnel(_, s, { rail, from }) {
    const turn = this.turn, [low, high, tint, tone, lamp] = BORE[from] ?? BORE.meridian, pics = await Promise.all([low, high, rail ? 'gravel' : 'asphaltFine'].map(n => assetImage(n + '_c.webp').catch(() => null))); if (this.turn !== turn || !this.on) return;
    const small = this.small, w = rail ? 4.9 : 5.2, h = w - .7, U = small ? 32 : 60, Z = small ? 14 : 24, GAP = 12, N = 8, vm = max(innerWidth, innerHeight) / 100, m = 8 * vm, eye = rail ? [1.6, 2.7] : [h * .5, 2.1];
    const V = 13, bow = i => PI - PI * i / V, at = t => [cos(t) * w, 3.4 + sin(t) * 3.1], L = at(.585), pts = [[-w, 0], ...Array.from({ length: V + 1 }, (_, i) => at(bow(i))), [w, 0]], strips = pts.slice(1).map((b, i) => [pts[i], b]);
    // how much light the lamps leave at a place that looks towards nx, ny
    const lit = (x, y, z, nx, ny) => { let e = .035; for (const q of [-1, 1]) for (let i = -2; i < 3; i++) { const a = q * L[0] * .95 - x, b = L[1] - .15 - y, c = (i + .5) * GAP - z, r = a * a + b * b + c * c + .3, k = (a * nx + b * ny) / hypot(a, b, c); if (k > 0) e += k / r; } return e; };
    const tube = el('div', 'tube'), lay = (c, [x0, y0], [x1, y1]) => { const l = hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l; Object.assign(c.style, { width: l * m + 1.5 + 'px' /* over the edge of the next one */, height: N * GAP * m + 'px', transform: `matrix3d(${ux},${-uy},0,0,0,0,-1,0,${uy},${ux},0,0,${(x0 - eye[0]) * m},${(eye[1] - y0) * m},${72 * vm + GAP * m},1)` }); tube.append(c); };
    // one strip from a to b: draw(g) paints one stretch between two lamps, in metres; then the light goes over it. n: which one of the vault it is, as light runs round that without corners
    const strip = (a, b, draw, n) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]), W = max(8, round(l * U)), H = GAP * Z, one = el('canvas'), g = one.getContext('2d'), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, side = (0 - (a[0] + b[0]) / 2) * nx + (3 - (a[1] + b[1]) / 2) * ny > 0 ? 1 : -1; one.width = W; one.height = H;
      g.save(); g.scale(U, Z); draw(g, l); g.restore();
      const t = el('canvas'), q = t.getContext('2d'), A = max(2, round(l * 4)), B = 36, im = q.createImageData(A, B); t.width = A; t.height = B; for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = (i + .5) / A, t = n && bow(n - 1 + k), c = n && hypot(cos(t) / w, sin(t) / 3.1), e = lit(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (j + .5) / B * GAP, n ? -cos(t) / w / c : nx * side, n ? -sin(t) / 3.1 / c : ny * side), o = (j * A + i) * 4; for (let c = 0; c < 3; c++) im.data[o + c] = 255 * (1 - Math.exp(-e * lamp[c] * 11)); im.data[o + 3] = 255; } q.putImageData(im, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.drawImage(t, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
      const c = el('canvas'), f = c.getContext('2d'); c.width = W; c.height = H * N; for (let i = 0; i < N; i++) f.drawImage(one, 0, i * H); lay(c, a, b); return [f, H];
    };
    const fill = (g, pic, l, col, size = 2.4, off = 0) => { g.fillStyle = css(col); if (!pic) { g.fillRect(0, 0, l, GAP); return; } for (let x = -(off % size); x < l; x += size) for (let z = 0; z < GAP; z += size) g.drawImage(pic, x, z, size, size); g.globalCompositeOperation = 'multiply'; g.fillRect(0, 0, l, GAP); g.globalCompositeOperation = 'source-over'; };
    const dark = (g, a, x, z, W, H) => { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(x, z, W, H); }, R = rng(5); let run = 0;
    strips.forEach(([a, b], i) => {
      const wall = i === 0 || i === strips.length - 1, up = i === 0; strip(a, b, (g, l) => {
        fill(g, wall ? pics[0] : pics[1], l, wall ? tint : tone, 2.4, wall ? 0 : run); if (!wall) run += l; const y = v => up ? v : l - v;
        // slabs, or courses of stone
        if (!wall || low === 'facadeTile') for (const z of [0, 4, 8]) dark(g, .5, 0, z, l, .09);
        else for (let v = 0, n = 0; v < l; v += .4, n++) { for (let z = n % 2 * .4; z < GAP; z += .8) { dark(g, .34 * R(), min(y(v), y(v + .4)), z, .4, .8); dark(g, .55, min(y(v), y(v + .4)), z, .4, .055); } dark(g, .6, min(y(v), y(v + .035)), 0, .035, GAP); }
        // water has run down here and there; at its foot a wall is dirty; the cables lie in a tray at three metres
        for (let k = 0; k < 5; k++) { const z = R() * GAP; dark(g, .10 + .16 * R(), 0, z, l, .10 + .35 * R()); } if (wall) { for (let k = 0; k < 7; k++) dark(g, .09, min(y(0), y(.16 * k)), 0, .16 * k, GAP); dark(g, .82, min(y(3.02), y(3.16)), 0, .14, GAP); dark(g, .35, min(y(2.8), y(3.02)), 0, .22, GAP); }
      }, wall ? 0 : i);
    });
    const [f, H] = strip([-w, 0], [w, 0], (g, l) => {
      fill(g, pics[2], l, rail ? [150, 140, 128] : [120, 120, 122], 2.6); for (const x of [0, l - .7]) { g.fillStyle = '#8f8b84'; g.fillRect(x, 0, .7, GAP); for (let z = 0; z < GAP; z++) dark(g, .55, x, z, .7, .05); dark(g, .7, x ? x - .05 : .66, 0, .09, GAP); }
      if (rail) { for (let z = .3; z < GAP; z += .6) { g.fillStyle = '#6b6156'; g.fillRect(w + 1.6 - 1.3, z, 2.6, .26); } for (const q of [-.72, .72]) { dark(g, .5, w + 1.6 + q - .12, 0, .24, GAP); g.fillStyle = '#d8d4cc'; g.fillRect(w + 1.6 + q - .035, 0, .07, GAP); } }
      else { g.fillStyle = '#e9e6dc'; for (const z of [0, 6]) g.fillRect(w - .07, z, .14, 3.4); for (const x of [.95, l - 1.07]) g.fillRect(x, 0, .12, GAP); for (const q of [-1, 1]) for (const t of [-.8, .8]) dark(g, .10, w + q * h * .5 + t - .25, 0, .5, GAP); }
    });
    // the lamps shine back from the worn road; their own glass, and the glow around it
    f.globalCompositeOperation = 'lighter'; for (let i = 0; i < N; i++) for (const q of [-1, 1]) { const x = (w + q * w * .62) * U, z = (i + .5) * H, k = f.createRadialGradient(0, 0, 0, 0, 0, 1); k.addColorStop(0, `rgba(${rgb(lamp, 90).join()},.75)`); k.addColorStop(1, 'rgba(0,0,0,0)'); f.save(); f.translate(x, z); f.scale(.5 * U, H * .62); f.fillStyle = k; f.fillRect(-1, -1, 2, 2); f.restore(); }
    for (let i = 0; i < N; i++) for (const q of [-1, 1]) { const b = el('b', 'lamp'), z = 72 * vm + GAP * m - (i + .5) * GAP * m, r = 1.5 * m; Object.assign(b.style, { width: 2 * r + 'px', height: 2 * r + 'px', transform: `translate3d(${(q * L[0] * .95 - eye[0]) * m - r}px,${(eye[1] - L[1] + .15) * m - r}px,${z}px)`, background: `radial-gradient(circle,#fff 0 4%,rgba(${rgb(lamp, 255).join()},.75) 7%,rgba(${rgb(lamp, 230).join()},.22) 22%,transparent 62%)` }); tube.append(b); }
    tube.style.setProperty('--gap', GAP * m + 'px'); this.stand = [...eye, w]; this.sky.append(tube, el('div', 'gloom'), this.exit(w, h, eye));
  }
  // The end of the tunnel, for the moment when the screen clears: the arch with the open air in it, brighter than the eye can take, and its light on walls and road, less the further in they are.
  // w: half the width between the walls, h: of the road, eye: where one is in it. In metres; the vanishing point is the middle of the picture, and a place t times nearer than the exit lies t times further out
  exit(w, h, [ex, ey]) {
    const Q = this.small ? 360 : 640, S = 18, night = this.G.U?.uNight.value ?? 0, c = el('canvas', 'end'), g = c.getContext('2d'), day = v => css(rgb(mix(v, [v[0] * .07, v[1] * .10, v[2] * .17], night))), glow = (a, t = 1) => { g.fillStyle = `rgba(${rgb(mix([255, 246, 230], [70, 88, 128], night)).join()},${a * (1 - .5 * night)})`; arch(t); g.fill(); };
    const arch = t => { g.beginPath(); g.moveTo((-w - ex) * t, ey * t); g.ellipse(-ex * t, (ey - 3.4) * t, w * t, 3.1 * t, 0, PI, 2 * PI); g.lineTo((w - ex) * t, ey * t); g.closePath(); };
    c.width = c.height = Q; g.setTransform(Q / 2 / S, 0, 0, Q / 2 / S, Q / 2, Q / 2); for (let t = 3.4; t > 1; t -= .06) glow(.010 / (t - .82) ** 1.5, t);
    g.save(); arch(1); g.clip(); const air = g.createLinearGradient(0, ey - 6.5, 0, ey); for (const [o, v] of [[0, [226, 238, 248]], [.55, [250, 250, 246]], [.64, [252, 249, 240]], [.66, [196, 206, 204]], [.677, [188, 198, 184]], [.69, [206, 208, 184]], [1, [222, 220, 200]]]) air.addColorStop(o, day(v)); g.fillStyle = air; g.fillRect(-S, -S, 2 * S, 2 * S);
    g.fillStyle = day([232, 230, 224]); g.beginPath(); g.moveTo(-.1, 0); g.lineTo(-h - ex, ey); g.lineTo(h - ex, ey); g.lineTo(.1, 0); g.fill(); g.restore();
    // it dazzles: the edge of the arch melts in its own light
    g.globalCompositeOperation = 'lighter'; g.shadowColor = `rgba(${rgb(mix([255, 250, 240], [60, 78, 118], night)).join()},.9)`; for (const b of [.012, .05]) { g.shadowBlur = Q * b; glow(.16); } return c;
  }
  // the picture of the place, slowly coming nearer
  plain(_, s, id) { const im = el('img'); im.alt = ''; this.sky.append(im, el('div', 'dim')); picture(`pick_${id}.webp`).then(u => { im.src = u; return im.decode(); }).then(() => im.classList.add('in'), () => { }); }

  // text: the id of a land, or any words. fast: metres a second, for clouds and lamps that pass as quickly. o.now: at once, for a page that starts with it; o.rail: a tunnel for trains, o.from: in which land it begins
  show(kind, text = '', fast = 40, o = {}) {
    const P = PLACES[text]; this.name.textContent = P?.name ?? text; this.line.textContent = P?.line ?? '';
    if (this.on) return this.shut;
    this.on = true; this.to = P ? text : null; clearTimeout(this.gone); this.small = !!this.G.touch; this.progress(0, '');
    const tones = this.tones(), s = clamp(150 / max(20, fast), 1.6, 5), [t, m, l] = tones.map(c => css(rgb(c)));
    this.stand = null; for (const n of ['--dx', '--dy', '--z']) this.sky.style.removeProperty(n); this.sky.replaceChildren(); this.sky.style.background = kind === 'tunnel' ? '#050505' : `linear-gradient(${t},${m} 48%,${l})`; this.el.dataset.k = kind; this.el.style.setProperty('--s', s + 's');
    const dark = kind === 'cloud' || kind === 'fog' ? smooth(120, 165, tones[1][0] * .3 + tones[1][1] * .59 + tones[1][2] * .11) > .5 : false; this.el.classList.toggle('ink', dark);
    const draw = () => this[kind](tones, s, kind === 'plain' ? text : o), turn = this.turn = (this.turn ?? 0) + 1;
    if (kind === 'cloud' || kind === 'fog') this.ready().then(() => { if (this.on && this.turn === turn && this.got) draw(); }); else draw();
    this.el.classList.remove('out'); this.el.classList.toggle('now', !!o.now); void this.el.offsetWidth; this.el.classList.add('on');
    return this.shut = new Promise(r => setTimeout(r, o.now ? 60 : 700));
  }
  progress(k, text) { this.k = k = k ? max(this.k, clamp(k)) : 0; this.bar.firstChild.style.transform = `scaleX(${k})`; this.bar.classList.toggle('run', k > 0); if (text !== undefined) this.note.textContent = text; }
  // The light at the end grows until it lies over the mouth one comes out of, and the whole tunnel turns along with it. What counts is where that mouth will be when this picture fades
  aim(g, v) {
    const { camera: c } = this.G.P, p = c.position.clone().set(g.x - g.tx * v * LATE, g.y, g.z - g.tz * v * LATE).applyMatrix4(c.matrixWorldInverse), k = c.projectionMatrix.elements[5] * innerHeight / -2 / p.z /* pixels to a metre there */, [ex, ey, w] = this.stand, S = this.sky.style;
    const x = (p.x + ex) * k, y = innerHeight * .04 - (p.y + ey) * k, on = p.z < -4 && abs(x) < innerWidth * .15 && abs(y) < innerHeight * .2; // otherwise somebody looks elsewhere
    S.setProperty('--dx', on ? x + 'px' : '0px'); S.setProperty('--dy', on ? y + 'px' : '0px'); S.setProperty('--z', on ? k * 36 / .46 / max(innerWidth, innerHeight) / 1.3 * (g.h + .7) / w : 0);
  }
  // Whoever still has something to put right behind it sets `hold` and calls hide() when that is done. g: the mouth of the tunnel one comes out of, v: how fast somebody comes towards it
  hide(g, v = 0) {
    if (!this.on || this.hold) return; if (g && this.stand) this.aim(g, v); this.on = false; this.el.classList.remove('now'); this.el.classList.add('out'); this.el.classList.remove('on');
    // away with it once nobody can see it any more. On a slow device the first picture comes late, and the fading begins with that
    const clear = () => { if (+getComputedStyle(this.el).opacity) this.gone = setTimeout(clear, 200); else { this.sky.replaceChildren(); this.el.classList.remove('out'); } }; this.gone = setTimeout(clear, OPEN + 250);
  }
}
