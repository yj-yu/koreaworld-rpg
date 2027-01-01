// Who works in a drying yard, when and where, pure rules without three.js. A team is two people at a rack, one who hangs or takes down and one who hands over, with their cart or
// crates, and in the wide lanes between fish racks somebody who pushes a cart to and fro.
//   Fish: hung in Hoenggye from six to eleven in the morning (Korea Tourism Organization), from Christmas to the end of January, taken down in April. Saury all winter.
//   Radish leaves: in from late October, down and packed from January. Persimmons: hung from the middle of October, taken down from the middle of December.
// ESTIMATED: size of the teams, breaks, how many come on a quiet day.
import { PITCH, RACK } from './drying-racks.js';
import { BARE, GREENS, PERSIMMON, rowsUnder } from './drying-sheds.js';
import { hash } from './kit.js';

/** Kinds of a figure */
export const [REACHER, HOLDER, PUSHER, CART, CRATES] = [0, 1, 2, 3, 4];
export const SEEN = 260;
export const FIGURES = 20;
const CELL = 240;

const { abs, cos, floor, hypot, sin } = Math;

// from day, to day, share of the teams at work. Days past 365 belong to the next year
const YEAR = {
  0: [[356, 397, 1], [398, 440, .15], [441, 470, .8]],
  1: [[318, 412, .8]],
  [GREENS]: [[298, 316, 1], [317, 369, .2], [370, 405, .8]],
  [PERSIMMON]: [[288, 322, 1], [323, 344, .3], [345, 391, .8]],
};
/** Share of the teams at work on a day of the year, 0 to 365 */
export function busy(load, day) {
  const d = day < 200 ? day + 366 : day;
  return YEAR[load].find(([from, to]) => d >= from && d <= to)?.[2] || 0;
}
/** Whether a team works at this hour. early: 0 to 1, who starts first */
export function atWork(load, hour, early) {
  const [from, noon, back, to] = load === 0 ? [6, 11, 13, 15.5] : load === 1 ? [6.5, 12, 13, 16.5] : [8, 12, 13, 17];
  return (hour >= from + early && hour < noon) || (hour >= back && hour < to - early);
}

/** Way along and across a rack: u from its middle, v to its side */
const spot = (p, u, v) => [p.x + cos(p.yaw) * u + sin(p.yaw) * v, p.z - sin(p.yaw) * u + cos(p.yaw) * v];

/** Side with a lane for the cart next to a fish rack, free for the whole way, -1 or 1, or 0 */
function laneBy(p, racks, walk) {
  for (const side of [-1, 1]) {
    const [x, z] = spot(p, 0, side * PITCH);
    const taken = racks.some(q => abs(sin(p.yaw) * (x - q.x) + cos(p.yaw) * (z - q.z)) < PITCH * .6 && abs(cos(p.yaw) * (x - q.x) - sin(p.yaw) * (z - q.z)) < q.l / 2 + walk + 3);
    if (!taken) return side;
  }
  return 0;
}

/** The teams of a block of farmland.js: [{ key, x, z, early, draw, load, figures: [{ kind, x, z, yaw, seed, walk, rise }] }]. yaw: the way they face */
export function teamsOf(block) {
  const racks = block.pieces.filter(p => p.kind === RACK);
  if (!racks.length) return [];
  const load = racks[0].count % BARE;
  const own = k => hash(block.i * 7 + k, block.j * 11 - k, 88);
  const out = [];
  const aisle = Math.min(...rowsUnder(GREENS).filter(v => v > 0));
  // below a net or roof they work from the aisle, so only the rows next to it count
  const inner = load < GREENS ? racks : racks.filter(p => {
    const v = sin(p.yaw) * (p.x - p.lead.x) + cos(p.yaw) * (p.z - p.lead.z);
    return abs(v) < (load === GREENS ? aisle : rowsUnder(PERSIMMON)[3]) + .1;
  });
  const teams = Math.min(4, Math.ceil(inner.length / (load < GREENS ? 14 : 3)));
  for (let k = 0; k < teams; k++) {
    const p = inner[floor(own(k) * inner.length) % inner.length];
    if (out.some(t => hypot(t.x - p.x, t.z - p.z) < 6)) continue;
    const u = (own(k + 10) - .5) * (p.l - 8);
    let side = own(k + 20) < .5 ? -1 : 1;
    if (p.lead) side = sin(p.yaw) * (p.lead.x - p.x) + cos(p.yaw) * (p.lead.z - p.z) > 0 ? 1 : -1;
    const walk = Math.min(18, p.l / 2 - 3);
    const lane = load < GREENS ? laneBy(p, racks, walk) : 0;
    const facing = p.yaw + (side > 0 ? Math.PI : 0);
    const put = (kind, du, v, yaw, more = {}) => {
      const [x, z] = spot(p, u + du, v);
      return { kind, x, z, yaw, seed: own(k * 5 + kind + 30), load, walk: 0, rise: 0, ...more };
    };
    const [x, z] = spot(p, u, 0);
    const figures = [put(REACHER, 0, side * .52, facing), put(HOLDER, 1.05, side * .80, facing - side * .9), put(load === PERSIMMON ? CRATES : CART, 2.35, side * 1.05, p.yaw)];
    if (lane && k < 2 && p.l > 16) {
      figures.push(put(PUSHER, -u, lane * PITCH, p.yaw, { walk, rise: p.rise / p.l }));
    }
    out.push({ key: block.i + ',' + block.j + ',' + k, x, z, load, early: own(k + 40), draw: own(k + 50), figures });
  }
  return out;
}

export const near = (block, x, z) => hypot((block.i + .5) * CELL - x, (block.j + .5) * CELL - z) < SEEN + 170;

const POP = 60; // metres: nearer than this nobody comes or goes before the eyes of the player
/** Teams to show, nearest first. shown: Map of those there now. fresh: the player has only just arrived */
export function choose(teams, shown, px, pz, day, hour, fresh) {
  const out = new Map();
  let count = 0;
  const list = teams.map(t => [hypot(t.x - px, t.z - pz), t]).sort((a, b) => a[0] - b[0]);
  for (const [d, t] of list) {
    if (d > SEEN) break;
    const works = t.draw < busy(t.load, day) && atWork(t.load, hour, t.early);
    if (!(d < POP && !fresh ? shown.has(t.key) : works) || count + t.figures.length > FIGURES) continue;
    count += t.figures.length;
    out.set(t.key, t);
  }
  return out;
}
