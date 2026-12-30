// What is let in summer: rows of parasols with mats, the tent with tubes and life jackets.
// ESTIMATED: sizes, distance of the parasols (3.4 m along the shore, 4 m between rows), colours by section, how many tubes lie in a stack.
import { hash, tint } from '../../nature/kit.js';
import { coolBox, parasol } from '../../countryside/stream/parts.js';
import { BLUE, DARK, ORANGE, RED, STEEL, WHITE, YELLOW, oneOf, ring } from './colours.js';

const CANOPY = [[.15, .42, .7], [.86, .3, .2], [.95, .72, .16], [.18, .56, .44]];
const MAT = [[.72, .75, .78], [.35, .5, .66], [.78, .58, .4], [.55, .66, .5]];
const SHADE = [.52, .46, .37]; // sand under a canopy
const TUBE = [YELLOW, [.95, .45, .55], [.3, .68, .85], ORANGE];

/** One place under a parasol. taken: somebody has left things on the mat */
export function shade(h, { seed, section, open, taken }) {
  const { far, near } = h;
  parasol(far, 0, 0, 0, CANOPY[section % CANOPY.length], { open, high: 2, wide: 1.15 });
  if (!open) return;
  // The rows cast no shadow of their own (SHADED in shades.js): the shade of the high sun lies under every canopy, a SIMPLIFICATION that does not turn with the day
  const edge = i => [1.15 * Math.cos(i * Math.PI / 3), .03, -1.15 * Math.sin(i * Math.PI / 3)];
  for (let i = 1; i < 5; i++) far.tri(edge(0), edge(i), edge(i + 1), SHADE);
  const mat = tint(oneOf(MAT, seed, 1), .66);
  near.quad([-.75, .04, .85], [1.15, .04, .85], [1.15, .04, -.65], [-.75, .04, -.65], mat);
  if (!taken) return;
  if (hash(seed, 3) < .5) coolBox(near, -.45, -.3, .03, [.2, .42, .6], hash(seed, 4));
  else near.rock(.8, .06, -.3, .22, .16, .16, oneOf([BLUE, RED, DARK], seed, 5), { sunk: .2, sides: 5, rows: 2 });
  if (hash(seed, 6) < .4) ring(near, .9, .12, .75, .34, .11, oneOf(TUBE, seed, 7), WHITE, { sides: 7 });
}

/** The tent of the people who let them */
export function stall(h, { seed }) {
  const { far, near } = h;
  const col = oneOf([BLUE, RED, [.16, .5, .42]], seed, 1);
  for (const x of [-1.45, 1.45]) for (const z of [-1.4, 1.4]) far.bar([x, -.2, z], [x, 2.15, z], .03, .03, 4, STEEL);
  const eave = [[-1.6, 2.1, 1.55], [1.6, 2.1, 1.55], [1.6, 2.1, -1.55], [-1.6, 2.1, -1.55]];
  eave.forEach((p, i) => {
    const q = eave[(i + 1) % 4];
    far.tri(p, q, [0, 2.95, 0], i % 2 ? tint(col, .85) : col).tri(q, p, [0, 2.9, 0], tint(col, .5));
    far.quad([p[0], 1.88, p[2]], [q[0], 1.88, q[2]], q, p, WHITE).quad([q[0], 1.88, q[2]], [p[0], 1.88, p[2]], p, q, WHITE);
  });
  far.box(0, 0, .9, 2.2, .75, .6, [.82, .82, .8]);
  // tubes in two stacks beside it, jackets on a rail
  [[2.4, 5], [3.3, 4]].forEach(([x, n], k) => {
    for (let i = 0; i < n; i++) ring(k ? near : far, x, .14 + i * .23, .3 - k * .5, .4, .12, TUBE[(i + k + seed) % 4], WHITE, { sides: 7 });
  });
  far.bar([-2.9, 1.35, .2], [-1.7, 1.35, .2], .02, .02, 3, STEEL);
  for (const x of [-2.9, -1.7]) far.bar([x, 0, .2], [x, 1.35, .2], .02, .02, 3, STEEL);
  for (let i = 0; i < 5; i++) near.box(-2.8 + i * .25, .72, .2, .16, .58, .22, i % 2 ? ORANGE : YELLOW, { bottom: true, taper: .8 });
  h.text('파라솔 튜브 대여', 0, 1.6, 1.3, 1.91, .16, tint(col, .7));
  h.solid(0, .4, 1.5, 2.2);
  h.solid(2.8, .1, .9, 1.2);
}
