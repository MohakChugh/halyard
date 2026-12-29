// The ground of the four lands from straight above, without light and shadow, exactly as the game colours it when it is far away:   node tools/shoot-land.mjs [land ...]
// The game itself draws it (the shader in src/world/lands/earth.js), so that the far country of tools/build-world.mjs has no other colour than the land one stands on.
// -> <RAW>/world/<land>.bin: SIZE x SIZE points of eight bytes, row by row: red, green, blue (square root of the light), trees; bare rock, farmland, snow, nothing.   RAW: where the raw material is, if not in raw/
// To be run again, and build-world.mjs after it, whenever earth.js, its LAYOUT or a picture of the ground changes
import fs from 'node:fs';
import { open, serve, port } from '../test/browser.mjs';

const SIZE = 1792, RAW = process.env.RAW ?? 'raw', ids = process.argv.slice(2), srv = await serve(port, '--dev'), b = await open({ free: true });
fs.mkdirSync(`${RAW}/world`, { recursive: true });

// Runs in the page. The land's own material, but every pixel looks at its own place from 3 km above. Four by four of them make one point
const shoot = async SIZE => {
  const { THREE, P: { r }, land } = window.__game, K = 4, T = 448, S = T * K, m = land.sets[0].o.material.clone(), swap = (a, b) => {
    const s = m.fragmentShader; if (s.split(a).length !== 2) throw new Error('shoot-land: earth.js has changed, not there once: ' + a);
    m.fragmentShader = s.replace(a, () => b);
  };
  swap('in vec3 vP,vN;', `vec3 vP,vN; uniform highp sampler2D tLH; uniform vec3 uShot;
float hAt(vec2 p){ vec2 u=(p-uLd.xy)/uLd.z*uLd.w-.5,i=floor(u),f=u-i; ivec2 q=ivec2(i),n=ivec2(uLd.w)-1;
 return mix(mix(texelFetch(tLH,clamp(q,ivec2(0),n),0).r,texelFetch(tLH,clamp(q+ivec2(1,0),ivec2(0),n),0).r,f.x),mix(texelFetch(tLH,clamp(q+ivec2(0,1),ivec2(0),n),0).r,texelFetch(tLH,clamp(q+1,ivec2(0),n),0).r,f.x),f.y); }`);
  swap('void main(){ vec3 V=uCam-vP;', 'void main(){ vP.xz=uShot.xy+gl_FragCoord.xy*uShot.z; vP.y=hAt(vP.xz); vN=vec3(0,1,0); vec3 V=vec3(0,3000,0);');
  swap('emit(shade(s,N),Ns,s.rough,vec2(0),0.0);', 'oCol=vec4(s.alb,f); oNor=vec4(rock,fw,sn,1); oVel=vec4(0);');
  m.vertexShader = 'precision highp float; in vec3 position; void main(){ gl_Position=vec4(position.xy,0,1); }';
  const shot = { value: new THREE.Vector3() }; m.uniforms = { ...land.sets[0].o.material.uniforms, uShot: shot }; m.depthTest = m.depthWrite = false; m.side = THREE.DoubleSide;
  const rt = new THREE.WebGLRenderTarget(S, S, { count: 3, type: THREE.FloatType, depthBuffer: false }), g = new THREE.BufferGeometry(), scene = new THREE.Scene(), cam = new THREE.Camera();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o);
  const out = new Uint8Array(SIZE * SIZE * 8), A = new Float32Array(S * S * 4), B = new Float32Array(S * S * 4), cell = (land.x1 - land.x0) / SIZE, c = new Float64Array(8);
  for (let v = 0; v < SIZE / T; v++) for (let u = 0; u < SIZE / T; u++) {
    shot.value.set(land.x0 + u * T * cell, land.z0 + v * T * cell, cell / K); r.setRenderTarget(rt); r.render(scene, cam);
    r.readRenderTargetPixels(rt, 0, 0, S, S, A, undefined, 0); r.readRenderTargetPixels(rt, 0, 0, S, S, B, undefined, 1);
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
      c.fill(0); for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) { const k = ((j * K + y) * S + i * K + x) * 4; for (let e = 0; e < 4; e++) { c[e] += A[k + e]; c[4 + e] += B[k + e]; } }
      const k = ((v * T + j) * SIZE + u * T + i) * 8; for (let e = 0; e < 7; e++) { const q = Math.min(1, Math.max(0, c[e] / K / K)); out[k + e] = Math.round(255 * (e < 3 ? Math.sqrt(q) : q)); }
    }
    await new Promise(f => setTimeout(f));
  }
  r.setRenderTarget(null); let s = ''; for (let i = 0; i < out.length; i += 32768) s += String.fromCharCode.apply(null, out.subarray(i, i + 32768));
  return btoa(s);
};
for (const id of ['hanlu', 'carillon', 'valdorne', 'ravipura']) {
  if (ids.length && !ids.includes(id)) continue;
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => console.log(e.message)); p.on('console', m => { if (m.type() === 'error') console.log(m.text().slice(0, 600)); });
  await p.goto(`http://127.0.0.1:${port}/?test=1&land=${id}`); await p.waitForFunction(() => window.__game?.ready, null, { timeout: 180000 });
  fs.writeFileSync(`${RAW}/world/${id}.bin`, Buffer.from(await p.evaluate(shoot, SIZE), 'base64')); console.log(id); await p.close();
}
await b.close(); srv.kill(); process.exit(0);
