import * as THREE from 'three'; import { U, DEF, HEAD } from './glsl.js';
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const mesh = new THREE.Mesh(geo); mesh.frustumCulled = false; const scene = new THREE.Scene(); scene.add(mesh);
export const VS = 'in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.0,1.0); }';
export const mat = (frag, uniforms = {}, opt = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: HEAD + 'in vec2 vUv;\n' + frag, uniforms: { ...U, ...uniforms }, depthTest: false, depthWrite: false, ...opt, defines: { ...DEF, ...opt.defines } });
export function blit(r, m, target = null, layer) { mesh.material = m; r.setRenderTarget(target, layer); r.render(scene, cam); }
export const HF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };
export const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { ...HF, ...o });
