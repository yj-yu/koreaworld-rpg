// Pieces the pond farms are made of: earth basins, paddle wheel aerators, arches under film, nets on poles. Metres, in the frame of sculpt().
// ESTIMATED: all sizes; a paddle wheel is some 1.7 m long and stands on two floats.
import { hash, mix, tint } from '../../nature/kit.js';
import { sheet as skin } from '../hill/frame.js';

const { PI, cos, max, sin } = Math;
export const GRASS = [.35, .42, .21];
export const STRAW = [.6, .53, .35];
export const MUD = [.36, .29, .21];
export const FOAM = [.86, .9, .9];
export const BLUE = [.16, .38, .62];
export const POLE = [.6, .62, .62];
export const banks = green => (green ? GRASS : STRAW);

/** Corners of a level rectangle, counter clockwise seen from above */
export const rect = (x, y, z, w, d) => [[x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]];

/** The band between two such rectangles, the first one outside */
export function band(S, a, b, col) {
  for (let i = 0; i < 4; i++) S.quad(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i], tint(col, i % 2 ? .95 : 1.03));
}

/**
 * A pond between banks: w by d at the foot. outer, crown, inner: metres across the outer slope, the top and the inner slope; high: top of the banks;
 * floor, level: heights of the ground and of the water, level null: it is dry
 */
export function basin(S, { x = 0, z = 0, w, d, drop, outer, crown, inner, high, floor, level, bank, lining, bed, water }) {
  const at = (off, y) => rect(x, y, z, w - 2 * off, d - 2 * off);
  const edge = outer + crown;
  S.mark(1);
  const top = at(outer, high);
  const brim = at(edge, high);
  band(S, at(0, -drop), top, bank);
  band(S, top, brim, tint(bank, 1.1));
  const low = level ?? floor;
  const t = (high - low) / (high - floor);
  const shore = at(edge + inner * t, low);
  band(S, brim, shore, lining);
  const [a, , c] = shore;
  const n = 3;
  const colour = level === null ? bed : water;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      S.quad(...rect(a[0] + (c[0] - a[0]) * (i + .5) / n, low, a[2] + (c[2] - a[2]) * (j + .5) / n, (c[0] - a[0]) / n, (a[2] - c[2]) / n), tint(colour, .93 + .14 * hash(i, j, 7)));
    }
  }
  S.mark();
}

/** Aerator at the origin of the hand, afloat at y. The shaft lies along u; running: white water behind it */
export function aerator({ far, near, seed }, y, running) {
  for (const z of [-.55, .55]) far.box(0, y - .06, z, 1.7, .2, .3, BLUE);
  far.box(0, y + .16, 0, .34, .34, .5, [.2, .42, .3]);
  near.bar([-.95, y + .24, 0], [.95, y + .24, 0], .035, .035, 4, POLE, 2);
  for (const x of [-.75, -.42, .42, .75]) {
    near.bar([x - .05, y + .24, 0], [x + .05, y + .24, 0], .13, .13, 6, [.88, .88, .84], 2);
    for (let k = 0; k < 4; k++) {
      const a = k * PI / 2 + x;
      const p = r => [cos(a) * r, sin(a) * r];
      const [[z0, y0], [z1, y1]] = [p(.12), p(.34)];
      const q = [[x - .08, y + .24 + y0, z0], [x + .08, y + .24 + y0, z0], [x + .08, y + .24 + y1, z1], [x - .08, y + .24 + y1, z1]];
      near.quad(...q, [.9, .9, .87]).quad(...q.reverse(), [.8, .8, .78]);
    }
  }
  if (!running) return;
  far.rock(0, y - .02, 1.15, 1.05, .2, .75, FOAM, { seed: seed + 3, sides: 8, rows: 1, sunk: .2, smooth: true });
  near.rock(0, y - .02, 2, .9, .07, .9, tint(FOAM, .92), { seed, sides: 7, rows: 1, sunk: .2, smooth: true });
}

