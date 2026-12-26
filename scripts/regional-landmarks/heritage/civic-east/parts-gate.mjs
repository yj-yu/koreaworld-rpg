// Brick gate piers and a fence of brick posts with iron bars between them.
import { addBox, addStrut, bar, shade } from '../../../lib/honam-kit.mjs';
import { courses } from '../modern-west/parts-walls.mjs';
import { sides } from './parts-site.mjs';

const { hypot, round } = Math;

/** Square brick post around x, z on the ground y: coursed shaft on a stone foot, corbelled head with a cap slab. */
export function brickPost(b, x, z, w, h, hex, { row = .3, cap = 0xb9b1a2, foot = .25, y = 0 } = {}) {
  const r = w / 2, S = sides(x - r, x + r, z - r, z + r), top = y + h;
  addBox(b, x - r - .06, x + r + .06, y - 1.8, y + foot, z - r - .06, z + r + .06, shade(cap, .85));
  for (const [f, a] of [[S.front, x], [S.back, -x], [S.right, -z], [S.left, z]]) courses(b, f, a - r, a + r, y + foot, top - .3, { hex, row, run: w, amount: .1 });
  addBox(b, x - r - .05, x + r + .05, top - .3, top - .16, z - r - .05, z + r + .05, shade(hex, .9), 0, { bottom: true });
  addBox(b, x - r - .11, x + r + .11, top - .16, top, z - r - .11, z + r + .11, cap, 0, { bottom: true });
}

/** Iron bars on a low brick wall between two posts on the line z, from x0 to x1. */
export function ironBay(b, x0, x1, z, hex, { wallH = .55, top = 1.35, iron = 0x24282a, step = .34 } = {}) {
  addBox(b, x0, x1, -1.8, wallH, z - .13, z + .13, hex); addBox(b, x0, x1, wallH, wallH + .08, z - .17, z + .17, 0xb9b1a2, 0, { bottom: true });
  const f = (u, y, d) => [u, y, z + d], n = round((x1 - x0) / step);
  for (const y of [wallH + .2, top - .16]) bar(b, f, x0, x1, y, y + .05, -.02, .02, iron);
  for (let i = 1; i < n; i++) addStrut(b, [x0 + (x1 - x0) * i / n, wallH + .05, z], [x0 + (x1 - x0) * i / n, top + (i % 2 ? .1 : 0), z], .016, iron);
}

/** Gate leaf from its hinge [x, z] to its free end, bars between two rails and a brace. */
export function gateLeaf(b, [x, z], [X, Z], { h = 1.9, iron = 0x24282a, step = .27 } = {}) {
  const n = round(hypot(X - x, Z - z) / step), P = (t, y) => [x + (X - x) * t, y, z + (Z - z) * t];
  for (let i = 0; i <= n; i++) addStrut(b, P(i / n, .1), P(i / n, h - (i % n ? .1 * (i % 2) : 0)), i % n ? .016 : .032, iron);
  for (const y of [.16, .9, h - .25]) addStrut(b, P(0, y), P(1, y), .028, iron);
  addStrut(b, P(0, .9), P(1, .16), .02, iron);
}
