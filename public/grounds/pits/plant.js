// The plant of a stone quarry: a hopper and jaw crusher that lorries tip into from a ramp, the screens that sort the stone by size, and the belts between them
// and out to the heaps. ESTIMATED: all sizes and colours, in the usual proportions of such plants. No maker.
import { tint } from '../../nature/kit.js';
import { CONCRETE, DARK, RAIL, STEEL, ladder, panel, rail } from '../../countryside/works/parts.js';

const PAINT = [[.35, .45, .5], [.62, .54, .3], [.42, .47, .4], [.55, .55, .54]]; // dull under the dust
const DUST = [.62, .59, .53];

/** Four walls that lean outwards, open above: a hopper. w, d: at the foot, over: how much wider at the top */
function hopper(S, x, y, z, w, d, high, over, colour) {
  const at = (i, j, up) => [x + i * (w / 2 + up * over), y + up * high, z + j * (d / 2 + up * over)];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  corners.forEach(([i, j], k) => {
    const [p, q] = corners[(k + 1) % 4];
    S.quad(at(p, q, 0), at(i, j, 0), at(i, j, 1), at(p, q, 1), colour);
    S.quad(at(i, j, 0), at(p, q, 0), at(p, q, 1), at(i, j, 1), tint(colour, .6));
  });
}

/** The jaw crusher at the end of its ramp. The stone comes in from the left and goes out on the right, 1.2 m above the ground */
export function* crusher(h) {
  const { far, near, look, drop } = h;
  const paint = PAINT[look % PAINT.length];
  // ramp of earth between walls, up to the edge of the hopper
  const [a, b, top, half] = [-6.4, -1.2, 3.4, 2.4];
  for (const e of [-1, 1]) {
    const P = [[a, -drop, e * half], [b, -drop, e * half], [b, top, e * half], [a, .2, e * half]];
    far.quad(...(e > 0 ? P : P.reverse()), CONCRETE);
  }
  far.quad([a, .2, half], [b, top, half], [b, top, -half], [a, .2, -half], DUST);
  far.quad([b, -drop, half], [b, -drop, -half], [b, top, -half], [b, top, half], tint(CONCRETE, .9));
  yield;
  for (const x of [.1, 5]) for (const z of [-1.7, 1.7]) far.box(x, -drop, z, .35, drop + 3.2, .35, tint(paint, .8));
  far.box(3.4, 1.9, 0, 3.4, 2, 2.4, paint, { bottom: true });                       // jaws and their fly wheels
  for (const z of [-1.4, 1.4]) far.bar([3.7, 2.9, z - .12], [3.7, 2.9, z + .12], .85, .85, 10, DARK, 2);
  hopper(far, 1, 3.2, 0, 2.4, 2.2, 1.6, .9, tint(paint, .92));
  far.box(1, 3.4, 0, 2.6, .5, 2.6, tint(DUST, .85), { taper: .8 });                 // stone in it
  yield;
  far.box(5, -drop, 2.9, 2.2, drop + 2.4, 1.5, [.72, .72, .69]);                    // switch room
  panel(near, 0, 3.68, 5, .1, .8, 1.9, [.35, .42, .48]);
  near.box(3.4, 3.9, 0, 3.6, .08, 3.4, STEEL, { bottom: true });
  rail(near, [[1.8, 3.98, 1.7], [5.1, 3.98, 1.7], [5.1, 3.98, -1.7], [1.8, 3.98, -1.7]], 1.7);
  ladder(near, 5.1, 1.78, 0, 4);
  for (const e of [-1, 1]) rail(near, [[a + 1.2, .75, e * (half - .1)], [b, top, e * (half - .1)]], 1.8);
  h.block(-3.8, 0, 5.2, 4.8, 2);
  h.block(2.6, 0, 5.4, 3.8, 5);
  h.block(5, 2.9, 2.2, 1.5, 2.4);
}

export const DECK = 8.6; // metres to where the belt comes in

