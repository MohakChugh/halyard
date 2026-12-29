// The cities on the giant map (src/ui/worldmap.js):   node tools/build-maps.mjs [place ...]
// Every place is opened once in the browser of the tests, and what its own map screen knows is written down: the streets as a picture, where its masts stand, its roads and railways as lines.
// -> assets/map_<place>.webp, src/world/chart.js. To be run again when a city has got new streets, masts or places
import fs from 'node:fs';
import sharp from 'sharp';
import { open, serve, port } from '../test/browser.mjs';
import { PLACE } from '../src/world/atlas.js';

const OUT = 'src/world/chart.js', ids = process.argv.slice(2), srv = await serve(port, '--dev'), b = await open({ free: true });
const old = fs.existsSync(OUT) ? (await import(`../${OUT}`)).CHART : {}, all = {};

// runs in the page: the picture is made smaller, a line keeps only the points it needs to stay within 6 m of where it was
const read = async () => {
  const G = window.__game, m = G.ui.map, { land } = G.here, box = land ? m.box : [-1536, -3072, 2560, 3072], from = land ? m.town : m.base, k = Math.min(.5, 2000 / Math.max(box[2] - box[0], box[3] - box[1]));
  const c = document.createElement('canvas'), r = Math.round; c.width = r((box[2] - box[0]) * k); c.height = r((box[3] - box[1]) * k);
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, c.width, c.height);
  const thin = p => {
    const keep = new Set([0, p.length - 1]), cut = (a, z) => {
      let d = 6, at = 0; const [x, y] = p[a], u = p[z][0] - x, v = p[z][1] - y, l = Math.hypot(u, v) || 1;
      for (let i = a + 1; i < z; i++) { const e = Math.abs((p[i][0] - x) * v - (p[i][1] - y) * u) / l; if (e > d) { d = e; at = i; } }
      if (at) { keep.add(at); cut(a, at); cut(at, z); }
    }; cut(0, p.length - 1); return p.filter((q, i) => keep.has(i)).flat().map(r);
  };
  return { png: c.toDataURL('image/png'), box: box.map(r), masts: G.world.masts.map(q => [q.D, G.here.names[q.D], r(q.x), r(q.z)]),
    at: G.here.start.filter((v, i) => i !== 1).map(r), names: (m.view.k = .5, Object.getPrototypeOf(m).names.call(m).map(q => [q[0], r(q[1]), r(q[2]), q[4] ?? 0])), ways: (land?.ways ?? []).map(w => [w.kind, w.name, w.w, thin(Array.from({ length: w.n }, (_, i) => [w.p[i * 4], w.p[i * 4 + 2]]))]) };
};
for (const id of Object.keys(PLACE)) {
  if (ids.length && !ids.includes(id)) { all[id] = old[id]; continue; }
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => console.log(e.message));
  await p.goto(`http://127.0.0.1:${port}/?test=1${id === 'meridian' ? '' : '&land=' + id}`); await p.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  const { png, ...d } = await p.evaluate(read), f = `assets/map_${id}.webp`; await sharp(Buffer.from(png.split(',')[1], 'base64')).webp({ quality: 78, alphaQuality: 80, effort: 6 }).toFile(f);
  all[id] = d; console.log(id, d.box.join(' '), `${d.masts.length} masts, ${d.ways.length} ways, ${(fs.statSync(f).size / 1024).toFixed(0)} KB`); await p.close();
}
const line = v => JSON.stringify(v).replace(/"/g, "'").replace(/,/g, ', ');
fs.writeFileSync(OUT, `// Written by tools/build-maps.mjs, for the giant map. In each land's own measure. box: what assets/map_<place>.webp shows, at: where somebody arrives, masts: [id, name, x, z], names: [name, x, z, 1: a place of its own],\n// ways: [kind, name, width, points: x, z, x, z ...]\nexport const CHART = {\n${Object.entries(all).map(([id, d]) => `  ${id}: {\n    box: ${line(d.box)}, at: ${line(d.at)},\n    masts: ${line(d.masts)},\n    names: ${line(d.names)},\n    ways: [\n${d.ways.map(w => `      ${line(w)},\n`).join('')}    ] },\n`).join('')}};\n`);
await b.close(); srv.kill(); process.exit(0);
