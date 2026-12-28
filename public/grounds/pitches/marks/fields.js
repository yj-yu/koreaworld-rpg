// Lines of the pitches with goals: [{ points, closed }] round the middle, the goals at both ends of u. Rules: IFAB law 1, FIFA futsal law 1, IHF rule 1, FIH rule 1.
import { arc } from '../../drape.js';
import { goalOf } from '../sizes.js';

const { PI } = Math;
export const box = (long, wide, u = 0, v = 0) => ({ closed: true, points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [u + a * long / 2, v + b * wide / 2]) });
export const ring = (u, v, r, sides = 24) => ({ closed: true, points: arc(u, v, r, 0, 2 * PI, sides) });
export const open = (...points) => ({ points });
/** The same at the other end */
const both = marks => marks.flatMap(m => [m, { ...m, points: m.points.map(([u, v]) => [-u, -v]) }]);
const spot = (u, v) => open([u - .11, v], [u + .11, v]);

/** Three sides of an area before the goal line at u = end */
const area = (end, deep, wide) => open([end, -wide / 2], [end - deep, -wide / 2], [end - deep, wide / 2], [end, wide / 2]);

function soccer(long, wide) {
  const k = Math.min(1, long / 100, wide / 64); // smaller pitches keep the picture at a smaller size: ESTIMATED
  const end = long / 2;
  const reach = Math.acos(5.5 / 9.15); // the arc shows only outside the penalty area
  return [
    box(long, wide), open([0, -wide / 2], [0, wide / 2]), ring(0, 0, 9.15 * k), spot(0, 0),
    ...both([
      area(end, 16.5 * k, 40.32 * k), area(end, 5.5 * k, 18.32 * k), spot(end - 11 * k, 0),
      open(...arc(end - 11 * k, 0, 9.15 * k, PI - reach, PI + reach)),
      open(...arc(end, wide / 2, 1, PI, PI * 1.5, 12)), open(...arc(end, -wide / 2, 1, PI / 2, PI, 12)),
    ]),
  ];
}

/** A yard has its lines in lime: the edge, half way, circle and penalty areas */
function yard(long, wide) {
  const k = Math.min(1, long / 100, wide / 64);
  return [box(long, wide), open([0, -wide / 2], [0, wide / 2]), ring(0, 0, 9.15 * k, 18), ...both([area(long / 2, 16.5 * k, 40.32 * k)])];
}

/** The line at the same distance r from a goal: quarter circles round the posts and a straight piece between them */
const round = (end, half, r) => open([end, -half - r], ...arc(end, -half, r, -PI / 2, -PI, 24).slice(1), ...arc(end, half, r, PI, PI / 2, 24));

function futsal(long, wide) {
  const k = Math.min(1, wide / 20);
  return [box(long, wide), open([0, -wide / 2], [0, wide / 2]), ring(0, 0, 3 * k, 18), ...both([round(long / 2, 1.58, 6 * k), spot(long / 2 - 6 * k, 0), spot(long / 2 - 10 * k, 0)])];
}

function handball(long, wide) {
  const k = Math.min(1, wide / 20);
  return [box(long, wide), open([0, -wide / 2], [0, wide / 2]), ...both([round(long / 2, 1.5, 6 * k), open([long / 2 - 7 * k, -.5], [long / 2 - 7 * k, .5])])];
}

function hockey(long, wide) {
  const k = Math.min(1, long / 91.4);
  const half = goalOf('hockey', long)[0] / 2;
  return [box(long, wide), open([0, -wide / 2], [0, wide / 2]), ...both([open([long / 2 - 22.9 * k, -wide / 2], [long / 2 - 22.9 * k, wide / 2]), round(long / 2, half, 14.63 * k), spot(long / 2 - 6.4 * k, 0)])];
}

export const FIELD_MARKS = { soccer, yard, futsal, handball, hockey };
/** Width of the lines: at most 12 cm (IFAB), 8 cm (futsal), 5 cm (IHF), 7.5 cm (FIH) */
export const FIELD_LINE = { soccer: .12, yard: .1, futsal: .08, handball: .05, hockey: .075 };
