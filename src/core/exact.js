// Sine, cosine, their inverses, hypot, exp, log and powers out of + - * / and sqrt only. The built-in ones may differ in the last digit from browser to browser, and the city is grown by thousands of
// decisions from one random sequence: a single flipped "is it wider?" would give every player on another browser another city, with missions in mid-air. World building therefore uses only these.
// The polynomials are the classic public ones from fdlibm (Sun Microsystems, 1993: "Permission to use, copy, modify, and distribute this software is freely granted, provided that this notice is preserved.").
const poly = (z, c) => { let r = 0; for (let i = c.length - 1; i >= 0; i--) r = r * z + c[i]; return r; };
const S1 = -1.66666666666666324348e-01, S = [8.33333333332248946124e-03, -1.98412698298579493134e-04, 2.75573137070700676789e-06, -2.50507602534068634195e-08, 1.58969099521155010221e-10];
const C = [4.16666666666666019037e-02, -1.38888888888741095749e-03, 2.48015872894767294178e-05, -2.75573143513906633035e-07, 2.08757232129817482790e-09, -1.13596475577881948265e-11];
const lost = (a, b, p) => { const s = 134217729 * a, h = s - (s - a), l = a - h, t = 134217729 * b, H = t - (t - b), L = b - H; return l * L - (p - h * H - l * H - h * L); }; // what rounding took from the product p = a * b
// Sine, `q` quarter turns further on. The angle is reduced with pi/2 in three pieces, so multiples of a right angle come out clean; the large terms keep what rounding took, so nearly every result is the closest number there is.
const turn = (a, q) => {
  const n = Math.round(a * .636619772367581382433), t = a - n * 1.57079632673412561417, w = n * 6.07710050630396597660e-11, r = t - w, v = n * 2.02226624871116645580e-21, e = t - r - w, u = r - v, g = n * 8.47842766036889956997e-32 - (r - u - v) - e, x = u - g, y = u - x - g, z = x * x, f = lost(x, x, z);
  q = q + n & 3; let s; if (q & 1) { const h = .5 * z, o = 1 - h; s = o + (1 - o - h - .5 * f + (z * z * poly(z, C) - x * y)); } else { const c = z * x, p = c * S1, o = x + p; s = o + (x - o + p + (lost(c, S1, p) + (f * x + lost(z, x, c)) * S1 + c * z * poly(z, S) + y * (1 - .5 * z))); } return q > 1 ? -s : s;
};
export const sin = a => turn(a, 0), cos = a => turn(a, 1);
const HI = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800], LO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
const A0 = [3.33333333333329318027e-01, 1.42857142725034663711e-01, 9.09088713343650656196e-02, 6.66107313738753120669e-02, 4.97687799461593236017e-02, 1.62858201153657823623e-02], A1 = [-1.99999999998764832476e-01, -1.11111104054623557880e-01, -7.69187620504482999495e-02, -5.83357013379057348645e-02, -3.65315727442169155270e-02];
export const atan = v => {
  let x = Math.abs(v), i = -1; if (x > 1e19) return v < 0 ? -HI[3] : HI[3];
  if (x >= 2.4375) { i = 3; x = -1 / x; } else if (x >= 1.1875) { i = 2; x = (x - 1.5) / (1 + 1.5 * x); } else if (x >= .6875) { i = 1; x = (x - 1) / (x + 1); } else if (x >= .4375) { i = 0; x = (2 * x - 1) / (2 + x); }
  const z = x * x, w = z * z, s = x * (z * poly(w, A0) + w * poly(w, A1)), r = i < 0 ? x - s : HI[i] - (s - LO[i] - x); return v < 0 ? -r : r;
};
export const atan2 = (y, x) => {
  if (y === 0) return x > 0 || Object.is(x, 0) ? y : Object.is(y, -0) ? -Math.PI : Math.PI; if (x === 0) return y < 0 ? -HI[3] : HI[3];
  const a = atan(Math.abs(y / x)), r = x > 0 ? a : Math.PI - (a - 1.2246467991473531772e-16); return y < 0 ? -r : r;
};
export const asin = v => atan2(v, Math.sqrt(1 - v * v));
export const hypot = (a, b, c) => { const m = Math.max(Math.abs(a), Math.abs(b), Math.abs(c ?? 0)); if (!m) return 0; a /= m; b /= m; const p = a * a, q = b * b, s = p + q; return Math.sqrt(c === undefined ? s : s + (c / m * (c / m) - (s - p - q))) * m; };
const LN = [6.93147180369123816490e-01, 1.90821492927058770002e-10], E = [1.66666666666666019037e-01, -2.77777777770155933842e-03, 6.61375632143793436117e-05, -1.65339022054652515390e-06, 4.13813679705723846039e-08], L = [6.666666666666735130e-01, 3.999999999940941908e-01, 2.857142874366239149e-01, 2.222219843214978396e-01, 1.818357216161805012e-01, 1.531383769920937332e-01, 1.479819860511658591e-01];
export const exp = v => { if (v < -745) return 0; let k = Math.round(v * 1.44269504088896338700); const h = v - k * LN[0], l = k * LN[1], x = h - l, t = x * x, c = x - t * poly(t, E); let y = 1 - (l - x * c / (2 - c) - h); for (; k > 0; k--) y *= 2; for (; k < 0; k++) y /= 2; return y; };
export const log = x => { let k = 0; for (; x > 1.4142135623730951; k++) x /= 2; for (; x > 0 && x < .7071067811865476; k--) x *= 2; const f = x - 1, s = f / (2 + f), z = s * s, h = .5 * f * f; return k * LN[0] - (h - (s * (h + z * poly(z, L)) + k * LN[1]) - f); };
export const pow = (x, e) => x > 0 ? exp(e * log(x)) : 0;
