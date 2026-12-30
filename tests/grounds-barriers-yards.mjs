// Walls and fences outside Seoul: none of those that are written shuts in a building
import assert from 'node:assert/strict';
import { createAround } from '../scripts/lib/grounds/barriers/around.mjs';
import { createPieces, createWalk, shutHouses } from '../scripts/lib/grounds/barriers/closed.mjs';
import { barrierSites, barrierTiles } from './lib/grounds-barriers.mjs';

const all = barrierSites(barrierTiles());
const around = createAround();
for (const { house, piece } of shutHouses(all, createWalk(around, createPieces(all)), around)) {
  assert.fail(`the building at ${house.x}, ${house.z} is shut in by the ${piece.name} at ${piece.points[0]}`);
}
console.log(`[OK] no building is shut in by ${all.length} walls and fences`);
