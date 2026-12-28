// The ground of a playground: its outline as the map has it, filled with triangles that follow the ground, an edging round it and patches in a second colour.
//   ESTIMATED: colours, edging, patches. Sand or rubber: see scripts/bake-grounds-playgrounds.mjs.
import { hash, tint } from '../../nature/kit.js';
import { ears } from '../../nature/play-parks.js';
import { LIFT, arc, line } from '../drape.js';

const LOOSE = .035;               // metres the ground may come nearer in the middle of a triangle
const STEPS = [16, 11, 8, 6, 4.5, 3.4];
const MOST = 200;                 // triangles of a part
const PART = 800;                 // square metres of a part
const TOP = .02;                  // a patch above the surface
const PATCHES = 6;                // at most
const SAND = [.7, .62, .47];
const TIMBER = [.44, .34, .25];
const KERB = [.6, .59, .56];

const ringArea = P => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;

/** Sites a surface is split into */
export const partsOf = local => Math.max(1, Math.ceil(Math.abs(ringArea(local)) / PART));

const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Triangles [[u, v] x 3] no edge of which is longer than step. An edge is halved by its length alone, so neighbours stay joined */
export function split(triangles, step) {
  const long = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 > step * step;
  const out = [];
  const todo = [...triangles];
  while (todo.length) {
    const [a, b, c] = todo.pop();
    const cuts = [long(a, b), long(b, c), long(c, a)];
    const n = cuts.filter(Boolean).length;
    if (!n) {
      out.push([a, b, c]);
      continue;
    }
    const [p, q, r] = [middle(a, b), middle(b, c), middle(c, a)];
    if (n === 3) todo.push([a, p, r], [p, b, q], [r, q, c], [p, q, r]);
    else if (n === 2) {
      // turned so that the edge from the third corner to the first stays whole
      const [i, j, k, m, o] = !cuts[2] ? [a, b, c, p, q] : !cuts[0] ? [b, c, a, q, r] : [c, a, b, r, p];
      todo.push([m, j, o], [i, m, o], [i, o, k]);
    } else {
      const [i, j, k, m] = cuts[0] ? [a, b, c, p] : cuts[1] ? [b, c, a, q] : [c, a, b, r];
      todo.push([i, m, k], [m, j, k]);
    }
  }
  return out;
}

/** The coarsest triangles that stay with the ground, as fine as most allows */
export function mesh(local, ground, most) {
  const base = ears(local).map(t => t.map(i => local[i]));
  let last = null;
  for (const step of STEPS) {
    const T = split(base, step);
    if (last && T.length > most) return last;
    last = { T, step };
    const good = T.every(([a, b, c]) => {
      const [ya, yb, yc] = [a, b, c].map(p => ground(...p));
      const near = ([u, v], y) => Math.abs(ground(u, v) - y) < LOOSE;
      return near(middle(a, b), (ya + yb) / 2) && near(middle(b, c), (yb + yc) / 2) && near(middle(c, a), (ya + yc) / 2)
        && near([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3], (ya + yb + yc) / 3);
    });
    if (good) break;
  }
  return last;
}

/** Round patch under a piece, only where the ground is flat enough for one */
function patch(S, f, { u, v, r }, colour) {
  const rim = arc(u, v, r, 0, Math.PI * 2, 10);
  const y = f.ground(u, v);
  const flat = rim.every(([a, b], i) => Math.abs((f.ground(a, b) + f.ground(...rim[(i + 5) % 10])) / 2 - y) < TOP * .6);
  if (!flat) return;
  const at = ([a, b]) => [a, f.ground(a, b) + LIFT + TOP, b];
  rim.forEach((p, i) => S.tri([u, y + LIFT + TOP, v], at(rim[(i + 1) % 10]), at(p), colour));
}

/** site: { play, part, parts, patches: [{ u, v, r }], colours: { fl, f2 } } */
export function* buildSurface(site, f, out) {
  const { play, part, parts, patches, colours } = site;
  const { T, step } = mesh(play.local, f.ground, MOST * parts);
  yield;
  const S = out.far;
  const base = play.sand ? SAND : colours.fl;
  const d = 1.5;
  const up = (u, v) => {
    const [a, b] = [(f.ground(u + d, v) - f.ground(u - d, v)) / (2 * d), (f.ground(u, v + d) - f.ground(u, v - d)) / (2 * d)];
    const l = Math.hypot(a, 1, b);
    return [-a / l, 1 / l, -b / l];
  };
  f.zero(S).mark(1);
  for (let i = part; i < T.length; i += parts) {
    const [a, b, c] = T[i];
    const order = [a, c, b]; // seen from above
    S.tri(...order.map(([u, v]) => [u, f.ground(u, v) + LIFT, v]), tint(base, .97 + .05 * hash(play.seed, i, 3)), order.map(p => up(...p)));
  }
  yield;
  if (!part) for (const p of patches.slice(0, PATCHES)) patch(S, f, p, play.sand ? tint(SAND, .9) : colours.f2);
  S.mark();
  yield;
  const n = play.local.length;
  const round = play.local.reduce((s, p, i) => s + Math.hypot(p[0] - play.local[(i + 1) % n][0], p[1] - play.local[(i + 1) % n][1]), 0);
  const [from, to] = [Math.floor(n * part / parts), Math.floor(n * (part + 1) / parts)];
  const sides = play.local.concat([play.local[0]]).slice(from, to + 1);
  if (sides.length > 1) line(S, f, sides, .16, play.sand ? TIMBER : KERB, { step: Math.max(step, round / 40), lift: LIFT + .06 });
}
