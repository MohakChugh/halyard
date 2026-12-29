// A duck of rubber, a hand high: it goes round and round in the lowest of the Nine Basins.
import { ball } from './valdorne_shapes.js';
import { blob, egg, su } from './valdorne_blob.js';
export function duck(b) {
  const body = (x, y, z) => su(egg(x, y - .055, z, .085, .06, .115), egg(x, y - .15, z - .05, .05, .048, .052), .05), tail = (x, y, z) => egg(x, y - .1, z + .105, .032, .03, .05);
  b.s(0xf3c21f, .28); blob(b, (x, y, z) => su(body(x, y, z), tail(x, y, z), .045), [-.11, -.02, -.18], [.11, .22, .14], .0125);
  b.s(0xe8691c, .3); ball(b, [0, .143, .106], [.027, .010, .026], 9, 6); ball(b, [0, .131, .102], [.021, .006, .021], 8, 5);
  for (const e of [1, -1]) {
    b.s(0x14110f, .06); ball(b, [e * .031, .167, .083], .0085, 8, 6);
    b.s(0xf8f4e8, .2); ball(b, [e * .034, .1705, .0895], .0025, 5, 4);
    b.s(0xe5b218, .3); ball(b, [e * .078, .062, -.012], [.02, .032, .058], 9, 6);
  }
  return b;
}
