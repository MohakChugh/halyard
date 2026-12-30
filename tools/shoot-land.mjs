// The ground of the four lands and of the 9 km around each from straight above, without light and shadow, exactly as the game colours it when it is far away:   node tools/shoot-land.mjs [land ...]
// The game itself draws it (the shader in src/world/lands/earth.js) from what `node tools/build-world.mjs wide` has laid around the lands, so that the far country has no other colour than the land
// one stands on.
// -> <RAW>/world/<land>.bin: SIZE x SIZE points of eight bytes, row by row: red, green, blue (square root of the light), trees; bare rock, farmland, snow, nothing.   RAW: where the raw material is,
// if not in raw/
import fs from 'node:fs';
import http from 'node:http';
import { open, serve, port } from '../test/browser.mjs';
import { NH, NM, NW } from '../src/world/lands/geo.js';

const SIZE = 4096, WIDE = 32000, RAW = process.env.RAW ?? 'raw', ids = process.argv.slice(2), srv = await serve(port, '--dev');
// the wide maps are too large to be handed to the page through Playwright: a server of their own gives them, to this computer only and nothing else
const files = http.createServer((q, s) => {
  const n = /^\/([a-z]+_[hwncm]\.bin)$/.exec(q.url)?.[1];
  if (!n || !fs.existsSync(`${RAW}/world/${n}`)) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': fs.statSync(`${RAW}/world/${n}`).size }); fs.createReadStream(`${RAW}/world/${n}`).pipe(s);
});
await new Promise(r => files.listen(0, '127.0.0.1', r));

