// Reject obvious obstacles between opposite stop pins offline. These
// checks cannot establish a pedestrian crossing or a safe walking route.
import { readFileSync } from 'node:fs';
import { tileOf, TILE, tileRows, tileName } from '../../public/grounds/format.js';
import { decodeBarrier } from '../../public/grounds/barriers/format.js';
import { groundAt } from '../lib/korea-landcover.mjs';
import { onRail } from '../lib/grounds/clear.mjs';
import { segD } from '../lib/korea-cells.mjs';

const root = new URL('../../public/data/grounds/', import.meta.url);
const files = new Set();
const tiles = new Map();

function barriers(gx, gz) {
  if (!files.size) {
    const { groups } = JSON.parse(readFileSync(new URL('index.json', root)));
    for (let i = 0; i < groups.barriers.length; i += 2) {
      files.add(tileName('barriers', groups.barriers[i], groups.barriers[i + 1]));
    }
  }
  const file = tileName('barriers', gx, gz);
  if (!files.has(file)) return [];
  if (tiles.has(file)) return tiles.get(file);
  const entries = [];
  for (const row of tileRows(readFileSync(new URL(file, root)))) {
    entries.push(decodeBarrier(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10));
  }
  if (tiles.size === 4) tiles.delete(tiles.keys().next().value);
  tiles.set(file, entries);
  return entries;
}

export function passesBarrier(a, b, wall) {
  const radius = wall.r + 1;
  if (segD(wall.x, wall.z, a.x, a.z, b.x, b.z) > radius) return true;
  const gap = wall.wide / 2 + 1;
  const side = (x, z) => (x - a.x) * (b.z - a.z) - (z - a.z) * (b.x - a.x);
  const points = wall.points;
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [u, v] = points[i];
    if (segD(x, z, a.x, a.z, b.x, b.z) <= gap || segD(u, v, a.x, a.z, b.x, b.z) <= gap ||
        segD(a.x, a.z, x, z, u, v) <= gap || segD(b.x, b.z, x, z, u, v) <= gap) return false;
    if (side(x, z) * side(u, v) >= 0) continue;
    const cross = p => (p.x - x) * (v - z) - (p.z - z) * (u - x);
    if (cross(a) * cross(b) < 0) return false;
  }
  return true;
}

export function clearGap(a, b, ground = groundAt, rail = onRail, read = barriers) {
  const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 3);
  for (let i = 0; i <= n; i++) {
    const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
    if (ground(x, z).some(c => c === 13 || c === 10 || c === 255) || rail(x, z)) return false;
  }
  // The barrier baker splits long lines into pieces of at most 36 m.
  const xmin = tileOf(Math.min(a.x, b.x) - 40), xmax = tileOf(Math.max(a.x, b.x) + 40);
  const zmin = tileOf(Math.min(a.z, b.z) - 40), zmax = tileOf(Math.max(a.z, b.z) + 40);
  for (let x = xmin; x <= xmax; x++) for (let z = zmin; z <= zmax; z++) {
    for (const wall of read(x, z)) if (!passesBarrier(a, b, wall)) return false;
  }
  return true;
}
