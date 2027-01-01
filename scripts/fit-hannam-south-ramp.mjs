// Model the last 104 m of the Sinsa ramp as a deck above the parallel streets.
// Keep the OSM centreline and two forward lanes matched in road-lanes.json.
// At z = 5080 the NGII B2 white divider in hd/1_2.bin is 0.45 m east of it.
// Heights and width are estimates. Two 3.5 m lanes plus 1 m shoulders give
// 9 m, which also keeps the deck renderer's width-based lane count at two.
// Keep the ground apron in c_7_9. Its straight map line cuts across the
// two surveyed lanes as they join the neighbouring carriageway.
// Run before build-deck-ends, build-deck-profiles, build-pier-veto,
// build-road-paint and build-playgrounds.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { decodeChunk, encodeChunk, RFLAG_ONEWAY, RFLAG_BRIDGE, RFLAG_EXPLICIT,
  RFLAG_CONT0, RFLAG_CONT1, RFLAG_LAYER_SHIFT } from '../src/chunk-format.js';
import { prepareRoadData } from './lib/map-road-data.mjs';

const write = process.argv.includes('--write');
assert.notEqual(write, process.argv.includes('--check'), 'Use --write or --check');
const file = name => new URL('../public/' + name, import.meta.url);
const read = name => fs.readFileSync(file(name));
const staged = new Map();
function stage(name, bytes) {
  if (!read(name).equals(bytes)) staged.set(name, bytes);
}
function edit(name, update) {
  const text = read(name).toString(), object = JSON.parse(text);
  update(object);
  const indent = text.startsWith('{\n  ') ? 2 : 0;
  stage(name, Buffer.from(JSON.stringify(object, null, indent) + (text.endsWith('\n') ? '\n' : '')));
}

const path = 'chunks/c_7_10.bin', original = read(path);
const { tx, tz, buildings, roads } = decodeChunk(original);
assert.equal(tx, 7);
assert.equal(tz, 10);
const encode = () => Buffer.from(encodeChunk(tx, tz, buildings, roads));
assert.ok(encode().equals(original), 'Chunk must round trip losslessly');
function segment(x, z, X, Z) {
  const matches = roads.filter(({ c, pts }) => c === 0 &&
    Math.hypot(pts[0]-x, pts[1]-z, pts.at(-2)-X, pts.at(-1)-Z) < .05);
  assert.equal(matches.length, 1, 'Recheck the Sinsa fork');
  return matches[0];
}
const approach = segment(3483.1, 5278.3, 3568.5, 5123.1);
const span = segment(3568.5, 5123.1, 3546.4, 5021.6);
const ramp = RFLAG_ONEWAY | RFLAG_BRIDGE | RFLAG_EXPLICIT | RFLAG_CONT0 | (1 << RFLAG_LAYER_SHIFT);
assert.equal(approach.w, 12.5);
assert.equal(approach.flags & ~RFLAG_CONT1, ramp);
assert.ok(span.flags === RFLAG_ONEWAY || span.flags === ramp);
assert.ok(span.w === 22 || span.w === 9);
approach.flags |= RFLAG_CONT1;
span.flags = ramp;
span.w = 9;
const chunk = encode();
assert.equal(chunk.length, original.length);
stage(path, chunk);

const sha = bytes => createHash('sha256').update(bytes).digest();
const digest = sha(chunk);
edit('data/arch-map/index.json', ({ chunks }) => {
  const record = chunks['c_7_10.bin'];
  assert.equal(record.chunkSha256, sha(original).toString('hex'));
  record.chunkSha256 = digest.toString('hex');
});
const inst = 'data/arch-inst/7_10.bin', instances = read(inst);
assert.ok(instances.subarray(16, 48).equals(sha(original)));
digest.copy(instances, 16);
stage(inst, instances);

let traffic;
edit('chunks/manifest.json', map => {
  const before = structuredClone(map);
  const matches = map.mapRoads.filter(r => r[0] === 0 && r[2] === 3569 &&
    r[3] === 5123 && r.at(-2) === 3525 && r.at(-1) === 4977);
  assert.equal(matches.length, 1);
  const route = map.mapRoads.indexOf(matches[0]);
  assert.equal(map.mapOW[route], '1');
  const lanes = JSON.parse(read('data/road-lanes.json'));
  assert.equal(lanes.v.slice(route * 2, route * 2 + 2), '20');
  map.mapW[route] = span.w;
  traffic = prepareRoadData(before, map);
});
if (write) {
  for (const [name, data] of staged) fs.writeFileSync(file(name), data);
  traffic.write();
} else {
  assert.deepEqual([...staged.keys()], [], 'Run fit-hannam-south-ramp.mjs --write');
  assert.equal(traffic.stale.length, 0, 'Update the traffic tables');
}
console.log('Sinsa ramp files updated', staged.size + traffic.stale.length);
