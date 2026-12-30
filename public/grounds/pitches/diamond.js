// A ball park: a quarter of a circle with its corner behind home plate, at +v; the centre of the outfield is towards -v.
//   Base paths of 27.43 m, mound 18.44 m from home and 25.4 cm high, infield within 28.96 m of its plate, bags of 38 cm (Official Baseball Rules 2.01 to 2.04).
//   ESTIMATED: how far home lies inside the corner, the height of the backstop, dirt over the whole infield, as most parks along the rivers have it.
import { groundOf, CLAY, WHITE } from './colours.js';
import { buildFence } from './gear/fence.js';
import { box, open } from './marks/fields.js';
import { FAN, HOME, baseOf, moundOf } from './sizes.js';
import { COURT, PAINT, liftOf, paint, sector, spacing } from './surface.js';

const { PI, SQRT1_2 } = Math;
const [FROM, TO] = [-3 * PI / 4, -PI / 4];
const AXIS = -PI / 2;

export const cornerOf = p => [0, FAN.middle * p.radius];
export const homeOf = p => [0, (FAN.middle - HOME) * p.radius];

/** Pieces of the outfield: { from, to, a, b } round the corner */
export function outfield(p) {
  const wide = p.radius > 75 ? 4 : 3;
  const deep = p.radius > 75 ? 3 : 2;
  const out = [];
  for (let j = 0; j < deep; j++) {
    const n = j ? wide : 2;
    for (let i = 0; i < n; i++) out.push({ from: p.radius * j / deep, to: p.radius * (j + 1) / deep, a: FROM + (TO - FROM) * i / n, b: FROM + (TO - FROM) * (i + 1) / n });
  }
  return out;
}

export function buildOutfield(f, out, p, t, env) {
  const [u, v] = cornerOf(p);
  sector(out.far, f, { ...t, u, v, lift: liftOf(p) }, groundOf(p.surface, p.variant, env), spacing(f, t));
}

/** Edge of the dirt, seen from home at an angle from the axis: a circle round the plate of the pitcher */
const edge = base => t => {
  const [m, r] = [moundOf(base), 28.96 * base / 27.43];
  const a = t - AXIS;
  return m * Math.cos(a) + Math.sqrt(r * r - (m * Math.sin(a)) ** 2);
};

export function buildInfield(f, out, p, site) {
  const base = baseOf(p.radius);
  const [, home] = homeOf(p);
  const { far, near } = out;
  const step = Math.max(5, spacing(f, site));
  if (p.surface !== 'dirt') sector(far, f, { u: 0, v: home, from: 0, to: edge(base), a: FROM - .1, b: TO + .1, lift: liftOf(p, COURT) }, CLAY, step);
  const lift = liftOf(p, PAINT);
  const boxes = [-1, 1].map(e => box(1.22, 1.83, e * .98, home - .22)); // for the batters
  paint(near, f, boxes, { width: .1, colour: WHITE, lift });
  const bag = (u, v, size, turn) => f.put(far, u, v, turn, lift).box(0, -.05, 0, size, .1, size, WHITE);
  const q = base * SQRT1_2;
  bag(q, home - q, .38, PI / 4);
  bag(-q, home - q, .38, PI / 4);
  bag(0, home - 2 * q, .38, PI / 4);
  f.put(near, 0, home, 0, lift);
  near.slab([[-.215, -.215], [.215, -.215], [.215, 0], [0, .215], [-.215, 0]], -.05, .02, WHITE);
  const [r, high] = [2.74, .254];
  f.put(far, 0, home - moundOf(base), 0, lift);
  const at = i => [r * Math.cos(i * PI / 5), -.1, r * Math.sin(i * PI / 5)];
  const top = i => at(i).map((c, k) => (k === 1 ? high : c * .3));
  for (let i = 0; i < 10; i++) {
    far.quad(at(i + 1), at(i), top(i), top(i + 1), CLAY);
    far.tri([0, high, 0], top(i + 1), top(i), CLAY);
  }
  far.box(0, high, 0, .61, .03, .15, WHITE);
}

/** The foul lines, from the boxes to the end of the outfield */
export function buildFoul(f, out, p) {
  const [, home] = homeOf(p);
  const h = HOME * p.radius;
  const long = Math.sqrt(p.radius ** 2 - h * h / 2) - h * SQRT1_2 - .5;
  const foul = [-1, 1].map(e => open([e * .9, home - .9], [e * long * SQRT1_2, home - long * SQRT1_2]));
  paint(out.near, f, foul, { width: .1, colour: WHITE, lift: liftOf(p, PAINT) });
}

/** Three sides of wire round the corner: [[a, b] ...] */
export function backstop(p) {
  const [, corner] = cornerOf(p);
  const along = (e, d) => [e * (d * SQRT1_2 - .2), corner - d * SQRT1_2 - .4];
  const [short, long] = [.045, .17].map(k => k * p.radius);
  return [[along(-1, long), along(-1, short)], [along(-1, short), along(1, short)], [along(1, short), along(1, long)]];
}

export function buildBackstop(f, out, p) {
  for (const [a, b] of backstop(p)) buildFence(f, out, { a, b, high: p.radius > 75 ? 6 : 4 });
}
