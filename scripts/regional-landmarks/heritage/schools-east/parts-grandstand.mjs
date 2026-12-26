// Stand between a school and its playing field: a deck with rows of seats down to the field below a thin concrete canopy.
import { addBox, addStrut, bar, handrail, shade, wallFrame } from '../../../lib/honam-kit.mjs';

/**
 * Centre x, z of a deck w wide and d deep at height y, the field towards +z.
 * The canopy is thicker in the middle than at its edges and leans up towards the field, on two rows of round posts.
 */
export function grandstand(b, x, z, w, d, y, { brick = 0x7c3f33, slabHex = 0xc9bfa6, seat = 0x3f73a6, rows = 5, h = 3.3 } = {}) {
  const X = w / 2, back = z - d / 2, front = z + d / 2, edge = z + d * .12, tread = (front - edge) / rows;
  addBox(b, x - X, x + X, -3, y, back, edge, shade(brick, .95));
  for (let i = 1; i <= rows; i++) {
    const top = y * (1 - i / (rows + 1)); addBox(b, x - X, x + X, -3, top, edge + tread * (i - 1), edge + tread * i, shade(brick, i % 2 ? 1.12 : .92));
  }
  // Two rows of seats on the deck, in four blocks with aisles between them.
  for (let k = 0; k < 4; k++) for (let r = 0; r < 2; r++) {
    const a = x - X * .8 + k * X * .42, z0 = edge - 1.1 - r * 1.1;
    addBox(b, a, a + X * .36, y + .36, y + .44, z0, z0 + .4, seat, 0, { bottom: true }); addBox(b, a, a + X * .36, y + .44, y + .85, z0 - .05, z0, seat, 0, { bottom: true });
    for (const u of [.1, .26]) addBox(b, a + X * u - .04, a + X * u + .04, y, y + .36, z0 + .1, z0 + .3, 0x55585a);
  }
  // Canopy: the upper face is flat along x, the lower one folds down to the beams over the posts.
  const y0 = y + h, zs = [back - .5, front - .6], lift = [0, .55], P = (u, v, t) => [x + u, y0 + lift[t] + v, zs[t]], O = X + 1.2, I = X * .62;
  b.pushQuad(0, P(-O, .75, 1), P(O, .75, 1), P(O, .75, 0), P(-O, .75, 0), slabHex);
  const low = [[-O, .5], [-I, 0], [I, 0], [O, .5]], dark = shade(slabHex, .72);
  for (let i = 0; i < 3; i++) b.pushQuad(0, P(...low[i], 0), P(...low[i + 1], 0), P(...low[i + 1], 1), P(...low[i], 1), dark);
  const rim = (t, q) => { const L = [[-O, .5], [-I, 0], [I, 0], [O, .5], [O, .75], [-O, .75]].map(p => P(...p, t)); if (q < 0) L.reverse(); for (let i = 2; i < 6; i++) b.pushTri(0, L[0], L[i - 1], L[i], shade(slabHex, 1.05)); };
  rim(1, 1); rim(0, -1);
  b.pushQuad(0, P(O, .5, 1), P(O, .5, 0), P(O, .75, 0), P(O, .75, 1), slabHex); b.pushQuad(0, P(-O, .5, 0), P(-O, .5, 1), P(-O, .75, 1), P(-O, .75, 0), slabHex);
  for (const u of [-I, -I / 3, I / 3, I]) for (const v of [back + .8, edge - .3]) {
    const t = (v - zs[0]) / (zs[1] - zs[0]); addStrut(b, [x + u, y - .1, v], [x + u, y0 + lift[1] * t + .03, v], .17, shade(slabHex, .95));
  }
  for (const s of [-1, 1]) handrail(b, [[x + s * (X - .15), y, back + .2], [x + s * (X - .15), y, edge]], { step: 1.6 });
  const f = wallFrame('back', -back, x); // a low wall closes the deck at the back, with a gap in the middle for the way up
  for (const [a, c] of [[-X, -1.6], [1.6, X]]) bar(b, f, a, c, y, y + .7, -.2, 0, shade(brick, 1.05));
  for (let i = 0; i < 4; i++) addBox(b, x - 1.5, x + 1.5, -1, y * (1 - i / 4) - .02, back - .34 * (i + 1), back - .34 * i, 0xa39f95);
}
