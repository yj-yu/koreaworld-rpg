// How a dam stands in the ground of the running game, which knows the dams of the year 2000 as soft ridges and gives every lake one level.
//   The crest stands above the lake that is really there by the freeboard of the bake. Where the ground of a hillside is higher the crest gives way to it, and where a
//   road of the game runs along the crest, the road is the crest: it lies on the ground. No face ever dips under the ground, which would show through.
//   Terrain comes in coarse first and is refined later: settle() notices and has the dam built anew.
import { seasonOf } from '../barriers/earth.js';
import { edgeOf } from './line.js';

const WATER = 3;     // land cover
const BED = 1.15;    // metres the ground of the game lies under the water of a lake (app-ext/korea-stream.js)
const TRUST = 12;    // metres between the level of the bake and the water that is found: beyond, it is another water
const LIFT = .1; // metres of a face above the ground
const RISE = 4;
const HILL = 1.2;    // ground this much above the crest is hillside: no dam there
const RIDGE = 4;     // but away from the ends it is a bump of the survey, and the crest goes over it
const MOVED = .3;
const HOLE = 12;
const THIN = .35;    // metres of a body under which it ends: the hill below may fall as steeply as the slope itself

const median = a => a.sort((p, q) => p - q)[a.length >> 1];

/** Level of the water of a lake in the game before the dam, or null */
function foundLevel(dam, env) {
  const { line } = dam;
  const seen = [];
  const step = Math.max(1, Math.floor(line.last / 8));
  for (let i = 0; i <= line.last; i += step) {
    for (let d = dam.crest / 2 + 4; d < 60; d += 7) {
      const [x, z] = line.at(i, -d);
      if (env.cover(x, z) === WATER) seen.push(env.H(x, z));
    }
  }
  if (!seen.length) return null;
  // most places are over the level bed, a few on its rim or in a stream
  const level = seen.sort((a, b) => a - b)[Math.floor(seen.length * .4)] + BED;
  return Math.abs(level - dam.level) < TRUST ? level : null;
}

/** Height at a place of the ruler. The elevation data have a few holes, tens of metres deep: no foot goes down into one */
export const groundOf = (dam, env) => (i, d) => Math.max(env.H(...dam.line.at(i, d)), dam.floor - HOLE);

/** { water, crest: metres above the sea, ground(i, d), top(i), stands(i) }. Worked out once for each state of the ground */
export function fitOf(dam, env) {
  if (dam.fit?.env === env) return dam.fit;
  const { line } = dam;
  const ground = groundOf(dam, env);
  // the sea of the game lies at 0
  const water = dam.kind === 'dike' ? dam.level : foundLevel(dam, env) ?? dam.level;
  const half = dam.crest / 2;
  const middle = Array.from({ length: line.last + 1 }, (_, i) => ground(i, 0));
  // the ridge of the survey may be higher than water and freeboard say: then the crest follows it some way
  const crest = Math.max(water + dam.freeboard, Math.min(median([...middle]) + LIFT, water + dam.freeboard + RISE));
  const tops = middle.map((y, i) => (dam.road ? y : Math.max(crest, y + LIFT, ground(i, -half) + LIFT, ground(i, half) + LIFT)));
  return dam.fit = {
    env, dam, water, crest, ground,
    top(i) {
      const a = Math.min(line.last - 1, Math.floor(i));
      return tops[a] + (tops[a + 1] - tops[a]) * (i - a);
    },
    stands: i => dam.valley[i] > 0 && middle[i] < crest + (Math.abs(i / line.last - .5) < .35 ? RIDGE : HILL),
  };
}

/** Before the parts of a dam are listed: whether the ground or the season is another one than when it was built. It reads ten heights */
export function settle(dam, env) {
  const { line } = dam;
  const season = seasonOf(env.day);
  const now = new Array(10), point = [];
  let changed = !dam.read || dam.season !== season;
  for (let k = 0; k < now.length; k++) {
    // Reread both sides, even without movement. Refined terrain can arrive
    // between the two site passes. Keep the last build as the baseline so
    // several sub-threshold height corrections still add up.
    const pos = line.at((k >> 1) * .25 * line.last, k & 1 ? -dam.crest - 6 : 0, point);
    now[k] = env.H(pos[0], pos[1]);
    if (!changed && !(Math.abs(now[k] - dam.read[k]) < MOVED)) changed = true;
  }
  if (!changed) return dam;
  if (dam.read) dam.version++;
  Object.assign(dam, { read: now, season, fit: null });
  for (const p of dam.parts) p.version = dam.version;
  return dam;
}

/** Highest ground round a place of the ruler, so that a wide mesh stays above it */
const cover = (fit, i, d) => Math.max(fit.ground(i, d - 2), fit.ground(i, d), fit.ground(i, d + 2)) + LIFT;

/**
 * One slope at a station, from the edge of the crest outwards: [[d, y] ...] with `rows` points after the edge. side: 1 valley, -1 lake. slope: metres out for a metre down.
 * It ends where it meets the ground, below the water, or where something is in the way (limit); there it lies on the ground in any case.
 */
export function slopeOf(dam, fit, i, side, { slope, limit, rows, berm = 0 }) {
  const edge = edgeOf(dam);
  const top = fit.top(i) - (dam.road ? .05 : 0);
  const least = fit.water - 1.4; // of the lake side, under its bed
  const far = Math.max(edge + 1, limit);
  const line = d => top - (d - edge) / slope;
  let toe = edge + 1;
  while (toe < far && line(toe) > fit.ground(i, side * toe) + THIN && (side > 0 || line(toe) > least)) toe += 1;
  toe = Math.min(toe, far);
  const foot = side < 0 && line(toe) <= least + .5 ? Math.max(least, fit.ground(i, -toe) - .1) : fit.ground(i, side * toe) - .1;
  const drop = top - foot;
  const out = [[side * edge, top]];
  for (let k = 1; k < rows; k++) {
    // a level step in the middle of a high slope, where the survey's people walk
    const t = berm && drop > 9 ? [0, .33, .5, .5 + berm / (toe - edge), .8][k] ?? k / rows : k / rows;
    const d = edge + (toe - edge) * Math.min(t, .95);
    const fall = berm && drop > 9 && k === 3 ? .5 : (d - edge) / (toe - edge);
    out.push([side * d, Math.min(top + LIFT, Math.max(top - drop * fall, cover(fit, i, side * d)))]);
  }
  out.push([side * toe, foot]);
  return out;
}

/** Height of a body or the ground at any place across the line, for what stands on it. rows: both slopes of a station from slopeOf, joined */
export function heightOn(rows, d) {
  for (let k = 1; k < rows.length; k++) {
    const [[a, p], [b, q]] = [rows[k - 1], rows[k]];
    if (d >= a && d <= b) return p + (q - p) * (d - a) / (b - a || 1);
  }
  return null;
}
