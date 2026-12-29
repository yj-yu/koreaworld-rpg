// An enclosure: bare ground, the barrier its animals need, a house with a door, a pool, trunks to climb on or a rack of hay, a rail that keeps visitors
// back, and the board with the name. A ditch cannot be dug into the ground of the game: it is a dark strip between two low walls.
// ESTIMATED: all forms. Which zoo uses which barrier is not known. Heights are the usual ones: chain link of 4.2 m for
// big cats, 3.6 m for bears and 3 m for wolves and foxes, its top bent inwards, 1.6 m of rails for deer and cattle.
import { hash, tint } from '../../nature/kit.js';
import { stand } from '../../retreats/stand.js';
import { DARKWOOD, PAPER, STEEL, STONE } from '../../retreats/wood.js';
import { PEN } from '../places.js';
import { hayRack, house, logs, pool } from './fittings.js';
import { DITCH, FALL, LOGS, POOL, RACK, SHELTER } from './plan.js';
import { ANIMALS } from './species.js';

const [HU, HV] = PEN;
const SAND = [.6, .53, .41];
const NET = [.34, .37, .36];
const CONCRETE = [.62, .61, .58];
const RAIL = [.45, .36, .27];

function ground(h) {
  const [nu, nv] = [6, 4];
  const at = (i, j) => { const [u, v] = [-HU + 2 * HU * i / nu, -HV + 2 * HV * j / nv]; return [u, h.ground(u, v) + .06, v]; };
  h.far.mark(1);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) h.far.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), tint(SAND, .92 + .14 * hash(h.seed, i, j + 50)));
  h.far.mark();
}

/** Posts of a side from (u0, v0) to (u1, v1), then field(a, b) for the space between two of them, each a foot [u, y, v] */
function side(h, [u0, v0], [u1, v1], step, high, thick, colour, field, S = h.far) {
  const n = Math.round(Math.hypot(u1 - u0, v1 - v0) / step);
  const foot = i => { const [u, v] = [u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n]; return [u, h.ground(u, v), v]; };
  for (let i = 0; i < n; i++) {
    const [a, b] = [foot(i), foot(i + 1)];
    S.bar([a[0], a[1] - .3, a[2]], [a[0], a[1] + high, a[2]], thick, thick, 4, colour);
    field(a, b);
  }
  h.wall(u0, v0, u1, v1, .3, high);
}
const strand = (S, a, b, y, r, colour) => S.bar([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], r, r, 3, colour);

const CORNERS = [[-HU, HV], [-HU, -HV], [HU, -HV], [HU, HV]]; // the front is the last side

const INWARD = .85; // metres that the top leans in, at 45 degrees
const KERB = .4;

/** Chain link on steel posts over a kerb of concrete that nobody digs under, its top bent inwards over the animals */
function* mesh(h, { high }) {
  for (let i = 0; i < 4; i++) {
    const [p, q] = [CORNERS[i], CORNERS[(i + 1) % 4]];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [iu, iv] = [-(q[1] - p[1]) / long * INWARD, (q[0] - p[0]) / long * INWARD];
    const into = Math.sign(-(p[0] + q[0]) * iu - (p[1] + q[1]) * iv) || 1;
    side(h, p, q, 3.6, high, .055, STEEL, (a, b) => {
      const up = (c, y, lean = 0) => [c[0] + iu * into * lean, c[1] + y, c[2] + iv * into * lean];
      const width = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const both = (...w) => h.far.quad(...w, NET).quad(w[3], w[2], w[1], w[0], NET);
      const along = c => ((c[0] - a[0]) * (b[0] - a[0]) + (c[2] - a[2]) * (b[2] - a[2])) / width;
      h.far.skin('net', { of: c => [along(c), c[1] - a[1] + 1] });
      both(up(a, KERB), up(b, KERB), up(b, high), up(a, high));
      both(up(a, high), up(b, high), up(b, high + INWARD, 1), up(a, high + INWARD, 1));
      h.far.skin();
      h.far.quad(up(a, -.3), up(b, -.3), up(b, KERB), up(a, KERB), CONCRETE).quad(up(b, -.3), up(a, -.3), up(a, KERB), up(b, KERB), CONCRETE);
      h.far.bar(up(a, high), up(a, high + INWARD, 1), .035, .03, 3, STEEL);
      strand(h.far, up(a, 0), up(b, 0), high, .03, STEEL);
      strand(h.near, up(a, 0, 1), up(b, 0, 1), high + INWARD, .02, STEEL);
    });
    yield;
  }
}

