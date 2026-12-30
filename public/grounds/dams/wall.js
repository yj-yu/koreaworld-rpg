// A concrete gravity dam away from its spillway: upright to the lake, three upright metres below the crest and then 1 : 0.78 into the valley, poured in blocks.
//   The walls between the blocks are seen as a change of tone every 12 m. ESTIMATED: all but the kind and, where scripts/lib/grounds/dams/figures.mjs has them, height
//   and length; the slope as of the Daecheong dam, 1 : 0.75.
import { sheet } from '../../countryside/hill/frame.js';
import { tint } from '../../nature/kit.js';
import { PALE, WET, poured } from './colours.js';
import { fitOf } from './fit.js';
import { partFrame } from './line.js';
import { blockSpan, closeEnd, walkable } from './solid.js';

const UPRIGHT = 3;
const PARAPET = 1.1;

/** The outline of the body at station i, from the foot in the lake to the toe in the valley */
export function outline(dam, fit, i) {
  const half = dam.crest / 2;
  const top = fit.top(i);
  // the ground between two stations may lie lower than at them
  const under = (d, y) => Math.min(y, ...[-.5, 0, .5].map(e => fit.ground(i + e, d) - .2));
  const straight = Math.max(under(half + .3, top), top - UPRIGHT);
  const out = [[-half, Math.max(fit.water - 1.4, under(-half, top))], [-half, top], [half, top], [half + .02, straight]];
  let d = half;
  while (d < dam.valley[i] && straight - (d - half) / dam.outward > fit.ground(i, d)) d += .5;
  out.push([(d + half) / 2, straight - (d - half) / 2 / dam.outward], [Math.max(d, half + .1), under(d, straight - (d - half) / dam.outward)]);
  return out;
}

export function* wall(part, env, out) {
  const { dam, from, to } = part;
  const fit = fitOf(dam, env);
  const f = partFrame(part, env);
  const half = dam.crest / 2;
  const S = f.zero(out.far);
  for (let i = from; i < to; i++) {
    if (!fit.stands(i) || !fit.stands(i + 1)) continue;
    const [a, b] = [outline(dam, fit, i), outline(dam, fit, i + 1)];
    const place = (k, [d, y]) => {
      const [u, v] = f.uv(k, d);
      return [u, y, v];
    };
    const tone = poured(dam.look, i, 0);
    for (const [p, q, colour] of [[0, 1, y => (y < fit.water + .5 ? tint(WET, 1.1) : tone)], [1, 2, () => PALE], [2, 3, () => tone], [3, 5, () => tint(tone, .96)]]) {
      const cells = Array.from({ length: q - p + 1 }, (_, k) => [place(i, a[p + k]), place(i + 1, b[p + k])]);
      sheet(S, cells, row => colour((cells[row][0][1] + cells[row + 1][0][1]) / 2));
    }
    // a solid parapet on the lake side
    const [[u0, y0, v0], [u1, y1, v1]] = [place(i, [-half + .15, a[1][1]]), place(i + 1, [-half + .15, b[1][1]])];
    f.zero(S).box((u0 + u1) / 2, (y0 + y1) / 2 - .1, (v0 + v1) / 2, Math.hypot(u1 - u0, v1 - v0) + .05, PARAPET, .3, tint(tone, 1.04), { yaw: -Math.atan2(v1 - v0, u1 - u0) });
    const low = Math.min(a[1][1], b[1][1]);
    walkable(fit, out, i, a.slice(1, 3), b.slice(1, 3));
    blockSpan(dam.line, out, i, i + 1, -half - .1, Math.min(a[5][0], b[5][0]), low - .4);
    blockSpan(dam.line, out, i, i + 1, -half, -half + .3, low + PARAPET - .1);
    if (i === from && !(i && fit.stands(i - 1) && dam.valley[i - 1])) closeEnd(S, f, fit, i, -1, a, tone);
    if (i + 1 === to && !(to < dam.line.last && fit.stands(to + 1) && dam.valley[to + 1])) closeEnd(S, f, fit, to, 1, b, tone);
    yield;
  }
}
