// What comes and goes with the calendar: lanterns before Buddha's birthday, the kimchi making of the whole community, heaps of cleared snow and swept leaves.
// Sources: kimchi in the yard of the kitchen, cabbages piled up on the first day, salted by hand in tubs on the second, rinsed, dressed at tables and packed on the
//   third, with a cauldron of broth on a wood fire (Woljeongsa, Seoul Shinmun 2019-11-15). ESTIMATED: all sizes, how much of it is shown, the colours of the lanterns.
import { hash, mix, tint } from '../../nature/kit.js';
import { STEEL, STONE } from '../../retreats/wood.js';
import { stand } from '../../retreats/stand.js';

const PAPER = [[.93, .5, .6], [.95, .78, .3], [.5, .74, .46], [.88, .34, .3], [.45, .62, .84], [.93, .92, .88]];
const SLIP = [.94, .93, .9];
const POLE = [.6, .62, .62];
const WIRE = [.2, .2, .2];
const TALL = 3.3; // of the poles: the lanterns hang over the heads
const [ROWS, IN_ROW] = [4, 5];

const ROUND = [[.06, 0], [.14, -.055], [.18, -.15], [.14, -.245], [.06, -.3]]; // half width and height under the wire
const CORE = [[.055, -.012], [.155, -.15], [.055, -.288]]; // what is left of it from afar, inside the round one
/** One lantern of paper under a wire, hanging from (x, y, z) */
function lantern(S, rings, sides, x, y, z, colour, lit) {
  S.mark(0, lit ? .75 : 0, 0);
  for (let i = 0; i + 1 < rings.length; i++) S.bar([x, y + rings[i + 1][1], z], [x, y + rings[i][1], z], rings[i + 1][0], rings[i][0], sides, tint(colour, 1 - .05 * i));
  S.mark();
}

/** Four poles with wires between them and a carpet of lanterns */
export function* lanterns(piece, env, out, { lit }) {
  const h = stand(env, out, piece, { half: [2.7, 2.7], fall: 1.6 });
  if (!h) return;
  const half = 2.6;
  for (const u of [-half, half]) for (const v of [-half, half]) {
    h.far.bar([u, h.ground(u, v) - .1, v], [u, TALL, v], .035, .03, 6, POLE, 1);
    h.solid(u, v, .12, TALL);
  }
  yield;
  for (let r = 0; r < ROWS; r++) {
    const v = -half + 2 * half * (r + .5) / ROWS;
    const sag = i => TALL - .06 - .16 * Math.sin(Math.PI * i / (IN_ROW + 1));
    for (let i = 0; i <= IN_ROW; i++) {
      const [a, b] = [i, i + 1].map(k => [-half + 2 * half * k / (IN_ROW + 1), sag(k), v]);
      h.near.bar(a, b, .006, .006, 3, WIRE);
      if (!i) continue;
      const colour = PAPER[Math.floor(hash(piece.seed, r * 8 + i, 11) * PAPER.length)];
      lantern(h.far, CORE, 6, a[0], a[1], v, colour, lit);
      lantern(h.near, ROUND, 9, a[0], a[1], v, colour, lit);
      const slip = [[.035, -.32], [-.035, -.32], [-.035, -.52], [.035, -.52]].map(([u, y]) => [a[0] + u, a[1] + y, v]); // for the name of who gave it
      h.near.quad(...slip, SLIP).quad(...slip.toReversed(), SLIP);
    }
    yield;
  }
  for (const v of [-half, half]) h.near.bar([-half, TALL - .05, v], [half, TALL - .05, v], .006, .006, 3, WIRE);
  for (const u of [-half, half]) h.near.bar([u, TALL - .05, -half], [u, TALL - .05, half], .008, .008, 3, WIRE);
}

const LEAF = [.66, .74, .42];
const HEART = [.9, .89, .72];
const TUB = [.5, .17, .13];
const BRINE = [.76, .82, .74];
const SPICE = [.66, .13, .07];

const cabbage = (S, x, y, z, seed, size = .13) => S.rock(x, y, z, size, size * .82, size * 1.35, mix(LEAF, HEART, .5 * hash(seed, 1, 12)), { seed, rough: .16, sides: 5, rows: 2, sunk: .1, smooth: true });

function tub(S, x, z, r, fill, y = 0) {
  S.bar([x, y - .1, z], [x, y + .42, z], r * .84, r, 10, TUB);
  S.bar([x, y + .38, z], [x, y + .4, z], r * .97, r * .97, 10, fill, 1); // nearly full: the inside of the wall is not drawn
}

