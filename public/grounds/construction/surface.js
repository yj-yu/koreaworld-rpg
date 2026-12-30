// What lies on the ground of a site: the pit, the raft of a foundation and the heads of driven piles. The ground of the game is not dug: a pit is the dark damp floor
// between the heads of its shoring, so that it reads as deep from the street, and nobody can walk into it.
// The usual shoring is steel piles every 1.8 m with timber between them. Rule: a rail at 90 cm at least, with one half way, round every edge that one can fall
// from (Rules on Occupational Safety and Health Standards, articles 13 and 43). ESTIMATED: everything else.
import { hash, tint } from '../../nature/kit.js';
import { LIFT, rectangle } from '../drape.js';
import { RAIL } from './rules.js';
import { CONCRETE, DAMP, FRESH, PLY, RUST, STEEL, YELLOW, block, handrail, seat, stand } from './parts.js';

const SHORING = 1.8;
const HEADS = 11;  // of the shoring drawn on one side at most
const STRUTS = 7;  // metres between the steel beams across a pit
const FLOOR = [.13, .105, .085]; // of a pit that lies in its own shade
const PILE = .25;  // radius of a pile
const SPACING = 3; // metres between two piles of a group
const MOST = 38;   // heads that are drawn

const corners = (long, wide) => [[-long / 2, -wide / 2], [long / 2, -wide / 2], [long / 2, wide / 2], [-long / 2, wide / 2]];

/** Sides of a rectangle: [from, to, metres, unit vector] */
const sides = (long, wide) => corners(long, wide).map((a, i, all) => {
  const b = all[(i + 1) % 4];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { a, l, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l };
});

export function* pit(site, f, env, out) {
  const { long, wide } = site;
  const at = seat(site, f, env, long, wide, 6);
  if (!at) return;
  const { far, near } = out;
  rectangle(far, f, { long, wide }, FLOOR, Math.max(long, wide) / 4);
  yield;
  stand(out, site, at.y);
  // a waling on the heads of the piles all round, and beams across
  for (const { a, l, ux, uz } of sides(long, wide)) {
    const mid = [a[0] + ux * l / 2, a[1] + uz * l / 2];
    far.box(mid[0], -at.drop, mid[1], ux ? l + .4 : .35, at.drop + .5, ux ? .35 : l + .4, tint(PLY, .72), { top: RUST });
    const n = Math.max(1, Math.min(HEADS, Math.round(l / SHORING)));
    for (let i = 0; i <= n; i++) near.box(a[0] + ux * l * i / n, 0, a[1] + uz * l * i / n, .3, .8, .3, RUST);
    const e = [a[0] + uz * .5, a[1] - ux * .5];
    handrail(near, [e[0], .3, e[1]], [e[0] + ux * l, .3, e[1] + uz * l], RAIL, YELLOW);
    for (let t = 0; t <= l; t += Math.max(3, l / 9)) near.bar([e[0] + ux * t, 0, e[1] + uz * t], [e[0] + ux * t, .3 + RAIL.top, e[1] + uz * t], .03, .03, 3, YELLOW);
    block(out, f, mid[0], mid[1], ux ? l : .4, ux ? .4 : l, at.y + 1.3);
    yield;
  }
  const n = Math.max(1, Math.round(long / STRUTS));
  for (let i = 1; i < n; i++) far.box((i / n - .5) * long, .1, 0, .4, .36, wide, RUST);
  far.box(0, .12, 0, long, .3, .4, RUST);
}

/** A slab of concrete in its formwork with the starter bars of the walls */
export function* raft(site, f, env, out) {
  const { long, wide, look } = site;
  const at = seat(site, f, env, long, wide, 6);
  if (!at) return;
  const { far, near } = out;
  stand(out, site, at.y);
  far.box(0, -at.drop, 0, long, at.drop + .7, wide, PLY, { top: look % 2 ? FRESH : CONCRETE });
  // a part is still a mat of bars
  const mat = long * .3;
  far.box(long / 2 - mat / 2, .7, 0, mat, .06, wide - .4, tint(RUST, .8));
  for (let u = -long / 2 + 3; u < long / 2 - mat; u += 6.5) {
    far.box(u, .7, 0, .3, .9, wide - 1.6, tint(RUST, 1.05), { taper: .98 });
    yield;
  }
  for (let i = 0; i < 14; i++) near.box(long / 2 - mat + mat * (i + .5) / 14, .76, 0, .05, .05, wide - .5, RUST);
  for (let i = 0; i < 9; i++) near.box(long / 2 - mat / 2, .8, (i / 8 - .5) * (wide - .8), mat, .05, .05, RUST);
  for (let i = 0; i < 16; i++) for (const e of [-1, 1]) near.box((i / 15 - .5) * long, -.1, e * (wide / 2 + .06), .1, .8, .1, STEEL);
  block(out, f, 0, 0, long, wide, at.y + .7);
}

/** Heads of the piles of a building where they came to a stop, each at its own height */
export function* heads(site, f, env, out) {
  const { long, wide } = site;
  if (env.cover(site.x, site.z) === 3) return;
  const { far, near } = out;
  rectangle(far, f, { long: long + 2, wide: wide + 2, lift: LIFT }, tint(DAMP, 1.15), Math.max(8, long / 4));
  yield;
  const [n, m] = [long, wide].map(l => Math.max(2, Math.round(l / SPACING)));
  const skip = Math.max(1, Math.ceil(n * m / MOST));
  let count = 0;
  for (let i = 0; i < n * m; i += skip) {
    const [u, v] = [((i % n + .5) / n - .5) * long, ((Math.floor(i / n) + .5) / m - .5) * wide];
    const high = .5 + 1.1 * hash(i, Math.round(site.x), 84);
    f.put(far, u, v).bar([0, -.1, 0], [0, high, 0], PILE, PILE, 5, CONCRETE);
    f.put(near, u, v).bar([0, high - .02, 0], [0, high + .01, 0], PILE, PILE, 5, tint(CONCRETE, .62), 1);
    f.solid(out, u, v, PILE, high);
    if (++count % 12 === 0) yield;
  }
}
