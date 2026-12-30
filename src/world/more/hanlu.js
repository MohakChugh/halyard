// More of Hanlu Bay: what was added to the city, its harbour and its country. This file only puts it together; hanlu_kit.js has the tools, every part of the map its own file.
import { Kit } from './hanlu_kit.js';
import { dragon } from './hanlu_dragon.js';
import { market, bank, kiteHill, MARKET, BARGE, quay } from './hanlu_harbour.js';
import { oldNod } from './hanlu_sea.js';
import { moonGate, cloudleaf } from './hanlu_hills.js';
import { rope } from './hanlu_moon.js';
import { lake } from './hanlu_lake.js';
import { springs } from './hanlu_springs.js';
import { patience } from './hanlu_landing.js';
import { hush } from './hanlu_hush.js';
import { garden } from './hanlu_garden.js';
import { cooks } from './hanlu_cooks.js';
import { wash } from './hanlu_wash.js';
import { readWalls } from './carillon_town.js';
import { survey, town } from './hanlu_town.js';
import { kiosks } from './hanlu_kiosk.js';
import { tables } from './hanlu_tables.js';
import { kerb } from './hanlu_kerb.js';
import { villages } from './hanlu_village.js';
import { Alive } from './hanlu_live.js';
export default {
  build(c) { c.walls = readWalls(c.C); const k = c.more = new Kit(c); k.own(() => { const body = dragon(k); market(k); bank(k); kiteHill(k); oldNod(k); moonGate(k); cloudleaf(k); rope(k); lake(k); springs(k); patience(k); hush(k); garden(k, body); wash(k, cooks(k)); }); },
  street(st, c) {
    const k = c.more; for (let x = -540; x < -292; x += 9) k.sweep(st, x, quay(x) + 3, 7, /^(rail|bench|pit)$/);
    k.sweep(st, MARKET[0], quay(MARKET[0]) - 2, 7); k.sweep(st, BARGE[0], BARGE[1], 40); const seen = survey(st, c); town(k, st, c, seen); kiosks(k, st); tables(k, st); kerb(k, st); k.unplant(st); villages(k, st, c, seen); k.street(st);
  },
  async dress(props, c, breath) { await c.more.dress(props, breath); },
  live(G) { return new Alive(G); }
};
