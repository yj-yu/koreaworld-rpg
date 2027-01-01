// The track of the sliding centre: a channel of concrete with cooling pipes in it, its outer wall high in the bends, a roof against the sun over it. White with ice in the
// winter, bare in the summer.
//   MEASURED: the line. RULE: IBSF asks for 1.4 m between the walls of the straights. ESTIMATED: walls, roof, the months of ice.
import { tint } from '../../../nature/kit.js';
import { strip } from '../../barriers/lay.js';
import { CONCRETE, STEEL } from '../paint.js';
import { at, quadTo, sweep } from '../sweep.js';
import { onGround } from './line.js';

const FLOOR = .7;  // half the width
const LOW = .55;   // height of the wall on the straights
const ICE = [.86, .9, .93];
const SKIN = .22;  // thickness of the wall

/** The channel seen along the way: [across, up] from the left edge to the right one. wall: positive, the right side is the high one */
export function channel(wall) {
  const [l, r] = [Math.max(LOW, -wall), Math.max(LOW, wall)];
  const side = (e, h) => (h > LOW ? [[e * (FLOOR + .1), .25], [e * (FLOOR + .3 + h * .12), h * .55], [e * (FLOOR + .3 + h * .08), h]] : [[e * FLOOR, .06], [e * (FLOOR + .04), h * .5], [e * (FLOOR + .05), h]]);
  return [...side(-1, l).reverse(), ...side(1, r)];
}

export function* ice(site, env, { far, near }) {
  const F = onGround(site, env, 1.2, .5);
  for (const S of [far, near]) S.at(site.x, 0, site.z, 0);
  const skin = site.state === 'ice' ? ICE : tint(CONCRETE, 1.02);
  for (let i = 1; i < F.length; i++) {
    const [a, b] = [F[i - 1], F[i]];
    // the shape of the wall changes along the way: each stretch is drawn between two profiles
    const [p, q] = [channel(a.at.wall), channel(b.at.wall)];
    for (let j = 1; j < p.length; j++) {
      const P = [at(a, ...p[j - 1]), at(b, ...q[j - 1]), at(b, ...q[j]), at(a, ...p[j])];
      const m = [(p[j - 1][1] - p[j][1]), p[j][0] - p[j - 1][0]];
      const l = Math.hypot(...m) || 1;
      const n = [0, 1, 2].map(k => a.right[k] * m[0] / l + a.up[k] * m[1] / l);
      quadTo(far, P, [n, n, n, n], skin);
    }
    for (const [e, c, d] of [[-1, p[0], q[0]], [1, p.at(-1), q.at(-1)]]) {
      const top = [at(a, c[0], c[1]), at(b, d[0], d[1])];
      const edge = [at(a, c[0] + e * SKIN, c[1]), at(b, d[0] + e * SKIN, d[1])];
      const foot = [a, b].map((f, k) => [edge[k][0], f.ground - .3, edge[k][2]]);
      const n = a.right.map(v => v * e);
      quadTo(far, [top[0], top[1], edge[1], edge[0]], Array(4).fill([0, 1, 0]), tint(CONCRETE, 1.1));
      quadTo(far, [edge[0], edge[1], foot[1], foot[0]], [n, n, n, n], CONCRETE);
    }
    if (i % 3 === 0) yield;
  }
  yield;
  if (site.roof) {
    // a light roof that leans over the track from the high side of the bend, or from the left
    const roof = f => (f.at.wall > 0 ? 1 : -1);
    const e = roof(F[F.length >> 1]);
    const high = Math.max(LOW, ...F.map(f => Math.abs(f.at.wall)));
    sweep(far, F, [[e * 1.7, high + 1.3], [-e * 1.6, high + .75]], tint(STEEL, 1.25), { both: true });
    for (const [i, f] of F.entries()) {
      if (i % 2) continue;
      const foot = at(f, e * 1.75, 0);
      far.bar([foot[0], f.ground - .3, foot[2]], at(f, e * 1.7, high + 1.3), .07, .07, 4, STEEL);
      strip(near, at(f, e * 1.7, high + .5), at(f, -e * .8, high + .85), .04, f.along, STEEL);
    }
  }
  for (const e of [-1, 1]) sweep(near, F, [[e * 1.55, -.32], [e * 1.55, -.2]], STEEL, { both: true }); // pipes of the cooling
}
