// A piece of a luge track: a concrete way 3 m wide between two kerbs that lies on the ground, on a deck with posts where it crosses another one, with stacked tyres on
// the outer side of its bends. Carts roll down it, brakes in hand.
//   MEASURED: the line, and which pieces are bridges. ESTIMATED: width, kerbs, height of the decks.
import { hash, tint } from '../../../nature/kit.js';
import { strip } from '../../barriers/lay.js';
import { CONCRETE, DARK, RED, STEEL, WHITE, YELLOW } from '../paint.js';
import { at, quadTo, sweep } from '../sweep.js';
import { onGround, turnAt } from './line.js';

export const HALF = 1.5;
const KERB = .26;
const THICK = .2;    // of the kerb
const DECK = .9;     // metres over the ground from which it stands on posts
const BEND = .16;    // radians between the neighbours of a point from which tyres stand on its outer side
const [LEFT, RIGHT] = [1, 2]; // bits of a point's `sides`

const between = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

/** The frames of its surface */
export const laid = (site, env) => onGround(site, env, HALF, .1);

export function* chute(site, env, out) {
  const { far, near } = out;
  const F = laid(site, env);
  site.laid = F; // carts run on it: public/grounds/motion/machines/downhill.js
  for (const S of [far, near]) S.at(site.x, 0, site.z, 0);
  const grey = tint(CONCRETE, .84 + .06 * (site.look % 4));
  far.mark(1);
  sweep(far, F, [[-HALF, 0], [HALF, 0]], i => tint(grey, .97 + .06 * hash(i, site.look, 5)));
  far.mark();
  yield;
  for (let i = 1; i < F.length; i++) {
    const [a, b] = [F[i - 1], F[i]];
    const high = Math.min(a.at.lift, b.at.lift) > DECK;
    for (const [e, bit] of [[-1, LEFT], [1, RIGHT]]) {
      const kerb = (a.at.sides & bit) && (b.at.sides & bit);
      const foot = f => (high ? f.p[1] - .35 : f.ground - .3);
      const side = [a, b].map(f => f.right.map(v => v * e));
      const top = kerb ? KERB : 0;
      const place = (f, u, y) => [f.p[0] + f.right[0] * u, y, f.p[2] + f.right[2] * u];
      const outer = f => place(f, e * (HALF + (kerb ? THICK : 0)), f.p[1] + top);
      if (kerb) {
        const slope = [a, b].map(f => f.right.map((v, k) => (k === 1 ? .6 : -v * e)));
        quadTo(far, [at(a, e * (HALF - .06), 0), at(b, e * (HALF - .06), 0), outer(b), outer(a)], [slope[0], slope[1], slope[1], slope[0]], tint(grey, 1.12));
      }
      quadTo(far, [outer(a), outer(b), place(b, e * (HALF + (kerb ? THICK : 0)), foot(b)), place(a, e * (HALF + (kerb ? THICK : 0)), foot(a))], [side[0], side[1], side[1], side[0]], tint(grey, .86));
    }
    if (high) {
      quadTo(far, [at(a, -HALF - THICK, -.35), at(b, -HALF - THICK, -.35), at(b, HALF + THICK, -.35), at(a, HALF + THICK, -.35)], Array(4).fill([0, -1, 0]), tint(grey, .6));
      for (const e of [-1, 1]) {
        const [x, y, z] = at(b, e * (HALF - .2), -.35);
        const ground = env.H(x + site.x, z + site.z);
        if (y - ground > .5) {
          far.bar([x, ground - .3, z], [x, y, z], .15, .15, 5, STEEL);
          out.solid(x + site.x, z + site.z, .25, y);
        }
        for (const h of [.55, .95]) strip(near, at(a, e * (HALF + .1), h), at(b, e * (HALF + .1), h), .03, [0, 1, 0], YELLOW);
        strip(near, at(b, e * (HALF + .1), KERB), at(b, e * (HALF + .1), 1), .03, b.along, YELLOW);
      }
    }
    if (i % 4 === 3) yield;
  }
  yield;
  for (let i = 1; i < F.length; i++) {
    const [a, b] = [F[i - 1], F[i]];
    const long = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]);
    // joints of the concrete, and a dashed line in the middle
    const joint = between(a.p, b.p, .5);
    near.mark(1);
    quadTo(near, [[-HALF, -.02], [HALF, -.02], [HALF, .02], [-HALF, .02]].map(([u, w]) => [0, 1, 2].map(k => joint[k] + a.right[k] * u + a.along[k] * w + (k === 1 ? .012 : 0))), Array(4).fill([0, 1, 0]), tint(grey, .6));
    if (long > 2) quadTo(near, [[-.05, .1], [.05, .1], [.05, .35], [-.05, .35]].map(([u, t]) => [0, 1, 2].map(k => a.p[k] + (b.p[k] - a.p[k]) * t + a.right[k] * u + (k === 1 ? .014 : 0))), Array(4).fill([0, 1, 0]), WHITE);
    near.mark();
    const turn = turnAt(F, i);
    if (Math.abs(turn) < BEND || i % 2) continue;
    const e = turn > 0 ? -1 : 1; // outside of the bend
    if (!(b.at.sides & (e < 0 ? LEFT : RIGHT))) continue;
    for (let k = 0; k < 2; k++) {
      const [x, y, z] = between(at(a, e * (HALF + .48), 0), at(b, e * (HALF + .48), 0), (k + .5) / 2);
      near.bar([x, Math.min(a.ground, b.ground) - .1, z], [x, y + .5, z], .28, .28, 7, (i / 2 + k) % 2 ? tint(WHITE, .9) : k ? DARK : RED, 1);
    }
  }
}
