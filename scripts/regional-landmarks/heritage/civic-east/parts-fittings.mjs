// Metalwork set on the walls of the offices: window guards and the pipes of eave gutters.
import { addBox, addPolyFrustum, addStrut, bar, panel, shade } from '../../../lib/honam-kit.mjs';

const { max, round } = Math;

/** Cage of upright bars before a window, `out` metres off the wall. */
export function guard(b, f, u0, u1, y0, y1, { out = .22, step = .16, hex = 0x4a3b33, d = 0, rails = [0, .33, .66, 1] } = {}) {
  const n = max(2, round((u1 - u0) / step));
  for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; panel(b, f, u - .014, u + .014, y0, y1, d + out, hex); }
  for (const t of rails) { const y = y0 + (y1 - y0) * t; bar(b, f, u0 - .03, u1 + .03, y - .022, y + .022, d + out - .03, d + out + .02, hex); }
  for (const u of [u0, u1]) for (const y of [y0, y1]) addStrut(b, f(u, y, d), f(u, y, d + out), .022, hex);
}

/** Pipe from the eave gutter back to the wall and down. */
export function eavePipe(b, f, u, top, over, y0 = .1, hex = 0xb9b7ab, r = .045) {
  addStrut(b, f(u, top, over), f(u, top - .38, .1), r, hex);
  addStrut(b, f(u, top - .36, .1), f(u, y0, .1), r, hex);
}

/** Low light of slats in a pale frame, as set high in the gables of timber offices. */
export function slatLight(b, f, u0, u1, y0, y1, { frame = 0xb9bdb6, slat = 0x8d9790, dark = 0x33302b, d = 0, n = max(2, round((y1 - y0) / .13)) } = {}) {
  panel(b, f, u0, u1, y0, y1, d + .01, dark);
  for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * i / n, h = (y1 - y0) / n; b.pushQuad(0, f(u0, y + h * .1, d + .08), f(u1, y + h * .1, d + .08), f(u1, y + h * .8, d + .02), f(u0, y + h * .8, d + .02), slat); }
  for (const [p, q, r, s] of [[u0 - .06, u1 + .06, y1, y1 + .07], [u0 - .06, u1 + .06, y0 - .07, y0], [u0 - .06, u0, y0, y1], [u1, u1 + .06, y0, y1]]) bar(b, f, p, q, r, s, d, d + .1, frame);
}

/** Survey benchmark: a dressed stone post with a rounded pin on top, sunk in a square of kerb stones. */
export function benchmark(b, x, z, { h = .28, hex = 0xb1aa9b } = {}) {
  for (const s of [-1, 1]) { addBox(b, x - .62, x + .62, -1.4, .1, z + s * .56 - .08, z + s * .56 + .08, shade(hex, .85)); addBox(b, x + s * .56 - .08, x + s * .56 + .08, -1.4, .1, z - .5, z + .5, shade(hex, .85)); }
  addPolyFrustum(b, { cx: x, cz: z, y0: -1.2, y1: h, r0: .24, r1: .21, sides: 4, hex, rotation: Math.PI / 4 });
  addPolyFrustum(b, { cx: x, cz: z, y0: h, y1: h + .05, r0: .06, r1: .03, sides: 6, hex: shade(hex, .6) });
}
