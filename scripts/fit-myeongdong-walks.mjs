// The car-free Myeongdong 8-gil ribbon crossed shop walls in the
// generalised building geometry. Fit the two foot lanes in the free strip.
// Controls are game coordinates in metres. Keep the original widths, side
// joins, tile boundary and road at Toegye-ro. No changes to the car graph.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';

const nodes = new Map([
  ['579,348.7', [581.6,348.2]],
  ['583.1,372.1', [585.6,371.6]],
  ['591.5,421.3', [594.9,420.7]],
]);
const bends = {
  0: {
    21: [568.5,424.1,586.9,420.6],
    23: [550.2,352.4,573.8,348.1],
    40: [576,317.4],
    50: [603.1,366.7,617.4,363.3,624.6,362.4,636.8,360.7],
    53: [601,461.3,603.6,490.5],
    54: [618.6,496.1,628.5,494,658.7,488.6,665.1,487.8],
  },
  1: {
    35: [616.2,583.1],
    46: [608,515.5,608,526.8,609.1,545,610.4,549.6],
  },
};
const file = s => new URL('../public/'+s, import.meta.url);
const sha = b => createHash('sha256').update(b).digest('hex');
const manifest = file('chunks/manifest.json'), index = file('data/arch-map/index.json');
let sizes = readFileSync(manifest,'utf8'), hashes = readFileSync(index,'utf8');
const pending = [];
// Review the building and path indices if the source map changes.
const tiles = [
  ['3efafc814fd55c45c70ff9a0b62ac01883a556c5c92c3d486aae2151c52b599e',
   'f9bc5d26a0ac89b5231f3ef43f1d6d87cd0878ca5f279293e9633f4b25feeae5'],
  ['765f431898ad556ed9d8ec8ea7c87bd1c5f299b5ea905dd633a196c34547ff05',
   '0f6a64f75d9ffe5dc31662b647dbf314b8622d9867143afa43e2a3ac95727cc6'],
];
function stage(url, data) {
  if (!readFileSync(url).equals(Buffer.from(data))) pending.push([url,data]);
}
for (const z of [0,1]) {
  const tile = '1_'+z, name = 'c_'+tile+'.bin';
  const path = file('chunks/'+name), inst = file('data/arch-inst/'+tile+'.bin');
  const bytes = readFileSync(path), input = sha(bytes);
  const { buildings, roads } = decodeChunk(Uint8Array.from(bytes).buffer);
  let joins = 0;
  roads.forEach((road,i) => {
    if (road.c !== 6) return;
    const pts = Array.from(road.pts, v => +v.toFixed(1));
    const end = (x,z) => {
      const to = nodes.get([x,z].join(','));
      if (to) { joins++; return to; }
      return [x,z];
    };
    road.pts = [...end(...pts.slice(0,2)), ...(bends[z][i] || pts.slice(2,-2)), ...end(...pts.slice(-2))];
  });
  const out = Buffer.from(encodeChunk(1,z,buildings,roads)), next = sha(out);
  assert.ok(tiles[z].includes(input), 'Review changed blocks in '+tile);
  assert.equal(next,tiles[z][1]);
  assert.equal(joins, !z && input !== next ? 10 : 0);
  const entry = JSON.parse(sizes).chunks['1,'+z], hash = JSON.parse(hashes).chunks[name];
  assert.equal(entry.file,name);
  assert.equal(hash.chunkSha256,input);
  assert.equal(entry.bytes,bytes.length);
  // Preserve every unrelated metadata token, including negative zeros.
  const head = '"file":"'+name+'","bytes":';
  assert.equal(sizes.split(head).length,2);
  sizes = sizes.replace(head+entry.bytes,head+out.length);
  assert.equal(hashes.split(input).length,2);
  hashes = hashes.replace(input,next);
  const arch = readFileSync(inst);
  assert.equal(arch.toString('ascii',0,4),'ARCH');
  assert.equal(arch.readUInt16LE(14),buildings.length);
  assert.equal(arch.toString('hex',16,48),input);
  arch.write(next,16,'hex');
  stage(path,out); stage(inst,arch);
  console.log('Myeongdong foot lanes', name, out.length, 'bytes, moved ends', joins);
}
// The two central tiles are outside the initial 3 by 3 at SNU.
// Recompute the full byte count even when the tile fit is already in place.
const {chunks,stats} = JSON.parse(sizes);
const total = Object.values(chunks).reduce((n, tile) => n + tile.bytes, 0);
const key = '"totalChunkBytes":';
assert.equal(sizes.split(key + stats.totalChunkBytes).length,2);
sizes = sizes.replace(key + stats.totalChunkBytes,key + total);
stage(manifest,sizes); stage(index,hashes);
if (process.argv.includes('--write')) {
  for (const [p,b] of pending) writeFileSync(p,b);
} else assert.ok(!pending.length,'Run node scripts/fit-myeongdong-walks.mjs --write');
