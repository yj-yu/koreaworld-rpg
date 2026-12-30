// Free ground beside the streets of a town centre, clear of what else stands there: buildings and roads, bus shelters, parked cars, railways, village things.
import fs from 'node:fs';
import path from 'node:path';
import { decodeVillages } from '../../../public/countryside/village-format.js';
import { WORKER_TABLES } from '../../../src/worker-tables.js';
import { landAt } from '../../bake-salt-pans.mjs';
import { cellOf, nearRail } from '../korea-cells.mjs';
import { clear, roadsRound } from './ground.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const PUBLIC = path.join(ROOT, 'public');
const PAVEMENT = WORKER_TABLES[17][5]; // width of the pavement the game draws, by class of road
const WIDEST = 5; // class of road; above it tracks and paths
const STEP = 5;
const CARS = ['parking-kr', 'parking-std', 'depot-veh', 'depot-veh-2', 'term-veh', 'rest-veh', 'site-veh'];
const CAR_TILE = 6000;
const MACRO = 16000;
const WATER = new Set([3, 10, 13, 255]);

export const pavement = c => PAVEMENT[c] || 0;

/** Remembers what a function answers for a tile */
function byTile(size, read) {
  const known = new Map();
  return function* around(x, z, r) {
    for (let i = Math.floor((x - r) / size); i <= Math.floor((x + r) / size); i++) {
      for (let j = Math.floor((z - r) / size); j <= Math.floor((z + r) / size); j++) {
        const k = i + '_' + j;
        if (!known.has(k)) known.set(k, read(i, j, k));
        yield* known.get(k);
      }
    }
  };
}

const file = name => {
  const f = path.join(PUBLIC, name);
  return fs.existsSync(f) ? fs.readFileSync(f) : null;
};

/** Parked cars: [x, z] */
const cars = byTile(CAR_TILE, (i, j, k) => CARS.flatMap(dir => {
  const b = file(`data/${dir}/p_${k}.bin`);
  if (!b) return [];
  const list = [];
  for (let n = b.readUInt32LE(4), o = 8; n > 0 && o + 6 <= b.length; n--, o += 6) list.push([i * CAR_TILE + b.readUInt16LE(o) * .15, j * CAR_TILE + b.readUInt16LE(o + 2) * .15]);
  return list;
}));

/** Bus shelters: [x, z] */
const shelters = byTile(MACRO, (i, j, k) => {
  const b = file(`korea/bs_${k}.json`);
  return b ? JSON.parse(b).map(([x, z]) => [x / 10, z / 10]) : [];
});

/** Entrances and yards of the villages: [x, z, r] */
const village = byTile(MACRO, (i, j, k) => {
  const b = file(`data/country/v_${k}.bin`);
  return b ? decodeVillages(i, j, b).flatMap(v => [[v.gate.x, v.gate.z, 3.2], ...v.yards.map(y => [y.x, y.z, y.half])]) : [];
});

const touches = (list, x, z, r) => {
  for (const [a, b, own = 0] of list) if (Math.hypot(a - x, b - z) < r + own) return true;
  return false;
};

export const nearCar = (x, z, r) => touches(cars(x, z, r), x, z, r);
export const nearShelter = (x, z, r) => touches(shelters(x, z, r + 5), x, z, r);
/** What stands on open ground within r metres, as circles [x, z, radius with the room round it] */
export function* standing(x, z, r) {
  for (const [a, b] of shelters(x, z, r)) yield [a, b, 4.6];
  for (const [a, b] of cars(x, z, r)) yield [a, b, 2.6];
  yield* village(x, z, r);
}

/** Whether nothing the game draws stands within r metres */
export function isFree(x, z, r) {
  return clear(x, z, r) && !cellOf(Math.floor(x / 500), Math.floor(z / 500)).seoul && !touches(shelters(x, z, r + 5), x, z, r + 4.6)
    && !touches(cars(x, z, r + 3), x, z, r + 2.6) && !touches(village(x, z, r + 9), x, z, r) && !nearRail([[x, z]], r + 4);
}

/** Buildings within r metres, a measure of how much a place is in the town */
export function builtUp(x, z, r = 60) {
  let n = 0;
  for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) {
    for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) for (const P of cellOf(tx, tz).b) if (Math.hypot(P[0] - x, P[1] - z) < r) n++;
  }
  return n;
}

export const isWet = (x, z) => WATER.has(landAt(x, z)?.cover ?? 255);

/** Points along both sides of the streets round a place: { px, pz (middle of the road), nx, nz (away from it), half, c, d (metres from the place) } */
export function* kerbs(x, z, reach, step = STEP) {
  const seen = new Set();
  for (const q of roadsRound(x, z, reach)) {
    if (q.bridge || q.c < 1 || q.c > WIDEST) continue;
    const key = [q.ax, q.az, q.bx, q.bz].map(v => Math.round(v * 2)).join();
    if (seen.has(key)) continue; // a road on the edge is listed by both chunks
    seen.add(key);
    const l = Math.hypot(q.bx - q.ax, q.bz - q.az);
    if (l < 2) continue;
    const ux = (q.bx - q.ax) / l;
    const uz = (q.bz - q.az) / l;
    for (let t = Math.min(l / 2, step / 2); t < l; t += step) {
      const px = q.ax + ux * t;
      const pz = q.az + uz * t;
      const d = Math.hypot(px - x, pz - z);
      if (d > reach) continue;
      for (const side of [1, -1]) yield { px, pz, nx: -uz * side, nz: ux * side, half: q.half, c: q.c, d };
    }
  }
}

/** Whether another street meets the one with this normal within r metres: a junction */
export function atJunction(px, pz, nx, nz, r) {
  for (const q of roadsRound(px, pz, r)) {
    const l = Math.hypot(q.bx - q.ax, q.bz - q.az) || 1;
    // the share of its direction that leaves the first street
    if (q.c <= 4 && Math.abs(((q.bx - q.ax) * nx + (q.bz - q.az) * nz) / l) > .7) return true;
  }
  return false;
}
