// Probe the inclined, three-tread porch on the same Seoul tile the
// player walks on. Local u follows the glazing, d points into the plaza.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { checkCameras } from './lib/door-camera.mjs';
import { approach } from './lib/landmark-walk.mjs';

const id = 'gwacheon-science-museum', k = 1 / Math.sqrt(10);
const point = (u,d) => [17 + (3*u + d)*k, 54.5 + (3*d - u)*k];
const doors = [8.77,12.37,15.97,19.57,23.17,28.13,30.37,33.97];
const posts = [8,17,27,36];
const face = (u,d) => [...point(u,d),k,3*k,.32];
await checkCameras({
  [id]: {
    // Look out through the clear half of each pair. Three opposite
    // leaves face a column, where the camera correctly pulls closer.
    doors: [10.15,12.37,15.4,19.57,23.17,28.68,30.37,33.97].map(u=>face(u,1.42)),
    posts: posts.map(u => face(u,6.2)),
    distance: 3.5,
  },
});

const bytes = readFileSync('public/chunks/height_2_14.bin');
const tile = decodeTerrainTile(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),1);
const a = await approach(id,tile.x0,tile.z0,tile.n,tile.n);
assert.equal(tile.cell,10);
const stats = a.load(Array.from(tile.heights,h=>Math.round(h*10)),48);
for (const u of doors) {
  for (const run of [false,true]) {
    a.walk(point(u,12),[...point(u,2),.32],run);
    a.walk(point(u,2),[...point(u,12),null],run);
  }
  for (const d of [2,4,6.2,7.3,7.9,8.5]) {
    const p = point(u,d);
    a.citizen(...p);
    for (const low of [false,true]) a.probe(...p,low);
  }
  const [x,z] = a.world(...point(u,1.42));
  assert.ok(a.coll.push({x,z},.3,a.e.y+.82),'through the glass at '+u);
}
assert.ok(stats.peak < .18 && stats.gap < .01 && stats.clear > 2,JSON.stringify(stats));
console.log(id,stats);
