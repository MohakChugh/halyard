// Another land in place of the one that is open, while the page stays. What every land starts from is noted here once, and what one leaves behind is taken away again:
// off the graphics chip, out of the scenes, out of the numbers all shaders share, and out of the few modules that remember where they are.
import { EventDispatcher, Material, Mesh, RawShaderMaterial, Scene } from 'three'; import { U, DEF } from '../render/glsl.js'; import { home } from './here.js'; import { propGrid } from './props.js'; import { PREFABS } from './prefabs.js'; import { T } from '../game/tuning.js';
// three.js listens for 'dispose' on everything it has given to the graphics chip: that is how all of it is found again, whoever made it
const refs = new Set(), known = new WeakSet(), listen = EventDispatcher.prototype.addEventListener;
EventDispatcher.prototype.addEventListener = function (type, f) {
  if (type === 'dispose' && !known.has(this)) { known.add(this); refs.add(new WeakRef(this)); }
  listen.call(this, type, f);
};
const live = () => {
  const l = [];
  for (const r of refs) { const o = r.deref(); if (o?._listeners?.dispose?.length) l.push(o); else { refs.delete(r); if (o) known.delete(o); } }
  return l;
};
// everything these lead to. Not looked into: plain numbers, the page itself, functions, and the renderer, which knows everybody
const reach = (roots, r) => {
  const seen = new Set([r]), todo = roots.slice(), add = o => { if (o && typeof o === 'object' && !seen.has(o)) { seen.add(o); todo.push(o); } };
  roots.forEach(o => seen.add(o));
  while (todo.length) {
    const o = todo.pop();
    if (ArrayBuffer.isView(o) || o instanceof ArrayBuffer || o instanceof Node || o === window || Array.isArray(o) && typeof o[0] === 'number') continue;
    if (o instanceof Map) for (const [k, v] of o) add(k), add(v);
    else if (o instanceof Set || Array.isArray(o)) for (const v of o) add(v);
    else for (const k of Object.keys(o)) add(o[k]);
  }
  return seen;
};
const clone = v => Array.isArray(v) ? v.map(clone) : v?.clone?.() ?? v, back = (v, w) => Array.isArray(w) ? (w.forEach((x, i) => { v[i] = back(v[i], x); }), v) : w?.isTexture || !w?.copy ? w : v.copy(w);
// called once, when everything that stays is there and nothing of a land is
export function lands(G) {
  const { P } = G, five = [P.scene, P.shadow, P.env, P.fx, P.over], first = live(), keys = new Set([...Object.keys(G), 'tune', 'pulse', 'cross', 'fetch', 'ahead', 'crossed', 'clips', 'crowd']), rules = { ...T }, shapes = { ...PREFABS };
  const own = ['land', 'lamps', 'night', 'onShadowPass', 'again', 'below', 'eye', 'near', 'far', 'air'].map(k => [k, P[k]]), nums = ['uWorld', 'uLd', 'uCty', 'uLA', 'uSea', 'uSand', 'uPool', 'uHush', 'tLS', 'uGap', 'uGapK', 'uBow', 'uGrid', 'uPow', 'uLawn', 'uLampN'].map(k => [k, clone(U[k].value)]); /* what lands write into the numbers all shaders share. The rest is the sky's and the camera's */
  let old = [], both = false;
  // What was compiled once is never compiled again: Safari needs seconds for the shaders of a land. three.js forgets one as soon as nobody has it, so the last material that is thrown away with it stays, emptied
  const kept = new Set(), held = new Set(), { dispose } = Material.prototype;
  Material.prototype.dispose = function () {
    const p = P.r.properties.get(this), l = [...p.programs?.values() ?? []];
    if (l.every(x => held.has(x))) return dispose.call(this);
    kept.add(this); for (const x of l) held.add(x); p.uniforms = this.uniforms = {};
  };
  for (const s of five) for (const o of s.children) o.userData.stay = true;
  return {
    // the land that is open goes. Its shaders stay until settle(): the next one wants most of them again
    clear() {
      P.rise(); /* whoever leaves from a room below the ground gives its light back first */
      for (const s of five) for (const o of [...s.children]) if (!o.userData.stay) s.remove(o);
      for (const k of Object.keys(G)) if (!keys.has(k)) delete G[k];
      for (const [k, v] of own) P[k] = v; P.mVol.uniforms.uAer.value.set(1, 0); /* the air is that over a city again */
      for (const [k, v] of nums) U[k].value = back(U[k].value, v);
      for (const c of P.envCam.children) { c.far = 4000; c.updateProjectionMatrix(); }
      for (const k in rules) if (k !== 'gravity') T[k] = rules[k]; /* a cheat may have changed that one */
      for (const k in PREFABS) if (!shapes[k]) delete PREFABS[k]; Object.assign(PREFABS, shapes); /* a shape that a land has made up for itself knows that land */
      home(); propGrid(); G.ui.chart?.off.abort(); G.ui.map = G.ui.chart = G.ui.wm = null; G.input.onUnlock = null; P.r.renderLists.dispose(); P.cars.length = 0; P.hid = true;
      const stay = reach([G, ...first], P.r); this.stay = [...stay].filter(o => o.isMaterial && o.defines);
      for (const o of live()) if (!stay.has(o) && !kept.has(o)) { if (!o.isMaterial) { o.dispose(); continue; } if (o.uniforms !== U) for (const k in o.uniforms) delete o.uniforms[k]; old.push(o); }
    },
    // the four lands are drawn by other shaders than New Meridian: what stays has to change over
    shade(land) {
      if (!!DEF.LAND === land) return;
      const set = d => { d.LAND = land && 1; }; set(DEF); both = true;
      for (const m of this.stay) { set(m.defines); m.needsUpdate = true; }
      const s = new Scene(), o = new Mesh(); s.children = this.stay.map(m => new Mesh(o.geometry, m)); P.r.compile(s, P.camera); /* all at once and now: the browser does it on the side while the land is being built */
    },
    settle() { for (const m of old) m.dispose(); old = []; },
    // somebody comes near a place of the other kind for the first time, or looks at it in the menu: its shaders are compiled one by one while the game goes on, so that already the first way over is a short one
    async ahead(land) {
      if (both || !!DEF.LAND === land) return; both = true;
      const o = new Mesh(), s = new Scene(), { programs } = P.r.info; s.add(o);
      for (const m of live()) {
        const d = m.defines, n = programs.length; if (!d || !('LAND' in d) || !!d.LAND === land) continue;
        o.material = new RawShaderMaterial({ glslVersion: m.glslVersion, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, defines: { ...d, LAND: land && 1 } });
        P.r.compile(s, P.camera); o.material.dispose(); if (programs.length > n) await new Promise(r => setTimeout(r, G.mode === 'play' ? 100 : 20));
        if (!!DEF.LAND === land) return; /* they are there already */
      }
    },
  };
}
