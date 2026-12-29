// Bicycle racks: hoops of steel along +x, the bicycles stand along z between them. ESTIMATED: how many bicycles stand there; no more than three are drawn, at every hour.
// A bicycle: wheels of 26 inches, 1.05 m from axle to axle.
import { hash, tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRect } from '../stand.js';
import { DARK, STEEL, pick } from '../standing/colours.js';
import { NOTE } from './format.js';

const APART = .75;
const MOST = 3;
const WHEEL = .33;
const FRAMES = [[.6, .2, .17], [.23, .36, .52], [.72, .73, .72], [.25, .27, .28], [.3, .47, .36], [.78, .66, .28]];
const SIDE = [1, 0, 0];
const SHARE = [.04, .62, .43];

/** A tyre in the plane of y and z round its axle, seen from both sides */
function wheel(S, z, colour, sides, half, r) {
  const at = t => [0, WHEEL + r * Math.cos(t), z + r * Math.sin(t)];
  for (let i = 0; i < sides; i++) {
    const [a, b] = [i / sides * 2 * Math.PI, (i + 1) / sides * 2 * Math.PI];
    const m = (a + b) / 2;
    strip(S, at(a), at(b), half, [0, Math.cos(m), Math.sin(m)], colour);
  }
}

/** A bicycle whose front looks to +z, on the frame that both sculptures have */
function bicycle(far, near, colour) {
  const [rear, front] = [[0, WHEEL, -.52], [0, WHEEL, .53]];
  const [crank, seat, head] = [[0, .29, -.08], [0, .78, -.22], [0, .82, .36]];
  for (const [, , z] of [rear, front]) wheel(far, z, DARK, 7, .02, WHEEL - .02);
  for (const [a, b] of [[seat, head], [crank, head], [crank, seat], [head, front]]) strip(far, a, b, .02, [0, .7, .7], colour);
  for (const [a, b] of [[rear, seat], [rear, crank]]) strip(near, a, b, .012, [0, .8, .6], colour);
  strip(near, seat, [0, .92, -.25], .013, [0, .3, .95], STEEL);
  near.box(0, .92, -.27, .13, .05, .25, DARK, { bottom: true, taper: .8 });
  near.bar(head, [0, 1.02, .3], .014, .014, 4, STEEL);
  near.bar([-.27, 1.02, .24], [.27, 1.02, .24], .014, .014, 4, DARK, 2);
  for (const z of [-.52, .53]) for (let i = 0; i < 4; i++) {
    const t = i * Math.PI / 4;
    const [c, s] = [Math.cos(t) * .3, Math.sin(t) * .3];
    strip(near, [0, WHEEL - c, z - s], [0, WHEEL + c, z + s], .003, SIDE, STEEL).quad([.002, WHEEL - c - .003, z - s], [.002, WHEEL - c + .003, z - s], [.002, WHEEL + c + .003, z + s], [.002, WHEEL + c - .003, z + s], STEEL);
  }
  near.bar([-.03, .29, -.08], [.03, .29, -.08], .09, .09, 7, STEEL, 2);
}

export function* rack(site, f, out) {
  const { wide, deep, look } = site;
  const n = Math.max(2, Math.floor(wide / APART) + 1);
  const high = .78;
  const half = .36;
  const rental = site.notes & NOTE.rental;
  const colour = rental ? SHARE : pick([STEEL, tint(STEEL, .85), [.3, .42, .5]], look);
  const at = i => (i / (n - 1) - .5) * (wide - .1);
  for (let i = 0; i < n; i++) {
    const [S, N] = [out.far, out.near].map(q => f.put(q, at(i), 0));
    for (const [a, b] of [[[0, -.1, -half], [0, high, -half]], [[0, high, -half], [0, high, half]], [[0, high, half], [0, -.1, half]]]) S.quad(...band(a, b, 1), colour).quad(...band(a, b, -1), colour);
    for (const v of [-half, half]) N.bar([0, -.05, v], [0, high, v], .024, .024, 3, colour);
    if (i % 4 === 3) yield;
  }
  // Only an in-game rental dock gets a green terminal and guaranteed display bike.
  if (rental) {
    const F = f.put(out.far, at(0), 0);
    F.box(0, -.1, 0, .11, 1.4, .24, SHARE);
    f.put(out.near, at(0), 0).box(0, 1.04, 0, .12, .17, .25, DARK);
  }
  let parked = 0;
  const limit = rental || (site.notes & NOTE.parking) ? 1 : MOST;
  for (let i = 0; i + 1 < n && parked < limit; i++) {
    if (!rental && hash(look, i, 81) > .38) continue;
    const u = (at(i) + at(i + 1)) / 2;
    const turn = hash(look, i, 82) < .5 ? 0 : Math.PI;
    for (const S of [out.far, out.near]) f.put(S, u, (hash(look, i, 83) - .5) * .2, turn);
    bicycle(out.far, out.near, rental ? SHARE : pick(FRAMES, Math.floor(hash(look, i, 84) * FRAMES.length)));
    parked++;
    yield;
  }
  blockRect(f, out, 0, 0, wide, parked ? Math.min(1.6, deep) : .8, f.ground(0, 0) + high);
}

/** One side of a flat bar .05 m wide in the plane of y and z */
function band(a, b, side) {
  const [dy, dz] = [b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(dy, dz);
  const [y, z] = [-dz / l * .025, dy / l * .025];
  const Q = [[0, a[1] - y, a[2] - z], [0, b[1] - y, b[2] - z], [0, b[1] + y, b[2] + z], [0, a[1] + y, a[2] + z]];
  return side > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]];
}
