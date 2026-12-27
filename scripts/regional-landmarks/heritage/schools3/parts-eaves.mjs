// What sits on the hipped roofs of school halls: long eyebrow dormers and the white ventilation stacks along the eaves.
import { addBox, addPolyFrustum, jitter, panel, shade } from '../../../lib/honam-kit.mjs';

/**
 * Eyebrow dormer: a low strip of louvres whose roof swings down to the main slope at both ends. f: wall frame parallel to the eave,
 * d: where its front stands, y: height of the main roof there, k: rise of the main roof a metre.
 */
export function eyebrow(b, f, u0, u1, y, d, k, { h = .9, end = 1.7, pitch = .18, hex, dark = 0x24352c, over = .3 } = {}) {
  const back = h / (k - pitch), P = (u, v, e) => f(u, y + v, d + e), T = v => v + .03;
  panel(b, f, u0, u1, y - .1, y + h, d, dark, 0); for (let i = 1; i < 4; i++) panel(b, f, u0, u1, y + h * i / 4 - .03, y + h * i / 4 + .03, d + .02, shade(hex, .75));
  const F0 = P(u0, T(h - pitch * over), over), F1 = P(u1, T(h - pitch * over), over), B0 = P(u0 + .4, T(k * back), -back), B1 = P(u1 - .4, T(k * back), -back), E0 = P(u0 - end, .02, over * .4), E1 = P(u1 + end, .02, over * .4);
  b.pushQuad(0, F0, F1, B1, B0, jitter(b, hex, .03)); b.pushTri(0, E0, F0, B0, shade(hex, .92)); b.pushTri(0, F1, E1, B1, shade(hex, .92));
  // Dark mouth below the falling ends, and the soffit.
  b.pushTri(0, P(u0 - end, 0, 0), P(u0, 0, 0), P(u0, h, 0), dark); b.pushTri(0, P(u1, 0, 0), P(u1 + end, 0, 0), P(u1, h, 0), dark);
  b.pushQuad(0, P(u0, h - .06, 0), P(u1, h - .06, 0), P(u1, h - .06 - pitch * over, over), P(u0, h - .06 - pitch * over, over), shade(hex, .5));
  b.pushQuad(0, P(u0, h - .06 - pitch * over, over), P(u1, h - .06 - pitch * over, over), F1, F0, shade(hex, .85));
}

/** White stack with a pyramid cap and a slot under it, standing on the edge of a roof. */
export function stack(b, x, z, y0, y1, { w = .55, hex = 0xe9e8e1 } = {}) {
  const r = w / 2; addBox(b, x - r, x + r, y0, y1, z - r, z + r, hex); addBox(b, x - r * 1.3, x + r * 1.3, y1, y1 + .1, z - r * 1.3, z + r * 1.3, hex, 0, { bottom: true });
  addBox(b, x - r * .8, x + r * .8, y1 + .1, y1 + .28, z - r * .8, z + r * .8, 0x4c4a45);
  addPolyFrustum(b, { cx: x, cz: z, y0: y1 + .28, y1: y1 + .62, r0: w * .95, r1: .05, sides: 4, hex });
}
