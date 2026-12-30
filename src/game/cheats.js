// Cheat codes. The word is the code: type it on the Cheats page or pick it from the list there. Switches last until the page is closed; what is unlocked stays in the save.
import { ROLES } from './roles.js'; import { T } from './tuning.js'; import { PLACES } from './cast.js'; import { here } from '../world/here.js'; import { landAt, toWorld } from '../world/atlas.js';
const gravity = T.gravity, skills = G => (G.save.role ?? ROLES.halyard).skills;
// story: makes no sense without missions and without anybody to fight, so Explore does not show it
export const CHEATS = [
  ['When you are stuck', [
    { code: 'NEXTSTEP', story: 1, text: 'Skips this step of the job you are on.', run: G => G.quests.skip() || 'There is no job to skip right now' },
    { code: 'SHORTCUT', text: 'Takes you straight to the marker.', run: G => go(G) || 'Nothing is marked right now' },
    { code: 'NOCLOCK', story: 1, text: 'Jobs never run out of time.' }]],
  ['Stronger', [
    { code: 'IRONCOAT', story: 1, text: 'Nothing hurts you.' },
    { code: 'HEAVYHAND', story: 1, text: 'One blow knocks anybody out.' },
    { code: 'FULLSPOOL', text: 'Zips, gadgets and focus never run out, and no gauge ever does.' }]],
  ['Other rules', [
    { code: 'FEATHER', text: 'You fall slower and jump higher.', set: on => { T.gravity = gravity * (on ? .5 : 1); } },
    { code: 'SLOWTIDE', text: 'Everything moves at half speed.', set: (on, G) => { G.scale = on ? .5 : 1; } }]],
  ['Stays in your save', [
    { code: 'SKYLIGHT', story: 1, text: 'Every mast is on: the whole map is clear and you can travel anywhere.', has: (d, G) => G.world.masts.every(m => d.mast[m.D]), run: G => { for (const m of G.world.masts) G.save.d.mast[m.D] = 1; G.ui.map.veil(G.save.d.mast); return true; } },
    { code: 'OLDHAND', story: 1, text: 'Every skill is learned.', has: (d, G) => skills(G).every(k => d.sk[k.id]), run: G => { for (const k of skills(G)) G.save.d.sk[k.id] = 1; G.save.apply(G.S, G.combat); return true; } },
    { code: 'WARDROBE', story: 1, text: 'Every suit is yours.', has: (d, G) => d.suits || !G.save.role.suits, run: G => { G.save.d.suits = 1; return true; } }]],
];
export const cheating = G => Object.values(G.cheat).some(Boolean), find = t => CHEATS.flatMap(g => g[1]).find(c => c.code === t.toUpperCase().replace(/[^A-Z]/g, ''));
// next to whatever is marked: on the roof of a runaway, in the air over a gate, beside a person. A marker keeps its place in the world when somebody goes over a border, and can be set on any city of the world map:
// then into that land first, and there from above (top), because its height was measured in another one
function go(G, top) { const W = G.world, S = G.S; W.build(); const p = W.pins.find(p => p.pin) ?? W.list.find(p => p.pin), car = G.traffic.cars.find(c => c.rush); if (!p) return false;
  const to = landAt(...toWorld(here.id, p.x, p.z)); if (!to) return 'There is no land at the marker'; if (to !== here.id) return here.open === false ? here.why : !!G.cross(to, { veil: 'plain', way: G.border.way() }).then(ok => ok === false ? G.ui.toast(`${PLACES[to].name} is not on this device yet`, 'Not today') : go(G, 600));
  top ??= p.y + 1; let f = G.col.floor(p.x, p.z, top).y, up = p.y - f > 4; if (!G.col.clear(p.x, up ? p.y + 6 : f, p.z, 0)) { f = G.col.floor(p.x, p.z, top = p.y + 700).y; up = false; } /* the marker of a view lies in the middle of its house or under its roof: onto the roof */ let at = [p.x, up ? p.y + 6 : f, p.z]; for (let k = 0; k < 8 && !up; k++) { const x = Math.sin(k * .785), z = Math.cos(k * .785); if (Math.abs(G.col.floor(p.x + x * 3, p.z + z * 3, top).y - f) < .5 && !G.col.ray(p.x, f + 1, p.z, x, 0, z, 3.6, {})) { at = [p.x + x * 3, f, p.z + z * 3]; break; } }
  G.warp(at, () => { if (!car) return; S.reset(car.x, car.H + .5, car.z); S.v.set(Math.sin(car.yaw) * car.v, 0, Math.cos(car.yaw) * car.v); }, car?.yaw); return true; }
