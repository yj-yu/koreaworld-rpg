// The play corner of a kindergarten that has no playground on the map, with the toys of the play parks, and its fence of coloured pickets. ESTIMATED
import { hash, tint } from '../../nature/kit.js';
import { SETS, rider, sandpit, seesaw } from '../../nature/play-parks.js';
import { spans, solid, strip } from '../barriers/lay.js';
import { blockRect, level } from '../stand.js';
import { pick } from '../standing/colours.js';

const GAY = [[.83, .67, .25], [.36, .58, .42], [.35, .53, .72], [.8, .42, .35], [.72, .5, .66]];
const HIGH = 1.1;

export function* play(site, f, out, env) {
  const W = { f: out.far, n: out.near, x: site.x, z: site.z, yaw: site.yaw, ground: env.H, solid: (...a) => out.solid(...a) };
  const colours = pick(SETS, site.look);
  yield;
  if (site.toy === 0) rider(W, 0, 0, 0, colours, hash(site.seed, 2, 13));
  else if (site.toy === 1) sandpit(W, 0, 0, 0, colours, site.seed);
  else if (site.toy === 2) seesaw(W, 0, 0, 0, colours, site.seed);
  else house(site, f, out, [0, 1, 3].map(k => pick(GAY, site.look + k)));
}

/** A small house to play in, 1.4 by 1.2 m */
function house(site, f, out, [a, b, c]) {
  const at = level(f, out, .8, .7);
  const { far, near, drop, high } = at;
  far.box(0, -drop, 0, 1.4, drop + 1.15, 1.2, a);
  const R = [[-.85, 1.1, .75], [.85, 1.1, .75], [.85, 1.75, 0], [-.85, 1.75, 0], [.85, 1.1, -.75], [-.85, 1.1, -.75]];
  far.quad(R[0], R[1], R[2], R[3], b).quad(R[4], R[5], R[3], R[2], b).tri(R[1], R[4], R[2], tint(a, .9)).tri(R[5], R[0], R[3], tint(a, .9)).quad(R[5], R[4], R[1], R[0], tint(b, .6));
  near.box(.3, 0, .61, .42, .85, .02, [.25, .24, .24]).box(-.3, .5, .61, .4, .35, .02, c, { bottom: true });
  blockRect(f, out, 0, 0, 1.4, 1.2, high + 1.6);
}

export function* fence(site, f, out, env) {
  const line = { ...site, high: HIGH, wide: .1, points: [-1, 1].map(e => f.world(e * site.long / 2, 0)) };
  let i = site.look;
  const frame = [.8, .8, .76];
  for (const { a, b, yaw, long } of spans(line, env, 2.5)) {
    const [far, near] = [out.far, out.near].map(S => S.at(a.x, 0, a.z, yaw));
    const y = t => a.y + (b.y - a.y) * t / long;
    // from afar a few broad pickets and one rail, the rest between them close by
    strip(far, [0, a.y - .2, 0], [0, a.y + HIGH + .05, 0], .05, [1, 0, 0], frame);
    strip(far, [0, y(0) + HIGH - .2, 0], [long, y(long) + HIGH - .2, 0], .035, [0, 1, 0], frame);
    strip(near, [0, y(0) + .25, 0], [long, y(long) + .25, 0], .035, [0, 1, 0], frame);
    const n = Math.max(3, 3 * Math.round(long / .66));
    for (let k = 0; k < n; k++) {
      const t = (k + .5) * long / n;
      const main = k % 3 === 1;
      strip(main ? far : near, [t, y(t) + .1, 0], [t, y(t) + HIGH - .05 + (main ? .06 : 0), 0], main ? .07 : .045, [1, 0, 0], pick(GAY, i++));
    }
    yield;
  }
  solid(line, env, out);
}
