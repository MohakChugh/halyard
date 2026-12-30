// The small city keeps its own time. A pull at the machine by the gate and the sun goes down over it, whatever the hour is for everybody else: twelve hours pass in a few seconds, all its windows light up, and it stays like that until somebody pulls again.
// Its sky is worked out with the same tables as the real one, for another hour. How bright the whole of it looks is set so that eyes that are used to the real light see it well: a night at noon would be nothing but black.
import * as THREE from 'three';
import { U, SKYFN } from '../../render/glsl.js';
import { mat, blit, rt } from '../../render/pass.js';
import { sunTransmittance } from '../../render/sky.js';
import { smooth } from '../../core/util.js';
const { abs, max } = Math, V3 = THREE.Vector3;
// the sky as mirrors see it, one side of a cube at a time
const CUBE = SKYFN + `uniform int uSide; out vec4 o; void main(){ vec2 q=vUv*2.0-1.0; vec3 d=uSide==0?vec3(1,-q.y,-q.x):uSide==1?vec3(-1,-q.y,q.x):uSide==2?vec3(q.x,1,q.y):uSide==3?vec3(q.x,-1,-q.y):uSide==4?vec3(q.x,-q.y,1):vec3(-q.x,-q.y,-1); d=normalize(d); vec3 e=normalize(vec3(d.x,max(d.y,.02),d.z)); o=vec4(skyGas(e)*(d.y<0.0?.45:1.0),1); }`;
// how much brighter a picture is made at night than by day
const eyes = n => 14 ** n;

export class Day {
  constructor(P) {
    this.P = P; this.sv = rt(192, 108, { wrapS: THREE.RepeatWrapping }); this.irr = rt(16, 16); this.cube = new THREE.WebGLCubeRenderTarget(16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.mC = mat(CUBE, { uSide: { value: 0 } });
    const dot = (T, d, v) => { const t = d ? new THREE.Data3DTexture(new Uint8Array(v), 1, 1, 1) : new THREE.DataTexture(new Uint8Array(v), 1, 1); t.needsUpdate = true; return t; };
    this.off = 0; this.goal = 0; this.last = -99; this.v = { tSky: this.sv.texture, tIrr: this.irr.texture, tEnv: this.cube.texture, tClouds: dot(0, 0, [0, 0, 0, 255]), tGIb: dot(0, 1, [0, 0, 0, 255]), uNight: 0, uLit: 0, uHour: 0, uGain: 1, uSunCol: new V3() }; this.v.tClouds2 = this.v.tClouds; this.old = { uSunCol: new V3() };
  }
  // true while it is another time of day there
  get on() { return this.off > 0; }
  turn() { this.goal += 12; }
  // the numbers of the hour h, as in Sky.update()
  at(h) {
    const S = this.P.sky, s = S.solar(h).clone(), v = this.v, moon = s.y < -.045, key = moon ? smooth(-.045, -.12, s.y) : smooth(-.045, 0, s.y); S.solar(S.tod);
    v.uHour = h; v.uNight = 1 - smooth(-.13, .07, s.y); v.uLit = 1 - smooth(-.03, .22, s.y); if (moon) v.uSunCol.set(.13, .18, .29).multiplyScalar(key); else v.uSunCol.set(...sunTransmittance(s.y, S.w.haze)).multiplyScalar(S.E * key); v.uGain = eyes(v.uNight) / eyes(U.uNight.value); return s;
  }
  // puts the numbers of that hour in place of the real ones, and back
  swap(on) { const { v, old } = this; for (const k in v) if (k === 'uSunCol') { if (on) { old[k].copy(U[k].value); U[k].value.copy(v[k]); } else U[k].value.copy(old[k]); } else if (on) { old[k] = U[k].value; U[k].value = v[k]; } else U[k].value = old[k]; }
  update(dt) {
    const S = this.P.sky; if (this.off < this.goal) this.off = this.goal - this.off < .01 ? this.goal : Math.min(this.goal, this.off + dt * (1.1 + 2.2 * Math.sin(Math.PI * Math.min(1, max(.05, 1 - (this.goal - this.off) / 12))))); if (this.off >= 24 && this.goal === this.off) this.off = this.goal = 0; if (!this.on) return;
    const h = (S.tod + this.off) % 24; if (abs(h - this.last) < .01) { this.v.uGain = eyes(this.v.uNight) / eyes(U.uNight.value); return; } this.last = h; const s = this.at(h), { uS, uE } = S.S, r = this.P.r, was = uS.value.clone(), e = uE.value.x;
    uS.value.copy(s); uE.value.setScalar(S.E); this.swap(true); blit(r, S.mSv, this.sv); blit(r, S.mIr, this.irr); for (let i = 0; i < 6; i++) { this.mC.uniforms.uSide.value = i; this.cube.texture.generateMipmaps = i > 4; blit(r, this.mC, this.cube, i); } this.swap(false); uS.value.copy(was); uE.value.setScalar(e);
  }
}
