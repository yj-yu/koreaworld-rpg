// Cuts the mapped lines where the game has a road, railway, building or something else, and moves them aside by at most a metre where a road of the game
// is a little wider than the real one. What is left are runs of points that stand on free ground.
import { lengthOf } from '../shapes.mjs';
import { pavement } from '../../country/town-ground.mjs';
import { fromHouse, fromRoad } from './around.mjs';

export const STEP = .5;     // metres between the places that are looked at
export const ASIDE = 1;     // metres a line may be moved
const EDGE = .6;            // metres kept from the edge of a road; twice this is what a gate is wider than its road
const WALK = 1.2;           // metres of a pavement that stay free for walkers
const TRACK = 2.5;          // metres from the middle of a railway
const BRIDGE = 3;           // metres beside a bridge: what is mapped there stands on the bridge
const WALL = .5;            // metres to a building beside which a line runs in vain
const TWIN = .7;            // metres between two lines that are the same thing mapped twice
const [ALONG, BESIDE] = [.94, .8]; // cosine from which two directions are the same
const LOOSE = .1;           // metres a point may be off when needless ones go
const LEAST = 1.5;          // metres of the shortest run

/** Metres from the middle line of a road at which a barrier may stand */
export const clearance = ({ half, c }, rail = false) => half + (rail ? .35 : Math.max(EDGE, Math.min(WALK, pavement(c)) + .3));

/** Places along a line every STEP metres and at each of its corners, with the direction there: [x, z, ux, uz] */
export function sample(P, step = STEP) {
  const out = [];
  for (let i = 1; i < P.length; i++) {
    const [[ax, az], [bx, bz]] = [P[i - 1], P[i]];
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 1e-6) continue;
    const [ux, uz] = [(bx - ax) / l, (bz - az) / l];
    const n = Math.max(1, Math.ceil(l / step));
    for (let k = out.length ? 1 : 0; k <= n; k++) out.push([ax + ux * l * k / n, az + uz * l * k / n, ux, uz]);
  }
  return out;
}

const same = (ux, uz, q, least) => {
  const l = Math.hypot(q.bx - q.ax, q.bz - q.az);
  return l > .5 && Math.abs((q.bx - q.ax) * ux + (q.bz - q.az) * uz) / l > least;
};

/** Where a place beside a road goes so that it is free: the same place, one at most ASIDE metres away, or null */
export function besideRoads([x, z, ux, uz], roads, rail = false) {
  let worst = null;
  for (const q of roads) {
    if (q.bridge) continue;
    const short = clearance(q, rail) - fromRoad(q, x, z);
    if (short > 0 && (!worst || short > worst.short)) worst = { q, short };
  }
  if (!worst) return [x, z];
  const { q, short } = worst;
  if (short > ASIDE || !same(ux, uz, q, ALONG)) return null;
  const l = Math.hypot(q.bx - q.ax, q.bz - q.az);
  const [nx, nz] = [-(q.bz - q.az) / l, (q.bx - q.ax) / l];
  const side = Math.sign((x - q.ax) * nx + (z - q.az) * nz) || 1;
  const [a, b] = [x + nx * side * (short + .01), z + nz * side * (short + .01)];
  for (const other of roads) if (!other.bridge && fromRoad(other, a, b) < clearance(other, rail)) return null;
  return [a, b];
}

/** A place inside a building, or beside a wall of one that runs the same way */
export function atHouse([x, z], [ux, uz], houses) {
  for (const h of houses) {
    const { inside, d, along } = fromHouse(h, x, z);
    if (inside || d < .1 || (d < WALL && Math.abs(along[0] * ux + along[1] * uz) > BESIDE)) return true;
  }
  return false;
}

/** Points without those that lie on the line of the others */
export function simplify(P, loose = LOOSE) {
  if (P.length < 3) return P;
  const [a, b] = [P[0], P.at(-1)];
  let [far, at] = [loose, 0];
  for (let i = 1; i < P.length - 1; i++) {
    const d = fromRoad({ ax: a[0], az: a[1], bx: b[0], bz: b[1] }, P[i][0], P[i][1]);
    if (d > far) [far, at] = [d, i];
  }
  return at ? [...simplify(P.slice(0, at + 1), loose).slice(0, -1), ...simplify(P.slice(at), loose)] : [a, b];
}

