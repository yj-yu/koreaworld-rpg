// Public path between the two Superium blocks, from Gwanak-ro to
// Nambusunhwan-ro 224-gil. OSM ways 607843331, 607843332 and 607843330
// (paving, steps, path, seen December 2026). The mapped apartment plans
// 607843326 and 607843328 are simpler than the game's diagonal corners.
// Keep the two street joins and fit the existing 2.6 m ribbon to the gap.
// These offsets are a game fit. Elevation and the step run use the DEM.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';

const file = name => new URL('../public/'+name, import.meta.url);
const name = 'c_-5_19.bin', path = file('chunks/'+name);
const index = file('data/arch-map/index.json'), inst = file('data/arch-inst/-5_19.bin');
const digest = b => createHash('sha256').update(b).digest('hex');
const from = '182042055e4ebc078e5ea5d68d37fc9b26282f8ed123449ab16935214c9c8830';
const to = '8fe277f1a7124c6f154eea923e0fb842414c6114077c59de2b30401597e3a4b7';
const input = readFileSync(path), before = digest(input);
assert.ok([from,to].includes(before),'Review changes to this station block before fitting the walk');
const { buildings, roads } = decodeChunk(input);
const west = [-2205.6,9594.5], east = [-2200,9596.3];
const fit = (i,points) => {
  const road = roads[i];
  assert.equal(road.c,7);
  assert.equal(road.w,2.6);
  road.pts=Float32Array.from(points);
};
fit(61,[...west,-2209.4,9595.6,-2215.4,9593.1,-2219,9593.4,-2226.6,9596.1,-2232,9596.8,-2239.2,9596.6,-2252.1,9595.3]);
fit(62,[...east,-2201,9596.1,-2203.7,9594.4,...west]);
fit(64,[-2191.4,9602.1,-2196.7,9597.1,-2198.3,9596.2,...east]);
const out = Buffer.from(encodeChunk(-5,19,buildings,roads));
assert.equal(digest(out),to,'Unexpected changes to the surrounding block');

// Both runtime lookups authenticate the entire tile, including footways.
const text = readFileSync(index,'utf8'), ref = JSON.parse(text).chunks[name];
const instances = readFileSync(inst);
assert.equal(instances.toString('ascii',0,4),'ARCH');
assert.equal(instances.readUInt16LE(14),buildings.length);
const changes = [];
if (before !== to) changes.push([path,out]);
const manifest = file('chunks/manifest.json');
const source = readFileSync(manifest,'utf8'), map = JSON.parse(source);
assert.equal(JSON.stringify(map),source);
const tile = map.chunks['-5,19'];
assert.equal(tile.file,name);
assert.ok(tile.bytes===20496 || tile.bytes===out.length);
const total = Object.values(map.chunks).reduce((n,c)=>n+c.bytes,0) - tile.bytes + out.length;
assert.ok([total,total-(out.length-20496)].includes(map.stats.totalChunkBytes),
  'Review the chunk inventory before fitting the walk');
if (tile.bytes!==out.length || map.stats.totalChunkBytes!==total) {
  tile.bytes=out.length;
  map.stats.totalChunkBytes=total;
  changes.push([manifest,JSON.stringify(map)]);
}
const header = instances.toString('hex',16,48);
assert.ok([from,to].includes(header) && [from,to].includes(ref.chunkSha256));
if (header !== to) {
  instances.write(to,16,'hex');
  changes.push([inst,instances]);
}
if (ref.chunkSha256 !== to) {
  assert.equal(text.split(from).length,2);
  changes.push([index,text.replace(from,to)]);
}
if (process.argv.includes('--write')) {
  for (const [url,data] of changes) writeFileSync(url,data);
} else assert.equal(changes.length,0,'Run node scripts/fit-gwanak-walks.mjs --write');

// The school field input sum includes every road polyline. Only that sum
// should change for this footway, never a goal, platform or field position.
if (process.argv.includes('--write') || process.argv.includes('--check')) {
  const args = process.argv.includes('--write') ? [] : ['--check'];
  execFileSync(process.execPath, ['scripts/build-playgrounds.mjs', '--dir', 'public/chunks', ...args],
    { cwd: new URL('../', import.meta.url), stdio: 'inherit' });
  const after = JSON.parse(readFileSync(manifest, 'utf8'));
  map.playgroundsMeta.inputSum = after.playgroundsMeta.inputSum;
  assert.deepEqual(after, map, 'Unexpected manifest changes outside the footway and school input sum');
}
console.log('Gwanak-ro footway, changed files',changes.length);
