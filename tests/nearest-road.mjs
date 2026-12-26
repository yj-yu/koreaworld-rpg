// A crossing way can reach well past its tile. A far tile can retain its
// road list. Both must still participate, in the original neighbour order.
import assert from 'node:assert/strict';
import { createRoadQueries } from '../src/streamer.js';

const way = (w, pts, c = 2) => ({ w, pts, c });
const cross = way(5, [[-12, 8], [24, 8], [28, 12]]);
const chunks = new Map([
  ['-1,-1', { lod: 'far', rs: [cross] }],
  ['0,0', { lod: 'near', rs: [way(1, [[0, 0], [15, 0]], 6), way(6, [[1, -10], [1, 12]], 5)] }],
]);
const { nearestRoad } = createRoadQueries(chunks);
assert.equal(nearestRoad(8, 1, 7), null, 'strict radius');
assert.deepEqual(nearestRoad(8, 1, 8), { x: 8, z: 8, dx: 1, dz: 0, w: 5 }, 'first equal projection wins');
assert.deepEqual(nearestRoad(3, 1), { x: 1, z: 1, dx: 0, dz: 1, w: 6 });
assert.equal(nearestRoad(26, 10, .01).w, 5, 'later segment');
chunks.get('-1,-1').rs = [way(2, [[4, 2], [4, 2]])];
assert.deepEqual(nearestRoad(4, 2), { x: 4, z: 2, dx: 0, dz: 0, w: 2 }, 'replacement list and zero length');
chunks.delete('-1,-1');
assert.equal(nearestRoad(4, 2, 1), null);
assert.equal(nearestRoad(-1100, 0, 2000), null, 'only the nine neighbouring tiles');
console.log('nearest road ok');