/** Remembers the runs that are kept, so that the same wall mapped twice stands once */
export function createTwins() {
  const squares = new Map();
  const SIDE = 10;
  const key = (x, z) => Math.floor(x / SIDE) * 1e6 + Math.floor(z / SIDE);
  return {
    add(P) {
      for (const [x, z, ux, uz] of sample(P, 1)) {
        const k = key(x, z);
        if (!squares.has(k)) squares.set(k, []);
        squares.get(k).push([x, z, ux, uz]);
      }
    },
    has([x, z], [ux, uz]) {
      for (const i of [-1, 0, 1]) {
        for (const j of [-1, 0, 1]) {
          for (const [a, b, vx, vz] of squares.get(key(x + i * SIDE, z + j * SIDE)) || []) {
            if (Math.abs(ux * vx + uz * vz) > ALONG && Math.abs((a - x) * uz - (b - z) * ux) < TWIN && Math.hypot(a - x, b - z) < 1.2) return true;
          }
        }
      }
      return false;
    },
  };
}

/**
 * Runs of free ground along a line: [{ points, start, end }], start and end: there is an opening. lost: counts metres by the reason they go.
 * why(x, z): a reason of the place itself, or null
 */
export function runsOf(line, around, { why, twins, lost, rail = false }) {
  const runs = [];
  let run = null;
  let before = null;
  const places = sample(line.points);
  for (const [i, s] of places.entries()) {
    const [x, z, ux, uz] = s;
    const near = around.at(x, z);
    let reason = why(x, z);
    let to = null;
    if (!reason && near.roads.some(q => q.bridge && fromRoad(q, x, z) < q.half + BRIDGE)) reason = 'bridge';
    if (!reason) {
      to = besideRoads(s, near.roads, rail);
      if (!to) reason = near.roads.some(q => !q.bridge && fromRoad(q, x, z) < clearance(q, rail) && same(ux, uz, q, ALONG)) ? 'on a road' : 'opening';
    }
    if (!reason && near.rails.some(q => fromRoad(q, ...to) < TRACK)) reason = 'railway';
    if (!reason && atHouse(to, [ux, uz], around.at(...to).houses)) reason = 'building';
    if (!reason && near.spots.some(q => Math.hypot(q.x - to[0], q.z - to[1]) < q.r)) reason = 'car, shelter or yard';
    if (!reason && twins.has(to, [ux, uz])) reason = 'mapped twice';
    if (reason) {
      lost[reason] = (lost[reason] || 0) + (i ? Math.hypot(x - places[i - 1][0], z - places[i - 1][1]) : 0);
      if (run) run.end = reason === 'opening';
      run = null;
    } else {
      if (run && Math.hypot(to[0] - run.points.at(-1)[0], to[1] - run.points.at(-1)[1]) > STEP + .6) run = null; // aside of another road
      if (!run) runs.push(run = { points: [], start: before === 'opening', end: false });
      run.points.push(to);
    }
    before = reason;
  }
  return runs.map(r => ({ ...r, points: simplify(r.points) })).filter(r => {
    const l = lengthOf(r.points);
    if (l >= LEAST) return true;
    lost['too short'] = (lost['too short'] || 0) + l;
    return false;
  });
}

const MOST = 12; // points of a piece

/** Whole decimetres, as the tiles hold them */
export const rounded = P => P.map(p => p.map(v => Math.round(v * 10) / 10));

/** Pieces of at most `most` metres, all of a run about the same length */
export function piecesOf(run, most) {
  const n = Math.ceil(lengthOf(run.points) / most - 1e-6);
  const size = lengthOf(run.points) / n;
  const out = [];
  let [piece, left] = [[run.points[0]], size];
  const close = p => {
    out.push({ points: piece, start: !out.length && run.start, end: false });
    piece = [p];
    left = size;
  };
  for (let i = 1; i < run.points.length; i++) {
    let a = piece.at(-1);
    const b = run.points[i];
    for (let l = Math.hypot(b[0] - a[0], b[1] - a[1]); l > left + .5; l = Math.hypot(b[0] - a[0], b[1] - a[1])) {
      a = [a[0] + (b[0] - a[0]) * left / l, a[1] + (b[1] - a[1]) * left / l];
      piece.push(a);
      close(a);
    }
    left -= Math.hypot(b[0] - a[0], b[1] - a[1]);
    piece.push(b);
    if (piece.length >= MOST && i < run.points.length - 1) close(b);
  }
  if (piece.length > 1) out.push({ points: piece, start: !out.length && run.start, end: run.end });
  return out;
}
