// Water that falls, the mist it throws up and the bow the sun paints into it: see-through meshes with materials of their own.
// The living part of a place makes them and takes them away again (drop).
import * as THREE from 'three';
const GLOW = 8, glows = l => ({ value: Array.from({ length: GLOW }, (_, i) => new THREE.Vector4(...(l[i] ?? [0, 0, 0, 0]))) });
// light of lanterns that hang behind or in it
const LAMPS = `uniform vec4 uGlow[${GLOW}]; vec3 lamps(vec3 p,float k){ vec3 g=vec3(0); for(int i=0;i<${GLOW};i++){ if(uGlow[i].w<=0.0) continue; vec3 q=uGlow[i].xyz-p; g+=uGlow[i].w*vec3(1.55,.92,.40)/(1.0+dot(q,q)*k); } return g*(.04+uNight); }\n`;
// A sheet of falling water. net(u, v): [x, y, z in the country, seconds it has been falling, half its breadth there, how torn it is from 0 to 1], u from -1 to 1 across, v from 0 to 1 down; or a list of such, for many small falls in one mesh.
// Whoever adds 64 times a whole number to the seconds gets another pattern: neighbours should not look alike. What is narrower than a metre is drawn as single threads.
// Its pattern runs along the time it falls, so it stretches by itself the faster the water gets. o: { glows, seed, k: how strong, sway: [x, z] which way it blows, far }
export function sheet(G, net, n, m, { glows: gl = [], seed = 0, k = 1, sway = [0, 0], far = 4000 } = {}) {
  const P = [], A = [], I = [];
  for (const f of [net].flat()) for (let j = 0, o = P.length / 3; j <= m; j++) for (let i = 0; i <= n; i++) {
    const u = i / n * 2 - 1, q = f(u, j / m); P.push(q[0], q[1], q[2]); A.push(u, q[3], q[4], q[5]);
    if (i && j) { const a = o + j * (n + 1) + i; I.push(a, a - 1, a - n - 1, a - 1, a - n - 2, a - n - 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
  return G.fx.mk(g, `in vec3 position; in vec4 aU; uniform vec4 uS; uniform vec2 uSway; out vec3 vP; out vec4 vU; out float vW; void main(){ vU=aU; float t=mod(aU.y,64.0),w=t-uTime; vP=position; float s=(.30*sin(w*2.1+aU.x*3.0+uS.x)+.16*sin(w*4.7+aU.x*8.0))*min(t*.6,1.6); vP.xz+=uSway*s; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1); vW=gl_Position.w; }`,
    `in vec3 vP; in vec4 vU; in float vW; uniform vec4 uS; uniform sampler2D tNoise; ${LAMPS} void main(){
     float d=distance(uCam,vP),t0=mod(vU.y,64.0),nar=smoothstep(.95,.30,vU.z),x=vU.x*mix(vU.z,1.5,nar)+uS.x*7.3,T=vU.y-uTime,torn=vU.w; if(d>uS.z) discard;
     float a=texture(tNoise,vec2(x*.027+.13*uS.x,T*.115+uS.x*.31)).r,b=texture(tNoise,vec2(x*.105+a*.05,T*.33+uS.x*.7)).g,c=texture(tNoise,vec2(x*.41+b*.07,T*.86)).r,e=texture(tNoise,vec2(x*1.63,T*1.9+a)).g; float near=smoothstep(70.0,10.0,d);
     float n=a*.32+b*.36+c*.32+(e-.5)*.22*near,lo=mix(.27,.52,torn),h=texture(tNoise,vec2(x*2.7+b*.10,T*.31)).r,w=smoothstep(lo-.04,lo+.25,n)*mix(1.0,smoothstep(.30,.72,h),nar*(.45+.45*near)),edge=smoothstep(1.0,mix(.62,.05,nar),abs(vU.x)+(b-.5)*.55+(c-.5)*.45*near)*smoothstep(0.0,.10,t0+.02);
     float al=(.13*(1.0-torn)+w*.84)*edge*uS.y*soft(vW,.4)*smoothstep(.5,2.4,vW);
     vec3 V=(vP-uCam)/max(d,.01); float back=pow(sat(dot(V,uSun)),5.0); /* with the sun behind it the water lights up */
     vec3 l=uSunL*(1.0-.5*uNight)*(vec3(.80,.88,.93)*(.42+.55*w+.35*c*near)+vec3(1.0,.96,.86)*back*1.5*w)+lamps(vP,.050)*(.35+.65*w);
     o=vec4(l*al,al*.94); }`, { uGlow: glows(gl), uS: { value: new THREE.Vector4(seed, k, far, 0) }, uSway: { value: new THREE.Vector2(...sway) } });
}
// Mist: soft clouds that rise, spread and fade, each again and again. list: [x, y, z, size in metres, vx, vy, vz, seconds it lives, how dense]
export function mist(G, list, { glows: gl = [], far = 1500 } = {}) {
  const g = new THREE.InstancedBufferGeometry(), b = new Float32Array(list.length * 12); list.forEach((q, i) => b.set([...q, i * .618 % 1, i * 7.31 % 6.28, 0], i * 12)); const B = new THREE.InstancedInterleavedBuffer(b, 12);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = list.length; ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(B, 4, i * 4)));
  return G.fx.mk(g, `in vec3 position; in vec4 iA,iB,iC; uniform vec4 uS; out vec3 vP; out vec2 vQ; out float vW,vA,vR; flat out float vI; void main(){ float q=uTime/iB.w+iC.y,f=fract(q); vI=floor(q)*.37+iC.z; vec3 c=iA.xyz+iB.xyz*iB.w*f; float s=iA.w*(.55+.75*f),a=vI*1.3+f*.5; vec2 e=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vP=c+X*e.x+Y*e.y; vQ=position.xy; vR=s; vA=iC.x*smoothstep(0.0,.22,f)*smoothstep(1.0,.45,f)*smoothstep(uS.z,uS.z*.7,distance(c,uCam)); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1); vW=gl_Position.w; if(vA<=.001) gl_Position=vec4(2,2,2,1); }`,
    `in vec3 vP; in vec2 vQ; in float vW,vA,vR; flat in float vI; uniform sampler2D tNoise; ${LAMPS} void main(){ float r=length(vQ),n=texture(tNoise,vQ*.17+vI).r*.55+texture(tNoise,vQ*.47+vI*1.7).g*.45; float a=smoothstep(1.0,.10,r+(n-.5)*.95)*smoothstep(1.0,.6,r)*vA*soft(vW,vR*.45)*smoothstep(.4,vR*.8+.6,vW); vec3 V=normalize(vP-uCam),L=lamps(vP,.035); a*=1.0-.45*uNight; float back=pow(sat(dot(V,uSun)),4.0); o=vec4((uSunL*(vec3(.80,.87,.92)*.85+vec3(1.0,.95,.85)*back)+mix(vec3(luma(L)),L,.55)*.24)*a,a); }`, { uGlow: glows(gl), uS: { value: new THREE.Vector4(0, 0, far, 0) } });
}
// A rainbow, where it has to be: 42 degrees round the point opposite the sun, as far as there is spray. c: the middle of the spray, r: how far it reaches
export function bow(G, c, r, far = 900) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  return G.fx.mk(g, `in vec3 position; uniform vec4 uAt; out vec3 vP; out vec2 vQ; out float vW; void main(){ vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vP=uAt.xyz+(X*position.x+Y*position.y)*uAt.w; vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1); vW=gl_Position.w; }`,
    `in vec3 vP; in vec2 vQ; in float vW; uniform vec4 uS; uniform sampler2D tNoise; vec3 hue(float t){ return clamp(vec3(smoothstep(.48,.86,t)+.30*smoothstep(.20,.02,t),smoothstep(.22,.50,t)*smoothstep(.96,.66,t),smoothstep(.52,.22,t)),0.0,1.0)*smoothstep(0.0,.12,t)*smoothstep(1.0,.90,t); } void main(){ if(uSun.y<.02||uNight>.5) discard; vec3 V=normalize(vP-uCam); float a=degrees(acos(clamp(dot(V,-uSun),-1.0,1.0))),d=distance(uCam,vP); vec3 h=hue((a-39.6)/3.0)+hue((54.0-a)/4.4)*.30; h+=vec3(.05)*smoothstep(40.2,37.0,a)*step(a,40.2); /* inside of it the spray is a little brighter */ float n=texture(tNoise,vQ*.35+uTime*.013).r; float k=smoothstep(1.0,.25,length(vQ))*(.45+.9*n)*soft(vW,6.0)*smoothstep(uS.z,uS.z*.6,d)*smoothstep(6.0,26.0,d)*smoothstep(.03,.12,uSun.y)*max(1.0-uRain,0.0); o=vec4(h*uSunL*k*.20,0); }`, { uAt: { value: new THREE.Vector4(...c, r) }, uS: { value: new THREE.Vector4(0, 0, far, 0) } });
}
export const drop = (...l) => { for (const e of l.flat()) { e.parent?.remove(e); e.geometry.dispose(); e.material.dispose(); } };
