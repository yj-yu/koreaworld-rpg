// Small dormers on sheet metal roofs, set on any straight slope: windowed ones under a hipped cap and bare triangular air vents.
import { panel, shade } from '../../../lib/honam-kit.mjs';

/**
 * Dormer on a slope that climbs k metres a metre inwards. f is the frame of the wall below, the front of the dormer stands at depth d
 * (negative: behind the wall face) where the roof has the height y. w, h: size of the front below its eave (h 0 leaves a triangle),
 * rise: height of the cap, hip: how far the cap leans back at the front (0: a gable), over: overhang.
 */
export function dormer(b, f, u, y, d, w, h, k, { rise = w * .3, hip = w * .4, over = .22, roof, wall = 0xe4e2da, dark = 0x2c3134, lights = 2 } = {}) {
  const e = y + h, half = w / 2 + over, low = e - over * rise / (w / 2), top = e + rise, back = v => d - (v - y) / k;
  if (h) {
    panel(b, f, u - w / 2, u + w / 2, y - .3, e, d, wall); panel(b, f, u - w / 2 + .12, u + w / 2 - .12, y + h * .18, e - .06, d + .015, dark, 1);
    for (let i = 1; i < lights; i++) { const v = u - w / 2 + w * i / lights; panel(b, f, v - .025, v + .025, y + h * .18, e - .06, d + .03, wall); }
    for (const s of [-1, 1]) { const T = [f(u + s * w / 2, y, d), f(u + s * w / 2, e, back(e)), f(u + s * w / 2, e, d)]; b.pushTri(0, ...(s > 0 ? T : [T[0], T[2], T[1]]), shade(wall, .85)); }
  }
  // Front of the cap: a sloping triangle, or for a vent the dark opening itself set back under the edge.
  const A = s => f(u + s * half, low, d + over), D = f(u, top, hip ? d - hip : d + over), under = shade(roof, .6);
  if (hip) b.pushTri(0, A(-1), A(1), D, shade(roof, 1.08)); else b.pushTri(0, f(u - w / 2, e, d), f(u + w / 2, e, d), f(u, top - .05, d), dark);
  for (const s of [-1, 1]) {
    const q = [A(s), f(u + s * half, low, back(low)), f(u, top, back(top)), D]; b.pushQuad(0, ...(s > 0 ? q : [...q].reverse()), roof);
    if (!hip) { const v = q.map(([x, t, z]) => [x, t - .05, z]); b.pushQuad(0, ...(s > 0 ? [...v].reverse() : v), under); }
  }
  if (hip) b.pushQuad(0, f(u - half, low, d), f(u + half, low, d), A(1), A(-1), under);
}
