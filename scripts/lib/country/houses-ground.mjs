// Greenhouses and farm sheds of the map and the free ground beside them, for scripts/bake-country-houses.mjs.
//   The building tiles of the game (V-World, KOGL Type 1; Overture Maps, ODbL). Bit 13 of a building's head marks a greenhouse (src/region-pack.js,
//   scripts/mark-korea-greenhouses.py); kind 6 is an industrial building, store or barn. Which shed holds cattle is not known.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { CELL } from '../../../public/nature/farmland-plan.js';
import { STRIP } from '../../../public/countryside/field/ground.js';
import { seasonalNear } from '../../../public/countryside/irrigation/keep-off.js';
import { createWorks } from '../../../public/countryside/workshops/places.js';
import { landAt } from '../../bake-salt-pans.mjs';
import { createTaken } from '../country-stops/taken.mjs';
import { cellOf } from '../korea-cells.mjs';
import { roadsRound } from './ground.mjs';
import { inTown } from './open-country.mjs';
import { isFree } from './town-ground.mjs';
import { areaOf } from './works-ground.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const json = name => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/country', name), 'utf8'));
const HOME = 13000;
const FARMLAND = 11;
const HARD = new Set([0, 12]);
const LOOK = 1.7;      // metres looked at round each point of a yard
const OFF_WALL = 1.5;
const ALONG = 6;       // metres between the places tried along a wall
const ROAD_NEAR = 30;  // metres from the middle of a yard's front to a road
const RANCH = 120;

const middle = P => {
  let [x, z] = [0, 0];
  for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; }
  return [x * 2 / P.length, z * 2 / P.length];
};

/** Length and breadth of a building along its longest wall */
export function sizeOf(P) {
  let [long, ux, uz] = [0, 1, 0];
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const [dx, dz] = [P[i] - P[j], P[i + 1] - P[j + 1]];
    const l = Math.hypot(dx, dz);
    if (l > long) [long, ux, uz] = [l, dx / l, dz / l];
  }
  const span = (a, b) => {
    const V = P.filter((_, i) => !(i & 1)).map((x, i) => x * a + P[2 * i + 1] * b);
    return Math.max(...V) - Math.min(...V);
  };
  return [span(ux, uz), span(-uz, ux)].sort((a, b) => b - a);
}

/** { x, z, P, area, green } of every greenhouse, and of every long low shed that could be a barn */
export function* coverBuildings() {
  const dir = path.join(ROOT, 'public/korea');
  const tiles = fs.readdirSync(dir).map(n => /^m_(-?\d+)_(-?\d+)\.bin$/.exec(n)).filter(Boolean).map(m => [Number(m[1]), Number(m[2])]);
  for (const [gx, gz] of tiles.sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const bytes = zlib.inflateRawSync(fs.readFileSync(path.join(dir, `m_${gx}_${gz}.bin`)));
    for (let i = 0; i < 1024; i++) {
      let o = bytes.readUInt32LE(4 + i * 4);
      if (bytes.readUInt32LE(8 + i * 4) <= o + 2) continue;
      const cell = cellOf(gx * 32 + (i & 31), gz * 32 + (i >> 5));
      if (cell.seoul) continue;
      const count = bytes.readUInt16LE(o);
      o += 2;
      for (let k = 0; k < count; k++) {
        const head = bytes.readUInt16LE(o);
        const corners = head & 15;
        o += 4 + (corners ? corners * 4 : 6);
        const green = (head >> 13 & 1) === 1;
        const [kind, height] = cell.bm[k];
        if (!green && (kind !== 6 || height > 9)) continue;
        const P = cell.b[k];
        const area = Math.abs(areaOf(P));
        const [x, z] = middle(P);
        if (area < (green ? 120 : 350) || !green && area > 2600 || Math.hypot(x, z) < HOME) continue;
        const [l, w] = sizeOf(P);
        if (!green && (l < 28 || w < 9 || w > 26)) continue;
        yield { x, z, P, area, green };
      }
    }
  }
}

