/**
 * street-pins.mjs, terrain points under and beside streets that no settling step may move: they were fitted by hand
 * (same list as smooth-road-ground.mjs) or a real bridge, tunnel, stream or the city wall depends on them.
 */
import fs from 'node:fs';
import path from 'node:path';
import { cityWall, tunnelPortals } from './ground-pins.mjs';
import { settledGround } from './settled-decks.mjs';
import { sites } from './approach-grade.mjs';
import { banpoGrade } from './banpo-grade.mjs';

const CELL = 10, PORTAL = 60, BRIDGE = 50;
const { ceil, hypot } = Math;

/** A copy of `keep` (one byte per grid point) with those points added. `mark(M, ax, az, bx, bz, r)` sets the points within r of a segment. */
export async function streetPins({ ROOT, O, gx0, gz0, nx, nz, C, keep, mark }) {
  const pinned = keep.slice(), N = nx * nz;
  for (const { x, z } of await tunnelPortals(ROOT)) mark(pinned, x, z, x, z, PORTAL);
  for (const [x, z, r] of cityWall(ROOT)) mark(pinned, x, z, x, z, r + 2 * CELL);
  for (let g = 2 * nx + 2; g < N - 2 * nx - 2; g++) if (C[g] === 3) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) pinned[g + j * nx + i] = 1; // banks of streams
  // Real bridges over a gully: lower ground beside one would turn its road into a dip (fix-stream-crossings.mjs).
  for (const { br, pts } of JSON.parse(fs.readFileSync(path.join(ROOT, 'data/roads/osm-stream-crossings.json'), 'utf8')).segments) {
    const P = pts.map(([lon, lat]) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz]), run = [0];
    for (let k = 1; k < P.length; k++) run.push(run[k - 1] + hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
    for (const [a, b] of br || []) for (let k = 1; k < P.length; k++) if (run[k] / run.at(-1) >= a && run[k - 1] / run.at(-1) <= b) mark(pinned, ...P[k - 1], ...P[k], BRIDGE);
  }
  const pin = (x0, z0, x1, z1) => { for (let z = ceil((z0 - gz0) / CELL); z <= (z1 - gz0) / CELL; z++) for (let x = ceil((x0 - gx0) / CELL); x <= (x1 - gx0) / CELL; x++) if (x >= 0 && z >= 0 && x < nx && z < nz) pinned[z * nx + x] = 1; };
  { // the relief of the SNU campus model
    const [w, h, x, z] = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/zones/snu.json'), 'utf8')).relief.slice(1, 5); pin(x - 20, z - 20, x + w * 10 + 20, z + h * 10 + 20);
  }
  for (const box of settledGround) pin(...box);
  for (const { tile } of sites) { const [x, z] = tile.split(/[_,]/).map(v => v * 1000); pin(x - 40, z - 40, x + 1040, z + 1040); }
  for (const [x, z, ...row] of banpoGrade) pin(x - 30, z - 30, x + (row.length + 2) * CELL, z + 30);
  return pinned;
}

/** Grid point -> height of the shaved hills. restore-hills.mjs lifts every point that still has it, so no step may land on exactly that height. */
export function shavedHills(ROOT, at) {
  const shaved = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, 'data/hills'))) {
    const { box: [x0, z0, x1], was } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hills', f), 'utf8')), w = (x1 - x0) / CELL + 1;
    was.forEach((v, k) => shaved.set(at(x0 + k % w * CELL, z0 + Math.floor(k / w) * CELL), v));
  }
  return shaved;
}
