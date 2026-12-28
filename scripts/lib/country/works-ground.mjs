// The large plain buildings outside the cities and the open ground beside them, for scripts/bake-country-works.mjs.
//   Footprints and kinds: the building tiles of the game (V-World, KOGL Type 1; Overture Maps, ODbL). Kind 6 is an industrial building, store or barn there.
import fs from 'node:fs';
import path from 'node:path';
import { PLACES } from '../../../public/industry/places.js';
import { createPlaces } from '../../../public/countryside/town/places.js';
import { landAt } from '../../bake-salt-pans.mjs';
import { cellOf } from '../korea-cells.mjs';
import { roadsRound } from './ground.mjs';
import { isFree } from './town-ground.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const json = name => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/country', name), 'utf8'));
const HOME = 13000;
const PLANT = 6;       // kind of a building in the tiles
const SHOP = 3;
const LOW = 20;        // metres: higher ones are no sheds
const BUILT = new Set([0, 12]); // land cover: built up, bare ground
const OFF_WALL = 1.2;
const ALONG = 5;       // metres between the places tried along a wall
const ROAD_NEAR = 26;  // metres from the edge of a yard to a road a lorry can use
const SMALLEST_ROAD = 1.4; // metres, half its width
const RANCH = 250;

export const areaOf = P => {
  let s = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += P[j] * P[i + 1] - P[i] * P[j + 1];
  return s / 2;
};

/** Every industrial or shop building of at least `least` square metres: { x, z, area, P, kind } */
export function* sheds(least) {
  const tiles = fs.readdirSync(path.join(ROOT, 'public/korea')).map(n => /^m_(-?\d+)_(-?\d+)\.bin$/.exec(n)).filter(Boolean);
  const order = tiles.map(m => [Number(m[1]), Number(m[2])]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [gx, gz] of order) {
    for (let i = 0; i < 1024; i++) {
      const cell = cellOf(gx * 32 + (i & 31), gz * 32 + (i >> 5));
      if (cell.seoul) continue;
      for (let k = 0; k < cell.b.length; k++) {
        const [kind, height] = cell.bm[k];
        if ((kind !== PLANT && kind !== SHOP) || height > LOW) continue;
        const P = cell.b[k];
        const area = Math.abs(areaOf(P));
        if (area < least) continue;
        let [x, z] = [0, 0];
        for (let q = 0; q < P.length; q += 2) { x += P[q]; z += P[q + 1]; }
        x /= P.length / 2;
        z /= P.length / 2;
        if (Math.hypot(x, z) > HOME) yield { x, z, area, P, plant: kind === PLANT };
      }
    }
  }
}

const ranches = json('ranches.json').ranches;
const towns = createPlaces(json('towns.json').towns);

/** Ground that other parts of the game have set out: complexes, ranches, places of the towns */
const taken = (x, z, r) => PLACES.some(([, a, b, reach]) => Math.hypot(a - x, b - z) < reach)
  || ranches.some(p => Math.hypot(p.x - x, p.z - z) < p.r + RANCH) || towns.near(x, z, r + 1).length > 0;

const onHardGround = (x, z, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => BUILT.has(landAt(x + a, z + b)?.cover));

function hasRoad(x, z, r) {
  for (const q of roadsRound(x, z, r + ROAD_NEAR)) if (q.half >= SMALLEST_ROAD && !q.bridge) return true;
  return false;
}

/** The first free circle of r metres beside a wall of a building, longest walls first: { x, z, yaw } with the front away from the wall, or null */
export function yardBeside({ P }, r, busy) {
  const turn = areaOf(P) > 0 ? 1 : -1;
  const walls = [];
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const [ax, az, bx, bz] = [P[j], P[j + 1], P[i], P[i + 1]];
    const l = Math.hypot(bx - ax, bz - az);
    if (l > r * 1.2) walls.push({ ax, az, dx: (bx - ax) / l, dz: (bz - az) / l, l });
  }
  walls.sort((a, b) => b.l - a.l);
  for (const { ax, az, dx, dz, l } of walls.slice(0, 4)) {
    const [nx, nz] = [dz * turn, -dx * turn]; // out of the building
    const n = Math.max(1, Math.floor((l - r) / ALONG));
    for (let i = 0; i < n; i++) {
      const t = l / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ALONG; // from the middle to both ends
      const x = Math.round(ax + dx * t + nx * (r + OFF_WALL));
      const z = Math.round(az + dz * t + nz * (r + OFF_WALL));
      if (busy(x, z, r) || !onHardGround(x, z, r) || !isFree(x, z, r) || taken(x, z, r) || !hasRoad(x, z, r)) continue;
      return { x, z, yaw: Math.atan2(nx, nz) };
    }
  }
  return null;
}
