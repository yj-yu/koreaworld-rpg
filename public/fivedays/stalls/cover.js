// What is over a stall: a folding tent on four legs, a large parasol, a sheet tied to poles. In the morning it stands folded, in the evening it goes last.
// Far parts are the cloth as it is seen from above and from the road, near ones its underside, poles and cords.
// ESTIMATED: sizes and colours. Tents of 3 by 2 m stand 2 m high at the edge, parasols have a span of 2.6 m.
import { tint } from '../../nature/kit.js';
import { STEEL, face, pick } from './parts.js';

const { cos, sin, PI } = Math;
const TENTS = [[.16, .34, .62], [.76, .2, .16], [.14, .46, .32], [.9, .9, .87], [.86, .56, .14]];
const PARASOLS = [[[.8, .2, .16], [.94, .93, .88]], [[.16, .38, .66], [.94, .93, .88]], [[.9, .72, .16], [.2, .48, .32]], [[.86, .42, .14], [.93, .86, .3]]];
const SHEETS = [[.18, .4, .66], [.84, .46, .14], [.22, .46, .34]];

function tent({ far, near, seed, drop, solid }) {
  const col = pick(TENTS, seed);
  const [w, d, edge, top] = [1.5, 1, 2.02, 2.62];
  const corners = [[-w, -d], [w, -d], [w, d], [-w, d]];
  corners.forEach(([x, z], i) => {
    const [a, b] = corners[(i + 1) % 4];
    const out = [x + a, 0, z + b];
    const c = tint(col, i % 2 ? .92 : 1.04);
    face(far, [[x, edge, z], [a, edge, b], [0, top, 0]], c, [out[0], 3, out[2]]);
    face(near, [[x, edge, z], [a, edge, b], [0, top, 0]], tint(c, .62), [-out[0], -3, -out[2]]);
    const flap = [[x, edge, z], [a, edge, b], [a, edge - .24, b], [x, edge - .24, z]];
    face(far, flap, tint(c, .9), out);
    face(near, flap, tint(c, .6), [-out[0], 0, -out[2]]);
    near.bar([x, -drop, z], [x, edge, z], .022, .022, 4, STEEL);
    // the scissors of a folding frame
    for (const [p, q] of [[x, z], [a, b]]) near.bar([p, edge - .34, q], [(x + a) / 2, edge - .27, (z + b) / 2], .012, .012, 3, STEEL);
    solid(x, z, .06, edge);
  });
}

function parasol({ far, near, seed, drop, solid }) {
  const [one, two] = pick(PARASOLS, seed);
  const n = 8;
  const at = i => [cos(i / n * 2 * PI) * 1.3, 1.98, sin(i / n * 2 * PI) * 1.3 - .1];
  const tip = [0, 2.5, -.1];
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    const c = i % 2 ? one : two;
    const out = [a[0] + b[0], 0, a[2] + b[2] + .2];
    face(far, [a, b, tip], c, [out[0], 3, out[2]]);
    face(near, [a, b, tip], tint(c, .62), [-out[0], -3, -out[2]]);
    near.bar([0, 2.05, -.1], [a[0] * .55, 2.23, (a[2] + .1) * .55 - .1], .01, .01, 3, STEEL);
  }
  far.bar([0, -drop, -.1], [0, 2.46, -.1], .025, .025, 3, STEEL);
  near.box(0, -drop, -.1, .42, drop + .1, .42, [.55, .55, .53]);
  solid(0, -.1, .1, 2);
}

function sheet({ far, near, seed, drop, solid }) {
  const col = pick(SHEETS, seed);
  const [w, back, front] = [1.55, -1, 1.05];
  const Q = [[-w, 2.35, back], [w, 2.35, back], [w, 1.95, front], [-w, 1.95, front]];
  const sag = [0, 2.03, 0];
  Q.forEach((a, i) => {
    const b = Q[(i + 1) % 4];
    face(far, [a, b, sag], tint(col, .92 + .06 * i), [0, 1, .1]);
    face(near, [a, b, sag], tint(col, .6), [0, -1, -.1]);
  });
  for (const [x, y, z] of Q) {
    near.bar([x, -drop, z], [x, y, z], .025, .02, 4, STEEL);
    near.bar([x, y, z], [x * 1.25, 0, z * 1.25], .008, .008, 3, [.86, .84, .5]);
    solid(x, z, .06, 2);
  }
}

const OPEN = { tent, parasol, sheet };

/** The cover over an open stall */
export const cover = (h, kind) => OPEN[kind]?.(h);

/** The same before it is unfolded and after it is packed: a bundle of poles lying on the ground */
export function folded({ far, near, seed, drop }, kind) {
  if (kind === 'none') return;
  const [cloth] = kind === 'parasol' ? pick(PARASOLS, seed) : [pick(kind === 'tent' ? TENTS : SHEETS, seed)];
  far.box(0, -drop, -.8, 1.9, .2 + drop, .22, cloth);
  near.bar([-1.05, .1, -.8], [1.05, .1, -.8], .04, .04, 5, STEEL, 2);
}
