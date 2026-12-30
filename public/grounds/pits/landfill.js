// On the cover of a landfill: pipes that let the gas out, the flare that burns it, gutters on the slopes, and the pond that takes the water seeping out below.
//   ESTIMATED: that they are there, their places, sizes and colours. A landfill has to hold back its leachate in a basin and to burn its gas or make use of it
//   (폐기물관리법 시행령 제7조 제1항 제9호), unless none is to be expected.
import { tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { CONCRETE, STEEL } from '../../countryside/works/parts.js';
import { LIFT, line } from '../drape.js';

const PIPE = [.62, .64, .6];
const LINER = [.12, .12, .13];
const SEEP = [.24, .22, .15];

/** Pipe with a bow at its end, in a ring of concrete */
export function* vent(h) {
  const { far, near, look, drop } = h;
  const paint = look % 3 ? PIPE : [.66, .58, .3];
  const top = 2 + (look % 4) * .15;
  far.bar([0, -drop, 0], [0, .35, 0], .5, .5, 10, CONCRETE, 1);
  far.bar([0, .3, 0], [0, top, 0], .1, .1, 7, paint);
  const bow = Array.from({ length: 6 }, (_, i) => {
    const a = Math.PI * i / 5;
    return [.22 - .22 * Math.cos(a), top + .22 * Math.sin(a), 0];
  });
  bow.slice(1).forEach((p, i) => far.bar(bow[i], p, .1, .1, 7, paint));
  far.bar(bow.at(-1), [.44, top - .15, 0], .1, .13, 7, paint);
  near.box(.12, .9, 0, .16, .2, .16, [.55, .2, .15], { bottom: true });
  near.bar([0, 1.2, 0], [0, 1.24, 0], .15, .15, 8, tint(paint, .8), 1);
  h.solid(0, 0, .5, top);
}

/** Closed flare: the flame burns inside the stack and shows only at its mouth */
export function* flare(h) {
  const { far, near, drop } = h;
  far.box(0, -drop, 0, 4.6, drop + .15, 4.6, CONCRETE);
  far.bar([0, 1.1, 0], [0, 7.6, 0], .85, .85, 12, STEEL);
  far.bar([0, 7.6, 0], [0, 7.85, 0], .92, .92, 12, tint(STEEL, .6));
  for (let k = 0; k < 4; k++) {
    const a = (k + .5) * Math.PI / 2;
    far.bar([.7 * Math.cos(a), .1, .7 * Math.sin(a)], [.7 * Math.cos(a), 1.3, .7 * Math.sin(a)], .08, .08, 4, tint(STEEL, .7));
  }
  yield;
  far.mark(0, .8).bar([0, 7.7, 0], [0, 7.8, 0], .6, .6, 8, [.95, .55, .2], 1).mark();
  far.box(-1.6, .15, 1.2, 1, 1.7, .6, [.72, .74, .72]);                               // its switches
  far.bar([-1.9, .7, -1.2], [1.3, .7, -1.2], .16, .16, 7, PIPE, 2);
  far.bar([0, .7, -1.2], [0, .9, -.3], .14, .14, 6, PIPE);
  near.bar([1.3, .15, -1.2], [1.3, 1.5, -1.2], .35, .35, 9, [.55, .6, .58], 1);
  for (let y = 2; y < 7.5; y += 1.4) near.bar([0, y, 0], [0, y + .08, 0], .9, .9, 12, tint(STEEL, .8));
  near.box(-1.6, 1.2, 1.52, .3, .3, .05, [.86, .7, .2], { bottom: true });
  h.solid(0, 0, .95, 7.6);
  h.solid(-1.6, 1.2, .5, 1.8);
  h.solid(0, -1.4, .5, 1.4);
}

/** Basin between banks of earth, lined with black sheet. Its water lies level, over the highest ground it covers */
export function* pond({ long, wide, look }, f, out) {
  const [a, b] = [long / 2, wide / 2];
  let hi = -Infinity;
  for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) hi = Math.max(hi, f.ground(u * a, v * b));
  const crest = hi + 1;
  const ring = (inwards, height) => {
    const [p, q] = [a - inwards, b - inwards];
    const cut = Math.min(p, q) * .3;
    return [[-p, -q + cut], [-p + cut, -q], [0, -q], [p - cut, -q], [p, -q + cut], [p, 0], [p, q - cut], [p - cut, q], [0, q], [-p + cut, q], [-p, q - cut], [-p, 0]].map(([u, v]) => [u, height(u, v), v]);
  };
  const S = out.far;
  f.zero(S);
  const grass = [.36, .39, .24];
  sheet(S, [ring(0, (u, v) => f.ground(u, v) - .1), ring(1.6, () => crest), ring(2.6, () => crest)], (i) => (i ? [.5, .47, .4] : tint(grass, .95 + .02 * look)), { closed: true });
  yield;
  const water = crest - .75 + .03 * (look % 8);
  sheet(S, [ring(2.6, () => crest), ring(3.6, () => water - .05)], LINER, { closed: true });
  const edge = ring(3.5, () => water);
  const middle = edge.map(() => [0, water, 0]);
  sheet(S, [edge, middle], tint(SEEP, .9 + .02 * look), { closed: true });
  yield;
  // a rail round it, open nowhere
  const S2 = out.near;
  f.zero(S2);
  const rim = ring(2.1, () => crest);
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % rim.length];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 3));
    for (const up of [.55, 1.1]) S2.bar([p[0], p[1] + up, p[2]], [q[0], q[1] + up, q[2]], .025, .025, 3, STEEL);
    for (let k = 0; k < n; k++) {
      const [u, v] = [p[0] + (q[0] - p[0]) * k / n, p[2] + (q[2] - p[2]) * k / n];
      S2.bar([u, crest, v], [u, crest + 1.1, v], .03, .03, 4, STEEL);
      f.solid(out, u, v, 1.4, crest + 1.1 - f.ground(u, v));
    }
  });
}

/** Half pipe of concrete along the slope, for the rain */
export function* gutter({ long }, f, out) {
  const P = [[-long / 2, 0], [long / 2, 0]];
  line(out.far, f, P, .95, CONCRETE, { step: 4, lift: LIFT + .05 });
  line(out.far, f, P, .5, tint(CONCRETE, .45), { step: 4, lift: LIFT + .08 });
  for (let u = -long / 2 + 1; u < long / 2; u += 2) line(out.near, f, [[u, -.48], [u, .48]], .03, tint(CONCRETE, .6), { step: 4, lift: LIFT + .1 });
}
