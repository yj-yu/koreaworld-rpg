// Open ground for the farms of scripts/bake-country-ponds.mjs. public/nature/farmland.js leaves a block of 240 m without a farm of its own where fewer than four of
// nine points are farmland; a pond farm lies wholly in such blocks, or on the strip along their edges, so that no tunnel, orchard or bale stands in the water.
import { FARMS, toWorld } from '../../../public/countryside/ponds/places.js';
import { CELL } from '../../../public/nature/farmland-plan.js';
import { landAt } from '../../bake-salt-pans.mjs';
import { createTaken } from '../country-stops/taken.mjs';
import { lcAt } from '../korea-landcover.mjs';
import { builtOn, roadsRound } from './ground.mjs';
import { inTown } from './open-country.mjs';
import { isFree } from './town-ground.mjs';

const FARMLAND = 11;
const FOREST = 1;
const OPEN = new Set([2, FARMLAND, 12]); // grass, farmland, bare ground
const WATER = 13;
const STRIP = 9.5;      // metres beside the edge of a block that no farm reaches, public/countryside/field/ground.js
const LOOK = 6;         // metres between the points looked at
const FIELDS = .6;      // share of a farm that has to be farmland
const ACCESS = 40;      // metres from the front of a farm to its road
const LANE = 1.4;       // metres, half the width of a road a lorry can use
export const SEA = 900; // metres: shrimp ponds are filled from the sea

const blocks = new Map();
/** Whether a block has some farmland, but too little for a farm of farmland.js */
export function emptyBlock(i, j) {
  const k = i + ',' + j;
  if (!blocks.has(k)) {
    let n = 0;
    for (const a of [-85, 0, 85]) for (const b of [-85, 0, 85]) if (lcAt((i + .5) * CELL + a, (j + .5) * CELL + b) === FARMLAND) n++;
    blocks.set(k, n > 0 && n < 4);
  }
  return blocks.get(k);
}
const toEdge = v => Math.abs(v - Math.round(v / CELL) * CELL);
export const unfarmed = (x, z) => emptyBlock(Math.floor(x / CELL), Math.floor(z / CELL)) || Math.min(toEdge(x), toEdge(z)) <= STRIP;

/** Points on the ground of a farm, at most LOOK metres apart */
export function* pointsOf(farm) {
  const [w, d] = FARMS[farm.kind].size;
  const nu = Math.ceil(w / LOOK);
  const nv = Math.ceil(d / LOOK);
  for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) yield toWorld(farm, (a / nu - .5) * w, (b / nv - .5) * d);
}

const ring = (x, z, r, test) => {
  for (let k = 0; k < 16; k++) if (test(x + r * Math.cos(k * Math.PI / 8), z + r * Math.sin(k * Math.PI / 8))) return true;
  return false;
};
export const nearSea = (x, z, reach = SEA) => [150, 300, 450, 600, 750, 900].some(r => r <= reach && ring(x, z, r, (a, b) => landAt(a, b)?.sea));
const nearStream = (x, z) => [40, 80, 120, 180].some(r => ring(x, z, r, (a, b) => lcAt(a, b) === WATER));
const byForest = (x, z) => [60, 120].some(r => ring(x, z, r, (a, b) => lcAt(a, b) === FOREST));

let taken = null;
/** Whether a farm fits: open, farmed by nobody else in the game, clear of roads, buildings, rails, towns */
export function fits(farm) {
  let fields = 0;
  let n = 0;
  for (const [x, z] of pointsOf(farm)) {
    const cover = lcAt(x, z);
    if (!OPEN.has(cover) || landAt(x, z)?.sea || !unfarmed(x, z)) return false;
    if (cover === FARMLAND) fields++;
    n++;
  }
  if (fields / n < FIELDS) return false;
  taken ||= createTaken();
  if (taken.busy(farm.x, farm.z, Math.hypot(...FARMS[farm.kind].size) / 2)) return false;
  for (const [x, z] of pointsOf(farm)) if (!isFree(x, z, LOOK * .72)) return false;
  return true;
}

/** The nearest road a lorry can use: { x, z, d } or null */
function roadBy(x, z, r) {
  let best = null;
  for (const q of roadsRound(x, z, r)) {
    if (q.half < LANE || q.bridge || best && q.d >= best.d) continue;
    const [dx, dz] = [q.bx - q.ax, q.bz - q.az];
    const t = Math.max(0, Math.min(1, ((x - q.ax) * dx + (z - q.az) * dz) / (dx * dx + dz * dz || 1)));
    best = { x: q.ax + dx * t, z: q.az + dz * t, d: q.d };
  }
  return best;
}

/** What a kind needs round it */
const suits = { shrimp: (x, z) => nearSea(x, z), trout: byForest };

/** The farm of a kind at a place, its front towards the road, or null */
export function farmAt(kind, x, z) {
  const half = FARMS[kind].size[1] / 2;
  if (!OPEN.has(lcAt(x, z)) || !unfarmed(x, z) || suits[kind] && !suits[kind](x, z) || builtOn(x, z, 8) || inTown(x, z)) return null;
  const road = roadBy(x, z, half + ACCESS);
  if (!road || road.d < half) return null;
  const turn = Math.round(Math.atan2(road.x - x, road.z - z) / (2 * Math.PI) * 256) & 255;
  const farm = { kind, x, z, turn, yaw: turn / 256 * 2 * Math.PI, road: road.d - half };
  if (!fits(farm)) return null;
  return { ...farm, stream: nearStream(x, z) };
}
