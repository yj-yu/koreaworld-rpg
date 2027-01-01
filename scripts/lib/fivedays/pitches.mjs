// Where the stalls of a market stand: along the side streets round its place, and on open ground near by where these have too little room.
// The rule for the streets
//   Main roads (class 0 to 2) and every street with a bus shelter stay as they are: no pitch touches them or their pavement.
//   A side street (class 3 or 4, at most 9 m wide) may be closed to cars for the day. Rows stand on it along its edges, or on the pavement where it is too narrow for
//   them, and leave LANE metres free from end to end, the width a fire engine needs. Nothing stands within CORNER metres of a junction.
//   The game has the closed part as a line, so that its cars drive round it (public/traffic-ext/car-free.js).
// ESTIMATED: which ground and which streets a market uses. The sources give its town and its days, not its plan.
import { landAt } from '../../bake-salt-pans.mjs';
import { builtOn, roadsRound } from '../country/ground.mjs';
import { atJunction, builtUp, isFree, kerbs, nearCar, nearShelter, pavement } from '../country/town-ground.mjs';

export const LANE = 3.5;   // metres that stay free along a closed street
export const DEPTH = 2;    // metres a stall needs with its seller
export const WIDTH = 3.2;  // metres from one stall to the next
const WIDEST = 9;
const CORNER = 7;
const REACH = 170;         // metres from the place of the market to its last stall,
export const FAR = 420;    // and where there is no room so near
const CLOSED = 130;        // metres of street that are closed at most in one piece
const SHELTER = 12;
const CAR = 3.6;
const COARSE = 5;          // metres between the points looked at first, and round the best of them
const FINE = .8;
const CROWD = 45;          // metres round a stall in which its neighbours count
const WHOLE = 110;         // metres from the heart of the market to its last stall
const ENOUGH = 14;         // stalls on the streets: only a market with fewer looks for open ground
const HALL = 400;          // metres across the largest building
const TOWN = 3;            // buildings round a pitch: fewer and it is no town
const PAVED = new Set([0, 12]); // built-up and bare ground of the land cover (public/korea/lc_*.bin)

/** Whether the ground behind the edge of a street at a kerb is free, deep enough for a stall */
function pavementFree(k) {
  for (let d = .4; d <= DEPTH; d += .5) if (!isFree(k.px + k.nx * (k.half + d), k.pz + k.nz * (k.half + d), .2)) return false;
  return true;
}

/** How far the back of a stall at a kerb is from the middle of the street, or null where the lane would get too narrow */
function backAt(k) {
  if (2 * k.half >= 2 * DEPTH + LANE - .1) return k.half; // room for a row on either side of the lane
  const first = k.nx > 0 || (k.nx === 0 && k.nz > 0);
  if (first && 2 * k.half >= DEPTH + LANE - .1) return k.half; // for one: the other stands on the pavement
  return pavementFree(k) ? k.half + DEPTH : null;
}

/** Places for stalls along the side streets within reach of a point, one every `step` metres on each side */
export function streetPitches(at, taken, reach, step) {
  const out = [];
  for (const k of kerbs(at.x, at.z, reach, step)) {
    if (k.c < 3 || k.c > 4 || k.half * 2 > WIDEST || atJunction(k.px, k.pz, k.nx, k.nz, CORNER)) continue;
    const back = backAt(k);
    if (back === null) continue;
    const mid = back - DEPTH / 2;
    const p = { x: k.px + k.nx * mid, z: k.pz + k.nz * mid, yaw: Math.atan2(-k.nx, -k.nz), d: k.d, street: k };
    if (builtUp(p.x, p.z) < TOWN || taken(p.x, p.z, WIDTH / 2) || !standsClear(p)) continue;
    out.push(p);
  }
  return out.sort((a, b) => a.d - b.d);
}

/** Of the streets round a market the piece where most stalls find room beside each other, near ones first: a market is a crowd, not a row of single stalls */
function heart(at, taken, reach) {
  const list = streetPitches(at, taken, reach, COARSE);
  let best = null;
  for (const p of list) {
    const score = list.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < CROWD).length - p.d * .06;
    if (!best || score > best.score) best = { score, x: p.x, z: p.z };
  }
  return best;
}

/** Whether no building stands in the rectangle that half of w and half of l reach from the middle of a place, along it and across */
function roomFor(p, w, l) {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  for (const u of [-w / 2, 0, w / 2]) for (const v of [-l / 2, 0, l / 2]) if (builtOn(p.x + c * u + s * v, p.z - s * u + c * v, .15, HALL)) return false;
  return true;
}

/** A stall touches no other street and keeps away from shelters and parked cars */
function standsClear(p) {
  const { street } = p;
  for (const q of roadsRound(p.x, p.z, 1.8)) {
    const l = Math.hypot(q.bx - q.ax, q.bz - q.az) || 1;
    const across = Math.abs(((q.bx - q.ax) * street.nx + (q.bz - q.az) * street.nz) / l);
    if (q.c < 3 || across > .35) return false;
  }
  return !nearShelter(p.x, p.z, SHELTER) && !nearCar(p.x, p.z, CAR);
}

