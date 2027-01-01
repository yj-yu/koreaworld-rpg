// What runs along or stands on the crest: railings, lamps, the stairs on the valley side.
// ESTIMATED: which dams have a railing (two of three, and all that keep drinking water), 1.1 m high as beside a road for walkers, posts every 2 m, stairs of concrete 1.2 m wide.
import { tint } from '../../nature/kit.js';
import { CONCRETE, DARK, LAMP, STEEL } from './colours.js';
import { fitOf } from './fit.js';
import { footOf } from './ground.js';
import { edgeOf, partFrame } from './line.js';

const HIGH = 1.1;
const COLOURS = [STEEL, [.42, .5, .4], [.5, .4, .3], [.66, .67, .66]];

export function* rail(part, env, out) {
  const { dam, from, to } = part;
  const fit = fitOf(dam, env);
  if (!fit.stands(from) || !fit.stands(to)) return;
  const f = partFrame(part, env);
  const { far, near } = out;
  const colour = COLOURS[dam.look >> 2 & 3];
  const edge = edgeOf(dam) - .2;
  const n = Math.max(2, Math.round((dam.line.s[to] - dam.line.s[from]) / 2));
  const y = k => fit.top(from + (to - from) * k / n);
  f.zero(far);
  f.zero(near);
  // a wall dam has a parapet to the lake
  for (const side of dam.kind === 'wall' ? [1] : [-1, 1]) {
    const at = k => f.uv(from + (to - from) * k / n, side * edge);
    for (let k = 0; k < n; k++) {
      const [u, v] = at(k);
      far.box(u, y(k) - .1, v, .07, HIGH + .1, .07, colour);
    }
    for (const [h, S] of [[HIGH, far], [.72, near], [.36, near]]) {
      const [[a, b], [c, d]] = [at(0), at(n)];
      S.bar([a, y(0) + h, b], [c, y(n) + h, d], .035, .035, 4, colour);
    }
  }
  yield;
}

export function* lamp(part, env, out) {
  const { f, y } = footOf(part, env, 1);
  const foot = y(0);
  const { far } = out;
  f.zero(far);
  far.bar([0, foot, 0], [0, foot + 6, 0], .09, .06, 6, STEEL);
  far.bar([0, foot + 6, 0], [0, foot + 6.2, -1.4], .045, .045, 5, STEEL);
  far.box(0, foot + 6.14, -1.5, .24, .1, .6, DARK, { bottom: true });
  far.mark(0, 1).box(0, foot + 6.11, -1.5, .18, .03, .46, LAMP, { bottom: true }).mark();
  f.solid(out, 0, 0, .15, 3);
}

export function* stairs(part, env, out) {
  const { dam } = part;
  const { f, y, fit, edge } = footOf(part, env, 1);
  const { far, near } = out;
  const reach = part.r - 4;
  let long = 0;
  while (long < reach && y(edge.v + long) - fit.ground(part.from, part.d + edge.v + long) > .2) long += .5;
  if (long < 5) return;
  const n = Math.min(40, Math.ceil(long / .9)); // each block stands for three steps
  f.zero(far);
  f.zero(near);
  const tone = tint(CONCRETE, .97 + .01 * (dam.look % 4));
  for (let k = 0; k < n; k++) {
    const [a, b] = [edge.v + long * k / n, edge.v + long * (k + 1) / n];
    const top = Math.max(y(a), y(b)) + .06;
    far.box(0, top - .8, (a + b) / 2, 1.2, .8, b - a, tone);
    if (k % 3 === 0) near.box(.62, top, a + .1, .05, 1, .05, STEEL);
  }
  yield;
  const [a, b] = [edge.v, edge.v + long];
  const pieces = 6;
  for (let k = 0; k < pieces; k++) {
    const [p, q] = [a + (b - a) * k / pieces, a + (b - a) * (k + 1) / pieces];
    far.bar([.62, y(p) + 1.05, p], [.62, y(q) + 1.05, q], .03, .03, 4, STEEL);
  }
}
