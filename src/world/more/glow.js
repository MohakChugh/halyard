// Points of light that one sees from far over the sea at night: the bulbs of the big wheel, letters made of light, and every lamp of every place out there, which up close is a real lamp of its own.
// A point is never smaller than a little more than one pixel; what is smaller in truth is drawn that large and dimmer. It counts as lying .7 m nearer than it is, so that its own glass does not hide it.
import * as THREE from 'three';
import { U } from '../../render/glsl.js';

const VS = `in vec3 position; in vec4 iA,iB; uniform vec4 uAt,uRun; out vec2 vQ; out vec3 vC; out float vW; void main(){ vQ=position.xy; vec3 p=iA.xyz; float c=cos(uRun.x),s=sin(uRun.x); p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c); c=cos(uAt.w); s=sin(uAt.w); vec3 w=uAt.xyz+vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
  float d=distance(w,cameraPosition),px=d*2.0*uRes.w/projectionMatrix[1][1],r=max(iA.w,px*1.7),k=pow(iA.w/r,.9)*smoothstep(uRun.z*.6,uRun.z,d+.01)*exp(-d*.00011*max(uHaze,.4));
  if(uRun.y!=0.0){ float f=fract(iB.w-uTime*uRun.y); k*=.42+.9*smoothstep(.0,.06,f)*smoothstep(.45,.12,f); } vC=iB.rgb*k*smoothstep(.12,.6,uNight); vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),T=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec4 q=viewMatrix*vec4(w+(R*position.x+T*position.y)*r*2.4,1); vW=-q.z-.8; gl_Position=projectionMatrix*q; vec4 n=projectionMatrix*vec4(q.xy,min(q.z+.7,-.1),1); gl_Position.z=n.z/n.w*gl_Position.w; if(k<.004) gl_Position=vec4(2,2,2,1); }`;
const FS = `in vec2 vQ; in vec3 vC; in float vW; void main(){ float r=dot(vQ,vQ); if(r>1.0) discard; float a=(exp(-r*9.0)*1.4+exp(-r*2.6)*.16)*(1.0-r); o=vec4(vC*a*soft(vW,.25),0); }`;

export class Glow {
  // L: [x, y, z, colour, size, phase] in the measure of the place `at`. chase: light runs along the phases so many times a second. from: only shown from this distance on
  constructor(G, at, L, { chase = 0, from = 0 } = {}) {
    const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(L.length * 4), c = new Float32Array(L.length * 4), k = new THREE.Color(); L.forEach(([x, y, z, col = 0xffd9a0, s = .1, ph = 0, on = 1], i) => { a.set([x, y, z, s], i * 4); k.set(col); c.set([k.r * on, k.g * on, k.b * on, ph], i * 4); });
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = L.length;
    this.run = new THREE.Vector4(0, chase, from, 0); this.at = new THREE.Vector4(at.x, at.y, at.z, at.yaw ?? 0); this.m = G.fx.mk(g, VS, FS, { uAt: { value: this.at }, uRun: { value: this.run } }); this.m.visible = false; this.m.layers.set(0); /* not below the ground */
  }
  // turn: angle about the place's own z axis, for a wheel
  update(turn = 0) { this.run.x = turn; this.m.visible = U.uNight.value > .12; }
}
