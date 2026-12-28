// Classical entrances of schools: Tuscan columns, pediments, balustrades and stone faced arches.
import { addBox, addEntasisPillar, addPolyFrustum, bar, shade } from '../../../lib/honam-kit.mjs';
import { raking } from '../modern-west/parts-walls.mjs';
import { banded } from '../schools-west/parts-walls.mjs';

/** banded() for walls with round-headed openings whose bars are flat ('lite'): adds the curved soffit such openings lack. */
export function arched(b, f, u0, u1, y0, y1, openings, wall) {
  banded(b, f, u0, u1, y0, y1, openings, wall);
  for (const { u, y, w, h, depth, kind } of openings) if (kind === 'arch') for (let i = 0, n = 6, r = w / 2; i < n; i++) {
    const P = (j, d) => { const a = Math.PI * (1 - j / n); return f(u + r * Math.cos(a), y + h - r + r * Math.sin(a), d); };
    b.pushQuad(0, P(i, 0), P(i, -depth), P(i + 1, -depth), P(i + 1, 0), shade(wall.hex, .7));
  }
}

/** Tuscan column: square plinth, round base, swelling shaft, round capital and square slab. */
export function tuscan(b, x, z, y0, y1, r, hex, { sides = 10 } = {}) {
  const ring = (a, c, r0, r1) => addPolyFrustum(b, { cx: x, cz: z, y0: a, y1: c, r0, r1, sides, hex: shade(hex, 1.04) });
  addBox(b, x - r * 1.35, x + r * 1.35, y0, y0 + r * .55, z - r * 1.35, z + r * 1.35, hex);
  ring(y0 + r * .55, y0 + r * .95, r * 1.3, r * 1.12);
  addEntasisPillar(b, x, z, y0 + r * .95, y1 - r * .9, r, r * .98, r * .84, hex, sides);
  ring(y1 - r * .9, y1 - r * .45, r * .88, r * 1.2);
  addBox(b, x - r * 1.28, x + r * 1.28, y1 - r * .45, y1, z - r * 1.28, z + r * 1.28, shade(hex, 1.04), 0, { bottom: true });
}

/** Triangular gable on an entablature. The field lies at depth d, the raking cornice stands `out` in front of it. */
export function pediment(b, f, half, y0, rise, d, { field, trim, out = .3, band = .5, lift = .22, drop = .1 } = {}) {
  bar(b, f, -half, half, y0 - band, y0 - .16, 0, d, trim); bar(b, f, -half - out * .8, half + out * .8, y0 - .16, y0, 0, d + out, trim);
  b.pushTri(0, f(-half, y0, d), f(half, y0, d), f(0, y0 + rise, d), field);
  const e = half + out * .8, g = (u, y, q) => f(u, y, q + d); raking(b, g, [[-e, y0], [0, y0 + rise * e / half], [e, y0]], trim, { layers: [[-drop, lift, out]], back: -d });
}

/** Balustrade of tapering posts between p and q [x, z] on height y. */
export function balustrade(b, p, q, y, hex, { h = .85, step = .45, post = .3 } = {}) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / step)), alongX = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]);
  const rail = (a, c, w) => (alongX ? addBox(b, Math.min(p[0], q[0]), Math.max(p[0], q[0]), y + a, y + c, p[1] - w, p[1] + w, hex, 0, { bottom: true }) : addBox(b, p[0] - w, p[0] + w, y + a, y + c, Math.min(p[1], q[1]), Math.max(p[1], q[1]), hex, 0, { bottom: true }));
  rail(0, .12, .13); rail(h - .13, h, .15);
  for (let i = 1; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; addPolyFrustum(b, { cx: x, cz: z, y0: y + .12, y1: y + h - .13, r0: .1, r1: .055, sides: 5, hex, capTop: false }); }
  for (const [x, z] of [p, q]) addBox(b, x - post / 2, x + post / 2, y, y + h + .14, z - post / 2, z + post / 2, shade(hex, 1.03));
}
