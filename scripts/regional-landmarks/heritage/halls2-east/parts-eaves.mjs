// Under the eaves of the halls: the strip that shuts the gap over the wall, rows of bracket sets on chosen sides, struts between columns.
import { bracketSet, setSize } from '../halls-chungcheong/parts-brackets.mjs';

const { PI, atan2 } = Math;
const SIDES = { s: 0, e: PI / 2, n: PI, w: -PI / 2 }, reachOf = (h, s) => ('sn'.includes(s) ? [h.X, h.Z] : [h.Z, h.X]);

/** Strip between the wall over the plate and the soffit, which lies higher the further the brackets reach. h is what timberHall() returns. */
export function shutEaves(k, h, hex, sides = 'snew') {
  for (const s of sides) { const [half, d] = reachOf(h, s), y = h.plate + .3, t = h.plate + .24 + .28 * h.reach; k.at(0, 0, SIDES[s]).poly([[-half, y, d - .03], [half, y, d - .03], [half, t, d - .03], [-half, t, d - .03]], hex); }
}
/**
 * Bracket sets at given places, for halls that carry them on the gables too: spots = { s: [x, ...], e: [...] } in the frame of each side.
 * corners adds the diagonal sets. The purlin over the outermost arms is drawn along every listed side.
 */
export function setRows(k, h, p, set, spots, { corners = true, fine = 'sew', purlin = p.beam } = {}) {
  const { reach } = setSize(set);
  for (const [s, at] of Object.entries(spots)) {
    const [half, d] = reachOf(h, s), f = k.at(0, 0, SIDES[s]), L = half + reach + .3;
    for (const x of at) bracketSet(f.at(x, d, 0, h.y1), p, { ...set, fine: fine.includes(s) });
    f.poly([[-half, h.y1 - .05, d - .02], [half, h.y1 - .05, d - .02], [half, h.plate + .36, d - .02], [-half, h.plate + .36, d - .02]], p.infill);
    f.beam([-L, h.plate + .02, d + reach], [L, h.plate + .02, d + reach], .2, .2, purlin, { ends: 'both', top: false });
  }
  if (corners) for (const x of [-1, 1]) for (const z of [-1, 1]) bracketSet(k.at(x * h.X, z * h.Z, atan2(x, z), h.y1), p, { ...set, turn: 1.35, fine: z > 0 });
}
/** Middles between the columns of a row of bays, for one set or strut in each. */
export const middles = bays => { let x = -bays.reduce((a, v) => a + v, 0) / 2; return bays.map(b => { x += b; return x - b / 2; }); };
/** Columns of a row of bays. */
export const lines = bays => bays.reduce((a, v) => [...a, a.at(-1) + v], [-bays.reduce((a, v) => a + v, 0) / 2]);
/** Strut on the lintel between two columns: a trapezoid wider at the top. petals: colours of a lotus carved into it, none for the plain one of a rear wall. */
export function strut(k, y, h, { hex, petals = null, block = '#b5885a', w = .62 } = {}) {
  k.poly([[-w * .55, y, .06], [w * .55, y, .06], [w, y + h * .82, .06], [-w, y + h * .82, .06]], k.v(hex, .06));
  for (const s of [-1, 1]) { const q = [[s * w * .55, y, 0], [s * w, y + h * .82, 0], [s * w, y + h * .82, .06], [s * w * .55, y, .06]]; k.poly(s > 0 ? q : q.reverse(), k.v(hex, .06).map(v => v * .6)); }
  if (petals) for (const [i, a] of [[0, -.95], [1, .95], [2, -.5], [3, .5], [4, 0]]) {
    const P = (r, t) => [r * Math.sin(a + t) * w * .92, y + h * .08 + r * Math.cos(a + t) * h * .74, .068 + i * .005];
    k.poly([P(0, 0), P(.55, .3), P(.85, .2), P(1, 0), P(.85, -.2), P(.55, -.3)], k.v(petals[i % petals.length], .07));
  }
  k.box(-.2, .2, y + h * .82, y + h, -.02, .13, block, { skip: 'n', low: .6 });
}
