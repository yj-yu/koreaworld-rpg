// Things of stone among the names in -dae, -gak and -jeong that are no pavilions: rocks that carry a name cut by a scholar, wells, and the
// stand of a rain gauge. Rocks: a plain group of boulders with one flat face, an estimate of what stands at such a place.
import { hash, mix, tint } from '../../nature/kit.js';
import { DARK, GRANITE, MOSS, turned, worn } from '../stone.js';
const { PI, cos, max, sin } = Math;

/** Boulders with a smoothed face; the word is cut into it from top to bottom. */
export function* inscribed({ far, near, out, at }, { seed, word, size: [w, d] }) {
  const col = mix(GRANITE, DARK, .5 * hash(seed, 41)), h = 1.9 + .8 * hash(seed, 42);
  const boulder = (u, v, rx, ry, rz, k) => {
    const g = at.ground(u, v);
    far.rock(u, g - .35, v, rx, ry, rz, worn(col, seed, k), { seed: seed % 997 + k, rough: .22, sunk: .34, sides: 8, rows: 4, top: mix(col, MOSS, .35) });
    out.solid(...at.at(u, v), Math.min(rx, rz) * .8, at.y + g + ry * 1.2);
  };
  boulder(0, -.1, w * .3, h * .75, d * .3, 1); yield;
  boulder(-w * .32, .1, w * .2, h * .42, d * .26, 2);
  boulder(w * .33, -.2, w * .18, h * .5, d * .28, 3); yield;
  // the flat face leans against the middle boulder
  const z = d * .3 + .02, g = at.ground(0, z), tall = h * .72;
  far.box(0, g - .4, z - .3, w * .3, tall + .4, .6, worn(col, seed, 9), { taper: .86 });
  yield;
  if (!word) return;
  const letters = [...word], step = Math.min(.36, tall * .8 / letters.length), [nx, nz] = at.normal(0, 1), [x, wz] = at.at(0, z + .012);
  letters.forEach((c, i) => out.text(c, x, wz, nx, nz, step * .4, at.y + g + tall * .92 - (i + 1) * step, step * .84, [.24, .22, .2]));
  near.box(0, g + tall * .9 - letters.length * step, z - .04, step * 1.3, letters.length * step + .05, .1, tint(col, 1.12));
}

/** Well: a curb of long stones set in a square or an octagon on a paved ring, dark water inside. */
export function* well({ far, near, out, at }, { seed }) {
  const sides = hash(seed, 43) < .5 ? 8 : 4, twist = PI / sides, r = 1, high = Math.max(...[[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]].map(([u, v]) => at.ground(u * r, v * r))), y = high + .12;
  const col = worn(GRANITE, seed, 2), ring = (q, h) => Array.from({ length: sides }, (_, i) => { const a = i / sides * 2 * PI + twist; return [sin(a) * q, h, cos(a) * q]; });
  turned(far, [[r * 1.45, -.4], [r * 1.42, y], [0, y + .01]], 8, tint(DARK, 1.1), { flat: true });
  yield;
  const outer = [ring(r, y - .1), ring(r * .97, y + .62)], inner = [ring(r * .7, y + .15), ring(r * .72, y + .62)];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides, c = worn(col, seed, i);
    far.quad(outer[0][i], outer[0][j], outer[1][j], outer[1][i], c);
    far.quad(outer[1][i], outer[1][j], inner[1][j], inner[1][i], tint(c, 1.06));
    far.quad(inner[1][i], inner[1][j], inner[0][j], inner[0][i], tint(c, .6));
    far.tri([0, y + .2, 0], [inner[0][i][0], y + .2, inner[0][i][2]], [inner[0][j][0], y + .2, inner[0][j][2]], [.1, .15, .17]);
    near.bar([outer[1][i][0], y, outer[1][i][2]], [outer[1][i][0], y + .66, outer[1][i][2]], .07, .06, 5, tint(col, .92), 1);
  }
  out.solid(at.x, at.z, r * .9, at.y + y + .62);
}

/** Stand of a rain gauge: a squared stone with the round iron vessel in its top. */
export function* raingauge({ far, near, out, at }, { seed }) {
  const g = max(at.ground(0, 0), at.ground(0, -.6)), top = g + .75;
  far.box(0, -.4, 0, 1.2, g + .52, 1.2, worn(DARK, seed, 1));
  far.box(0, g + .1, 0, .6, .65, .6, worn(GRANITE, seed, 2));
  yield;
  turned(far, [[.1, top], [.1, top + .3], [.085, top + .3], [0, top + .12]], 10, [.2, .19, .18]);
  near.box(0, g + .3, .305, .34, .22, .01, tint(GRANITE, .8));
  out.solid(at.x, at.z, .6, at.y + top);
}
