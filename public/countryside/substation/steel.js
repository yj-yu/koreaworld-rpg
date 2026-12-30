// Steelwork: lattice posts and girders, portal gantries with their strings of insulators, lightning masts.
// ESTIMATED: sections and bracing. Level 0 is the outline from far away, 1 lattice, 2 closer bracing and the discs of the insulators.
import { beam } from '../../industry/kit.js';
import { STRING } from './plan.js';
import { string } from './apparatus.js';

export const ZINC = [.6, .62, .63];
const RUST = [.5, .5, .48];

/** Flat bar seen from both sides: 4 triangles */
export function flat(S, a, b, w, up, col) {
  const p = a.map((v, i) => v + up[i] * w / 2), q = a.map((v, i) => v - up[i] * w / 2), r = b.map((v, i) => v - up[i] * w / 2), t = b.map((v, i) => v + up[i] * w / 2);
  return S.quad(p, q, r, t, col).quad(t, r, q, p, col);
}

/** Square lattice from a to b, w0 wide at a and w1 at b. side: a level direction across it */
export function truss(S, a, b, w0, w1, side, lod, panels) {
  if (!lod) return beam(S, a, b, (w0 + w1) * .3, ZINC);
  const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), e = d.map(v => v / l), o = [e[1] * side[2] - e[2] * side[1], e[2] * side[0] - e[0] * side[2], e[0] * side[1] - e[1] * side[0]];
  const at = (t, i, j) => { const w = (w0 + (w1 - w0) * t) / 2; return a.map((v, k) => v + d[k] * t + side[k] * w * i + o[k] * w * j); }, bar = Math.max(.09, w0 * .11), R = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (const [i, j] of R) beam(S, at(0, i, j), at(1, i, j), bar, ZINC);
  const n = lod > 1 ? panels : Math.ceil(panels / 2);
  for (let q = 0; q < n; q++) for (let f = 0; f < 4; f += lod > 1 ? 1 : 2) { // from farther off the bracing of two faces is enough
    const m = R[f], k = R[(f + 1) % 4], [p, r] = q % 2 ? [m, k] : [k, m], across = m[0] === k[0] ? o : side;
    flat(S, at(q / n, ...p), at((q + 1) / n, ...r), bar * .75, across, ZINC);
  }
  return S;
}

/** Portal of a bay, its lines leaving along +z: two posts with spikes for the earth wires, a girder, six tension strings */
export function portal(S, { portal: w, beam: h, top, gap, s }, kv, lod) {
  const x = w / 2 - .6 * s, t = .95 * s;
  for (const e of [-1, 1]) {
    truss(S, [e * x, 0, 0], [e * x, h, 0], 1.25 * s, t, [1, 0, 0], lod, 8);
    truss(S, [e * x, h, 0], [e * x, top, 0], t, .22 * s, [1, 0, 0], lod > 1 ? 2 : 0, 4);
    if (lod) S.box(e * x, -.1, 0, 1.9 * s, .4, 1.9 * s, RUST);
  }
  truss(S, [-x, h, 0], [x, h, 0], t, t, [0, 0, 1], lod, 14);
  if (lod) for (const k of [-2.5, -1.5, -.5, .5, 1.5, 2.5]) string(S, [k * gap, h - .25, .4 * s], [k * gap, h - .25, STRING[kv]], .13 * s ** .5, lod);
  return S;
}

export function mast(S, h, lod) {
  if (!lod) return beam(S, [0, 0, 0], [0, h, 0], .35, ZINC);
  S.box(0, -.1, 0, 1.4, .5, 1.4, RUST);
  S.bar([0, .3, 0], [0, h * .62, 0], .3, .19, lod > 1 ? 8 : 5, ZINC);
  S.bar([0, h * .62, 0], [0, h * .9, 0], .15, .09, lod > 1 ? 6 : 4, ZINC);
  return S.bar([0, h * .9, 0], [0, h, 0], .04, .015, 3, ZINC);
}