/** Points across an arch: upright to `side`, then round to the ridge at h */
function archLine(w, h, side, drop, n) {
  const P = [[-w / 2, -drop]];
  for (let k = 0; k <= n; k++) P.push([-w / 2 * cos(k / n * PI), side + (h - side) * sin(k / n * PI)]);
  P.push([w / 2, -drop]);
  return P;
}

/** House under film along z, closed at both ends. colour(row, column) of the skin */
export function arch(S, { w, h, side, long, drop, colour, end, bays = 3, n = 6 }) {
  const line = archLine(w, h, side, drop, n);
  skin(S, Array.from({ length: bays + 1 }, (_, i) => line.map(([x, y]) => [x, y, (i / bays - .5) * long])), colour);
  for (const e of [-1, 1]) {
    for (let k = 1; k < line.length - 1; k++) {
      const [a, b, c] = [line[0], line[k], line[k + 1]].map(([x, y]) => [x, y, e * long / 2]);
      if (e > 0) S.tri(a, c, b, end); else S.tri(a, b, c, end);
    }
  }
}

/** Ropes over an arch that hold the film, a hand above it */
export function ropes(S, { w, h, side, long }, count, col) {
  const line = archLine(w + .1, h + .05, side, 0, 6);
  for (let i = 1; i <= count; i++) {
    const z = (i / (count + 1) - .5) * long;
    for (let k = 1; k < line.length; k++) S.bar([...line[k - 1], z], [...line[k], z], .025, .025, 3, col);
  }
}

/** Poles at places [x, z], from the foot to the top */
export function poles(S, places, foot, top, r = .05, col = POLE) {
  for (const [x, z] of places) S.bar([x, foot, z], [x, top, z], r, r, 3, col, 1);
}

/** Lines at height y over a rectangle: nu of them along z, nv along x */
export function lines(S, x, z, w, d, y, nu, nv, col = [.3, .33, .34]) {
  const share = (i, n) => (n > 1 ? i / (n - 1) - .5 : 0);
  for (let i = 0; i < nu; i++) S.bar([x + share(i, nu) * w, y, z - d / 2], [x + share(i, nu) * w, y, z + d / 2], .02, .02, 3, col);
  for (let i = 0; i < nv; i++) S.bar([x - w / 2, y + .05, z + share(i, nv) * d], [x + w / 2, y + .05, z + share(i, nv) * d], .02, .02, 3, col);
}

/** Uneven ground or low growth over w by d with its edges at `rim`: heights between low and high */
export function rough(S, x, z, w, d, rim, low, high, col, other, seed, nu = 6, nv = 5) {
  const rows = [];
  for (let j = 0; j <= nv; j++) {
    rows.push(Array.from({ length: nu + 1 }, (_, i) => {
      const edge = i === 0 || j === 0 || i === nu || j === nv;
      return [x + (i / nu - .5) * w, edge ? rim : low + (high - low) * hash(seed, i, j), z + (j / nv - .5) * d];
    }));
  }
  skin(S, rows, (j, i) => mix(col, other, max(0, hash(seed + 1, i, j))));
}

/** Fish just below the water: slim marks that point about the same way, with the stream */
export function shoal(S, x, z, w, d, y, count, col, seed) {
  for (let k = 0; k < count; k++) {
    const [px, pz] = [x + (hash(seed, k, 1) - .5) * w, z + (hash(seed, k, 2) - .5) * d];
    const a = (hash(seed, k, 3) - .5) * .8;
    const [s, c] = [sin(a), cos(a)];
    S.quad([px + s * .2, y, pz + c * .2], [px + c * .05, y, pz - s * .05], [px - s * .24, y, pz - c * .24], [px - c * .05, y, pz + s * .05], tint(col, .85 + .3 * hash(seed, k, 4)));
  }
}

/** Runs draw(hand) with the hand moved to u, v and turned, then sets it back */
export function moved(h, u, v, turn, draw) {
  draw(h.sub(u, v, turn));
  h.sub(0, 0);
}
