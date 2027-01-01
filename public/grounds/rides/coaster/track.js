// A piece of a coaster track: from far the two rails and the spine, near them the ties, the chain on the lift with a walkway beside it, the brakes.
//   MEASURED: the way over the ground. ESTIMATED: heights, bank and everything that is built, see scripts/lib/grounds/rides/.
import { tint } from '../../../nature/kit.js';
import { strip } from '../../barriers/lay.js';
import { TYPES } from '../format.js';
import { DARK, STEEL, YELLOW } from '../paint.js';
import { at, framesOf, ringAt, sweep } from '../sweep.js';
import { giantDigger } from './giant-digger.js';
import { supports } from './supports.js';
import { STYLES, coloursOf } from './styles.js';

const [CHAIN, BRAKE] = [1, 2]; // what site.drive says

/** Frames of a piece, counted from the middle of its site at height 0 */
export const framesOfTrack = s => framesOf(s.points.map(q => ({ p: [q.x - s.x, q.y, q.z - s.z], face: q.face, bank: q.bank })));

/** Frames between two, `step` metres apart along the track */
function between(frames, step) {
  const out = [];
  let left = step / 2;
  for (let i = 1; i < frames.length; i++) {
    const [a, b] = [frames[i - 1], frames[i]];
    const long = Math.hypot(...b.p.map((v, k) => v - a.p[k]));
    const mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
    for (; left < long; left += step) out.push(Object.fromEntries(['p', 'along', 'right', 'up'].map(k => [k, mix(a[k], b[k], left / long)])));
    left -= long;
  }
  return out;
}

function* rails(frames, style, [rail, spine], { far, near }) {
  const half = style.gauge / 2;
  for (const e of [-1, 1]) {
    sweep(far, frames, [[e * half, -style.rail], [e * half, style.rail]], rail, { both: true });
    sweep(near, frames, ringAt(e * half, 0, style.rail, 4), rail, { closed: true, smooth: true });
  }
  yield;
  if (style.spine) sweep(far, frames, ringAt(0, -style.spine.down, style.spine.r, 3), spine, { closed: true, smooth: true });
  for (const f of between(frames, style.tie)) {
    const low = at(f, 0, style.spine ? -style.spine.down + style.spine.r * .5 : -.06);
    for (const e of [-1, 1]) strip(near, low, at(f, e * half, 0), .06, f.along, spine);
  }
}

/** The chain and its trough, a walkway with a handrail on the right */
function* lift(frames, style, { near }, launch) {
  if (launch) {
    // Estimated pair of stator banks in place of the chain trough.
    for (const e of [-1, 1]) sweep(near, frames, [[e * .08, -.04], [e * .2, -.04]], STEEL, { both: true });
  } else sweep(near, frames, [[-.09, -.12], [.09, -.12]], DARK, { both: true });
  const side = style.gauge / 2 + .3;
  sweep(near, frames, [[side, -.3], [side + .6, -.3]], tint(STEEL, .8), { both: true });
  yield;
  for (const h of [.25, .75]) sweep(near, frames, [[side + .6, h], [side + .6, h + .05]], YELLOW, { both: true });
  for (const f of between(frames, 2.4)) strip(near, at(f, side + .6, -.3), at(f, side + .6, .8), .025, f.along, YELLOW);
}

/** Fins of the brakes between the rails */
function brakes(frames, { near }) {
  for (const f of between(frames, 1.8)) for (const e of [-.13, .13]) strip(near, at(f, e, 0, -.6), at(f, e, 0, .6), .11, f.up, DARK);
}

/** A slide in a steel tube, with its joints */
function* tube(frames, colour, { far, near }) {
  sweep(far, frames, ringAt(0, 0, .5, 7), colour, { closed: true, smooth: true });
  yield;
  for (const f of between(frames, 3)) {
    const [a, b] = [-.05, .05].map(w => ({ ...f, p: at(f, 0, 0, w) }));
    sweep(near, [a, b], ringAt(0, 0, .55, 7), tint(colour, .8), { closed: true });
  }
}

export function* track(site, env, out) {
  const type = TYPES[site.type];
  const style = STYLES[type];
  const colours = coloursOf(type, site.look);
  const frames = framesOfTrack(site);
  for (const S of [out.far, out.near]) S.at(site.x, 0, site.z, 0);
  if (type === 'tube') yield* tube(frames, colours[0], out);
  else if (type === 'pedal') sweep(out.far, frames, [[-.12, -.5], [.12, -.5], [.12, 0], [-.12, 0]], colours[0], { closed: true });
  else yield* rails(frames, style, colours, out);
  yield;
  if (site.drive === CHAIN) yield* lift(frames, style, out, giantDigger(site));
  if (site.drive === BRAKE) brakes(frames, out);
  yield* supports(site, frames, style, colours[2], env, out);
}
