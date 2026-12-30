// What is on the screen while one land makes room for the next: clouds, fog at sea, a tunnel, or a picture of the place ahead.
// All of it moves by transform and opacity alone. Such movement goes on evenly while the page is busy building a city.
// show(kind, text) covers the screen and is done once nothing else can be seen, progress(0..1, text) says how far it is, hide() clears it again
import { PLACES } from '../game/cast.js';
import { picture } from './pick.js';
import { assetImage, clamp, lerp, smooth, rng } from '../core/util.js';

const { sin, cos, max, min, round, hypot, PI } = Math, PUFF = 512, OPEN = 1200;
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
  // a vault with two rows of lamps. The walls stand still, ribs and lamps come nearer one after the other; the way out is a light in the middle
  tunnel(tones, s, rail) {
    const night = this.G.U?.uNight.value ?? 0, end = css(rgb(mix([246, 236, 214], [52, 62, 82], night))), n = this.small ? 7 : 9, N = 512, X = N / 2, Y = N * .47, r = N * .4, deck = .82, side = .78;
    const one = el('canvas'), g = one.getContext('2d'), arch = k => { g.beginPath(); g.moveTo(X - k * r, Y + deck * r); g.lineTo(X - k * r, Y); g.arc(X, Y, k * r, PI, 0); g.lineTo(X + k * r, Y + deck * r); }; one.width = one.height = N;
    this.sky.append(this.walls(deck, side, rail)); this.sky.style.background = '#0b0a09';
    g.lineWidth = 17; g.strokeStyle = '#3b352e'; arch(1.02); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#a08d72'; arch(.985); g.stroke();
    for (const q of [-1, 1]) {
      const a = -PI / 2 + q * side, x = X + cos(a) * r * .97, y = Y + sin(a) * r * .97, glow = g.createRadialGradient(x, y, 0, x, y, 100);
      glow.addColorStop(0, 'rgba(255,226,170,.95)'); glow.addColorStop(.1, 'rgba(255,196,116,.55)'); glow.addColorStop(.4, 'rgba(255,170,90,.18)'); glow.addColorStop(1, 'rgba(255,170,90,0)');
      g.fillStyle = glow; g.fillRect(x - 100, y - 100, 200, 200); g.save(); g.translate(x, y); g.rotate(a + PI / 2); g.fillStyle = '#fff2d6'; g.fillRect(-17, -4, 34, 9); g.restore();
    }
    const y = Y + deck * r;
    if (rail) { g.fillStyle = '#2f2821'; g.fillRect(X - 84, y - 2, 168, 12); }
    else { g.fillStyle = '#e9dfc9'; g.beginPath(); g.moveTo(X - 4, y - 14); g.lineTo(X + 4, y - 14); g.lineTo(X + 9, y + 24); g.lineTo(X - 9, y + 24); g.fill(); }
    const spot = el('b', 'end'); spot.style.background = `radial-gradient(circle,${end} 0 30%,rgba(255,232,190,.3) 40%,rgba(255,232,190,0) 70%)`; this.sky.append(spot);
    for (let i = 0; i < n; i++) { const c = el('canvas', 'rib'); c.width = c.height = N; c.getContext('2d').drawImage(one, 0, 0); c.style.animationDelay = -i / n * s + 's'; c.style.transform = `scale(${.08 * 1.75 ** i})`; this.sky.append(c); }
  }
  // the lining of the tunnel as it is seen from its middle: for every point of the picture, where the look meets the vault, how far away that is and how much light the lamps leave there
  walls(deck, side, rail) {
    const c = el('canvas', 'wall'), n = this.small ? 384 : 512, g = c.getContext('2d'), im = g.createImageData(n, n), p = im.data, line = (e, w, px) => smooth(w + px, w, e); c.width = c.height = n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = (i + .5) / n * 2 - 1, v = (j + .5) / n * 2 - 1, d = hypot(u, v), a = Math.atan2(Math.abs(u), -v), wall = v > 0 ? d / Math.abs(u) : 1, road = v > 0 ? deck * d / v : 9, R = min(wall, road), z = R / d, px = 3 / n * z, x = Math.abs(u * z);
      let l, col = [176, 158, 132];
      if (road < wall) {
        l = .15 + .12 * Math.exp(-x * x * 2.5) + (rail ? 0 : .1 * smooth(.78, .82, x)); col = [120, 114, 106]; const w = rail ? line(Math.abs(x - .27), .012, px) : line(Math.abs(x - .7), .014, px);
        l = lerp(l, .55, w); col = mix(col, rail ? [210, 206, 198] : [226, 214, 188], w);
      } else {
        const q = a * 3.4, low = smooth(1.62, 1.64, a); l = .12 + .5 * Math.exp(-((a - side) ** 2) * 5) + .07 * low; col = mix(col, [196, 188, 172], low);
        l *= 1 - .45 * line(Math.abs(q - round(q)) / 3.4, .004, 3 / n / d) - .3 * line(Math.abs(a - 1.63), .01, 3 / n / d);
      }
      l *= .15 + .85 * smooth(.75, 2.2, z); const k = (j * n + i) * 4, air = .8 * (1 - Math.exp(-z * .05)); for (let q = 0; q < 3; q++) p[k + q] = min(255, lerp(col[q] * l, [250, 214, 158][q], air)); p[k + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }
  // the picture of the place, slowly coming nearer
  plain(_, s, id) { const im = el('img'); im.alt = ''; this.sky.append(im, el('div', 'dim')); picture(`pick_${id}.webp`).then(u => { im.src = u; return im.decode(); }).then(() => im.classList.add('in'), () => { }); }

  // text: the id of a land, or any words. fast: metres a second, for clouds and lamps that pass as quickly. o.now: at once, for a page that starts with it; o.rail: a tunnel for trains
  show(kind, text = '', fast = 40, o = {}) {
    const P = PLACES[text]; this.name.textContent = P?.name ?? text; this.line.textContent = P?.line ?? '';
    if (this.on) return this.shut;
    this.on = true; this.to = P ? text : null; clearTimeout(this.gone); this.small = !!this.G.touch; this.progress(0, '');
    const tones = this.tones(), s = clamp(150 / max(20, fast), 1.6, 5), [t, m, l] = tones.map(c => css(rgb(c)));
    this.sky.replaceChildren(); this.sky.style.background = `linear-gradient(${t},${m} 48%,${l})`; this.el.dataset.k = kind; this.el.style.setProperty('--s', s + 's');
    const dark = kind === 'cloud' || kind === 'fog' ? smooth(120, 165, tones[1][0] * .3 + tones[1][1] * .59 + tones[1][2] * .11) > .5 : false; this.el.classList.toggle('ink', dark);
    const draw = () => this[kind](tones, s, kind === 'plain' ? text : o.rail), turn = this.turn = (this.turn ?? 0) + 1;
    if (kind === 'cloud' || kind === 'fog') this.ready().then(() => { if (this.on && this.turn === turn && this.got) draw(); }); else draw();
    this.el.classList.remove('out'); this.el.classList.toggle('now', !!o.now); void this.el.offsetWidth; this.el.classList.add('on');
    return this.shut = new Promise(r => setTimeout(r, o.now ? 60 : 700));
  }
  progress(k, text) { this.k = k = k ? max(this.k, clamp(k)) : 0; this.bar.firstChild.style.transform = `scaleX(${k})`; this.bar.classList.toggle('run', k > 0); if (text !== undefined) this.note.textContent = text; }
  // Whoever still has something to put right behind it sets `hold` and calls hide() when that is done
  hide() {
    if (!this.on || this.hold) return; this.on = false; this.el.classList.remove('now'); this.el.classList.add('out'); this.el.classList.remove('on');
    this.gone = setTimeout(() => { this.sky.replaceChildren(); this.el.classList.remove('out'); }, OPEN + 250);
  }
}