function* rails(h, { sides = 4 } = {}) {
  for (let i = 0; i < sides; i++) {
    side(h, CORNERS[i], CORNERS[(i + 1) % 4], 3.1, 1.65, .08, RAIL, (a, b) => {
      for (const y of [.7, 1.5]) strand(h.far, a, b, y, .05, tint(RAIL, 1.12));
      strand(h.near, a, b, 1.1, .045, tint(RAIL, 1.05));
    });
    yield;
  }
}

/** Stout posts with cables on three sides, two low walls with the ditch between them in front */
function* ditch(h) {
  yield* rails(h, { sides: 3 });
  for (const [v, high] of [[HV, .95], [HV - DITCH, .55]]) {
    for (let i = 0; i < 6; i++) {
      const u = -HU + (i + .5) * HU / 3;
      const g = Math.min(h.ground(u - HU / 6, v), h.ground(u + HU / 6, v)) - .2;
      h.far.box(u, g, v, HU / 3, high + .2, .34, tint(STONE, 1.08));
    }
    h.wall(-HU, v, HU, v, .3, 1);
  }
  h.far.mark(1);
  for (let i = 0; i < 6; i++) {
    const [a, b] = [-HU + i * HU / 3, -HU + (i + 1) * HU / 3];
    const y = (u, v) => h.ground(u, v) + .1;
    h.far.quad([a, y(a, HV), HV], [b, y(b, HV), HV], [b, y(b, HV - DITCH), HV - DITCH], [a, y(a, HV - DITCH), HV - DITCH], [.13, .12, .1]);
  }
  h.far.mark();
  yield;
}
const BARRIER = { mesh, rails, ditch };

function* visitors(h, ko, note) {
  const v = HV + 1.4;
  side(h, [-HU + 1, v], [HU - 1, v], 2.9, 1, .03, STEEL, (a, b) => strand(h.near, a, b, 1, .028, STEEL), h.near);
  yield;
  const u = 0;
  const g = h.ground(u, v);
  for (const e of [-1, 1]) h.far.box(u + e * .85, g - .3, v + .12, .08, 1.75, .08, DARKWOOD);
  h.far.box(u, g + .95, v + .14, 1.9, .55, .06, DARKWOOD, { bottom: true });
  h.text(ko, u, v + .175, .75, g + 1.2, .2, PAPER);
  if (note) h.text(note, u, v + .175, .85, g + 1, .12, [1, .8, .6]);
}

/** state: 'i' when the pool is frozen; note: why nobody is outside, see boardNote() of behaviour.js */
export function* pen(piece, env, out, { state }) {
  const animal = ANIMALS[piece.place.animals[piece.n]];
  const h = stand(env, out, piece, { half: PEN, fall: FALL, move: false });
  if (!h) return;
  const [ice, note] = state.split('|');
  ground(h);
  yield;
  yield* BARRIER[animal.wall](h, animal);
  const breed = animal.herd[0][0];
  house(h, SHELTER, breed === 'giraffe' ? 5.6 : breed === 'elephant' ? 4.2 : 2.9);
  yield;
  if (animal.pool) pool(h, POOL, ice === 'i');
  if (animal.logs) logs(h, LOGS);
  if (animal.wall !== 'mesh') hayRack(h, RACK);
  yield;
  yield* visitors(h, animal.ko, note);
}
