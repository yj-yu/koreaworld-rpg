// What a household keeps by the wall: firewood, the wood boiler with its flue, gas cylinders, the tap with a rubber tub, the dog house.
// ESTIMATED: sizes from the usual ones; 20 kg gas cylinders are some 31 cm wide and 90 cm high with their collar.
import { hash, mix, tint } from '../../nature/kit.js';
import { end, lathe } from './parts.js';
import { block } from './ground.js';
import { cabbages } from './drying.js';

const CEMENT = [.63, .62, .59];
const BARK = [.36, .28, .21];
const STEEL = [.68, .7, .71];

const begin = (out, at) => {
  out.far.at(at.x, at.y, at.z, at.yaw);
  out.near.at(at.x, at.y, at.z, at.yaw);
  return out;
};
const lowest = (at, l, d) => Math.min(...[-.5, .5].flatMap(u => [-.5, .5].map(v => at.ground(u * l, v * d)))) - .08;

/** Split logs with their ends to the way. full: height as a share of the stack in November */
export function woodpile(out, at, t, { full }) {
  const { far, near } = begin(out, at);
  const h = .35 + .95 * full;
  const low = lowest(at, t.l, t.d);
  const seed = Math.floor(t.draw * 9999);
  far.box(0, low, 0, t.l - .1, h - low, t.d - .08, BARK, { top: tint(BARK, 1.25) });
  // round and split ends in rows, a little out of line
  const step = .17;
  const rows = Math.floor((h - .04) / step);
  const cols = Math.floor((t.l - .14) / step);
  const skip = rows * cols > 54 ? 2 : 1;
  for (let j = 0; j < rows; j++) {
    for (let i = j % skip; i < cols; i += skip) {
      const q = hash(i + seed, j, 121);
      const u = (i - (cols - 1) / 2) * step;
      const sides = q < .5 ? 3 : 5;
      end(near, u, .1 + j * step, t.d / 2 - .035 + .01 * q, skip > 1 ? .115 : .085, sides, mix([.72, .57, .38], [.55, .42, .28], hash(i, j + seed, 122)), q * 6);
    }
  }
  if (full > .6 && t.draw < .65) {
    // a sheet over the top against rain
    const col = t.draw < .35 ? [.2, .38, .6] : [.3, .32, .33];
    far.box(0, h, 0, t.l + .06, .04, t.d + .08, col, { bottom: true });
  } else {
    for (let i = 0; i < 4; i++) {
      const u = (i / 3 - .5) * (t.l - .5) + .1 * hash(seed, i, 123);
      near.bar([u, h + .05, -t.d / 2 + .06], [u + .06, h + .05, t.d / 2 - .06], .06, .055, 5, tint(BARK, 1.1), 2);
    }
  }
  block(out, at, t.l, t.d, h);
}

/** Boiler for firewood under its own flue */
export function boiler(out, at, t) {
  const { far, near } = begin(out, at);
  const col = [[.3, .36, .32], [.42, .24, .18], [.36, .38, .42]][Math.floor(t.draw * 3)];
  far.box(0, lowest(at, .95, .95), 0, .92, .08 - lowest(at, .95, .95), .92, CEMENT);
  far.box(0, .08, 0, .66, 1.1, .74, col, { top: tint(col, .8) });
  far.bar([0, 1.18, -.2], [0, 2.6, -.2], .075, .075, 6, STEEL);
  lathe(far, 0, 2.62, -.2, [[.14, 0], [0, .1]], 6, STEEL);
  // fire door, ash door, gauge
  near.box(0, .55, .37, .36, .36, .03, tint(col, .6), { bottom: true });
  near.box(0, .2, .37, .36, .18, .03, tint(col, .6), { bottom: true });
  near.bar([.1, .74, .42], [.1, .62, .42], .012, .012, 4, STEEL, 2);
  end(near, 0, 1.05, .372, .05, 6, [.92, .92, .9]);
  block(out, at, .7, .74, 1.2);
}