/** Rows of pitches on open ground: a lane every 2 * DEPTH + LANE metres, along the nearest street */
export function yardPitches(at, taken) {
  const STEP = 3;
  const n = Math.ceil(110 / STEP);
  const free = new Map();
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const x = at.x + i * STEP;
      const z = at.z + j * STEP;
      if (Math.hypot(x - at.x, z - at.z) > 110 || !PAVED.has(landAt(x, z)?.cover) || !isFree(x, z, 1.6) || taken(x, z, 1.6)) continue;
      free.set(i + ',' + j, { x, z, i, j });
    }
  }
  // the piece of ground with the most room, and near
  const seen = new Set();
  let best = null;
  for (const [key, start] of free) {
    if (seen.has(key)) continue;
    const piece = [];
    const queue = [start];
    seen.add(key);
    while (queue.length) {
      const p = queue.pop();
      piece.push(p);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (p.i + a) + ',' + (p.j + b);
        if (free.has(k) && !seen.has(k)) { seen.add(k); queue.push(free.get(k)); }
      }
    }
    if (piece.length < 24) continue;
    const mx = piece.reduce((s, p) => s + p.x, 0) / piece.length;
    const mz = piece.reduce((s, p) => s + p.z, 0) / piece.length;
    const score = Math.min(piece.length, 160) - Math.hypot(mx - at.x, mz - at.z);
    if (builtUp(mx, mz, 80) >= 4 && (!best || score > best.score)) best = { score, piece, mx, mz };
  }
  if (!best) return [];
  const road = [...roadsRound(best.mx, best.mz, 70)].filter(q => q.c < 5).sort((a, b) => a.d - b.d)[0];
  if (!road) return []; // no lorry gets there
  const a = Math.atan2(road.bx - road.ax, road.bz - road.az);
  const [ux, uz] = [Math.sin(a), Math.cos(a)];
  const open = (x, z) => free.has(Math.round((x - at.x) / STEP) + ',' + Math.round((z - at.z) / STEP)) && isFree(x, z, 1.5);
  const out = [];
  const reach = 45;
  for (let v = -reach, row = 0; v <= reach; row++, v += row % 2 ? DEPTH + LANE : DEPTH + .3) {
    for (let u = -reach; u <= reach; u += WIDTH) {
      const x = best.mx + ux * u + uz * v;
      const z = best.mz + uz * u - ux * v;
      if (!open(x, z)) continue;
      // two rows look at the lane between them
      const side = row % 2 ? -1 : 1;
      out.push({ x, z, yaw: Math.atan2(uz * side, -ux * side), d: Math.hypot(x - best.mx, z - best.mz) });
    }
  }
  return out.sort((p, q) => p.d - q.d);
}

/** Takes n pitches, nearest first, that keep clear of each other. Answers the pitches and the lines of the closed streets */
export function choose(at, n, taken, reach = REACH) {
  const out = [];
  const add = (list, most) => {
    for (const p of list) {
      if (out.length >= most) return;
      // the awning and the corners of the counter under it: a thin wall can pass between the outer points
      if (out.every(q => apart(p, q)) && roomFor(p, WIDTH, DEPTH) && roomFor(p, 2.6, 1.6)) out.push(p);
    }
  };
  const middle = heart(at, taken, reach);
  if (middle) add(streetPitches(middle, taken, WHOLE, FINE), n);
  if (out.length < ENOUGH) add(yardPitches(middle || at, taken), n);
  return { pitches: out, closed: closedLines(out.filter(p => p.street)), lorries: lorrySpots(middle || at, out, Math.min(6, Math.round(n / 7)), taken) };
}

/** Places at the kerb where the lorries of the traders wait until the evening, at most n, clear of the road, the stalls and each other */
export function lorrySpots(at, pitches, n, taken) {
  const out = [];
  const list = [...kerbs(at.x, at.z, REACH + 40)].filter(k => k.c <= 4).sort((a, b) => a.d - b.d);
  for (const k of list) {
    if (out.length >= n) break;
    const off = k.half + pavement(k.c) + 1.25;
    const p = { x: k.px + k.nx * off, z: k.pz + k.nz * off, yaw: Math.atan2(-k.nz, k.nx) };
    if (pitches.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 5) || out.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 7) || taken(p.x, p.z, 2.6)) continue;
    // three circles along the lorry
    if ([-1.8, 0, 1.8].every(t => isFree(p.x + Math.sin(p.yaw) * t, p.z + Math.cos(p.yaw) * t, 1.05)) && roomFor(p, 1.8, 5)) out.push(p);
  }
  return out;
}

/** Two stalls in a row touch, two that look at each other leave the lane free */
function apart(p, q) {
  const dx = q.x - p.x;
  const dz = q.z - p.z;
  const d = Math.hypot(dx, dz);
  if (d > 8) return true;
  if (d < WIDTH - .3) return false;
  const same = Math.cos(p.yaw - q.yaw);
  if (Math.abs(same) < .9) return d > 6;
  if (same > 0) return true;
  const across = Math.abs(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw));
  const along = Math.abs(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw));
  const facing = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) > 0;
  return along >= WIDTH - .3 || across >= DEPTH + (facing ? LANE : 0) - .05;
}

/** Streets between the first and the last stall of a row, as [ax, az, bx, bz] */
function closedLines(pitches) {
  const rows = new Map();
  for (const p of pitches) {
    const { px, pz, nx, nz } = p.street;
    const flip = nx < 0 || (nx === 0 && nz < 0) ? -1 : 1;
    const [ux, uz] = [-nz * flip, nx * flip];
    const key = Math.round(Math.atan2(ux, uz) * 8) + ':' + Math.round((px * uz - pz * ux) / 4);
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push({ t: px * ux + pz * uz, px, pz });
  }
  const lines = [];
  for (const list of rows.values()) {
    list.sort((a, b) => a.t - b.t);
    let from = 0;
    for (let i = 1; i <= list.length; i++) {
      if (i < list.length && list[i].t - list[i - 1].t < 22 && list[i].t - list[from].t < CLOSED) continue;
      const [a, b] = [list[from], list[i - 1]];
      if (b.t - a.t > 6) lines.push([a.px, a.pz, b.px, b.pz].map(v => Math.round(v * 10) / 10));
      from = i;
    }
  }
  return lines;
}