/** day: 1 harvest, 2 salting, 3 dressing and packing */
export function* kitchen(piece, env, out, { day }) {
  if (!day) return;
  const h = stand(env, out, piece, { half: [2.5, 2], fall: 1.2 });
  if (!h) return;
  const { far, near, seed } = h;
  if (day === 1) {
    for (let layer = 0; layer < 3; layer++) {
      const [n, m] = [7 - layer * 2, 4 - layer];
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) cabbage(layer < 2 ? far : near, (i - (n - 1) / 2) * .27, layer * .21 + .06, (j - (m - 1) / 2) * .36, seed + layer * 97 + i * 11 + j);
      yield;
    }
    h.solid(0, 0, 1.2, .6);
    return;
  }
  const work = day === 2 ? BRINE : SPICE;
  for (const [i, x] of [-1.9, -.65, .65, 1.9].entries()) {
    tub(far, x, 1.1, .52, work);
    h.solid(x, 1.1, .5, .5);
    if (day === 2) for (let k = 0; k < 5; k++) cabbage(near, x + .24 * Math.sin(k * 2.5), .34, 1.1 + .24 * Math.cos(k * 2.5), seed + i * 7 + k, .11);
  }
  yield;
  if (day === 3) {
    far.box(0, .7, -.5, 3.2, .05, .8, STEEL, { bottom: true });
    for (const x of [-1.5, 1.5]) for (const z of [-.8, -.2]) near.box(x, -.1, z, .05, .8, .05, STEEL);
    for (let i = 0; i < 7; i++) near.rock(-1.3 + i * .43, .77, -.5 + .16 * (i % 2 ? 1 : -1), .11, .08, .2, mix(SPICE, HEART, .22), { seed: seed + i, rough: .2, sides: 6, rows: 2, smooth: true });
    h.wall(-1.5, -.5, 1.5, -.5, .42, .8);
  } else {
    for (let i = 0; i < 9; i++) cabbage(far, -1.1 + (i % 5) * .3, .06 + (i > 4 ? .2 : 0), -.7 + (i > 4 ? .1 : 0), seed + 40 + i);
  }
  yield;
  // the cauldron on its hearth
  far.bar([2.1, -.1, -.9], [2.1, .45, -.9], .5, .46, 9, STONE);
  far.bar([2.1, .4, -.9], [2.1, .72, -.9], .3, .47, 11, [.13, .13, .13]);
  far.bar([2.1, .72, -.9], [2.1, .8, -.9], .49, .12, 11, [.2, .2, .2], 1);
  near.mark(0, 1).box(2.1, .05, -.42, .28, .16, .05, [1, .45, .12]).mark();
  h.solid(2.1, -.9, .55, .8);
}

const SNOW = [.93, .95, .97];
const FALLEN = [[.5, .34, .17], [.62, .46, .2], [.45, .25, .15]];
/** A stretch of the yard that is swept: only the heap at its edge is to be seen */
export function* sweep(piece, env, out, { heap }) {
  if (!heap) return;
  const [s, c] = [Math.sin(piece.yaw), Math.cos(piece.yaw)];
  const [x, z] = [piece.x + s * 2.3, piece.z + c * 2.3];
  const S = out.near.at(x, env.H(x, z), z, piece.yaw);
  if (heap === 'snow') {
    S.rock(0, 0, 0, .75, .4, .5, SNOW, { seed: piece.seed, rough: .14, sides: 9, rows: 3, sunk: .55, smooth: true });
    S.rock(.6, 0, .1, .45, .26, .38, tint(SNOW, .96), { seed: piece.seed + 1, rough: .16, sides: 8, rows: 2, sunk: .55, smooth: true });
    return;
  }
  S.rock(0, 0, 0, .6, .17, .5, mix(FALLEN[0], FALLEN[piece.seed % 3], .5), { seed: piece.seed, rough: .22, sides: 11, rows: 3, sunk: .55, smooth: true });
  yield;
  for (let i = 0; i < 44; i++) {
    const [a, r] = [hash(piece.seed, i, 21) * 6.28, .8 * hash(piece.seed, i, 22) ** .7];
    const top = r < .55 ? .1 * (1 - (r / .55) ** 2) : 0;
    S.blade(Math.sin(a) * r, .01 + top, Math.cos(a) * r, .045, .1, hash(piece.seed, i, 23) * 6, .09, FALLEN[i % 3]);
  }
}
