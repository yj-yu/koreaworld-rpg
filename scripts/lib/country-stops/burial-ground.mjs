// The grounds of a public cemetery: the mown clearing in the woods next to its bus stop, and how lanes and fields of graves lie in it.
//   On the 40 m land cover such a cemetery is a patch of grass whose edge is forest. The patch that is large and near wins.
//   ESTIMATED: that this patch is the cemetery, and every lane and field in it. The real lanes are drawn by the game where the map has them; the lanes here
//   branch off from those.
import { FIELD, LANE } from '../../../public/countryside/cemetery/format.js';
import { landAt } from '../../bake-salt-pans.mjs';
import { share } from './raster.mjs';

const CELL = 40;
const REACH = 600;  // metres from a stop to the nearest corner of the grounds
const LEAST = 6;    // cells, 1 ha
const MOST = 700;   // cells, 112 ha: more is grassland of the mountains or a golf course
const WOODED = .35; // share of the edge that is forest
const [BUILT, FOREST, GRASS, WET, SOIL, WATER] = [0, 1, 2, 10, 12, 13];

export const PITCH = 28;        // metres from field to field along a lane
export const ASIDE = FIELD + LANE + 1; // from the middle of the lane to the middle of a field
const LANES = 4;
const FIELDS = 10;
const ENOUGH = 3;               // fewer fields are no cemetery
const STEPS = 6;                // pieces of a lane, each as long as a field is wide
const BLANKS = 2;               // of them without a field, on the way in
const WALK = 750;               // metres from a stop to the first lane
const TURNS = [-.42, 0, .42];

const coverOf = (i, j) => {
  const l = landAt((i + .5) * CELL, (j + .5) * CELL);
  return l?.sea ? WATER : l?.cover ?? 255;
};

/** Patches of grass round the stops, the best first: { cells: [[i, j]], score, d } */
export function patches(stops) {
  const seen = new Set();
  const out = [];
  const dist = (i, j) => Math.min(...stops.map(s => Math.hypot((i + .5) * CELL - s.x, (j + .5) * CELL - s.z)));
  const n = Math.ceil(REACH / CELL);
  for (const s of stops) {
    const [ci, cj] = [Math.floor(s.x / CELL), Math.floor(s.z / CELL)];
    for (let i = ci - n; i <= ci + n; i++) {
      for (let j = cj - n; j <= cj + n; j++) {
        if (seen.has(i + ',' + j) || coverOf(i, j) !== GRASS || dist(i, j) > REACH) continue;
        const cells = [];
        const edge = {};
        const queue = [[i, j]];
        seen.add(i + ',' + j);
        while (queue.length && cells.length <= MOST) {
          const [a, b] = queue.pop();
          cells.push([a, b]);
          for (const [p, q] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) {
            const cover = coverOf(p, q);
            if (cover !== GRASS) edge[cover] = (edge[cover] || 0) + 1;
            else if (!seen.has(p + ',' + q)) {
              seen.add(p + ',' + q);
              queue.push([p, q]);
            }
          }
        }
        const round = Object.values(edge).reduce((a, b) => a + b, 0);
        const wet = (edge[WATER] || 0) + (edge[WET] || 0);
        if (cells.length < LEAST || cells.length > MOST || (edge[FOREST] || 0) < round * WOODED || wet > round * .15) continue;
        const d = Math.min(...cells.map(c => dist(...c)));
        out.push({ cells, d, score: Math.min(cells.length, 60) / (150 + d) });
      }
    }
  }
  return out.sort((a, b) => b.score - a.score || a.cells[0][0] - b.cells[0][0] || a.cells[0][1] - b.cells[0][1]);
}

/** Points on the edges of the roads that touch the patch, with the direction away from the road */
function starts(raster, inPatch) {
  const out = [];
  for (const q of raster.roads) {
    if (q.bridge) continue;
    const l = Math.hypot(q.bx - q.ax, q.bz - q.az);
    if (l < 1) continue;
    const [ux, uz] = [(q.bx - q.ax) / l, (q.bz - q.az) / l];
    for (let t = l / 2 % 12; t < l; t += 12) {
      for (const e of [1, -1]) {
        const [nx, nz] = [-uz * e, ux * e];
        const x = q.ax + ux * t + nx * q.half;
        const z = q.az + uz * t + nz * q.half;
        if (inPatch(x + nx * 25, z + nz * 25)) out.push({ x, z, a: Math.atan2(nx, nz) });
      }
    }
  }
  return out;
}