const toEdge = v => Math.abs(v - Math.round(v / CELL) * CELL);

/** Built or bare land, or the strip between two blocks of public/nature/farmland.js, or a block with too little farmland to be one. The bake has no heights, so
 * it cannot know the sloping blocks which that file leaves empty as well */
export function usable(x, z) {
  const cover = landAt(x, z)?.cover;
  if (HARD.has(cover)) return true;
  if (cover !== FARMLAND) return false;
  if (Math.min(toEdge(x), toEdge(z)) <= STRIP) return !seasonalNear(x, z, LOOK); // canals, huts and machines of public/countryside/field stand at its nodes
  let fields = 0;
  const [cx, cz] = [x, z].map(v => (Math.floor(v / CELL) + .5) * CELL);
  for (const a of [-85, 0, 85]) for (const b of [-85, 0, 85]) if (landAt(cx + a, cz + b)?.cover === FARMLAND) fields++;
  return fields < 4;
}

const yards = createWorks(json('workshops.json').works);
const ranches = json('ranches.json').ranches;
const others = createTaken();
const ponds = Object.values(json('ponds.json').areas).flat();
const POND = 80; // metres from the middle of a fish farm to its corner, roughly
const taken = (x, z, r) => ponds.some(([, a, b]) => Math.hypot(a - x, b - z) < POND + r) || others.busy(x, z, r)
  || yards.near(x, z, r).length > 0 || ranches.some(p => Math.hypot(p.x - x, p.z - z) < p.r + RANCH);

/** Points of a rectangle w by d round x, z whose front looks along yaw, its rim among them */
export function* pointsOf({ x, z, yaw, w, d }, step = 3) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [nu, nv] = [Math.ceil(w / step), Math.ceil(d / step)];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const [u, v] = [(i / nu - .5) * w, (j / nv - .5) * d];
      yield [x + c * u + s * v, z - s * u + c * v];
    }
  }
}

function hasRoad(x, z, r) {
  for (const q of roadsRound(x, z, r)) if (q.half >= 1.2 && !q.bridge) return true;
  return false;
}

/** The first free rectangle beside a wall of a building, its back to the wall, or null */
export function yardBeside({ P }, { w, d }, busy) {
  if (inTown(...middle(P))) return null;
  const turn = areaOf(P) > 0 ? 1 : -1;
  const walls = [];
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const [dx, dz] = [P[i] - P[j], P[i + 1] - P[j + 1]];
    const l = Math.hypot(dx, dz);
    if (l > 7) walls.push({ x: P[j], z: P[j + 1], dx: dx / l, dz: dz / l, l });
  }
  walls.sort((a, b) => b.l - a.l);
  for (const { x: ax, z: az, dx, dz, l } of walls.slice(0, 5)) {
    const [nx, nz] = [dz * turn, -dx * turn];
    const off = d / 2 + OFF_WALL;
    const n = Math.max(1, Math.floor(l / ALONG));
    for (let i = 0; i < n; i++) {
      const t = l / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ALONG;
      const p = { x: Math.round(ax + dx * t + nx * off), z: Math.round(az + dz * t + nz * off), yaw: Math.atan2(nx, nz), w, d };
      const r = Math.hypot(w, d) / 2;
      if (busy(p.x, p.z, r) || taken(p.x, p.z, r) || !usable(p.x, p.z) || inTown(p.x, p.z)) continue;
      if (!hasRoad(p.x + nx * d / 2, p.z + nz * d / 2, ROAD_NEAR)) continue;
      let ok = true;
      const inner = { ...p, w: w - 2 * LOOK, d: d - 2 * LOOK };
      for (const [x, z] of pointsOf(p, 8)) if (!usable(x, z)) { ok = false; break; }
      if (ok) for (const [x, z] of pointsOf(inner)) if (!isFree(x, z, LOOK)) { ok = false; break; }
      if (ok) return p;
    }
  }
  return null;
}
