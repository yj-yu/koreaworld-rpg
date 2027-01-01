#!/usr/bin/env node
// South end of Cheongdam Bridge: the two carriageways leave the river deck as viaducts beside the bank. The 10 m ground
// model carries the hill straight through them, so its slope covered the outer lanes. These vertices are capped below the
// decks (1.8 m under the lanes, steeper than before beside them). The caps are an ESTIMATE from the drawn decks, no survey.
// Run after raise-han-levee.mjs and any step that rewrites height_7_4 or height_7_5. A second run changes nothing.
// Further south the lane that comes down from the bridge ran on a ridge of the ground model, level with the two viaducts that
// pass over it, and cars met steps of up to 1.4 m there. LANE is its line with the highest ground under it, HALF metres to
// each side, then a bank. Run build-deck-profiles.mjs --write afterwards: the ramp ends on this ground.
// 청담대교 남단: 고가 차로를 덮던 비탈을 상판 아래로 낮춘다 (추정).
// Usage: node scripts/fit-cheongdam-south.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

// world x, z, highest ground in metres
export const CAPS = [[7500, 4960, 25.5], [7500, 4970, 26.4], [7510, 4970, 26.7], [7510, 4980, 27.6], [7510, 4990, 28.4],
  [7510, 5000, 32.7], [7530, 4990, 27.3], [7540, 5000, 28.1]];

// x, z, highest ground (ESTIMATE: level with the ground on both sides of the ridge)
export const LANE = [[7715, 5291, 26.3], [7726, 5312, 25], [7733, 5334, 23.7], [7743, 5373, 23.7], [7754, 5419, 23.9], [7764, 5456, 24.1], [7773, 5485, 24.1]];
const HALF = 9, BANK = .6, REACH = 32;

// raise-han-levee.mjs reads this as its limit, or it would build the ridge again
export function laneCap(x, z) {
  let near = REACH, cap = Infinity;
  for (let i = 1; i < LANE.length; i++) {
    const [ax, az, ay] = LANE[i - 1], [bx, bz, by] = LANE[i], dx = bx - ax, dz = bz - az;
    const t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), u = Math.max(0, Math.min(1, t)), d = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (d < near) { near = d; cap = ay + (by - ay) * u + Math.max(0, d - HALF) * BANK; }
  }
  return Math.round(cap * 10) / 10;
}

export function capGround(bytes) {
  const t = decodeTerrainTile(bytes);
  let changed = 0;
  const caps = [...CAPS];
  for (let x = 7680; x <= 7810; x += 10) for (let z = 5260; z <= 5520; z += 10) if (laneCap(x, z) < Infinity) caps.push([x, z, laneCap(x, z)]);
  for (const [x, z, y] of caps) {
    const i = (x - t.x0) / t.cell, j = (z - t.z0) / t.cell, k = j * t.n + i;
    if (i < 0 || j < 0 || i >= t.n || j >= t.n || t.heights[k] <= y + .01) continue;
    t.heights[k] = y; changed++;
  }
  return { bytes: changed ? Buffer.from(encodeTerrainTile(t)) : bytes, changed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = path.resolve(import.meta.dirname, '../public/chunks'), check = process.argv.includes('--check');
  let total = 0;
  // halo copies: the vertices at z 5000 are also held by the neighbour tile
  for (const f of ['height_7_4.bin', 'height_7_5.bin']) {
    const p = path.join(dir, f), r = capGround(fs.readFileSync(p));
    total += r.changed;
    if (r.changed && !check) fs.writeFileSync(p, r.bytes);
  }
  console.log(`[fit-cheongdam-south] ${total} vertex copies above their cap${total && !check ? ', lowered' : ''}`);
  if (check && total) process.exit(1);
}