/** Whether a field of graves can lie here */
const fits = (raster, x, z) => raster.clear(x, z, FIELD) && share(x, z, FIELD, (a, b) => raster.cover(a, b) === GRASS) >= .75
  && share(x, z, FIELD, (a, b) => [WATER, WET].includes(raster.cover(a, b))) === 0;

/** The lane that reaches most fields from a start: { points: [[x, z]], fields: [[x, z]] } */
function bestLane(raster, start, room) {
  const passes = (x, z) => raster.away(x, z) > LANE + 2.4 && [BUILT, GRASS, SOIL, 11].includes(raster.cover(x, z));
  function go(x, z, a, step, left, blanks) {
    if (step === STEPS || !left) return { points: [], fields: [] };
    let best = { points: [], fields: [] };
    for (const turn of step ? TURNS : [0]) {
      const b = a + turn;
      const [sx, sz] = [Math.sin(b), Math.cos(b)];
      // the first metres lie on the edge of the road itself
      const from = step ? 4 : 8;
      let open = true;
      for (let t = from; t <= PITCH && open; t += 4) open = passes(x + sx * t, z + sz * t);
      if (!open) continue;
      const middle = step ? PITCH / 2 : PITCH / 2 + 4;
      const fields = [1, -1].map(e => [x + sx * middle + sz * e * ASIDE, z + sz * middle - sx * e * ASIDE]).filter(([p, q]) => fits(raster, p, q)).slice(0, left);
      if (!fields.length && !blanks) continue;
      const long = step ? PITCH : PITCH + 4;
      const end = [x + sx * long, z + sz * long];
      const rest = go(...end, b, step + 1, left - fields.length, fields.length ? blanks : blanks - 1);
      const apart = rest.fields.every(p => fields.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 2 * FIELD));
      const all = apart ? { points: [end, ...rest.points], fields: [...fields, ...rest.fields] } : { points: [end], fields };
      if (all.fields.length > best.fields.length) best = all;
    }
    return best;
  }
  const { points, fields } = go(start.x, start.z, start.a, 0, room, BLANKS);
  return { points: [[start.x, start.z], ...points], fields };
}

/** Lanes with their fields on one patch, the one that serves most first */
function layPatch(raster, patch, stops) {
  const cells = new Set(patch.cells.map(c => c.join()));
  const inPatch = (x, z) => cells.has(Math.floor(x / CELL) + ',' + Math.floor(z / CELL));
  const near = s => Math.min(...stops.map(q => Math.hypot(q.x - s.x, q.z - s.z)));
  const from = starts(raster, inPatch).map(s => ({ ...s, d: near(s) })).filter(s => s.d < WALK).sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z || a.a - b.a).slice(0, 260);
  const lanes = [];
  let room = FIELDS;
  while (lanes.length < LANES && room > 0) {
    let best = null;
    // later lanes stay near the first: one cemetery, seen as one
    const reach = lanes.length ? from.filter(s => Math.hypot(s.x - lanes[0].points[0][0], s.z - lanes[0].points[0][1]) < 220) : from;
    for (const s of reach) {
      const lane = bestLane(raster, s, room);
      const value = lane.fields.length - s.d / 400;
      if (lane.fields.length && (!best || value > best.value)) best = { ...lane, value };
    }
    if (!best) break;
    lanes.push(best);
    room -= best.fields.length;
    for (const [x, z] of best.fields) raster.take(x, z, FIELD);
    for (let k = 1; k < best.points.length; k++) {
      const [[ax, az], [bx, bz]] = [best.points[k - 1], best.points[k]];
      for (let t = 0; t <= 1; t += .125) raster.take(ax + (bx - ax) * t, az + (bz - az) * t, LANE);
    }
  }
  return lanes;
}

/** The lanes of the first patch with room for a cemetery: { raster, lanes }, or null. open() answers a fresh raster */
export function layGround(stops, open) {
  for (const patch of patches(stops).slice(0, 4)) {
    const raster = open();
    const lanes = layPatch(raster, patch, stops);
    if (lanes.reduce((n, l) => n + l.fields.length, 0) >= ENOUGH) return { raster, lanes };
  }
  return null;
}