/** Two gas cylinders at the wall, one in use */
export function gas(out, at, t) {
  const { near } = begin(out, at);
  const low = lowest(at, .85, .42);
  near.box(0, low, 0, .85, .06 - low, .42, CEMENT);
  const grey = tint([.6, .62, .62], .9 + .15 * t.draw);
  for (const u of [-.2, .2]) {
    lathe(near, u, .06, 0, [[.13, 0], [.155, .05], [.155, .62], [.07, .74], [0, .75]], 7, grey);
    lathe(near, u, .06, 0, [[.09, .74], [.09, .88]], 6, tint(grey, .8));
  }
  near.bar([-.2, .84, 0], [.2, .84, 0], .012, .012, 3, [.8, .5, .15]);
  near.bar([-.2, .84, 0], [-.2, .84, -.2], .012, .012, 3, [.8, .5, .15]);
  block(out, at, .75, .36, .9);
}

/** Outdoor tap with a rubber tub under it; heap: cabbages wait for kimjang beside it */
export function tap(out, at, t, { heap, winter }) {
  const { near } = begin(out, at);
  const u = -.5;
  const low = lowest(at, 2, .9);
  near.box(u, low, 0, 1, .07 - low, .95, CEMENT);
  const post = winter ? [.72, .66, .6] : STEEL; // wrapped in old cloth against the frost
  const r = winter ? .06 : .03;
  near.bar([u, .05, -.34], [u, .85, -.34], r, r, 5, post, 1);
  near.bar([u, .74, -.34], [u, .74, -.18], .016, .016, 4, STEEL, 1);
  near.bar([u, .74, -.19], [u, .67, -.19], .014, .014, 4, STEEL);
  // brick red tub with water in it, then a small basin
  lathe(near, u - .02, .07, .08, [[.24, 0], [.33, .27], [.31, .27], [.27, .16], [0, .16]], 9, [[.55, .2, .14], [.6, .24, .17], [.42, .15, .11], winter ? [.75, .8, .82] : [.3, .42, .46]]);
  lathe(near, u + .36, .07, .3, [[.09, 0], [.14, .1], [.12, .1], [0, .03]], 6, [.82, .84, .86]);
  if (heap) cabbages(near, at, .5, 0, Math.floor(t.draw * 999));
  out.solid(...at.world(u, 0), .3, at.y + .5);
}

/** Dog house with a gable roof and a bowl in front */
export function kennel(out, at, t) {
  const { near } = begin(out, at);
  const col = t.draw < .5 ? [.6, .48, .34] : [.75, .76, .74];
  const roof = t.draw * 7 % 1 < .5 ? [.2, .36, .55] : [.6, .22, .17];
  const [a, h, b0, b1] = [.36, .6, -.6, .2];
  near.box(0, lowest(at, .72, 1.2), -.2, .72, h - lowest(at, .72, 1.2), .8, col);
  for (const [z, s] of [[b1, 1], [b0, -1]]) near.tri([-s * a, h, z], [s * a, h, z], [0, h + .26, z], col);
  for (const s of [-1, 1]) {
    // each half of the roof has some thickness and stands over the walls
    const [x0, y0] = [s * (a + .08), h - .06];
    const [p, q] = [b1 + .07, b0 - .05];
    const top = [[0, h + .3, p], [x0, y0 + .04, p], [x0, y0 + .04, q], [0, h + .3, q]];
    const under = top.map(([x, y, z]) => [x, y - .04, z]);
    if (s < 0) { top.reverse(); under.reverse(); }
    near.quad(top[0], top[1], top[2], top[3], roof);
    near.quad(under[3], under[2], under[1], under[0], tint(roof, .6));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      near.quad(under[i], under[j], top[j], top[i], tint(roof, .8));
    }
  }
  // the dark way in, round at the top
  const door = [[-.16, .05], [.16, .05], [.16, .36], [0, .47], [-.16, .36]].map(([x, y]) => [x, y, b1 + .006]);
  for (let i = 1; i < 4; i++) near.tri(door[0], door[i], door[i + 1], [.08, .07, .07]);
  const y = at.ground(.2, .45);
  lathe(near, .2, y, .45, [[.08, -.02], [.11, .06], [.09, .06], [0, .02]], 6, [.7, .72, .74]);
  block(out, at, .7, .8, .85, 0, -.2);
}
