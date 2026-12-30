// A pool: its water level over the highest ground within its outline, a paved rim round it, a wall of concrete down to the ground where that falls away.
//   Open: water, foam at the shallow end of a wave pool, lanes of slower and faster water in a river. Closed: drained, and under a tarpaulin in the winter.
//   MEASURED: outlines of 36 pools in 11 parks (OpenStreetMap through Overture, ODbL); all others are ESTIMATED, as are depth, colours and months (../season.js).
import earcut from '../../../app-ext/earcut.js';
import { hash, tint } from '../../../nature/kit.js';
import { sheet } from '../../../countryside/hill/frame.js';
import { dense, grow } from '../../golf/surface.js';
import { strip } from '../../barriers/lay.js';
import { handrail } from '../../masts/round.js';
import { POOLS } from '../format.js';
import { DARK, STEEL, WHITE } from '../paint.js';

const RIM = 1.1;     // metres of paving round the water
export const OVER = .16;    // metres of the paving over the highest ground
const WATER = [[.25, .52, .58], [.22, .47, .57], [.27, .53, .56], [.36, .6, .62]]; // pool, wave pool, river, paddling pool
const PAVED = [[.7, .67, .6], [.66, .66, .63], [.72, .64, .55]];
const BOTTOM = [.55, .68, .72];
const COVER = [.3, .38, .42];
const FOAM = [.8, .87, .87];

/** Flat face of an outline [[u, v] ...] at a height, seen from above */
function flat(S, P, y, colour) {
  const index = earcut(P.flat());
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => P[index[i + k]]);
    const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    S.tri(...(turn > 0 ? [a, c, b] : [a, b, c]).map(([u, v]) => [u, y, v]), colour);
  }
}

/** Height of the rim over the sea: the bake asks the same of the stored heights */
export const levelOf = (P, ground) => Math.max(...dense(P, 6).map(p => ground(...p)), ...P.map(p => ground(p[0] / 2, p[1] / 2)));

export function* pool(site, f, out) {
  const { state, look } = site;
  const what = POOLS[site.what];
  const { far, near } = out;
  const P = site.points.map(p => [p.x - site.x, p.z - site.z]);
  const high = levelOf(P, f.ground) + OVER;
  for (const S of [far, near]) S.at(site.x, high, site.z, 0);
  const paved = PAVED[look % PAVED.length];
  const outer = grow(P, RIM);
  const ring = (Q, y) => Q.map(([u, v]) => [u, typeof y === 'function' ? y(u, v) : y, v]);
  const down = (u, v) => f.ground(u, v) - high - .3;
  far.mark(1);
  sheet(far, [ring(P, 0), ring(outer, 0)], paved, { closed: true, flat: true });
  far.mark();
  walls(far, outer, down, tint(paved, .82));
  yield;
  // water a hand below the rim; empty pools cannot go below the ground of the game, so their floor lies just under the rim too
  const y = state === 'open' ? -.1 : -.13;
  inner(far, P, y, tint(BOTTOM, .9));
  if (state === 'open') flat(far, P, y, WATER[site.what]);
  else if (state === 'covered') flat(far, P, -.04, tint(COVER, .94 + .12 * hash(look, site.what, 3)));
  else flat(far, P, y, BOTTOM);
  yield;
  yield* details(near, P, y, state, what, look);
  if (site.deep) {
    const side = dense(outer, 4).filter((_, i, all) => Math.abs(i - all.length / 2) > 1);
    if (side.length < 90 && down(...outer[0]) < -.9) handrail(near, ring(side, 0), WHITE, { closed: false });
  }
}

/** Upright walls below an outline, seen from outside */
function walls(S, P, down, colour) {
  const area = P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - p[1] * P[(i + 1) % P.length][0], 0);
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    const [a, b] = area > 0 ? [q, p] : [p, q];
    S.quad([a[0], down(...a), a[1]], [b[0], down(...b), b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]], colour);
  });
}

/** The step from the rim to the water, seen from the water */
function inner(S, P, y, colour) {
  const area = P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - p[1] * P[(i + 1) % P.length][0], 0);
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    const [a, b] = area > 0 ? [p, q] : [q, p];
    S.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]], colour);
  });
}

/** Where a line across the outline at u is inside of it: [from, to] pairs of v */
function across(P, u) {
  const hits = [];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    if ((p[0] > u) !== (q[0] > u)) hits.push(p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0]));
  });
  hits.sort((a, b) => a - b);
  return Array.from({ length: hits.length >> 1 }, (_, i) => [hits[2 * i], hits[2 * i + 1]]);
}

function* details(near, P, y, state, what, look) {
  const us = P.map(p => p[0]);
  const [u0, u1] = [Math.min(...us), Math.max(...us)];
  const lines = Math.min(12, Math.max(3, Math.round((u1 - u0) / 5)));
  for (let i = 1; i < lines; i++) {
    const u = u0 + (u1 - u0) * i / lines;
    for (const [a, b] of across(P, u)) {
      if (b - a < 1) continue;
      if (state === 'open') {
        // ripples, longer and whiter where waves are made
        const n = Math.min(6, Math.ceil((b - a) / 6));
        for (let k = 0; k < n; k++) {
          const v = a + (b - a) * (k + .2 + .6 * hash(i, k, look)) / n;
          const long = what === 'wave' ? 2.6 : 1.1;
          near.quad([u - .06, y + .02, v], [u + .1, y + .02, Math.min(b, v + long)], [u + .22, y + .02, Math.min(b, v + long)], [u + .08, y + .02, v], what === 'wave' ? FOAM : tint(FOAM, .9));
        }
      } else if (state === 'covered') { // ropes over the tarpaulin
        strip(near, [u, -.02, a - .4], [u, -.02, b + .4], .03, [1, 0, 0], WHITE);
        for (const v of [a - .4, b + .4]) near.box(u, 0, v, .3, .16, .3, DARK);
      } else strip(near, [u, y + .012, a], [u, y + .012, b], .04, [1, 0, 0], tint(BOTTOM, .8)); // joints of the floor
    }
    if (i % 4 === 3) yield;
  }
  // a ladder of steel at the point furthest along
  const [u, v] = P[us.indexOf(u1)];
  for (const e of [-.25, .25]) near.bar([u - .1, y, v + e], [u + .3, .75, v + e], .025, .025, 5, STEEL);
}
