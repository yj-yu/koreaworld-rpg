// The low wall round a shrine, a school or a pavilion garden: rubble and earth under a small tiled roof. It goes down a slope in level pieces,
// each a step lower than the last, as such walls are built. Heights are typical (1 to 1.7 m), the stones are an estimate.
import { hash, tint } from '../../nature/kit.js';
import { worn } from '../stone.js';
import { TILE } from './roof.js';
import { along, between, patch } from './timber.js';
const { hypot, max, min, round } = Math;
const CLAY = [.68, .58, .44], RUBBLE = [.62, .56, .46];

/** Small tiled roof over a level piece of wall; pieces of one level join without a gap. */
function cap(S, a, b, y, half, col) {
  const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * half, nz = (b[0] - a[0]) / l * half;
  const p = ([x, z], side, h) => [x + nx * side, y + h, z + nz * side], ridge = tint(col, 1.4);
  S.quad(p(a, 1, 0), p(b, 1, 0), p(b, .12, .24), p(a, .12, .24), col);
  S.quad(p(b, -1, 0), p(a, -1, 0), p(a, -.12, .24), p(b, -.12, .24), col);
  S.quad(p(a, .12, .24), p(b, .12, .24), p(b, -.12, .24), p(a, -.12, .24), ridge);
  S.quad(p(b, 1, 0), p(a, 1, 0), p(a, -1, 0), p(b, -1, 0), tint(col, .6));
  S.quad(p(a, -1, 0), p(a, 1, 0), p(a, .12, .24), p(a, -.12, .24), ridge);
  S.quad(p(b, 1, 0), p(b, -1, 0), p(b, -.12, .24), p(b, .12, .24), ridge);
}

/** Wall from a to b, [x, z] in the frame of the site; its outside is on the right hand of somebody who walks from b to a. */
export function* tileWall({ far, near, out, at }, a, b, { high = 1.2, thick = .36, seed = 1 } = {}) {
  const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 1.3));
  for (let i = 0; i < n; i++) {
    const p = between(a, b, i / n), q = between(a, b, (i + 1) / n), g = [at.ground(...p), at.ground(...q)], top = max(...g) + high;
    along(far, p, q, min(...g) - .4, top, thick, tint(CLAY, .94 + .1 * hash(seed, i, 6)));
    cap(far, p, q, top - .03, thick / 2 + .17, TILE);
    for (const [from, to] of [[p, q], [q, p]]) for (let k = 0; k < 9; k++) {
      const row = k / 3 | 0, r = hash(seed + i, k, 7), u = .02 + .325 * (k % 3) + .05 * r, y = max(min(...g) - .1, top - .24 - .27 * (row + 1) + .05 * r);
      patch(near, from, to, y, y + .2 + .03 * r, worn(RUBBLE, seed + i, k), { out: thick / 2 + .006, from: u, to: u + .24 + .04 * r });
    }
    out.solid(...at.at(...between(p, q, .5)), .45, at.y + top);
    if (i % 3 === 2) yield;
  }
}
