// The bank of cloud that stands along the border of a land: large pictures of clouds (tools/build-clouds.mjs) in rows one behind the other, lit by the sun of the hour.
// It gathers when somebody is on the way there, so that they fly into it, and thins out behind whoever has come over. For everybody on the ground and at sea it stands on the ground as a wall of fog.
import * as THREE from 'three';
import { U } from '../render/glsl.js';
import { here } from '../world/here.js';
import { damp, hash2, smooth } from '../core/util.js';

const { abs, ceil, max, min, sqrt } = Math;
// how far the rows stand from the border, in metres: below nothing before it, the others behind it
const ROWS = [-430, -180, 80, 360], N = 220;

const VERT = `in vec3 position; in vec4 iA,iB; uniform float uK; uniform sampler2D tSky,tIrr; out vec2 vQ,vN; out float vW; flat out vec2 vF; flat out vec3 vS,vB,vA,vH;
void main(){
  float k=smoothstep(iB.w*.6,iB.w*.6+.4,uK); /* one after the other */
  vec3 c=iA.xyz+vec3(sin(uTime*.021+iB.w*40.0)*24.0,(k-1.0)*110.0,cos(uTime*.017+iB.w*70.0)*24.0),d=c-cameraPosition; float D=length(d); d/=D;
  vec3 R=normalize(vec3(-d.z,1e-4,d.x)),Y=cross(R,d); vec4 P=vec4(c+(R*position.x+Y*position.y)*iA.w,1.0); gl_Position=projectionMatrix*viewMatrix*P; vW=gl_Position.w;
  vQ=(iB.xy+.5+.5*vec2(position.x*iB.z,-position.y))*.5; vN=position.xy*iA.w*.0021+iB.w*17.0;
  /* the sun from behind lights the side one sees, the sun in front shines through the thin places. Round about the sky gives its light, and what the sun has lit elsewhere */
  float s=dot(d,uSun); vec3 sun=mix(vec3(luma(uSunCol)),uSunCol,.6); vS=sun*.52*mix(.34,1.0,smoothstep(.8,-.3,s)); vB=sun*(.5*smoothstep(-.1,.95,s)+1.5*pow(max(s,0.0),20.0));
  vec3 up=textureLod(tIrr,octE(vec3(0,1,0))*(15.0/16.0)+.5/16.0,0.0).rgb; vA=mix(up,vec3(luma(up)),.25)*.46+fogSun()*.08;
  /* the air on the way there, and the fog around the camera */
  vec2 e=vec2(atan(d.z,d.x)/6.2831853+.5,.5+.5*sqrt(asin(max(d.y,.02))/1.5707963)); vH=textureLod(tSky,e,0.0).rgb; float y=cameraPosition.y,E=max(abs(d.y),.002)*(d.y<0.0?-1.0:1.0);
  float tau=uFog.x>0.0?uFog.x*(fogUp(y)-fogUp(y+E*D))/E:0.0;
  vF=vec2(k*exp(-tau*.8)*smoothstep(50.0,250.0,D)*smoothstep(iA.w*7.5,iA.w*5.5,D),exp(-D*.00013*(.7+.5*uHaze))); if(vF.x<.004) gl_Position=vec4(2,2,2,1);
}`;
const FRAG = `in vec2 vQ,vN; in float vW; flat in vec2 vF; flat in vec3 vS,vB,vA,vH; uniform sampler2D tPuff,tNoise;
void main(){
  vec4 t=texture(tPuff,vQ); if(t.a<.004) discard; float n=texture(tNoise,vN+uTime*.0011).r*.6+texture(tNoise,vN*2.7-uTime*.0017).g*.4,f=mix(.5,texture(tNoise,vN*8.3).r*.55+texture(tNoise,vN*22.0).g*.45,smoothstep(900.0,200.0,vW));
  float a=sat(t.a*1.12-((1.0-n)*.42+(.5-f)*.7)*(1.0-t.a))*vF.x*soft(vW,90.0); vec3 l=t.rgb*t.rgb*(.68+.28*n+.36*f);
  o=vec4(mix(vH,vS*l.r+vA*l.g+vB*l.b,vF.y)*a,a);
}`;