// Runs in the page. The land's own material with wider maps, and every pixel looks at its own place from 3 km above. Four by four of them make one point
const prepare = async ({ id, SIZE, WIDE, NH, NM, NW }) => {
  const { THREE, P: { r }, land } = window.__game, H = THREE.HalfFloatType, K = 4, T = 256, S = T * K, own = land.sets[0].o.material, m = own.clone(), swap = (a, b) => {
    const s = m.fragmentShader; if (s.split(a).length !== 2) throw new Error('shoot-land: earth.js has changed, not there once: ' + a);
    m.fragmentShader = s.replace(a, () => b);
  };
  const get = async k => (await fetch(`/wide/${id}_${k}.bin`)).arrayBuffer(), h = new Float32Array(await get('h')), nh = Math.sqrt(h.length), e = (nh - NH) / 2, side = land.x1 - land.x0,
    wide = side * nh / NH, x0 = land.x0 - e * side / NH, z0 = land.z0 - e * side / NH;
  // the mask knows best inside the land itself; and up to 160 m outside the game asks the mirrored place whether a parcel is farmed
  const M = new Uint8Array(await get('m')), nm = Math.sqrt(M.length / 4), o = (nm - NM) / 2, f = v => v < 0 ? -1 - v : v >= NM ? 2 * NM - 1 - v : v, d = Math.ceil(160 / (side / NM));
  for (let j = -d; j < NM + d; j++) for (let i = -d; i < NM + d; i++) {
    const k = ((j + o) * nm + i + o) * 4, q = (f(j) * NM + f(i)) * 4; if (f(i) === i && f(j) === j) for (let t = 0; t < 4; t++) M[k + t] = land.M[q + t]; else M[k + 3] = land.M[q + 3];
  }
  const up = t => { t.needsUpdate = true; r.initTexture(t); t.image.data = null; return { value: t }; }; // to the graphics chip, and out of the page's memory
  const tex = (a, n, format, type, o = {}) => {
    const t = new THREE.DataTexture(a, n, n, format, type); Object.assign(t, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, ...o }); return up(t);
  };
  const fine = { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8 }, c = new Uint8Array(await get('c')), nc = Math.sqrt(c.length / 4),
    photo = new THREE.DataArrayTexture(c, nc, nc, 1);
  Object.assign(photo, { colorSpace: THREE.SRGBColorSpace, ...fine });
  swap('in vec3 vP,vN;', `vec3 vP,vN; uniform highp sampler2D tLH; uniform vec3 uShot;
float hAt(vec2 p){ vec2 u=(p-uLd.xy)/uLd.z*uLd.w-.5,i=floor(u),f=u-i; ivec2 q=ivec2(i),n=ivec2(uLd.w)-1;
 vec4 h=vec4(texelFetch(tLH,clamp(q,ivec2(0),n),0).r,texelFetch(tLH,clamp(q+ivec2(1,0),ivec2(0),n),0).r,texelFetch(tLH,clamp(q+ivec2(0,1),ivec2(0),n),0).r,texelFetch(tLH,clamp(q+1,ivec2(0),n),0).r);
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }`);
  swap('void main(){ vec3 V=uCam-vP;', 'void main(){ vP.xz=uShot.xy+gl_FragCoord.xy*uShot.z; vP.y=hAt(vP.xz); vN=vec3(0,1,0); vec3 V=vec3(0,3000,0);');
  swap('emit(shade(s,N),Ns,s.rough,vec2(0),0.0);', 'oCol=vec4(s.alb,f); oNor=vec4(rock,fw,sn,1); oVel=vec4(0);');
  // water has the colour of its bed through that much water, and nothing grows there
  swap('if(up<0.0&&d>1750.0){', 'if(up<0.0){ vec3 T=exp(uEat*up*2.6); al=mix(al*T,uBack,1.0-T); rock=fw=sn=f=0.0; } if(false){');
  // what the shader counts in points and shares of a land's own maps
  swap('ldM(fd.mid)*' + NM + '.0', 'ldM(fd.mid)*' + nm + '.0'); swap('*.0007,0)', `*${(.0007 * side / wide).toFixed(8)},0)`); swap(`ldM(p)*${NW}.0;`, `ldM(p)*${nh}.0;`);
  swap(`ivec2(m),${NW - 1})`, `ivec2(m),${nh - 1})`);
  m.vertexShader = 'precision highp float; in vec3 position; void main(){ gl_Position=vec4(position.xy,0,1); }';
  const shot = { value: new THREE.Vector3() }, F = THREE.FloatType;
  m.uniforms = { ...own.uniforms, uShot: shot, uLd: { value: new THREE.Vector4(x0, z0, wide, nh) }, tLH: tex(h, nh, THREE.RedFormat, F),
    tLW: tex(new Float32Array(await get('w')), nh, THREE.RedFormat, F),
    tLN: tex(new Uint8Array(await get('n')), nh, THREE.RGBAFormat, THREE.UnsignedByteType, fine), tLM: tex(M, nm, THREE.RGBAFormat, THREE.UnsignedByteType, fine), tLC: up(photo) };
  m.depthTest = m.depthWrite = false; m.side = THREE.DoubleSide;
  const rt = (n, count, type) => new THREE.WebGLRenderTarget(n, n, { count, type, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), big = rt(S, 3, H),
    small = rt(T, 2, F), g = new THREE.BufferGeometry(), cam = new THREE.Camera();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mean = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { a: { value: big.textures[0] }, b: { value: big.textures[1] } }, vertexShader: m.vertexShader, fragmentShader: `precision highp float;
uniform highp sampler2D a,b; layout(location=0) out vec4 p; layout(location=1) out vec4 q;
void main(){ ivec2 k=ivec2(gl_FragCoord.xy)*${K}; p=q=vec4(0);
 for(int j=0;j<${K};j++) for(int i=0;i<${K};i++){ p+=texelFetch(a,k+ivec2(i,j),0); q+=texelFetch(b,k+ivec2(i,j),0); } p/=${K * K}.0; q/=${K * K}.0; }` });
  const scenes = [m, mean].map(m => { const s = new THREE.Scene(), o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o); return s; }), A = new Float32Array(T * T * 4),
    B = new Float32Array(T * T * 4), cell = WIDE / SIZE, X = land.x0 + side / 2 - WIDE / 2, Z = land.z0 + side / 2 - WIDE / 2;
  // one row of squares of T x T points
  window.__row = async v => {
    const out = new Uint8Array(SIZE * T * 8); let s = '';
    for (let u = 0; u < SIZE / T; u++) {
      shot.value.set(X + u * T * cell, Z + v * T * cell, cell / K); r.setRenderTarget(big); r.render(scenes[0], cam); r.setRenderTarget(small); r.render(scenes[1], cam);
      r.readRenderTargetPixels(small, 0, 0, T, T, A, undefined, 0); r.readRenderTargetPixels(small, 0, 0, T, T, B, undefined, 1);
      for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
        const k = (j * SIZE + u * T + i) * 8, a = (j * T + i) * 4;
        for (let e = 0; e < 7; e++) { const q = Math.min(1, Math.max(0, e < 4 ? A[a + e] : B[a + e - 4])); out[k + e] = Math.round(255 * (e < 3 ? Math.sqrt(q) : q)); }
      }
      await new Promise(f => setTimeout(f));
    }
    r.setRenderTarget(null); for (let i = 0; i < out.length; i += 32768) s += String.fromCharCode.apply(null, out.subarray(i, i + 32768));
    return btoa(s);
  };
  return SIZE / T;
};
const shoot = async id => {
  const b = await open({ free: true });
  try {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => console.log(e.message));
    p.on('console', m => { if (m.type() === 'error') console.log(m.text().slice(0, 600)); });
    p.on('crash', () => console.log(id, 'the page has crashed'));
    await p.route('**/wide/*', r => r.continue({ url: `http://127.0.0.1:${files.address().port}/` + r.request().url().split('/wide/')[1] }));
    await p.goto(`http://127.0.0.1:${port}/?test=1&land=${id}`); await p.waitForFunction(() => window.__game?.ready, null, { timeout: 180000 });
    await p.evaluate(() => { const G = window.__game; G.P.render = () => {}; }); // the game itself need not be drawn meanwhile
    const rows = await p.evaluate(prepare, { id, SIZE, WIDE, NH, NM, NW }), f = fs.openSync(`${RAW}/world/${id}.part`, 'w');
    for (let v = 0; v < rows; v++) fs.writeSync(f, Buffer.from(await p.evaluate(v => window.__row(v), v), 'base64'));
    fs.closeSync(f); fs.renameSync(`${RAW}/world/${id}.part`, `${RAW}/world/${id}.bin`); console.log(id, 'done'); return true;
  } catch (e) { console.log(id, String(e.message).slice(0, 300)); return false; } finally { await b.close().catch(() => {}); }
};
let bad = 0; for (const id of ['hanlu', 'carillon', 'valdorne', 'ravipura']) if (!ids.length || ids.includes(id)) if (!await shoot(id) && !await shoot(id)) bad++;
srv.kill(); process.exit(bad ? 1 : 0);
