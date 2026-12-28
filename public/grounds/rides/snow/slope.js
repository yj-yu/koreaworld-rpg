// A piece of a sledge slope: lanes that run down the hill between low ridges, banks at both sides, and level ground with nets at the end.
//   Snow is made for the winter. Four-season slopes have lanes of plastic brushes under it, the others are a strip of grass in summer. The game's ground gives the slope.
//   MEASURED: the outline. ESTIMATED: lanes of about 3 m, banks, colours; the months are in ../season.js.
import { hash, tint } from '../../../nature/kit.js';
import { sheet } from '../../../countryside/hill/frame.js';
import { strip } from '../../barriers/lay.js';
import { spacing } from '../../drape.js';
import { DARK, RED, STEEL, WHITE, YELLOW } from '../paint.js';

const SNOW = [.85, .88, .9];
const MAT = [.55, .62, .6];
const GRASS = [.42, .45, .27];
const HIGH = { snow: .32, mat: .14, off: .06 }; // metres over the ground
const [TOP, END] = [1, 2]; // bits of site.part

export function* slope(site, f, out) {
  const { long, wide, lanes, state, part } = site;
  const { far, near } = out;
  const up = HIGH[state];
  const colour = state === 'snow' ? SNOW : state === 'mat' ? MAT : GRASS;
  const step = Math.max(4, spacing(f.ground, { long, wide }));
  const n = Math.max(2, Math.min(9, Math.ceil(long / step)));
  const m = Math.max(2, Math.min(7, Math.ceil(wide / step)));
  const at = (i, v, y) => {
    const u = (i / n - .5) * (long + .16); // a little into the next piece
    return [u, f.ground(u, v) + y, v];
  };
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const row = [at(i, -wide / 2, -.3)];
    for (let j = 0; j <= m; j++) row.push(at(i, (j / m - .5) * wide, up));
    row.push(at(i, wide / 2, -.3));
    return row;
  });
  f.zero(far).mark(1);
  sheet(far, rows, (i, j) => tint(colour, .97 + .05 * hash(i, j, 11)));
  yield;
  f.zero(near);
  if (state !== 'off') {
    // ridges between the lanes: they keep a sledge on its way
    for (let k = 0; k <= lanes; k++) {
      const v = (k / lanes - .5) * (wide - 1);
      const [w, h] = state === 'snow' ? [.35, .28] : [.12, .16];
      const edge = k === 0 || k === lanes;
      const ridge = Array.from({ length: n + 1 }, (_, i) => [at(i, v - w * (edge ? 2 : 1), up - .02), at(i, v, up + h * (edge ? 2.2 : 1)), at(i, v + w * (edge ? 2 : 1), up - .02)]);
      sheet(edge ? far : near, ridge, state === 'snow' ? tint(SNOW, 1.03) : tint(MAT, .75));
    }
  }
  for (const S of [far, near]) S.mark();
  yield;
  if (part & END) { // a net on posts where the run-out ends
    const u = long / 2 - .3;
    const count = Math.max(2, Math.round(wide / 4));
    const tops = Array.from({ length: count + 1 }, (_, i) => {
      const v = (i / count - .5) * wide;
      const y = f.ground(u, v);
      far.bar([u, y - .3, v], [u, y + 1.6, v], .05, .05, 4, i % 2 ? WHITE : RED, 1);
      return [u, y, v];
    });
    for (let i = 1; i < tops.length; i++) {
      for (const h of [.45, .8, 1.15, 1.5]) strip(near, [u, tops[i - 1][1] + h, tops[i - 1][2]], [u, tops[i][1] + h, tops[i][2]], .025, [0, 1, 0], YELLOW);
      f.solid(out, u, (tops[i - 1][2] + tops[i][2]) / 2, .5, 1.4);
    }
  }
  if (part & TOP) { // where one sits down: a platform, and sledges in a pile
    const u = -long / 2 + 1;
    for (let k = 0; k < lanes; k++) {
      const v = ((k + .5) / lanes - .5) * (wide - 1);
      near.box(u, f.ground(u, v) + up - .05, v, 1.4, .14, Math.min(2.2, wide / lanes - .5), STEEL);
    }
    const [x, z] = [-long / 2 + .7, wide / 2 - .6];
    for (let k = 0; k < 5; k++) near.box(x, f.ground(x, z) + up + k * .13, z, 1, .11, .55, k % 2 ? RED : DARK, { yaw: .1 * (k % 3) });
  }
}

/** The conveyor beside it: a belt between low walls with a handrail */
export function* carpet(site, f, out) {
  const { long, state } = site;
  const n = Math.max(3, Math.min(14, Math.round(long / 6)));
  const { far, near } = out;
  f.zero(far);
  f.zero(near);
  const at = (i, v, y) => {
    const u = (i / n - .5) * long;
    return [u, f.ground(u, v) + y, v];
  };
  const rows = Array.from({ length: n + 1 }, (_, i) => [at(i, -.8, -.25), at(i, -.8, .42), at(i, -.45, .42), at(i, -.45, .32), at(i, .45, .32), at(i, .45, .42), at(i, .8, .42), at(i, .8, -.25)]);
  sheet(far, rows, (_, j) => (j === 3 ? tint(DARK, 1.3) : state === 'snow' ? SNOW : STEEL), { flat: true });
  yield;
  for (const v of [-.65, .65]) {
    for (let i = 0; i <= n; i++) {
      strip(near, at(i, v, .4), at(i, v, 1.25), .025, [1, 0, 0], YELLOW);
      if (i) strip(near, at(i - 1, v, 1.25), at(i, v, 1.25), .03, [0, 1, 0], YELLOW);
    }
  }
  for (const e of [0, n]) {
    const [u, y, v] = at(e, 0, 0);
    far.box(u, y - .3, v, 1.1, .75, 1.7, RED);
  }
}