export class Bank {
  constructor(G) { this.G = G; this.k = 0; this.at = this.foot = null; } // k: how far it has gathered. foot: how high it begins
  // the picture is the one the veil shows, too
  async load() {
    const { G } = this, i = await G.veil.clouds(), t = new THREE.Texture(i), g = new THREE.InstancedBufferGeometry(), b = this.b = new THREE.InstancedInterleavedBuffer(new Float32Array(N * 8), 8);
    if (G.border?.bank !== this) return; // the land has gone in the meantime
    t.generateMipmaps = t.needsUpdate = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false; b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.instanceCount = 0;
    this.m = G.fx.mk(g, VERT, FRAG, { uK: this.uK = { value: 0 }, tPuff: { value: t } }); this.m.renderOrder = -1; this.m.visible = false; this.g = g;
  }
  ready() { return this.got ??= this.load(); }
  // on: somebody is on the way there. y: how high they are, and whether they fly
  update(dt, on, y, air) {
    if (on) this.ready(); if (!this.m) return;
    const c = this.G.P.camera.position, foot = air ? max(0, y - 400) : y - 40; this.foot ??= foot; if (abs(foot - this.foot) > 480) on = false; // much higher or lower than before: it gathers anew
    this.k = damp(this.k, on ? 1 : 0, on ? .9 : .16, dt); this.m.visible = on || this.k > .02; if (!this.m.visible) { this.k = 0; this.at = this.foot = null; return; }
    this.uK.value = smooth(0, 1, this.k);
    if (!this.at || (c.x - this.at[0]) ** 2 + (c.z - this.at[1]) ** 2 > 3600) this.fill(c);
  }
  // The clouds around the camera, the farthest first. Each has its place for good, only the choice changes
  fill({ x, z }) {
    const [x0, z0, x1, z1] = here.edge, { touch } = this.G, far = touch ? 1900 : 2600, step = touch ? 380 : 270, rows = touch ? [ROWS[0], ROWS[2]] : ROWS, sun = U.uSun.value, l = []; this.at = [x, z];
    for (const [d, nx, nz] of [[x - x0, -1, 0], [z - z0, 0, -1], [x1 - x, 1, 0], [z1 - z, 0, 1]]) {
      if (d > far) continue; const s = nx ? z : x, w = sqrt(far * far - max(0, d) ** 2), q = nx < 0 ? x0 : nx ? x1 : nz < 0 ? z0 : z1, flip = -nz * sun.x + nx * sun.z > 0 ? -1 : 1; // the pictures are lit from the left
      for (let i = ceil((s - w) / step); i < (s + w) / step; i++) rows.forEach((r, j) => {
        for (let t = 0; t < 3; t++) {
          const h = n => hash2(i * 3 + t * 101 + 7 * n, j * 13 + nx * 5 + nz * 17 + n), a = h(1), b = h(2), v = h(3); if (t > 1 && a > .4) continue; // towers stand here and there
          const out = q * 1 + (nx + nz) * (r + (a - .5) * 150), on = (i + (b - .5) * .9) * step, X = nx ? out : on, Z = nx ? on : out, S = [350, 300, 250][t] * (.85 + .4 * v), kind = t ? v < .55 ? 1 : 0 : j ? v < .5 ? 2 : 0 : 3;
          l.push([(X - x) ** 2 + (Z - z) ** 2, X, this.foot + [70, 300, 520][t] + 110 * b, Z, S, kind, flip, h(4)]);
        }
      });
    }
    l.sort((a, b) => b[0] - a[0]); const m = l.slice(-N), A = this.b.array;
    m.forEach(([, X, Y, Z, S, kind, f, h], i) => A.set([X, Y, Z, S, kind & 1, kind >> 1, f, h], i * 8)); this.g.instanceCount = min(N, m.length); this.b.needsUpdate = true;
  }
}
