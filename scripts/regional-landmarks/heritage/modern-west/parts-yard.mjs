// What stands around the buildings: planters, shrubs, a palm, lamps, plaques, downpipes, bollards.
import { addBox, addPolyFrustum, addStrut, bar, jitter, shade } from '../../../lib/honam-kit.mjs';
import { addBlob } from '../../../lib/heritage-park-kit.mjs';

const GREEN = 0x46603a;

// Low granite wall round a bed of earth, x0..x1 by z0..z1.
export function planter(b, x0, x1, z0, z1, h, hex, { t = .22, deep = -2.5 } = {}) {
  addBox(b, x0 + .1, x1 - .1, 0, h - .1, z0 + .02, z1 - .1, 0x5b4a3a);
  for (const [a, c, e, g] of [[x0, x1, z1 - t, z1], [x0, x0 + t, z0, z1], [x1 - t, x1, z0, z1]]) {
    const long = Math.max(c - a, g - e), n = Math.max(1, Math.round(long / 1.5)), alongX = c - a > g - e;
    for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n; addBox(b, alongX ? a + long * p : a, alongX ? a + long * q : c, deep, h, alongX ? e : e + long * p, alongX ? g : e + long * q, jitter(b, hex, .07)); }
  }
}

export const shrub = (b, x, z, r, y = 0, hex = GREEN, seed = 3) => addBlob(b, { x, y: y + r * .6, z, rx: r, ry: r * .8, rz: r, hex, seed });
export const cone = (b, x, z, r, h, y = 0, hex = GREEN) => addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + h, r0: r, r1: 0, sides: 7, hex, altHex: shade(hex, .8) });
// Pine shrub clipped into a wide cushion.
export function cushionPine(b, x, z, r, y = 0) {
  addStrut(b, [x, y, z], [x + r * .1, y + r * .7, z], .1, 0x5a4636);
  [[0, 0, 1], [-.55, .1, .6], [.6, -.05, .6]].forEach(([u, v, k], i) => addBlob(b, { x: x + u * r, y: y + r * (.75 - i * .08), z: z + v * r, rx: r * k, ry: r * .42 * k, rz: r * .8 * k, hex: 0x3f5a35, seed: 5 + i }));
}
// Windmill palm: a hairy trunk and a head of fans.
export function palm(b, x, z, h, y = 0) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + h, r0: .16, r1: .13, sides: 6, hex: 0x6b5842 });
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, up = .75 - i * .085, l = 1.05, c = Math.cos(a), s = Math.sin(a), P = (r, t, w) => [x + c * r - s * w, y + h + t, z + s * r + c * w];
    const tip = l * Math.cos(up * .9), rise = l * Math.sin(up);
    b.pushQuad(0, P(.1, 0, 0), P(tip * .75, rise * .8, .42), P(tip * 1.2, rise * .75 - .2, 0), P(tip * .75, rise * .8, -.42), jitter(b, 0x4b6a3c, .15));
  }
}

export function globe(b, x, y, z, r = .16) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y - r, y1: y, r0: r * .55, r1: r, sides: 8, hex: 0xf0e6cc, bucket: 2, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + r, r0: r, r1: r * .5, sides: 8, hex: 0xf0e6cc, bucket: 2 });
}
// Downpipe with a hopper on a wall frame.
export function downpipe(b, f, u, y0, y1, hex = 0x7b7f7c, d = 0) {
  addStrut(b, f(u, y0, d + .09), f(u, y1, d + .09), .055, hex);
  bar(b, f, u - .12, u + .12, y1 - .08, y1 + .16, d, d + .2, hex);
}
// Sloping information stone on a granite foot, as the heritage service sets beside registered buildings.
export function plaque(b, x, z, y = 0) {
  addBox(b, x - .55, x + .55, y - 1, y + .3, z - .3, z + .35, 0xa39c90);
  b.pushQuad(0, [x - .45, y + .32, z + .3], [x + .45, y + .32, z + .3], [x + .45, y + .72, z - .22], [x - .45, y + .72, z - .22], 0x3f4346);
  addBox(b, x - .5, x + .5, y + .3, y + .68, z - .3, z - .23, 0x8f887c);
}
export const bollard = (b, x, z, h = .75, r = .2) => addPolyFrustum(b, { cx: x, cz: z, y0: -1.5, y1: h, r0: r, r1: r * .92, sides: 8, hex: 0xb0a898 });