/** Screens one over the other in a steel frame, chutes below to the belts that go out to the back and sides */
export function* screen(h) {
  const { far, near, look, drop } = h;
  const paint = PAINT[(look >> 1) % PAINT.length];
  const [w, d] = [5, 7];
  for (const x of [-1, 1]) for (const z of [-1, 0, 1]) far.box(x * w / 2, -drop, z * d / 2, .32, drop + DECK - 1.4, .32, tint(paint, .75));
  for (const y of [2.8, 5.2]) for (const z of [-1, 1]) far.box(0, y, z * d / 2, w, .24, .24, tint(paint, .8), { bottom: true });
  yield;
  // the box with the screens slopes down to the front
  const top = z => DECK - .3 - (z + d / 2) * .28;
  const body = (x0, x1, col) => {
    const P = [[-d / 2, top(-d / 2) - 2.1], [d / 2, top(d / 2) - 2.1], [d / 2, top(d / 2)], [-d / 2, top(-d / 2)]];
    const at = x => P.map(([z, y]) => [x, y, z]);
    const [A, B] = [at(x0), at(x1)];
    far.quad(B[1], B[0], B[3], B[2], col).quad(A[0], A[1], A[2], A[3], col);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      far.quad(A[i], B[i], B[j], A[j], i === 2 ? DUST : tint(col, .85));
    }
  };
  body(-1.7, 1.7, paint);
  far.box(0, DECK - .6, -d / 2 + .5, 2.2, 1.5, 1.6, tint(paint, 1.1), { bottom: true }); // where the belt tips into it
  yield;
  for (const [x, z] of [[-1.4, 1.6], [1.4, 1.6], [0, -1.8]]) hopper(far, x, 2.2, z, .8, .8, 1.6, .55, tint(paint, .7));
  for (const e of [-1, 1]) {
    near.box(e * (w / 2 - .35), 5.44, 0, .9, .08, d, STEEL, { bottom: true });
    rail(near, [[e * (w / 2 + .05), 5.5, -d / 2], [e * (w / 2 + .05), 5.5, d / 2]], 1.8);
    for (const z of [-1, 0]) near.bar([e * w / 2, 0, z * d / 2], [e * w / 2, 5, (z + 1) * d / 2], .05, .05, 4, tint(paint, .8));
  }
  for (let k = 0; k < 18; k++) near.box(w / 2 + .75, 5.4 * k / 18, d / 2 - k * .3, .8, .06, .26, STEEL, { bottom: true });
  for (let k = 1; k < 5; k++) near.box(1.74, top(k * 1.4 - d / 2) - 2, k * 1.4 - d / 2, .1, 1.9, .12, tint(paint, .7), { bottom: true });
  h.block(0, 0, w + .4, d + .4, DECK);
}

/** Open belt on trestles, stone on it, from a height low over the ground on the left to high on the right */
export function* belt(site, f, env, out) {
  const { long, low, high, look } = site;
  const { far, near } = out;
  const paint = PAINT[look % PAINT.length];
  const [a, b] = [-long / 2 + .3, long / 2 - .3];
  const [ya, yb] = [f.ground(a, 0) + low, f.ground(b, 0) + high];
  const at = (u, up, v) => [u, ya + (yb - ya) * (u - a) / (b - a) + up, v];
  f.zero(far);
  f.zero(near);
  const plate = (v0, v1, up, col) => {
    far.quad(at(a, up, v1), at(b, up, v1), at(b, up, v0), at(a, up, v0), col);
    far.quad(at(a, up - .1, v0), at(b, up - .1, v0), at(b, up - .1, v1), at(a, up - .1, v1), tint(DARK, 1.2));
  };
  plate(-.45, .45, 0, DARK);
  far.quad(at(a + .4, .13, .22), at(b, .13, .22), at(b, .13, -.22), at(a + .4, .13, -.22), DUST);
  for (const e of [-1, 1]) {
    // a girder of two bars with a lattice between
    for (const up of [-.65, .05]) far.bar(at(a, up, e * .55), at(b, up, e * .55), .06, .06, 4, paint);
    const n = Math.max(2, Math.round(long / 1.6));
    for (let k = 0; k < n; k++) near.bar(at(a + (b - a) * k / n, k % 2 ? .05 : -.65, e * .55), at(a + (b - a) * (k + 1) / n, k % 2 ? -.65 : .05, e * .55), .03, .03, 3, paint);
  }
  for (const u of [a, b]) far.bar(at(u, -.05, -.6), at(u, -.05, .6), .24, .24, 8, tint(paint, .7), 2);
  yield;
  const posts = Math.max(1, Math.round(long / 8));
  for (let k = 0; k < posts; k++) {
    const u = a + (b - a) * (k + .75) / posts;
    const y = at(u, -.65, 0)[1];
    const g = f.ground(u, 0);
    if (y - g < .5 || !f.free(u, 0, .7)) continue;
    for (const e of [-1, 1]) far.bar([u, f.ground(u, e * 1.1) - .3, e * 1.1], [u, y, e * .55], .08, .08, 4, paint);
    far.bar([u, g + (y - g) * .45, -.85], [u, g + (y - g) * .45, .85], .05, .05, 4, paint);
    f.solid(out, u, 0, .6, y - g);
  }
  // walkway on one side
  near.quad(at(a + 1, -.2, 1.2), at(b, -.2, 1.2), at(b, -.2, .6), at(a + 1, -.2, .6), STEEL).quad(at(a + 1, -.24, .6), at(b, -.24, .6), at(b, -.24, 1.2), at(a + 1, -.24, 1.2), tint(STEEL, .6));
  rail(near, [at(a + 1, -.2, 1.2), at(b, -.2, 1.2)], 2.4, RAIL);
  for (let u = a + 1.2; u < b; u += 1.2) if ((u - a) * (yb - ya) / (b - a) + ya - f.ground(u, 0) < 1.9) f.solid(out, u, 0, .6, 1.9);
}
