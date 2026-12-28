// The first steps of paper, hemp and ramie: stalks steamed over a cauldron under a cover, the bark peeled off and hung over poles.
// Mulberry stalks of about 3 m, a year old (imaeil.com 2004120609404792476), steamed eight hours with resting; ramie is cut at 2 m; hemp at more than 2 m.
// ESTIMATED: size of the steaming box, how many strands hang.
import { hash, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/yard/parts.js';
import { stand } from '../../retreats/stand.js';
import { EARTH, POST } from '../shed.js';

const COVER = [.42, .47, .4];
const IRON = [.17, .17, .18];
const STALK = [.56, .43, .27];
const FIRED = [1, .5, .14];
const FIBRE = { bark: [.62, .5, .33], hemp: [.7, .68, .42], ramie: [.86, .86, .74] };
export const LID = 1.55; // top of the cover, where the steam comes out
export const FIREHOLE = { v: 1.05, y: .22 };

export function steamer(piece, env, out, state) {
  const h = stand(env, out, piece, { half: [1.8, .9], fall: .6 });
  if (!h) return;
  const busy = state === 'steam';
  const S = h.far;
  S.box(0, -.2 - h.drop, 0, 3.5, .85 + h.drop, 1.5, EARTH, { taper: .94, top: IRON }); // clay hearth with the long trough of water
  h.near.box(0, .06, .76, .5, .42, .06, tint(IRON, .8));
  if (busy) h.near.mark(0, 1).box(0, .08, .795, .36, .26, .02, FIRED).mark();
  if (busy) {
    // the load under a cover tied down with ropes
    const ring = [[.7, .65], [.72, 1.2], [.42, LID]];
    for (let k = 1; k < 3; k++) {
      const [[a, y0], [b, y1]] = [ring[k - 1], ring[k]];
      for (const e of [-1, 1]) {
        const q = [[-1.6 * e, y0, e * a], [1.6 * e, y0, e * a], [1.55 * e, y1, e * b], [-1.55 * e, y1, e * b]];
        S.quad(...q, tint(COVER, .95 + .08 * k));
        S.quad([e * 1.6, y0, e * a], [e * 1.6, y0, -e * a], [e * 1.55, y1, -e * b], [e * 1.55, y1, e * b], tint(COVER, .85));
      }
    }
    S.quad([-1.55, LID, .42], [1.55, LID, .42], [1.55, LID, -.42], [-1.55, LID, -.42], tint(COVER, 1.15));
    for (const u of [-1, 0, 1]) for (const e of [-1, 1]) h.near.bar([u, .68, e * .74], [u, 1.2, e * .75], .018, .018, 4, STALK).bar([u, 1.2, e * .75], [u, LID + .01, e * .43], .018, .018, 4, STALK);
  } else if (state) {
    // steamed bundles, to be peeled while they are warm
    for (let i = 0; i < 6; i++) h.near.bar([-1.4, .1 + (i > 3 ? .24 : 0), 1.02 + (i % 4) * .2 - (i > 3 ? -.1 : 0)], [1.4, .12 + (i > 3 ? .24 : 0), 1.02 + (i % 4) * .2 + (i > 3 ? .1 : 0)], .1, .07, 6, tint(STALK, .8 + .35 * hash(i, 4, 641)), 2);
  }
  h.solid(-.9, 0, .85, 1.3);
  h.solid(.9, 0, .85, 1.3);
}

/** Two rails on trestles; the strands hang nearly to the ground and move in the wind */
export function bark(piece, env, out, kind) {
  const h = stand(env, out, piece, { half: [2, .8], fall: .6 });
  if (!h) return;
  const high = 1.75;
  for (const z of [-.45, .45]) {
    h.far.bar([-2.1, high, z], [2.1, high, z], .035, .035, 5, POST);
    for (const e of [-1, 1]) for (const d of [-.25, .25]) h.far.bar([e * 1.9, h.ground(e * 1.9, z + d) - .1, z + d], [e * 1.9, high + .06, z], .035, .03, 5, tint(POST, .9));
  }
  if (!kind) return;
  h.near.mark(0, 0, p => Math.max(0, high - p[1]) / 1.4 * .45);
  for (const z of [-.45, .45]) {
    for (let i = 0; i < 26; i++) {
      const q = hash(piece.seed + i, z > 0 ? 1 : 2, 642);
      const x = -1.8 + i * .143;
      const low = .35 + .35 * q;
      const c = tint(FIBRE[kind], .84 + .3 * hash(i, z > 0 ? 3 : 4, 643));
      for (const e of [-1, 1]) sheet(h.near, [x - .05, low + .1 * e, z + e * .05], [x + .05, low + .06 * e, z + e * .06], [x + .06, high + .03, z], [x - .06, high + .03, z], c);
    }
  }
  h.near.mark();
}
