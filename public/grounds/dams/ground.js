// What a single thing on a dam stands on: the body as it was built there, or the ground.
import { section } from './bank.js';
import { fitOf, heightOn } from './fit.js';
import { edgeOf, partFrame } from './line.js';
import { outline } from './wall.js';

/**
 * For a part at one place of the crest. side: -1 the lake, 1 the valley. { f, fit, y(v): height of the body or the ground at v metres of the part's frame,
 * edge: { v, y } of the crest on that side, slope: metres out for a metre down there }
 */
export function footOf(part, env, side) {
  const { dam, from: i } = part;
  const fit = fitOf(dam, env);
  const f = partFrame(part, env);
  const near = Math.round(i);
  const make = dam.kind === 'wall' ? outline : section;
  const rows = make(dam, fit, near);
  // the section is that of a station half an interval away: the crest may lie a little higher or lower here
  const move = fit.top(i) - fit.top(near);
  const surface = d => {
    const y = heightOn(rows, d);
    return y === null ? fit.ground(i, d) : Math.max(y + move, fit.ground(i, d));
  };
  const half = edgeOf(dam);
  return {
    f, fit,
    y: v => surface(part.d + v),
    edge: { v: side * half - part.d, y: fit.top(i) },
    slope: dam.kind === 'wall' ? 0 : side < 0 ? dam.inward : dam.outward,
  };
}
