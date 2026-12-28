// Surveyed trees { x, z, code } on the roads of the game outside Seoul -> { tiles: Map id -> bytes, metres: road side by code }
import { cellOf, seoulChunk } from '../korea-cells.mjs';
import { REACH, STEP, roadTrees, treeField } from './lines.mjs';
import { createTiles } from './tiles.mjs';

const CHUNK = 500, PAD = REACH + 30; // m: half a wide road and its sidewalk
export function plant(trees) {
  // The Seoul grid is fixed for one bake. Adjacent road samples often
  // fall in the same chunk, including across the edge of a source chunk.
  const grid = new Map();
  function inSeoul(tx, tz) {
    const key = tx + ',' + tz;
    if (!grid.has(key)) grid.set(key, seoulChunk(tx, tz));
    return grid.get(key);
  }
  // The chunks whose roads can have one of the trees in reach, in a fixed order
  const chunks = new Set(), near = treeField(trees), tiles = createTiles(), metres = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const { x, z } of trees) for (const a of [-PAD, PAD]) for (const b of [-PAD, PAD]) chunks.add(Math.floor((x + a) / CHUNK) + ',' + Math.floor((z + b) / CHUNK));
  for (const [tx, tz] of [...chunks].sort().map(k => k.split(',').map(Number))) {
    if (inSeoul(tx, tz)) continue; // Seoul has its own grid
    for (const [half, line, c, bridge] of cellOf(tx, tz).r) for (const p of roadTrees({ half, line, c, bridge }, near)) {
      if (inSeoul(Math.floor(p.x / CHUNK), Math.floor(p.z / CHUNK))) continue;
      metres[p.code] += STEP; tiles.add(p);
    }
  }
  return { tiles: tiles.pack(), metres };
}
