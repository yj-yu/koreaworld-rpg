// The yard of a school. Where the map has a pitch it is that one. Where it has none the game guesses a yard beside a long classroom block (public/props/school-yards.js), with
// its platform and poles: the same rule is followed here, so that the ground of the guess stays free. What it does not know is how rough the ground is (the game takes no
// yard with more than 2.5 m of fall): there the place stays open.
import { inside } from '../shapes.mjs';
import { BUILT, OUT, ROAD, SPORT } from './raster.mjs';

const BLOCK = { long: 35, slim: 2.2, wide: [8, 22], high: [9, 22] }; // which buildings it takes for classrooms
const GAPS = [6, 10, 14, 18];
const DEEP = [40, 34, 28];
const LEAST = 350; // square metres of a mapped pitch that stands for the yard: a basketball court does not

/** The largest pitch of the map on the campus: { x, z, yaw, long, wide } */
export function mappedYard({ pitches }, ring) {
  let best = null;
  for (const p of pitches) {
    const size = p.long * p.wide;
    if (size > LEAST && inside(p.x, p.z, ring) && (!best || size > best.long * best.wide)) best = p;
  }
  return best && { x: best.x, z: best.z, yaw: best.yaw, long: best.long, wide: best.wide };
}

function blockOf({ P, type, high }) {
  if (type !== 4 || P.length < 4 || high < BLOCK.high[0] || high > BLOCK.high[1]) return null;
  let [long, ux, uz] = [0, 1, 0];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l > long) [long, ux, uz] = [l, (q[0] - p[0]) / l, (q[1] - p[1]) / l];
  });
  const [as, ws] = [P.map(p => p[0] * ux + p[1] * uz), P.map(p => p[1] * ux - p[0] * uz)];
  const [a0, a1, w0, w1] = [Math.min(...as), Math.max(...as), Math.min(...ws), Math.max(...ws)];
  const [l, w] = [a1 - a0, w1 - w0];
  if (l < BLOCK.long || l < BLOCK.slim * w || w < BLOCK.wide[0] || w > BLOCK.wide[1]) return null;
  return { ux, uz, a: (a0 + a1) / 2, w: (w0 + w1) / 2, long: l, deep: w };
}

/** Where the game will guess a yard: { x, z, yaw, long, wide } or null. open(x, z): neither building, road nor pitch there, also outside the campus */
export function guessedYards({ buildings, raster }, open) {
  const out = [];
  for (const b of buildings) {
    const f = blockOf(b);
    if (!f) continue;
    const long = Math.min(80, Math.max(50, f.long));
    const place = (a, w) => [a * f.ux - w * f.uz, a * f.uz + w * f.ux];
    let found = null;
    for (const side of f.ux >= 0 ? [1, -1] : [-1, 1]) {
      for (const gap of GAPS) {
        for (const wide of DEEP) {
          if (found) break;
          const w = f.w + side * (f.deep / 2 + gap + wide / 2);
          let good = true;
          for (let p = -long / 2 - 1.5; good && p <= long / 2 + 1.5; p += 4) {
            for (let q = -wide / 2 - 1.5; good && q <= wide / 2 + 1.5; q += 4) {
              const at = place(f.a + p, w + q);
              const c = raster.at(...at);
              good = c === OUT ? open(...at) : ![BUILT, ROAD, SPORT].includes(c) || (c === BUILT && open(...at));
            }
          }
          const [x, z] = place(f.a, w);
          if (good && !out.some(y => Math.hypot(y.x - x, y.z - z) < (y.long + long) / 2)) found = { x, z, yaw: Math.atan2(-f.uz, f.ux), long, wide };
        }
      }
    }
    if (found) {
      out.push(found);
      raster.polygon(corners(found), .8, SPORT);
    }
  }
  return out;
}

export const corners = ({ x, z, yaw, long, wide }) => {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + c * a * long / 2 + s * b * wide / 2, z - s * a * long / 2 + c * b * wide / 2]);
};
