// The ground of the pitches: rectangles, sectors of a ball park and the lanes of a track, all laid over the ground of the game.
//   Layers, from below: surface, court between its lines, paint. A pitch that lies on a larger one is raised a little, so that the two do not flicker.
import { hash, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { LIFT, line, rectangle, spacing as spacingOf } from '../drape.js';
import { groundOf } from './colours.js';

/** The spacing of points for a piece of any shape: that of the square round its site { u, v (middle in the frame of the pitch), r } */
export const spacing = (f, { u, v, r }) => spacingOf(f.ground, { u, v, long: 1.5 * r, wide: 1.5 * r });

const LEVEL = .05;
export const liftOf = (pitch, layer = 0) => LIFT + (pitch.raised ? LEVEL : 0) + layer;
export const COURT = .03;
export const PAINT = .06;

/** Slightly uneven colour, as trodden ground and turf have */
const worn = (colour, seed, by) => (i, j) => tint(colour, 1 - by / 2 + by * hash(i + seed, j, 71));
const WEAR = { dirt: .04, sand: .03, grass: .03, turf: .015, hard: .015, urethane: .01 }; // little: on level ground a piece is 16 m wide

export function tile(S, f, pitch, t, env) {
  rectangle(S, f, { ...t, lift: liftOf(pitch) }, worn(groundOf(pitch.surface, pitch.variant, env), Math.round(pitch.x), WEAR[pitch.surface]));
}

/** Rows of places [u, v] as a skin over the ground */
export function skin(S, f, rows, lift, colour) {
  f.zero(S).mark(1);
  sheet(S, rows.map(row => row.map(([u, v]) => [u, f.ground(u, v) + lift, v])), colour);
  S.mark();
}

const cuts = (length, step) => Math.max(1, Math.ceil(length / step - 1e-6));

/** Between two distances from a middle and two angles. at(angle, share): distance, for edges that are no circles */
export function sector(S, f, { u, v, from, to, a, b, lift }, colour, step) {
  const far = typeof to === 'function' ? to : () => to;
  const most = Math.max(far(a), far(b), far((a + b) / 2));
  const [n, m] = [Math.max(cuts((b - a) * most, step), Math.ceil((b - a) / .2)), cuts(most - from, step)];
  skin(S, f, Array.from({ length: n + 1 }, (_, i) => {
    const t = a + (b - a) * i / n;
    return Array.from({ length: m + 1 }, (_, j) => {
      const d = from + (far(t) - from) * j / m;
      return [u + d * Math.cos(t), v + d * Math.sin(t)];
    });
  }), lift, colour);
}

/** Marks of marks/*.js, moved to the middle u, v and turned a quarter if the court lies across. widest: the coarsest step of a line */
export function paint(S, f, marks, { u = 0, v = 0, turned = false, width, colour, lift, step = 5 }) {
  const move = turned ? ([a, b]) => [u - b, v + a] : ([a, b]) => [u + a, v + b];
  for (const { points, closed } of marks) line(S, f, points.map(move), width, colour, { closed, lift, step });
}
