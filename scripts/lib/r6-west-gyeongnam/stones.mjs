// Loose stone work and carved figures for the tomb and stream sites.
import { addBox, addPolyFrustum, addTaperedBox, mulberry32 } from '../leveled-kit.mjs';
import { tone } from './timber.mjs';

/** Bilinear ground heights over a grid that starts at [x0, z0] with one step. */
export const field = (x0, z0, step, rows) => (x, z) => {
  const u = Math.max(0, Math.min(rows[0].length - 1.001, (x - x0) / step)), v = Math.max(0, Math.min(rows.length - 1.001, (z - z0) / step)), i = u | 0, j = v | 0, a = u - i, b = v - j;
  return (rows[j][i] * (1 - a) + rows[j][i + 1] * a) * (1 - b) + (rows[j + 1][i] * (1 - a) + rows[j + 1][i + 1] * a) * b;
};

/** Dry stone wall along points [x, z], its foot on ground(x, z). */
export function dryWall({ b, d }, pts, ground, { h = 1, t = .7, hex = 0x8f897d, seed = 1, step = 1.6, skirt = 1 } = {}) {
  const rng = mulberry32(seed);
  for (let k = 0; k + 1 < pts.length; k++) {
    const [p, q] = [pts[k], pts[k + 1]], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / step)), ux = (q[0] - p[0]) / len, uz = (q[1] - p[1]) / len;
    for (let i = 0; i < n; i++) {
      const s0 = len * i / n - (i ? 0 : t * .3), s1 = len * (i + 1) / n + (i === n - 1 ? t * .3 : 0), P = (s, o, y) => { const x = p[0] + ux * s, z = p[1] + uz * s; return [x - uz * o, ground(x, z) + y, z + ux * o]; }, j = () => (rng() - .5) * .16;
      const w = t / 2, a = h + j(), c = tone(hex, .84 + rng() * .3);
      for (const o of [-1, 1]) { b.pushQuad(0, P(s0, o * (w + .08), -skirt), P(s1, o * (w + .08), -skirt), P(s1, o * w, a), P(s0, o * w, a), c);
        for (let m = 0; m < 3; m++) { const x = s0 + (s1 - s0) * (.05 + rng() * .5), r = .3 + rng() * .4, y = .1 + m * h * .3, u = h * .26, off = o * (w + .075 * (1 - (y + u) / h) + .03); d.pushQuad(0, P(x, off, y), P(x + r, off, y + j() * .4), P(x + r * .9, off, y + u), P(x + .05, off, y + u * .9), tone(hex, .75 + rng() * .5)); } }
      b.pushQuad(0, P(s0, -w, a), P(s1, -w, a), P(s1, w, a), P(s0, w, a), tone(hex, .95 + rng() * .25));
    }
  }
}

/** Standing stone official (civil: hands on a tablet, soldier: hands on a sword). Faces +z. */
export function official({ b, d }, x, z, y, { h = 1.7, sword = false, hex = 0xb1aca1 } = {}) {
  const k = h / 1.7, f = (y0, y1, r0, r1, sides = 6, q = hex) => addPolyFrustum(b, { cx: x, cz: z, y0: y + y0 * k, y1: y + y1 * k, r0: r0 * k, r1: r1 * k, sides, hex: q });
  addBox(b, x - .36 * k, x + .36 * k, y - .5, y + .1, z - .3 * k, z + .3 * k, tone(hex, .85)); f(.1, .95, .3, .24); f(.95, 1.25, .27, .2); f(1.25, 1.5, .11, .12, 7, tone(hex, 1.06)); f(1.5, 1.58, .2, .17); f(1.58, 1.74, .13, sword ? .03 : .1);
  addBox(b, x - .3 * k, x + .3 * k, y + .78 * k, y + .98 * k, z + .1 * k, z + .3 * k, tone(hex, 1.04), 0, { bottom: true });
  if (sword) addBox(d, x - .04, x + .04, y + .1, y + .95 * k, z + .28 * k, z + .34 * k, tone(hex, .9)); else addBox(d, x - .05, x + .05, y + .85 * k, y + 1.22 * k, z + .28 * k, z + .33 * k, tone(hex, 1.08));
}

/** Crouching stone beast facing +z. */
export function beast({ b }, x, z, y, { k = 1, hex = 0xb1aca1 } = {}) {
  const taper = (cx, cz, w, l, y0, y1, t, q) => addTaperedBox(b, cx - w, cx + w, cz - l, cz + l, cx - w * t, cx + w * t, cz - l * t, cz + l * t, y + y0 * k, y + y1 * k, q);
  addBox(b, x - .32 * k, x + .32 * k, y - .5, y + .12, z - .52 * k, z + .52 * k, tone(hex, .85));
  taper(x, z - .26 * k, .2 * k, .2 * k, .12, .5, 1.05, tone(hex, .95)); taper(x, z - .24 * k, .21 * k, .21 * k, .5, .7, .55, hex);
  taper(x, z + .06 * k, .17 * k, .18 * k, .3, .82, .8, hex); for (const s of [-1, 1]) taper(x + s * .12 * k, z + .22 * k, .06 * k, .07 * k, .12, .5, .9, tone(hex, .92));
  taper(x, z + .24 * k, .13 * k, .16 * k, .72, .9, 1.15, tone(hex, 1.02)); taper(x, z + .22 * k, .15 * k, .18 * k, .9, 1.04, .5, tone(hex, 1.08));
}

/** Upright stone tablet with a roof stone on a block, front toward +z. */
export function stele({ b, d }, x, z, y, { w = .62, h = 1.7, t = .26, base = .45, roof = true, hex = 0x6f6d69, stone = 0xaaa499 } = {}) {
  addBox(b, x - w * .85, x + w * .85, y - .6, y + base, z - t * 1.6, z + t * 1.6, stone); addBox(b, x - w / 2, x + w / 2, y + base, y + base + h, z - t / 2, z + t / 2, hex);
  if (roof) { const u = y + base + h, W = w * .85, D = t * 1.9; addBox(b, x - W, x + W, u, u + .1, z - D, z + D, tone(stone, .95), 0, { bottom: true }); for (const s of [-1, 1]) b.pushQuad(0, [x - W, u + .1, z + s * D], [x + W, u + .1, z + s * D], [x + W * .6, u + .42, z], [x - W * .6, u + .42, z], tone(stone, 1.05)); for (const s of [-1, 1]) b.pushTri(0, [x + s * W, u + .1, z - D], [x + s * W, u + .1, z + D], [x + s * W * .6, u + .42, z], stone); }
  for (let i = 0; i < 6; i++) d.pushQuad(0, [x - .11, y + base + h * (.12 + i * .135), z + t / 2 + .012], [x + .11, y + base + h * (.12 + i * .135), z + t / 2 + .012], [x + .11, y + base + h * (.21 + i * .135), z + t / 2 + .012], [x - .11, y + base + h * (.21 + i * .135), z + t / 2 + .012], tone(hex, 1.5));
}
