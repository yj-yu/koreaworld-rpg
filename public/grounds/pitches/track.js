// A running track: two straights, two half circles, lanes of 1.22 m; and the straight strips for sprints. Lap, radius and straights come from the bake.
import { WHITE, TRACK, groundOf } from './colours.js';
import { open } from './marks/fields.js';
import { arc, rectangle } from '../drape.js';
import { LANE } from './sizes.js';
import { PAINT, liftOf, paint, sector, spacing } from './surface.js';
import { SURFACES } from './format.js';

const { PI } = Math;
const LINE = .05; // World Athletics, technical rule 14
export const colourOf = (p, env) => (p.surface === 'urethane' ? TRACK : groundOf(p.surface, p.variant, env));
export const bandOf = p => p.lanes * LANE;

/** The bend at the end way of u */
export function buildBend(f, out, p, site, env) {
  const { way } = site;
  const mid = way > 0 ? 0 : PI;
  const step = spacing(f, site);
  sector(out.far, f, { u: way * p.straight / 2, v: 0, from: p.radius, to: p.radius + bandOf(p), a: mid - PI / 2, b: mid + PI / 2, lift: liftOf(p) }, colourOf(p, env), step);
  const lines = Array.from({ length: p.lanes + 1 }, (_, i) => open(...arc(way * p.straight / 2, 0, p.radius + i * LANE, mid - PI / 2, mid + PI / 2, 40)));
  paint(out.near, f, lines, { width: LINE, colour: WHITE, lift: liftOf(p, PAINT), step: 8 });
}

/** The straight at the side way of v. The finish lies at the end of the one at +v, before the bend */
export function buildStraight(f, out, p, site, env) {
  const { way } = site;
  const band = bandOf(p);
  const v = way * (p.radius + band / 2);
  rectangle(out.far, f, { u: 0, v, long: p.straight, wide: band, lift: liftOf(p) }, colourOf(p, env));
  const lines = Array.from({ length: p.lanes + 1 }, (_, i) => open([-p.straight / 2, way * (p.radius + i * LANE)], [p.straight / 2, way * (p.radius + i * LANE)]));
  if (way > 0) lines.push(open([p.straight / 2 - .1, p.radius], [p.straight / 2 - .1, p.radius + band]));
  paint(out.near, f, lines, { width: LINE, colour: WHITE, lift: liftOf(p, PAINT), step: 5 });
}

/** The field inside: its middle is laid as tiles, this is a quarter of the round ends */
export function buildEnd(f, out, p, site, env) {
  const { a, b } = site;
  sector(out.far, f, { u: site.way * p.straight / 2, v: 0, from: 0, to: p.radius, a, b, lift: liftOf(p) }, groundOf(SURFACES[p.infield], p.variant, env), Math.max(4, spacing(f, site)));
}

/** Lanes side by side, for the 100 m */
export function buildSprint(f, out, p, site, env) {
  rectangle(out.far, f, { u: 0, v: 0, long: p.long, wide: p.wide, lift: liftOf(p) }, colourOf(p, env));
  const lines = Array.from({ length: p.lanes + 1 }, (_, i) => (i - p.lanes / 2) * LANE).map(v => open([-p.long / 2, v], [p.long / 2, v]));
  paint(out.near, f, lines, { width: LINE, colour: WHITE, lift: liftOf(p, PAINT) });
}
