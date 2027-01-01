// Fountains: a basin in its mapped outline with jets, and jets that come out of the pavement. Outdoor fountains in Korea are off in the cold months and drained.
// ESTIMATED: which months and hours (April to October, 10:00 to 21:00, as cities usually announce them), the rim, the jets and their height.
import { tint } from '../../nature/kit.js';
import earcut from '../../app-ext/earcut.js';
import { lay, soften } from '../golf/surface.js';
import { arc } from '../drape.js';
import { strip } from '../barriers/lay.js';
import { give, moves } from '../motion/claims.js';
import { block, level } from '../stand.js';
import { GRANITE, WATER, pick } from './colours.js';

const [FROM, TO] = [91, 304]; // days of the year: 1 April, 31 October
const [OPEN, SHUT] = [10, 21];
const JET = [.8, .87, .9];
const RIM = [.45, .32]; // metres high and wide

/** 0 drained for the winter, 1 full and still, 2 running */
export const stateOf = (day, hour) => (day < FROM || day > TO ? 0 : hour >= OPEN && hour < SHUT ? 2 : 1);

/** A jet that rises from [x, y, z] and falls apart at the top; it sways a little with the wind of the shared mesh */
export function jet(S, x, y, z, high, thick) {
  S.mark(0, .04, p => Math.max(0, (p[1] - y) / high) * .25);
  S.bar([x, y, z], [x, y + high, z], thick * .5, thick, 5, JET);
  S.bar([x, y + high, z], [x, y + high * 1.06, z], thick, .01, 5, tint(JET, 1.05));
  for (const [u, v] of [[1, 0], [-.5, .87], [-.5, -.87]]) strip(S, [x + u * thick, y + high, z + v * thick], [x + u * thick * 5, y + high * .45, z + v * thick * 5], thick * .5, [-v, 0, u], tint(JET, .95));
  S.mark();
}

/** Water thrown in a bow from a to b */
export function bow(S, a, b, high) {
  const n = 5;
  const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * high * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  S.mark(0, .04);
  for (let i = 0; i < n; i++) strip(S, at(i / n), at((i + 1) / n), .035, [0, 1, 0], JET);
  S.mark();
}

const round = site => arc(0, 0, site.wide / 2, 0, 2 * Math.PI, 14);

/** The outline moved to its inside by d metres, by drawing it towards its middle */
function inner(P, d) {
  const far = Math.min(...P.map(p => Math.hypot(...p)));
  const k = Math.max(.5, 1 - d / Math.max(far, d * 2));
  return P.map(([u, v]) => [u * k, v * k]);
}

/** All water in the air. It stands still where public/grounds/motion does not draw it */
export function splash(S, { jets, bows }) {
  for (const { at: [x, y, z], high, thick } of jets) jet(S, x, y, z, high, thick);
  for (const { a, b, high } of bows) bow(S, a, b, high);
}

export function* basin(site, f, out) {
  const P = site.outline || round(site);
  const { far, near, high: ground, drop } = level(f, out, site.wide / 2, site.deep / 2);
  const [tall, wide] = [Math.min(RIM[0], .2 + site.wide * .06), Math.min(RIM[1], site.wide * .08)];
  const Q = inner(P, wide);
  const stone = tint(pick([GRANITE, [.55, .52, .47], [.68, .67, .63]], site.look), .95);
  const bottom = .06;
  const n = P.length;
  for (let i = 0; i < n; i++) { // area() of the outline is above 0: seen from above it runs from +x to +z
    const j = (i + 1) % n;
    const [a, b, c, d] = [P[i], P[j], Q[j], Q[i]];
    far.quad([b[0], -drop, b[1]], [a[0], -drop, a[1]], [a[0], tall, a[1]], [b[0], tall, b[1]], stone);
    far.quad([b[0], tall, b[1]], [a[0], tall, a[1]], [d[0], tall, d[1]], [c[0], tall, c[1]], tint(stone, 1.1));
    far.quad([d[0], bottom, d[1]], [c[0], bottom, c[1]], [c[0], tall, c[1]], [d[0], tall, d[1]], tint(stone, .8));
    if (i % 16 === 15) yield;
  }
  block(out, P.map(([u, v]) => f.world(u, v)), ground + tall);
  yield;
  const full = site.state > 0;
  const y = full ? tall - .12 : bottom;
  const index = earcut(Q.flat());
  far.mark(full ? 0 : 1);
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => Q[index[i + k]]);
    const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
    far.tri(...(up ? [a, b, c] : [a, c, b]).map(([u, v]) => [u, y, v]), full ? WATER : tint(stone, .72));
  }
  far.mark();
  yield;
  // nozzles in the middle and round it
  const reach = Math.min(...Q.map(p => Math.hypot(...p)));
  if (reach < .4) return;
  const ring = reach > 1 ? Math.min(12, Math.max(5, Math.round(reach * 2.2))) : 0;
  far.bar([0, bottom, 0], [0, y + .12, 0], .14, .1, 6, tint(stone, .6), 1);
  const plays = moves(site) && site.state === 2;
  const water = { jets: [{ at: [0, y + .1, 0], high: site.high, thick: .06 + .015 * site.high, ring: 0 }], bows: [] };
  for (let i = 0; i < ring; i++) {
    const t = i / ring * 2 * Math.PI;
    const [u, v] = [Math.cos(t) * reach * .78, Math.sin(t) * reach * .78];
    near.bar([u, bottom, v], [u, y + .05, v], .035, .03, 5, tint(stone, .5), 1);
    water.bows.push({ a: [u, y + .05, v], b: [u * .22, y, v * .22], high: Math.min(1.6, site.high * .35) });
  }
  if (plays) yield* give(site, out, { x: site.x, y: ground, z: site.z, yaw: site.yaw, water });
  else if (site.state === 2) splash(far, water);
}

/** Jets out of a paved place: nothing but the grates in winter, and one can walk over it */
export function* pavement(site, f, out) {
  const P = site.outline ? soften(site.outline, 10) : round(site);
  const stone = pick([[.56, .55, .53], [.5, .46, .42], [.6, .6, .58]], site.look);
  lay(out.far, f, P, .05, tint(stone, site.state ? .78 : 1), 120);
  yield;
  const reach = Math.min(...P.map(p => Math.hypot(...p)));
  const rings = reach > 3 ? [[0, 1], [.38, 5], [.75, 9]] : [[0, 1], [.65, 6]];
  f.zero(out.far);
  f.zero(out.near);
  const water = { jets: [], bows: [] };
  for (const [ring, [share, n]] of rings.entries()) {
    for (let i = 0; i < n; i++) {
      const [u, v] = [Math.cos(i / n * 2 * Math.PI) * reach * share, Math.sin(i / n * 2 * Math.PI) * reach * share];
      const y = f.ground(u, v) + .05;
      out.near.bar([u, y, v], [u, y + .012, v], .13, .13, 7, tint(stone, .45), 1);
      water.jets.push({ at: [u, y, v], high: site.high * (share ? .55 : .9), thick: .05, ring });
    }
    yield;
  }
  if (moves(site) && site.state === 2) yield* give(site, out, { x: site.x, y: 0, z: site.z, yaw: site.yaw, water });
  else if (site.state === 2) splash(out.far, water);
}
