// Children made of a few soft pieces, for places where nobody from the crowd can sit: astride the animals of the carousel, both hands on the pole.
// The seat is at (0, 0, 0), they look along z, and the pole they hold stands at z = .3. About 1.2 metres tall when they climb down again.
import { put } from './carillon_bits.js';
import { ball, curve, mellow, ring, skin, tube } from './carillon_kit.js';
import { blob, egg, limb, su } from './valdorne_blob.js';
const { sin, cos, PI, abs, min, max, hypot } = Math, T = PI * 2;

// o: { skin, hair, long: long hair, top, stripe, legs, boots, hat, scarf, look: how far the head is turned }
export const child = o => (b, q) => {
  const cell = q ? .03 : .07, wool = c => b.scan('asphaltFine', c, { own: true, size: .22, wear: 0, rough: .95 }), i0 = b.n, both = f => { for (const s of [1, -1]) f(s); };
  const soft = (f, lo, hi, pen, e = cell) => blob(b, f, lo, hi, e, { pen, L: 1.3 });
  // legs over the saddle, boots in the straps
  soft((x, y, z) => { const a = abs(x); return su(su(egg(x, y - .055, z + .03, .125, .085, .11), limb(a, y, z, [.07, .05, -.01], [.235, .0, .17], .072, .055), .05), limb(a, y, z, [.235, .0, .17], [.262, -.25, .07], .053, .042), .03); },
    [-.34, -.31, -.18], [.34, .16, .26], () => wool(o.legs));
  soft((x, y, z) => { const a = abs(x); return su(limb(a, y, z, [.263, -.2, .068], [.265, -.31, .066], .053, .05), limb(a, y, z, [.265, -.325, .08], [.262, -.33, .17], .046, .043), .03); },
    [-.34, -.4, -.02], [.34, -.13, .24], () => b.s(o.boots, .3), q ? .024 : .07);
  // a thick jumper, arms round the pole
  const chest = (x, y, z) => su(egg(x, y - .19, z + .015, .128, .165, .098), egg(x, y - .3, z + .012, .125, .07, .082), .08);
  soft((x, y, z) => { const a = abs(x); return su(chest(x, y, z), su(limb(a, y, z, [.115, .318, -.01], [.168, .19, .1], .05, .043), limb(a, y, z, [.168, .19, .1], [.05, .245, .245], .043, .034), .02), .03); },
    [-.25, .0, -.16], [.25, .41, .3], (x, y) => wool(o.stripe && sin(y * 62) > .35 ? o.stripe : o.top));
  soft((x, y, z) => su(egg(abs(x) - .028, y - .252, z - .278, .03, .032, .036), egg(abs(x) - .02, y - .275, z - .29, .022, .014, .024), .015), [-.09, .19, .22], [.09, .33, .34], () => b.s(o.skin, .6), q ? .017 : .06); mellow(b, i0);
  if (!q) { b.s(o.hat ?? o.hair, .9); ball(b, 0, .55, 0, .125, 6, 4); b.s(o.skin, .6); ball(b, 0, .505, .03, .1, 6, 4); return; }
  put(b, 0, .375, .0, o.look ?? 0, 1, () => {
    // head: cheeks, chin, nose, ears
    soft((x, y, z) => { const a = abs(x); return su(su(su(egg(x, y - .115, z - .005, .083, .1, .094), egg(a - .032, y - .075, z - .052, .038, .034, .036), .03), egg(x, y - .1, z - .102, .0105, .012, .013), .012), min(egg(a - .086, y - .105, z + .004, .014, .024, .018), limb(x, y, z, [0, -.03, 0], [0, .05, .0], .042, .04)), .012); },
      [-.12, -.05, -.12], [.12, .23, .13], (x, y, z) => { const r = hypot(abs(x) - .05, y - .083, (z - .075) * .6); b.s(o.skin, .55); if (r < .03) b.s(rosy(o.skin, 1 - r / .03), .55); }, .0165);
    both(s => { b.s(0xf4f1ea, .2); put(b, s * .033, .122, .0865, s * .34, 1, () => { b.s(0xf4f1ea, .2); egg3(b, .0155, .013, .008); b.s(o.eyes ?? 0x3a2a1c, .1); put(b, 0, 0, .0052, 0, 1, () => egg3(b, .0082, .0092, .0042)); b.s(0x0c0a09, .05); put(b, 0, 0, .0082, 0, 1, () => egg3(b, .004, .0045, .0022)); });
      b.s(o.hair, .9); tube(b, curve([[s * .018, .143, .094], [s * .034, .1475, .0905], [s * .051, .142, .081]], 3), .0032, 5); });
    // a smile
    b.s(0x9c4a44, .5); tube(b, curve([[-.026, .0655, .0835], [-.012, .0575, .0925], [0, .0555, .0945], [.012, .0575, .0925], [.026, .0655, .0835]], 3), (t) => .0028 * (.4 + .6 * sin(t * PI)), 5);
    // hair in strands, longer behind if somebody likes it so
    const lock = (x, y, z) => .004 * sin(Math.atan2(x, -z) * 21 + y * 30);
    soft((x, y, z) => { const c = egg(x, y - .13, z + .014, .097, .102, .104) + lock(x, y, z), face = max(z - .035 - max(0, y - .165) * 1.2, .0) ; const f = o.long ? su(c, egg(x, y - .02, z + .07, .085, .12, .045) + lock(x, y, z), .03) : c; return max(f, z - .052 - max(0, y - .15) * .9, o.long ? -y - .1 : -(y - .06) * .9 - face); },
      [-.13, -.14, -.15], [.13, .25, .12], () => b.s(o.hair, .75), .02);
    if (o.hat) { // a knitted hat with a turned-up edge and a bobble
      const k = b.n, brim = o.brim ?? 0xe6dcc6, up = [[.103, .15], [.107, .172], [.106, .2], [.098, .23], [.076, .258], [.042, .276], [0, .28]]; wool(o.hat); skin(b, 56, 6, (u, v) => { const [r, y] = up[Math.round(v * 6)], a = -u * T, e = r * (1 + .018 * cos(a * 28)); return [cos(a) * e, y, sin(a) * e - .008]; });
      wool(brim); skin(b, 56, 6, (u, v) => { const a = -u * T, e = v * T, r = .106 + .011 * cos(e) + .0022 * cos(a * 28), y = .158 + .024 * sin(e); return [cos(a) * r, y, sin(a) * r - .008]; }); mellow(b, k);
      for (let i = 0; i < 40; i++) { const t = (i + .5) / 40 * 2 - 1, r = Math.sqrt(1 - t * t), a = i * 2.4; b.s(brim, .95); ball(b, cos(a) * r * .026, .3 + t * .024, -.008 + sin(a) * r * .026, .0105, 5, 3); } }
  });
  if (o.scarf) { wool(o.scarf); ring(b, [0, .36, .0], [0, 1, .12], .066, .026, 20, 8); tube(b, curve([[.03, .355, -.07], [.06, .29, -.115], [.055, .2, -.135], [.09, .12, -.16]], 4), (t, a) => .012 + .022 * abs(cos(a)), 8); }
};
const egg3 = (b, rx, ry, rz) => { const n = 10, m = 6, i0 = b.n; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * T, e = j / m * PI, k = [cos(a) * sin(e), -cos(e), sin(a) * sin(e)], N = [k[0] / rx, k[1] / ry, k[2] / rz], l = hypot(...N); b.v([k[0] * rx, k[1] * ry, k[2] * rz], N.map(v => v / l), i / n, j / m); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = i0 + j * (n + 1) + i; b.I.push(p, p + n + 1, p + n + 2, p, p + n + 2, p + 1); } };
const rosy = (c, t) => [16, 8, 0].reduce((s, k) => s | min(255, (c >> k & 255) * (1 + (k === 16 ? .1 : -.16) * t)) << k, 0);
export const KIDS = [
  { skin: 0xc99673, hair: 0x4a2f1c, top: 0xa8503a, stripe: 0xd8ccb2, legs: 0x3a4654, boots: 0xc29a34, hat: 0x38606a, scarf: 0xc9a858, look: .35 },
  { skin: 0x7e5238, hair: 0x1a1310, long: 1, top: 0xbf963c, legs: 0x5e3a46, boots: 0x6e2f2a, scarf: 0x44746a, look: -.4 },
  { skin: 0xdcb294, hair: 0x96502a, long: 1, top: 0x4c6e54, stripe: 0xd0cab6, legs: 0x4c4238, boots: 0x32485a, hat: 0x9c4436, eyes: 0x3f6a4a, look: .15 },
  { skin: 0xab7552, hair: 0x201610, top: 0x5c5280, legs: 0x2f3338, boots: 0x465c3c, hat: 0xc49c48, brim: 0x74465c, look: -.2 }];
