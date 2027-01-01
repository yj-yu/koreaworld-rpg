// Pieces that several rides are made of: strips between two places, rings of them, bulbs that glow while the park is open, the deck and the fence round a ride.
import { tint } from '../../../nature/kit.js';
import { strip } from '../../barriers/lay.js';
import { handrail, lathe } from '../../masts/round.js';
import { BULBS, CONCRETE, WHITE, pick } from '../paint.js';

const TURN = 2 * Math.PI;

/** Points of a circle that stands upright, facing +z: [x, y, z] */
export const upright = (r, y, z, n, from = 0) => Array.from({ length: n }, (_, i) => {
  const t = from + i / n * TURN;
  return [r * Math.cos(t), y + r * Math.sin(t), z];
});
/** and of one that lies flat */
export const flat = (r, y, n, from = 0) => Array.from({ length: n }, (_, i) => {
  const t = from + i / n * TURN;
  return [r * Math.cos(t), y, r * Math.sin(t)];
});

/** Strips round a ring of points, `across` says which way they are wide */
export function hoop(S, P, half, across, colour) {
  P.forEach((p, i) => strip(S, p, P[(i + 1) % P.length], half, across, colour));
}

/** Small lamps at the given places, lit while the ride is open */
export function bulbs(S, P, size, look, state) {
  S.mark(0, state === 'lit' ? 1 : .25);
  P.forEach(([x, y, z], i) => S.box(x, y - size / 2, z, size, size, size, pick(BULBS, look + i), { bottom: true }));
  S.mark();
}

/** A round deck of steel plate on its footing */
export function deck(S, r, drop, high, colour, sides = 16) {
  lathe(S, [[r, -drop], [r, high], [0, high]], sides, i => (i ? colour : tint(colour, .8)));
}

/** The fence round a ride, open towards +z where one queues */
export function fence(S, r, y = 0, sides = 16) {
  const P = flat(r, y, sides, Math.PI / 2 + TURN / sides);
  handrail(S, P.slice(0, sides - 1), WHITE, { high: 1.05 });
}

/** A conical roof with a valance, colours in turn */
export function tent(S, r, low, high, colours, sides, drip = .5) {
  lathe(S, [[r, low - drip], [r, low], [.3, high]], sides, (i, j) => (i ? colours[j % 2] : tint(colours[(j + 1) % 2], .95)));
  lathe(S, [[.3, high - .05], [r - .05, low - .05]], sides, tint(colours[1], .55)); // its underside
}

/** A slab of concrete for a ride that is not round */
export const slab = (S, w, d, drop, high = .12, colour = CONCRETE) => S.box(0, -drop, 0, w, drop + high, d, colour, { top: tint(colour, 1.06) });
